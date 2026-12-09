// Bagofit Sun City, reconstitué d'après les photos fournies (vues aériennes, portail, panneaux).
// Repère du complexe : u = distance depuis la ligne de clôture vers l'intérieur, v = position le long de la route
// (v = 0 au portail, v croissant dans le sens de la course). Les textes des panneaux reprennent ceux des photos.
import * as THREE from 'three';
import { Kit, SH, guarded } from './kit.js';
import * as P0 from './props.js';
const P = guarded(P0); // tout objet de décor posé sur la chaussée d'un autre tronçon est retiré
import { signTex, getTex } from './textures.js';

const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const PINK = 0xe8a49c, PINK2 = 0xdf9890, ROOF = 0x87978f, ROOF_G = 0x4c8f62, LATERITE = 0xae5128, HEDGE = 0x2f6f2a;

// ---------- textures (canvas) ----------
const tx = {};
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const MAKE = {
  stones() { // talus en pierres blanches jointées de noir (entrée du complexe)
    const [c, g] = cv(512, 256); g.fillStyle = '#151515'; g.fillRect(0, 0, 512, 256);
    for (let y = 8; y < 256; y += R(26, 34)) for (let x = R(-10, 10); x < 512; x += R(40, 64)) {
      g.fillStyle = `hsl(40,${R(4, 12)}%,${R(86, 96)}%)`; g.beginPath();
      const w = R(32, 54), h = R(20, 28); for (let a = 0; a < 6.28; a += .7) g.lineTo(x + w / 2 + Math.cos(a) * w / 2 * R(.85, 1), y + h / 2 + Math.sin(a) * h / 2 * R(.85, 1));
      g.fill();
    }
    return tex(c, true);
  },
  tole() { // tôle ondulée gris-vert des toitures
    const [c, g] = cv(256, 256); g.fillStyle = '#8f9d96'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.5, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(255,255,255,.18)'); g.fillStyle = gr; g.fillRect(x, 0, 8, 256); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${R(90, 140)},${R(70, 90)},40,.12)`; g.fillRect(R(0, 256), R(0, 256), R(4, 30), R(10, 60)); } // traces de rouille
    return tex(c, true);
  },
  courts() { // deux terrains côte à côte : fond rose saumon, aires turquoise, raquettes jaunes
    const [c, g] = cv(1024, 512); g.fillStyle = '#d9776f'; g.fillRect(0, 0, 1024, 512);
    for (const ox of [24, 536]) {
      g.fillStyle = '#2f9f8c'; g.fillRect(ox, 40, 464, 432);
      g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(ox, 40, 464, 432); g.beginPath(); g.moveTo(ox, 256); g.lineTo(ox + 464, 256); g.stroke();
      g.beginPath(); g.arc(ox + 232, 256, 50, 0, 7); g.stroke();
      for (const y of [40, 472]) { g.fillStyle = '#f2c21c'; g.beginPath(); g.arc(ox + 232, y, 110, y < 100 ? 0 : Math.PI, y < 100 ? Math.PI : 2 * Math.PI); g.fill(); g.strokeStyle = '#fff'; g.stroke(); }
    }
    return tex(c);
  },
  obus() { // case obus : relief en chevrons sur enduit ocre, base peinte de motifs colorés
    const [c, g] = cv(512, 512); g.fillStyle = '#b8683a'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 400; y += 16) for (let x = (y / 16 % 2) * 12; x < 512; x += 24) { g.fillStyle = 'rgba(80,30,10,.45)'; g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x + 12, y + 2); g.lineTo(x + 24, y + 14); g.lineTo(x + 12, y + 9); g.fill(); g.fillStyle = 'rgba(255,200,150,.25)'; g.fillRect(x + 10, y + 2, 4, 3); }
    const cols = ['#f2c21c', '#3aa0d8', '#ffffff', '#e8d020']; // bas de la case (photo : jaune à pois noirs, bleu, blanc)
    for (let i = 0; i < 4; i++) { g.fillStyle = cols[i]; g.fillRect(i * 128, 400, 128, 112); }
    g.fillStyle = '#151515'; for (let i = 0; i < 26; i++) { const x = R(0, 128), y = R(410, 505); g.beginPath(); g.ellipse(x, y, 6, 10, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#151515'; g.lineWidth = 4; for (let x = 270; x < 380; x += 22) { g.beginPath(); g.moveTo(x, 410); g.lineTo(x + 11, 500); g.lineTo(x + 22, 410); g.stroke(); }
    g.fillStyle = '#1a1a1a'; g.fillRect(0, 396, 512, 6);
    return tex(c, true);
  },
  bscLetters() { // « BIENVENUE BSC WELCOME » (lettres en volume, couleurs de la photo)
    const [c, g] = cv(2048, 256);
    const parts = [['BIENVENUE', '#2a9faa', 0, 900], ['BSC', '#a8182a', 900, 380], ['WELCOME', '#f2c21c', 1280, 768]];
    g.font = "900 200px 'Lilita One', 'Arial Black', Arial, sans-serif"; g.textBaseline = 'middle'; g.textAlign = 'center';
    for (const [t, col, x0, w] of parts) {
      const sp = w / t.length;
      [...t].forEach((ch, i) => { const x = x0 + sp * (i + .5); g.lineWidth = 14; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(ch, x, 140); g.fillStyle = col; g.fillText(ch, x, 136); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillText(ch, x - 3, 130); });
    }
    return tex(c);
  },
  banner() { return signTex('bscBanner', { w: 1024, h: 128, bg: '#1f4f9e', fg: '#ffffff', border: '#f6c21c', radius: 6, lines: [{ t: 'BIENVENUE À BAGOFIT SUN CITY', size: 74 }] }); },
  hotel() { return signTex('bscHotel', { w: 512, h: 256, bg: '#0f3f26', fg: '#ffffff', border: '#e8e8e8', radius: 8, lines: [{ t: 'HOTEL ★★★', size: 70, color: '#f6d690' }, { t: 'BAGOFIT SUN CITY', size: 60 }] }); },
  stade() { // panneau blanc encadré de béton gris, comme sur la photo
    const [c, g] = cv(512, 400); g.fillStyle = '#7b7d7f'; g.fillRect(0, 0, 512, 400); g.fillStyle = '#f7f7f2'; g.fillRect(18, 18, 476, 176); g.fillRect(18, 206, 476, 176);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#1d7a3a'; g.font = "900 56px 'Lilita One', 'Arial Black', Arial"; g.fillText('BIENVENUE', 256, 56); g.font = "900 40px 'Lilita One', 'Arial Black', Arial"; g.fillText('À', 256, 102); g.fillText('BAGOFIT  SUN  CITY', 256, 152);
    g.fillStyle = '#c8172a'; g.font = "900 66px 'Lilita One', 'Arial Black', Arial"; g.fillText('STADE', 256, 252); g.font = "900 46px 'Lilita One', 'Arial Black', Arial"; g.fillText('Jean SEMBONG', 256, 312);
    g.fillStyle = '#555'; g.beginPath(); g.moveTo(200, 352); g.lineTo(240, 330); g.lineTo(240, 345); g.lineTo(312, 345); g.lineTo(312, 359); g.lineTo(240, 359); g.lineTo(240, 374); g.fill();
    return tex(c);
  },
  fence() { // grillage vert des terrains
    const [c, g] = cv(128, 128); g.strokeStyle = 'rgba(40,110,60,.95)'; g.lineWidth = 3;
    for (let i = -128; i < 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); }
    const t = tex(c, true); return t;
  },
};
const T = (k) => (tx[k] ||= MAKE[k]());
const matCache = {};
function mat(key, o) { return (matCache[key] ||= new THREE.MeshStandardMaterial(o)); }

