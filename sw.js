// Offline support: keeps a copy of every app file on the device.
// Bump CACHE on every release so devices pick up the new files.
const CACHE = 'aa-wordtrain-1';
const FILES = [
  './',
  'index.html',
  'manifest.json',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'shared/ui.css',
  'games/bubble-pop/bubble-pop.css',
  'games/peekaboo/peekaboo.css',
  'games/trace/trace.css',
  'parents/parents.css',
  'games/park/park.css',
  'shared/data.js',
  'shared/strokes.js',
  'shared/engine.js',
  'shared/round.js',
  'shared/trace-match.js',
  'shared/park-catalog.js',
  'shared/words.js',
  'shared/clips.js',
  'shared/backup.js',
  'shared/storage.js',
  'shared/voice.js',
  'shared/art.js',
  'shared/stickers-art.js',
  'shared/buddy.js',
  'shared/celebrate.js',
  'shared/park.js',
  'shared/park-layout.js',
  'art/manifest.js',
  'games/park/park.js',
  'games/park/park-flows.js',
  'games/park/park-motion.js',
  'games/bubble-pop/lagoon.js',
  'art/reef/reef-0.webp',
  'art/reef/reef-1.webp',
  'games/bubble-pop/bubble-pop.js',
  'games/peekaboo/peekaboo.js',
  'games/trace/trace.js',
  'games/word-train/station.js',
  'games/word-train/word-train.js',
  'games/word-train/word-train.css',
  'games/word-train/pictures.webp',
  'parents/parents.js',
  'parents/setup.js',
  'parents/studio.js',
  'parents/progress-view.js',
  'parents/settings.js',
  'shared/app.js',
];

// The park's pictures are listed in the art manifest. ART is stamped by tools/convert-art.py,
// so this file changes whenever the art does and devices fetch and cache the new pictures.
const ART = '38ca37d6b423';
try { importScripts('art/manifest.js'); } catch (e) { /* the app still installs without park art */ }
function artFiles(manifest) {
  const out = [];
  for (const item of Object.values(manifest || {})) {
    for (const e of [item].concat(Object.values(item.parts || {}))) if (e.src) out.push(e.src);
  }
  return out;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))
        // Pictures are cached one by one, so one failed download can't stop the app installing.
        .then(() => Promise.allSettled(artFiles(self.AA && self.AA.artManifest).map((f) => cache.add(new Request(f, { cache: 'reload' }))))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('aa-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Fresh files when online (so updates arrive on their own), the saved copy when
// offline or when the network is too slow to wait for.
const NETWORK_WAIT_MS = 3000;

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true })
      || (req.mode === 'navigate' ? await cache.match('index.html') : undefined);
    const network = fetch(req).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    if (!cached) return network.catch(() => Response.error());
    const slow = new Promise((resolve) => setTimeout(() => resolve(cached), NETWORK_WAIT_MS));
    event.waitUntil(network.catch(() => {}));
    return Promise.race([network.catch(() => cached), slow]);
  })());
});
