import { getStore } from "@netlify/blobs";

export default async (req) => {
    if (req.method === 'GET') {
        return Response.json({ ok: true })
    }

    const { id, title, content, dueAt, subscription } = await req.json()

    if (!id || !dueAt || !subscription) {
        return Response.json({ error: 'Missing fields'}, {status: 400 })
    }

    const store = getStore('scheduled-pushes')
    await store.setJSON(String(id), {
        title,
        content,
        dueAt: Number(dueAt),
        subscription,
    })

    return Response.json({ ok: true })
}

export const config = {
    path: '/api/schedule-notification',
    method: ['GET', 'POST'],
}