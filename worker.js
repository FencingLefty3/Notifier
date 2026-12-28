import { generateRequestDetails } from "web-push";

const json = (d, status = 200) => Response.json(d, { status });
const EPOCH = "1970-01-01T00:00:00.000Z";

async function sync(req, env) {
  const { lists = [], items = [], join } = await req.json();
  const L = JSON.stringify(lists), I = JSON.stringify(items);
  const C = JSON.stringify([...lists.map((l) => l.code), join].filter((c) => c?.length >= 20));
  const q = (sql, ...args) => env.DB.prepare(sql).bind(...args);

  const res = await env.DB.batch([
    q(`INSERT OR IGNORE INTO sync_lists
       SELECT value->>'id', value->>'title', value->>'code',
              coalesce(value->>'updatedAt', '${EPOCH}'), value->>'deletedAt'
       FROM json_each(?1) WHERE length(value->>'code') >= 20`, L),
    q(`UPDATE sync_lists SET title = n.value->>'title',
         updated_at = n.value->>'updatedAt', deleted_at = n.value->>'deletedAt'
       FROM json_each(?1) n
       WHERE sync_lists.id = n.value->>'id' AND sync_lists.code = n.value->>'code'
         AND sync_lists.updated_at < n.value->>'updatedAt'`, L),
    q(`INSERT INTO sync_items
       SELECT n.value->>'id', n.value->>'listId', n.value->>'title', n.value->>'date',
              n.value->>'completedAt', coalesce(n.value->>'updatedAt', '${EPOCH}'),
              n.value->>'deletedAt'
       FROM json_each(?1) n
       WHERE EXISTS (SELECT 1 FROM sync_lists s, json_each(?2) c
                     WHERE s.id = n.value->>'listId'
                       AND c.value->>'id' = s.id AND c.value->>'code' = s.code)
       ON CONFLICT(id) DO UPDATE SET title = excluded.title, due_at = excluded.due_at,
         completed_at = excluded.completed_at, updated_at = excluded.updated_at,
         deleted_at = excluded.deleted_at
       WHERE sync_items.list_id = excluded.list_id
         AND sync_items.updated_at < excluded.updated_at`, I, L),
    q(`SELECT id, title, code, updated_at AS updatedAt, deleted_at AS deletedAt
       FROM sync_lists WHERE code IN (SELECT value FROM json_each(?1))`, C),
    q(`SELECT n.id, n.list_id AS listId, n.title, n.due_at AS date,
              n.completed_at AS completedAt, n.updated_at AS updatedAt,
              n.deleted_at AS deletedAt
       FROM sync_items n JOIN sync_lists s ON s.id = n.list_id
       WHERE s.code IN (SELECT value FROM json_each(?1))`, C),
  ]);
  return json({ lists: res[3].results, items: res[4].results });
}

async function schedule(req, env) {
  const { id, title, content, dueAt, url = "/", subscription } = await req.json();
  if (!id || !dueAt || !subscription) return json({ error: "Missing fields" }, 400);
  await env.DB.prepare("INSERT OR REPLACE INTO pushes VALUES (?1, ?2, ?3)")
    .bind(`${id}|${subscription.endpoint}`, Number(dueAt),
          JSON.stringify({ id, title, content, url, subscription }))
    .run();
  await env.ALARM.getByName("main").arm();
  return json({ ok: true });
}

async function sendDue(env) {
  const { results } = await env.DB.prepare(
    "SELECT key, job FROM pushes WHERE due_at <= ?1 ORDER BY due_at LIMIT 20"
  ).bind(Date.now()).all();

  for (const row of results) {
    const { id, title, content, url = "/", subscription } = JSON.parse(row.job);
    try {
      const r = generateRequestDetails(subscription, JSON.stringify({ id, title, content, url }), {
        vapidDetails: {
          subject: "mailto:apis@fencinglefty.com",
          publicKey: env.VAPID_PUBLIC_KEY,
          privateKey: env.VAPID_PRIVATE_KEY,
          urgency: "high",
        },
      });
      delete r.headers["Content-Length"];
      const res = await fetch(r.endpoint, { method: r.method, headers: r.headers, body: r.body });
      if (!res.ok && res.status !== 404 && res.status !== 410) {
        console.error("Push failed", res.status);
        continue;
      }
      await env.DB.prepare("DELETE FROM pushes WHERE key = ?1").bind(row.key).run();
    } catch (err) {
      console.error("Push failed", err.message);
    }
  }
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (req.method === "POST" && pathname === "/api/sync") return sync(req, env);
    if (req.method === "POST" && pathname === "/api/schedule-notification") return schedule(req, env);
    return json({ error: "Not found" }, 404);
  },
};

import { DurableObject } from "cloudflare:workers";

export class Alarm extends DurableObject {
  async arm() {
    const { t } = await this.env.DB.prepare("SELECT min(due_at) AS t FROM pushes").first();
    if (t === null) return;
    // overdue means a retry or backlog, so wait a little
    await this.ctx.storage.setAlarm(t <= Date.now() ? Date.now() + 10_000 : t);
  }

  async alarm() {
    await sendDue(this.env);
    await this.arm();
  }
}