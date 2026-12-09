// Atlas de feuillage peint au lancement (canvas) : 8 vignettes de 512 px sur une grille 4 × 2.
// 0 feuillage large · 1 feuillage dense · 2 palme de palmier à huile · 3 feuille de bananier
// 4 fougère · 5 touffe d'herbe · 6 héliconia · 7 liane
// Les pixels transparents reçoivent la couleur moyenne de la vignette : pas de liseré noir au lointain.
import * as THREE from 'three';

const R = (a, b) => a + Math.random() * (b - a);
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
export const ATLAS = { cols: 4, rows: 2 };

// feuille ovale le long de -y depuis l'origine (repère local déjà tourné)
function leaf(g, len, wid, col, light, rib = true, tip = .78) {
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(wid, -len * .25, wid * .9, -len * tip, 0, -len);
  g.bezierCurveTo(-wid * .9, -len * tip, -wid, -len * .25, 0, 0);
  const gr = g.createLinearGradient(-wid, 0, wid, -len * .4);
  gr.addColorStop(0, col); gr.addColorStop(1, light);
  g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(10,30,8,.35)'; g.lineWidth = 1.2; g.stroke();
  if (rib) { g.strokeStyle = 'rgba(230,245,190,.35)'; g.lineWidth = Math.max(1, wid * .08); g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(wid * .1, -len * .5, 0, -len * .95); g.stroke(); }
}
// éclairage peint : haut plus clair, bas plus sombre (lumière zénithale tropicale)
function shade(g, S) {
  g.save(); g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(0, S * .1, 0, S * .9); gr.addColorStop(0, 'rgba(255,240,170,.22)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,20,0,.35)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S); g.restore();
}
function at(g, x, y, a, fn) { g.save(); g.translate(x, y); g.rotate(a); fn(); g.restore(); }

const TILES = [
  function broad(g, S) { // couronne d'arbre : feuilles larges qui rayonnent
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 80; i++) {
      const r = (pass ? Math.sqrt(Math.random()) : Math.random()) * S * .34, a = Math.random() * 6.283;
      const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * .9;
      const h = R(88, 118), l = pass ? R(24, 40) : R(13, 24);
      at(g, x, y, a + Math.PI / 2 + R(-.7, .7), () => leaf(g, R(.13, .21) * S, R(.04, .065) * S, hsl(h, R(40, 58), l), hsl(h - 8, 55, l + 14)));
    }
    shade(g, S);
  },
  function dense(g, S) { // feuillage serré, petites feuilles sombres (fromager, manguier, haies)
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 90; i++) {
      const r = (pass ? Math.sqrt(Math.random()) : Math.random()) * S * .38, a = Math.random() * 6.283;
      const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r;
      const h = R(98, 125), l = [R(10, 17), R(17, 26), R(26, 36)][pass];
      at(g, x, y, a + Math.PI / 2 + R(-1, 1), () => leaf(g, R(.07, .12) * S, R(.025, .04) * S, hsl(h, R(38, 55), l), hsl(h - 10, 50, l + 12), pass > 0));
    }
    shade(g, S);
  },
  function palmFrond(g, S) { // palme : rachis central, folioles fines de part et d'autre
    const base = [S / 2, S * .99], tipY = S * .02;
    g.strokeStyle = hsl(70, 35, 38); g.lineWidth = S * .018; g.lineCap = 'round';
    g.beginPath(); g.moveTo(base[0], base[1]); g.quadraticCurveTo(S * .52, S * .5, S / 2, tipY); g.stroke();
    for (let t = .04; t < .98; t += .02) {
      const y = base[1] + (tipY - base[1]) * t, x = S / 2 + Math.sin(t * 3.1) * S * .01;
      const L = S * .62 * Math.sin(Math.PI * Math.min(1, .12 + t * .95)) * (1 - t * .4);
      for (const sd of [-1, 1]) {
        const h = R(78, 100), l = R(26, 40);
        at(g, x, y, sd * R(.95, 1.25), () => leaf(g, L, S * R(.011, .016), hsl(h, R(45, 60), l), hsl(h - 6, 55, l + 12), false, .9));
      }
    }
  },
  function bananaLeaf(g, S) { // feuille de bananier : grand limbe, nervure claire, déchirures
    const tY = S * .02, bY = S * .98, wMax = S * .3;
    const w = (t) => wMax * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, t * 1.02))), .45) * (1 - t * .18);
    g.beginPath(); g.moveTo(S / 2, bY);
    for (let i = 0; i <= 40; i++) { const t = i / 40; g.lineTo(S / 2 + w(t), bY + (tY - bY) * t); }
    for (let i = 40; i >= 0; i--) { const t = i / 40; g.lineTo(S / 2 - w(t), bY + (tY - bY) * t); }
    const gr = g.createLinearGradient(S * .14, 0, S * .86, 0); gr.addColorStop(0, hsl(96, 50, 30)); gr.addColorStop(.48, hsl(92, 58, 42)); gr.addColorStop(.52, hsl(92, 58, 44)); gr.addColorStop(1, hsl(98, 48, 32));
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(150,120,40,.75)'; g.lineWidth = 5; g.stroke();
    for (let i = 0; i < 70; i++) { // nervures latérales parallèles
      const t = .06 + i / 70 * .86, y = bY + (tY - bY) * t;
      for (const sd of [-1, 1]) { g.strokeStyle = i % 2 ? 'rgba(20,50,10,.22)' : 'rgba(200,230,150,.18)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(S / 2, y); g.lineTo(S / 2 + sd * w(t), y - w(t) * .35); g.stroke(); }
    }
    g.globalCompositeOperation = 'destination-out'; // déchirures le long des nervures
    for (let i = 0; i < 16; i++) {
      const t = R(.12, .9), y = bY + (tY - bY) * t, sd = Math.random() < .5 ? -1 : 1, d = w(t) * R(.45, .95);
      g.beginPath(); g.moveTo(S / 2 + sd * w(t) * 1.05, y - w(t) * .37); g.lineTo(S / 2 + sd * (w(t) - d), y - (w(t) - d) * .35 - 1); g.lineTo(S / 2 + sd * w(t) * 1.05, y - w(t) * .37 - S * R(.01, .025)); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = hsl(70, 45, 70); g.lineWidth = S * .016; g.beginPath(); g.moveTo(S / 2, bY); g.lineTo(S / 2, tY + S * .04); g.stroke();
  },
  function fernFrond(g, S) {
    g.strokeStyle = hsl(85, 40, 28); g.lineWidth = S * .01;
    g.beginPath(); g.moveTo(S / 2, S * .99); g.quadraticCurveTo(S * .53, S * .5, S * .5, S * .03); g.stroke();
    for (let t = .04; t < .97; t += .028) {
      const y = S * .99 + (S * .03 - S * .99) * t, L = S * .42 * Math.sin(Math.PI * Math.min(1, .15 + t)) * (1 - t * .45);
      for (const sd of [-1, 1]) at(g, S / 2, y, sd * R(1.05, 1.25), () => leaf(g, L, S * .022, hsl(R(92, 112), 50, R(22, 34)), hsl(95, 55, 42), true, .85));
    }
  },
  function grassTuft(g, S) {
    for (let i = 0; i < 90; i++) {
      const x0 = S / 2 + R(-.16, .16) * S, h = R(.45, .97) * S, lean = R(-.3, .3) * S, w = R(.008, .02) * S;
      const hue = R(62, 98), l = R(28, 48);
      const gr = g.createLinearGradient(0, S, 0, S - h); gr.addColorStop(0, hsl(hue + 10, 45, l * .6)); gr.addColorStop(.7, hsl(hue, 52, l)); gr.addColorStop(1, hsl(hue - 18, 55, l + 18));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - w, S); g.quadraticCurveTo(x0 + lean * .3, S - h * .6, x0 + lean, S - h); g.quadraticCurveTo(x0 + lean * .3 + w, S - h * .55, x0 + w, S); g.fill();
    }
  },
  function heliconia(g, S) { // feuilles en lance + inflorescence rouge et jaune
    for (let i = 0; i < 5; i++) at(g, S / 2 + R(-30, 30), S, R(-.5, .5), () => leaf(g, S * R(.6, .85), S * R(.06, .08), hsl(R(100, 115), 50, R(24, 32)), hsl(100, 55, 42)));
    g.strokeStyle = hsl(95, 45, 30); g.lineWidth = S * .012; g.beginPath(); g.moveTo(S * .52, S); g.lineTo(S * .5, S * .2); g.stroke();
    for (let i = 0; i < 6; i++) {
      const y = S * (.62 - i * .075), sd = i % 2 ? 1 : -1;
      at(g, S * .5, y, sd * 1.05, () => {
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(S * .05, -S * .03, S * .02, -S * (.16 - i * .012)); g.quadraticCurveTo(-S * .02, -S * .04, 0, 0);
        const gr = g.createLinearGradient(0, 0, 0, -S * .16); gr.addColorStop(0, '#9a1018'); gr.addColorStop(.6, '#e0262e'); gr.addColorStop(.9, '#f6c21c'); gr.addColorStop(1, '#6aa030');
        g.fillStyle = gr; g.fill();
      });
    }
  },
  function vine(g, S) { // liane pendante
    g.strokeStyle = hsl(70, 30, 26); g.lineWidth = S * .012;
    g.beginPath(); g.moveTo(S / 2, 0); for (let y = 0; y <= S; y += 16) g.lineTo(S / 2 + Math.sin(y * .02) * S * .05, y); g.stroke();
    for (let y = 20; y < S - 10; y += 26) { const x = S / 2 + Math.sin(y * .02) * S * .05, sd = (y / 26 | 0) % 2 ? 1 : -1; at(g, x, y, sd * R(1.6, 2.2), () => leaf(g, R(.06, .1) * S, R(.04, .055) * S, hsl(R(95, 115), 50, R(26, 38)), hsl(100, 55, 46))); }
  },
];

