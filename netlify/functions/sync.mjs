import { getDatabase } from "@netlify/database";

export default async (req) => {
  const { sql } = getDatabase();
  const { lists = [], items = [], join } = await req.json();
  const codes = new Map(lists.map((l) => [l.id, l.code]));

  for (const l of lists) {
    if (l.code?.length < 20) continue;
    await sql`
      INSERT INTO sync_lists (id, title, code, updated_at, deleted_at)
      VALUES (${l.id}, ${l.title}, ${l.code},
              ${l.updatedAt ?? new Date(0).toISOString()}, ${l.deletedAt ?? null})
      ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title,
        updated_at = EXCLUDED.updated_at, deleted_at = EXCLUDED.deleted_at
      WHERE sync_lists.code = EXCLUDED.code
        AND sync_lists.updated_at < EXCLUDED.updated_at`;
  }

  for (const i of items) {
    await sql`
      INSERT INTO sync_items
        (id, list_id, title, due_at, completed_at, updated_at, deleted_at)
      SELECT ${i.id}::uuid, ${i.listId}::uuid, ${i.title},
             ${i.dueAt ?? null}::timestamptz, ${i.completedAt ?? null}::timestamptz,
             ${i.updatedAt}::timestamptz, ${i.deletedAt ?? null}::timestamptz
      WHERE EXISTS (SELECT 1 FROM sync_lists
                    WHERE id = ${i.listId} AND code = ${codes.get(i.listId) ?? ""})
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title, due_at = EXCLUDED.due_at,
        completed_at = EXCLUDED.completed_at,
        updated_at = EXCLUDED.updated_at, deleted_at = EXCLUDED.deleted_at
      WHERE sync_items.list_id = EXCLUDED.list_id
        AND sync_items.updated_at < EXCLUDED.updated_at`;
  }

  const out = { lists: [], items: [] };
  for (const code of new Set([...codes.values(), join].filter(Boolean))) {
    out.lists.push(...await sql`
      SELECT id, title, code, updated_at AS "updatedAt", deleted_at AS "deletedAt"
      FROM sync_lists WHERE code = ${code}`);
    out.items.push(...await sql`
      SELECT i.id, i.list_id AS "listId", i.title, i.due_at AS "dueAt",
             i.completed_at AS "completedAt", i.updated_at AS "updatedAt",
             i.deleted_at AS "deletedAt"
      FROM sync_items i JOIN sync_lists l ON l.id = i.list_id
      WHERE l.code = ${code}`);
  }
  return Response.json(out);
};

export const config = {
  path: "/api/sync",
  method: ["POST"],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};