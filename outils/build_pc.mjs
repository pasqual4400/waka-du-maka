// Construit la version autonome du jeu (PC et hébergement web hors de Claude).
// Usage : node outils/build_pc.mjs <dossier node_modules contenant three@0.170.0 et esbuild>
// Sortie : dist/La-Waka-du-Makaa/ (un index.html qui s'ouvre d'un double-clic) et dist/La-Waka-du-Makaa-PC.zip
// - le code et Three.js sont regroupés en un script classique (les modules ES ne se chargent pas depuis un fichier local) ;
// - les modèles glTF et les textures sont embarqués dans js/modeles.js ;
// - les polices (Google Fonts, licence OFL) sont embarquées : le jeu marche sans connexion ;
// - outils/site.json : adresse du site (aperçu de partage) et configuration Firebase du classement commun
//   (WAKA_FB_JSON dans l'environnement la remplace, pour les tests).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const NM = path.resolve(process.argv[2] || 'node_modules');
const require = createRequire(path.join(NM, 'x.js'));
const esbuild = require('esbuild');
const NAME = 'La-Waka-du-Makaa';
const OUT = path.join(ROOT, 'dist', NAME);
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, 'outils/site.json'), 'utf8'));
const FB = process.env.WAKA_FB_JSON ? JSON.parse(process.env.WAKA_FB_JSON) : SITE.firebase;
const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

fs.rmSync(path.join(ROOT, 'dist'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'js'), { recursive: true });

// 1. code + Three.js en un seul script
const three = path.join(NM, 'three');
await esbuild.build({
  entryPoints: [path.join(ROOT, 'js/main.js')], bundle: true, format: 'iife', minify: true, target: 'es2020', charset: 'utf8',
  outfile: path.join(OUT, 'js/jeu.js'), legalComments: 'eof',
  alias: { 'three/addons': path.join(three, 'examples/jsm'), three: path.join(three, 'build/three.module.js') },
  logLevel: 'warning',
});

// 2. modèles et textures embarqués
const models = {};
for (const f of fs.readdirSync(path.join(ROOT, 'models'))) if (f.endsWith('.gltf.json')) models[f.replace('.gltf.json', '')] = fs.readFileSync(path.join(ROOT, 'models', f), 'utf8');
const tex = {};
for (const f of fs.readdirSync(path.join(ROOT, 'textures'))) if (f.endsWith('.jpg')) tex[f.replace('.jpg', '')] = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ROOT, 'textures', f)).toString('base64');
fs.writeFileSync(path.join(OUT, 'js/modeles.js'), `window.WAKA_MODELS=${JSON.stringify(models)};\nwindow.WAKA_TEX=${JSON.stringify(tex)};\n`);

// 3. photos de Bagofit Sun City (galerie)
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });

// 4. polices embarquées
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';
let css = await (await fetch('https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;700;800;900&display=swap', { headers: { 'User-Agent': UA } })).text();
css = css.split('}').filter(b => /\/\* latin(-ext)? \*\//.test(b)).map(b => b + '}').join('\n'); // latin et latin-ext seulement
const cache = {};
for (const u of new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2/g))) cache[u] = 'data:font/woff2;base64,' + Buffer.from(await (await fetch(u)).arrayBuffer()).toString('base64');
css = css.replace(/https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2/g, u => cache[u]);

