import { getStore } from '@netlify/blobs';
import webpush from 'web-push';

export default async () => {
    const publicKey = process.env.VAPID_PUBLIC_KEY
    const privateKey = process.env.VAPID_PRIVATE_KEY
    if (!publicKey || !privateKey) {
        throw new Error('VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY must be configured')
    }

    webpush.setVapidDetails(
        'mailto:apis@fencinglefty.com',
        publicKey,
        privateKey
    )

    const store = getStore('scheduled-pushes')
    const { blobs } = await store.list()
    const now = Date.now()

    for (const { key } of blobs) {
        const job = await store.get(key, { type: 'json' })
        if (!job) continue
        if (job.dueAt > now) continue

        try {
            await webpush.sendNotification(
                job.subscription,
                JSON.stringify({ title: job.title, content: job.content })
            )
            await store.delete(key)
        } catch (error) {
            console.error('Push failed for', key, error)
            if (error.statusCode === 404 || error.statusCode === 410) {
                await store.delete(key)
            }
        }
    }
}
export const config = {
    schedule: '* * * * *',
}