// Bibliothèque d'éléments 3D procéduraux : végétation, architecture, véhicules, obstacles.
// Tout est construit à partir de formes organiques (kit.js) et fusionné par segment.
import * as THREE from 'three';
import { Kit, SH } from './kit.js';
import { getTex, signTex } from './textures.js';
import { M, cloneModel, modelQ } from './assets.js';

const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _one = new THREE.Vector3(1, 1, 1);
export const MX = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _one.clone().setScalar(s));
// Modèles glTF (assets.js) : utilisés dans le décor des segments quand ils sont chargés ; sinon formes procédurales
// maxX : au-delà de cette distance de l'axe, la forme procédurale (quelques cartes) suffit et coûte beaucoup moins de triangles
// en Basse et Moyenne, la limite est rapprochée de la route (×0,78) : seul le premier rang garde les modèles
const useM = (k, logical, x = 0, maxX = 1e9) => (k.allowModels && !k.noModels && Math.abs(x) <= maxX * (modelQ() >= 2 ? 1 : .78) ? M(logical) : null);
const putM = (k, name, x, z, ry = R(0, 6.28), s = 1, y = 0) => { k.models.push({ name, m: MX(x, y, z, ry, s) }); };

export const C = {
  leaf: [0x2f7a2c, 0x3f8f34, 0x23662a, 0x4b9a3a, 0x2b6e30, 0x5aa442],
  leafDark: [0x1d5226, 0x245e2a, 0x193f1e, 0x2a6a2c],
  leafLight: [0x6fb24a, 0x7fbf4f, 0x8ac45a],
  bark: [0x5b4030, 0x6b4c36, 0x4e3a2c, 0x7a5a40],
  barkLight: [0xa59a88, 0xb5ab98, 0x9a8f7c],
  wall: [0xe8c98f, 0xefe6d2, 0x9cc3d5, 0xe6b0a0, 0xe9cf6a, 0xd9a066, 0xc9d9b0, 0xf2f0e8],
  roof: [0x9aa0a4, 0x8d6a4a, 0xa9adb0, 0x7d5a3e, 0x2f7a4a],
  cloth: [0xd3192b, 0x1f5fb3, 0xf2b01e, 0x138a48, 0x7a2f8f, 0xe07020, 0xffffff, 0x2a2a2a, 0x00a0a0],
  skin: [0x4a2e1e, 0x5a3825, 0x3e2618, 0x6a4430],
};

// ---------- Végétation ----------
// Feuillage en « cartes » texturées (atlas peint, voir leaves.js) autour d'un cœur sombre :
// c'est la technique des jeux mobiles pour un feuillage dense et détaillé à faible coût.
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _d = new THREE.Vector3(), _Z = new THREE.Vector3(0, 0, 1);
let CARD = 1;
export function setFoliageDetail(q) { CARD = [.5, .8, 1][q]; }
const TINTS = [0xffffff, 0xeef6d8, 0xdfeccb, 0xf4f0c8, 0xd2e4c0];
export function crown(k, cx, cy, cz, r, tile = 0, tint = pick(TINTS), n) {
  n = Math.max(4, Math.round((n ?? r * r * 2 + 5) * CARD));
  k.add(SH.core, { x: cx, y: cy - r * .05, z: cz, sx: r * .5, sy: r * .4, sz: r * .5, color: 0x2a4a20, vary: .1 });
  for (let i = 0; i < n; i++) {
    _d.set(R(-1, 1), R(-.75, 1), R(-1, 1)).normalize();
    const px = cx + _d.x * r * R(.4, .78), py = cy + _d.y * r * R(.3, .6), pz = cz + _d.z * r * R(.4, .78);
    _d.x += R(-.6, .6); _d.y += R(-.3, .6); _d.z += R(-.6, .6); _d.normalize();
    _qa.setFromUnitVectors(_Z, _d); _qb.setFromAxisAngle(_d, R(0, 6.28)); _qa.premultiply(_qb);
    k.add(SH.card, { x: px, y: py, z: pz, quat: _qa, s: r * R(.85, 1.25), tile, color: tint, nc: [cx, cy, cz], vary: .14 });
  }
  // dessous de la couronne : vu d'en bas (arbres proches de la route), le cœur sombre apparaissait comme un ballon lisse
  if (r > 1.5) for (let i = 0; i < 3; i++) {
    const a = i / 3 * 6.28 + R(0, 1.5);
    _d.set(Math.cos(a) * .55, -1, Math.sin(a) * .55).normalize();
    _qa.setFromUnitVectors(_Z, _d); _qb.setFromAxisAngle(_d, R(0, 6.28)); _qa.premultiply(_qb);
    k.add(SH.card, { x: cx + Math.cos(a) * r * .22, y: cy - r * .3, z: cz + Math.sin(a) * r * .22, quat: _qa, s: r * R(1, 1.25), tile, color: tint, nc: [cx, cy, cz], vary: .14 });
  }
}
export function rainTree(k, x, z, s = 1) {
  const h = R(7, 12) * s, r = R(.32, .55) * s;
  k.add(SH.trunk, { x, y: h / 2, z, sx: r * 2, sy: h, sz: r * 2, color: pick(C.bark), ao: .45 });
  const tint = pick(TINTS), n = 4 + (Math.random() * 3 | 0);
  for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; k.add(SH.cyl6, { x: x + Math.cos(a) * .9 * s, y: h * .82, z: z + Math.sin(a) * .9 * s, rz: Math.cos(a) * .7, rx: -Math.sin(a) * .7, sx: .14 * s, sy: 2.4 * s, sz: .14 * s, color: pick(C.bark) }); }
  for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R(0, 1), d = R(.8, 2.2) * s; crown(k, x + Math.cos(a) * d, h + R(-.8, 1.2) * s, z + Math.sin(a) * d, R(1.9, 2.8) * s, i % 3 === 2 ? 1 : 0, tint); }
  crown(k, x, h + 1.6 * s, z, 2 * s, 0, tint);
}
export function fromager(k, x, z, s = 1) { // fromager (kapokier) : tronc clair, contreforts, couronne étagée
  const h = R(18, 26) * s;
  k.add(SH.trunk, { x, y: h / 2, z, sx: 1.6 * s, sy: h, sz: 1.6 * s, color: pick(C.barkLight), ao: .4 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + R(0, .4); k.add(SH.box, { x: x + Math.cos(a) * 1.2 * s, y: 1.4 * s, z: z + Math.sin(a) * 1.2 * s, ry: -a, sx: 2.6 * s, sy: 2.8 * s, sz: .22 * s, color: pick(C.barkLight), ao: .5 }); }
  const tint = pick(TINTS);
  for (let l = 0; l < 2; l++) {
    const y = h * (.78 + l * .2);
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + l, d = R(2, 4) * s; crown(k, x + Math.cos(a) * d, y, z + Math.sin(a) * d, R(2.6, 3.4) * s, 1, tint, 12); }
  }
}
export function palm(k, x, z, s = 1) { // palmier à huile (Elaeis guineensis), comme les palmeraies autour de Bagofit
  { const n = useM(k, 'palm'); if (n) return putM(k, n, x, z, undefined, s * R(.6, .85)); }
  const h = R(3.5, 7.5) * s, lean = R(-.08, .08);
  for (let i = 0; i < 6; i++) k.add(SH.cyl, { x: x + lean * i * h / 6, y: (i + .5) * h / 6, z, sx: .42 * s, sy: h / 6 * 1.02, sz: .42 * s, color: i % 2 ? 0x5e4a34 : 0x54432f, ao: .25 });
  // bases de palmes coupées le long du stipe : silhouette rugueuse caractéristique
  for (let i = 0; i < 14 * CARD; i++) { const t = R(.15, .95), a = R(0, 6.28); k.add(SH.box, { x: x + lean * t * h + Math.cos(a) * .4 * s, y: t * h, z: z + Math.sin(a) * .4 * s, ry: -a, rz: .6, sx: .45 * s, sy: .14 * s, sz: .16 * s, color: pick([0x6a5236, 0x7a6040, 0x5a4630]) }); }
  const tx = x + lean * h, tint = pick([0xffffff, 0xf0f4d0, 0xe4eec8]);
  const nf = Math.round(18 * CARD) + 4;
  for (let i = 0; i < nf; i++) { const a = i / nf * 6.28 + R(0, .3), up = R(-.15, .75); k.add(SH.bent, { x: tx, y: h, z, ry: a, rx: up, order: 'YXZ', sx: 2.3 * s, sy: 3.2 * s, sz: R(4, 5.2) * s, tile: 2, color: tint, vary: .1 }); }
  for (let i = 0; i < 4; i++) { const a = R(0, 6.28); k.add(SH.bent, { x: tx, y: h - .5, z, ry: a, rx: -.9, order: 'YXZ', sx: 1.6 * s, sy: 2 * s, sz: 3.2 * s, tile: 2, color: 0xb89a5a, vary: .1 }); }
  for (let i = 0; i < 4; i++) k.add(SH.rock, { x: tx + R(-.4, .4), y: h - .4, z: z + R(-.4, .4), s: .3 * s, color: pick([0xc8461e, 0x8a2a10, 0xe0702a]) });
}
export function banana(k, x, z, s = 1) {
  { const n = useM(k, 'banana', x, 11); if (n) return putM(k, n, x, z, undefined, s * R(.75, 1)); }
  const h = R(1.8, 2.8) * s;
  k.add(SH.trunk, { x, y: h / 2, z, sx: .42 * s, sy: h, sz: .42 * s, color: 0x7f8f3a, ao: .3 });
  const nl = Math.round(7 * CARD) + 2;
  for (let i = 0; i < nl; i++) { const a = i / nl * 6.28 + R(0, .5), old = Math.random() < .25; k.add(SH.bentHi, { x, y: h - .15, z, ry: a, rx: old ? -.6 : R(.25, .9), order: 'YXZ', sx: 1.1 * s, sy: 1.6 * s, sz: R(2.4, 3) * s, tile: 3, color: old ? 0xd8c890 : pick(TINTS), vary: .06 }); }
  if (Math.random() < .65) { // régime de bananes et fleur pourpre
    const bx = x + .35 * s, by = h * .78;
    for (let i = 0; i < 12; i++) { const a = i * 1.1, yy = by - (i / 12) * .7 * s; k.add(SH.cyl6, { x: bx + Math.cos(a) * .16 * s, y: yy, z: z + Math.sin(a) * .16 * s, rz: Math.cos(a) * .8, rx: Math.sin(a) * .8, sx: .05 * s, sy: .32 * s, sz: .05 * s, color: pick([0x9ab83a, 0xb8c840, 0xd8d050]) }); }
    k.add(SH.cone, { x: bx, y: by - .95 * s, z, rx: Math.PI, sx: .12 * s, sy: .35 * s, sz: .12 * s, color: 0x6a1a3a });
  }
}
export function bush(k, x, z, s = 1) {
  crown(k, x, R(.7, 1) * s, z, R(1, 1.4) * s, Math.random() < .5 ? 1 : 0, pick(TINTS), 8);
}
export function fern(k, x, z, s = 1) {
  { const n = useM(k, 'fern', x, 9.5); if (n) return putM(k, n, x, z, undefined, s * R(1.3, 1.7)); }
  const n = Math.round(9 * CARD) + 2;
  for (let i = 0; i < n; i++) k.add(SH.bent, { x, y: .05, z, ry: i / n * 6.28 + R(0, .3), rx: R(.15, .7), order: 'YXZ', sx: .8 * s, sy: 1.1 * s, sz: 1.7 * s, tile: 4, color: pick(TINTS), vary: .1 });
}
export function grass(k, x, z, s = 1) { // touffe d'herbes hautes (cartes croisées)
  const sz = R(.8, 1.5) * s, a = R(0, 3.14);
  for (let i = 0; i < 2; i++) k.add(SH.card, { x, y: sz / 2 - .05, z, ry: a + i * 1.57, s: sz, tile: 5, color: pick([0xffffff, 0xf2eccc, 0xe6efc8, 0xfff0b0]), vary: .1 });
}
export function heliconia(k, x, z, s = 1) {
  { const n = useM(k, 'heliconia', x, 9); if (n) return putM(k, n, x, z, undefined, s * R(.75, .95)); }
  const sz = R(1.5, 2.1) * s, a = R(0, 3.14);
  for (let i = 0; i < 2; i++) k.add(SH.card, { x, y: sz / 2 - .05, z, ry: a + i * 1.57, s: sz, tile: 6, color: 0xffffff, vary: .08 });
}
export function mango(k, x, z, s = 1) {
  const h = R(3, 4.5) * s;
  k.add(SH.trunk, { x, y: h / 2, z, sx: .9 * s, sy: h, sz: .9 * s, color: pick(C.bark), ao: .4 });
  const tint = pick([0xd8e4c8, 0xc8d8b8, 0xe0e8d0]);
  for (let i = 0; i < 3; i++) crown(k, x + R(-1.4, 1.4) * s, h + R(.8, 2.2) * s, z + R(-1.4, 1.4) * s, R(2, 2.6) * s, 1, tint);
}
export function cacao(k, x, z, s = 1) {
  { const n = useM(k, 'cacao'); if (n) return putM(k, n, x, z, undefined, s * R(.75, .95)); }
  const h = R(2.2, 3) * s;
  k.add(SH.trunk, { x, y: h / 2, z, sx: .35 * s, sy: h, sz: .35 * s, color: 0x6b5040, ao: .3 });
  crown(k, x, h + .5, z, R(1.3, 1.7) * s, 0, pick(TINTS), 10);
  for (let i = 0; i < 5; i++) { const a = R(0, 6.28); k.add(SH.sph, { x: x + Math.cos(a) * .22, y: R(.6, h - .3), z: z + Math.sin(a) * .22, sx: .13, sy: .24, sz: .13, color: pick([0xe8a020, 0xd86a18, 0xc8b030, 0x9a3a18]) }); }
}
// flaque d'eau : quelques disques aplatis qui se chevauchent, matériau miroir (reflète le ciel)
export function puddle(k, x, z, s = 1) { // flaque : eau sombre qui reflète le ciel, reflets de feuillage, bord de boue irrégulier
  for (let i = 0; i < 5; i++) k.add(SH.cyl, { x: x + R(-.7, .7) * s, y: .006 + i * .0004, z: z + R(-1.1, 1.1) * s, sx: R(1, 1.5) * s, sy: .01, sz: R(1.3, 1.9) * s, color: pick([0x5a2412, 0x6a2c16, 0x4a1e0e]), vary: .04 });
  k.add(SH.cyl, { x, y: .014, z, sx: 1.4 * s, sy: .01, sz: 2.1 * s, color: 0x5a6c76, mat: 'mirror', vary: 0 });
  for (let i = 0; i < 3; i++) k.add(SH.cyl, { x: x + R(-.8, .8) * s, y: .015, z: z + R(-1.2, 1.2) * s, sx: R(.6, 1) * s, sy: .01, sz: R(.8, 1.3) * s, color: 0x5a6c76, mat: 'mirror', vary: 0 });
  for (let i = 0; i < 4; i++) k.add(SH.cyl6, { x: x + R(-.7, .7) * s, y: .017, z: z + R(-1.3, 1.3) * s, ry: R(0, 3), sx: R(.25, .5) * s, sy: .01, sz: R(.3, .7) * s, color: pick([0x1e3a1c, 0x2a4a22, 0x3a3020]), mat: 'mirror', vary: .1 }); // reflets d'arbres
}
export function rock(k, x, z, s = 1, col = 0x7d7a72) {
  k.add(SH.rock, { x, y: s * .35, z, sx: s * R(1, 1.4), sy: s * R(.6, .9), sz: s, ry: R(0, 6), color: col, ao: .5 });
}
export function liana(k, x, y, z, len) {
  k.add(SH.card, { x, y: y - len / 2, z, ry: R(0, 3.14), sx: .9, sy: len, tile: 7, color: pick(TINTS), vary: .1 });
}
export function canopyWall(k, x, z, s = 1) { // rideau de forêt lointain : tronc + grosse couronne peu détaillée
  k.add(SH.cyl6, { x, y: 5 * s, z, sx: .5, sy: 10 * s, sz: .5, color: 0x3e2e22 });
  crown(k, x, R(9, 13) * s, z, R(4.5, 7) * s, Math.random() < .6 ? 1 : 0, pick([0xc8d8b8, 0xb8ccb0, 0xd8e4c8]), 7);
  crown(k, x + R(-2, 2), R(3.5, 5.5) * s, z + R(-2, 2), R(3, 4.5) * s, Math.random() < .5 ? 1 : 0, pick([0xb8ccb0, 0xc8d8b8]), 5); // sous-bois : ferme le mur de forêt
}

