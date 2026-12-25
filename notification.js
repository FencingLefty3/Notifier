function urlBase64TO8Array(B64String) {
  const padding = "=".repeat((4 - (B64String.length % 4)) % 4)
  const base64 = (B64String + padding).replace(/-/g, "+").replace(/_/g, "/")
  const raw = atob(base64)
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)))
}

export async function enableNotifications(key) {
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return null
  }

  const result = Notification.permission === "default"
    ? await Notification.requestPermission()
    : Notification.permission
  if (result !== "granted") return null

  const registration = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready

  const subscription =
    (await registration.pushManager.getSubscription()) ||
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64TO8Array(key)
    }))

  return subscription
}

export async function schedulePushNotification({
  id,
  title,
  content,
  dueAt,
  publicVapidKey,
}) {
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window) ||
    Notification.permission !== "granted"
  ) {
    return
  }

  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration) return

  const subscription = await registration.pushManager.getSubscription()
  if (!subscription) return

  const response = await fetch('/api/schedule-notification', {
    method: 'POST',
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, title, content, dueAt, subscription }),
  })
  if (!response.ok) {
    throw new Error(`Failed to schedule notification: ${response.status} ${response.statusText}`)
  }
}