import Dexie from "https://cdn.jsdelivr.net/npm/dexie@4.4.7/dist/dexie.mjs";
export const db = new Dexie("Notifier");

const legacySchema = {
    local: "id, title, createdAt, completedAt",
    syncs: "title, code",
    settings: "",
};

db.version(2).stores(legacySchema);

db.version(5).stores({
    local: "id, title, createdAt, completedAt",
    settings: "",
    syncLists: "id, code",
    syncItems: "id, listId",
});


export async function createLocal(title, date) {
    
        return await db.local.add({

        id: crypto.randomUUID(),

        title,
        date,
        
        createdAt: Date.now()
    });
}

export async function completeLocal(id) {
    const local = await db.local.get(id);
    if (!local || local.completedAt) return null;

    const now = Date.now();
    await db.local.update(id, { completedAt: now, lastTouchedAt: now });

    return { outcome: "completed", points: 0 };
}

export async function undoCompleteLocal(id) {
    const local = await db.local.get(id);
    if (!local || !local.completedAt) return null;

    await CalculateElo("undoComplete", id);

    await db.local.update(id, { completedAt: null, lastTouchedAt: Date.now() });

    return { outcome: "restored" };
}

export const getLocals = () => db.local.toArray();
export const getLocal = (id) => db.local.get(id);

export async function updateLocal(id, title, date) {
    return await db.local.update(id, { title, date });
}

export async function deleteLocal(id) {
    await db.local.delete(id);
}

export const createSyncLists = (title, code) =>
    db.syncLists.add({ id: crypto.randomUUID(), title, code });

export const getSyncLists = () => db.syncLists.toArray();
export const getSyncList = (id) => db.syncLists.get(id);

export const updateSyncLists = (id, title) => db.syncLists.update(id, { title });

export const deleteSyncLists = (id) => db.syncLists.delete(id);



export const createSyncs = (title, date, listId) =>
    db.syncItems.add({ id: crypto.randomUUID(), title, date, listId });

export const getSyncs = () => db.syncItems.toArray();
export const getSync = (id) => db.syncItems.get(id);

export const updateSyncs = (id, title, date) =>
    db.syncItems.update(id, { title, date });

export const deleteSyncs = (id) => db.syncItems.delete(id);

export async function completeSync(id) {
    const local = await db.syncItems.get(id);
    if (!local || local.completedAt) return null;

    const now = Date.now();
    await db.syncItems.update(id, { completedAt: now, lastTouchedAt: now });

    return { outcome: "completed", points: 0 };
}

console.log("database.js loaded");
console.log(typeof createList);

window.db = db;