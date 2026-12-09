// Génération du monde par segments (« chunks ») : la route avance vers le nord, tourne à chaque carrefour
// (nord → est/ouest → nord...), ce qui garantit qu'elle ne se recoupe jamais. Seuls ~6 segments existent à la fois.
import * as THREE from 'three';
import { Kit, SH, guarded } from './kit.js';
import * as P0 from './props.js';
const P = guarded(P0); // tout objet de décor posé sur la chaussée d'un autre tronçon est retiré
import { getNormal, getTex, signTex } from './textures.js';
import { CHAPTERS, TOUR } from './data.js';
import { buildBSC } from './bsc.js';
import { buildTour, tourSigns } from './tour.js';
// lettre du mot du jour (W-A-K-A) : jeton orange qui tourne, comme les pièces ; une texture par lettre, partagée
const letterTex = {};
function letterMesh(L) {
  if (!letterTex[L]) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(54, 46, 8, 64, 64, 62); gr.addColorStop(0, '#ffb04a'); gr.addColorStop(.65, '#e2400c'); gr.addColorStop(1, '#9a1a06');
    x.beginPath(); x.arc(64, 64, 58, 0, Math.PI * 2); x.fillStyle = gr; x.fill(); x.lineWidth = 7; x.strokeStyle = '#ffd04a'; x.stroke();
    x.font = "900 84px 'Lilita One', 'Arial Black', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 10; x.strokeStyle = '#5a1a06'; x.strokeText(L, 64, 70); x.fillStyle = '#fff'; x.fillText(L, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; letterTex[L] = t;
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: letterTex[L], transparent: true, alphaTest: .4, side: THREE.DoubleSide, toneMapped: false }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .05, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd04a, toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.position.y = -.75; g.add(m, ring); return g;
}
import { parts, M } from './assets.js';

