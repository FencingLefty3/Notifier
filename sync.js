import { db } from "./database.js";

export async function sync(join) {
  const res = await fetch("/api/sync", {
    method: ["POST"],
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      lists: await db.syncLists.toArray(),
      items: await db.syncItems.toArray(),
      join,
    }),
  });
  if (!res.ok) throw new Error(`Sync failed: ${res.status}`);
  const data = await res.json();

  await db.transaction("rw", db.syncLists, db.syncItems, async () => {
    for (const [table, rows] of [[db.syncLists, data.lists], [db.syncItems, data.items]]) {
      for (const row of rows) {
        const mine = await table.get(row.id);
        if (!mine?.updatedAt || new Date(row.updatedAt) >= new Date(mine.updatedAt)) {
          await table.put(row);
        }
      }
    }
  });
}