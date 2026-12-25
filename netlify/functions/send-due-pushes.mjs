import { getStore } from '@netlify/blobs';
import webpush from 'web-push';

export default async () => {
    const { blobs } = await Store.list()
    const now = Date.now()

    for (const { key } of blobs) {
        const job = await Store.get(key, { type: 'json' })
        if (!job || job.dueAt > now ) continue

        await Store.delete(key)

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