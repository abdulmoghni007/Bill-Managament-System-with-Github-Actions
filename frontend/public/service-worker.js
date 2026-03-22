// Minimal Service Worker to satisfy PWA installability requirements
const CACHE_NAME = 'afis-erp-v1';
const ASSETS = [
    '/',
    '/index.html',
    '/manifest.webmanifest',
    '/logo.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS))
    );
});

self.addEventListener('fetch', (event) => {
    // Network first, fallback to cache
    event.respondWith(
        fetch(event.request)
            .catch(() => caches.match(event.request))
    );
});
