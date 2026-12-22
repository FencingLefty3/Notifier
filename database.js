import Dexie from "https://cdn.jsdelivr.net/npm/dexie@4.4.7/dist/dexie.mjs";
const db = new Dexie("Notifier");

const legacySchema = {
    local: "id, title, createdAt, completedAt",
    settings: "syncs",
};

db.version(1).stores(legacySchema);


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

export async function createSettings(syncs) {
    return await db.settings.put({ syncs: syncs || "" });
}


export async function getSettings() {
    return await db.settings.toArray();
}

export async function updateSettings(syncs) {
    return await createSettings(syncs);
}

console.log("database.js loaded");
console.log(typeof createList);