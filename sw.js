// cache du jeu pour jouer sans connexion (généré par outils/build_pc.mjs)
const V = 'waka-f1ac037b6b-9964986821', PRE = ["./","js/jeu.js?v=f1ac037b6b","js/modeles.js?v=9964986821","icone-192.png","manifest.webmanifest"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(PRE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const put = (req, res) => { if (res.ok && res.type === 'basic') { const c = res.clone(); caches.open(V).then((k) => k.put(req, c)); } return res; };
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // classement commun et autres sites : jamais en cache
  if (r.mode === 'navigate') { // page : le réseau d'abord (nouvelle version), le cache si hors ligne ou si le réseau traîne plus de 5 s
    const net = fetch(r).then((res) => put('./', res));
    e.respondWith(new Promise((ok, ko) => {
      const fb = () => caches.match('./').then((m) => m ? ok(m) : net.then(ok, ko));
      const to = setTimeout(fb, 5000);
      net.then((res) => { clearTimeout(to); ok(res); }, () => { clearTimeout(to); fb(); });
    }));
    return;
  }
  e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => put(r, res)))); // scripts versionnés, icônes, photos
});
