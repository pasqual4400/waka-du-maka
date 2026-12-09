// Chapitre 0 : entraînement dans Bagofit Sun City. Décor de chaque étape, d'après la visite filmée du complexe :
// esplanade et bâtiment jaune, allée des haies, jardins (grand conifère, drapeaux, aire de jeux, statue d'autruche),
// paillotes et terrain de sport, allée du monument et villa, piscine, bungalows roses, cases obus, palmeraie, sortie.
// Les volumes sont simplifiés ; aucun logo n'est reproduit (seuls les textes lisibles sur la vidéo sont repris).
import * as THREE from 'three';
import { SH, guarded } from './kit.js';
import * as P0 from './props.js';
const P = guarded(P0); // tout objet de décor posé sur la chaussée d'un autre tronçon est retiré
import { TOUR } from './data.js';
import { bscTex, bscMat, hipRoof, gable, obusHut } from './bsc.js';

const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const HALF = 4.5, SHW = 2.6, NEAR = HALF + SHW + .6;
const PINK = 0xe6a49a, YEL = 0xe8c87a, TEAL = 0x3f9a86, GREENROOF = 0x4f9a6a, DARKROOF = 0x3a4250, WHITE = 0xf4f2ea;

function textTex(lines, w = 1024, h = 256, bg = '#f7f7f2', fg = '#1f4f9e', border = '#1f4f9e') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = border; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([t, size, col], i) => { g.fillStyle = col || fg; g.font = `900 ${size}px 'Lilita One', 'Arial Black', Arial, sans-serif`; g.fillText(t, w / 2, h * (i + 1) / (lines.length + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.temp = true; return t;
}

export function buildTour(world, seg, k, turnSide) {
  const { L } = seg, sub = seg.kind === 'arrival' ? 'sortie' : seg.sub, q = world.q, g = seg.group;
  const A = -turnSide, B = turnSide;                      // A : côté sans carrefour ; B : côté du virage (s'arrête avant)
  const sEndB = L - HALF - 12, sEnd = L + HALF + 4, s0 = seg.idx > 0 ? HALF + 5 : -30;
  const X = (sd, u) => sd * (NEAR + u), Z = (s) => -s;
  const own = (m, cast = true) => { m.userData.own = true; m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  const roof = (x, z, sx, sz, y, h, col) => { const m = own(new THREE.Mesh(hipRoof(sx, sz, h), bscMat('tour' + col, { map: bscTex('tole'), color: col, roughness: .55, metalness: .3, side: THREE.DoubleSide }))); m.position.set(x, y, z); };
  const house = (sd, u0, u1, sa, sb, h, wall, roofCol, rh = 1.6) => { // bâtiment le long de la route, fenêtres côté route
    const x0 = X(sd, u0), x1 = X(sd, u1), xc = (x0 + x1) / 2, w = Math.abs(x1 - x0), d = sb - sa;
    k.add(SH.box, { x: xc, y: h / 2, z: Z((sa + sb) / 2), sx: w, sy: h, sz: d, color: wall, ao: .2 });
    roof(xc, Z((sa + sb) / 2), w, d, h, rh, roofCol);
    const fx = X(sd, u0) - sd * .04;
    for (let s = sa + 1.2; s < sb - 1.5; s += 2.6) { k.add(SH.box, { x: fx, y: 1.5, z: Z(s + .6), sx: .05, sy: 1.1, sz: 1.1, color: 0x26323a, mat: 'gloss' }); k.add(SH.box, { x: fx - sd * .02, y: .9, z: Z(s + .6), sx: .06, sy: .08, sz: 1.3, color: WHITE }); }
  };
  const lamp = (x, s) => { // lampadaire solaire (vu sur la vidéo)
    k.add(SH.cyl6, { x, y: 2.5, z: Z(s), sx: .07, sy: 5, sz: .07, color: 0x2a6a4a });
    k.add(SH.box, { x, y: 5.15, z: Z(s), rx: -.4, sx: .9, sy: .05, sz: .6, color: 0x1f3a6a, mat: 'gloss' });
    k.add(SH.box, { x: x - Math.sign(x) * .5, y: 4.85, z: Z(s), sx: .7, sy: .1, sz: .25, color: 0x3a3a3a });
    k.add(SH.box, { x: x - Math.sign(x) * .5, y: 4.79, z: Z(s), sx: .55, sy: .03, sz: .18, color: 0xfff6d0, mat: 'glow' });
  };
  const flag = (x, s, cols, cam = false) => {
    k.add(SH.cyl6, { x, y: 3.2, z: Z(s), sx: .05, sy: 6.4, sz: .05, color: 0xe8e8e8 });
    cols.forEach((c, i) => k.add(SH.box, { x, y: 5.85, z: Z(s) + .25 + i * .33, sx: .03, sy: .8, sz: .33, color: c, vary: 0 }));
    if (cam) k.add(SH.sph, { x: x + .02, y: 5.85, z: Z(s) + .58, s: .09, sy: .09, sz: .02, color: 0xf6d21c, vary: 0 });
  };
  const curbs = (red) => { for (const sd of [-1, 1]) for (let s = s0 < 0 ? 0 : s0 - 3; s < (sd === B ? sEndB + 8 : sEnd); s += 1) k.add(SH.box, { x: sd * (HALF + .12), y: .07, z: Z(s + .5), sx: .22, sy: .14, sz: .96, color: red && (s | 0) % 2 ? 0xc8282a : WHITE, vary: 0 }); };
  const trees = (sd, a, b, step, fn) => { for (let s = a; s < b; s += step * R(.8, 1.2)) fn(X(sd, R(2, 10)), Z(s)); };
  const okB = (s) => s < sEndB;
  const lawnAll = () => { for (let s = Math.max(0, s0); s < sEnd; s += 9) for (const sd of [-1, 1]) if (sd === A || okB(s)) P.grass(k, X(sd, R(-.4, 1.5)), Z(s), R(.6, .9)); };

  switch (sub) {
    case 'esplanade': {
      for (let s = Math.max(4, s0); s < L - 8; s += 4.5) flag(X(A, 1.2), s, pick([[0x138a48, 0xd3192b, 0xf2c01e], [0x1f5fb3, 0xf2f2f2, 0xd3192b], [0xe07020, 0xf2f2f2, 0x138a48], [0x2a8ad8, 0xf2c01e, 0x2a8ad8]]), s < 10);
      // bâtiment jaune à arcades et pignon central : « BAGOFIT SUN CITY · SINCE 2003 » (texte visible sur la vidéo)
      const sa = 16, sb = 42, u0 = 4, u1 = 13, xc = (X(B, u0) + X(B, u1)) / 2;
      k.add(SH.box, { x: xc, y: 2, z: Z((sa + sb) / 2), sx: u1 - u0, sy: 4, sz: sb - sa, color: YEL, ao: .2 });
      roof(xc, Z((sa + sb) / 2), u1 - u0, sb - sa, 4, 2.2, DARKROOF);
      const gb = own(new THREE.Mesh(gable(), bscMat('gableYel', { color: YEL, roughness: .8 }))); gb.scale.set(u1 - u0 + 3, 4 / 1.5, 9 / 1.732); gb.position.set(xc - B * 1.5, 4 + 2 / 1.5, Z(29));
      const gr = own(new THREE.Mesh(gable(), bscMat('gableRoof', { color: DARKROOF, roughness: .6 }))); gr.scale.set(u1 - u0 + 3.6, 4.4 / 1.5, 10 / 1.732); gr.position.set(xc - B * 1.5, 4.05 + 2.2 / 1.5, Z(29));
      const sign = own(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.6), new THREE.MeshStandardMaterial({ map: textTex([['BAGOFIT', 92], ['SUN CITY', 92], ['SINCE 2003', 40, '#1a1a1a']], 512, 320, '#e8eef6'), roughness: .5 })), false);
      sign.material.userData.temp = true; sign.position.set(X(B, .9), 5.3, Z(29)); sign.rotation.y = B > 0 ? -Math.PI / 2 : Math.PI / 2;
      for (let s = sa + 1; s <= sb - 1; s += 3) { k.add(SH.cyl, { x: X(B, u0 - 1.4), y: 1.6, z: Z(s), sx: .16, sy: 3.2, sz: .16, color: WHITE }); }
      k.add(SH.box, { x: X(B, u0 - .7), y: 3.3, z: Z((sa + sb) / 2), sx: 1.6, sy: .3, sz: sb - sa, color: WHITE });
      k.add(SH.box, { x: X(B, u0 - .7), y: .08, z: Z((sa + sb) / 2), sx: 1.6, sy: .16, sz: sb - sa, color: 0xd8d2c4 });
      for (let s = sa + 2; s < sb - 1; s += 3) k.add(SH.box, { x: X(B, u0) - B * .03, y: 1.3, z: Z(s), sx: .05, sy: 2.2, sz: 1.3, color: 0x22303a, mat: 'gloss' });
      // petit train et quads garés devant (décor)
      const tr = P.instance('touristTrain', world.mats); tr.position.set(X(B, 1.2), 0, Z(22)); tr.traverse(o => o.isMesh && (o.userData.own = true)); g.add(tr);
      for (let i = 0; i < 3; i++) P.quad(k, X(B, .6 + i * .3), Z(32 + i * 2), B * Math.PI / 2, [0x3a3a3a, 0xe07020, 0x3a3a3a][i]);
      // pylône de télécommunication derrière
      { const x = X(B, 20), z = Z(34); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(SH.box, { x: x + a * .9, y: 14, z: z + b * .9, rx: -b * .03, rz: a * .03, sx: .12, sy: 28, sz: .12, color: 0xb8bcc0 });
        for (let y = 2; y < 28; y += 2.4) for (const r of [0, Math.PI / 2]) k.add(SH.box, { x, y, z, ry: r, rz: .7, sx: 2.2 - y * .03, sy: .06, sz: .06, color: 0xb8bcc0 }); }
      for (let s = 10; s < L; s += 16) if (okB(s)) lamp(X(B, -.8), s);
      house(A, 18, 40, L - 40, L + 10, 3.2, YEL, DARKROOF, 1.8);
      break;
    }
    case 'allee': {
      for (const sd of [-1, 1]) { const e = sd === B ? sEndB : sEnd; k.add(SH.rbox, { x: sd * (HALF + 1.2), y: .55, z: Z((Math.max(0, s0) + e) / 2), sx: 1.1, sy: 1.1, sz: e - Math.max(0, s0), color: 0x2f6f2a, vary: .08 });
        for (let s = Math.max(0, s0) + 2; s < e - 1; s += 2.5) k.add(pick(SH.blobs), { x: sd * (HALF + 1.2), y: 1.1, z: Z(s), sx: .7, sy: .35, sz: 1.4, color: pick([0x3f8a33, 0x4a9a3a, 0x7ab04a]) }); }
      for (let s = 8; s < L; s += 14) { lamp(X(A, -1), s); if (okB(s)) lamp(X(B, -1), s); }
      trees(A, 0, L, 9, (x, z) => P.mango(k, x, z, R(.8, 1.1))); trees(B, 0, sEndB, 11, (x, z) => P.rainTree(k, x, z, R(.8, 1)));
      house(A, 16, 26, 30, 60, 3, PINK, GREENROOF);
      break;
    }
    case 'jardins': {
      lawnAll();
      // grand conifère au tronc chaulé, guirlandes d'ampoules
      { const x = X(A, 5), z = Z(18); k.add(SH.cyl, { x, y: 7, z, sx: .35, sy: 14, sz: .35, color: 0x5a4030 }); k.add(SH.cyl, { x, y: .6, z, sx: .4, sy: 1.2, sz: .4, color: WHITE });
        k.add(SH.cyl, { x, y: .1, z, sx: 1.6, sy: .2, sz: 1.6, color: 0xe8e0d0 });
        for (let i = 0; i < 8; i++) P.crown(k, x, 2.6 + i * 1.6, z, 2.7 - i * .3, 4, 0xb8d0b0, 8); }
      for (let i = 0; i < 6; i++) flag(X(B, 1 + (i % 2) * 2), 8 + i * 3, pick([[0x138a48, 0xd3192b, 0xf2c01e], [0xf2c01e, 0x138a48, 0xf2c01e], [0xe07020, 0xf2f2f2, 0x138a48], [0xd3192b, 0x1f5fb3, 0xf2f2f2]]), i === 0);
      // aire de jeux : jeux à ressort bleus, tables champignons
      for (let i = 0; i < 4; i++) { const sp = P.instance('springRider', world.mats); sp.position.set(X(B, 3 + (i % 2) * 2.5), 0, Z(32 + i * 3)); sp.rotation.y = R(0, 6); sp.traverse(o => o.isMesh && (o.userData.own = true)); g.add(sp); }
      for (let i = 0; i < 3; i++) { const x = X(B, 7 + i * 2), z = Z(36 + i * 3); k.add(SH.cyl, { x, y: .4, z, sx: .12, sy: .8, sz: .12, color: 0xe8e0d0 }); k.add(SH.sph, { x, y: .85, z, sx: .7, sy: .2, sz: .7, color: pick([0xf2c01e, 0xd3192b, 0xf2f2f2]) }); }
      // statue d'autruche sur socle rond turquoise
      { const x = X(A, 3.5), z = Z(48); k.add(SH.cyl, { x, y: .3, z, sx: 1.3, sy: .6, sz: 1.3, color: 0x3aa89a }); k.add(SH.box, { x, y: .65, z, sx: .9, sy: .1, sz: .9, color: 0xf2c01e });
        k.add(SH.sph, { x, y: 1.9, z, sx: .55, sy: .45, sz: .4, color: 0x1a1a1a, mat: 'gloss' }); k.add(SH.sph, { x: x - A * .45, y: 2, z, sx: .25, sy: .18, sz: .25, color: 0xf2f2f2 });
        k.add(SH.cyl, { x: x + A * .2, y: 2.75, z, rz: -A * .15, sx: .07, sy: 1.3, sz: .07, color: 0xd8a888 }); k.add(SH.sph, { x: x + A * .3, y: 3.45, z, sx: .14, sy: .1, sz: .1, color: 0xd8a888 });
        for (const dz of [-.15, .15]) k.add(SH.cyl, { x, y: 1.1, z: z + dz, sx: .05, sy: 1.1, sz: .05, color: 0xd8a888 }); }
      house(A, 14, 22, 26, 70, 3, 0x9fd0c0, GREENROOF); house(B, 16, 24, 8, sEndB, 3, PINK, GREENROOF);
      for (let i = 0; i < 12; i++) k.add(SH.sph, { x: X(A, 13.5), y: 2.9, z: Z(28 + i * 3.5), s: .07, color: 0xfff2b0, mat: 'glow' });
      trees(A, 55, L, 8, (x, z) => P.palm(k, x, z, R(.8, 1)));
      break;
    }
    case 'paillotes': {
      lawnAll();
      for (let i = 0; i < 4; i++) { const x = X(A, 4 + (i % 2) * 7), z = Z(10 + i * 16); // paillote : pilier central, toit conique vert, socle rond
        k.add(SH.cyl, { x, y: .08, z, sx: 3.2, sy: .16, sz: 3.2, color: 0xd8d0c0 }); k.add(SH.cyl, { x, y: 1.5, z, sx: .2, sy: 3, sz: .2, color: 0x8a5a3a });
        for (let j = 0; j < 8; j++) { const a = j * .785; k.add(SH.cyl6, { x: x + Math.cos(a) * 1.4, y: 3.05, z: z + Math.sin(a) * 1.4, rz: Math.cos(a) * .9, rx: -Math.sin(a) * .9, sx: .04, sy: 1.6, sz: .04, color: 0x8a5a3a }); }
        k.add(SH.cone, { x, y: 3.5, z, sx: 3.8, sy: .9, sz: 3.8, color: GREENROOF }); k.add(SH.cone, { x, y: 4.2, z, sx: .25, sy: .7, sz: .25, color: GREENROOF });
        k.add(SH.cyl, { x: x + 1, y: .4, z, sx: .5, sy: .05, sz: .5, color: WHITE }); }
      house(A, 18, 26, Math.max(0, s0), L, 3, 0xf0e6d2, GREENROOF); // commence après le carrefour d'entrée (ne coupe plus la route précédente)
      // terrain de sport usé (rouge et vert), grillage, palmiers derrière
      { const u0 = 2, u1 = 22, sa = 8, sb = Math.min(48, sEndB); if (sb > sa + 10) {
        k.add(SH.box, { x: (X(B, u0) + X(B, u1)) / 2, y: .05, z: Z((sa + sb) / 2), sx: u1 - u0, sy: .06, sz: sb - sa, color: 0xa84a32, vary: .05 });
        k.add(SH.box, { x: (X(B, u0 + 2) + X(B, u1 - 2)) / 2, y: .07, z: Z((sa + sb) / 2), sx: u1 - u0 - 4, sy: .04, sz: sb - sa - 4, color: 0x3a7a5a, vary: .05 });
        for (let s = sa; s <= sb; s += 2.5) k.add(SH.cyl6, { x: X(B, u0), y: 1.5, z: Z(s), sx: .04, sy: 3, sz: .04, color: 0x2a5a3a });
        k.add(SH.box, { x: X(B, u0), y: 2.9, z: Z((sa + sb) / 2), sx: .03, sy: .05, sz: sb - sa, color: 0x2a5a3a });
        for (let i = 0; i < 6; i++) P.palm(k, X(B, u1 + R(2, 8)), Z(R(sa, sb)), R(.9, 1.1)); } }
      break;
    }
    case 'monument': {
      curbs(false);
      // monument : socle de pierre, médaillon (emblème non reproduit), drapeaux en cercle
      { const x = X(A, 6), z = Z(26); k.add(SH.cyl, { x, y: .25, z, sx: 4, sy: .5, sz: 4, color: 0xe8e0d0 }); k.add(SH.cyl, { x, y: .6, z, sx: 2.6, sy: .3, sz: 2.6, color: 0xd8ccb8 });
        k.add(SH.rbox, { x, y: 1.3, z, sx: 2.2, sy: 1.2, sz: 1.2, color: 0x8a9a7a }); k.add(SH.cyl, { x, y: 2.7, z, rz: Math.PI / 2, sx: 1, sy: .3, sz: 1, color: WHITE, mat: 'gloss' });
        k.add(SH.torus, { x: x - A * .16, y: 2.7, z, ry: Math.PI / 2, sx: .92, sy: .92, sz: .5, color: 0xd8a820, mat: 'gloss' });
        for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4; flag(x + Math.cos(a) * 5 * A, 26 + Math.sin(a) * 5, pick([[0x138a48, 0xd3192b, 0xf2c01e], [0x1f5fb3, 0xf2f2f2, 0xd3192b], [0xf2c01e, 0x138a48, 0xf2c01e]]), i === 3); } }
      // villa moderne à étage (blanc et bois)
      { const x = X(A, 8), z = Z(56); k.add(SH.box, { x, y: 1.6, z, sx: 6, sy: 3.2, sz: 7, color: 0x8a6a4a }); k.add(SH.box, { x, y: 4.6, z, sx: 6.6, sy: 2.8, sz: 7.6, color: WHITE });
        k.add(SH.box, { x, y: 6.1, z, sx: 7.4, sy: .25, sz: 8.4, color: 0xd8d8d8 }); k.add(SH.box, { x: x - A * 3.4, y: 3.6, z, sx: .9, sy: .1, sz: 6, color: 0xd8d8d8 });
        k.add(SH.box, { x: x - A * 3.85, y: 4, z, sx: .05, sy: .8, sz: 6, color: 0x9ab8c8, mat: 'gloss' }); k.add(SH.box, { x: x - A * 3.32, y: 4.7, z, sx: .05, sy: 1.6, sz: 5, color: 0x3a3020, mat: 'gloss' }); }
      house(B, 8, 18, 6, sEndB, 3.2, 0xb8583a, TEAL, 2);
      trees(A, 0, 15, 6, (x, z) => P.bush(k, x, z, .8));
      break;
    }
    case 'piscine': {
      const px = X(A, 9), pz = Z(32); k.add(SH.box, { x: px, y: .04, z: pz, sx: 22, sy: .08, sz: 34, color: 0xd8b088, vary: .03 });
      P.pool(k, px, pz, 16, 9);
      k.add(SH.box, { x: px, y: .16, z: pz, sx: 15.6, sy: .02, sz: 8.6, color: 0x1f6fb8, mat: 'gloss', vary: 0 });
      for (let i = 0; i < 8; i++) { const ch = P.instance(i % 2 ? 'chairs' : 'transat', world.mats); ch.position.set(px + R(-8, 8), 0, pz + (i < 4 ? -7 : 7) + R(-1, 1)); ch.rotation.y = R(-.5, .5); ch.traverse(o => o.isMesh && (o.userData.own = true)); g.add(ch); }
      house(A, 4, 9, 48, 58, 2.6, PINK, 0x7a8a82, 1.2);
      // long bâtiment à toit vert et piliers de brique, côté virage
      { const sb = Math.min(L - 10, sEndB); if (sb > 15) { house(B, 6, 14, 6, sb, 3, 0xf0e6d2, GREENROOF, 1.8);
        for (let s = 7; s < sb; s += 3) k.add(SH.box, { x: X(B, 5.2), y: 1.5, z: Z(s), sx: .35, sy: 3, sz: .35, color: 0x9a4a32 }); } }
      trees(A, 0, L, 10, (x, z) => P.palm(k, x + A * 14, z, R(.9, 1.1)));
      break;
    }
    case 'bungalows': {
      curbs(true);
      for (const sd of [-1, 1]) for (let s = Math.max(6, s0 + 4); s < (sd === B ? sEndB - 4 : L); s += 13) { // bungalows roses, toits verts
        const x = X(sd, 6 + (s / 13 % 2) * 4), z = Z(s); k.add(SH.box, { x, y: 1.45, z, sx: 6, sy: 2.9, sz: 7, color: PINK, ao: .2 }); roof(x, z, 6, 7, 2.9, 1.5, GREENROOF);
        k.add(SH.box, { x: x - sd * 3.02, y: 1, z, sx: .05, sy: 2, sz: .9, color: 0x5a3a2a }); k.add(SH.box, { x: x - sd * 3.02, y: 1.6, z: z + 2, sx: .05, sy: .9, sz: 1, color: 0x26323a, mat: 'gloss' });
        k.add(SH.box, { x: x - sd * 3.6, y: .1, z, sx: 1.2, sy: .2, sz: 2.4, color: 0xe8dcc8 }); }
      trees(A, 0, L, 18, (x, z) => P.mango(k, x + A * 6, z, R(1, 1.3))); trees(B, 0, sEndB, 20, (x, z) => P.mango(k, x + B * 6, z, R(1, 1.2)));
      for (let s = 4; s < L; s += 12) { k.add(SH.cyl, { x: X(A, .8), y: .5, z: Z(s), sx: .14, sy: 1, sz: .14, color: WHITE }); P.bush(k, X(A, .8), Z(s), .6); }
      break;
    }
    case 'cases': {
      // trois cases obus reliées par un mur peint de motifs colorés
      for (let i = 0; i < 3; i++) { const m = own(obusHut()); m.scale.setScalar(.85); m.position.set(X(A, 8), 0, Z(18 + i * 7)); k.add(SH.cyl, { x: X(A, 8), y: 5.35, z: Z(18 + i * 7), sx: .25, sy: .3, sz: .25, color: 0x9a9a9a }); }
      k.add(SH.box, { x: X(A, 5.6), y: .9, z: Z(25), sx: .3, sy: 1.8, sz: 18, stripe: [0xf2c01e, 0x3aa0d8, 0xf2f2f2, 0xd3192b], stripeN: 2, color: 0xf2c01e });
      for (let i = 0; i < 3; i++) { k.add(SH.box, { x: X(A, 5.75), y: 1, z: Z(18 + i * 7) , sx: .1, sy: 1.6, sz: 1, color: 0xc86a3a }); k.add(SH.torus, { x: X(A, 5.75), y: 1.8, z: Z(18 + i * 7), ry: Math.PI / 2, s: .5, sz: .3, color: 0x3aa0d8 }); }
      // château d'eau sur structure métallique, palmiers royaux
      { const x = X(B, 6), z = Z(Math.min(30, sEndB - 6)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(SH.box, { x: x + a * 1.3, y: 4, z: z + b * 1.3, sx: .15, sy: 8, sz: .15, color: 0x5a5a5a });
        for (let y = 1.5; y < 8; y += 2) for (const r of [0, Math.PI / 2]) k.add(SH.box, { x, y, z, ry: r, rz: .6, sx: 3.2, sy: .06, sz: .06, color: 0x5a5a5a });
        k.add(SH.box, { x, y: 8.1, z, sx: 3.2, sy: .2, sz: 3.2, color: 0x5a5a5a }); k.add(SH.cyl, { x, y: 9.4, z, sx: 1.3, sy: 2.4, sz: 1.3, color: 0x2a2a2a, mat: 'gloss' }); }
      for (let s = 8; s < sEndB; s += 9) { const x = X(B, R(1, 3)); k.add(SH.cyl, { x, y: 4, z: Z(s), sx: .22, sy: 8, sz: .22, color: 0xd8d0c0 }); P.palm(k, x, Z(s), .7); }
      for (let s = 10; s < L; s += 15) lamp(X(A, -1), s);
      P.rainTree(k, X(A, 3), Z(48), 1.2);
      break;
    }
    case 'palmeraie': case 'sortie': {
      const rows = [3, 4, 5][q];
      for (const sd of [-1, 1]) for (let r = 0; r < rows; r++) for (let s = Math.max(2, s0) + (r % 2) * 3; s < (sd === B ? sEndB : sEnd); s += 6.5) if (Math.random() < .9) P.palm(k, X(sd, 1 + r * 5.5 + R(-.6, .6)), Z(s), R(.85, 1.1));
      for (let s = 0; s < sEnd; s += 5) for (const sd of [-1, 1]) if (sd === A || okB(s)) { P.grass(k, X(sd, R(0, 20)), Z(s), R(.8, 1.2)); if (Math.random() < .4) P.fern(k, X(sd, R(0, 20)), Z(s + 2), R(.7, 1)); }
      if (sub === 'sortie') house(A, 26, 34, 10, 50, 3, PINK, GREENROOF);
      break;
    }
  }
  for (let s = -20; s < L; s += 12) { P.canopyWall(k, A * R(46, 60), Z(s), 1.2); if (s < L - 20) P.canopyWall(k, B * R(46, 60), Z(s), 1.2); }
}

export function tourSigns(world, seg, turnSide) {
  const g = seg.group, m = world.mats, idx = TOUR.findIndex(t => t.id === seg.sub);
  const place = (b, x, z, ry) => { b.position.set(x, 0, z); b.rotation.y = ry; b.traverse(o => o.isMesh && (o.userData.own = true)); g.add(b); };
  if (seg.kind === 'arrival') { // panneau de sortie du complexe (texte vu sur la vidéo ; logo non reproduit)
    const b = P.signBoard('bscMerci', { w: 1024, h: 260, bg: '#f7f7f2', fg: '#1f6fc8', border: '#1f6fc8', lines: [{ t: 'MERCI ET À BIENTÔT', size: 104 }, { t: 'Thank you, see you soon', size: 50, color: '#3a3a3a', weight: 700 }] }, 8, 2, 3.6, 2, m);
    place(b, 0, -seg.gateS, 0); b.children.forEach(c => { if (c.geometry?.type === 'CylinderGeometry') c.position.x *= 1.35; });
    return;
  }
  const t = TOUR[idx], next = TOUR[idx + 1];
  const b = P.signBoard('tour:' + t.id, { w: 512, h: 220, bg: '#0f3f26', fg: '#ffffff', border: '#f6c21c', lines: [{ t: t.name.fr, size: t.name.fr.length > 18 ? 46 : 64 }, { t: t.name.en, size: 36, color: '#f6d690', weight: 700 }] }, 2.6, 1.1, 1.1, 2, m);
  place(b, -turnSide * (HALF + SHW + .4), -(seg.idx === 0 ? 14 : 9), -turnSide * .5);
  const arrow = seg.turn === 'L' ? '←' : '→', dest = next ? next.name.fr : 'Sortie';
  const d = P.signBoard('tdir:' + dest + arrow, { w: 512, h: 160, bg: '#0d6a3a', lines: [{ t: seg.turn === 'L' ? `${arrow} ${dest}` : `${dest} ${arrow}`, size: dest.length > 16 ? 44 : 60 }] }, 3.6, 1.1, 1.6, 2, m);
  place(d, -turnSide * 1.2, -(seg.L + HALF + 1.6), 0);
}
