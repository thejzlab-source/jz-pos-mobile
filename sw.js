// JZ POS — offline support (service worker)
// IMPORTANT: change VERSION every time you upload new app files, so phones pick up the update.
const VERSION = 'jz-pos-2026-12-30-2';

const APP_FILES = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './vendor/html5-qrcode.min.js',
  './fonts/inter-latin-wght-normal.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

// Save the whole app on the phone so it opens without internet
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION).then(cache => cache.addAll(APP_FILES.map(u => new Request(u, { cache: 'reload' }))))
  );
});

// Remove copies of older versions
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// The app's "Update now" button
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;                         // uploads to Google Sheets go straight to the internet
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // Google Sheets and other sites: never cached

  // Opening the app: use the saved copy (fast, works offline)
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(cached => cached || fetch(req))
    );
    return;
  }

  // App files: saved copy first, internet as a backup
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(cache => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
