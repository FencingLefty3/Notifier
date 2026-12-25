export function sendNotification(title, content) {
    new Notification(title, {
    body: content,
    icon: "./assets/brand/notifier.png"
  });
}