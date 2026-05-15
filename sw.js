// ─────────────────────────────────────────────
// sw.js — KFluency Service Worker
// Cache-first for all static assets; fonts cached on first network hit
// Bump CACHE_VERSION when deploying new builds
// ─────────────────────────────────────────────

const CACHE_VERSION  = 'kfluency-v3';
const FONT_CACHE     = 'kfluency-fonts-v1';

const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/store.js',
  './js/streak.js',
  './js/theme.js',
  './js/speech.js',
  './js/router.js',
  './js/auth.js',
  './js/practice.js',
  './js/home.js',
  './js/reading.js',
  './js/xp.js',
  './js/daily.js',
  './js/topic.js',
  './js/vocab.js',
  './js/quiz.js',
  './js/reader.js',
  './js/main.js',
  './data/passages.js',
  './data/data.js',
  './data/readings.js',
  './icons/icon.svg',
];

// ── Install: pre-cache all static assets ─────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(err => console.warn('[SW] Pre-cache failed:', err))
  );
});

// ── Activate: remove old caches ───────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => k !== CACHE_VERSION && k !== FONT_CACHE)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ── Fetch: serve from cache, fall back to network ──
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Google Fonts — cache on first fetch, serve from cache after
  if (url.hostname.includes('googleapis.com') || url.hostname.includes('gstatic.com')) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async cache => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        try {
          const response = await fetch(event.request);
          if (response.ok) cache.put(event.request, response.clone());
          return response;
        } catch {
          return cached || new Response('', { status: 503 });
        }
      })
    );
    return;
  }

  // Same-origin assets — cache-first, update in background
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      const networkFetch = fetch(event.request)
        .then(response => {
          if (response.ok) {
            caches.open(CACHE_VERSION)
              .then(cache => cache.put(event.request, response.clone()));
          }
          return response;
        })
        .catch(() => null);

      // Return cache immediately; if nothing cached, wait for network
      return cached || networkFetch.then(res =>
        res || (
          event.request.headers.get('accept')?.includes('text/html')
            ? caches.match('./index.html')
            : new Response('Offline', { status: 503 })
        )
      );
    })
  );
});
