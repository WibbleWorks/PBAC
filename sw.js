// PBAC Training Course — service worker (Phase 3 Task 7: PWA/offline).
// Network-first, cache-fallback for the static course assets: online learners
// always get current content, offline learners use the cached shell. Lesson
// and quiz data are inline JS (GR-5) so caching the assets below makes the
// whole course available offline after first load. Registered from main.js on
// http/https.

const CACHE = 'pbac-course-v2';
const ASSETS = [
    './',
    './index.html',
    './styles.css',
    './versions.js',
    './pbac-animations.js',
    './quiz-system.js',
    './course-data.js',
    './practical-examples.js',
    './main.js',
    './auth.js',
    './manifest.webmanifest',
    './icon.svg'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE)
            .then((c) => c.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// Network-first with cache fallback: online learners always get the current
// content (a remediation branch must reach PWA users without clearing site
// data); offline learners fall back to the cached shell. (Council round 1:
// cache-first with a fixed cache name served stale lessons indefinitely.)
self.addEventListener('fetch', (e) => {
    if (e.request.method !== 'GET') return;
    const url = new URL(e.request.url);
    if (url.origin !== self.location.origin) return; // leave cross-origin (Supabase etc.) alone
    if (url.pathname.endsWith('auth-config.json')) return; // optional config: let the network answer (404 is fine)

    e.respondWith(
        fetch(e.request).then((res) => {
            if (res && res.ok) {
                const copy = res.clone();
                caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
            }
            return res;
        }).catch(() => caches.match(e.request).then((hit) => {
            if (hit) return hit;
            if (e.request.mode === 'navigate') return caches.match('./index.html');
            throw new Error('offline');
        }))
    );
});
