// Nebula Swarm offline support: keeps the game, its icons, the 3D library, fonts, models and sound effects on the device after the first launch.
const CACHE = 'nebula-swarm-1.8.8';
const CORE = ['./', './index.html', './manifest.webmanifest', './privacy.html', './icons/icon-192.png', './icons/icon-512.png', './lib/thermal.js', './lib/fx.js', './lib/replay.js', './lib/mp4-muxer.js', './lib/webm-muxer.js', './lib/three.min.js', './lib/GLTFLoader.js', './lib/ktx2.js', './models/tex/list.js', './lib/basis/basis_transcoder.js', './lib/basis/basis_transcoder.wasm', './vh/VoidHarbingerEffects.js', './vh/VoidHarbingerAnimations.js', './vh/VoidHarbingerAudio.js', './vh/VoidHarbingerAttacks.js', './vh/VoidHarbingerPhases.js', './vh/VoidHarbingerAI.js', './vh/VoidHarbingerBoss.js', './nb/NebulaBossKit.js', './nb/WhiteDragonEffects.js', './nb/WhiteDragonAnimations.js', './nb/WhiteDragonAttacks.js', './nb/WhiteDragonAI.js', './nb/WhiteDragonBoss.js', './nb/RedDragonEffects.js', './nb/RedDragonAnimations.js', './nb/RedDragonAttacks.js', './nb/RedDragonAI.js', './nb/RedDragonBoss.js', './nb/PurpleAlienEffects.js', './nb/PurpleAlienAnimations.js', './nb/PurpleAlienAttacks.js', './nb/PurpleAlienAI.js', './nb/PurpleAlienBoss.js', './nb/GoldAlienEffects.js', './nb/GoldAlienAnimations.js', './nb/GoldAlienAttacks.js', './nb/GoldAlienAI.js', './nb/GoldAlienBoss.js', './nb/CrimsonAnnihilator.js', './nb/VoidWarden.js', './nb/BossModels.js', './ps/PremiumShips.js', './config.js', './lib/fonts.css', './lib/fonts/bungee-latin-400-normal.woff2', './lib/fonts/nunito-latin-700-normal.woff2', './lib/fonts/nunito-latin-900-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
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