let _gable;
const gable = () => (_gable ||= Object.assign(new THREE.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), { userData: { shared: true } }));
// toit à quatre pans aligné sur les axes du monde (sx le long de x, sz le long de z)
function hipRoof(sx, sz, h, over = .6) {
  const a = sx / 2 + over, b = sz / 2 + over, r = Math.max(0, Math.abs(a - b)), alongX = a > b;
  const top = alongX ? [[-r, 0], [r, 0]] : [[0, -r], [0, r]];
  const v = [], uv = [];
  const quad = (p) => { for (const q of p) { v.push(q[0], q[1], q[2]); uv.push(q[0] * .25 + q[2] * .0, q[2] * .25 + q[1] * .25); } };
  const c = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], T0 = [top[0][0], h, top[0][1]], T1 = [top[1][0], h, top[1][1]];
  if (alongX) {
    quad([c[0], T0, T1, c[0], T1, c[1]]); quad([c[3], c[2], T1, c[3], T1, T0]); quad([c[0], c[3], T0]); quad([c[1], T1, c[2]]);
  } else {
    quad([c[0], c[1], T0]); quad([c[3], T1, c[2]]); quad([c[0], T0, T1, c[0], T1, c[3]]); quad([c[1], c[2], T1, c[1], T1, T0]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}

export function buildBSC(world, seg, k, turnSide) {
  const side = -turnSide, gs = 32, near = 7.7, xw = near + 3, L = seg.L;
  seg.bscSide = side; seg.gateS = gs;
  const X = (u) => side * (xw + u), Z = (v) => -(gs + v);
  const meshes = [];
  const box = (u0, u1, v0, v1, y0, y1, color, o = {}) => k.add(SH.box, { x: X((u0 + u1) / 2), y: (y0 + y1) / 2, z: Z((v0 + v1) / 2), sx: Math.abs(u1 - u0), sy: y1 - y0, sz: Math.abs(v1 - v0), color, ...o });
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; m.userData.own = true; meshes.push(m); return m; };
  const roof = (u0, u1, v0, v1, y, h, col = ROOF) => { const m = add(new THREE.Mesh(hipRoof(Math.abs(u1 - u0), Math.abs(v1 - v0), h), mat('tole' + col, { map: T('tole'), color: col === ROOF ? 0xffffff : col, roughness: .55, metalness: .35, side: THREE.DoubleSide }))); m.position.set(X((u0 + u1) / 2), y, Z((v0 + v1) / 2)); };
  const faceRoad = side > 0 ? -Math.PI / 2 : Math.PI / 2; // plan tourné vers la route
  const plane = (w, h, map, x, y, z, ry, o = {}) => { const mt = new THREE.MeshStandardMaterial({ map, roughness: .6, ...o }); mt.userData.temp = true; const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt), false); m.position.set(x, y, z); m.rotation.y = ry; return m; };

  // --- sols : pelouse, allées en latérite, accès depuis la route ---
  box(0, 100, -70, L - gs + 30, 0, .04, 0x5f9a3a, { vary: .02 });
  box(-(xw - near + .7), 0, -3.2, 3.2, 0, .05, LATERITE, { vary: .03 });       // accès devant le portail
  box(0, 34, -3, 3, .02, .06, LATERITE, { vary: .03 });                       // allée principale
  box(31.5, 36.5, -52, 70, .02, .06, LATERITE, { vary: .03 });                 // allée transversale
  box(36, 72, 34, 38, .02, .06, LATERITE, { vary: .03 });                      // vers la cour
  for (const sv of [-1, 1]) { // haies taillées, arbustes ronds, arbres au tronc chaulé, lampadaires
    box(2, 30, sv * 3.4, sv * 4, 0, .75, HEDGE, { ao: .3 });
    for (let u = 4; u < 30; u += 3.5) k.add(SH.sph, { x: X(u), y: 1.1, z: Z(sv * 3.7), s: .45, color: 0x3f8a33, ao: .3 });
    for (let u = 6; u < 30; u += 8) { k.add(SH.cyl, { x: X(u), y: .5, z: Z(sv * 6), sx: .16, sy: 1, sz: .16, color: 0xf2f2ea }); k.add(SH.cyl, { x: X(u), y: 2, z: Z(sv * 6), sx: .13, sy: 2, sz: .13, color: 0x6b4c36 }); P.crown(k, X(u), 3.6, Z(sv * 6), 1.5, 0); }
    for (let u = 3; u < 32; u += 9) { k.add(SH.cyl6, { x: X(u), y: 1.8, z: Z(sv * 4.6), sx: .06, sy: 3.6, sz: .06, color: 0x1a1a1a }); k.add(SH.box, { x: X(u), y: 3.65, z: Z(sv * 4.6), sx: .5, sy: .12, sz: .3, color: 0x1a1a1a }); k.add(SH.box, { x: X(u), y: 3.56, z: Z(sv * 4.6), sx: .4, sy: .04, sz: .2, color: 0xfff6d0, mat: 'glow' }); }
  }
  // massif rond sur la pelouse
  k.add(SH.cyl, { x: X(14), y: .06, z: Z(-24), sx: 2.6, sy: .06, sz: 2.6, color: LATERITE }); k.add(SH.cyl, { x: X(14), y: .1, z: Z(-24), sx: 2.8, sy: .04, sz: 2.8, color: 0xf2f2ea });
  P.bush(k, X(14), Z(-24), .8);

  // --- clôture côté route : talus de pierres près du portail, puis mur rose et grille noire ---
  P.fenceSeg(k, X(0), Z(-70), Z(-14), 1.9, PINK); P.fenceSeg(k, X(0), Z(14), Z(L - gs + 20), 1.9, PINK);
  for (const [v0, v1] of [[-14, -3.6], [3.6, 14]]) {
    const len = v1 - v0, g = new THREE.BoxGeometry(1.6, .9, len); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 3, uv.getY(i));
    const t = T('stones'); const m = add(new THREE.Mesh(g, mat('stones', { map: t, roughness: .8 }))); m.position.set(X(-.6), .35, Z((v0 + v1) / 2)); m.rotation.z = side * .25;
  }
  // --- portail : piliers roses, chapeaux, grilles noires ouvertes, guérite ---
  for (const sv of [-1, 1]) {
    box(-.5, .5, sv * 3.4, sv * 4.4, 0, 2.7, PINK, { ao: .25 }); box(-.62, .62, sv * 3.28, sv * 4.52, 2.7, 2.9, 0xc8c2b8); k.add(SH.sph, { x: X(0), y: 3.1, z: Z(sv * 3.9), s: .22, color: 0xfff2c0, mat: 'glow' });
    // vantail ouvert vers l'intérieur : cadre + barreaux à pointes
    const v = sv * 3.15;
    box(.4, 3.6, v - .03, v + .03, .15, .25, 0x141414); box(.4, 3.6, v - .03, v + .03, 1.2, 1.28, 0x141414); box(.4, 3.6, v - .03, v + .03, 2.3, 2.38, 0x141414);
    for (let u = .5; u < 3.6; u += .17) { box(u - .02, u + .02, v - .02, v + .02, .15, 2.55, 0x141414, { vary: 0 }); k.add(SH.cone, { x: X(u), y: 2.62, z: Z(v), s: .06, sy: .16, color: 0x141414 }); }
    for (let u = .9; u < 3.6; u += .9) k.add(SH.torus, { x: X(u), y: 1.75, z: Z(v), ry: Math.PI / 2, s: .28, color: 0x141414 });
  }
  // guérite rose, toit gris, porte et fenêtre à barreaux, marches
  box(1, 4.6, 4.8, 8.6, 0, 2.6, PINK, { ao: .25 }); roof(1, 4.6, 4.8, 8.6, 2.6, .7, 0x6f7f78);
  box(2.2, 3.2, 4.74, 4.8, 0, 2, 0x5a3a26); box(.94, 1, 6, 7.6, 1, 1.9, 0x23313a); for (let i = 0; i < 4; i++) box(.9, .96, 6.1 + i * .45, 6.16 + i * .45, 1, 1.9, 0x111111);
  for (let i = 0; i < 3; i++) box(1.9 + i * .0, 3.5, 4.8 - .35 * (i + 1), 4.8 - .35 * i, 0, .18 * (3 - i), 0xe8e4dc);
  // banderole d'accueil, panneau de l'hôtel, oriflammes et drapeaux
  for (const sv of [-1, 1]) k.add(SH.cyl6, { x: X(-.9), y: 2.9, z: Z(sv * 5.4), sx: .07, sy: 5.8, sz: .07, color: 0xdcdcdc });
  plane(10.6, 1, T('banner'), X(-.92), 5.2, Z(0), faceRoad); plane(10.6, 1, T('banner'), X(-.88), 5.2, Z(0), faceRoad + Math.PI); // lisible des deux côtés
  for (const dv of [-1.4, 1.4]) k.add(SH.cyl6, { x: X(-2.2), y: 1.1, z: Z(-7 + dv), sx: .07, sy: 2.2, sz: .07, color: 0x2a2a2a });
  plane(3.4, 1.7, T('hotel'), X(-2.33), 2.2, Z(-7), faceRoad);
  box(-2.3, -2.1, -8.8, -5.2, 1.3, 3.1, 0x0f3f26);
  for (const [v, col] of [[-10, 0xf07a1a], [-12, 0x1a1a1a], [10.2, 0x1f4f9e], [12.4, 0xf07a1a]]) { // oriflammes unies (sans marque)
    k.add(SH.cyl6, { x: X(-1.6), y: 1.6, z: Z(v), sx: .04, sy: 3.2, sz: .04, color: 0x333333 });
    const f = add(new THREE.Mesh(new THREE.PlaneGeometry(.7, 2.6), mat('flag' + col, { color: col, side: THREE.DoubleSide, roughness: .7 })), false); f.position.set(X(-1.6), 1.85, Z(v) + .36); f.rotation.y = faceRoad;
  }
  { k.add(SH.cyl6, { x: X(-1.2), y: 3, z: Z(-16), sx: .05, sy: 6, sz: .05, color: 0xdddddd });
    const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), mat('cmflag', { map: getTex('flag'), side: THREE.DoubleSide, roughness: .7 })), false); fl.position.set(X(-1.2) - side * .76, 5.4, Z(-16)); seg.flag = fl; }

  // --- lettres « BIENVENUE BSC WELCOME » sur leur socle tricolore, côté route ---
  { const v0 = 16, len = 16.2, xs = X(-2.4);
    k.add(SH.box, { x: xs, y: .15, z: Z(v0 + len / 2), sx: 2.4, sy: .3, sz: len + 2, color: 0x5f9a3a });
    const segs = [[0, 7.12, 0x1f8f9a], [7.12, 3.0, 0xc8102e], [10.12, 6.08, 0xf2c21c]];
    for (const [a, l, col] of segs) k.add(SH.box, { x: xs, y: .75, z: Z(v0 + a + l / 2), sx: .8, sy: .9, sz: l, color: col, ao: .2 });
    k.add(SH.cyl, { x: X(-2.82), y: .75, z: Z(v0 + 8.62), rx: Math.PI / 2, rz: Math.PI / 2, s: .3, sy: .02, color: 0xf2c21c }); // étoile (simplifiée)
    for (let i = 0; i < 3; i++) { const m = plane(len, 2.03, T('bscLetters'), xs + side * (-.02 + i * .05), 2.2, Z(v0 + len / 2), faceRoad, { transparent: true, alphaTest: .5, side: THREE.DoubleSide, color: i ? 0x9a9a9a : 0xffffff }); m.castShadow = i === 1; }
  }
  // panneau « Bienvenue à Bagofit Sun City / Stade Jean Sembong », tourné vers le coureur
  { const z = Z(27); k.add(SH.box, { x: X(-2.6), y: .9, z, sx: .3, sy: 1.8, sz: .3, color: 0x7b7d7f }); const m = plane(2.6, 2.03, T('stade'), X(-2.6), 2.6, z + .16, 0); void m; }

  // --- bâtiments ---
  // long bâtiment rose à toit gris, le long de l'allée
  box(8, 34, -16, -9, 0, 3.2, PINK, { ao: .2 }); roof(8, 34, -16, -9, 3.2, 1.8);
  for (let u = 9.5; u < 33; u += 2.6) { box(u, u + 1.3, -9.06, -9, .9, 2.2, 0x2b3a44); box(u - .08, u + 1.38, -9.1, -9.04, .82, .9, 0xf6f2ea); }
  // pavillon à pignons multiples (toits vert argent), murs en brique
  box(10, 24, 10, 20, 0, 3, 0x8a4c34, { ao: .25 });
  for (let i = 0; i < 3; i++) { const g = add(new THREE.Mesh(gable(), mat('pav', { map: T('tole'), color: 0xc8dcd4, metalness: .4, roughness: .45, side: THREE.DoubleSide }))); g.scale.set(15, 2 / 1.5, (10 / 3 + .5) / 1.732); g.position.set(X(17), 3 + .5 * 2 / 1.5, Z(10 + (i + .5) * 10 / 3)); }
  for (let u = 11; u < 24; u += 2.2) box(u, u + 1.1, 9.94, 10, .8, 2.3, 0x3a4a52);
  // grand bâtiment en L autour de la cour, galerie à piliers, kiosque octogonal au centre
  box(44, 80, 52, 60, 0, 3.2, PINK, { ao: .2 }); roof(44, 80, 52, 60, 3.2, 2);
  box(72, 80, 22, 52, 0, 3.2, PINK, { ao: .2 }); roof(72, 80, 22, 52, 3.2, 2);
  for (let u = 45; u < 72; u += 2.4) { box(u, u + .3, 50.6, 50.9, 0, 3, 0xf2eee6); box(u + .7, u + 1.7, 51.94, 52, 1, 2.2, 0x2b3a44); }
  for (let v = 23; v < 50; v += 2.4) { box(70.6, 70.9, v, v + .3, 0, 3, 0xf2eee6); box(71.94, 72, v + .7, v + 1.7, 1, 2.2, 0x2b3a44); }
  box(44, 72, 50.4, 52, 3, 3.15, 0x87978f); box(70.4, 72, 22, 52, 3, 3.15, 0x87978f);
  box(46, 70, 24, 49, .02, .07, 0x79b84a, { vary: .02 });
  for (const [a, b] of [[[46, 24], [70, 49]], [[46, 49], [70, 24]]]) { const du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv); k.add(SH.box, { x: X((a[0] + b[0]) / 2), y: .08, z: Z((a[1] + b[1]) / 2), ry: Math.atan2(dv, side * du), sx: l, sy: .04, sz: 1.2, color: 0xe8dcc8 }); }
  { const cu = 58, cvv = 36.5; k.add(SH.cyl, { x: X(cu), y: .15, z: Z(cvv), sx: 3.6, sy: .3, sz: 3.6, color: 0xe8e0d0 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.add(SH.cyl6, { x: X(cu) + Math.cos(a) * 3, y: 1.5, z: Z(cvv) + Math.sin(a) * 3, sx: .12, sy: 2.7, sz: .12, color: 0xf2eee6 }); }
    const r = add(new THREE.Mesh(new THREE.ConeGeometry(4.3, 2, 8), mat('gaz', { color: 0x4f9a62, roughness: .5, metalness: .2 }))); r.position.set(X(cu), 3.8, Z(cvv)); }
  // terrains de sport près de la route : deux aires rose et turquoise, grillage vert, pylônes d'éclairage
  { const u0 = 6, u1 = 36, v0 = 30, v1 = 60, m = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat('courts', { map: T('courts'), roughness: .7 })), false);
    m.scale.set(u1 - u0, 1, v1 - v0); m.position.set(X((u0 + u1) / 2), .07, Z((v0 + v1) / 2)); if (side < 0) m.rotation.y = Math.PI;
    const fm = mat('fence', { map: T('fence'), transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .8 });
    for (const [a, b, along] of [[v0, v1, 'v'], [u0, u1, 'u']]) for (const at of along === 'v' ? [u0, u1] : [v0, v1]) {
      const l = b - a, g = new THREE.PlaneGeometry(l, 3); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * l / 1.2, uv.getY(i) * 3 / 1.2);
      const f = add(new THREE.Mesh(g, fm), false); f.position.set(along === 'v' ? X(at) : X((a + b) / 2), 1.5, along === 'v' ? Z((a + b) / 2) : Z(at)); f.rotation.y = along === 'v' ? Math.PI / 2 : 0;
      for (let p = a; p <= b; p += 3) k.add(SH.cyl6, { x: along === 'v' ? X(at) : X(p), y: 1.55, z: along === 'v' ? Z(p) : Z(at), sx: .05, sy: 3.1, sz: .05, color: 0x2a5a3a });
    }
    for (const [u, v] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1]]) { k.add(SH.cyl6, { x: X(u), y: 4, z: Z(v), sx: .1, sy: 8, sz: .1, color: 0x9aa0a6 }); k.add(SH.box, { x: X(u), y: 8, z: Z(v), sx: .9, sy: .5, sz: .9, color: 0xeeeeee, mat: 'glow' }); }
    for (const [u, v] of [[u0 + 1.3, v0 + 7.5], [u1 - 1.3, v0 + 7.5], [u0 + 1.3, v1 - 7.5], [u1 - 1.3, v1 - 7.5]]) { k.add(SH.cyl6, { x: X(u), y: 1.6, z: Z(v), sx: .07, sy: 3.2, sz: .07, color: 0x2a2a2a }); k.add(SH.box, { x: X(u + (u < 20 ? .5 : -.5)), y: 3.1, z: Z(v), sx: .06, sy: 1, sz: 1.6, color: 0xf2f2f2 }); }
    for (let i = 0; i < 7; i++) P.person(k, X(R(u0 + 3, u1 - 3)), Z(R(v0 + 3, v1 - 3)), R(0, 6.28), { top: pick([0xd3192b, 0x1f5fb3, 0xf2c01e, 0xffffff, 0x138a48]) });
  }
  // piscine, transats, parasols
  P.pool(k, X(47), Z(-31), 14, 7);
  // trois cases obus (village traditionnel du complexe), mur rose, pergola
  box(16, 42, -51, -50.4, 0, 2.2, PINK2, { ao: .2 });
  for (let i = 0; i < 3; i++) {
    const u = 21 + i * 8, v = -45;
    const pts = []; for (let j = 0; j <= 10; j++) { const t = j / 10; pts.push(new THREE.Vector2(2.6 * Math.pow(1 - t, .62) + (t > .97 ? .25 : 0), t * 6.2)); }
    const m = add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), mat('obus', { map: T('obus'), roughness: .9 }))); m.position.set(X(u), 0, Z(v));
    k.add(SH.cyl, { x: X(u), y: 6.25, z: Z(v), sx: .28, sy: .3, sz: .28, color: 0x9a9a9a });
    box(u - .55, u + .55, -42.55, -42.5, 0, 1.7, 0x2a1a10); k.add(SH.torus, { x: X(u), y: 1.7, z: Z(-42.5), s: .55, sz: .3, color: 0x3aa0d8 });
    box(u - 2.6, u + 2.6, -41.5, -41.4, 2.3, 2.38, 0xc8a060); for (const du of [-2.5, 2.5]) box(u + du - .06, u + du + .06, -41.5, -41.38, 0, 2.3, 0xc8a060);
  }
  // château d'eau (cuves noires) et champ de panneaux solaires
  { const u = 30, v = 24; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(SH.box, { x: X(u + a * 1.2), y: 3, z: Z(v + b * 1.2), sx: .15, sy: 6, sz: .15, color: 0x6a6a6a });
    k.add(SH.box, { x: X(u), y: 6.05, z: Z(v), sx: 3, sy: .15, sz: 3, color: 0x6a6a6a }); for (const a of [-.7, .7]) k.add(SH.cyl, { x: X(u + a), y: 7, z: Z(v), sx: .65, sy: 1.8, sz: .65, color: 0x141414, mat: 'gloss' }); }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) k.add(SH.box, { x: X(58 + c * 3.2), y: 1.1, z: Z(68 + r * 3), rx: -.5, sx: 3, sy: .06, sz: 2, color: 0x1f3a6a, mat: 'gloss', vary: .04 });
  // quads et vélos garés près de la guérite, rails du petit train
  for (let i = 0; i < 3; i++) P.quad(k, X(6 + i * 1.8), Z(-6.5), 0, [0xd3192b, 0x1f5fb3, 0xf2c01e][i]);
  for (let i = 0; i < 4; i++) P.bike(k, X(12 + i * .8), Z(-6.5), 0, [0x138a48, 0xd3192b, 0x1f5fb3, 0xf2c01e][i]);
  for (const du of [-.55, .55]) box(40 + du - .05, 40 + du + .05, -20, 20, .04, .12, 0x4a4a4a, { vary: 0 });
  // jardins : palmiers, fleurs, quelques arbres
  for (let i = 0; i < 16; i++) { const u = R(3, 95), v = R(-65, L - gs + 10); if (u < 40 && Math.abs(v) < 8) continue; if (u < 37 && v > 28 && v < 62) continue; if (Math.random() < .5) P.palm(k, X(u), Z(v), R(.8, 1.1)); else P.mango(k, X(u), Z(v), .9); }
  // palmeraies (palmiers à huile en rangées) au fond et de l'autre côté de la route
  const rows = [3, 4, 5][world.q];
  for (let r = 0; r < rows; r++) for (let v = -60; v < L - gs; v += 8) { if (Math.random() < .85) P.palm(k, X(84 + r * 8 + R(-1, 1)), Z(v + (r % 2) * 4 + R(-1, 1)), R(.85, 1.15)); }
  for (let r = 0; r < rows; r++) for (let v = -60; v < L - gs - 14; v += 7.5) { if (v + gs > L - 10) break; if (Math.random() < .85) P.palm(k, -side * (near + 3 + r * 7.5 + R(-1, 1)), Z(v + (r % 2) * 3.7), R(.85, 1.2)); }
  for (let s = -40; s < L; s += 10) { if (s < L - 20) P.canopyWall(k, -side * R(48, 60), -s, 1.3); P.canopyWall(k, side * R(115, 130), -s, 1.4); }
  // panneaux des activités (texte français et anglais), le long du mur après les terrains
  const panels = [['Piscine', 'Swimming pool'], ['Train touristique', 'Tourist train'], ['Quads & vélos', 'Quads & bikes'], ['Restaurant L\'Autruche', 'Restaurant'], ['Parc de loisirs', 'Leisure park'], ['Espaces sportifs', 'Sports grounds'], ['Ferme agro-pastorale', 'Agro-pastoral farm']];
  panels.forEach(([fr, en], i) => {
    const b = P.signBoard('bscP:' + fr, { w: 512, h: 200, bg: '#2e8a52', fg: '#ffffff', border: '#f6c21c', lines: [{ t: fr, size: 64 }, { t: en, size: 40, color: '#f6d690', weight: 700 }] }, 2.6, 1, 1.2, 2, world.mats);
    b.position.set(X(-1.4), 0, Z(66 + i * 11)); b.rotation.y = side > 0 ? -.6 : .6; b.traverse(o => o.isMesh && (o.userData.own = true)); meshes.push(b);
  });
  // petit train touristique
  { const tk = new Kit(); P.trainLoco(tk); const train = tk.build(world.mats, { cast: true }); train.traverse(o => o.isMesh && (o.userData.own = true));
    train.position.set(X(40), 0, Z(0)); seg.train = train; seg.trainZ0 = Z(0); meshes.push(train); }
  for (const m of meshes) seg.group.add(m);
}

// Éléments réutilisés par le parcours d'entraînement (tour.js)
export { T as bscTex, mat as bscMat, hipRoof, gable };
export function obusHut() {
  const pts = []; for (let j = 0; j <= 10; j++) { const t = j / 10; pts.push(new THREE.Vector2(2.6 * Math.pow(1 - t, .62) + (t > .97 ? .25 : 0), t * 6.2)); }
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 20), mat('obus', { map: T('obus'), roughness: .9 }));
}