// 5. page
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const swap = (re, by) => { if (!re.test(html)) throw new Error('motif introuvable : ' + re); html = html.replace(re, by); };
swap(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '');
swap(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, `<style>/* Lilita One et Nunito, Google Fonts, licence SIL Open Font License 1.1 */\n${css}</style>`);
swap(/<script type="importmap">[\s\S]*?<\/script>\s*<script type="module" src="\.\/js\/main\.js"><\/script>/, '<script src="js/modeles.js"></script>\n<script src="js/jeu.js"></script>');
// aperçu de partage (WhatsApp, Facebook, X…) et icônes
for (const f of ['apercu.jpg', 'icone-512.png', 'icone-192.png', 'icone-180.png', 'icone-48.png']) fs.copyFileSync(path.join(ROOT, 'outils', f), path.join(OUT, f));
const U = SITE.url.endsWith('/') ? SITE.url : SITE.url + '/';
const DESC = 'Jeu de course en 3D gratuit dans l’Est-Cameroun : de Bagofit à Yokadouma, cinq coureurs en tenue traditionnelle, chronos et classement. Dans le navigateur, sur PC et mobile.';
const meta = `<meta name="description" content="${esc(DESC)}">
<link rel="canonical" href="${esc(U)}">
<link rel="icon" type="image/png" sizes="48x48" href="icone-48.png">
<link rel="icon" type="image/png" sizes="512x512" href="icone-512.png">
<link rel="apple-touch-icon" href="icone-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="La Waka du Maka’a">
<meta property="og:locale" content="fr_FR">
<meta property="og:locale:alternate" content="en_GB">
<meta property="og:url" content="${esc(U)}">
<meta property="og:title" content="La Waka du Maka’a : de Bagofit à Yokadouma">
<meta property="og:description" content="${esc(DESC)}">
<meta property="og:image" content="${esc(U)}apercu.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Un coureur en toghu rouge sur une route bordée de palmiers, à côté du logo du jeu">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="La Waka du Maka’a : de Bagofit à Yokadouma">
<meta name="twitter:description" content="${esc(DESC)}">
<meta name="twitter:image" content="${esc(U)}apercu.jpg">`;
swap(/(<title>[^<]*<\/title>)/, `$1\n${meta}`);
if (FB) {
  if (typeof FB.apiKey !== 'string' || !/^[a-z0-9-]{4,40}$/.test(FB.projectId || '')) throw new Error('configuration Firebase invalide');
  swap(/<script src="js\/modeles\.js"><\/script>/, `<script>window.WAKA_FB=${JSON.stringify({ apiKey: FB.apiKey, projectId: FB.projectId })};</script>\n$&`);
}
// 6. application installable (site web) : manifeste + service worker qui garde le jeu en cache pour jouer sans connexion.
//    Les scripts portent l'empreinte de leur contenu (?v=…) : une nouvelle version n'est jamais mélangée avec l'ancienne.
//    Rien ne se passe en ouvrant le fichier depuis le disque (file://) : le navigateur n'y autorise pas les service workers.
const crypto = await import('node:crypto');
const h = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(OUT, f))).digest('hex').slice(0, 10);
const JV = { 'js/jeu.js': h('js/jeu.js'), 'js/modeles.js': h('js/modeles.js') };
for (const [f, v] of Object.entries(JV)) swap(new RegExp(`<script src="${f.replace('.', '\\.')}">`), `<script src="${f}?v=${v}">`);
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: 'La Waka du Maka’a', short_name: 'Waka du Maka’a', lang: 'fr', description: DESC,
  start_url: './', scope: './', display: 'fullscreen', orientation: 'any',
  background_color: '#0d3b2a', theme_color: '#0d3b2a',
  icons: [{ src: 'icone-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icone-512.png', sizes: '512x512', type: 'image/png' }],
}, null, 1));
const PRE = ['./', ...Object.entries(JV).map(([f, v]) => `${f}?v=${v}`), 'icone-192.png', 'manifest.webmanifest'];
fs.writeFileSync(path.join(OUT, 'sw.js'), `// cache du jeu pour jouer sans connexion (généré par outils/build_pc.mjs)
const V = 'waka-${JV['js/jeu.js']}-${JV['js/modeles.js']}', PRE = ${JSON.stringify(PRE)};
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
`);
swap(/(<link rel="apple-touch-icon"[^>]*>)/, `$1\n<link rel="manifest" href="manifest.webmanifest">`);
swap(/<\/body>/, `<script>if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));</script>\n</body>`);
fs.writeFileSync(path.join(OUT, 'index.html'), html);

fs.writeFileSync(path.join(OUT, 'LISEZ-MOI.txt'), fs.readFileSync(path.join(ROOT, 'outils/LISEZ-MOI.txt'), 'utf8').replace(/\n/g, '\r\n'));
execSync(`cd "${path.join(ROOT, 'dist')}" && zip -qr -9 ${NAME}-PC.zip ${NAME}`);
console.log('ok', fs.statSync(path.join(ROOT, 'dist', NAME + '-PC.zip')).size, 'octets');
