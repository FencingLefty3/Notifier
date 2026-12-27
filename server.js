import express from 'express'
import webpush from 'web-push'
import { db } from './database.js'

//notifacations
const app = express()
app.use(express.json())

webpush.setVapidDetails(
    'mailto:apis@fencinglefty.com',
    key.env.VAPID_PUBLIC_KEY,
    key.env.VAPID_PRIVATE_KEY
)

const scheduled = new Map();

app.post('/api/schedule-notification', (req, res) => {
    const { id, title, content, dueAt, subscription } = req.body
    if (!id || !dueAt || !subscription) {
        return res.status(400).json({ error: 'Missing Fields' })
    }
    scheduled.set(id, { title, content, dueAt: Number(dueAt), subscription })
    res.json({ ok: true })
})

setInterval(async () => {
    const now = Date.now()
    for (const [id, job] of scheduled.entries()) {
        if (job.dueAt <= now) {
            scheduled.delete(id)
            try {
                await webpush.sendNotification(
                    job.subscription,
                    JSON.stringify({ title: job.title, content: job.content })
                )
            } catch (err) {
                console.error('Push Failed for', id, err, err.statusCode)
            }
        }
    }
}, 30_000)
