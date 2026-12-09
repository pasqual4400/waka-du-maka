// Textures procédurales (canvas) : aucune image externe, tout est généré au lancement.
import * as THREE from 'three';

const cache = new Map();
const R = (a, b) => a + Math.random() * (b - a);
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function mkTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function speckle(g, w, h, cols, n, smin, smax, alpha) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + Math.random() * 0.6);
    g.fillStyle = cols[(Math.random() * cols.length) | 0];
    const s = R(smin, smax);
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
  g.globalAlpha = 1;
}
function blotches(g, w, h, cols, n, rmin, rmax, alpha) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha;
    g.fillStyle = cols[(Math.random() * cols.length) | 0];
    g.beginPath();
    g.ellipse(Math.random() * w, Math.random() * h, R(rmin, rmax), R(rmin, rmax) * 0.6, Math.random() * 3, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
}
// La largeur de route (RW = 9 m) est projetée sur toute la largeur de la texture ; 12 m de long par répétition.
const RW = 9;
const px = (x) => ((x + RW / 2) / RW) * 512;

const MAKERS = {
  asphalt() {
    const [c, g] = cv(512, 512);
    g.fillStyle = '#4a4b4f'; g.fillRect(0, 0, 512, 512);
    blotches(g, 512, 512, ['#3b3c40', '#57585d', '#424347'], 26, 20, 60, 0.35);
    speckle(g, 512, 512, ['#2c2d30', '#66676c', '#38393d', '#77787c'], 14000, 1, 3, 0.55);
    g.strokeStyle = 'rgba(25,25,28,.55)'; g.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) { g.beginPath(); let x = Math.random() * 512, y = Math.random() * 512; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += R(-18, 18); y += R(-22, 22); g.lineTo(x, y); } g.stroke(); }
    // bords en terre rouge poussiéreuse
    const gr = g.createLinearGradient(0, 0, 40, 0); gr.addColorStop(0, 'rgba(160,78,40,.85)'); gr.addColorStop(1, 'rgba(160,78,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 40, 512);
    const gr2 = g.createLinearGradient(512, 0, 472, 0); gr2.addColorStop(0, 'rgba(160,78,40,.85)'); gr2.addColorStop(1, 'rgba(160,78,40,0)');
    g.fillStyle = gr2; g.fillRect(472, 0, 40, 512);
    // lignes de rive continues et lignes de voies pointillées
    g.fillStyle = 'rgba(240,240,232,.92)';
    g.fillRect(px(-3.95) - 4, 0, 8, 512); g.fillRect(px(3.95) - 4, 0, 8, 512);
    for (const x of [-1.25, 1.25]) for (let y = 0; y < 512; y += 256) g.fillRect(px(x) - 4, y + 20, 8, 120);
    speckle(g, 512, 512, ['#4a4b4f'], 1600, 1, 2, 0.6);
    return mkTex(c);
  },
  worn() { // goudron de village, rapiécé, sans marquage
    const [c, g] = cv(512, 512);
    g.fillStyle = '#56524f'; g.fillRect(0, 0, 512, 512);
    blotches(g, 512, 512, ['#3e3c3a', '#6a5d52', '#8a5536'], 34, 15, 55, 0.4);
    speckle(g, 512, 512, ['#2f2e2d', '#77706a', '#9a5a38'], 14000, 1, 3, 0.5);
    for (const side of [0, 1]) { const gr = g.createLinearGradient(side ? 512 : 0, 0, side ? 430 : 82, 0); gr.addColorStop(0, 'rgba(170,82,42,.95)'); gr.addColorStop(1, 'rgba(170,82,42,0)'); g.fillStyle = gr; g.fillRect(side ? 430 : 0, 0, 82, 512); }
    return mkTex(c);
  },
  laterite() { // piste en latérite : rouge-brun profond, zones humides, ornières, cailloux, feuilles tombées, herbe qui déborde
    const N = 1024, [c, g] = cv(N, N), X = (x) => px(x) * 2;
    g.fillStyle = '#8a391f'; g.fillRect(0, 0, N, N);
    const soft = (x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    for (let i = 0; i < 70; i++) { const x = Math.random() * N, y = Math.random() * N, r = R(60, 220); for (const dy of [-N, 0, N]) soft(x, y + dy, r, Math.random() < .5 ? 'rgba(168,72,38,A)' : 'rgba(92,34,16,A)', .3); }
    for (let i = 0; i < 10; i++) { const x = R(120, N - 120), y = Math.random() * N, r = R(50, 140); for (const dy of [-N, 0, N]) soft(x, y + dy, r, 'rgba(60,22,10,A)', .42); } // terre humide
    for (const x of [-2.5, -1.25, 0, 1.25, 2.5]) { // ornières : bande sombre, fond tassé un peu plus lisse
      const w = 30, cx = X(x) + R(-6, 6);
      const gr = g.createLinearGradient(cx - w, 0, cx + w, 0);
      gr.addColorStop(0, 'rgba(90,36,16,0)'); gr.addColorStop(.3, 'rgba(90,36,16,.32)'); gr.addColorStop(.5, 'rgba(150,70,38,.25)'); gr.addColorStop(.7, 'rgba(90,36,16,.32)'); gr.addColorStop(1, 'rgba(90,36,16,0)');
      g.fillStyle = gr; g.fillRect(cx - w, 0, w * 2, N);
    }
    speckle(g, N, N, ['#6e2e16', '#c06a3c', '#7d3a1e', '#b85c30'], 9000, 1, 2.5, .25);
    for (let i = 0; i < 1500; i++) { // gravillons : ombre portée puis face éclairée
      const x = Math.random() * N, y = Math.random() * N, r = R(1, 3.2), a = Math.random() * 3;
      g.fillStyle = 'rgba(50,20,10,.45)'; g.beginPath(); g.ellipse(x + 1.2, y + 1.6, r, r * .7, a, 0, 7); g.fill();
      g.fillStyle = ['#a8704a', '#94603e', '#b8906c', '#7a4a30', '#8a8078'][(Math.random() * 5) | 0]; g.beginPath(); g.ellipse(x, y, r, r * .7, a, 0, 7); g.fill();
    }
    for (let i = 0; i < 150; i++) { // feuilles mortes
      const x = Math.random() * N, y = Math.random() * N, l = R(5, 12), a = Math.random() * 6.28;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = 'rgba(40,16,8,.35)'; g.beginPath(); g.ellipse(1.5, 2, l, l * .38, 0, 0, 7); g.fill();
      g.fillStyle = ['#c89a3a', '#9a6a2a', '#6f8a30', '#b0602a', '#d8b050', '#7a4a22'][(Math.random() * 6) | 0]; g.beginPath(); g.ellipse(0, 0, l, l * .38, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(60,30,10,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore();
    }
    for (const side of [0, 1]) for (let i = 0; i < 1500; i++) { // herbe qui déborde sur les bords, en touffes
      const d = Math.pow(Math.random(), 2.6) * 60, x = side ? N - d : d, y = Math.random() * N;
      g.strokeStyle = ['#3e6a22', '#5f8f34', '#7fae48', '#2f5a1c'][(Math.random() * 4) | 0]; g.globalAlpha = R(.25, .7) * (.5 + .5 * Math.sin(y * .02 + side * 3)); g.lineWidth = R(1, 2);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-4, 4) + (side ? -R(0, 6) : R(0, 6)), y - R(5, 14)); g.stroke();
    }
    g.globalAlpha = 1;
    return mkTex(c);
  },
  pavers() { // esplanade : pavés autobloquants gris foncé, bandes de pavés rouges (vidéo du complexe)
    const [c, g] = cv(512, 512);
    g.fillStyle = '#2e3033'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 9) for (let x = (y / 9 % 2) * 9; x < 512; x += 18) {
      const v = R(52, 78) | 0; g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(x + 1, y + 1, 16, 7);
    }
    g.fillStyle = 'rgba(190,78,40,.95)';
    for (const x of [-4.2, 4.2]) g.fillRect(px(x) - 9, 0, 18, 512);
    g.fillRect(0, 248, 512, 16);
    for (let y = 0; y < 512; y += 9) for (const x0 of [px(-4.2) - 9, px(4.2) - 9]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x0, y, 18, 1); }
    blotches(g, 512, 512, ['#1e2022', '#45484c'], 20, 15, 50, .2);
    speckle(g, 512, 512, ['#202224', '#6a6d70'], 5000, 1, 2, .35);
    return mkTex(c);
  },
  gravel() { // allée en gravier rouge
    const [c, g] = cv(512, 512);
    g.fillStyle = '#a65a36'; g.fillRect(0, 0, 512, 512);
    blotches(g, 512, 512, ['#8f4a2a', '#b8704a', '#9a5434'], 50, 15, 50, .35);
    speckle(g, 512, 512, ['#6e3a22', '#d8a080', '#c08060', '#5a3020', '#e8c8a8', '#8a8070'], 26000, 1.5, 4, .7);
    return mkTex(c);
  },
  hexpave() { // pavés hexagonaux beige-ocre autour de la piscine
    const [c, g] = cv(512, 512);
    g.fillStyle = '#6a4a32'; g.fillRect(0, 0, 512, 512);
    const r = 22, h = r * Math.sqrt(3);
    for (let row = -1; row * h * .5 < 540; row++) for (let col = -1; col * r * 3 < 540; col++) {
      const cx = col * r * 3 + (row % 2 ? r * 1.5 : 0), cy = row * h / 2;
      g.fillStyle = `hsl(${R(24, 34)},${R(38, 52)}%,${R(58, 70)}%)`; g.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); } g.fill();
    }
    speckle(g, 512, 512, ['#8a6a4a', '#f0dcc0'], 6000, 1, 2, .3);
    return mkTex(c);
  },
  crazy() { // dallage en pierres irrégulières au centre de l'allée, latérite sur les côtés
    const [c, g] = cv(512, 512);
    g.fillStyle = '#b8582a'; g.fillRect(0, 0, 512, 512);
    blotches(g, 512, 512, ['#a24a22', '#cf6c34'], 50, 15, 45, .35);
    const x0 = px(-2.9), x1 = px(2.9);
    g.fillStyle = '#5a2a14'; g.fillRect(x0, 0, x1 - x0, 512);
    for (let y = -20; y < 530; y += R(26, 40)) for (let x = x0; x < x1 - 8;) {
      const w = R(28, 56), hh = R(24, 38); g.fillStyle = `hsl(${R(18, 28)},${R(50, 66)}%,${R(50, 64)}%)`; g.beginPath();
      g.moveTo(x + R(2, 6), y + R(2, 5)); g.lineTo(x + w - R(2, 6), y + R(1, 6)); g.lineTo(Math.min(x1 - 2, x + w - R(1, 4)), y + hh - R(2, 6)); g.lineTo(x + R(1, 6), y + hh - R(1, 4)); g.fill();
      x += w;
    }
    speckle(g, 512, 512, ['#7d3a1b', '#e09060', '#5e2c14'], 9000, 1, 3, .45);
    return mkTex(c);
  },
  planks() {
    const [c, g] = cv(512, 512);
    for (let y = 0; y < 512; y += 32) {
      const l = R(-14, 14);
      g.fillStyle = `rgb(${120 + l},${82 + l},${50 + l})`; g.fillRect(0, y, 512, 30);
      speckle(g, 512, 0, ['#5a3a20'], 0, 1, 1, 1);
      g.globalAlpha = .25; g.fillStyle = '#3d2712';
      for (let k = 0; k < 8; k++) g.fillRect(Math.random() * 512, y + R(4, 26), R(30, 140), 1.5);
      g.globalAlpha = 1; g.fillStyle = '#2a1a0c'; g.fillRect(0, y + 30, 512, 2);
      g.fillStyle = '#888'; g.fillRect(40, y + 14, 4, 4); g.fillRect(468, y + 14, 4, 4);
    }
    return mkTex(c);
  },
  steel() { // tablier de pont métallique
    const [c, g] = cv(512, 512);
    g.fillStyle = '#4c4f52'; g.fillRect(0, 0, 512, 512);
    speckle(g, 512, 512, ['#3a3c3e', '#66696c', '#5a4a3c'], 12000, 1, 3, 0.5);
    g.fillStyle = 'rgba(240,200,40,.9)'; g.fillRect(px(-3.95) - 4, 0, 8, 512); g.fillRect(px(3.95) - 4, 0, 8, 512);
    g.fillStyle = 'rgba(240,240,232,.9)';
    for (const x of [-1.25, 1.25]) for (let y = 0; y < 512; y += 256) g.fillRect(px(x) - 4, y + 20, 8, 120);
    g.strokeStyle = 'rgba(30,30,30,.5)'; g.lineWidth = 2; for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    return mkTex(c);
  },
  grass() {
    const [c, g] = cv(512, 512);
    g.fillStyle = '#5d8a35'; g.fillRect(0, 0, 512, 512);
    blotches(g, 512, 512, ['#4b7a2a', '#6f9a3d', '#557f2e', '#7d8f3a'], 70, 20, 70, 0.3);
    g.lineWidth = 1.2;
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * 512, y = Math.random() * 512;
      g.strokeStyle = ['#3e6a22', '#7fae48', '#4f8030', '#99b856', '#2f5a1c'][(Math.random() * 5) | 0];
      g.globalAlpha = R(.3, .8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-3, 3), y - R(4, 10)); g.stroke();
    }
    g.globalAlpha = 1;
    return mkTex(c);
  },
  ray() { // rai de lumière : fondu doux sur les bords, plus dense en haut
    const [c, g] = cv(64, 256), img = g.createImageData(64, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) {
      const u = (x - 31.5) / 32, v = y / 255, a = Math.exp(-u * u * 5) * Math.pow(1 - v, .6) * Math.min(1, v * 6) * (.75 + .25 * Math.sin(x * .7 + y * .02));
      const i = (y * 64 + x) * 4; img.data[i] = 255; img.data[i + 1] = 240; img.data[i + 2] = 200; img.data[i + 3] = a * 255;
    }
    g.putImageData(img, 0, 0); const t = mkTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  },
  earth() { // bas-côtés : terre rouge sombre mêlée d'herbe et de feuilles
    const [c, g] = cv(512, 512);
    g.fillStyle = '#86401f'; g.fillRect(0, 0, 512, 512);
    blotches(g, 512, 512, ['#713418', '#9a4c26', '#4f6e2a', '#5f2a14', '#3f6a24'], 70, 15, 60, 0.35);
    speckle(g, 512, 512, ['#5a2612', '#b06a40', '#4a6e26', '#c08858'], 9000, 1, 3, 0.4);
    for (let i = 0; i < 60; i++) { const x = Math.random() * 512, y = Math.random() * 512, l = R(5, 11); g.save(); g.translate(x, y); g.rotate(Math.random() * 6.3); g.fillStyle = ['#c89a3a', '#9a6a2a', '#6f8a30', '#b0602a'][(Math.random() * 4) | 0]; g.beginPath(); g.ellipse(0, 0, l, l * .4, 0, 0, 7); g.fill(); g.restore(); }
    g.lineWidth = 1.3; for (let i = 0; i < 2500; i++) { const x = Math.random() * 512, y = Math.random() * 512; g.strokeStyle = ['#3e6a22', '#6f9a3d', '#2f5a1c'][(Math.random() * 3) | 0]; g.globalAlpha = R(.3, .8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-3, 3), y - R(4, 9)); g.stroke(); }
    g.globalAlpha = 1;
    return mkTex(c);
  },
  curb() {
    const [c, g] = cv(256, 32);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f2efe6' : '#b0281f'; g.fillRect(i * 64, 0, 64, 32); }
    speckle(g, 256, 32, ['#000'], 500, 1, 2, 0.15);
    return mkTex(c);
  },
  water() {
    const [c, g] = cv(256, 256);
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3c6e6a'); gr.addColorStop(1, '#2d5a52');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(220,240,230,.35)'; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 3, x + 18, y); g.stroke(); }
    return mkTex(c);
  },
  shirt() { // t-shirt vert à motifs traditionnels (inspiré des bordures textiles)
    const [c, g] = cv(512, 512);
    g.fillStyle = '#138a48'; g.fillRect(0, 0, 512, 512);
    speckle(g, 512, 512, ['#0f7a3e', '#1a9a52'], 3000, 1, 2, 0.4);
    const band = (y, h) => {
      g.fillStyle = '#1b1b1b'; g.fillRect(0, y, 512, h);
      for (let x = 0; x < 512; x += h) {
        g.fillStyle = '#f4c51b'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + h / 2, y + 2); g.lineTo(x + h, y + h); g.fill();
        g.fillStyle = '#d3192b'; g.beginPath(); g.moveTo(x + h / 2, y + h - 2); g.lineTo(x + h * .75, y + h * .45); g.lineTo(x + h, y + h - 2); g.fill();
      }
      g.fillStyle = '#f4c51b'; g.fillRect(0, y - 3, 512, 3); g.fillRect(0, y + h, 512, 3);
    };
    band(150, 34); band(470, 26);
    for (let x = 12; x < 512; x += 40) { g.fillStyle = '#f4c51b'; g.save(); g.translate(x, 228); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore(); }
    g.fillStyle = '#f4c51b'; g.fillRect(0, 0, 512, 10);
    return mkTex(c);
  },
  // ---------- Tissus des personnages (motifs dessinés pour le jeu, inspirés des tenues ; aucune copie d'un tissu précis) ----------
  gandoura() { // bazin clair à reflets, broderie dorée et turquoise au col et en bande verticale
    const [c, g] = cv(512, 512);
    g.fillStyle = '#ece6d6'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) { g.fillStyle = `rgba(255,255,255,${.05 + Math.random() * .08})`; g.fillRect(0, y, 512, 1); }
    speckle(g, 512, 512, ['#e2dccb', '#f4efe2'], 2500, 1, 2, .5);
    const emb = (x, y, w, h) => { g.save(); g.fillStyle = '#c8962a'; g.fillRect(x, y, w, 3); g.fillRect(x, y + h - 3, w, 3);
      for (let i = x + 8; i < x + w - 6; i += 16) { g.strokeStyle = '#1f8a86'; g.lineWidth = 2; g.beginPath(); g.moveTo(i, y + h / 2); g.lineTo(i + 6, y + 5); g.lineTo(i + 12, y + h / 2); g.lineTo(i + 6, y + h - 5); g.closePath(); g.stroke(); g.fillStyle = '#c8962a'; g.fillRect(i + 5, y + h / 2 - 1, 3, 3); } g.restore(); };
    emb(0, 0, 512, 22); emb(0, 486, 512, 22);
    for (const x of [118, 374]) { g.save(); g.translate(x, 22); g.fillStyle = '#c8962a'; g.fillRect(-2, 0, 4, 200); for (let y = 10; y < 200; y += 18) { g.strokeStyle = '#1f8a86'; g.lineWidth = 2; g.beginPath(); g.arc(0, y, 6, 0, 6.28); g.stroke(); } g.restore(); }
    return mkTex(c);
  },
  toghu() { // toghu du Nord-Ouest : velours noir, broderies géométriques rouge, jaune, orange, blanc (création inspirée, pas un motif copié)
    const [c, g] = cv(512, 512);
    g.fillStyle = '#121012'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .035})`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); } // reflets du velours
    const cols = ['#d3192b', '#f2c01e', '#e8731e', '#f2eee4', '#1f8a3a'];
    const band = (y, h) => {
      g.fillStyle = cols[1]; g.fillRect(0, y, 512, 3); g.fillRect(0, y + h - 3, 512, 3);
      for (let x = 0, i = 0; x < 512; x += 32, i++) { // losanges et triangles alternés, « yeux » au centre
        const cx = x + 16, cy = y + h / 2, col = cols[i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 3];
        g.fillStyle = col; g.beginPath(); g.moveTo(cx, y + 6); g.lineTo(x + 30, cy); g.lineTo(cx, y + h - 6); g.lineTo(x + 2, cy); g.closePath(); g.fill();
        g.fillStyle = '#121012'; g.beginPath(); g.arc(cx, cy, h * .14, 0, 6.28); g.fill(); g.fillStyle = cols[1]; g.beginPath(); g.arc(cx, cy, h * .07, 0, 6.28); g.fill();
        g.fillStyle = cols[4]; g.fillRect(x, y + 4, 3, 3); g.fillRect(x, y + h - 7, 3, 3);
      }
      g.strokeStyle = cols[3]; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + (x / 8 % 2 ? 1 : h - 1)); g.stroke();
    };
    band(200, 56); band(452, 60);
    g.fillStyle = cols[0]; g.fillRect(0, 196, 512, 3); g.fillRect(0, 446, 512, 4);
    return mkTex(c);
  },
  sanja() { // sanja des hommes sawa : pagne noir (tissage discret, liseré)
    const [c, g] = cv(512, 512);
    g.fillStyle = '#141416'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) { g.fillStyle = `rgba(255,255,255,${.02 + Math.random() * .025})`; g.fillRect(0, y, 512, 1); }
    for (let x = 0; x < 512; x += 3) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, 0, 1, 512); }
    g.fillStyle = '#3a3a40'; g.fillRect(0, 496, 512, 4); g.fillRect(0, 504, 512, 2);
    return mkTex(c);
  },
  madras() { // pagne à carreaux (sanja des Sawa), rouge, or et bleu
    const [c, g] = cv(512, 512);
    g.fillStyle = '#b81f2a'; g.fillRect(0, 0, 512, 512);
    const st = (p, w, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.fillRect(p, 0, w, 512); g.fillRect(0, p, 512, w); g.globalAlpha = 1; };
    for (let k = 0; k < 512; k += 128) { st(k + 10, 34, '#f2b51e', .55); st(k + 52, 10, '#1d3f8a', .7); st(k + 70, 4, '#ffffff', .6); st(k + 86, 22, '#2a7a3a', .45); st(k + 116, 3, '#111111', .5); }
    for (let y = 0; y < 512; y += 2) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, y, 512, 1); }
    return mkTex(c);
  },
  obom() { // étoffe d'écorce battue : fibres, marques du battoir
    const [c, g] = cv(512, 512);
    g.fillStyle = '#8a5a34'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { const y = Math.random() * 512; g.strokeStyle = Math.random() < .5 ? 'rgba(60,34,16,.35)' : 'rgba(176,124,78,.3)'; g.lineWidth = Math.random() * 2 + .5; g.beginPath(); g.moveTo(Math.random() * 512, y); g.lineTo(Math.random() * 512, y + Math.random() * 6 - 3); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(70,40,20,.18)'; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 30 + Math.random() * 40, 8 + Math.random() * 10, 0, 0, 6.28); g.fill(); }
    g.fillStyle = '#5a3418'; g.fillRect(0, 0, 512, 8); g.fillRect(0, 504, 512, 8);
    return mkTex(c);
  },
  raffia() { // franges de raphia (transparentes entre les brins) ; haut du dessin = taille
    const [c, g] = cv(512, 256);
    g.fillStyle = '#7a5a2e'; g.fillRect(0, 0, 512, 22);
    for (let x = 0; x < 512; x += 2.2) { const len = 200 + Math.random() * 54, col = ['#d8bf86', '#c9ad70', '#e6d29c', '#b8995a'][Math.random() * 4 | 0];
      g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, 14); g.quadraticCurveTo(x + Math.random() * 6 - 3, 120, x + Math.random() * 8 - 4, len); g.stroke(); }
    g.fillStyle = '#5a3a18'; for (let x = 6; x < 512; x += 24) { g.beginPath(); g.ellipse(x, 11, 7, 5, 0, 0, 6.28); g.fill(); g.fillStyle = '#f2ead6'; g.beginPath(); g.ellipse(x, 11, 4, 3, 0, 0, 6.28); g.fill(); g.fillStyle = '#5a3a18'; } // cauris sur la ceinture
    return mkTex(c);
  },
  ndop() { // tissu ndop : fond indigo, motifs blancs en réserve (cercles, losanges, lignes), un peu irréguliers
    const [c, g] = cv(512, 512);
    g.fillStyle = '#1c2a62'; g.fillRect(0, 0, 512, 512);
    speckle(g, 512, 512, ['#16224f', '#24346f'], 3000, 1, 3, .6);
    g.strokeStyle = '#e8ecf4'; g.fillStyle = '#e8ecf4';
    const j = () => Math.random() * 2 - 1;
    for (let by = 0; by < 512; by += 128) for (let bx = 0; bx < 512; bx += 128) {
      const k = ((bx + by) / 128) % 3; g.lineWidth = 3;
      if (k === 0) for (let r = 14; r < 56; r += 14) { g.beginPath(); g.arc(bx + 64 + j(), by + 64 + j(), r, 0, 6.28); g.stroke(); }
      else if (k === 1) { for (let i = 0; i < 4; i++) { const d = 12 + i * 13; g.beginPath(); g.moveTo(bx + 64, by + 64 - d); g.lineTo(bx + 64 + d, by + 64); g.lineTo(bx + 64, by + 64 + d); g.lineTo(bx + 64 - d, by + 64); g.closePath(); g.stroke(); } }
      else { for (let x = bx + 12; x < bx + 120; x += 16) for (let y = by + 12; y < by + 120; y += 16) { g.beginPath(); g.arc(x + j(), y + j(), 3.5, 0, 6.28); g.fill(); } }
      g.lineWidth = 4; g.beginPath(); g.moveTo(bx, by + 2); g.lineTo(bx + 128, by + 2); g.moveTo(bx + 2, by); g.lineTo(bx + 2, by + 128); g.stroke();
    }
    return mkTex(c);
  },
  // ---------- Tenues d'après les photos de référence du commanditaire (9 déc. 2026) : couleurs et dispositions reprises, motifs redessinés ----------
  // Rappels d'UV : robe = 2 tours de texture (avant et arrière au bord x = 0/512) ; buste (makeTorso) = 1 tour, avant à x = 256, haut = cou ;
  // manches et jambes = 1 tour, haut de l'image = épaule / hanche.
  toghuRed() { return toghuRedTex('robe'); },
  toghuRedTorso() { return toghuRedTex('torso'); },
  toghuSleeve() { return toghuRedTex('sleeve'); },
  zebra() { // rayures blanches irrégulières sur fond noir-indigo (bonnet, panneau central du toghu)
    const [c, g] = cv(256, 256); g.fillStyle = '#16182a'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#eef0f4'; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x0 = Math.random() * 256, w = 3 + Math.random() * 6; g.lineWidth = w; g.beginPath(); g.moveTo(x0, -10);
      for (let y = 0; y <= 266; y += 20) g.lineTo(x0 + Math.sin(y / 40 + i) * 14 + R(-4, 4), y); g.stroke(); }
    return mkTex(c);
  },
  boubouBlue() { return boubouTex('robe'); },
  boubouTorso() { return boubouTex('torso'); },
  boubouSleeve() { return boubouTex('sleeve'); },
  pagneNord() { // pagne imprimé du pantalon : ocre, volutes brunes et noires
    const [c, g] = cv(256, 256); g.fillStyle = '#d99a1e'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 6 + Math.random() * 14;
      g.strokeStyle = i % 3 ? '#5a2e10' : '#111'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 4.5); g.stroke(); g.fillStyle = '#7a3a12'; g.beginPath(); g.arc(x, y, r * .3, 0, 6.28); g.fill(); }
    return mkTex(c);
  },
  turbanCloth() { // étoffe blanche du turban, plis et fines rayures roses
    const [c, g] = cv(256, 256); g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 6) { g.fillStyle = `rgba(160,150,140,${.05 + Math.random() * .1})`; g.fillRect(0, y, 256, 2); }
    g.fillStyle = 'rgba(196,72,92,.75)'; for (const y of [40, 48, 180, 188]) g.fillRect(0, y, 256, 3);
    return mkTex(c);
  },
  ndopZ() { return ndopTex('robe'); },
  ndopTorso() { return ndopTex('torso'); },
  ndopCap() { return ndopTex('cap'); },
  sawaShirt() { // chemise blanche sawa : plastron brodé ton sur ton, col
    const [c, g] = cv(512, 512); g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) { g.fillStyle = `rgba(0,0,0,${Math.random() * .025})`; g.fillRect(0, y, 512, 1); }
    g.strokeStyle = '#cfcabd'; g.lineWidth = 2;
    for (const x of [222, 290]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let y = 30; y < 470; y += 26) { g.beginPath(); g.moveTo(256, y); g.lineTo(272, y + 12); g.lineTo(256, y + 24); g.lineTo(240, y + 12); g.closePath(); g.stroke(); g.fillStyle = '#bdb8aa'; g.fillRect(254, y + 10, 4, 4); }
    for (const x of [198, 314]) for (let y = 40; y < 300; y += 18) { g.beginPath(); g.arc(x, y, 5, 0, 6.28); g.stroke(); }
    g.fillStyle = '#e6e2d6'; g.fillRect(0, 0, 512, 14);
    return mkTex(c);
  },
  sawaSleeve() { // manche blanche, liseré doré au-dessus du coude
    const [c, g] = cv(256, 256); g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#d0a23a'; g.fillRect(0, 96, 256, 7); g.fillStyle = '#a87a1e'; g.fillRect(0, 103, 256, 2);
    g.fillStyle = '#d8d3c6'; g.fillRect(0, 238, 256, 18);
    return mkTex(c);
  },
  sanjaWave() { // sanja noir brillant à vagues (reflets type paillettes)
    const [c, g] = cv(512, 512); g.fillStyle = '#0c0c0f'; g.fillRect(0, 0, 512, 512);
    for (let y = 10; y < 520; y += 22) { g.strokeStyle = `rgba(190,190,205,${.22 + Math.random() * .12})`; g.lineWidth = 3; g.beginPath();
      for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x / 512 * Math.PI * 8 + y * .05) * 7); g.stroke(); }
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .35})`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    return mkTex(c);
  },
  leopard() { return leopardTex(256, false); },
  leopardVest() { return leopardTex(512, true); },
  raffiaWeave() { // tunique en raphia tissé, franges en bas (transparentes entre les brins)
    const [c, g] = cv(512, 512); weave(g, 0, 0, 512, 410);
    g.fillStyle = '#8a6a3a'; g.fillRect(0, 404, 512, 8);
    for (let x = 0; x < 512; x += 2.4) { g.strokeStyle = ['#d8bf86', '#c9ad70', '#e6d29c', '#b8995a'][Math.random() * 4 | 0]; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, 410); g.lineTo(x + R(-3, 3), 470 + Math.random() * 40); g.stroke(); }
    return mkTex(c);
  },
  raffiaBand() { // bande de raphia à cauris (bonnet)
    const [c, g] = cv(256, 64); weave(g, 0, 0, 256, 64);
    for (let x = 10; x < 256; x += 24) cowrie(g, x, 32, 7);
    return mkTex(c);
  },
  bagLogo() { // écusson du sac : nom du jeu sur fond sombre, bande à chevrons rouge-jaune-vert
    const [c, g] = cv(256, 184);
    g.fillStyle = '#20160f'; g.beginPath(); g.roundRect(4, 4, 248, 176, 22); g.fill();
    g.strokeStyle = '#f2c01e'; g.lineWidth = 5; g.beginPath(); g.roundRect(8, 8, 240, 168, 18); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = "900 54px 'Lilita One', 'Arial Black', sans-serif"; g.fillStyle = '#ffffff'; g.fillText('La Waka', 128, 52);
    g.font = "900 50px 'Lilita One', 'Arial Black', sans-serif"; g.fillStyle = '#f6c21c'; g.font = "900 42px 'Lilita One', 'Arial Black', sans-serif"; g.fillText('du Maka’a', 128, 100);
    for (let x = 16, i = 0; x < 240; x += 18, i++) { g.fillStyle = ['#d3192b', '#f2c01e', '#138a48'][i % 3]; g.beginPath(); g.moveTo(x, 162); g.lineTo(x + 9, 136); g.lineTo(x + 18, 162); g.fill(); }
    return mkTex(c);
  },
  shirtWax() {
    const [c, g] = cv(512, 512);
    g.fillStyle = '#e0701b'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 * 32; x < 512; x += 64) {
      g.fillStyle = '#1f3c8a'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill();
      g.fillStyle = '#f6d21e'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill();
      g.fillStyle = '#b3172a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    }
    return mkTex(c);
  },
  shirtSun() {
    const [c, g] = cv(512, 512);
    g.fillStyle = '#f2f0e8'; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#0d7a43'; g.fillRect(0, 0, 512, 60); g.fillRect(0, 452, 512, 60);
    g.fillStyle = '#d3192b'; g.fillRect(0, 60, 512, 14); g.fillRect(0, 438, 512, 14);
    for (let x = 0; x < 512; x += 64) { g.fillStyle = '#f4c51b'; g.beginPath(); g.arc(x + 32, 250, 26, 0, 7); g.fill(); }
    return mkTex(c);
  },
  headband() {
    const [c, g] = cv(256, 32);
    g.fillStyle = '#c8172a'; g.fillRect(0, 0, 256, 32);
    for (let x = 0; x < 256; x += 16) { g.fillStyle = '#f4c51b'; g.beginPath(); g.moveTo(x, 26); g.lineTo(x + 8, 8); g.lineTo(x + 16, 26); g.fill(); g.fillStyle = '#111'; g.fillRect(x + 6, 20, 4, 4); }
    return mkTex(c);
  },
  socks() {
    const [c, g] = cv(64, 64);
    ['#f4f4f0', '#138a48', '#d3192b', '#f4c51b', '#f4f4f0'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 13, 64, 13); });
    return mkTex(c);
  },
  flag() {
    const [c, g] = cv(96, 64);
    g.fillStyle = '#007a5e'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#ce1126'; g.fillRect(32, 0, 32, 64); g.fillStyle = '#fcd116'; g.fillRect(64, 0, 32, 64);
    g.fillStyle = '#fcd116'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; g.lineTo(48 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    g.fill();
    return mkTex(c);
  },
  coin() { // pièce virtuelle du jeu : emblème soleil (aucune valeur faciale, aucune ressemblance avec une vraie pièce)
    const [c, g] = cv(256, 256);
    const gr = g.createRadialGradient(100, 90, 10, 128, 128, 128); gr.addColorStop(0, '#fff3a6'); gr.addColorStop(.55, '#f2c230'); gr.addColorStop(1, '#b07a0e');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.strokeStyle = '#9a6a08'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke();
    g.fillStyle = 'rgba(154,106,8,.55)'; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; g.beginPath(); g.arc(128 + Math.cos(a) * 117, 128 + Math.sin(a) * 117, 2.6, 0, 7); g.fill(); }
    // soleil : disque et 12 rayons en relief
    g.save(); g.translate(128, 128);
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = i % 2 ? '#c88a10' : '#d89a14'; g.beginPath(); g.moveTo(-11, -44); g.lineTo(0, -94); g.lineTo(11, -44); g.fill(); g.fillStyle = 'rgba(255,245,190,.55)'; g.beginPath(); g.moveTo(-3, -46); g.lineTo(0, -86); g.lineTo(2, -46); g.fill(); }
    const sg = g.createRadialGradient(-12, -14, 4, 0, 0, 42); sg.addColorStop(0, '#fff7c8'); sg.addColorStop(.6, '#f0b820'); sg.addColorStop(1, '#b8780c');
    g.fillStyle = sg; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); g.strokeStyle = '#9a6a08'; g.lineWidth = 4; g.stroke();
    g.restore();
    return mkTex(c);
  },
  spark() {
    const [c, g] = cv(64, 64);
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return mkTex(c);
  },
  blob() { // ombre de contact sous le personnage
    const [c, g] = cv(128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.6, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return mkTex(c);
  },
};