// géant de la forêt (type fromager / iroko) près de la piste : contreforts, mousse, épiphytes, lianes, couronne qui surplombe la route
export function giantTree(k, x, z, s = 1) {
  { const n = useM(k, 'tree'); if (n) return putM(k, n, x, z, undefined, s * R(.72, .9)); }
  const h = R(19, 27) * s, r = R(1, 1.35) * s, bark = pick([0x5a4a3c, 0x6a5848, 0x4e4034, 0x766656]);
  const toRoad = x > 0 ? -1 : 1;
  k.add(SH.trunk, { x, y: h / 2, z, sx: r * 2, sy: h, sz: r * 2, color: bark, ao: .55, vary: .08 });
  const nf = 5 + (Math.random() * 2 | 0);
  for (let i = 0; i < nf; i++) { // contreforts : cônes aplatis en lames
    const a = i / nf * 6.28 + R(-.25, .25), L = R(1.8, 2.8) * s;
    k.add(SH.cone, { x: x + Math.cos(a) * r * .9, y: L * .75, z: z + Math.sin(a) * r * .9, ry: -a, sx: L, sy: L * 1.5, sz: .3 * s, color: bark, ao: .6, vary: .1 });
    k.add(SH.cyl6, { x: x + Math.cos(a) * (r + L * .7), y: .12, z: z + Math.sin(a) * (r + L * .7), ry: -a, rz: Math.PI / 2, sx: .2 * s, sy: L * .9, sz: .2 * s, color: bark }); // racine
  }
  for (let i = 0; i < 9; i++) { // mousse en plaques
    const a = R(0, 6.28), y = R(.5, h * .55);
    k.add(SH.sph, { x: x + Math.cos(a) * r * .95, y, z: z + Math.sin(a) * r * .95, sx: .45 * s, sy: R(.9, 2) * s, sz: .45 * s, color: pick([0x4f7a2a, 0x6a8a30, 0x3e6a24, 0x7f9a3a]), vary: .1 });
  }
  for (let i = 0; i < 4; i++) { // fougères épiphytes accrochées au tronc
    const a = R(0, 6.28), y = R(h * .3, h * .75);
    for (let j = 0; j < 4; j++) k.add(SH.bent, { x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r, ry: -a + Math.PI / 2 + j * 1.57 + R(-.3, .3), rx: R(.1, .5), order: 'YXZ', sx: .7 * s, sy: 1, sz: 1.4 * s, tile: 4, color: pick(TINTS), vary: .1 });
  }
  for (let i = 0; i < 4; i++) { // charpentières
    const a = (i < 2 ? (toRoad > 0 ? 0 : Math.PI) : R(0, 6.28)) + R(-.5, .5);
    k.add(SH.cyl6, { x: x + Math.cos(a) * 2.2 * s, y: h * .9, z: z + Math.sin(a) * 2.2 * s, rz: -Math.cos(a) * .95, rx: Math.sin(a) * .95, sx: .3 * s, sy: 5 * s, sz: .3 * s, color: bark });
  }
  const tint = pick(TINTS);
  for (let i = 0; i < 6; i++) { // couronne étalée, décalée vers la route
    const ox = toRoad * R(0, 7) * s + R(-3, 3), oz = R(-5, 5) * s;
    crown(k, x + ox, h + R(-1.5, 2) * s, z + oz, R(3.4, 4.8) * s, i % 2, tint, 12);
  }
  for (let i = 0; i < 5; i++) { const ox = toRoad * R(1, 8) * s; liana(k, x + ox, h - 1, z + R(-4, 4), R(5, 12)); }
}
// panier tressé rempli de produits (ananas, cabosses ou bananes), posé au bord de la piste
export function basket(k, x, z, content = pick(['pine', 'cacao', 'banana']), s = 1) {
  { const n = useM(k, { pine: 'basket_pineapple', cacao: 'basket_cacao', banana: 'basket_banana' }[content]); if (n) return putM(k, n, x, z, undefined, s * 1.35); }
  k.add(SH.cyl, { x, y: .26 * s, z, sx: .5 * s, sy: .52 * s, sz: .5 * s, color: 0xb88a48, ao: .4 });
  for (let i = 0; i < 3; i++) k.add(SH.torus, { x, y: (.08 + i * .2) * s, z, rx: Math.PI / 2, s: .5 * s, sz: .5 * s, sy: .5 * s, color: 0x8a6430 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; k.add(SH.box, { x: x + Math.cos(a) * .5 * s, y: .26 * s, z: z + Math.sin(a) * .5 * s, ry: -a, sx: .03, sy: .5 * s, sz: .06, color: 0x9a7038 }); }
  if (content === 'pine') for (let i = 0; i < 5; i++) {
    const px = x + (i ? Math.cos(i * 1.57) * .22 : 0) * s, pz = z + (i ? Math.sin(i * 1.57) * .22 : 0) * s, py = (.6 + (i ? 0 : .12)) * s;
    k.add(SH.sph, { x: px, y: py, z: pz, sx: .14 * s, sy: .22 * s, sz: .14 * s, color: pick([0xc8962a, 0xb8862a, 0xd8a83a]), ao: .3 });
    for (let j = 0; j < 5; j++) { const a = j * 1.26; k.add(SH.cone, { x: px + Math.cos(a) * .04, y: py + .3 * s, z: pz + Math.sin(a) * .04, rz: Math.cos(a) * .35, rx: -Math.sin(a) * .35, sx: .035, sy: .26 * s, sz: .035, color: 0x3f7a2a }); }
  } else if (content === 'cacao') for (let i = 0; i < 7; i++) {
    const a = i * .9, d = i ? .24 : 0;
    k.add(SH.sph, { x: x + Math.cos(a) * d * s, y: (.56 + (i ? 0 : .1)) * s, z: z + Math.sin(a) * d * s, ry: a, rz: R(-.6, .6), sx: .12 * s, sy: .12 * s, sz: .22 * s, color: pick([0xe8a020, 0xd86a18, 0xc8b030, 0x9a2a18, 0xe8c840]) });
  } else for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) {
    const a = i * 2.1, bx = x + Math.cos(a) * .16 * s, bz = z + Math.sin(a) * .16 * s;
    k.add(SH.cyl6, { x: bx + (j - 2) * .05 * Math.sin(a), y: .58 * s, z: bz - (j - 2) * .05 * Math.cos(a), ry: a, rx: .25, sx: .045 * s, sy: .34 * s, sz: .045 * s, color: pick([0xe8c830, 0xd8d040, 0xc8c838]) });
  }
}
export function crateStack(k, x, z, ry = 0) { // caisses en bois à planches et cadres sombres
  { const one = Math.random() < .35, n = useM(k, one ? 'crate' : 'crate_stack'); if (n) return putM(k, n, x, z, ry + R(-.25, .25), 1); }
  const n = 1 + (Math.random() * 3 | 0);
  for (let i = 0; i < n; i++) {
    const cx = x + (i === 1 ? .95 : 0), cy = .45 + (i === 2 ? .9 : 0), cz = z + (i === 2 ? .05 : 0), col = pick([0xa8763e, 0x9a6a36, 0xb8844a]);
    k.add(SH.box, { x: cx, y: cy, z: cz, ry, sx: .9, sy: .9, sz: .9, color: col, ao: .35 });
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) k.add(SH.box, { x: cx, y: cy + sy * .42, z: cz + sz * .42, ry, sx: .94, sy: .08, sz: .08, color: 0x6a4420 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(SH.box, { x: cx + sx * .42, y: cy, z: cz + sz * .42, ry, sx: .08, sy: .94, sz: .08, color: 0x6a4420 });
    k.add(SH.box, { x: cx, y: cy, z: cz + .46, ry, rz: .78, sx: 1.15, sy: .07, sz: .03, color: 0x6a4420 });
  }
}
// arche de piste en rondins, au-dessus de la route ; le panneau (nom de l'étape) est posé par world.signs
export function archGate(k, z, half) {
  { const n = useM(k, 'arch'); if (n) { const o = cloneModel(n); o.position.set(0, 0, z); k.objects.push(o); return o; } }
  const bark = 0x6a4a30, lt = 0x8a6440;
  for (const sd of [-1, 1]) {
    const x = sd * (half + .7);
    k.add(SH.cyl, { x, y: 4, z, sx: .3, sy: 8, sz: .3, color: bark, ao: .3 });
    k.add(SH.cyl6, { x: x - sd * .9, y: 6.6, z, rz: sd * .75, sx: .12, sy: 2.4, sz: .12, color: lt }); // jambes de force
    for (let i = 0; i < 3; i++) k.add(SH.torus, { x, y: 7.1 - i * .25, z, rx: Math.PI / 2, s: .33, color: 0x9a8a5a }); // ligatures
    for (let i = 0; i < 6; i++) k.add(SH.box, { x: x - sd * 1.4, y: 6.9, z: z + .2, rz: (i % 2 ? .6 : -.6), sx: .1, sy: .5, sz: .04, color: i % 2 ? 0xc8902a : 0x2a1a10 }); // chevrons peints
  }
  k.add(SH.cyl, { y: 7.55, z, rz: Math.PI / 2, sx: .32, sy: half * 2 + 3.2, sz: .32, color: bark, ao: .3 });
  k.add(SH.cyl, { y: 7.0, z, rz: Math.PI / 2, sx: .2, sy: half * 2 + 1.8, sz: .2, color: lt });
  for (let i = 0; i < 9; i++) { // lianes fleuries
    const x = R(-half - 1, half + 1);
    k.add(SH.card, { x, y: 6.9 - R(.3, 1.2), z: z + .25, ry: R(-.4, .4), sx: .7, sy: R(1, 2.6), tile: 7, color: pick(TINTS), vary: .1 });
    for (let j = 0; j < 2; j++) k.add(SH.sph, { x: x + R(-.3, .3), y: 7.3 - R(0, 1.2), z: z + .35, s: .09, color: pick([0xd3192b, 0xe8402a, 0xf2b01e]) });
  }
}

// ---------- Personnes (ambiance, jamais des cibles) ----------
export function person(k, x, z, ry = 0, opts = {}) {
  const m = MX(x, 0, z, ry), skin = pick(C.skin), top = opts.top ?? pick(C.cloth), bot = opts.bot ?? pick([0x2a2a3a, 0x3a3a5a, ...C.cloth]);
  const dress = opts.dress ?? Math.random() < .45;
  if (dress) k.add(SH.cone, { m, y: .55, sx: .32, sy: 1.1, sz: .26, color: bot });
  else { k.add(SH.cyl, { m, x: -.1, y: .42, sx: .085, sy: .84, sz: .085, color: bot }); k.add(SH.cyl, { m, x: .1, y: .42, sx: .085, sy: .84, sz: .085, color: bot }); }
  k.add(SH.rbox, { m, y: 1.2, sx: .42, sy: .62, sz: .24, color: top });
  k.add(SH.cyl, { m, x: -.27, y: 1.15, rz: .12, sx: .06, sy: .6, sz: .06, color: skin });
  k.add(SH.cyl, { m, x: .27, y: 1.15, rz: -.12, sx: .06, sy: .6, sz: .06, color: skin });
  k.add(SH.sph, { m, y: 1.68, sx: .14, sy: .17, sz: .15, color: skin });
  if (dress && Math.random() < .7) k.add(SH.sph, { m, y: 1.8, sx: .17, sy: .12, sz: .17, color: pick(C.cloth) }); // foulard
  else k.add(SH.sph, { m, y: 1.75, sx: .145, sy: .1, sz: .15, color: 0x141010 });
  if (opts.basket) k.add(SH.cyl, { m, y: 1.98, sx: .3, sy: .16, sz: .3, color: 0xb08a4a });
}

// ---------- Architecture ----------
export function house(k, x, z, ry, big = false) {
  const m = MX(x, 0, z, ry), w = big ? R(9, 12) : R(5.5, 8), d = R(4.5, 6), h = R(2.8, 3.3), wall = pick(C.wall), roofC = pick(C.roof);
  k.add(SH.box, { m, y: h / 2, sx: w, sy: h, sz: d, color: wall, ao: .25 });
  k.add(SH.box, { m, y: .25, sx: w + .05, sy: .5, sz: d + .05, color: 0x8a5a3a }); // soubassement
  const pitch = .38;
  for (const sgn of [-1, 1]) k.add(SH.box, { m, y: h + .55, z: sgn * d * .27, rx: sgn * pitch, sx: w + .9, sy: .08, sz: d * .62, color: roofC, vary: .12 });
  k.add(SH.box, { m, y: h + .3, sx: w - .2, sy: .6, sz: d - .2, color: wall });
  // façade côté route (+z local du bâtiment)
  k.add(SH.box, { m, x: 0, y: 1.05, z: d / 2 + .02, sx: .95, sy: 2.1, sz: .06, color: pick([0x5a3a22, 0x2a5a8a, 0x8a2a22]) });
  for (const sx of [-1, 1]) {
    k.add(SH.box, { m, x: sx * w * .3, y: 1.6, z: d / 2 + .02, sx: .9, sy: .8, sz: .05, color: 0x2a2a30 });
    k.add(SH.box, { m, x: sx * w * .3 - .55, y: 1.6, z: d / 2 + .05, sx: .22, sy: .85, sz: .04, color: pick([0x2a7a9a, 0x3a8a4a, 0xa83a2a]) });
    k.add(SH.box, { m, x: sx * w * .3 + .55, y: 1.6, z: d / 2 + .05, sx: .22, sy: .85, sz: .04, color: pick([0x2a7a9a, 0x3a8a4a, 0xa83a2a]) });
  }
  if (Math.random() < .5) { // véranda
    k.add(SH.box, { m, y: h - .1, z: d / 2 + 1.1, rx: .12, sx: w, sy: .06, sz: 2.4, color: roofC });
    for (const sx of [-1, 0, 1]) k.add(SH.cyl6, { m, x: sx * (w / 2 - .3), y: (h - .2) / 2, z: d / 2 + 2.1, sx: .08, sy: h - .2, sz: .08, color: 0x6b4a30 });
    if (Math.random() < .6) k.add(SH.box, { m, x: -w * .25, y: .45, z: d / 2 + 1.2, sx: 1.4, sy: .1, sz: .4, color: 0x7a5a3a });
  }
  if (Math.random() < .35) k.add(SH.cyl, { m, x: w / 2 + .8, y: 1.2, z: -d / 4, sx: .6, sy: 1.4, sz: .6, color: 0x2a5aa8 }); // citerne
}
export function stall(k, x, z, ry) {
  const m = MX(x, 0, z, ry);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(SH.box, { m, x: a * 1, y: .4, z: b * .45, sx: .07, sy: .8, sz: .07, color: 0x6b4a30 });
  k.add(SH.box, { m, y: .82, sx: 2.2, sy: .07, sz: 1.1, color: 0x8a6a4a });
  const goods = [[0xf2d020, .16, .1], [0xd8301e, .12, .12], [0x6aa030, .14, .1], [0xe88a20, .15, .15], [0x3a2a1a, .12, .1]];
  for (let i = 0; i < 4; i++) { const g = pick(goods); for (let j = 0; j < 6; j++) k.add(SH.sph, { m, x: -.75 + i * .5 + R(-.12, .12), y: .9 + (j > 3 ? .14 : 0), z: R(-.3, .3), sx: g[1], sy: g[2], sz: g[1], color: g[0] }); }
  if (Math.random() < .7) { // parasol
    const st = pick([[0xd3192b, 0xf2f0e8], [0x1f5fb3, 0xf2c01e], [0x138a48, 0xf2c01e], [0xe07020, 0xf2f0e8]]);
    k.add(SH.cyl6, { m, y: 1.6, sx: .04, sy: 3.2, sz: .04, color: 0xdddddd });
    k.add(SH.cone, { m, y: 3, sx: 1.7, sy: .55, sz: 1.7, stripe: st, stripeN: 2 });
  }
  person(k, x - Math.sin(ry) * 1.1, z - Math.cos(ry) * 1.1, ry);
}
export function kiosk(k, x, z, ry) {
  const m = MX(x, 0, z, ry), col = pick([0xd3192b, 0xf2c01e, 0x1f8fd3, 0x138a48]);
  k.add(SH.box, { m, y: 1.3, sx: 2.6, sy: 2.6, sz: 2.2, color: 0xe8e2d2, ao: .2 });
  k.add(SH.box, { m, y: 2.75, sx: 2.8, sy: .35, sz: 2.4, color: col });
  k.add(SH.box, { m, y: 1.4, z: 1.12, sx: 2.1, sy: 1, sz: .05, color: 0x2a2520 });
  k.add(SH.box, { m, y: 2.3, z: 1.5, rx: .35, sx: 2.8, sy: .06, sz: 1, color: col });
}
export function pole(k, x, z, nextDz = 0) {
  k.add(SH.cyl6, { x, y: 4, z, sx: .12, sy: 8, sz: .12, color: 0x6a5038 });
  k.add(SH.box, { x, y: 7.6, z, sx: 1.6, sy: .1, sz: .1, color: 0x5a4030 });
  if (nextDz) for (const dx of [-.7, .7]) k.add(SH.box, { x: x + dx, y: 7.4, z: z + nextDz / 2, sx: .025, sy: .025, sz: Math.abs(nextDz), color: 0x1a1a1a, vary: 0 });
}
export function borne(k, x, z) { // borne kilométrique
  k.add(SH.rbox, { x, y: .45, z, sx: .4, sy: .9, sz: .25, color: 0xf2f0e8 });
  k.add(SH.rbox, { x, y: .95, z, sx: .42, sy: .25, sz: .27, color: 0xc8261e });
}
export function warnSign(k, x, z) {
  k.add(SH.cyl6, { x, y: 1, z, sx: .05, sy: 2, sz: .05, color: 0x9a9a9a });
  k.add(SH.cyl, { x, y: 2.15, z, rx: Math.PI / 2, sx: .45, sy: .05, sz: .45, color: 0xf2f0e8 });
  k.add(SH.torus, { x, y: 2.15, z: z + .03, sx: .45, sy: .45, sz: .3, color: 0xd3192b });
}
export function fenceSeg(k, x, z0, z1, h = 1.6, wall = 0xd8c39a) { // clôture : muret + grille noire
  const len = Math.abs(z1 - z0), zc = (z0 + z1) / 2;
  k.add(SH.box, { x, y: .4, z: zc, sx: .3, sy: .8, sz: len, color: wall, ao: .3 });
  k.add(SH.box, { x, y: h, z: zc, sx: .06, sy: .06, sz: len, color: 0x1a1a1a });
  for (let zz = Math.min(z0, z1); zz < Math.max(z0, z1); zz += .35) k.add(SH.box, { x, y: (h + .8) / 2, z: zz, sx: .04, sy: h - .8, sz: .04, color: 0x1a1a1a, vary: 0 });
  for (let zz = Math.min(z0, z1); zz <= Math.max(z0, z1); zz += 4) k.add(SH.box, { x, y: h / 2 + .1, z: zz, sx: .45, sy: h + .2, sz: .45, color: wall, ao: .3 });
}
export function resortBuilding(k, x, z, ry, w = 14, floors = 2) { // bâtiment à toiture verte
  const m = MX(x, 0, z, ry), d = 8, h = 3.2 * floors;
  k.add(SH.box, { m, y: h / 2, sx: w, sy: h, sz: d, color: 0xf0e6cf, ao: .2 });
  for (const sgn of [-1, 1]) k.add(SH.box, { m, y: h + 1, z: sgn * d * .27, rx: sgn * .45, sx: w + 1.4, sy: .14, sz: d * .66, color: 0x2e8a52, vary: .05 });
  k.add(SH.box, { m, y: h + .55, sx: w - .3, sy: 1.1, sz: d - .3, color: 0xf0e6cf });
  for (let f = 0; f < floors; f++) for (let i = -2; i <= 2; i++) {
    k.add(SH.box, { m, x: i * w / 5.5, y: 1.6 + f * 3.2, z: d / 2 + .03, sx: 1.3, sy: 1.4, sz: .05, color: 0x3a5a6a });
    k.add(SH.box, { m, x: i * w / 5.5, y: .85 + f * 3.2, z: d / 2 + .06, sx: 1.5, sy: .12, sz: .12, color: 0xb88a5a });
  }
  if (floors > 1) k.add(SH.box, { m, y: 3.2, z: d / 2 + .8, sx: w, sy: .15, sz: 1.6, color: 0xd8c8a8 });
  for (let i = -1; i <= 1; i += 2) k.add(SH.cyl, { m, x: i * (w / 2 - .5), y: h / 2, z: d / 2 + 1.4, sx: .18, sy: h, sz: .18, color: 0xf8f2e2 });
}
export function bungalow(k, x, z, ry) {
  const m = MX(x, 0, z, ry);
  k.add(SH.cyl, { m, y: 1.4, sx: 2.6, sy: 2.8, sz: 2.6, color: 0xf0e2c2, ao: .25 });
  k.add(SH.cone, { m, y: 3.6, sx: 3.6, sy: 2, sz: 3.6, color: 0x2e8a52 });
  k.add(SH.box, { m, y: 1, z: 2.6, sx: .9, sy: 2, sz: .1, color: 0x6a4a2a });
}
export function pool(k, x, z, w, d) {
  k.add(SH.box, { x, y: .08, z, sx: w + 1.6, sy: .16, sz: d + 1.6, color: 0xe8e0d0 });
  k.add(SH.box, { x, y: .12, z, sx: w, sy: .1, sz: d, color: 0x27a8d8, mat: 'gloss', vary: 0 });
  for (let i = 0; i < 6; i++) { // transats et parasols
    const px = x - w / 2 + 1 + i * (w - 2) / 5, pz = z + d / 2 + 2;
    k.add(SH.box, { x: px, y: .35, z: pz, rx: -.2, sx: .7, sy: .1, sz: 1.8, color: 0xf2f2f2 });
    if (i % 2 === 0) { k.add(SH.cyl6, { x: px + .6, y: 1.2, z: pz, sx: .04, sy: 2.4, sz: .04, color: 0xdddddd }); k.add(SH.cone, { x: px + .6, y: 2.4, z: pz, sx: 1.4, sy: .45, sz: 1.4, stripe: [0xd3192b, 0xf2f0e8], stripeN: 2 }); }
  }
}
export function trainLoco(k) { // train touristique : locomotive + wagons ouverts
  k.add(SH.rbox, { x: 0, y: .9, z: 0, sx: 1.4, sy: 1.1, sz: 2.4, color: 0xd3192b, mat: 'gloss' });
  k.add(SH.rbox, { x: 0, y: 1.8, z: .5, sx: 1.3, sy: .9, sz: 1.2, color: 0xf2c01e, mat: 'gloss' });
  k.add(SH.cyl, { x: 0, y: 1.7, z: -.8, sx: .2, sy: .9, sz: .2, color: 0x2a2a2a });
  for (const [wx, wz] of [[-.7, -.8], [.7, -.8], [-.7, .8], [.7, .8]]) k.add(SH.wheel, { x: wx, y: .35, z: wz, sx: .2, sy: .35, sz: .35, color: 0x1a1a1a });
  for (let w = 1; w <= 2; w++) {
    const zz = w * 3;
    k.add(SH.rbox, { x: 0, y: .8, z: zz, sx: 1.4, sy: .8, sz: 2.4, color: w % 2 ? 0x138a48 : 0x1f5fb3, mat: 'gloss' });
    k.add(SH.box, { x: 0, y: 2, z: zz, sx: 1.5, sy: .08, sz: 2.5, color: 0xf2f0e8 });
    for (const [px, pz] of [[-.65, -1.1], [.65, -1.1], [-.65, 1.1], [.65, 1.1]]) k.add(SH.cyl6, { x: px, y: 1.6, z: zz + pz, sx: .04, sy: .8, sz: .04, color: 0xdddddd });
    for (const [wx, wz] of [[-.7, -.8], [.7, -.8], [-.7, .8], [.7, .8]]) k.add(SH.wheel, { x: wx, y: .3, z: zz + wz, sx: .2, sy: .3, sz: .3, color: 0x1a1a1a });
  }
}
export function quad(k, x, z, ry, col) {
  const m = MX(x, 0, z, ry);
  k.add(SH.rbox, { m, y: .7, sx: .9, sy: .4, sz: 1.5, color: col, mat: 'gloss' });
  for (const [a, b] of [[-.55, -.5], [.55, -.5], [-.55, .5], [.55, .5]]) k.add(SH.wheel, { m, x: a, y: .32, z: b, sx: .25, sy: .32, sz: .32, color: 0x1a1a1a });
  k.add(SH.box, { m, y: 1, z: -.5, sx: .8, sy: .06, sz: .06, color: 0x2a2a2a });
}
export function bike(k, x, z, ry, col) {
  const m = MX(x, 0, z, ry);
  for (const b of [-.5, .5]) k.add(SH.torus, { m, y: .35, z: b, ry: Math.PI / 2, s: .33, sx: .33, sz: .1, color: 0x1a1a1a });
  k.add(SH.box, { m, y: .6, sx: .05, sy: .05, sz: 1, color: col });
  k.add(SH.box, { m, y: .85, z: -.45, sx: .5, sy: .04, sz: .04, color: 0x2a2a2a });
}

// ---------- Prototypes partagés (véhicules, obstacles) ----------
const PROTO = {};
function proto(name, build) {
  if (!PROTO[name]) { const k = new Kit(); const info = build(k) || {}; const geos = k.geometries(); for (const g of Object.values(geos)) g.userData.shared = true; PROTO[name] = { geos, ...info }; }
  return PROTO[name];
}
export function clearProtos() { for (const k in PROTO) { for (const g of Object.values(PROTO[k].geos)) g.dispose(); delete PROTO[k]; } }
export function instance(name, mats) {
  const p = PROTO[name] || buildProto(name);
  const g = new THREE.Group();
  if (name === 'trunkLow') { const n = M('log_mossy'); if (n) { g.add(cloneModel(n)); return g; } } // tronc moussu modélisé (10 m, 0,88 m de haut)
  for (const [k, geo] of Object.entries(p.geos)) { const mesh = new THREE.Mesh(geo, mats[k]); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); }
  return g;
}
function wheels(k, pts, r, w) { for (const [x, z] of pts) { k.add(SH.wheel, { x, y: r, z, sx: w, sy: r, sz: r, color: 0x161616 }); k.add(SH.wheel, { x: x + Math.sign(x) * .02, y: r, z, sx: w + .02, sy: r * .5, sz: r * .5, color: 0xb8b8b8, mat: 'gloss' }); } }
function lights(k, w, y, z, back) {
  for (const s of [-1, 1]) { k.add(SH.box, { x: s * w * .36, y, z, sx: .35, sy: .18, sz: .06, color: 0xfff6d0, mat: 'glow', vary: 0 }); if (back) k.add(SH.box, { x: s * w * .38, y, z: back, sx: .3, sy: .15, sz: .06, color: 0xff2a1a, mat: 'glow', vary: 0 }); }
}
function buildProto(name) {
  // Tous les véhicules ont l'avant vers +z (vers le joueur quand ils arrivent en face).
  const B = {
    taxi: (k) => { // taxi jaune
      k.add(SH.rbox, { y: .75, sx: 1.8, sy: .7, sz: 4.3, color: 0xf2c01e, mat: 'gloss' });
      k.add(SH.rbox, { y: 1.35, z: -.2, sx: 1.6, sy: .6, sz: 2.3, color: 0xf2c01e, mat: 'gloss' });
      k.add(SH.rbox, { y: 1.38, z: -.2, sx: 1.63, sy: .45, sz: 2.1, color: 0x1e2a30, mat: 'gloss' });
      k.add(SH.box, { y: 1.75, z: -.2, sx: .6, sy: .2, sz: .3, color: 0xf2f0e8 });
      k.add(SH.box, { y: .5, z: 2.17, sx: 1.75, sy: .25, sz: .1, color: 0x2a2a2a });
      lights(k, 1.8, .85, 2.16, -2.16); wheels(k, [[-.85, 1.35], [.85, 1.35], [-.85, -1.35], [.85, -1.35]], .36, .25);
      return { len: 4.3, h: 1.8 };
    },
    pickup: (k) => {
      const col = pick([0xf2f0e8, 0xb0261e, 0x2a4a8a, 0x8a8f94]);
      k.add(SH.rbox, { y: .85, sx: 1.9, sy: .8, sz: 5, color: col, mat: 'gloss' });
      k.add(SH.rbox, { y: 1.55, z: .9, sx: 1.8, sy: .75, sz: 1.9, color: col, mat: 'gloss' });
      k.add(SH.rbox, { y: 1.58, z: .9, sx: 1.83, sy: .5, sz: 1.7, color: 0x1e2a30, mat: 'gloss' });
      for (let i = 0; i < 3; i++) k.add(SH.rbox, { x: R(-.4, .4), y: 1.5, z: -1.2 + i * .5, s: .55, color: pick([0xc8a050, 0x8a6a3a, 0xd3192b]) });
      lights(k, 1.9, 1, 2.51, -2.51); wheels(k, [[-.9, 1.6], [.9, 1.6], [-.9, -1.6], [.9, -1.6]], .42, .28);
      return { len: 5, h: 2 };
    },
    bus: (k) => { // car interurbain (livrée fictive)
      k.add(SH.rbox, { y: 1.75, sx: 2.5, sy: 2.7, sz: 10.5, color: 0xf2f0e8, mat: 'gloss' });
      k.add(SH.box, { y: 2.2, sx: 2.53, sy: .9, sz: 9.4, color: 0x1e2a30, mat: 'gloss' });
      k.add(SH.box, { y: 1.1, sx: 2.54, sy: .35, sz: 10.3, color: 0x138a48 });
      k.add(SH.box, { y: .8, sx: 2.54, sy: .15, sz: 10.3, color: 0xf2c01e });
      k.add(SH.box, { y: 2.3, z: 5.22, sx: 2.3, sy: 1.1, sz: .05, color: 0x1e2a30, mat: 'gloss' });
      k.add(SH.box, { y: 3.25, sx: 2.2, sy: .3, sz: 7, color: 0x5a3a2a }); // bagages sur le toit
      for (let i = 0; i < 4; i++) k.add(SH.rbox, { x: R(-.7, .7), y: 3.6, z: -3 + i * 2, sx: .8, sy: .5, sz: 1.2, color: pick([0x2a5aa8, 0xd3192b, 0x8a6a3a, 0x6a2a8a]) });
      lights(k, 2.5, .9, 5.26, -5.26); wheels(k, [[-1.15, 3.6], [1.15, 3.6], [-1.15, -3.2], [1.15, -3.2]], .55, .35);
      return { len: 10.5, h: 3.8 };
    },
    grumier: (k) => { // camion grumier chargé de billes de bois
      const cab = pick([0xb0261e, 0x1f5fb3, 0xf2f0e8, 0x138a48]);
      k.add(SH.rbox, { y: 1.9, z: 5.2, sx: 2.5, sy: 2.4, sz: 2.4, color: cab, mat: 'gloss' });
      k.add(SH.box, { y: 2.4, z: 6.42, sx: 2.2, sy: .9, sz: .05, color: 0x1e2a30, mat: 'gloss' });
      k.add(SH.box, { y: 1.2, z: 6.45, sx: 1.5, sy: .6, sz: .08, color: 0x9a9a9a, mat: 'gloss' });
      k.add(SH.box, { y: .95, sx: 1.4, sy: .35, sz: 13, color: 0x2a2a2a });
      k.add(SH.box, { y: 1.25, z: -1.2, sx: 2.5, sy: .25, sz: 9.6, color: 0x3a3a3a });
      for (const z of [-5.6, -1.2, 3.2]) for (const s of [-1, 1]) k.add(SH.box, { x: s * 1.2, y: 2.6, z, sx: .14, sy: 2.6, sz: .14, color: 0x2a2a2a });
      const logs = [[-.6, 1.95], [.6, 1.95], [0, 2.95], [-.9, 2.95], [.9, 2.95], [-.4, 3.85], [.45, 3.85]];
      for (const [x, y] of logs) {
        const r = R(.45, .58);
        k.add(SH.cyl, { x, y, z: -1.2, rx: Math.PI / 2, sx: r, sy: 10.4, sz: r, color: pick(C.bark), vary: .1 });
        for (const e of [-1, 1]) k.add(SH.cyl, { x, y, z: -1.2 + e * 5.21, rx: Math.PI / 2, sx: r * .9, sy: .04, sz: r * .9, color: pick([0xc89a62, 0xb8864e, 0xd8aa72]) });
      }
      lights(k, 2.5, 1.2, 6.42, -6.45); wheels(k, [[-1.1, 5.2], [1.1, 5.2], [-1.1, 1], [1.1, 1], [-1.1, -4], [1.1, -4], [-1.1, -5.3], [1.1, -5.3]], .55, .4);
      return { len: 13, h: 4.4 };
    },
    moto: (k) => { // moto-taxi et son conducteur
      k.add(SH.rbox, { y: .75, sx: .35, sy: .45, sz: 1.5, color: pick([0xd3192b, 0x1a1a1a, 0x1f5fb3]), mat: 'gloss' });
      k.add(SH.rbox, { y: .95, z: -.25, sx: .4, sy: .14, sz: .9, color: 0x1a1a1a });
      for (const z of [-.7, .7]) k.add(SH.wheel, { y: .33, z, sx: .14, sy: .33, sz: .33, color: 0x161616 });
      k.add(SH.box, { y: 1.25, z: .6, sx: .8, sy: .05, sz: .05, color: 0x9a9a9a });
      k.add(SH.box, { y: 1, z: .82, sx: .22, sy: .14, sz: .05, color: 0xfff6d0, mat: 'glow', vary: 0 });
      k.add(SH.rbox, { y: 1.55, z: -.15, sx: .48, sy: .62, sz: .3, color: pick(C.cloth) });
      k.add(SH.sph, { y: 2.05, z: -.1, sx: .17, sy: .19, sz: .19, color: pick([0xd3192b, 0x1a1a1a, 0xf2f0e8]), mat: 'gloss' });
      for (const s of [-1, 1]) { k.add(SH.cyl, { x: s * .2, y: 1, z: .1, rx: 1.2, sx: .08, sy: .7, sz: .08, color: 0x2a2a3a }); k.add(SH.cyl, { x: s * .3, y: 1.5, z: .25, rx: 1.1, sx: .06, sy: .55, sz: .06, color: pick(C.skin) }); }
      return { len: 1.8, h: 2.2 };
    },
    cones: (k) => { for (const x of [-.7, 0, .7]) { k.add(SH.cone, { x, y: .38, sx: .26, sy: .75, sz: .26, color: 0xf06a10 }); k.add(SH.cyl, { x, y: .45, sx: .17, sy: .12, sz: .17, color: 0xf8f8f8 }); k.add(SH.box, { x, y: .03, sx: .55, sy: .06, sz: .55, color: 0x1a1a1a }); } return { len: .7, h: .8 }; },
    barrier: (k) => { // barrière de chantier (à sauter)
      for (const x of [-1, 1]) { k.add(SH.box, { x, y: .45, sx: .08, sy: .9, sz: .08, color: 0x9a9a9a }); k.add(SH.box, { x, y: .03, sx: .1, sy: .06, sz: .6, color: 0x5a5a5a }); }
      k.add(SH.box, { y: .7, sx: 2.3, sy: .3, sz: .06, stripe: [0xd3192b, 0xf8f8f8, 0xd3192b, 0xf8f8f8], stripeN: 1, color: 0xd3192b });
      k.add(SH.box, { y: .7, sx: 2.3, sy: .3, sz: .07, color: 0xf8f8f8, vary: 0 });
      for (let i = 0; i < 5; i++) k.add(SH.box, { x: -1 + i * .5, y: .7, z: .04, rz: .7, sx: .14, sy: .32, sz: .02, color: 0xd3192b, vary: 0 });
      return { len: .4, h: .9 };
    },
    gantry: (k) => { // portique bas : glisser dessous
      for (const x of [-4.6, 4.6]) k.add(SH.box, { x, y: 1.3, sx: .25, sy: 2.6, sz: .25, color: 0x7a7a7a });
      k.add(SH.box, { y: 1.7, sx: 9.4, sy: .4, sz: .2, color: 0xf2c01e });
      for (let i = 0; i < 12; i++) k.add(SH.box, { x: -4.4 + i * .8, y: 1.7, z: .11, rz: .6, sx: .22, sy: .42, sz: .02, color: 0x1a1a1a, vary: 0 });
      k.add(SH.box, { y: 2.3, sx: 3, sy: .8, sz: .1, color: 0xf06a10 });
      return { len: .4, h: 2.7 };
    },
    pothole: (k) => { k.add(SH.cyl, { y: .015, sx: 1.05, sy: .03, sz: .8, color: 0x2a2018 }); k.add(SH.cyl, { y: .03, sx: .8, sy: .02, sz: .6, color: 0x3a4a48, mat: 'gloss' }); for (let i = 0; i < 6; i++) { const a = i; k.add(SH.rock, { x: Math.cos(a) * 1, y: .04, z: Math.sin(a) * .75, s: .14, color: 0x5a5048 }); } return { len: 1.4, h: .1 }; },
    puddle: (k) => { puddle(k, 0, 0, 1); return { len: 4, h: 0 }; },
    check: (k) => { // poste de contrôle : barrière sur 2 voies, la voie libre est signalée
      k.add(SH.box, { x: -1.3, y: .55, sx: .35, sy: 1.1, sz: .35, color: 0xf2f0e8 });
      k.add(SH.box, { x: 1.2, y: 1, sx: 5, sy: .14, sz: .14, stripe: [0xd3192b, 0xf8f8f8], stripeN: 1, color: 0xd3192b });
      for (let i = 0; i < 6; i++) k.add(SH.box, { x: -1 + i * .9, y: 1, z: .08, sx: .45, sy: .15, sz: .02, color: i % 2 ? 0xf8f8f8 : 0xd3192b, vary: 0 });
      k.add(SH.box, { x: 3.4, y: .5, sx: .2, sy: 1, sz: .2, color: 0x9a9a9a });
      for (const x of [-.4, .9, 2.2]) { k.add(SH.cone, { x, y: .35, z: .8, sx: .22, sy: .7, sz: .22, color: 0xf06a10 }); }
      return { len: .6, h: 1.1 };
    },
    booth: (k) => { k.add(SH.box, { y: 1.3, sx: 2, sy: 2.6, sz: 2, color: 0xe8e0c8, ao: .2 }); k.add(SH.box, { y: 2.75, sx: 2.6, sy: .2, sz: 2.6, color: 0x2a5a3a }); k.add(SH.box, { y: 1.6, z: 1.01, sx: 1.4, sy: .8, sz: .04, color: 0x2a3a40, mat: 'gloss' }); return {}; },
    sacks: (k) => { for (let i = 0; i < 5; i++) k.add(SH.rbox, { x: R(-.9, .9), y: .25 + (i > 2 ? .4 : 0), z: R(-.3, .3), ry: R(-.4, .4), sx: .9, sy: .45, sz: .55, color: pick([0xe8dcc0, 0xd8c8a0, 0x6aa0d8]) }); return { len: 1, h: .75 }; },
    crates: (k) => { for (let y = 0; y < 3; y++) for (let x = -1; x <= 1; x += 2) k.add(SH.box, { x: x * .45, y: .3 + y * .6, ry: R(-.1, .1), sx: .85, sy: .55, sz: .7, color: pick([0xb8864e, 0xa8764a, 0xc8965e]), ao: .2 }); k.add(SH.box, { y: 2, sx: .85, sy: .55, sz: .7, color: 0xb8864e }); for (let i = 0; i < 6; i++) k.add(SH.sph, { x: R(-.3, .3), y: 2.35, z: R(-.2, .2), s: .13, color: 0xd8301e }); return { len: .8, h: 2.4 }; },
    barrow: (k) => { k.add(SH.box, { y: .55, rx: .15, sx: .8, sy: .4, sz: 1.1, color: 0x3a6a8a, mat: 'gloss' }); k.add(SH.wheel, { y: .25, z: .7, sx: .1, sy: .25, sz: .25, color: 0x1a1a1a }); for (const x of [-.35, .35]) k.add(SH.box, { x, y: .5, z: -.9, rx: -.3, sx: .05, sy: .05, sz: 1, color: 0x6a4a30 }); for (let i = 0; i < 5; i++) k.add(SH.sph, { x: R(-.25, .25), y: .78, z: R(-.3, .3), s: .16, color: pick([0x6aa030, 0xf2d020, 0x8a5a2a]) }); return { len: 1.2, h: .85 }; },
    tarp: (k) => { // bâche basse de marché : glisser dessous
      for (const x of [-4.6, 4.6]) for (const z of [-.6, .6]) k.add(SH.cyl6, { x, y: .8, z, sx: .06, sy: 1.6, sz: .06, color: 0x6a4a30 });
      k.add(SH.box, { y: 1.62, sx: 9.6, sy: .05, sz: 1.6, stripe: [0x1f5fb3, 0xf2f0e8], stripeN: 2, color: 0x1f5fb3 });
      for (let i = 0; i < 10; i++) k.add(SH.box, { x: -4.3 + i * .95, y: 1.5, z: .8, sx: .5, sy: .25, sz: .02, color: i % 2 ? 0xf2c01e : 0xd3192b, vary: 0 });
      return { len: 1.4, h: 1.7 };
    },
    trunkLow: (k) => { // tronc moussu tombé en travers (à sauter) : écorce, mousse, fougères, lianes fleuries
      const bark = pick([0x5a4232, 0x6a4c38, 0x4e3a2c]);
      for (let i = 0; i < 5; i++) k.add(SH.cyl, { x: -4 + i * 2, y: .44 + Math.sin(i) * .03, rz: Math.PI / 2 + R(-.03, .03), sx: .46 - i * .01, sy: 2.15, sz: .46 - i * .01, color: bark, vary: .12, ao: .25 });
      k.add(SH.cyl, { x: -5.05, y: .45, rz: Math.PI / 2, sx: .44, sy: .06, sz: .44, color: 0xc89a62 }); // coupe claire
      for (let i = 0; i < 3; i++) k.add(SH.cyl6, { x: -5.2, y: .45, z: R(-.2, .2), rz: Math.PI / 2 + R(-.6, .6), ry: R(-.6, .6), sx: .12, sy: 1, sz: .12, color: bark }); // racines arrachées
      k.add(SH.cyl6, { x: 5.1, y: .55, rz: Math.PI / 2 - .3, sx: .25, sy: 1.2, sz: .25, color: bark }); // bout cassé
      for (let i = 0; i < 18; i++) k.add(SH.sph, { x: R(-4.8, 4.8), y: .82, z: R(-.25, .25), sx: R(.25, .5), sy: R(.08, .16), sz: R(.2, .35), color: pick([0x4f7a2a, 0x6a8a30, 0x3e6a24, 0x86a83a]), vary: .1 }); // mousse sur le dessus
      for (let i = 0; i < 4; i++) { const x = R(-4.5, 4.5); for (let j = 0; j < 4; j++) k.add(SH.bent, { x, y: .8, z: R(-.1, .1), ry: j * 1.57 + R(-.3, .3), rx: R(.2, .6), order: 'YXZ', sx: .45, sy: .7, sz: .8, tile: 4, color: 0xffffff, vary: .1 }); }
      for (let i = 0; i < 8; i++) { const x = R(-4.5, 4.5); k.add(SH.card, { x, y: .62, z: .47, ry: R(-.3, .3), sx: .5, sy: .55, tile: 7, color: 0xffffff, vary: .1 }); k.add(SH.sph, { x: x + R(-.15, .15), y: R(.5, .85), z: .5, s: .07, color: pick([0xd3192b, 0xe8402a, 0xc8102a]) }); }
      for (let i = 0; i < 3; i++) k.add(SH.cyl6, { x: R(-3.5, 3.5), y: 1, rz: R(-.8, .8), sx: .05, sy: .7, sz: .05, color: bark }); // brindilles
      return { len: .95, h: .9 };
    },
    branch: (k) => { // grosse branche basse : glisser dessous
      k.add(SH.cyl, { y: 1.75, rz: Math.PI / 2 + .05, sx: .3, sy: 11, sz: .3, color: pick(C.bark) });
      for (let i = 0; i < 5; i++) crown(k, R(-4.2, 4.2), R(2.2, 2.5), R(-.3, .3), R(.7, 1), i % 2, pick(TINTS), 7); // feuillage en cartes
      for (let i = 0; i < 5; i++) liana(k, R(-4, 4), 1.7, R(-.2, .2), R(.15, .3));
      return { len: .7, h: 2.2 };
    },
    boulder: (k) => { rock(k, 0, 0, 1.5, 0x7d7a72); for (let i = 0; i < 7; i++) k.add(SH.sph, { x: R(-.6, .6), y: R(1.05, 1.25), z: R(-.5, .5), sx: R(.25, .45), sy: .1, sz: R(.2, .4), color: pick([0x4f7a2a, 0x6a8a30, 0x3e6a24]) }); fern(k, .9, .6, .6); return { len: 2, h: 1.6 }; },
    logpile: (k) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { k.add(SH.cyl, { x: (i - (2 - r) / 2) * .9, y: .45 + r * .78, rx: Math.PI / 2, sx: .45, sy: 4, sz: .45, color: pick(C.bark) }); for (const e of [-2.01, 2.01]) k.add(SH.cyl, { x: (i - (2 - r) / 2) * .9, y: .45 + r * .78, z: e, rx: Math.PI / 2, sx: .42, sy: .03, sz: .42, color: 0xc89a62 }); } return { len: 4, h: 2.3 }; },
    antelope: (k) => { // céphalophe (petite antilope de forêt), orientée vers +x
      k.add(SH.sph, { y: .75, sx: .55, sy: .3, sz: .25, color: 0x8a4a22 });
      k.add(SH.sph, { x: .55, y: 1, sx: .17, sy: .14, sz: .12, color: 0x7a4020 });
      k.add(SH.cyl, { x: .42, y: .88, rz: -.8, sx: .08, sy: .35, sz: .08, color: 0x8a4a22 });
      for (const [x, z] of [[-.35, -.12], [-.35, .12], [.35, -.12], [.35, .12]]) k.add(SH.cyl, { x, y: .3, z, sx: .04, sy: .6, sz: .04, color: 0x5a3018 });
      for (const z of [-.06, .06]) k.add(SH.cone, { x: .55, y: 1.18, z, sx: .03, sy: .16, sz: .03, color: 0x2a2018 });
      return { len: .6, h: 1.1 };
    },
    pit: (k) => { // fosse de chercheurs d'or (à sauter), entourée de terre retournée
      k.add(SH.box, { y: .02, sx: 9.4, sy: .04, sz: 2.6, color: 0x3a1a0c });
      for (let i = 0; i < 10; i++) rock(k, R(-4.6, 4.6), (Math.random() < .5 ? -1 : 1) * 1.6, R(.35, .6), 0xa4532b);
      return { len: 2.6, h: 0 };
    },
    saviem: (k) => { // « car Saviem » : vieux car de brousse à nez arrondi, porte-bagages chargé (livrée fictive)
      const low = pick([0x1f5fb3, 0x138a48, 0xb0261e, 0xe07020]), top = 0xf2ead2;
      k.add(SH.rbox, { y: 1.05, z: -.3, sx: 2.3, sy: 1.1, sz: 6.6, color: low, mat: 'gloss' });
      k.add(SH.rbox, { y: 2.05, z: -.4, sx: 2.28, sy: 1, sz: 6.3, color: top, mat: 'gloss' });
      k.add(SH.rbox, { y: 1.05, z: 3.1, sx: 2.1, sy: 1.05, sz: 1.2, color: low, mat: 'gloss' }); // nez
      k.add(SH.box, { y: 2.1, sx: 2.31, sy: .62, sz: 5.6, color: 0x1e2a30, mat: 'gloss' });
      k.add(SH.box, { y: 2, z: 2.86, rx: -.25, sx: 2.05, sy: .8, sz: .06, color: 0x1e2a30, mat: 'gloss' });
      k.add(SH.box, { y: 1.05, z: 3.71, sx: 1, sy: .45, sz: .05, color: 0x9a9a9a, mat: 'gloss' });
      for (const sx of [-.75, .75]) k.add(SH.cyl, { x: sx, y: 1.1, z: 3.71, rx: Math.PI / 2, sx: .16, sy: .04, sz: .16, color: 0xfff6d0, mat: 'glow' });
      k.add(SH.box, { y: 2.62, z: -.6, sx: 2.1, sy: .08, sz: 5.2, color: 0x2a2a2a }); // porte-bagages
      for (let i = 0; i < 7; i++) k.add(SH.rbox, { x: R(-.7, .7), y: 2.9 + R(0, .25), z: -3 + i * .8, ry: R(-.3, .3), sx: R(.5, .9), sy: R(.35, .6), sz: R(.5, .8), color: pick([0x2a5aa8, 0xd3192b, 0x8a6a3a, 0x6a2a8a, 0xe8dcc0, 0x3a8a3a]) });
      k.add(SH.cyl, { x: .4, y: 3.15, z: 1.2, rz: Math.PI / 2, sx: .25, sy: .9, sz: .25, color: 0x4a7a2a }); // régime de plantain
      lights(k, 2.3, .9, 3.72, -3.62); wheels(k, [[-1.05, 2.4], [1.05, 2.4], [-1.05, -2.2], [1.05, -2.2]], .5, .3);
      return { len: 7.4, h: 3.3 };
    },
    agence: (k) => { // car d'agence de voyage moderne (livrée fictive, sans nom)
      const c1 = pick([0xd3192b, 0x138a48, 0x1f5fb3, 0xf2b01e]);
      k.add(SH.rbox, { y: 1.95, sx: 2.55, sy: 3.1, sz: 11.5, color: 0xf6f6f2, mat: 'gloss' });
      k.add(SH.box, { y: 2.45, sx: 2.58, sy: 1.05, sz: 10.4, color: 0x1e2a30, mat: 'gloss' });
      k.add(SH.box, { y: 2.35, z: 5.72, sx: 2.35, sy: 2.1, sz: .05, color: 0x1e2a30, mat: 'gloss' });
      for (const y of [1.05, 1.45]) k.add(SH.box, { y, z: -.5, sx: 2.6, sy: y === 1.05 ? .3 : .12, sz: 10.4, color: y === 1.05 ? c1 : 0xf2b01e });
      k.add(SH.box, { y: 3.55, z: 0, sx: 1.6, sy: .3, sz: 3, color: 0xd8d8d8 });
      lights(k, 2.55, .85, 5.76, -5.76); wheels(k, [[-1.18, 3.9], [1.18, 3.9], [-1.18, -3.1], [1.18, -3.1], [-1.18, -4.4], [1.18, -4.4]], .55, .35);
      return { len: 11.5, h: 3.6 };
    },
    quadRide: (k) => { // quad du complexe et son pilote
      quad(k, 0, 0, 0, pick([0x3a3a3a, 0xe07020, 0xd3192b])); k.add(SH.box, { y: .75, z: .8, sx: .9, sy: .12, sz: .12, color: 0xe07020 });
      k.add(SH.rbox, { y: 1.45, z: -.15, sx: .48, sy: .6, sz: .3, color: pick(C.cloth) });
      k.add(SH.sph, { y: 1.98, z: -.1, sx: .18, sy: .19, sz: .19, color: pick([0x1a1a1a, 0xf2f0e8, 0x1f5fb3]), mat: 'gloss' });
      for (const sd of [-1, 1]) { k.add(SH.cyl, { x: sd * .3, y: 1.4, z: .25, rx: 1.1, sx: .06, sy: .55, sz: .06, color: pick(C.skin) }); k.add(SH.cyl, { x: sd * .22, y: .95, z: .1, rx: 1.2, sx: .08, sy: .6, sz: .08, color: 0x2a2a3a }); }
      return { len: 1.6, h: 2.1 };
    },
    touristTrain: (k) => { // petit train touristique du complexe (wagons vert, jaune, violet comme sur la vidéo)
      const cols = [0x2fb37a, 0xf2c01e, 0x8a5ac8];
      k.add(SH.rbox, { y: 1, z: 3.6, sx: 1.5, sy: 1.3, sz: 2.2, color: 0xd3192b, mat: 'gloss' });
      k.add(SH.rbox, { y: 2.05, z: 3.2, sx: 1.4, sy: .9, sz: 1.2, color: 0x2fb37a, mat: 'gloss' });
      k.add(SH.box, { y: 2.6, z: 3.2, sx: 1.6, sy: .1, sz: 1.5, color: 0x1f5fb3 });
      k.add(SH.cyl, { y: 2, z: 4.3, sx: .18, sy: .9, sz: .18, color: 0x2a2a2a });
      k.add(SH.box, { y: 1.1, z: 4.72, sx: .9, sy: .35, sz: .04, color: 0xfff6d0, mat: 'glow' });
      for (let w = 0; w < 3; w++) {
        const zz = 1.2 - w * 2.7, cl = cols[w];
        k.add(SH.rbox, { y: .85, z: zz, sx: 1.5, sy: .8, sz: 2.4, color: cl, mat: 'gloss' });
        k.add(SH.rbox, { y: 2.3, z: zz, sx: 1.6, sy: .14, sz: 2.5, color: cl, mat: 'gloss' });
        for (const [px, pz] of [[-.68, -1.1], [.68, -1.1], [-.68, 1.1], [.68, 1.1]]) k.add(SH.cyl6, { x: px, y: 1.7, z: zz + pz, sx: .045, sy: 1.1, sz: .045, color: 0xf2f2f2 });
        for (let i = 0; i < 4; i++) k.add(SH.box, { x: (i % 2 ? .69 : -.69), y: 1.4, z: zz + (i < 2 ? -.4 : .4), sx: .04, sy: .25, sz: .5, color: 0xf2f2f2 });
        for (const [wx, wz] of [[-.72, -.8], [.72, -.8], [-.72, .8], [.72, .8]]) k.add(SH.wheel, { x: wx, y: .3, z: zz + wz, sx: .18, sy: .3, sz: .3, color: 0x1a1a1a });
      }
      return { len: 9.2, h: 2.6 };
    },
    transat: (k) => { for (const x of [-.5, .5]) { k.add(SH.box, { x, y: .28, z: -.25, sx: .7, sy: .08, sz: 1.3, color: 0xf2f2f2 }); k.add(SH.box, { x, y: .5, z: .55, rx: -.7, sx: .7, sy: .08, sz: .65, color: 0xf2f2f2 }); for (const [a, b] of [[-.3, -.8], [.3, -.8], [-.3, .4], [.3, .4]]) k.add(SH.box, { x: x + a, y: .12, z: b, sx: .05, sy: .24, sz: .05, color: 0xd8d8d8 }); } return { len: 1.8, h: .7 }; },
    fanions: (k) => { // guirlande de fanions et d'ampoules en travers de l'allée : glisser dessous
      for (const x of [-4.7, 4.7]) k.add(SH.cyl6, { x, y: 1.3, sx: .06, sy: 2.6, sz: .06, color: 0x6a4a30 });
      k.add(SH.box, { y: 1.75, sx: 9.4, sy: .03, sz: .03, color: 0x1a1a1a });
      for (let i = 0; i < 18; i++) { const x = -4.4 + i * .52; k.add(SH.cone, { x, y: 1.52, rx: Math.PI, sx: .2, sy: .42, sz: .03, color: [0xd3192b, 0x138a48, 0xf2c01e, 0x1f5fb3][i % 4], vary: 0 }); if (i % 2) k.add(SH.sph, { x: x + .26, y: 1.66, s: .06, color: 0xfff2b0, mat: 'glow' }); }
      return { len: .3, h: 1.8 };
    },
    springRider: (k) => { // jeux à ressort de l'aire de jeux (tortues bleues)
      for (const x of [-.55, .55]) { k.add(SH.cyl, { x, y: .03, sx: .3, sy: .06, sz: .3, color: 0x8a8a8a }); k.add(SH.cyl6, { x, y: .25, sx: .05, sy: .4, sz: .05, color: 0x9a9a9a }); k.add(SH.hemi, { x, y: .45, sx: .38, sy: .28, sz: .45, color: 0x1f7fd8, mat: 'gloss' }); k.add(SH.sph, { x, y: .55, z: .45, s: .13, color: 0x2a9a4a, mat: 'gloss' }); for (const sd of [-1, 1]) k.add(SH.cyl6, { x: x + sd * .12, y: .75, z: .2, rz: Math.PI / 2, sx: .025, sy: .25, sz: .025, color: 0xf2c01e }); }
      return { len: .9, h: .8 };
    },
    hedgeLow: (k) => { k.add(SH.rbox, { y: .33, sx: 2.3, sy: .66, sz: .7, color: 0x2f6f2a, vary: .1 }); for (let i = 0; i < 8; i++) k.add(pick(SH.blobs), { x: R(-1, 1), y: .6, z: R(-.25, .25), s: .22, color: pick(C.leaf) }); return { len: .7, h: .7 }; },
    caniveau: (k) => { // caniveau en béton en travers de l'allée (à sauter)
      k.add(SH.box, { y: -.2, sx: 9.6, sy: .4, sz: 1.2, color: 0x2a2420, vary: 0 });
      for (const z of [-.68, .68]) k.add(SH.box, { y: .03, z, sx: 9.6, sy: .1, sz: .18, color: 0xb8b2a8 });
      k.add(SH.box, { y: -.35, sx: 9.5, sy: .04, sz: 1.1, color: 0x4a5a5a, mat: 'gloss', vary: 0 });
      return { len: 1.3, h: 0 };
    },
    bench: (k) => { k.add(SH.box, { y: .45, sx: 1.8, sy: .07, sz: .45, color: 0x8a5a2a }); k.add(SH.box, { y: .75, z: -.2, sx: 1.8, sy: .3, sz: .05, color: 0x8a5a2a }); for (const x of [-.75, .75]) k.add(SH.box, { x, y: .22, sx: .1, sy: .44, sz: .4, color: 0x3a3a3a }); return { len: .5, h: .9 }; },
    chairs: (k) => { for (let i = 0; i < 3; i++) { const x = -.6 + i * .6, col = pick([0x2fb37a, 0xf2c01e, 0xd3192b, 0x1f7fd8]); k.add(SH.box, { x, y: .45, sx: .45, sy: .06, sz: .45, color: col }); k.add(SH.box, { x, y: .75, z: -.2, sx: .45, sy: .55, sz: .05, color: col }); for (const [a, b] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) k.add(SH.cyl6, { x: x + a, y: .22, z: b, sx: .025, sy: .44, sz: .025, color: col }); } return { len: .5, h: 1 }; },
    frond: (k) => { // palmes sèches tombées en travers (à sauter)
      for (let i = 0; i < 4; i++) k.add(SH.bent, { x: -4.4 + i * 2.6 + R(-.4, .4), y: .12, z: R(-.3, .3), ry: Math.PI / 2 + R(-.25, .25), rx: -.05, sx: 1.1, sy: .6, sz: 3.2, tile: 2, color: 0xb89a58 });
      for (let i = 0; i < 3; i++) k.add(SH.cyl, { x: -3 + i * 3, y: .12, rz: Math.PI / 2, sx: .07, sy: 3, sz: .07, color: 0x8a6a3a });
      return { len: .8, h: .4 };
    },
    regime: (k) => { // régimes de noix de palme posés au sol
      for (const x of [-.45, .45]) { k.add(SH.cone, { x, y: .35, sx: .35, sy: .7, sz: .35, color: 0x4a3a1a }); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = R(.1, .6), r = .38 * (1 - y / .8) + .06; k.add(SH.sph, { x: x + Math.cos(a) * r, y, z: Math.sin(a) * r, s: .07, color: pick([0xd8401a, 0xe86020, 0x3a1a0a, 0xb02a10]), mat: 'gloss' }); } }
      return { len: .8, h: .7 };
    },
    viper: (k) => { // vipère du Gabon : corps épais à motifs géométriques beige, brun et violacé
      const n = 26; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = (t - .5) * 1.9, z = Math.sin(t * 7) * .22, r = .11 * Math.sin(Math.PI * Math.min(1, t * 1.1 + .05)) + .03;
        k.add(SH.sph, { x, y: r * .8, z, sx: .09, sy: r * .8, sz: r, color: [0xd8c8a0, 0x6a3a28, 0x8a6a9a, 0xc8a878][i % 4], vary: .05 }); }
      k.add(SH.sph, { x: 1.02, y: .07, z: Math.sin(7) * .22, sx: .15, sy: .06, sz: .11, color: 0xd8c8a0 });
      return { len: .5, h: .25 };
    },
    pangolin: (k) => { // pangolin (orienté vers +x) : écailles imbriquées
      for (let i = 0; i < 9; i++) { const x = -.45 + i * .1, r = .2 * Math.sin(Math.PI * (i + 1) / 10) + .05; k.add(SH.hemi, { x, y: .16, sx: .09, sy: r * 1.1, sz: r, rz: -.3, color: i % 2 ? 0x7a5a3a : 0x8a6a42, mat: 'gloss' }); }
      k.add(SH.cone, { x: -.75, y: .1, rz: Math.PI / 2, sx: .09, sy: .45, sz: .07, color: 0x7a5a3a });
      k.add(SH.cone, { x: .55, y: .15, rz: -Math.PI / 2, sx: .07, sy: .22, sz: .07, color: 0xc8a888 });
      for (const [x, z] of [[-.25, -.12], [-.25, .12], [.25, -.12], [.25, .12]]) k.add(SH.cyl, { x, y: .07, z, sx: .03, sy: .14, sz: .03, color: 0x4a3a2a });
      return { len: .4, h: .45 };
    },
    serval: (k) => { // serval (« chat-tigre ») orienté vers +x : pelage fauve tacheté, grandes oreilles
      k.add(SH.sph, { y: .58, sx: .42, sy: .17, sz: .15, color: 0xd8a860 });
      k.add(SH.sph, { x: .45, y: .78, sx: .12, sy: .1, sz: .1, color: 0xd8a860 });
      for (const z of [-.06, .06]) k.add(SH.cone, { x: .44, y: .93, z, sx: .05, sy: .14, sz: .03, color: 0x2a2018 });
      for (let i = 0; i < 14; i++) k.add(SH.sph, { x: R(-.35, .35), y: .58 + R(-.05, .12), z: (i % 2 ? 1 : -1) * .14, s: .035, color: 0x1a1410 });
      for (const [x, z] of [[-.3, -.08], [-.3, .08], [.3, -.08], [.3, .08]]) k.add(SH.cyl, { x, y: .26, z, sx: .035, sy: .52, sz: .035, color: 0xc8984a });
      k.add(SH.cyl, { x: -.55, y: .6, rz: -1.1, sx: .03, sy: .3, sz: .03, stripe: [0x1a1410, 0xd8a860], color: 0xd8a860 });
      return { len: .5, h: 1 };
    },
  };
  return proto(name, B[name]);
}

