// Service worker: aplikacija se odpre tudi brez signala in prejema push obvestila.
// Poti so relativne, zato deluje tudi na GitHub Pages (npr. /promet-obala/).
const C = 'promet-obala-javno-v1';
const FILES = ['./', 'index.html', 'app.js', 'config.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./'))));
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch { d = { title: 'Promet na Obali', body: e.data?.text() || '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Promet na Obali', {
    body: d.body || '', tag: d.tag || 'promet', renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || '' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus().then(() => w.navigate(url)) : clients.openWindow(url);
  }));
});
