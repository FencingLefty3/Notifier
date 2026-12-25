import { getStore } from '@netlify/blobs';
import { sendNotification, setVapidDetails } from 'web-push';

export default async () => {
    console.info('Checking scheduled pushes', new Date().toISOString())

    const publicKey = process.env.VAPID_PUBLIC_KEY
    const privateKey = process.env.VAPID_PRIVATE_KEY
    if (!publicKey || !privateKey) {
        throw new Error('VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY must be configured')
    }

    setVapidDetails(
        'mailto:apis@fencinglefty.com',
        publicKey,
        privateKey
    )

    const store = getStore('scheduled-pushes')
    const { blobs } = await store.list()
    const now = Date.now()
    console.info(`Found ${blobs.length} scheduled push(es)`)

    for (const { key } of blobs) {
        const job = await store.get(key, { type: 'json' })
        if (!job) continue
        if (job.dueAt > now) continue

        try {
            console.info('Sending scheduled push', key)
            await sendNotification(
                job.subscription,
                JSON.stringify({ title: job.title, content: job.content })
            )
            await store.delete(key)
            console.info('Sent scheduled push', key)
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