// ---------- aides de dessin des tenues ----------
function cowrie(g, x, y, r) { g.fillStyle = '#f4eedc'; g.beginPath(); g.ellipse(x, y, r, r * 1.35, 0, 0, 6.28); g.fill(); g.strokeStyle = '#8a7a60'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); }
function weave(g, x0, y0, w, h) { // raphia tissé : fond paille, fils verticaux et trame
  g.fillStyle = '#cdb489'; g.fillRect(x0, y0, w, h);
  for (let x = x0; x < x0 + w; x += 4) { g.fillStyle = ['#c2a679', '#d8c39a', '#b89c6c'][Math.random() * 3 | 0]; g.fillRect(x, y0, 2, h); }
  for (let y = y0; y < y0 + h; y += 5) { g.fillStyle = 'rgba(90,60,30,.12)'; g.fillRect(x0, y, w, 1); }
  for (let x = x0 + 30; x < x0 + w; x += 64) { g.fillStyle = 'rgba(120,80,40,.35)'; g.fillRect(x, y0, 3, h); }
}
function triRow(g, y, h, w, fill, edge) { // rangée de triangles (dents de scie), contour
  for (let x = 0; x < w; x += h) { g.fillStyle = fill; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + h / 2, y); g.lineTo(x + h, y + h); g.closePath(); g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 2; g.stroke(); } }
}
function toghuRedTex(kind) { // toghu rouge (réf. tenue anglophone du NW) : rouge, triangles noirs cernés de jaune, filets vert et jaune, panneau rayé noir et blanc
  const W = kind === 'sleeve' ? 256 : 512, H = kind === 'sleeve' ? 256 : 512, [c, g] = cv(W, H);
  g.fillStyle = '#c4141e'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .06})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  const band = (y, h) => { g.fillStyle = '#121012'; g.fillRect(0, y, W, h); triRow(g, y + 4, h / 2 - 4, W, '#f2c01e', null); triRow(g, y + h / 2, h / 2 - 4, W, '#c4141e', '#f2c01e');
    g.fillStyle = '#1f8a3a'; g.fillRect(0, y, W, 3); g.fillRect(0, y + h - 3, W, 3); };
  const zeb = (x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#121218'; g.fillRect(x, y, w, h); g.strokeStyle = '#f2f2f0'; g.lineCap = 'round';
    for (let i = 0; i < w / 9; i++) { const x0 = x + i * 9 + R(-2, 2); g.lineWidth = 2.5 + Math.random() * 3; g.beginPath(); g.moveTo(x0, y); for (let yy = y; yy <= y + h; yy += 16) g.lineTo(x0 + Math.sin(yy / 30 + i) * 6, yy); g.stroke(); }
    g.restore(); g.fillStyle = '#f2c01e'; g.fillRect(x - 3, y, 3, h); g.fillRect(x + w, y, 3, h); };
  if (kind === 'robe') { band(30, 46); band(150, 30); band(300, 46); band(430, 60); g.fillStyle = '#e8731e'; for (const y of [118, 270, 404]) g.fillRect(0, y, W, 6); zeb(0, 0, 34, 300); zeb(478, 0, 34, 300); }
  else if (kind === 'torso') { band(0, 40); band(300, 34); g.fillStyle = '#e8731e'; g.fillRect(0, 270, W, 6); zeb(196, 40, 120, 472); for (const x of [110, 402]) { g.fillStyle = '#121012'; g.fillRect(x - 14, 60, 28, 230); triRow(g, 64, 14, 0, '#f2c01e'); } }
  else { band(10, 40); band(120, 26); zeb(0, 196, 256, 46); g.fillStyle = '#c4141e'; g.fillRect(0, 242, 256, 14); }
  return mkTex(c);
}
function boubouTex(kind) { // grand boubou bleu ciel (réf. tenue du Nord) : broderies en bandes multicolores, poche brodée
  const W = kind === 'sleeve' ? 256 : 512, H = 512, [c, g] = cv(W, H);
  g.fillStyle = '#8db4da'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '40,70,110'},${.05 + Math.random() * .08})`; g.lineWidth = 2 + Math.random() * 6; const x = Math.random() * W; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + R(-30, 30), H / 2, x + R(-20, 20), H); g.stroke(); } // plis et reflets du bazin
  const cols = ['#d3192b', '#f2c01e', '#1f8a3a', '#111', '#f4f0e6', '#e8731e', '#6a2a8a'];
  const stripes = (x, y, w, h, vertical = true) => { const n = Math.floor((vertical ? w : h) / 4); for (let i = 0; i < n; i++) { g.fillStyle = cols[(i * 3 + (i >> 2)) % cols.length]; vertical ? g.fillRect(x + i * 4, y, 3, h) : g.fillRect(x, y + i * 4, w, 3); } };
  const pocket = (x, y, w, h) => { g.fillStyle = '#1d1a18'; g.fillRect(x, y, w, h); const s = w / 3;
    for (let i = 0; i < 3; i++) for (let j = 0; j < Math.floor(h / s); j++) { const xx = x + i * s, yy = y + j * s; g.fillStyle = cols[(i + j * 2) % 6]; g.fillRect(xx + 3, yy + 3, s - 6, s - 6);
      g.strokeStyle = cols[(i + j + 3) % 6]; g.lineWidth = 3; g.beginPath(); g.arc(xx + s / 2, yy + s / 2, s * .28, 0, 6.28); g.stroke(); g.fillStyle = '#f4f0e6'; g.beginPath(); g.arc(xx + s / 2, yy + s / 2, s * .08, 0, 6.28); g.fill(); }
    g.strokeStyle = '#f2c01e'; g.lineWidth = 3; g.strokeRect(x, y, w, h); };
  if (kind === 'robe') { stripes(0, 0, 36, 300); stripes(476, 0, 36, 120); pocket(430, 20, 66, 270); g.fillStyle = '#f2c01e'; g.fillRect(0, 500, W, 4); }
  else if (kind === 'torso') { stripes(232, 0, 48, 512); stripes(150, 0, 30, 70, false); stripes(330, 0, 30, 70, false); g.fillStyle = '#f4f0e6'; g.beginPath(); g.ellipse(256, 0, 30, 26, 0, 0, 3.15); g.fill(); pocket(284, 300, 64, 212); }
  else { stripes(0, 40, 256, 48, false); stripes(0, 470, 256, 24, false); }
  return mkTex(c);
}
function ndopTex(kind) { // ndop (réf. tenue bamiléké) : indigo, lignes blanches ondulées et irrégulières, roue, frise de signes, franges
  const W = kind === 'cap' ? 256 : 512, H = kind === 'cap' ? 128 : 512, [c, g] = cv(W, H);
  g.fillStyle = '#212c5e'; g.fillRect(0, 0, W, kind === 'robe' ? 440 : H);
  speckle(g, W, kind === 'robe' ? 440 : H, ['#1a2450', '#2a376c'], 2000, 1, 3, .6);
  g.strokeStyle = '#e6eaf2'; g.lineCap = 'round';
  const wavy = (x0, y0, y1, amp) => { g.lineWidth = 3 + Math.random() * 2; g.beginPath(); g.moveTo(x0, y0); for (let y = y0; y <= y1; y += 12) g.lineTo(x0 + Math.sin(y / 26 + x0) * amp + R(-2, 2), y); g.stroke(); };
  if (kind === 'cap') { for (let y = 8; y < H; y += 18) { g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, y + Math.sin(x / 20 + y) * 4); g.stroke(); } return mkTex(c); }
  const bottom = kind === 'robe' ? 330 : H;
  for (let x = 8; x < W; x += 22) wavy(x, kind === 'robe' ? 0 : 20, bottom, 5 + Math.random() * 6);
  if (kind === 'torso') { g.fillStyle = '#212c5e'; g.beginPath(); g.moveTo(226, 0); g.lineTo(256, 70); g.lineTo(286, 0); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(222, 0); g.lineTo(256, 76); g.lineTo(290, 0); g.stroke(); }
  if (kind === 'robe') {
    for (const cx of [120, 376]) { g.fillStyle = '#212c5e'; g.beginPath(); g.arc(cx, 240, 46, 0, 6.28); g.fill(); g.lineWidth = 4; g.beginPath(); g.arc(cx, 240, 42, 0, 6.28); g.stroke();
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.beginPath(); g.moveTo(cx, 240); g.lineTo(cx + Math.cos(a) * 42, 240 + Math.sin(a) * 42); g.stroke(); } } // roue
    g.lineWidth = 4; g.beginPath(); g.moveTo(0, 336); g.lineTo(W, 336); g.moveTo(0, 432); g.lineTo(W, 432); g.stroke();
    for (let x = 12; x < W; x += 34) { g.beginPath(); const k = (x / 34 | 0) % 4; if (k === 0) { g.moveTo(x, 350); g.lineTo(x + 18, 418); g.moveTo(x + 18, 350); g.lineTo(x, 418); } else if (k === 1) { g.moveTo(x, 350); g.lineTo(x, 418); g.moveTo(x, 384); g.lineTo(x + 18, 384); g.lineTo(x + 18, 418); } else if (k === 2) { g.arc(x + 9, 384, 14, 0, 6.28); } else { g.moveTo(x, 418); g.lineTo(x + 9, 350); g.lineTo(x + 18, 418); } g.stroke(); } // frise de signes
    for (let x = 0; x < W; x += 3) { g.strokeStyle = ['#212c5e', '#1a2450', '#2c3a72'][Math.random() * 3 | 0]; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, 438); g.lineTo(x + R(-2, 2), 480 + Math.random() * 30); g.stroke(); } // franges
  }
  return mkTex(c);
}
function leopardTex(S, vest) { // imprimé léopard (réf. tenue maka) ; version gilet : bande avant en raphia à cauris, bas en raphia
  const [c, g] = cv(S, S), k0 = vest ? 1.45 : 1; g.fillStyle = '#b8782c'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < S * S / (1100 * k0 * k0); i++) { const x = Math.random() * S, y = Math.random() * S, r = (6 + Math.random() * 6) * k0;
    g.fillStyle = '#7a4a1a'; g.beginPath(); g.arc(x, y, r * .8, 0, 6.28); g.fill();
    g.strokeStyle = '#150a04'; g.lineWidth = 3.5 * k0; for (let k = 0; k < 4; k++) { const a = k * 1.6 + Math.random(); g.beginPath(); g.arc(x, y, r, a, a + 1.1); g.stroke(); } }
  for (let i = 0; i < S * S / (900 * k0 * k0); i++) { g.fillStyle = '#150a04'; g.beginPath(); g.arc(Math.random() * S, Math.random() * S, (1.5 + Math.random() * 2.5) * k0, 0, 6.28); g.fill(); }
  if (vest) {
    weave(g, 232, 0, 48, S); weave(g, 0, S * .78, S, S * .22);
    for (let y = 30; y < S * .76; y += 26) cowrie(g, 256, y, 7);
    for (let y = S * .5; y < S * .74; y += 22) for (const x of [300, 324, 348]) cowrie(g, x, y, 6); // poche brodée de cauris
    for (let x = 14; x < S; x += 28) cowrie(g, x, S * .84, 7);
    g.fillStyle = '#3a220e'; g.fillRect(226, 0, 6, S * .78); g.fillRect(280, 0, 6, S * .78); g.fillRect(0, S * .78 - 4, S, 5);
  }
  return mkTex(c);
}

export function getTex(name) {
  if (!cache.has(name)) cache.set(name, MAKERS[name]());
  return cache.get(name);
}
// Carte de normales tirée de la luminance de la texture (les zones sombres sont « creusées »).
export function getNormal(name, strength = 2) {
  const key = 'n:' + name;
  if (cache.has(key)) return cache.get(key);
  const src = getTex(name).image, w = src.width, h = src.height;
  const g = src.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, w, h).data;
  const L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255;
  const [c, g2] = cv(w, h), out = g2.createImageData(w, h), o = out.data;
  const at = (x, y) => L[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)) * strength;
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    o[i] = (-dx / l * .5 + .5) * 255; o[i + 1] = (dy / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255;
  }
  g2.putImageData(out, 0, 0);
  const t = mkTex(c, false); cache.set(key, t); return t;
}

// Panneau texte : fond, cadre, lignes. Mis en cache par contenu.
export function signTex(key, { w = 512, h = 256, bg = '#0b6b3a', fg = '#ffffff', border = '#ffffff', lines = [], radius = 24, stars = 0 } = {}) {
  const temp = key.startsWith('dir:');
  if (!temp && cache.has('sign:' + key)) return cache.get('sign:' + key);
  const [c, g] = cv(w, h);
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(0, 0, w, h, radius); g.fill();
  if (border) { g.strokeStyle = border; g.lineWidth = Math.max(6, h * 0.035); g.beginPath(); g.roundRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2, radius * 0.7); g.stroke(); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let y0 = 0; const total = lines.reduce((a, l) => a + l.size * 1.18, 0) + (stars ? h * 0.16 : 0);
  y0 = (h - total) / 2;
  if (stars) {
    const sy = y0 + h * 0.07; g.fillStyle = '#f6c21c';
    for (let i = 0; i < stars; i++) {
      const cx = w / 2 + (i - (stars - 1) / 2) * h * 0.14; g.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? h * 0.025 : h * 0.06; g.lineTo(cx + Math.cos(a) * r, sy + Math.sin(a) * r); }
      g.fill();
    }
    y0 += h * 0.16; g.fillStyle = fg;
  }
  for (const l of lines) {
    g.font = `${l.weight || 900} ${l.size}px ${l.font || "'Lilita One', 'Arial Black', Arial, sans-serif"}`;
    g.fillStyle = l.color || fg;
    let size = l.size;
    while (g.measureText(l.t).width > w * 0.9 && size > 10) { size -= 2; g.font = `${l.weight || 900} ${size}px ${l.font || "'Lilita One', 'Arial Black', Arial, sans-serif"}`; }
    g.fillText(l.t, w / 2, y0 + l.size * 0.59); y0 += l.size * 1.18;
  }
  const t = mkTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  if (temp) t.userData.temp = true; else cache.set('sign:' + key, t);
  return t;
}
