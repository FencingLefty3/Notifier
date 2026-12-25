import { getStore } from '@netlify/blobs';
import webpush from 'web-push';

export default async () => {
    webpush.setVapidDetails(
        'mailto:apis@fencinglefty.com',
        process.env.VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
    )

    const store = getStore('scheduled-pushes')
    const { blobs } = await store.list()
    const now = Date.now()

    for (const { key } of blobs) {
        const job = await store.get(key, { type: 'json' })
        if (!job || job.dueAt > now ) continue

        await store.delete(key)

        try {
            await webpush.sendNotification(
                job.subscription,
                JSON.stringify({ title: job.title, content: job.content })
            )
        } catch (err) {
            console.error('Push failed for', key, err.statusCode)
        }
    }
}
export const config = {
    schedule: '* * * * *',
}