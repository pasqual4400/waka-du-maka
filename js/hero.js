// Le héros : un jeune aventurier camerounais, modèle articulé (hiérarchie d'os) en formes lisses.
// Proportions humaines (1,72 m), tenue de référence : t-shirt vert à motifs, bandeau rouge, short cargo sombre,
// sac à dos jaune avec écusson, baskets, chaussettes vert-rouge-jaune, bracelets.
import * as THREE from 'three';
import { getTex } from './textures.js';
import { noise3 } from './kit.js';
import { makeJunior, juniorAtlas, makeRobe, makeTube, makeTorso, torsoFit, bindPos, boneLocal } from './assets.js';

const G = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
function M(geo, mat, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m; }
const lerp = (a, b, t) => a + (b - a) * t;

export class Hero {
  constructor() {
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: .6, ...o });
    this.mat = {
      skin: std({ color: 0x5a3622, roughness: .5 }),
      lip: std({ color: 0x3a2018, roughness: .45 }),
      hair: std({ color: 0x151010, roughness: 1 }),
      shirt: std({ map: getTex('shirt'), roughness: .85 }),
      trim: std({ color: 0xf4c51b, roughness: .8 }),
      shorts: std({ color: 0x2b2f36, roughness: .9 }),
      pocket: std({ color: 0x23262c, roughness: .9 }),
      shoe: std({ color: 0xf6f6f2, roughness: .5 }),
      sole: std({ color: 0x5a5550, roughness: .85 }), // semelle sombre : on la voit quand le talon remonte
      accent: std({ color: 0x138a48, roughness: .6 }),
      socks: std({ map: getTex('socks') }),
      band: std({ map: getTex('headband') }),
      bag: std({ color: 0x3a2a20, roughness: .75 }),
      bagDark: std({ color: 0x281c14, roughness: .8 }),
      bagLogo: std({ map: getTex('bagLogo'), roughness: .7, transparent: true }),
      sleeve: std({ color: 0xf2c01e, roughness: .85 }),
      strap: std({ color: 0x2a2a2a, roughness: .8 }),
      flag: std({ map: getTex('flag'), roughness: .7 }),
      eye: std({ color: 0xf8f6f0, roughness: .3 }),
      pupil: std({ color: 0x120c08, roughness: .2 }),
      g: std({ color: 0x138a48 }), r: std({ color: 0xd3192b }), y: std({ color: 0xf4c51b }),
      star: new THREE.MeshBasicMaterial({ color: 0xffd23a }),
    };
    const m = this.mat;
    const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
    const sph = new THREE.SphereGeometry(1, 24, 18);

    this.root = new THREE.Group();
    this.pose = G(this.root);
    this.hips = G(this.pose, 0, .93, 0);
    M(sph, m.shorts, this.hips, 0, -.02, 0, .17, .12, .12);
    // jambes
    this.leg = [];
    for (const s of [-1, 1]) {
      const thigh = G(this.hips, s * .095, -.02, 0);
      M(new THREE.CylinderGeometry(.092, .082, .36, 16), m.shorts, thigh, 0, -.17, 0);
      M(new THREE.BoxGeometry(.04, .11, .1), m.pocket, thigh, s * .085, -.2, 0);
      const knee = G(thigh, 0, -.43, 0);
      M(cap(.056, .3), m.skin, knee, 0, .02, 0);
      M(new THREE.CylinderGeometry(.06, .058, .13, 14), m.socks, knee, 0, -.33, 0);
      const ankle = G(knee, 0, -.42, 0);
      const shoe = new THREE.Group(); ankle.add(shoe); shoe.position.set(0, -.015, -.045);
      M(new THREE.CapsuleGeometry(.06, .16, 4, 12), m.shoe, shoe, 0, .02, 0, 1.05, .75, 1).rotation.x = Math.PI / 2;
      M(new THREE.BoxGeometry(.125, .03, .27), m.sole, shoe, 0, -.035, 0);
      M(new THREE.BoxGeometry(.128, .022, .07), m.accent, shoe, 0, .03, .03);
      M(new THREE.BoxGeometry(.127, .02, .05), m.r, shoe, 0, .045, -.07);
      this.leg.push({ thigh, knee, ankle });
    }
    // buste
    this.spine = G(this.hips, 0, .04, 0);
    const prof = [[0, 0], [.15, 0], [.155, .1], [.17, .22], [.19, .33], [.2, .42], [.17, .48], [.08, .52], [0, .53]].map(([r, y]) => new THREE.Vector2(r, y));
    const torso = M(new THREE.LatheGeometry(prof, 24), m.shirt, this.spine, 0, 0, 0, 1, 1, .7);
    torso.rotation.y = Math.PI; // motif à l'arrière bien centré
    M(new THREE.TorusGeometry(.07, .015, 8, 20), m.trim, this.spine, 0, .5, 0, 1, 1, .9).rotation.x = Math.PI / 2;
    // écusson sur la poitrine
    const badge = M(new THREE.PlaneGeometry(.07, .05), m.flag, this.spine, -.08, .38, -.137); badge.rotation.y = Math.PI;
    // bretelles devant
    for (const s of [-1, 1]) M(new THREE.BoxGeometry(.035, .3, .015), m.strap, this.spine, s * .085, .34, -.135);
    // sac à dos
    this.bag = G(this.spine, 0, .3, .17); this.bag.scale.setScalar(1.15); // grand sac à dos, comme sur l'image de référence
    M(new THREE.CapsuleGeometry(.12, .16, 6, 14), m.bag, this.bag, 0, 0, 0, 1.25, 1, .62);
    M(new THREE.CapsuleGeometry(.08, .06, 6, 12), m.bagDark, this.bag, 0, -.07, .07, 1.3, 1, .5);
    M(new THREE.BoxGeometry(.24, .05, .1), m.bagDark, this.bag, 0, .17, 0);
    const lg = M(new THREE.PlaneGeometry(.21, .15), m.bagLogo, this.bag, 0, .04, .078); lg.rotation.x = -.06; // écusson au nom du jeu
    const fl = M(new THREE.PlaneGeometry(.06, .04), m.flag, this.bag, .085, .16, .07); fl.rotation.x = -.15;
    for (const s of [-1, 1]) M(new THREE.BoxGeometry(.03, .04, .2), m.strap, this.bag, s * .085, .2, -.09);
    // bras
    this.arm = [];
    for (const s of [-1, 1]) {
      const sh = G(this.spine, s * .2, .44, 0);
      M(sph, m.sleeve, sh, 0, -.03, 0, .085, .08, .08);
      M(new THREE.CylinderGeometry(.07, .066, .14, 14), m.sleeve, sh, 0, -.07, 0);
      M(new THREE.TorusGeometry(.066, .012, 6, 16), m.trim, sh, 0, -.14, 0).rotation.x = Math.PI / 2;
      M(cap(.048, .2), m.skin, sh, 0, -.15, 0);
      const el = G(sh, 0, -.28, 0);
      M(cap(.043, .19), m.skin, el, 0, -.12, 0);
      const bc = [m.g, m.r, m.y];
      for (let i = 0; i < 3; i++) M(new THREE.TorusGeometry(.046, .008, 6, 14), bc[i], el, 0, -.18 - i * .014, 0).rotation.x = Math.PI / 2;
      M(sph, m.skin, el, 0, -.27, -.005, .05, .06, .045);
      this.arm.push({ sh, el });
    }
    // tête
    this.neck = G(this.spine, 0, .5, 0);
    M(new THREE.CylinderGeometry(.05, .055, .1, 12), m.skin, this.neck, 0, .04, 0);
    this.head = G(this.neck, 0, .17, -.005);
    M(sph, m.skin, this.head, 0, 0, 0, .112, .132, .122);
    M(sph, m.skin, this.head, 0, -.06, -.03, .085, .07, .085);
    for (const s of [-1, 1]) {
      M(sph, m.skin, this.head, s * .112, -.005, .01, .022, .035, .02);
      M(sph, m.eye, this.head, s * .042, .018, -.1, .024, .018, .015);
      M(sph, m.pupil, this.head, s * .042, .018, -.112, .011, .011, .006);
      const brow = M(new THREE.BoxGeometry(.04, .009, .01), m.hair, this.head, s * .043, .048, -.108); brow.rotation.z = s * -.12;
    }
    M(sph, m.skin, this.head, 0, -.015, -.122, .024, .02, .02);
    M(new THREE.CapsuleGeometry(.008, .04, 4, 8), m.lip, this.head, 0, -.07, -.107).rotation.z = Math.PI / 2;
    // cheveux afro : sphère bosselée (bruit 3D)
    const hg = new THREE.IcosahedronGeometry(1, 4), hp = hg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < hp.count; i++) { v.fromBufferAttribute(hp, i); v.multiplyScalar(1 + (noise3(v.x * 9, v.y * 9, v.z * 9) - .5) * .12); hp.setXYZ(i, v.x, v.y, v.z); }
    hg.computeVertexNormals();
    M(hg, m.hair, this.head, 0, .045, .012, .126, .112, .132);
    // bandeau rouge et ses pans
    M(new THREE.CylinderGeometry(.13, .132, .038, 28, 1, true), m.band, this.head, 0, .045, .005, 1, 1, 1.04);
    this.tails = [];
    for (const s of [-1, 1]) { const t = G(this.head, s * .03, .045, .13); M(new THREE.BoxGeometry(.035, .11, .006), m.band, t, 0, -.05, 0); this.tails.push(t); }
    // étoiles d'étourdissement (chute non violente)
    this.stars = G(this.head, 0, .22, 0);
    for (let i = 0; i < 3; i++) { const s = M(new THREE.OctahedronGeometry(.035), m.star, this.stars, Math.cos(i * 2.1) * .16, 0, Math.sin(i * 2.1) * .16); s.castShadow = false; }
    this.stars.visible = false;

    this.t = 0; this.phase = 0; this.lean = 0; this.bagV = 0; this.bagY = 0;
    this.state = 'idle'; this.stateT = 0;
  }
  setOutfit(o) {
    this.outfit = o; this.modelOutfit();
    if (o.trad) { this.procChar(); return; }
    this.procSports(o);
  }
  procSports(o) { // couleurs de la tenue de sport sur le personnage en formes lisses (repli)
    this.mat.shirt.map = getTex(o.shirt); this.mat.shirt.needsUpdate = true;
    this.mat.shorts.color.set(o.shorts); this.mat.bag.color.set(o.bag); this.mat.bagDark.color.set(o.bag).multiplyScalar(.7);
    const sl = this.mat.sleeve; if (o.sleeve) { sl.map = null; sl.color.set(o.sleeve); } else { sl.map = this.mat.shirt.map; sl.color.set(0xffffff); } sl.needsUpdate = true;
  }
  // Tenue générique de poursuivant (pas l'uniforme exact d'un corps réel) : policier (chemise bleu clair,
  // pantalon et casquette bleu nuit) ou écogarde (tenue kaki-olive, chapeau de brousse).
  setUniform(kind) {
    const m = this.mat, police = kind === 'police', top = police ? 0x9cc4e8 : 0x6f7a48, bot = police ? 0x1c2740 : 0x4a5232;
    m.shirt.map = null; m.shirt.color.set(top); m.shirt.needsUpdate = true; m.sleeve.map = null; m.sleeve.color.set(top); m.sleeve.needsUpdate = true;
    m.trim.color.set(police ? 0x1c2740 : 0x3a4024); m.shorts.color.set(bot); m.pocket.color.set(bot);
    m.socks.map = null; m.socks.color.set(bot); m.socks.needsUpdate = true;
    m.shoe.color.set(0x151515); m.sole.color.set(0x222222); m.accent.color.set(0x151515); m.r.color.set(0x151515);
    m.skin.color.set(0x4a2c1c);
    this.bag.visible = false; for (const t of this.tails) t.visible = false;
    m.band.map = null; m.band.color.set(bot); m.band.needsUpdate = true;
    const capM = new THREE.MeshStandardMaterial({ color: bot, roughness: .7 });
    for (const L of this.leg) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(.068, .062, .42, 12), m.shorts); tr.position.y = -.17; tr.castShadow = true; L.knee.add(tr); }
    if (police) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(.135, .125, .09, 20), capM); cap.position.set(0, .11, .005); this.head.add(cap);
      const vis = new THREE.Mesh(new THREE.BoxGeometry(.2, .015, .1), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: .3 })); vis.position.set(0, .075, -.14); this.head.add(vis); }
    else { const hat = new THREE.Mesh(new THREE.CylinderGeometry(.1, .14, .1, 18), capM); hat.position.set(0, .14, .005); this.head.add(hat);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .012, 20), capM); brim.position.set(0, .1, .005); this.head.add(brim); }
    this.root.scale.setScalar(1.04);
    this.uniformKind = kind; this.modelOutfit();
  }
  // ---------- Modèle glTF (Junior skinné et animé) : remplace le modèle en formes lisses s'il est chargé ----------
  attachModel() {
    if (this.J) return true;
    const J = makeJunior(); if (!J) return false;
    this.J = J; J.root.rotation.y = Math.PI; // le modèle regarde vers +Z, le héros court vers -Z
    this.mroot = new THREE.Group(); this.root.add(this.mroot); this.mroot.add(J.root);
    this.pose.visible = false;
    for (const n of ['jump', 'slide', 'turnL', 'turnR', 'stumble', 'fall']) { const a = J.actions[n]; if (a) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
    // accessoires attachés à l'os de la tête (étoiles d'étourdissement, couvre-chef des poursuivants), placés en pose de repos
    this.root.updateMatrixWorld(true);
    const head = J.bones.head;
    this.stars.position.set(0, 1.95, 0); J.root.add(this.stars); this.root.updateMatrixWorld(true); head.attach(this.stars);
    this.mstate = null; this.cur = null; this.turnDir = 0;
    this.modelOutfit();
    return true;
  }
  play(n, fade = .12, ts = 1) {
    const J = this.J, a = J.actions[n]; if (!a) return null;
    a.timeScale = ts;
    if (this.cur === n) return a;
    const prev = this.cur && J.actions[this.cur];
    a.reset().setEffectiveWeight(1).play();
    if (prev) a.crossFadeFrom(prev, fade, false);
    this.cur = n; return a;
  }
  setCharacter(c) { this.char = c; this.modelOutfit(); this.procChar(); }
  look() { return !this.uniformKind && (!this.outfit || this.outfit.trad) ? this.char?.look || null : null; } // tenue traditionnelle, sauf tenue de sport choisie
  // Accessoires fixés aux os (calculés en pose de liaison, donc justes quelle que soit l'animation en cours)
  pin(obj, bone, x, y, z, rx = 0, ry = 0, rz = 0) {
    const M4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    const r = boneLocal(this.J, bone, M4); if (!r) return;
    r.m.decompose(obj.position, obj.quaternion, obj.scale); r.bone.add(obj);
    obj.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.garments.push(obj);
  }
  pinM(obj, bone, M4) { const r = boneLocal(this.J, bone, M4); if (!r) return; r.m.decompose(obj.position, obj.quaternion, obj.scale); r.bone.add(obj); obj.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.garments.push(obj); }
  dressUp(L) {
    const J = this.J, std = o => new THREE.MeshStandardMaterial({ roughness: .8, ...o }), keep = m => { if (m) this.garments.push(m); };
    const sub = (name, rx, ry, ox, oy) => { const t = getTex(name).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.offset.set(ox, oy); t.needsUpdate = true; return t; };
    const T = (o) => typeof o === 'string' ? { map: getTex(o) } : o;
    // pantalon, manches (longues et évasées pour les boubous, ou courtes), buste, sous-tunique et robe
    if (L.trousers) for (const sd of ['L', 'R']) keep(makeTube(J, ['thigh_' + sd, 'shin_' + sd, 'foot_' + sd], { map: L.trousers.tex ? getTex(L.trousers.tex) : null, color: L.trousers.tex ? 0xffffff : L.trousers.color, ease: .016, flare: .02 }));
    if (L.sleeves) for (const sd of ['L', 'R']) keep(makeTube(J, L.sleeves.short ? ['upperarm_' + sd, 'forearm_' + sd] : ['upperarm_' + sd, 'forearm_' + sd, 'hand_' + sd], { map: L.sleeves.tex ? getTex(L.sleeves.tex) : null, color: L.sleeves.color ?? 0xffffff, ease: L.sleeves.ease ?? .016, flare: L.sleeves.flare || 0 }));
    if (L.torso) keep(makeTorso(J, { map: L.torso.tex ? getTex(L.torso.tex) : null, color: L.torso.color ?? 0xffffff, ease: L.torso.ease ?? .025 }));
    if (L.under) keep(makeRobe(J, { map: null, color: L.under.color, len: L.under.len, rHem: L.under.rHem, top: .04 }));
    if (L.robe) keep(makeRobe(J, { map: getTex(L.robe.tex), color: L.robe.color ?? 0xffffff, len: L.robe.len, rHem: L.robe.rHem, top: L.robe.top ?? .06, alpha: !!L.robe.alpha }));
    const head = bindPos(J, 'head'), hy = 1.665, hz = (head ? head.z : 0) - .005, hips = bindPos(J, 'hips'), neck = bindPos(J, 'neck');
    const C = typeof L.cap === 'string' ? { type: L.cap } : L.cap;
    if (C?.type === 'chechia' || C?.type === 'mboto') { // chéchia : bonnet de feutre sans bord ; « mboto » sawa : décoré de cauris et de plumes
      const g = new THREE.Group(), m = std({ color: 0x9a1a22, roughness: .9 });
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(.118, .126, .13, 24), m));
      const tp = new THREE.Mesh(new THREE.CylinderGeometry(.118, .118, .006, 24), std({ color: 0x7a1218 })); tp.position.y = .066; g.add(tp);
      if (C.type === 'mboto') {
        for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, c = new THREE.Mesh(new THREE.SphereGeometry(.013, 8, 6), std({ color: 0xf4eedc, roughness: .35 })); c.scale.set(1, .7, .6); c.position.set(Math.sin(a) * .127, -.03, Math.cos(a) * .131); g.add(c); }
        for (let i = 0; i < 2; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), std({ color: i ? 0x151515 : 0xf2eee4 })); f.scale.set(.018, .12, .006); f.position.set(.1 + i * .02, .1, -.02 - i * .02); f.rotation.z = -.35 - i * .15; g.add(f); }
      }
      this.pin(g, 'head', 0, hy + .02, hz);
    } else if (C?.type === 'pill') { // toque cylindrique : tissu du bonnet, dessus, bande de raphia, cauris, pompon, petit insigne
      const g = new THREE.Group(), h = C.h ?? .13, r0 = .122, r1 = r0 + (C.flare ?? .006);
      const side = std(C.tex ? { map: sub(C.tex, 3, 1, 0, 0), side: THREE.DoubleSide, roughness: .85 } : { color: C.color ?? 0x111111, side: THREE.DoubleSide, roughness: .7 });
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 28, 1, true), side));
      const tp = new THREE.Mesh(new THREE.CircleGeometry(r1, 28), C.tex && !C.top ? side : std({ color: C.top ?? C.color ?? 0x111111, roughness: .7 })); tp.rotation.x = -Math.PI / 2; tp.position.y = h / 2; g.add(tp);
      if (C.band) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r1 + .004, r0 + .004, h * .38, 28, 1, true), std({ map: sub(C.band, 3, 1, 0, 0), side: THREE.DoubleSide, roughness: .95 })); b.position.y = -h * .22; g.add(b); }
      if (C.cowries) for (let i = 0; i < C.cowries; i++) { const a = i / C.cowries * 6.28, c = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), std({ color: 0xf4eedc, roughness: .35 })); c.scale.set(1, 1.35, .6); c.position.set(Math.sin(a) * (r1 + .008), h * .12, Math.cos(a) * (r1 + .008)); c.rotation.y = a; g.add(c); }
      if (C.tassel) { const t = new THREE.Mesh(new THREE.ConeGeometry(.035, .12, 10, 1, true), std({ color: 0xd8bf86, side: THREE.DoubleSide, roughness: 1 })); t.position.set(.04, h / 2 + .02, .02); t.rotation.z = -.9; g.add(t); }
      if (C.emblem != null) { const e = new THREE.Mesh(new THREE.CircleGeometry(.018, 12), std({ color: C.emblem, metalness: .6, roughness: .35 })); e.position.set(0, 0, r1 + .002); g.add(e); }
      g.rotation.x = C.tilt ?? 0;
      this.pin(g, 'head', 0, hy + h / 2 - .045, hz);
    } else if (C?.type === 'turban') { // turban blanc enroulé (réf. tenue du Nord)
      const g = new THREE.Group(), m = std({ map: sub('turbanCloth', 2, 1, 0, 0), roughness: .95 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.set(1, 1.05, 1.08); dome.position.y = .015; g.add(dome);
      for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.128 - i * .008, .028, 8, 26), m); t.rotation.x = Math.PI / 2 + (i % 2 ? .18 : -.14); t.rotation.y = i * .7; t.position.y = -.01 + i * .032; t.scale.set(1, 1.08, 1); g.add(t); }
      this.pin(g, 'head', 0, hy - .02, hz);
    } else if (C?.type === 'toghu') {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(.122, .13, .12, 28, 1, true), std({ map: sub('toghu', 3, .13, 0, .49), side: THREE.DoubleSide })));
      const tp = new THREE.Mesh(new THREE.CylinderGeometry(.122, .122, .008, 28), std({ color: 0x121012, roughness: .6 })); tp.position.y = .06; g.add(tp);
      this.pin(g, 'head', 0, hy + .015, hz);
    }
    const HS = L.hipScarf == null ? null : typeof L.hipScarf === 'object' ? L.hipScarf : { tex: typeof L.hipScarf === 'string' ? L.hipScarf : null, color: typeof L.hipScarf === 'number' ? L.hipScarf : null };
    if (HS && hips) { // ceinture nouée (wangisi, écharpe noire du sanja) ; nœud et pans devant si demandé
      const g = new THREE.Group(), m = std(HS.tex ? { map: sub(HS.tex, 2, .25, 0, 0), side: THREE.DoubleSide } : { color: HS.color, side: THREE.DoubleSide, roughness: .75 });
      const yS = hips.y + (HS.y ?? .03), TF = torsoFit(J), pad = (L.torso?.ease ?? .012) + .02; // largeur prise sur le profil du torse, par-dessus la chemise
      const sx = TF ? Math.max(TF.at(yS, Math.PI / 2).r, TF.at(yS, Math.PI * 1.5).r) + pad : .222, szF = TF ? TF.at(yS, 0).r + pad : .19, szB = TF ? TF.at(yS, Math.PI).r + pad : .19;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.02, HS.w ?? .08, 28, 1, true), m); b.scale.set(sx, 1, (szF + szB) / 2); b.position.set((TF ? TF.at(yS, 0).x : hips.x) - hips.x, 0, (szF - szB) / 2 + (TF ? TF.at(yS, 0).z - hips.z : 0)); g.add(b);
      const front = HS.knot === 'front', kz = front ? b.position.z + (szF + szB) / 2 : -.08, kx = front ? .05 : .16; // le modèle regarde vers +z
      const k = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), m); k.scale.set(1.2, .9, .7); k.position.set(kx, 0, kz); g.add(k);
      for (const sd of front ? [-1, 1] : [1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.06, front ? .3 : .16, .012), m); e.position.set(kx + sd * .025, front ? -.17 : -.07, kz + (front ? .005 : 0)); e.rotation.z = sd * .1; g.add(e); }
      this.pin(g, 'hips', hips.x, hips.y + (HS.y ?? .03), hips.z);
    }
    const NS = L.neckScarf == null ? null : typeof L.neckScarf === 'object' ? L.neckScarf : { tex: typeof L.neckScarf === 'string' ? L.neckScarf : null, color: typeof L.neckScarf === 'number' ? L.neckScarf : null };
    if (NS && neck) { // foulard au cou ; « voile » : pan long qui tombe sur la poitrine (turban du Nord)
      const g = new THREE.Group(), m = std(NS.tex ? { map: sub(NS.tex, 1, .3, 0, 0), side: THREE.DoubleSide, roughness: .95 } : { color: NS.color, side: THREE.DoubleSide });
      const t = new THREE.Mesh(new THREE.TorusGeometry(NS.veil ? .085 : .075, NS.veil ? .035 : .022, 8, 20), m); t.rotation.x = Math.PI / 2; t.scale.set(1, 1.15, 1); g.add(t);
      if (NS.veil) { const e = new THREE.Mesh(new THREE.BoxGeometry(.11, .42, .014), m); e.position.set(.06, -.2, .12); e.rotation.set(-.15, 0, .12); g.add(e); const e2 = new THREE.Mesh(new THREE.BoxGeometry(.09, .2, .014), m); e2.position.set(-.05, -.1, .11); e2.rotation.z = -.15; g.add(e2); }
      else for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.045, .16, .012), m); e.position.set(sd * .025, -.09, .085); e.rotation.z = sd * .12; g.add(e); }
      this.pin(g, 'chest', 0, neck.y - .04, neck.z + .005);
    }
    // colliers : perles, cauris, crocs, posés sur le torse (profil mesuré) ; chaque collier = une seule géométrie instanciée
    const F = (L.necklaces || L.rope) ? torsoFit(J) : null, off = (L.torso?.ease ?? .012) + .006;
    for (const N of F ? L.necklaces || [] : []) {
      const n = N.n ?? 30, r = N.r ?? .016, top = F.y1 + .005, g = new THREE.Group(), dm = new THREE.Object3D();
      const cow = N.kind === 'cowrie', geo = new THREE.SphereGeometry(r, 10, 8), mat = std({ color: cow ? 0xf4eedc : N.color ?? 0xeeeeee, roughness: cow ? .35 : .45 });
      const im = new THREE.InstancedMesh(geo, mat, n), fangs = [];
      for (let i = 0; i < n; i++) {
        const th = i / n * Math.PI * 2, y = top - (N.drop ?? .2) * Math.pow((1 - Math.cos(th)) / 2, 1.2), ang = th + Math.PI, p = F.at(y, ang), R = p.r + off + r * .9; // point bas du collier devant (+z)
        dm.position.set(p.x + Math.sin(ang) * R, y, p.z + Math.cos(ang) * R); dm.rotation.set(0, ang, 0); dm.scale.set(cow ? 1 : 1, cow ? 1.4 : 1, cow ? .6 : 1); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix);
        if (N.fangs && Math.abs(th - Math.PI) < .55 && i % 2 === 0) fangs.push(dm.position.clone());
      }
      g.add(im);
      if (fangs.length) { const fm = new THREE.InstancedMesh(new THREE.ConeGeometry(.012, .08, 8), std({ color: 0xf2ead2, roughness: .4 }), fangs.length);
        fangs.forEach((q, i) => { dm.position.set(q.x, q.y - .045, q.z + .012); dm.rotation.set(Math.PI, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); fm.setMatrixAt(i, dm.matrix); }); g.add(fm); }
      this.pin(g, 'chest', 0, 0, 0);
    }
    if (L.rope) { // corde de cauris tenue à la main droite
      const h = bindPos(J, 'hand_R'), n = 22, g = new THREE.Group(), dm = new THREE.Object3D();
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.014, 8, 6), std({ color: 0xf4eedc, roughness: .35 }), n * 2);
      for (let i = 0; i < n * 2; i++) { const k = i % n, sd = i < n ? 0 : 1; dm.position.set(h.x + (sd ? .012 : -.012), h.y - .06 - k * .024, h.z - .02 + Math.sin(k * .5) * .01); dm.rotation.set(0, k, 0); dm.scale.set(1, 1.35, .6); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }
      g.add(im); this.pin(g, 'hand_R', 0, 0, 0);
    }
    if (L.wrist) { // bracelet de tissu au poignet droit
      const a = bindPos(J, 'forearm_R'), b = bindPos(J, 'hand_R');
      if (a && b) { const dir = b.clone().sub(a).normalize(), M4 = new THREE.Matrix4().compose(a.clone().lerp(b, .78), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), new THREE.Vector3(1, 1, 1));
        const w = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .055, 16, 1, true), std({ map: getTex(L.wrist), side: THREE.DoubleSide })); this.pinM(w, 'forearm_R', M4); }
    }
    if (L.whisk) { // chasse-mouches : manche de bois, crins
      const h = bindPos(J, 'hand_R'), g = new THREE.Group(), col = typeof L.whisk === 'object' ? L.whisk.color : 0xe8e0cc;
      const hd = new THREE.Mesh(new THREE.CylinderGeometry(.014, .018, .26, 8), std({ color: 0x3a2210, roughness: .6 })); hd.position.y = .04; g.add(hd);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .03, 8), std({ color: 0xc8962a, metalness: .5, roughness: .4 })); cap.position.y = -.09; g.add(cap);
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(.055, .4, 12, 1, true), std({ color: col, side: THREE.DoubleSide, roughness: 1 })); tuft.position.y = -.3; tuft.rotation.x = Math.PI; g.add(tuft);
      this.pin(g, 'hand_R', h.x, h.y - .05, h.z + .02);
    }
    void T;
  }
  // Repli sans modèle glTF : couleurs principales et jupe simple sur le personnage en formes lisses
  procChar() {
    if (this.J) return;
    const L = this.look(); if (this.procRobe) { this.procRobe.parent.remove(this.procRobe); this.procRobe = null; }
    if (!L) { this.bag.visible = true; this.procSports(this.outfit && !this.outfit.trad ? this.outfit : { shirt: 'shirt', shorts: 0x2b2f36, bag: 0x3a2a20, sleeve: 0xf2c01e }); return; }
    const m = this.mat; m.shirt.map = L.shirtTex ? getTex(L.shirtTex) : null; m.shirt.color.set(L.shirt ?? 0xffffff); m.shirt.needsUpdate = true;
    m.sleeve.map = L.sleeves?.tex ? getTex(L.sleeves.tex) : null; m.sleeve.color.set(L.sleeves?.color ?? 0xffffff); m.sleeve.needsUpdate = true; m.shorts.color.set(L.trousers?.color ?? 0x141416);
    this.bag.visible = false;
    if (L.robe) { const len = { thigh: .3, knee: .45, calf: .62 }[L.robe.len] ?? .8; this.procRobe = new THREE.Mesh(new THREE.CylinderGeometry(.18, L.robe.rHem, len, 20, 1, true), new THREE.MeshStandardMaterial({ map: getTex(L.robe.tex), side: THREE.DoubleSide, roughness: .85, ...(L.robe.alpha ? { alphaTest: .45 } : {}) })); this.procRobe.position.y = -len / 2 + .05; this.procRobe.castShadow = true; this.hips.add(this.procRobe); }
  }
  modelOutfit() {
    const J = this.J; if (!J) return;
    const old = J.mat.map;
    if (this.uniformKind) {
      const police = this.uniformKind === 'police', top = police ? 0x9cc4e8 : 0x6f7a48, bot = police ? 0x1c2740 : 0x4a5232;
      J.mat.map = juniorAtlas(J.srcMap, { shirt: top, sleeve: top, shorts: bot, socks: bot, shoes: 0x202020, band: bot, bag: bot });
      if (!this.hat) {
        const capM = new THREE.MeshStandardMaterial({ color: bot, roughness: .7 }); this.hat = new THREE.Group();
        if (police) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.13, .12, .085, 20), capM); this.hat.add(c);
          const v = new THREE.Mesh(new THREE.BoxGeometry(.19, .015, .1), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: .3 })); v.position.set(0, -.035, .13); this.hat.add(v); }
        else { const c = new THREE.Mesh(new THREE.CylinderGeometry(.1, .135, .1, 18), capM); this.hat.add(c);
          const b = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .012, 20), capM); b.position.y = -.04; this.hat.add(b); }
        this.hat.traverse(o => { if (o.isMesh) o.castShadow = true; });
        this.hat.position.set(0, 1.68, -.01); J.root.add(this.hat); this.root.updateMatrixWorld(true); J.bones.head.attach(this.hat);
      }
    } else {
      for (const gm of this.garments || []) { gm.parent?.remove(gm); gm.traverse(x => { if (x.isMesh) { x.geometry.dispose(); x.material.dispose(); } }); }
      this.garments = [];
      const L = this.look();
      if (L) { // personnage en tenue traditionnelle d'homme
        const top = L.shirt ?? L.sleeves?.color ?? null;
        J.mat.map = juniorAtlas(J.srcMap, { shirtImg: L.shirtTex ? getTex(L.shirtTex).image : null, shirt: L.shirt ?? null, sleeve: L.armsSkin ? 'skin' : top ?? (L.shirtTex ? null : 0xffffff), shorts: L.trousers?.color ?? 0x141416,
          socks: 'skin', sandal: L.sandal ?? 0x6a4424, band: 0x151010, strap: top });
        this.dressUp(L);
      } else {
        const o = this.outfit;
        J.mat.map = !o || o.id === 'aventure' ? J.baseMap : juniorAtlas(J.srcMap, { shirtImg: getTex(o.shirt).image, sleeve: o.sleeve ?? null, shorts: o.shorts, bag: o.bag });
      }
    }
    this.hideBag = !!this.uniformKind || !!this.look();
    J.skinned.geometry = this.hideBag ? J.noStraps : J.geo;
    if (old && old !== J.baseMap && old !== J.mat.map) old.dispose();
    J.mat.needsUpdate = true;
  }
  updateModel(dt, speed, vy, laneDir) {
    const J = this.J, st = this.state;
    const runTS = (5.2 + speed * .32) / (2 * Math.PI) * .667; // même cadence de foulée que le modèle procédural
    if (st === 'run') {
      if (laneDir && laneDir !== this.turnDir) { this.play(laneDir < 0 ? 'turnL' : 'turnR', .1, 1.15); this.mstate = 'turn'; }
      this.turnDir = laneDir;
      const ta = this.mstate === 'turn' && J.actions[this.cur];
      if (this.mstate !== 'run' && (!ta || ta.time > ta.getClip().duration * .8)) { this.play('run', this.mstate === 'jump' ? .1 : .15, runTS); this.mstate = 'run'; }
      if (this.cur === 'run') J.actions.run.timeScale = runTS;
      this.phase += dt * runTS * 2 * Math.PI / .667;
    } else if (st !== this.mstate) {
      this.mstate = st; this.turnDir = 0;
      if (st === 'jump') this.play('jump', .08, 1.15);
      else if (st === 'slide') this.play('slide', .08, 1.2);
      else if (st === 'stumble') this.play('stumble', .1, 1.1);
      else if (st === 'fall' || st === 'crash') this.play('fall', .12, 1);
      else if (st === 'cheer') this.play('cheer', .2, 1);
      else this.play('idle', .25, 1);
    }
    J.mixer.update(dt);
    if (this.hideBag) { J.bones.bag && J.bones.bag.scale.setScalar(.001); for (const n of ['tail_L', 'tail_R']) J.bones[n] && J.bones[n].scale.setScalar(.001); }
    this.lean = lerp(this.lean, -laneDir * .12, Math.min(1, dt * 10));
    this.mroot.rotation.z = this.lean;
    this.stars.visible = st === 'crash'; this.stars.rotation.y += dt * 4;
  }
  set(state) { if (this.state !== state) { this.state = state; this.stateT = 0; } }
  // s : vitesse (m/s), vy : vitesse verticale, laneDir : -1/0/1 pendant un changement de voie
  update(dt, { speed = 0, vy = 0, laneDir = 0 } = {}) {
    this.t += dt; this.stateT += dt;
    if (this.J) return this.updateModel(dt, speed, vy, laneDir);
    const st = this.state, L = this.leg, A = this.arm, t = this.t;
    const k = Math.min(1, dt * 14);
    const P = {}; // pose cible
    let poseRX = 0, poseY = 0, poseZ = 0, spineRX = -.12, spineRY = 0, hipsY = 0;
    const tgt = { th: [0, 0], kn: [0, 0], an: [0, 0], sh: [0, 0], shz: [-.1, .1], el: [.2, .2], head: 0 };
    if (st === 'run' || st === 'cheer' && false) {
      this.phase += dt * (5.2 + speed * .32);
      const p = this.phase, s1 = Math.sin(p), c1 = Math.cos(p);
      for (let i = 0; i < 2; i++) {
        const sg = i ? -1 : 1, sw = s1 * sg, cw = c1 * sg;
        tgt.th[i] = sw * .95 + .12;
        tgt.kn[i] = -(.35 + Math.max(0, cw) * 1.45 + Math.max(0, -sw) * .3);
        tgt.an[i] = Math.max(0, -sw) * .5 - .1;
        tgt.sh[i] = -sw * .9;
        tgt.el[i] = 1.45 + sw * .25;
        tgt.shz[i] = (i ? 1 : -1) * .12;
      }
      hipsY = Math.abs(Math.cos(p)) * .06 - .03;
      spineRX = -.22 - Math.min(.1, speed * .004); spineRY = s1 * .14; tgt.head = .12;
    } else if (st === 'jump') {
      const up = vy > 0;
      tgt.th = [1.1, up ? .2 : .5]; tgt.kn = [-1.7, up ? -.5 : -1.1]; tgt.an = [.2, .1];
      tgt.sh = [-2.6, -2.2]; tgt.el = [.6, .5]; tgt.shz = [-.4, .4]; spineRX = -.08;
    } else if (st === 'slide') {
      poseRX = 1.15; poseY = .22; poseZ = -.35;
      tgt.th = [1.45, .9]; tgt.kn = [-.1, -1.4]; tgt.sh = [.6, -2.2]; tgt.el = [.2, .4]; tgt.shz = [-.6, .3]; spineRX = .2; tgt.head = -.5;
    } else if (st === 'stumble') {
      const f = Math.sin(this.stateT * 18);
      tgt.th = [.6, -.4]; tgt.kn = [-.8, -.3]; tgt.sh = [-2 + f * .5, -1.4 - f * .5]; tgt.el = [.4, .4]; tgt.shz = [-.8, .8]; spineRX = -.45;
      this.phase += dt * 10;
    } else if (st === 'fall') {
      const f = Math.sin(this.stateT * 16);
      tgt.th = [.8 + f * .3, -.3 - f * .3]; tgt.kn = [-1, -.6]; tgt.sh = [-2.8 + f * .4, -2.8 - f * .4]; tgt.el = [.3, .3]; tgt.shz = [-.6, .6]; spineRX = .2;
    } else if (st === 'crash') {
      const s = Math.min(1, this.stateT * 3);
      poseRX = .35 * s; poseY = -.42 * s; poseZ = .5 * s;
      tgt.th = [1.5, 1.4]; tgt.kn = [-.6, -.9]; tgt.sh = [.5, .5]; tgt.el = [.3, .3]; tgt.shz = [-.5, .5]; spineRX = .1; tgt.head = Math.sin(this.t * 3) * .2;
    } else if (st === 'cheer') {
      const b = Math.abs(Math.sin(this.stateT * 6));
      hipsY = b * .12; tgt.th = [.2 * b, .2 * b]; tgt.kn = [-.4 * b, -.4 * b];
      tgt.sh = [-2.9, -2.9 + Math.sin(this.stateT * 12) * .3]; tgt.el = [.3, .6]; tgt.shz = [-.35, .35]; spineRX = .05; tgt.head = -.2;
    } else { // idle : respiration, petit balancement
      const br = Math.sin(t * 2.2);
      hipsY = br * .006; spineRX = -.03 + br * .015; tgt.sh = [.05, -.05]; tgt.el = [.25, .25]; tgt.shz = [-.12, .12]; tgt.head = Math.sin(t * .7) * .05;
      tgt.th = [.03, -.03];
      this.head.rotation.y = Math.sin(t * .5) * .35;
    }
    if (st !== 'idle') this.head.rotation.y = lerp(this.head.rotation.y, 0, k);
    for (let i = 0; i < 2; i++) {
      L[i].thigh.rotation.x = lerp(L[i].thigh.rotation.x, tgt.th[i], k);
      L[i].knee.rotation.x = lerp(L[i].knee.rotation.x, tgt.kn[i], k);
      L[i].ankle.rotation.x = lerp(L[i].ankle.rotation.x, tgt.an[i], k);
      A[i].sh.rotation.x = lerp(A[i].sh.rotation.x, tgt.sh[i], k);
      A[i].sh.rotation.z = lerp(A[i].sh.rotation.z, tgt.shz[i], k);
      A[i].el.rotation.x = lerp(A[i].el.rotation.x, tgt.el[i], k);
    }
    this.pose.rotation.x = lerp(this.pose.rotation.x, poseRX, k);
    this.pose.position.y = lerp(this.pose.position.y, poseY, k);
    this.pose.position.z = lerp(this.pose.position.z, poseZ, k);
    this.hips.position.y = .93 + hipsY;
    this.spine.rotation.x = lerp(this.spine.rotation.x, spineRX, k);
    this.spine.rotation.y = lerp(this.spine.rotation.y, spineRY, k);
    this.neck.rotation.x = lerp(this.neck.rotation.x, tgt.head, k);
    // inclinaison dans les changements de voie
    this.lean = lerp(this.lean, -laneDir * .22, Math.min(1, dt * 10));
    this.pose.rotation.z = this.lean; this.root.children[0].rotation.y = laneDir * .25 * 0 + this.lean * -.6;
    // mouvements secondaires : sac (ressort) et pans du bandeau
    const target = -hipsY * 1.5;
    this.bagV += ((target - this.bagY) * 160 - this.bagV * 12) * dt; this.bagY += this.bagV * dt;
    this.bag.position.y = .3 + this.bagY; this.bag.rotation.x = -this.bagY * 3;
    const wind = Math.min(1, speed / 12);
    this.tails.forEach((tl, i) => { tl.rotation.x = -.3 - wind * 1.1 + Math.sin(t * 17 + i * 1.7) * .25 * wind; tl.rotation.z = (i ? 1 : -1) * .2; });
    this.stars.visible = st === 'crash'; this.stars.rotation.y += dt * 4;
  }
}