let atlas = null;
export function leafAtlas(q = 1) {
  if (atlas) return atlas;
  const S = q === 0 ? 256 : 512, W = S * ATLAS.cols, H = S * ATLAS.rows;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  TILES.forEach((fn, i) => {
    g.save(); g.translate((i % ATLAS.cols) * S, ((i / ATLAS.cols) | 0) * S);
    g.beginPath(); g.rect(0, 0, S, S); g.clip();
    fn(g, S); g.restore();
  });
  // couleur moyenne par vignette dans les pixels transparents (évite le liseré sombre des mipmaps)
  const img = g.getImageData(0, 0, W, H), d = img.data, out = new Uint8Array(W * H * 4);
  for (let t = 0; t < 8; t++) {
    const ox = (t % ATLAS.cols) * S, oy = ((t / ATLAS.cols) | 0) * S; let r = 0, gg = 0, b = 0, n = 0;
    for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) { const i = ((oy + y) * W + ox + x) * 4; if (d[i + 3] > 128) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } }
    n = Math.max(1, n); r /= n; gg /= n; b /= n;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = ((oy + y) * W + ox + x) * 4, o = ((H - 1 - oy - y) * W + ox + x) * 4; // retournement vertical (convention UV)
      if (d[i + 3] < 8) { out[o] = r; out[o + 1] = gg; out[o + 2] = b; out[o + 3] = 0; }
      else { out[o] = d[i]; out[o + 1] = d[i + 1]; out[o + 2] = d[i + 2]; out[o + 3] = d[i + 3]; }
    }
  }
  const tex = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4; tex.needsUpdate = true;
  tex.userData.canvas = c; atlas = tex; return tex;
}
// coordonnées UV d'une vignette (avec une petite marge)
export function tileUV(i) {
  const c = i % ATLAS.cols, r = (i / ATLAS.cols) | 0, m = .004;
  return { u0: c / ATLAS.cols + m, u1: (c + 1) / ATLAS.cols - m, v0: 1 - (r + 1) / ATLAS.rows + m, v1: 1 - r / ATLAS.rows - m };
}