// ---------- Objets à ramasser ----------
export function itemMesh(kind, mats) {
  const k = new Kit();
  if (kind === 'magnet') { // calebasse aimantée
    k.add(SH.sph, { y: -.05, sx: .42, sy: .38, sz: .42, color: 0xd8a040, mat: 'gloss' });
    k.add(SH.cyl, { y: .38, sx: .12, sy: .35, sz: .12, color: 0xc8902a, mat: 'gloss' });
    k.add(SH.torus, { y: -.05, rx: Math.PI / 2, sx: .43, sy: .43, sz: .5, color: 0xd3192b });
  } else if (kind === 'shield') { // masque protecteur (création artistique)
    k.add(SH.sph, { sx: .38, sy: .55, sz: .16, color: 0x6a3a1a, mat: 'gloss' });
    for (const x of [-.14, .14]) k.add(SH.sph, { x, y: .1, z: .13, sx: .09, sy: .04, sz: .03, color: 0xf8f2e2 });
    k.add(SH.box, { y: -.22, z: .14, sx: .16, sy: .05, sz: .03, color: 0xd3192b });
    k.add(SH.box, { y: .38, z: .1, sx: .55, sy: .06, sz: .04, color: 0xf2c01e });
  } else if (kind === 'sprint') { // plantain turbo
    for (let i = 0; i < 3; i++) k.add(SH.sph, { x: (i - 1) * .2, rz: (i - 1) * .3, sx: .1, sy: .5, sz: .1, color: 0xf2c81e, mat: 'gloss' });
    k.add(SH.cyl, { y: .5, sx: .08, sy: .15, sz: .08, color: 0x5a3a1a });
  } else if (kind === 'x2') {
    k.add(SH.cyl, { rx: Math.PI / 2, sx: .5, sy: .12, sz: .5, color: 0xd3192b, mat: 'gloss' });
    k.add(SH.box, { z: .07, rz: .7, sx: .45, sy: .1, sz: .02, color: 0xffffff, vary: 0 });
    k.add(SH.box, { z: .07, rz: -.7, sx: .45, sy: .1, sz: .02, color: 0xffffff, vary: 0 });
  } else if (kind === 'jump') { // sandales à ressort (création du jeu)
    k.add(SH.rbox, { y: -.28, sx: .3, sy: .07, sz: .62, color: 0x6a4424 });
    for (const z of [-.12, .1]) k.add(SH.torus, { y: -.2, z, rz: Math.PI / 2, sx: .2, sy: .2, sz: .5, color: 0x3a8a3a });
    for (let i = 0; i < 4; i++) k.add(SH.torus, { y: -.45 - i * .09, rx: Math.PI / 2, sx: .14, sy: .14, sz: .35, color: 0xc8c8c0, mat: 'gloss' });
    k.add(SH.sph, { y: .12, sx: .22, sy: .12, sz: .22, color: 0x7ad04a, mat: 'glow' });
  } else if (kind === 'cacao') { // cabosse de cacao mûre
    k.add(SH.sph, { sx: .22, sy: .4, sz: .22, rz: .2, color: 0xe8a018, mat: 'gloss' });
    for (let i = 0; i < 10; i++) k.add(SH.sph, { x: Math.cos(i * .628) * .2, z: Math.sin(i * .628) * .2, rz: .2, sx: .035, sy: .36, sz: .035, color: 0xc8701a });
    k.add(SH.cyl, { x: .08, y: .42, sx: .03, sy: .12, sz: .03, color: 0x5a3a1a });
  } else if (kind === 'mais') { // épi de maïs dans ses feuilles
    k.add(SH.sph, { sx: .14, sy: .42, sz: .14, rz: .25, stripe: [0xf6c21c, 0xe8a818], stripeN: 3, color: 0xf6c21c, mat: 'gloss' });
    for (const a of [-1, 1]) k.add(SH.sph, { x: a * .1, y: -.12, rz: .25 + a * .5, sx: .09, sy: .38, sz: .05, color: 0x7ab04a });
  } else if (kind === 'kola') { // noix de bitter kola
    for (let i = 0; i < 3; i++) k.add(SH.sph, { x: (i - 1) * .22, y: i === 1 ? .1 : 0, sx: .14, sy: .18, sz: .13, rz: (i - 1) * .4, color: 0x8a5a2a, mat: 'gloss' });
    k.add(SH.sph, { y: -.2, sx: .3, sy: .04, sz: .2, color: 0x4a8a3a });
  } else treasureParts(k, kind);
  k.add(SH.torus, { rx: Math.PI / 2, y: -.75, sx: .7, sy: .7, sz: .3, color: 0xf6c21c, mat: 'glow' });
  const g = new THREE.Group();
  for (const [b, geo] of Object.entries(k.geometries())) g.add(new THREE.Mesh(geo, mats[b]));
  return g;
}
function treasureParts(k, kind) {
  switch (kind) {
    case 'drum': k.add(SH.cyl, { sx: .35, sy: .7, sz: .35, color: 0x7a4a22, mat: 'gloss' }); k.add(SH.cyl, { y: .36, sx: .37, sy: .04, sz: .37, color: 0xe8d8b0 }); for (let i = 0; i < 8; i++) k.add(SH.box, { x: Math.cos(i) * .36, z: Math.sin(i) * .36, ry: -i, sx: .02, sy: .7, sz: .02, color: 0xd8c898 }); break;
    case 'balafon': k.add(SH.box, { y: -.25, sx: 1, sy: .06, sz: .4, color: 0x5a3a1a }); for (let i = 0; i < 7; i++) { k.add(SH.box, { x: -.42 + i * .14, y: -.1, sx: .11, sy: .05, sz: .42 - i * .03, color: 0xb8864e }); k.add(SH.sph, { x: -.42 + i * .14, y: -.4, s: .07 + (6 - i) * .008, color: 0xc8a050 }); } break;
    case 'basket': k.add(SH.cyl, { sx: .4, sy: .45, sz: .4, stripe: [0xc8a050, 0x8a5a2a], stripeN: 2, color: 0xc8a050 }); k.add(SH.torus, { y: .25, rx: Math.PI / 2, sx: .4, sy: .4, sz: .3, color: 0x8a5a2a }); break;
    case 'pod': k.add(SH.sph, { sx: .22, sy: .45, sz: .22, color: 0xe08a18, mat: 'gloss' }); for (let i = 0; i < 6; i++) k.add(SH.box, { x: Math.cos(i) * .2, z: Math.sin(i) * .2, ry: -i, sx: .03, sy: .7, sz: .03, color: 0xc0601a }); break;
    case 'nugget': k.add(SH.rock, { s: .35, color: 0xf2c21c, mat: 'gloss' }); k.add(SH.rock, { x: .25, y: .1, s: .15, color: 0xe8b818, mat: 'gloss' }); break;
    case 'paddle': k.add(SH.cyl, { y: .2, sx: .04, sy: 1, sz: .04, color: 0x8a5a2a }); k.add(SH.sph, { y: -.4, sx: .16, sy: .32, sz: .04, color: 0x9a6a3a }); break;
    case 'plane': k.add(SH.box, { sx: .8, sy: .14, sz: .25, color: 0x8a5a2a }); k.add(SH.box, { y: .1, x: .15, sx: .16, sy: .14, sz: .2, color: 0x6a4a2a }); break;
    case 'feather': k.add(SH.sph, { rz: .3, sx: .1, sy: .5, sz: .03, color: 0x9aa0a8 }); k.add(SH.sph, { y: -.45, rz: .3, sx: .08, sy: .12, sz: .03, color: 0xd3192b }); break;
    case 'print': k.add(SH.cyl, { rx: Math.PI / 2, sx: .5, sy: .08, sz: .5, color: 0x8a6a4a }); for (let i = 0; i < 4; i++) k.add(SH.sph, { x: -.24 + i * .16, y: .25, z: .05, s: .07, color: 0x3a2a1a }); k.add(SH.sph, { y: -.05, z: .05, sx: .25, sy: .18, sz: .03, color: 0x3a2a1a }); break;
    case 'carving': k.add(SH.cyl, { y: -.2, sx: .16, sy: .6, sz: .16, color: 0x6a3a1a, mat: 'gloss' }); k.add(SH.sph, { y: .25, sx: .16, sy: .22, sz: .16, color: 0x6a3a1a, mat: 'gloss' }); k.add(SH.box, { y: -.55, sx: .35, sy: .06, sz: .35, color: 0x4a2a12 }); break;
    case 'stone': k.add(SH.rock, { s: .4, sy: .5, color: 0x8a8478 }); k.add(SH.box, { y: .1, z: .3, sx: .4, sy: .1, sz: .02, color: 0x3a3a3a }); break;
    case 'sun': k.add(SH.cyl, { rx: Math.PI / 2, sx: .3, sy: .1, sz: .3, color: 0xf6c21c, mat: 'gloss' }); for (let i = 0; i < 8; i++) k.add(SH.cone, { x: Math.cos(i * .785) * .42, y: Math.sin(i * .785) * .42, rz: i * .785 - Math.PI / 2, sx: .08, sy: .2, sz: .04, color: 0xf6c21c, mat: 'gloss' }); k.add(SH.box, { y: -.6, sx: .08, sy: .6, sz: .08, color: 0xd8a020, mat: 'gloss' }); break;
    default: k.add(SH.box, { rx: .3, ry: .4, sx: .5, sy: .5, sz: .5, color: 0xf2c01e, mat: 'gloss' });
  }
}

// ---------- Panneaux ----------
export function signBoard(texKey, opts, w, h, postH = 2.2, posts = 2, mats) {
  const g = new THREE.Group();
  const fm = new THREE.MeshStandardMaterial({ map: signTex(texKey, opts), roughness: .6 }); fm.userData.temp = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fm);
  face.position.y = postH + h / 2; face.position.z = .06; g.add(face);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + .12, h + .12, .1), mats.paint || new THREE.MeshStandardMaterial({ color: 0x9a9a9a }));
  back.position.y = postH + h / 2; g.add(back);
  for (let i = 0; i < posts; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, postH + h, 8), mats.post || new THREE.MeshStandardMaterial({ color: 0x8a8a8a, metalness: .6, roughness: .4 }));
    p.position.set(posts === 1 ? 0 : (i ? 1 : -1) * w * .38, (postH + h) / 2, -.08); g.add(p);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export { R as rnd, pick };
