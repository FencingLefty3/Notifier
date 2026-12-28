const CACHE_NAME = 'notifier-cache-v6';
const APP_SHELL = [
  './index.html',
  './index.css',
  './index.js',
  './database.js',
  "./notification.js",
  './assets/brand/notifier.png',
  './assets/brand/notifier-192.png',
  './assets/brand/notifier-512.png',
  './assets/icons/bell.svg',
  './assets/icons/bell-dot.svg',
  './assets/icons/hard-drive.svg',
  './assets/icons/refresh-ccw.svg',
  './assets/icons/square-pen.svg'
];

self.addEventListener('install', function (event) {
  console.log('Service Worker installing.');
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('push', (e) => {
  const data = e.data ? e.data.json() : {}

  e.waitUntil(
    self.registration.showNotification(data.title || "Notification", {
      body: data.content || "",
      icon: "/assets/brand/notifier.png",
      data: { id: data.id, url: data.url || '/' }
    })
  )
})

self.addEventListener('activate', function (event) {
  console.log('Service Worker activating.');
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key !== CACHE_NAME;
          })
          .map(function (key) {
            return caches.delete(key);
          })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET' || !['http:', 'https:'].includes(new URL(event.request.url).protocol)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(function (response) {
        if (response && response.ok) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(function () {
        return caches.match(event.request).then(function (cachedResponse) {
          return cachedResponse || caches.match('./index.html');
        });
      })
  );
});


self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { id, url: target = '/' } = event.notification.data || {};
  const url = new URL(target, self.location.origin).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = windows.find((w) => new URL(w.url).origin === self.location.origin);

    if (!open) return self.clients.openWindow(url);

    await open.focus();
    open.postMessage({ type: 'notification-click', id, url });
  })());
});