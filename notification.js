function urlBase64TO8Array(B64String) {
  const padding = "=".repeat((4 - (B64String.length % 4)) % 4)
  const base64 = (B64String + padding).replace(/-/g, "+").replace(/_/g, "/")
  const raw = atob(base64)
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)))
}

export async function enableNotifications(key) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return null
  }

  const result = await Notification.requestPermission()
  if (result !== "granted") return null

  const registration = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready

  const subscription = 
    (await registration.pushManager.getSubscription()) ||
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64TO8Array(key)
    }))

    await fetch("/api/save-subscription", {
      method: 'POST',
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subscription),
    })

    return subscription
}

export async function schedulePushNotification({
  id,
  title,
  content,
  dueAt,
  publicVapidKey,
}) {
  const subscription = await enableNotifications(publicVapidKey)
  if (!subscription) return

  await fetch('/api/schedule-notification', {
    method: 'POST',
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, title, content, dueAt, subscription }),
  })
}