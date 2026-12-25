import Dexie from "https://cdn.jsdelivr.net/npm/dexie@4.4.7/dist/dexie.mjs";
const db = new Dexie("Notifier");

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

export async function createSyncs(title, code) {
    return await db.syncs.put({ title: title || "", code: code });
}

export const getSyncs = () => db.syncs.toArray();
export const getSync = (id) => db.syncs.get(id);

export async function updateSyncs(title, code) {
    return await createSyncs(title, code);
}

export async function deleteSyncs(id) {
    await db.syncs.delete(id);
}

console.log("database.js loaded");
console.log(typeof createList);