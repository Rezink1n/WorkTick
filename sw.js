const CACHE = 'worktick-v1';
const ASSETS = ['./worktick.html', './manifest.json'];

// Install: cache core files
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

// Activate: clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first for assets, network for Supabase
self.addEventListener('fetch', e => {
  if (e.request.url.includes('supabase.co') || e.request.url.includes('googleapis.com') || e.request.url.includes('jsdelivr.net')) {
    return; // Let Supabase/CDN requests go through normally
  }
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).catch(() => caches.match('./worktick.html')))
  );
});

// Push notifications
self.addEventListener('push', e => {
  const data = e.data?.json() || {};
  e.waitUntil(
    self.registration.showNotification(data.title || 'WorkTick', {
      body: data.body || '',
      icon: data.icon || './icon-192.png',
      badge: data.badge || './icon-192.png',
      tag: data.tag || 'worktick',
      data: data.url || '/',
      vibrate: [200, 100, 200]
    })
  );
});

// Notification click
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      if (clientList.length > 0) return clientList[0].focus();
      return clients.openWindow('./worktick.html');
    })
  );
});

// Timer alarm messages from main thread
self.addEventListener('message', e => {
  if (e.data?.type === 'TIMER_ALERT') {
    self.registration.showNotification('⏱ WorkTick — Recordatorio', {
      body: e.data.message,
      icon: './icon-192.png',
      tag: 'timer-alert',
      vibrate: [300, 100, 300, 100, 300],
      actions: [
        { action: 'open', title: '📂 Abrir app' },
        { action: 'dismiss', title: 'Cerrar' }
      ]
    });
  }
});
