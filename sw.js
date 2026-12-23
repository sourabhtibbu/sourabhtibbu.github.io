// Nebula Swarm offline support: keeps the game, its icons, the 3D library, fonts, models and sound effects on the device after the first launch.
const CACHE = 'nebula-swarm-1.8.9';
// The page asks for its scripts with ?v=<version>, so a new page never gets an old script. Keep the version here, in index.html
// and in build.gradle the same (check_versions.cjs). 'reload' below: never save a copy that the browser still had from before.
const CORE = ['./', './index.html', './manifest.webmanifest', './privacy.html', './icons/icon-192.png', './icons/icon-512.png', './lib/thermal.js?v=1.8.9', './lib/fx.js?v=1.8.9', './lib/replay.js?v=1.8.9', './lib/mp4-muxer.js?v=1.8.9', './lib/webm-muxer.js?v=1.8.9', './lib/three.min.js?v=1.8.9', './lib/GLTFLoader.js?v=1.8.9', './lib/ktx2.js?v=1.8.9', './models/tex/list.js?v=1.8.9', './lib/basis/basis_transcoder.js', './lib/basis/basis_transcoder.wasm', './vh/VoidHarbingerEffects.js?v=1.8.9', './vh/VoidHarbingerAnimations.js?v=1.8.9', './vh/VoidHarbingerAudio.js?v=1.8.9', './vh/VoidHarbingerAttacks.js?v=1.8.9', './vh/VoidHarbingerPhases.js?v=1.8.9', './vh/VoidHarbingerAI.js?v=1.8.9', './vh/VoidHarbingerBoss.js?v=1.8.9', './nb/NebulaBossKit.js?v=1.8.9', './nb/WhiteDragonEffects.js?v=1.8.9', './nb/WhiteDragonAnimations.js?v=1.8.9', './nb/WhiteDragonAttacks.js?v=1.8.9', './nb/WhiteDragonAI.js?v=1.8.9', './nb/WhiteDragonBoss.js?v=1.8.9', './nb/RedDragonEffects.js?v=1.8.9', './nb/RedDragonAnimations.js?v=1.8.9', './nb/RedDragonAttacks.js?v=1.8.9', './nb/RedDragonAI.js?v=1.8.9', './nb/RedDragonBoss.js?v=1.8.9', './nb/PurpleAlienEffects.js?v=1.8.9', './nb/PurpleAlienAnimations.js?v=1.8.9', './nb/PurpleAlienAttacks.js?v=1.8.9', './nb/PurpleAlienAI.js?v=1.8.9', './nb/PurpleAlienBoss.js?v=1.8.9', './nb/GoldAlienEffects.js?v=1.8.9', './nb/GoldAlienAnimations.js?v=1.8.9', './nb/GoldAlienAttacks.js?v=1.8.9', './nb/GoldAlienAI.js?v=1.8.9', './nb/GoldAlienBoss.js?v=1.8.9', './nb/CrimsonAnnihilator.js?v=1.8.9', './nb/VoidWarden.js?v=1.8.9', './nb/BossModels.js?v=1.8.9', './ps/PremiumShips.js?v=1.8.9', './config.js?v=1.8.9', './lib/fonts.css?v=1.8.9', './lib/fonts/bungee-latin-400-normal.woff2', './lib/fonts/nunito-latin-700-normal.woff2', './lib/fonts/nunito-latin-900-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const thirdParty = /cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url.host);
  if (url.origin !== location.origin && !thirdParty) return;
  if (url.pathname.endsWith('.mp4')) return; // the intro video streams in ranges; never cache it
  // music streams in ranges; let the browser handle it
  if (url.pathname.includes('/music/') || req.headers.has('range')) return;
  // the game page: try the network first so updates arrive, fall back to the saved copy when offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // everything else: use the saved copy, otherwise download and save it
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
