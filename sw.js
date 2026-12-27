// Bump CACHE on every release, otherwise returning players keep the old files.
const PREFIX = 'granbauty-';
const CACHE = `${PREFIX}1.0.1`;
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'Studio_icon_big.png',
  'js/splash.js',
  'js/main.js',
  'js/data.js',
  'js/state.js',
  'js/sprites.js',
  'js/world.js',
  'js/audio.js',
  'js/input.js',
  'js/ui.js',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  // Other projects on the same github.io origin share this cache storage, so only touch our own.
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE)
      .then((c) => c.match(e.request, { ignoreSearch: true }))
      .then((hit) => hit ?? fetch(e.request)),
  );
});
