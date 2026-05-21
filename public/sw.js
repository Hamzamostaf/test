/* =====================================================
   مُوازن — Service Worker v3 (Full Offline)
   Strategy: Cache Everything on First Load
   ===================================================== */

const CACHE_NAME = 'muwazin-v3';

// These need real internet — never cache them
const NETWORK_ONLY_HOSTS = [
  'api.groq.com',
  'api.emailjs.com',
  'firestore.googleapis.com',
  'googleapis.com',
];

/* ── Install: cache the app shell ── */
self.addEventListener('install', event => {
  // Skip waiting immediately so new SW takes over fast
  self.skipWaiting();
});

/* ── Activate: clean old caches ── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/* ── Fetch ── */
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. API calls — always network only
  if (NETWORK_ONLY_HOSTS.some(h => url.hostname.includes(h))) {
    return; // let browser handle
  }

  // 2. Non-GET — skip
  if (request.method !== 'GET') return;

  // 3. Non-http — skip (chrome-extension etc)
  if (!url.protocol.startsWith('http')) return;

  // 4. Everything else: Cache First with network fallback
  event.respondWith(cacheFirst(request));
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const url = new URL(request.url);

  // Try cache first
  const cached = await cache.match(request);
  if (cached) {
    // Revalidate in background (only for same-origin assets)
    if (url.origin === self.location.origin) {
      fetch(request).then(fresh => {
        if (fresh?.ok) cache.put(request, fresh.clone());
      }).catch(() => {});
    }
    return cached;
  }

  // Not in cache — fetch, store, return
  try {
    const fresh = await fetch(request);
    if (fresh?.ok) {
      // Cache all same-origin responses
      if (url.origin === self.location.origin) {
        cache.put(request, fresh.clone());
      }
    }
    return fresh;
  } catch {
    // Offline & not cached
    if (request.mode === 'navigate') {
      // Return cached index.html for SPA routing
      const shell = await cache.match('/') 
                 || await cache.match('/index.html');
      if (shell) return shell;
    }
    return new Response(
      JSON.stringify({ error: 'offline' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