export const LANE = 2.5, RW = 9, HALF = RW / 2, SHW = 2.6;
// statue d'éléphant de forêt, stylisée, sur socle (≈ 4,5 m de haut avec le socle)
function elephantStatue() {
  const G = new THREE.Group(); G.name = 'elephant'; const st = new THREE.MeshStandardMaterial({ color: 0x8a8780, roughness: .85 }), base = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: .9 }), ivory = new THREE.MeshStandardMaterial({ color: 0xeee6cf, roughness: .5 });
  for (const mt of [st, base, ivory]) mt.userData.temp = true;
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; G.add(o); return o; };
  add(new THREE.BoxGeometry(3.6, 1.1, 2.2), base, 0, .55, 0); add(new THREE.BoxGeometry(3.9, .2, 2.5), base, 0, 1.2, 0);
  const y0 = 1.3, sph = new THREE.SphereGeometry(1, 20, 14);
  add(sph, st, 0, y0 + 1.75, 0, 1.45, .95, .85);                       // corps
  for (const [x, z] of [[-.85, -.45], [-.85, .45], [.8, -.45], [.8, .45]]) add(new THREE.CylinderGeometry(.3, .33, 1.3, 12), st, x, y0 + .65, z);
  const hd = add(sph, st, 1.55, y0 + 2.3, 0, .62, .66, .58);         // tête
  const ear = st.clone(); ear.side = THREE.DoubleSide; ear.userData.temp = true;
  for (const sz of [-1, 1]) { const e = add(new THREE.CircleGeometry(.62, 16), ear, 1.3, y0 + 2.35, sz * .55); e.rotation.y = sz * 1.25; e.scale.set(.9, 1.05, 1); }
  const trunk = new THREE.CatmullRomCurve3([new THREE.Vector3(1.95, y0 + 2.15, 0), new THREE.Vector3(2.3, y0 + 1.5, 0), new THREE.Vector3(2.35, y0 + .8, 0), new THREE.Vector3(2.6, y0 + .45, 0)]);
  add(new THREE.TubeGeometry(trunk, 20, .17, 10), st, 0, 0, 0);
  for (const sz of [-1, 1]) { const tk = add(new THREE.ConeGeometry(.07, .75, 8), ivory, 2.15, y0 + 1.7, sz * .22); tk.rotation.z = -2.2; }
  add(new THREE.CylinderGeometry(.04, .02, .7, 6), st, -1.5, y0 + 1.5, 0).rotation.z = -.3; // queue
  void hd; return G;
}
// taches de soleil sous la canopée : motif procédural en coordonnées monde, appliqué aux sols (intensité réglée par main.js)
export const DAPPLE = { value: 0 }, DAPPLE_T = { value: 0 };
export function dapple(mat, k = 1, macro = 0) { // macro : grandes plaques plus sèches ou plus vertes sur l'herbe (casse la répétition de la texture)
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.dapple = DAPPLE; sh.uniforms.dappleT = DAPPLE_T;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_INSTANCING\nvWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform float dapple; uniform float dappleT;
      float dh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float dn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(dh(i), dh(i+vec2(1,0)), f.x), mix(dh(i+vec2(0,1)), dh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 q = vWP.xz * .12 + vec2(dappleT * .05, dappleT * .03);
        float n = dn(q) * .6 + dn(q * 2.3 + 7.1) * .3 + dn(q * 5.1 + 3.3) * .1;
        float lit = smoothstep(.4, .58, n);
        diffuseColor.rgb *= mix(1.0, mix(.66, 1.22, lit), dapple * ${k.toFixed(2)}); }${macro ? `
      { vec2 q = vWP.xz * .028; float m = dn(q) * .65 + dn(q * 2.7 + 5.3) * .35; m = smoothstep(.25, .75, m);
        float d = smoothstep(.55, .9, dn(vWP.xz * .06 + 11.7)); // taches d'herbe sèche
        diffuseColor.rgb *= mix(vec3(.8, .9, .78), vec3(1.1, 1.06, .94), m) * ${macro.toFixed(2)} + (1.0 - ${macro.toFixed(2)});
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.32, 1.12, .62), d * .55 * ${macro.toFixed(2)}); }` : ''}`);
  };
  mat.customProgramCacheKey = () => 'dapple' + k + '_' + macro;
  return mat;
}
const DIRV = [[0, -1], [1, 0], [-1, 0]];
const R = P.rnd, pick = P.pick;
const VLEN = { taxi: 4.3, pickup: 5, bus: 10.5, grumier: 13, saviem: 7.4, agence: 11.5 };

export class World {
  constructor(scene, mats, quality) {
    this.scene = scene; this.mats = mats; this.q = quality; this.segs = [];
    this.coinGeo = new THREE.CylinderGeometry(.42, .42, .09, 24).rotateX(Math.PI / 2);
    const ct = getTex('coin');
    const cg = { emissive: 0x7a4a00, emissiveIntensity: .55 }; // léger éclat doré (halo en Ultra)
    this.coinMat = [new THREE.MeshStandardMaterial({ color: 0xd8a020, metalness: .9, roughness: .3, ...cg }), new THREE.MeshStandardMaterial({ map: ct, metalness: .75, roughness: .28, ...cg }), new THREE.MeshStandardMaterial({ map: ct, metalness: .75, roughness: .28, ...cg })];
    this.groundMats = {};
    this.roadMats = {};
  }
  groundMat(kind) {
    if (!this.groundMats[kind]) {
      const tint = 0xffffff;
      const tx = kind === 'earth' ? 'earth' : 'grass';
      this.groundMats[kind] = dapple(new THREE.MeshStandardMaterial({ map: getTex(tx), color: tint, roughness: 1, ...(this.q >= 1 ? { normalMap: getNormal(tx, 2.5), normalScale: new THREE.Vector2(.8, .8) } : {}) }), kind === 'earth' ? 1 : .8, kind === 'earth' ? 0 : 1);
    }
    return this.groundMats[kind];
  }
  roadMat(kind) {
    if (!this.roadMats[kind]) {
      const nrm = this.q >= 1 ? { normalMap: getNormal(kind, kind === 'planks' ? 3 : 2.2), normalScale: new THREE.Vector2(1, 1) } : {};
      this.roadMats[kind] = dapple(new THREE.MeshStandardMaterial({ map: getTex(kind), roughness: kind === 'steel' ? .6 : kind === 'asphalt' ? .82 : .95, metalness: kind === 'steel' ? .3 : 0, ...nrm }), kind === 'asphalt' || kind === 'steel' ? .45 : 1);
      if (kind === 'planks' && this.q >= 1) { // planches PBR (textures/planches_*.jpg, voir ASSETS.md) ; la texture dessinée reste en Basse
        const tl = this.texLoader || (this.texLoader = new THREE.TextureLoader()), ld = (f, srgb) => { const t = tl.load((globalThis.WAKA_TEX && globalThis.WAKA_TEX[f]) || `textures/${f}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 9); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
        const m = this.roadMats[kind]; m.map = ld('planches_color', true); m.normalMap = ld('planches_normal'); m.roughnessMap = ld('planches_rough'); m.roughness = 1; m.color.set(0xd8c8b0);
      }
    }
    return this.roadMats[kind];
  }
  reset(run) {
    for (const s of this.segs) this.disposeSeg(s);
    this.segs = []; this.run = run; this.coinTot = {}; // pièces posées par chapitre (étoile « la moitié des pièces »)
    this.gen = { x: 0, z: 0, d: 0, n: 0, cum: 0, chap: run.chapter, chapCum: 0, arrived: false };
    for (let i = 0; i < 6; i++) this.newSeg();
  }
  disposeSeg(s) {
    this.scene.remove(s.group);
    s.group.traverse(o => {
      if (o.isInstancedMesh) { o.dispose(); return; }
      if (!o.isMesh) return;
      if (!o.geometry.userData.shared) o.geometry.dispose();
      const mt = o.material;
      if (mt && !Array.isArray(mt) && mt.userData.temp) { if (mt.map && mt.map.userData.temp) mt.map.dispose(); mt.dispose(); }
    });
  }
  shift() { this.disposeSeg(this.segs.shift()); }
  ensure(cur) { while (this.segs.length - cur < 6) this.newSeg(); }

  pickBiome(ch) {
    const mix = ch.mix; let tot = 0; for (const k in mix) tot += mix[k];
    let r = Math.random() * tot; for (const k in mix) { r -= mix[k]; if (r <= 0) return k; }
    return 'road';
  }
  newSeg() {
    const g = this.gen, run = this.run;
    const ch = CHAPTERS[g.chap % CHAPTERS.length];
    let kind, L, town = null, sub = null;
    if (ch.training && !run.endless) { // chapitre 0 : visite scénarisée du complexe
      if (g.n < TOUR.length) { kind = 'tour'; sub = TOUR[g.n].id; L = TOUR[g.n].L; }
      else { kind = 'arrival'; town = 'Bagofit Sun City'; sub = 'sortie'; L = 90; g.arrived = true; }
    } else if (g.n === 0) { kind = run.chapter === 1 && !run.endless ? 'bsc' : 'town'; town = ch.from; L = kind === 'bsc' ? 175 : 90; }
    else if (g.chapCum >= ch.len && !g.arrived) { kind = 'arrival'; town = ch.to; L = 90; g.arrived = true; }
    else if (g.arrived) { // après l'arrivée (mode infini) : chapitre suivant
      g.chap++; if (CHAPTERS[g.chap % CHAPTERS.length].training) g.chap++; g.chapCum = 0; g.arrived = false; const c2 = CHAPTERS[g.chap % CHAPTERS.length]; kind = this.pickBiome(c2); L = 70 + (Math.random() * 45 | 0);
    } else { kind = this.pickBiome(ch); L = 70 + (Math.random() * 45 | 0); if (kind === this.lastKind && Math.random() < .5) kind = this.pickBiome(ch); }
    if (kind === 'bridge') L = 80;
    this.lastKind = kind;
    const chap = CHAPTERS[g.chap % CHAPTERS.length];
    const turn = g.d === 0 ? (Math.random() < .5 ? 'L' : 'R') : (g.d === 1 ? 'L' : 'R');
    const nd = g.d === 0 ? (turn === 'L' ? 2 : 1) : 0;
    const dx = DIRV[g.d][0], dz = DIRV[g.d][1];
    const seg = { x: g.x, z: g.z, dx, dz, rx: -dz, rz: dx, L, turn, kind, sub, tour: !!sub, town, chapIdx: g.chap, cumStart: g.cum, chapCumStart: g.chapCum, obs: [], coins: [], items: [], movers: [], puddles: [], group: new THREE.Group(), idx: g.n };
    seg.group.position.set(g.x, 0, g.z); seg.group.rotation.y = Math.atan2(-dx, -dz);
    seg.surface = { road: 'asphalt', piste: 'laterite', village: chap.mix.piste ? 'laterite' : 'worn', forest: chap.mix.piste ? 'laterite' : 'asphalt', bridge: chap.mix.piste ? 'planks' : 'steel', plantation: chap.mix.piste ? 'laterite' : 'asphalt', scierie: 'laterite', mine: 'laterite', bsc: 'asphalt', town: chap.mix.piste && town !== 'Batouri' && town !== 'Bertoua' ? 'worn' : 'asphalt', arrival: 'asphalt' }[kind];
    if (kind === 'arrival' && ['Kambélé', 'Ndélélé', 'Gari-Gombo'].includes(town)) seg.surface = 'worn';
    if (sub) { const tr = TOUR.find(t => t.id === sub); seg.surface = tr ? tr.surface : 'laterite'; }
    seg.ground = sub ? (TOUR.find(t => t.id === sub)?.ground || 'grass') : { forest: 'dark', mine: 'earth', plantation: 'farm', scierie: 'earth', piste: 'grass', village: 'grass', town: 'grass', arrival: 'grass' }[kind] || 'grass';
    const diff = sub ? 0 : run.endless ? Math.min(1, g.cum / 6000) : Math.min(1, ((g.chap - 1) * 0.09) + g.chapCum / 2500);
    this.layout(seg, diff);
    this.build(seg);
    g.x += dx * L; g.z += dz * L; g.d = nd; g.n++; g.cum += L; g.chapCum += L;
    this.segs.push(seg); this.scene.add(seg.group);
    return seg;
  }

  // ---------- Placement des obstacles, pièces et bonus ----------
  layout(seg, diff) {
    const { L, kind } = seg;
    if (kind === 'bridge') seg.river = [L * .35, L * .35 + 26];
    let s = seg.tour ? (seg.idx === 0 ? 30 : 24) : seg.idx === 0 ? 70 : 26 + diff * 10; // laisse ~1,5 s de lecture après un virage
    const end = L - 20;
    if (kind === 'arrival') { seg.gateS = 30; s = 999; }
    const lane = () => (Math.random() * 3 | 0) - 1;
    const pool = {
      road: ['cones', 'barrier', 'parked', 'oncoming', 'pothole', 'gantry', 'check', 'sacks', 'moto'],
      piste: ['pothole', 'parked', 'oncoming', 'moto', 'barrier', 'logs', 'puddle', 'grumier'],
      village: ['crates', 'barrow', 'tarp', 'parkedMoto', 'sacks', 'moto', 'cones', 'parked'],
      forest: ['trunk', 'branch', 'boulder', 'ravine', 'antelope', 'puddle', 'trunk', 'branch'],
      bridge: ['plank', 'cones', 'oncoming', 'barrier'],
      plantation: ['crates', 'trunk', 'barrow', 'branch', 'sacks', 'boulder'],
      scierie: ['logs', 'logpile', 'grumier', 'trunk', 'barrow', 'gantry'],
      mine: ['pit', 'barrow', 'boulder', 'sacks', 'logs'],
      bsc: ['cones', 'barrier', 'parked', 'gantry', 'moto'],
      town: ['crates', 'barrow', 'tarp', 'cones', 'parked', 'moto'],
      // chapitre 0 : obstacles tirés de ce qu'on voit dans le complexe
      esplanade: ['quadPark', 'cones', 'quadPark', 'cones'],
      allee: ['barrow', 'hedgeLow', 'barrow', 'sacks'],
      jardins: ['fanions', 'springRider', 'fanions', 'barrow'],
      paillotes: ['quadRide', 'fanions', 'cones', 'quadRide'],
      monument: ['cones', 'quadRide', 'hedgeLow', 'barrow'],
      piscine: ['transat', 'chairs', 'transat', 'fanions'],
      bungalows: ['caniveau', 'barrow', 'hedgeLow', 'caniveau'],
      cases: ['train', 'bench', 'chairs', 'train'],
      palmeraie: ['frond', 'regime', 'frond', 'quadRide'],
      sortie: ['cones'],
    }[seg.tour ? seg.sub : kind] || ['cones'];
    // véhicules qui roulent (car Saviem, cars d'agence, grumiers, motos) et animaux de brousse, selon le décor
    if (!seg.tour) {
      if (['road', 'piste', 'bridge'].includes(kind)) pool.push('oncoming', 'convoy', 'moto');
      if (['forest', 'piste', 'plantation'].includes(kind) && diff > .05) pool.push('viper');
      if (['forest', 'piste'].includes(kind) && diff > .05) pool.push('pangolin');
      if (['road', 'piste', 'village'].includes(kind) && diff > .1) pool.push('serval');
    }
    let tutDone = !seg.tour;
    while (s < end) {
      let t = pick(pool);
      if (!tutDone) { t = pool[0]; tutDone = true; } // en entraînement, le premier obstacle illustre la consigne
      if (seg.river && s > seg.river[0] - 4 && s < seg.river[1] + 4 && kind === 'bridge') t = pick(['plank', 'cones', 'barrier', 'oncoming']);
      const space = this.place(seg, t, s, diff, lane);
      // pièces entre les obstacles
      const gap = Math.max(14, 26 - diff * 10 + Math.random() * 10) + space;
      if (Math.random() < .85) { const ln = lane(); for (let c = s + space + 3; c < s + gap - 3 && c < end; c += 2) this.coin(seg, c, ln * LANE, .9); }
      // bonus de temps en temps
      if (Math.random() < .1 + (seg.idx < 3 ? .05 : 0)) this.item(seg, pick(['magnet', 'shield', 'sprint', 'x2', 'jump']), s + gap * .5, lane() * LANE);
      // produits du terroir : cacao (plantations), maïs (villages), bitter kola (partout, plus rare)
      else if (Math.random() < (seg.tour ? .35 : .16)) {
        const food = kind === 'plantation' ? ['cacao', 'cacao', 'mais', 'kola'] : kind === 'village' || kind === 'town' ? ['mais', 'mais', 'cacao', 'kola'] : ['cacao', 'mais', 'kola'];
        const fs = s + gap * .55; this.item(seg, pick(food), fs, this.freeLane(seg, fs, true) * LANE);
      }
      // lettre du mot du jour : une par course, à partir du 3ᵉ tronçon
      if (this.run.letter && !this.run.letterPlaced && seg.idx >= 2 && !seg.tour && Math.random() < .3) { const ls = s + gap * .4; this.item(seg, 'letter:' + this.run.letter, ls, this.freeLane(seg, ls, true) * LANE); this.run.letterPlaced = true; }
      s += gap;
    }
    // trésor du chapitre vers 55 % du parcours
    const ch = CHAPTERS[seg.chapIdx % CHAPTERS.length];
    const tk = seg.chapIdx % CHAPTERS.length, tDone = this.run.tDone || (this.run.tDone = new Set());
    if (ch.treasure && !tDone.has(tk) && kind !== 'arrival' && seg.chapCumStart + L > ch.len * .55 && seg.chapCumStart < ch.len) {
      tDone.add(tk); const ts = Math.min(L - 15, Math.max(30, ch.len * .55 - seg.chapCumStart));
      this.item(seg, 'treasure:' + ch.treasure, ts, this.freeLane(seg, ts) * LANE);
    }
    if (kind === 'bsc' && !this.run.endless) this.item(seg, 'treasure:sun', 50, this.freeLane(seg, 50) * LANE);
    // poursuite (policier sur les routes et dans les villages, écogarde en forêt) : un moment par segment au plus
    if (!seg.tour && kind !== 'arrival' && kind !== 'bsc' && kind !== 'bridge' && (this.run.endless || seg.chapIdx >= 2) && seg.idx >= 2 && Math.random() < .22)
      seg.chase = { s: R(15, Math.max(16, L - 45)), who: ['forest', 'piste', 'plantation'].includes(kind) ? 'eco' : 'police', done: false };
    // ligne de pièces dans la ligne droite qui précède le carrefour
    for (let c = L - 17; c < L - 6; c += 2) this.coin(seg, c, 0, .9);
  }
  // Retourne l'espace occupé (m) ; chaque obstacle laisse toujours au moins une voie praticable.
  place(seg, t, s, diff, lane) {
    const O = (type, s0, s1, lanes, proto, extra = {}) => { const o = { type, s0, s1, lanes, proto, hit: false, passed: false, ...extra }; seg.obs.push(o); return o; };
    const two = () => { const free = lane(); return [-1, 0, 1].map(l => l === free ? 0 : 1); };
    const one = (l) => [-1, 0, 1].map(x => x === l ? 1 : 0);
    const arc = (sc) => { for (let i = 0; i < 5; i++) { const k = (i - 2) / 2; this.coin(seg, sc + k * 2.8, 0, 1.1 + 2 * (1 - k * k)); } };
    switch (t) {
      case 'cones': { const l = lane(); O('low', s - .4, s + .4, one(l), 'cones', { x: l * LANE }); if (Math.random() < .5) { const l2 = l === 1 ? 0 : l + 1; O('low', s - .4, s + .4, one(l2), 'cones', { x: l2 * LANE }); } return 1; }
      case 'barrier': { const ls = Math.random() < .4 ? [1, 1, 1] : two(); ls.forEach((v, i) => v && O('low', s - .3, s + .3, one(i - 1), 'barrier', { x: (i - 1) * LANE })); if (ls[1]) arc(s); return 1; }
      case 'gantry': O('high', s - .3, s + .3, [1, 1, 1], 'gantry', { x: 0 }); return 1;
      case 'tarp': O('high', s - .8, s + .8, [1, 1, 1], 'tarp', { x: 0 }); return 2;
      case 'branch': O('high', s - .4, s + .4, [1, 1, 1], 'branch', { x: 0 }); return 1;
      case 'trunk': O('low', s - .45, s + .45, [1, 1, 1], 'trunkLow', { x: 0 }); arc(s); return 1;
      case 'pothole': { const l = lane(); O('low', s - .7, s + .7, one(l), 'pothole', { x: l * LANE, soft: true }); return 2; }
      case 'puddle': { seg.puddles.push({ s, x: lane() * LANE }); seg.obs.push({ type: 'deco', s0: s, s1: s, lanes: [0, 0, 0], proto: 'puddle', x: seg.puddles[seg.puddles.length - 1].x }); return 3; }
      case 'sacks': { const l = lane(); O('low', s - .5, s + .5, one(l), 'sacks', { x: l * LANE }); return 1; }
      case 'barrow': { const l = lane(); O('low', s - .6, s + .6, one(l), 'barrow', { x: l * LANE, ry: R(-.4, .4) }); return 1; }
      case 'crates': { const ls = two(); ls.forEach((v, i) => v && O('block', s - .5, s + .5, one(i - 1), 'crates', { x: (i - 1) * LANE })); return 1; }
      case 'boulder': { const l = lane(); O('block', s - 1, s + 1, one(l), 'boulder', { x: l * LANE }); return 2; }
      case 'logpile': { const l = lane(); O('block', s - 2, s + 2, one(l), 'logpile', { x: l * LANE }); return 4; }
      case 'logs': { O('low', s - .45, s + .45, [1, 1, 1], 'trunkLow', { x: 0 }); return 1; }
      case 'parked': case 'grumier': {
        const name = t === 'grumier' ? 'grumier' : pick(['taxi', 'pickup', 'bus', 'taxi', 'grumier', 'saviem']);
        const len = VLEN[name]; const l = lane();
        O('block', s, s + len, one(l), name, { x: l * LANE, ry: Math.PI, sc: s + len / 2, vehicle: true });
        if (Math.random() < .5 && diff > .25) { const l2 = l === -1 ? 1 : -1; if (l2 !== l) { const n2 = pick(['taxi', 'pickup']); const len2 = n2 === 'taxi' ? 4.3 : 5; O('block', s + len + 7, s + len + 7 + len2, one(l2), n2, { x: l2 * LANE, ry: Math.PI, sc: s + len + 7 + len2 / 2, vehicle: true }); return len + 9 + len2; } }
        return len;
      }
      case 'oncoming': { // véhicule qui arrive en face : la zone devant lui reste libre sur sa voie
        const name = pick(['taxi', 'bus', 'grumier', 'pickup', 'saviem', 'agence', 'saviem']); const len = VLEN[name]; const l = lane();
        const travel = 24, sc = s + travel + len / 2 + 4;
        const o = O('block', sc - len / 2, sc + len / 2, one(l), name, { x: l * LANE, ry: 0, sc, vehicle: true, mover: { speed: 7, travel, moved: 0 } });
        seg.movers.push(o); return travel + len + 6;
      }
      case 'moto': { const l = lane(), sc = s + 18; const o = O('block', sc - .9, sc + .9, one(l), 'moto', { x: l * LANE, ry: 0, sc, mover: { speed: 6, travel: 16, moved: 0 } }); seg.movers.push(o); return 22; }
      case 'convoy': { // véhicule qui roule dans le même sens, plus lentement : on le double par une autre voie
        const name = pick(['saviem', 'agence', 'grumier', 'saviem', 'pickup']), len = VLEN[name], l = lane(), travel = 22, sc = s + len / 2 + 2;
        const o = O('block', sc - len / 2, sc + len / 2, one(l), name, { x: l * LANE, ry: Math.PI, sc, vehicle: true, mover: { speed: -6, travel, moved: 0 } });
        seg.movers.push(o); return travel + len + 8;
      }
      case 'quadPark': { const ls = two(); ls.forEach((v, i) => v && O('block', s - .8, s + .8, one(i - 1), 'quadRide', { x: (i - 1) * LANE, ry: Math.PI })); return 2; }
      case 'quadRide': { const l = lane(), sc = s + 16; const o = O('block', sc - .8, sc + .8, one(l), 'quadRide', { x: l * LANE, ry: 0, sc, mover: { speed: 4, travel: 12, moved: 0 } }); seg.movers.push(o); return 20; }
      case 'train': { const l = lane(), sc = s + 20; const o = O('block', sc - 4.6, sc + 4.6, one(l), 'touristTrain', { x: l * LANE, ry: 0, sc, vehicle: true, mover: { speed: 3, travel: 10, moved: 0 } }); seg.movers.push(o); return 26; }
      case 'hedgeLow': { const ls = two(); ls.forEach((v, i) => v && O('low', s - .35, s + .35, one(i - 1), 'hedgeLow', { x: (i - 1) * LANE })); return 1; }
      case 'springRider': case 'transat': case 'bench': case 'chairs': case 'regime': { const ls = Math.random() < .5 ? two() : one(lane()); ls.forEach((v, i) => v && O('low', s - .5, s + .5, one(i - 1), t, { x: (i - 1) * LANE })); return 2; }
      case 'fanions': O('high', s - .2, s + .2, [1, 1, 1], 'fanions', { x: 0 }); return 1;
      case 'frond': O('low', s - .4, s + .4, [1, 1, 1], 'frond', { x: 0 }); arc(s); return 1;
      case 'caniveau': O('gap', s - .6, s + .6, [1, 1, 1], 'caniveau', { x: 0, pit: true }); arc(s); return 2;
      // animaux de brousse : on les évite ou on les saute ; les toucher fait trébucher Junior, jamais l'animal
      case 'viper': { const l = lane(); O('low', s - .35, s + .35, one(l), 'viper', { x: l * LANE, ry: R(-.3, .3), animal: 'viper' }); return 2; }
      case 'pangolin': { const sc = s + 5, dir = Math.random() < .5 ? 1 : -1; const o = O('cross', sc - .4, sc + .4, [0, 0, 0], 'pangolin', { x: -dir * 5.5, sc, ry: dir > 0 ? 0 : Math.PI, animal: 'pangolin', cross: { dir, speed: 1.7, active: false } }); seg.movers.push(o); return 9; }
      case 'serval': { const sc = s + 7, dir = Math.random() < .5 ? 1 : -1; const o = O('cross', sc - .4, sc + .4, [0, 0, 0], 'serval', { x: -dir * 10, sc, ry: dir > 0 ? 0 : Math.PI, animal: 'serval', cross: { dir, speed: 7, active: false } }); seg.movers.push(o); return 11; }
      case 'parkedMoto': { const l = lane(); O('block', s - .9, s + .9, one(l), 'moto', { x: l * LANE, ry: R(2.6, 3.6), sc: s }); return 2; }
      case 'check': { // contrôle routier : on passe calmement par la voie ouverte
        const free = pick([-1, 1]), lanes = [-1, 0, 1].map(l => l === free ? 0 : 1);
        O('block', s - .3, s + .3, lanes, 'checkBar', { x: 0, free });
        return 4;
      }
      case 'ravine': O('gap', s - 1.6, s + 1.6, [1, 1, 1], null, { x: 0 }); arc(s); return 3;
      case 'plank': if (!seg.river || s < seg.river[0] + 2 || s > seg.river[1] - 4) return this.place(seg, 'cones', s, diff, lane); O('gap', s - 1.5, s + 1.5, [1, 1, 1], null, { x: 0 }); arc(s); return 3;
      case 'pit': O('gap', s - 1.3, s + 1.3, [1, 1, 1], 'pit', { x: 0, pit: true }); arc(s); return 3;
      case 'antelope': { const sc = s + 6; const o = O('cross', sc - .5, sc + .5, [0, 0, 0], 'antelope', { x: -9, sc, cross: { dir: 1, speed: 5.5, active: false } }); seg.movers.push(o); return 10; }
    }
    return 1;
  }
  coin(seg, s, x, y) { seg.coins.push({ s, x, y, taken: false, ox: x, oy: y, oz: -s }); this.coinTot[seg.chapIdx] = (this.coinTot[seg.chapIdx] || 0) + 1; }
  item(seg, kind, s, x) { seg.items.push({ kind, s, x, taken: false }); }
  // voie libre (de préférence le centre) autour de la distance s : le trésor ne doit jamais être caché derrière un obstacle
  freeLane(seg, s, soft) {
    for (const l of [0, -1, 1]) if (!seg.obs.some(o => o.type !== 'deco' && s > o.s0 - 6 && s < o.s1 + 3 && (o.type === 'gap' || o.lanes?.[l + 1]))) return l;
    if (soft) return (Math.random() * 3 | 0) - 1;
    seg.obs = seg.obs.filter(o => !(o.type !== 'gap' && s > o.s0 - 6 && s < o.s1 + 3)); return 0;
  }

  // ---------- Construction 3D ----------
  build(seg) {
    const { L, kind, group } = seg, q = this.q;
    const turnSide = seg.turn === 'L' ? -1 : 1;
    const gaps = seg.obs.filter(o => o.type === 'gap' && !o.pit).map(o => [o.s0, o.s1]);
    const start = seg.idx === 0 ? -60 : HALF, end = L + HALF;
    // tranches de sol entre les trous (ravins, rivière)
    const cuts = [...gaps]; if (seg.river) cuts.push(seg.river);
    cuts.sort((a, b) => a[0] - b[0]);
    const pieces = []; let a = start; for (const [c0, c1] of cuts) { pieces.push([a, c0]); a = c1; } pieces.push([a, end]);
    const groundY = -.03 - (seg.idx % 3) * .025;
    const gm = this.groundMat('grass');
    for (const [pa, pb] of pieces) {
      if (pb - pa < .05) continue;
      const len = pb - pa;
      const W = 130; // couvre largement les côtés
      const geo = new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W / 9, uv.getY(i) * len / 9);
      const gmesh = new THREE.Mesh(geo, gm); gmesh.position.set(0, groundY, -(pa + pb) / 2); gmesh.receiveShadow = true; gmesh.userData.own = true; group.add(gmesh);
      // chaussée
      const isBridgeDeck = false;
      const rgeo = new THREE.PlaneGeometry(RW, len).rotateX(-Math.PI / 2);
      const ruv = rgeo.attributes.uv; for (let i = 0; i < ruv.count; i++) ruv.setY(i, ruv.getY(i) * len / 12);
      const road = new THREE.Mesh(rgeo, this.roadMat(seg.surface)); road.position.set(0, .005, -(pa + pb) / 2); road.receiveShadow = true; road.userData.own = true; group.add(road);
      // accotements en terre rouge (côté virage : ouverture au carrefour)
      for (const side of [-1, 1]) {
        const e = side === turnSide ? Math.min(pb, L - HALF) : pb;
        if (e - pa < .2) continue;
        const sg = new THREE.PlaneGeometry(SHW, e - pa).rotateX(-Math.PI / 2);
        const suv = sg.attributes.uv; for (let i = 0; i < suv.count; i++) suv.setXY(i, suv.getX(i) * .4, suv.getY(i) * (e - pa) / 8);
        const sh = new THREE.Mesh(sg, this.groundMat(seg.tour ? 'grass' : 'earth')); sh.position.set(side * (HALF + SHW / 2), 0, -(pa + e) / 2); sh.receiveShadow = true; sh.userData.own = true; group.add(sh);
      }
      void isBridgeDeck;
    }
    { // coin extérieur du virage, au-delà de la route transversale : ni ce tronçon ni le suivant n'y posaient de sol, et l'on voyait le ciel à travers
      const EXT = 65, pg = new THREE.PlaneGeometry(EXT + HALF, EXT).rotateX(-Math.PI / 2);
      const puv = pg.attributes.uv; for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * (EXT + HALF) / 9, puv.getY(i) * EXT / 9);
      const pm = new THREE.Mesh(pg, gm); pm.position.set(-turnSide * (EXT - HALF) / 2, groundY, -(end + EXT / 2)); pm.receiveShadow = true; pm.userData.own = true; group.add(pm);
    }
    if (seg.ground === 'earth') { // terre retournée autour des mines et scieries
      const len = end - start, eg = new THREE.PlaneGeometry(50, len).rotateX(-Math.PI / 2);
      const euv = eg.attributes.uv; for (let i = 0; i < euv.count; i++) euv.setXY(i, euv.getX(i) * 50 / 9, euv.getY(i) * len / 9);
      const em = new THREE.Mesh(eg, this.groundMat('earth')); em.position.set(0, groundY + .012, -(start + end) / 2); em.receiveShadow = true; group.add(em);
    }
    // ravins : parois et fond sombre
    const k = new Kit(); k.allowModels = true; k.models = []; k.objects = []; k.guard = this.roadGuard(seg, turnSide);
    for (const [c0, c1] of gaps) {
      const w = c1 - c0, zc = -(c0 + c1) / 2;
      if (seg.river && c0 >= seg.river[0] && c1 <= seg.river[1]) continue; // trou dans le pont : la rivière est dessous
      k.add(SH.box, { y: -6, z: zc, sx: 130, sy: .2, sz: w, color: 0x1a120c, vary: 0 });
      for (const e of [c0, c1]) k.add(SH.box, { y: -3, z: -e, sx: 130, sy: 6, sz: .3, color: 0x5a3a22, ao: .8 });
      for (let i = 0; i < 18; i++) { const sc = R(.4, 1); k.add(SH.rock, { x: R(-14, 14), y: -5.9 + sc * .35, z: zc + R(-w / 2, w / 2), sx: sc * R(1, 1.4), sy: sc * R(.6, .9), sz: sc, ry: R(0, 6), color: 0x6a5a48, ao: .5 }); } // éboulis au fond du ravin (et non plus au niveau de la piste)
    }
    // rivière et pont
    if (seg.river) this.buildRiver(seg, k, gaps);
    // décor
    this.decor(seg, k, turnSide);
    this.godRays(seg);
    // carrefour : barrière + panneau directionnel au bout
    this.junction(seg, k, turnSide);
    seg.culled = (k.culled || 0) + '/' + (k.culledRaw || 0);
    const deco = k.build(this.mats, { cast: q >= 2, receive: true });
    deco.traverse(o => { if (o.isMesh) o.userData.own = true; });
    group.add(deco);
    this.addModels(seg, k);
    // obstacles
    for (const o of seg.obs) {
      if (!o.proto) continue;
      let mesh;
      if (o.proto === 'checkBar') {
        mesh = new THREE.Group();
        const bar = P.instance('check', this.mats); bar.position.x = (o.free === -1 ? -1 : o.free === 1 ? 1 : 0) * 0; mesh.add(bar);
        // barre sur les deux voies fermées, poste au bord
        const closed = [-1, 0, 1].filter(l => l !== o.free);
        bar.position.x = (closed[0] + closed[1]) / 2 * LANE - 1.2; bar.scale.x = 1;
        const booth = P.instance('booth', this.mats); booth.position.set((o.free === 1 ? -1 : 1) * (HALF + 2.2), 0, 0); mesh.add(booth);
        const sign = P.signBoard('passage', { w: 256, h: 128, bg: '#1f6f3a', lines: [{ t: 'PASSAGE', size: 52 }, { t: '↓  ralentir', size: 30, weight: 700 }] }, 1.6, .8, 1.6, 1, this.mats);
        sign.position.set(o.free * LANE, 0, -1.2); mesh.add(sign);
        mesh.position.set(0, 0, -(o.s0 + o.s1) / 2);
      } else {
        mesh = P.instance(o.proto, this.mats);
        mesh.position.set(o.x, 0, -(o.sc ?? (o.s0 + o.s1) / 2));
        if (o.ry) mesh.rotation.y = o.ry;
        if (o.type === 'cross') { mesh.position.x = o.x; mesh.visible = false; }
      }
      o.mesh = mesh; group.add(mesh);
    }
    // pièces : un seul InstancedMesh par segment
    if (seg.coins.length) {
      const im = new THREE.InstancedMesh(this.coinGeo, this.coinMat, seg.coins.length);
      im.castShadow = q >= 1; seg.coinMesh = im; this.updateCoins(seg, 0); group.add(im);
    }
    for (const it of seg.items) {
      const kindMesh = it.kind.startsWith('treasure:') ? this.treasureMeshKind(it.kind.slice(9)) : it.kind;
      it.mesh = it.kind.startsWith('letter:') ? letterMesh(it.kind.slice(7)) : P.itemMesh(kindMesh, this.mats); it.mesh.position.set(it.x, 1.3, -it.s); group.add(it.mesh);
      it.mesh.traverse(o => o.isMesh && (o.userData.own = true));
      if (it.kind.startsWith('treasure:')) it.mesh.scale.setScalar(1.3);
    }
    // panneaux texte (ville, distances, Bagofit)
    this.signs(seg, turnSide);
  }
  // modèles glTF du décor : un InstancedMesh par primitive et par modèle (géométries et matériaux partagés)
  addModels(seg, k) {
    for (const o of k.objects) seg.group.add(o);
    const by = {};
    for (const { name, m } of k.models) (by[name] ||= []).push(m);
    const small = /^(basket|crate|log)/;
    for (const [name, list] of Object.entries(by)) {
      const ps = parts(name); if (!ps) continue;
      for (const { geo, mat } of ps) {
        if (!mat.userData.dap) { dapple(mat, .7); mat.userData.dap = true; }
        const im = new THREE.InstancedMesh(geo, mat, list.length); im.name = name;
        list.forEach((m, i) => im.setMatrixAt(i, m));
        im.castShadow = small.test(name) ? this.q >= 1 : this.q >= 2; im.receiveShadow = true;
        im.computeBoundingSphere();
        seg.group.add(im);
      }
    }
    seg.modelCount = k.models.length + k.objects.length;
  }
  treasureMeshKind(id) { return { sun: 'sun', abong: 'paddle', doume: 'stone', dimako: 'plane', bertoua: 'basket', mandjou: 'pod', batouri: 'drum', kambele: 'nugget', ndelele: 'balafon', garigombo: 'feather', yoka: 'print' }[id] || 'sun'; }
  updateCoins(seg, t) {
    const im = seg.coinMesh; if (!im) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    seg.coins.forEach((c, i) => {
      if (c.taken) s.set(0, 0, 0); else s.set(1, 1, 1);
      q.setFromEuler(e.set(0, t * 3 + c.s * .3, 0));
      m.compose(p.set(c.ox, c.oy + Math.sin(t * 4 + c.s) * .06, c.oz), q, s); im.setMatrixAt(i, m);
    });
    im.instanceMatrix.needsUpdate = true;
  }
  buildRiver(seg, k, gaps) {
    const [r0, r1] = seg.river, w = r1 - r0, zc = -(r0 + r1) / 2, steel = seg.surface === 'steel';
    // lit de la rivière
    const water = new THREE.Mesh(new THREE.PlaneGeometry(140, w).rotateX(-Math.PI / 2), this.waterMat || (this.waterMat = new THREE.MeshStandardMaterial({ map: getTex('water'), color: 0x9ad0c8, roughness: .15, metalness: .3, transparent: true, opacity: .92 })));
    water.position.set(0, -3.2, zc); water.userData.own = true; seg.group.add(water); seg.water = water;
    k.add(SH.box, { y: -4.5, z: zc, sx: 140, sy: 1, sz: w, color: 0x3a3020 });
    for (const e of [r0, r1]) { const sg = e === r0 ? -1 : 1; k.add(SH.box, { y: -1.7, z: -e + sg * 1.4, rx: sg * -.75, sx: 140, sy: .5, sz: 4.6, color: 0x6a5030, ao: .5 }); }
    const rockAt = (x, z, sc, col, y) => k.add(SH.rock, { x, y: y + sc * .35, z, sx: sc * R(1, 1.4), sy: sc * R(.6, .9), sz: sc, ry: R(0, 6), color: col, ao: .5 }); // posé à la hauteur y (eau, fond)
    for (let i = 0; i < 26; i++) { const x = R(-40, 40); if (Math.abs(x) < HALF + 1.5) continue; rockAt(x, zc + R(-w / 2, w / 2), R(.5, 1.6), 0x7a7468, -3.4); } // rochers qui affleurent dans l'eau, jamais sous le tablier
    // tablier
    const deckCuts = gaps.filter(([a, b]) => a >= r0 && b <= r1); let a = r0; const parts = [];
    for (const [c0, c1] of deckCuts) { parts.push([a, c0]); a = c1; } parts.push([a, r1]);
    for (const [pa, pb] of parts) {
      const len = pb - pa;
      const rgeo = new THREE.PlaneGeometry(RW + 1, len).rotateX(-Math.PI / 2);
      const ruv = rgeo.attributes.uv; for (let i = 0; i < ruv.count; i++) ruv.setY(i, ruv.getY(i) * len / 12);
      const deck = new THREE.Mesh(rgeo, this.roadMat(steel ? 'steel' : 'planks')); deck.position.set(0, .01, -(pa + pb) / 2); deck.receiveShadow = true; deck.userData.own = true; seg.group.add(deck);
      k.add(SH.box, { y: -.35, z: -(pa + pb) / 2, sx: RW + 1.2, sy: .6, sz: len, color: steel ? 0x5a6066 : 0x5a3a22 });
    }
    if (steel) { // pont métallique en treillis
      for (const side of [-1, 1]) {
        const x = side * (HALF + .6);
        k.add(SH.box, { x, y: .6, z: zc, sx: .25, sy: .3, sz: w, color: 0x8a949c, mat: 'gloss' });
        k.add(SH.box, { x, y: 5.2, z: zc, sx: .3, sy: .4, sz: w - 6, color: 0x8a949c, mat: 'gloss' });
        for (let i = 0; i <= 6; i++) { const zz = -r0 - i * w / 6; k.add(SH.box, { x, y: 2.8, z: zz, sx: .22, sy: 5.2, sz: .22, color: 0x9aa4ac, mat: 'gloss' }); if (i < 6) k.add(SH.box, { x, y: 2.8, z: zz - w / 12, rx: (i % 2 ? 1 : -1) * .9, sx: .16, sy: 6.6, sz: .16, color: 0x9aa4ac, mat: 'gloss' }); }
        k.add(SH.box, { x, y: 1.1, z: zc, sx: .1, sy: .1, sz: w, color: 0xd8b020 });
      }
      for (let i = 1; i < 6; i++) k.add(SH.box, { y: 5.4, z: -r0 - i * w / 6, sx: RW + 1.4, sy: .25, sz: .25, color: 0x8a949c, mat: 'gloss' });
    } else { // passerelle en bois : rambardes et piles
      const bm = k.allowModels && !deckCuts.length && M('bridge_module');
      if (bm) { // modules de pont modélisés (6 m chacun, étirés pour couvrir la rivière)
        const n = Math.max(1, Math.round(w / 6)), sz = w / (n * 6);
        for (let i = 0; i < n; i++) k.models.push({ name: bm, m: new THREE.Matrix4().compose(new THREE.Vector3(0, 0, -(r0 + (i + .5) * 6 * sz)), new THREE.Quaternion(), new THREE.Vector3(1, 1, sz)) });
      } else for (const side of [-1, 1]) {
        const x = side * (HALF + .4);
        k.add(SH.box, { x, y: 1.1, z: zc, sx: .14, sy: .14, sz: w, color: 0x6a4a2a });
        for (let zz = r0; zz <= r1; zz += 2) k.add(SH.box, { x, y: .55, z: -zz, sx: .14, sy: 1.1, sz: .14, color: 0x5a3a20 });
      }
      if (!bm) for (let zz = r0 + 3; zz < r1; zz += 6) for (const x of [-3, 0, 3]) k.add(SH.cyl6, { x, y: -2, z: -zz, sx: .3, sy: 4, sz: .3, color: 0x4a3018 });
      // cascade sur le côté
      for (let i = 0; i < 4; i++) k.add(SH.box, { x: -22 - i * 2, y: -1.4 + i * .6, z: zc + 4, sx: 2, sy: 3.2 + i, sz: .4, color: 0xdff2f4, mat: 'glow', vary: .05 });
      for (let i = 0; i < 6; i++) rockAt(-23 + R(-3, 3), zc + R(-2, 6), R(1, 2.2), 0x6a6a5e, -3.4);
    }
  }
  // Garde de chaussée : vrai si un objet de décor de ce tronçon empiète (entre 0,1 et 2,4 m de haut) sur la
  // chaussée d'un autre tronçon (déjà construit, ou le suivant, qui part du carrefour du côté du virage).
  // Sans lui, des arbres du décor se retrouvaient au milieu de la route d'à côté et on les traversait.
  roadGuard(seg, turnSide) {
    const roads = this.segs.filter(g => g !== seg).map(g => ({ x: g.x, z: g.z, dx: g.dx, dz: g.dz, rx: g.rx, rz: g.rz, s0: -HALF, s1: g.L + HALF }));
    const ndx = seg.rx * turnSide, ndz = seg.rz * turnSide;
    roads.push({ x: seg.x + seg.dx * seg.L, z: seg.z + seg.dz * seg.L, dx: ndx, dz: ndz, rx: -ndz, rz: ndx, s0: -HALF, s1: 70 });
    const W = HALF + .25, v = new THREE.Vector3();
    const hit = (lx, lz) => { // coordonnées locales du tronçon → monde → chaussées
      const s = -lz, wx = seg.x + seg.dx * s + seg.rx * lx, wz = seg.z + seg.dz * s + seg.rz * lx;
      for (const r of roads) { const ox = wx - r.x, oz = wz - r.z, rs = ox * r.dx + oz * r.dz; if (rs > r.s0 && rs < r.s1 && Math.abs(ox * r.rx + oz * r.rz) < W) return true; }
      return false;
    };
    return ({ geos, models, objects }) => {
      for (const g of geos) { const p = g.attributes.position, st = Math.max(1, p.count >> 6);
        for (let i = 0; i < p.count; i += st) { const y = p.getY(i); if (y > .1 && y < 2.4 && hit(p.getX(i), p.getZ(i))) return true; } }
      for (const { m } of models) { v.setFromMatrixPosition(m); if (hit(v.x, v.z)) return true; }
      for (const o of objects) if (hit(o.position.x, o.position.z)) return true;
      return false;
    };
  }
  decor(seg, k, turnSide) {
    const { L, kind } = seg, dens = [0.45, 0.8, 1][this.q];
    const plaza = kind === 'arrival' && seg.town === 'Yokadouma'; // place dégagée pour la statue de l'éléphant
    const blocked = (s, side) => (side === turnSide && s > L - HALF - 10) || (plaza && side === -turnSide && s > seg.gateS - 25 && s < seg.gateS - 3) || (seg.idx > 0 && s < HALF + 6) || s > L + HALF + 8 ||
      (seg.river && s > seg.river[0] - 3 && s < seg.river[1] + 3) || seg.obs.some(o => o.type === 'gap' && !o.pit && s > o.s0 - 2.5 && s < o.s1 + 2.5);
    const near = HALF + SHW + .6;
    const each = (step, fn) => { for (let s = (seg.idx === 0 ? -50 : HALF + 6); s < L + HALF + 6; s += step * R(.75, 1.25) / dens) for (const side of [-1, 1]) if (!blocked(s, side)) fn(s, side); };
    const z = (s) => -s;
    // poteaux électriques sur un côté des routes
    if (seg.tour) { /* décor du complexe : voir tour.js */ } else if (['road', 'village', 'town', 'arrival', 'bsc', 'plantation'].includes(kind)) {
      const side = kind === 'bsc' ? turnSide : -turnSide; // au complexe, la ligne passe en face (côté palmeraie)
      for (let s = HALF + 6; s < L - 2; s += 28) if (!blocked(s, side)) P.pole(k, side * (near + .8), z(s), blocked(s + 28, side) || s + 28 > L - 2 ? 0 : -28);
    }
    // flaques décoratives sur les pistes en latérite (reflètent le ciel)
    if (seg.surface === 'laterite') for (let i = 0; i < 4; i++) { const s = R(HALF + 8, L - 12), x = R(-3.6, 3.6); if (!blocked(s, 1)) { P.puddle(k, x, z(s), R(.6, 1)); seg.puddles.push({ s, x }); } }
    // végétation basse sur l'accotement (hors voies de jeu) : la jungle borde la piste
    if (!seg.tour && ['piste', 'forest', 'plantation'].includes(kind)) each(kind === 'forest' ? 2.6 : 3.4, (s, sd) => {
      const x = sd * R(HALF + 1.3, HALF + 2.5), r = Math.random();
      if (r < .45) P.fern(k, x, z(s), R(.6, .95)); else if (r < .6) P.heliconia(k, x, z(s), R(.8, 1)); else if (r < .85) P.grass(k, x, z(s), R(.7, 1)); else P.bush(k, x + sd * .6, z(s), R(.6, .8));
    });
    if (kind === 'piste') for (let s = HALF + 14; s < L - 12; s += 22 / dens) if (!blocked(s, 1) && !blocked(s, -1) && Math.random() < .6) for (const sd of [-1, 1]) P.crown(k, sd * R(4.5, 7.5), R(12, 15), z(s), R(3, 4.2), 1, 0xd8e4c8, 9);
    // géants de la forêt au bord de la piste (contreforts, mousse, lianes) : ils encadrent la route comme sur l'image de référence
    const giantStep = { forest: 19, piste: 30, plantation: 0, road: 55, village: 0 }[kind] || 0;
    if (giantStep && !seg.tour) for (let s = HALF + 12 + R(0, 8), sd = Math.random() < .5 ? -1 : 1; s < L - 6; s += giantStep * R(.8, 1.25), sd = -sd) {
      if (!blocked(s, sd) && !blocked(s + 4, sd)) P.giantTree(k, sd * R(near + 2.4, near + 5.5), z(s), R(.85, 1.15));
    }
    // produits du terroir et caisses posés sur l'accotement
    if (!seg.tour && ['piste', 'village', 'plantation', 'forest', 'road'].includes(kind)) for (let s = HALF + 14; s < L - 10; s += R(28, 46)) {
      const sd = Math.random() < .5 ? -1 : 1; if (blocked(s, sd) || Math.random() > (kind === 'village' || kind === 'plantation' ? .7 : .4)) continue;
      const x = sd * R(HALF + 1.3, HALF + 2.1);
      P.basket(k, x, z(s));
      if (Math.random() < .6) P.crateStack(k, x + sd * R(.9, 1.4), z(s + R(.8, 1.6)), 0);
      if (Math.random() < .5) P.basket(k, x + sd * .2, z(s - 1.1), undefined, R(.8, 1));
    }
    // arche en rondins au-dessus de la piste, avec le nom de l'étape (panneau posé dans signs)
    if (!seg.tour && seg.idx > 0 && (kind === 'piste' || kind === 'forest') && Math.random() < .4) {
      const s = HALF + R(16, 24);
      if (!seg.obs.some(o => o.type === 'gap' && s > o.s0 - 3 && s < o.s1 + 3) && !(seg.river && s > seg.river[0] - 4 && s < seg.river[1] + 4)) { const am = P.archGate(k, z(s), HALF); seg.arch = s; if (am) seg.archModel = am; }
    }
    // lisières : herbes hautes et héliconias au bord des bas-côtés (sauf en ville et au complexe)
    if (!seg.tour && !['town', 'bsc', 'arrival'].includes(kind)) {
      each(kind === 'village' ? 5 : 2.2, (s, sd) => {
        P.grass(k, sd * R(near - .4, near + 2.5), z(s), R(.8, 1.2));
        if (Math.random() < (kind === 'forest' ? .35 : kind === 'piste' ? .25 : .15)) P.heliconia(k, sd * R(near + .3, near + 4), z(s + 1));
        if ((kind === 'piste' || kind === 'forest' || kind === 'bridge') && Math.random() < .16) P.banana(k, sd * R(near + .6, near + 3.2), z(s + .5), R(.95, 1.25));
        if (kind !== 'village' && Math.random() < .3) P.fern(k, sd * R(near + 1.5, near + 5), z(s - 1), R(.7, 1));
      });
    }
    if (kind === 'road' || kind === 'piste') {
      each(5, (s, sd) => {
        const r = Math.random();
        if (r < .25) P.bush(k, sd * R(near, near + 4), z(s), R(.8, 1.3));
        else if (r < .35) P.banana(k, sd * R(near + 1, near + 6), z(s));
        else if (r < .45) P.palm(k, sd * R(near + 2, near + 9), z(s));
        else if (r < .5) P.grass(k, sd * R(near - .3, near + 2), z(s));
        if (Math.random() < .55) P.rainTree(k, sd * R(near + 6, near + 22), z(s), R(.9, 1.3));
        if (Math.random() < .12) P.fromager(k, sd * R(near + 14, near + 28), z(s));
        if (Math.random() < .6) P.canopyWall(k, sd * R(36, 52), z(s), R(1, 1.5));
      });
      for (let s = 20; s < L - 15; s += 50) if (!blocked(s, 1)) P.borne(k, (HALF + .9) * -turnSide, z(s));
      if (Math.random() < .5) P.warnSign(k, (HALF + 1) * -turnSide, z(Math.max(12, L - 40)));
      if (Math.random() < .4) { const s = R(25, L - 30); if (!blocked(s, -turnSide)) { P.house(k, -turnSide * R(near + 5, near + 8), z(s), turnSide > 0 ? Math.PI / 2 : -Math.PI / 2); P.person(k, -turnSide * (near + 1.5), z(s + 3), turnSide > 0 ? Math.PI / 2 : -Math.PI / 2); } }
    } else if (kind === 'forest') {
      each(3.5, (s, sd) => {
        P.fern(k, sd * R(near - .5, near + 2), z(s), R(.8, 1.2));
        if (Math.random() < .6) P.bush(k, sd * R(near + 1, near + 5), z(s), R(1, 1.6));
        if (Math.random() < .7) P.rainTree(k, sd * R(near + 3, near + 18), z(s), R(1, 1.5));
        if (Math.random() < .15) P.fromager(k, sd * R(near + 8, near + 22), z(s));
        if (Math.random() < .3) P.banana(k, sd * R(near + 2, near + 8), z(s));
        if (Math.random() < .25) P.liana(k, sd * R(near, near + 3), 9, z(s), R(3, 7));
        if (Math.random() < .8) P.canopyWall(k, sd * R(30, 48), z(s), R(1.2, 1.7));
      });
      // arche de canopée au-dessus de la piste
      for (let s = HALF + 10; s < L - 12; s += 14 / dens) if (!blocked(s, 1) && !blocked(s, -1)) for (const sd of [-1, 1]) P.crown(k, sd * R(4, 7), R(11, 14), z(s), R(3, 4.5), 1, 0xc8d8b8, 10);
      this.critters(seg, k, turnSide, blocked);
    } else if (!seg.tour && (kind === 'village' || kind === 'town' || kind === 'arrival')) {
      each(8, (s, sd) => {
        const ry = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
        const r = Math.random();
        if (r < .5) P.house(k, sd * R(near + 4.5, near + 7), z(s), ry, Math.random() < .2);
        else if (r < .7) P.stall(k, sd * (near + 1.3), z(s), ry);
        else if (r < .8) P.kiosk(k, sd * (near + 2.5), z(s), ry);
        else P.mango(k, sd * R(near + 3, near + 8), z(s));
        if (Math.random() < .5) P.person(k, sd * R(near - .2, near + 1.5), z(s + R(-2, 2)), ry + R(-.8, .8), { basket: Math.random() < .3 });
        if (Math.random() < .3) P.palm(k, sd * R(near + 9, near + 14), z(s));
        if (Math.random() < .5) P.rainTree(k, sd * R(near + 14, near + 26), z(s));
        if (Math.random() < .5) P.canopyWall(k, sd * R(34, 50), z(s));
      });
    } else if (kind === 'plantation') {
      const crop = Math.random() < .5 ? 'cacao' : 'banana';
      for (let s = HALF + 6; s < L + HALF; s += 4 / dens) for (const sd of [-1, 1]) for (let r = 0; r < 4; r++) if (!blocked(s, sd)) { k.noModels = r > 0; (crop === 'cacao' ? P.cacao : P.banana)(k, sd * (near + 2 + r * 4.5), z(s + (r % 2) * 2)); } // 1er rang en modèles, rangs du fond procéduraux
      k.noModels = false;
      each(18, (s, sd) => { if (Math.random() < .4) { k.add(SH.box, { x: sd * (near + .8), y: .6, z: z(s), sx: 1.2, sy: .06, sz: 3, color: 0x6a3a1a }); for (let i = 0; i < 10; i++) k.add(SH.sph, { x: sd * (near + .8) + R(-.5, .5), y: .67, z: z(s) + R(-1.3, 1.3), s: .07, color: 0x5a2a12 }); P.person(k, sd * (near + 2), z(s + 2), sd > 0 ? -1.6 : 1.6); } if (Math.random() < .6) P.canopyWall(k, sd * R(30, 46), z(s)); });
    } else if (kind === 'scierie') {
      each(14, (s, sd) => {
        const r = Math.random(), x = sd * R(near + 3, near + 9);
        if (r < .4) { for (let i = 0; i < 9; i++) k.add(SH.cyl, { x: x + (i % 3 - 1) * 1, y: .5 + (i / 3 | 0) * .9, z: z(s), rx: Math.PI / 2, sx: .5, sy: 7, sz: .5, color: pick(P.C.bark) }); }
        else if (r < .65) { // hangar de sciage
          for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(SH.box, { x: x + a * 3, y: 2, z: z(s) + b * 4, sx: .25, sy: 4, sz: .25, color: 0x6a4a2a });
          k.add(SH.box, { x, y: 4.2, z: z(s), sx: 7.5, sy: .12, sz: 9.5, color: 0x9aa0a4 });
          for (let i = 0; i < 6; i++) k.add(SH.box, { x: x + R(-2, 2), y: .2 + i * .14, z: z(s), sx: 2.5, sy: .1, sz: 5, color: 0xd8aa72 });
        } else P.rainTree(k, x + sd * 6, z(s));
        if (Math.random() < .6) P.canopyWall(k, sd * R(32, 48), z(s));
      });
    } else if (kind === 'mine') {
      each(7, (s, sd) => {
        const x = sd * R(near + 2, near + 14);
        if (Math.random() < .5) { k.add(SH.cyl, { x, y: .02, z: z(s), sx: 1.4, sy: .05, sz: 1.4, color: 0x2a1408 }); for (let i = 0; i < 7; i++) P.rock(k, x + R(-2, 2), z(s) + R(-2, 2), R(.4, .8), 0xa4532b); }
        else { for (const a of [-1, 1]) k.add(SH.cyl6, { x: x + a * 1.2, y: 1, z: z(s), sx: .06, sy: 2, sz: .06, color: 0x6a4a2a }); k.add(SH.box, { x, y: 2, z: z(s), rz: .1, sx: 3, sy: .04, sz: 2.4, color: pick([0x1f5fb3, 0x2a8a8a, 0xd8d8d8]) }); P.person(k, x, z(s) + 1.5, R(0, 6)); }
        if (Math.random() < .4) P.palm(k, sd * R(near + 14, near + 22), z(s));
        if (Math.random() < .6) P.canopyWall(k, sd * R(32, 48), z(s));
      });
    } else if (kind === 'bridge') {
      each(6, (s, sd) => { if (Math.random() < .6) P.rainTree(k, sd * R(near + 3, near + 16), z(s), R(1, 1.4)); if (Math.random() < .5) P.bush(k, sd * R(near, near + 4), z(s)); if (Math.random() < .3) P.banana(k, sd * R(near + 1, near + 6), z(s)); if (Math.random() < .7) P.canopyWall(k, sd * R(34, 50), z(s)); });
    } else if (kind === 'bsc') this.bagofit(seg, k, turnSide);
    if (seg.tour) buildTour(this, seg, k, turnSide);
  }
  godRays(seg) { // rais de lumière dans la canopée (Moyenne et Ultra), selon l'ambiance du chapitre
    const amb = CHAPTERS[seg.chapIdx % CHAPTERS.length]?.amb || 'jour';
    if (this.q < 1 || amb === 'pluie' || !['forest', 'piste', 'bridge', 'plantation'].includes(seg.kind)) return;
    if (!this.rayMat) {
      this.rayGeo = new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0); this.rayGeo.userData.shared = true;
      this.rayMat = new THREE.MeshBasicMaterial({ map: getTex('ray'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: .2 });
    }
    const op = { matin: .26, jour: .2, brume: .3, couchant: .22 }[amb] ?? .2, tilt = amb === 'couchant' ? .45 : .28;
    this.rayMat.color.set(amb === 'couchant' ? 0xffc890 : amb === 'matin' ? 0xffe8c0 : 0xfff4dc);
    for (let s = HALF + 10 + R(0, 10); s < seg.L - 4; s += R(9, 17)) {
      const m = new THREE.Mesh(this.rayGeo, this.rayMat);
      const x = R(-10, 10), w = R(1.4, 3.6);
      m.position.set(x, R(15, 19), -s); m.scale.set(w, R(17, 22), 1); m.rotation.set(0, R(-.2, .2), tilt + R(-.08, .08));
      m.material = this.rayMat; m.userData.own = true; m.renderOrder = 5;
      seg.group.add(m);
    }
    this.rayMat.opacity = op;
  }
  critters(seg, k, turnSide, blocked) { // singes sur les branches, perroquets posés (décor, on observe)
    for (let i = 0; i < 3; i++) {
      const s = R(15, seg.L - 15), sd = Math.random() < .5 ? -1 : 1; if (blocked(s, sd)) continue;
      const x = sd * R(HALF + SHW + 1, HALF + SHW + 3), y = R(5, 8);
      k.add(SH.cyl, { x: x - sd * 2, y, z: -s, rz: Math.PI / 2, sx: .2, sy: 5, sz: .2, color: pick(P.C.bark) });
      k.add(SH.sph, { x, y: y + .45, z: -s, sx: .3, sy: .38, sz: .28, color: 0x3a3028 });
      k.add(SH.sph, { x, y: y + .95, z: -s, s: .2, color: 0x2a2018 });
      k.add(SH.sph, { x: x - sd * .02, y: y + .93, z: -s + .16, sx: .12, sy: .1, sz: .06, color: 0xb89a80 });
      k.add(SH.cyl6, { x: x + sd * .3, y: y - .3, z: -s, rz: sd * .3, sx: .04, sy: 1.2, sz: .04, color: 0x3a3028 });
    }
  }
  bagofit(seg, k, turnSide) { buildBSC(this, seg, k, turnSide); } // voir bsc.js (d'après les photos du complexe)
  junction(seg, k, turnSide) {
    const { L } = seg, zEnd = -(L + HALF + .8);
    if (seg.kind === 'forest' || seg.surface === 'laterite') {
      for (let i = 0; i < 3; i++) k.add(SH.cyl, { x: R(-1, 1), y: .4 + (i === 2 ? .62 : 0), z: zEnd - .3 - (i === 1 ? .7 : 0), rz: Math.PI / 2 + R(-.06, .06), sx: .42, sy: RW + 2, sz: .42, color: pick(P.C.bark) });
      for (let i = 0; i < 5; i++) k.add(SH.sph, { x: R(-4, 4), y: .7, z: zEnd - .3, sx: .4, sy: .2, sz: .4, color: pick([0x4f7a2a, 0x6a8a30]) }); // mousse
    } else {
      for (let x = -HALF; x <= HALF; x += 1.5) k.add(SH.box, { x, y: .45, z: zEnd, sx: .14, sy: .9, sz: .14, color: 0x9a9a9a });
      k.add(SH.box, { y: .75, z: zEnd + .1, sx: RW + .4, sy: .32, sz: .06, color: 0xb8bcc0, mat: 'gloss' });
      for (let i = 0; i < 6; i++) k.add(SH.box, { x: -3.6 + i * 1.45, y: .75, z: zEnd + .14, sx: .7, sy: .3, sz: .02, stripe: [0xd3192b], color: 0xd3192b, vary: 0 });
    }
    // végétation derrière le cul-de-sac
    for (let i = 0; i < 6; i++) P.rainTree(k, R(-12, 12), zEnd - R(6, 16), R(1, 1.4));
    for (let i = 0; i < 8; i++) P.canopyWall(k, R(-30, 30), zEnd - R(20, 40));
    void turnSide;
  }
  signs(seg, turnSide) {
    if (seg.tour) { tourSigns(this, seg, turnSide); return; }
    const g = seg.group, chap = CHAPTERS[seg.chapIdx % CHAPTERS.length], m = this.mats;
    const total = chap.len, left = Math.max(0, Math.round(total - seg.chapCumStart - seg.L));
    // panneau directionnel au carrefour, face au joueur
    const arrow = seg.turn === 'L' ? '←' : '→';
    const last = seg.chapIdx % CHAPTERS.length === CHAPTERS.length - 1;
    const dest = seg.kind === 'arrival' && !last ? (CHAPTERS[(seg.chapIdx + 1) % CHAPTERS.length]?.to || chap.to) : chap.to;
    const dkey = `dir:${dest}:${arrow}:${left}`;
    const dir = P.signBoard(dkey, { w: 512, h: 200, bg: '#0d6a3a', lines: [{ t: `${seg.turn === 'L' ? arrow + '  ' : ''}${dest}${seg.turn === 'R' ? '  ' + arrow : ''}`, size: 84 }, { t: seg.kind === 'arrival' ? '' : `${left} m`, size: 48, weight: 700 }] }, 3.6, 1.4, 1.6, 2, m);
    dir.position.set(-turnSide * 1.2, 0, -(seg.L + HALF + 1.6)); g.add(dir);
    if (seg.kind === 'town' || seg.kind === 'arrival' || seg.kind === 'bsc') {
      const town = seg.kind === 'bsc' ? 'Bagofit' : seg.town;
      const s = seg.kind === 'arrival' ? seg.gateS : 14;
      const b = P.signBoard('town:' + town, { w: 640, h: 300, bg: '#f2efe6', fg: '#0d4a2a', border: '#0d6a3a', lines: [{ t: seg.kind === 'arrival' ? 'Bienvenue à' : 'Vous êtes à', size: 54, color: '#7a4a1a' }, { t: town, size: 120 }, { t: seg.kind === 'arrival' ? `Welcome to ${town}` : 'Région de l\'Est', size: 42, color: '#3a3a3a', weight: 700 }] }, 4.6, 2.15, 1.1, 2, m);
      b.position.set(-turnSide * (HALF + SHW + 2), 0, -s); b.rotation.y = -turnSide * .5; g.add(b);
      if (seg.kind === 'arrival') { // portique d'arrivée (banderole), sans monument inventé
        const ban = P.signBoard('arch:' + town, { w: 1024, h: 160, bg: '#d3192b', fg: '#ffffff', border: '#f6c21c', lines: [{ t: `${town} — étape atteinte !`, size: 86 }] }, 10, 1.55, 4.4, 2, m);
        ban.position.set(0, 0, -seg.gateS); g.add(ban);
        ban.children.forEach(c => { if (c.geometry?.type === 'CylinderGeometry') c.position.x *= 1.3; });
        if (town === 'Yokadouma') { // « ville de l'éléphant » : statue stylisée qui évoque le monument de la ville (pas une copie)
          const el = elephantStatue(); el.scale.setScalar(1.25); el.position.set(-turnSide * (HALF + SHW + 3.6), 0, -(seg.gateS - 13)); el.rotation.y = turnSide * Math.PI / 2 - turnSide * .6; g.add(el); // avant le portique, visible à l'approche, tourné vers la route
          const pl = P.signBoard('yoka:elephant', { w: 640, h: 200, bg: '#f2efe6', fg: '#0d4a2a', border: '#0d6a3a', lines: [{ t: 'Yokadouma', size: 96 }, { t: "ville de l'éléphant", size: 52, color: '#7a4a1a' }] }, 3.6, 1.15, .4, 2, m);
          pl.position.set(-turnSide * (HALF + SHW + 1.1), 0, -(seg.gateS - 18)); pl.rotation.y = -turnSide * .5; g.add(pl);
        }
      }
    }
    if (seg.archModel) { // arche modélisée : le texte va sur son panneau vierge (5 × 1,1 m)
      const tex = signTex('archpanel:' + chap.to, { w: 1024, h: 226, bg: '#3a2a18', fg: '#f2e6c8', border: '#c8902a', radius: 12, lines: [{ t: chap.to, size: 112 }, { t: 'La Waka du Maka’a', size: 44, color: '#f6c21c', weight: 700 }] });
      if (tex.flipY) { tex.flipY = false; tex.needsUpdate = true; } // UV glTF : origine en haut à gauche
      seg.archModel.traverse(o => { if (o.isMesh && (o.name.startsWith('panneau_vierge') || o.parent?.name.startsWith('panneau_vierge'))) { o.material = new THREE.MeshStandardMaterial({ map: tex, roughness: .7 }); o.material.userData.temp = true; } });
    } else if (seg.arch) { // enseigne de l'arche : nom de l'étape, nom du jeu (aucun logo de lieu inventé)
      const a = P.signBoard('archwood:' + chap.to, { w: 768, h: 200, bg: '#3a2a18', fg: '#f2e6c8', border: '#c8902a', radius: 14, lines: [{ t: chap.to, size: 104 }, { t: 'La Waka du Maka’a', size: 38, color: '#f6c21c', weight: 700 }] }, 5.2, 1.35, 5.45, 0, m);
      a.position.set(0, 0, -seg.arch + .12); g.add(a);
    }
    // panneau d'étape intermédiaire (ex. Ngoura II)
    if (chap.via && !this.run.viaShown && seg.chapCumStart > chap.len * .3 && seg.kind !== 'arrival') {
      this.run.viaShown = true;
      const b = P.signBoard('via:' + chap.via, { w: 512, h: 220, bg: '#f2efe6', fg: '#0d4a2a', border: '#0d6a3a', lines: [{ t: chap.via, size: 96 }, { t: `${chap.to} →`, size: 46, color: '#7a4a1a' }] }, 3.4, 1.45, 1.1, 2, m);
      b.position.set(-turnSide * (HALF + SHW + 1.5), 0, -20); b.rotation.y = -turnSide * .5; g.add(b);
      seg.viaName = chap.via;
    }
  }

}
