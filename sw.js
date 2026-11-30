// Service worker: keeps the app working with no internet.
// Bump VERSION whenever you change the app files, so phones pick up the new version.
const VERSION = 'kalyana-v6';
const SHELL = [
  './assets/fonts/hanken-grotesk-latin.woff2',
  './assets/fonts/hanken-grotesk-latin-ext.woff2',
  './',
  './index.html',
  './styles.css',
  './app.js',
  './i18n.js',
  './store.js',
  './firebase-config.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
];
const SDK_HOST = 'www.gstatic.com';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Firebase SDK files are versioned and never change: cache first.
  if (url.hostname === SDK_HOST && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      })),
    );
    return;
  }

  // App files: network first so updates show up, fall back to the cache when offline.
  // Firestore and login traffic (googleapis.com) is not touched; Firebase handles it offline itself.
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))),
    );
  }
});
