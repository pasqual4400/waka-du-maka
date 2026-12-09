// Modèles 3D (glTF) : Junior animé, végétation, objets du bord de piste.
// Les fichiers sont des glTF JSON autonomes (models/*.gltf.json, données en base64), voir ASSETS.md.
// Tout est facultatif : si un modèle manque ou ne se charge pas, le jeu garde les formes procédurales.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

export const GLTF = {};   // nom -> gltf chargé
const PARTS = {};         // nom -> [{ geo, mat }] (géométries cuites dans le repère du modèle, pour l'instanciation)
let MQ = 0;               // niveau de qualité courant (0 Basse, 1 Moyenne, 2 Ultra)

// Ce qui est chargé selon la qualité. En Basse : Junior seul (le décor reste procédural).
const SETS = {
  0: ['junior'],
  1: ['junior', 'tree_giant_lod1', 'oil_palm_lod1', 'cacao_lod1', 'banana', 'heliconia', 'fern', 'log_mossy', 'arch', 'bridge_module',
    'basket_pineapple', 'basket_cacao', 'basket_banana', 'crate', 'crate_stack'],
  2: ['junior', 'tree_giant', 'tree_giant_lod1', 'oil_palm', 'cacao', 'banana', 'heliconia', 'fern', 'log_mossy', 'arch', 'bridge_module',
    'basket_pineapple', 'basket_cacao', 'basket_banana', 'crate', 'crate_stack'],
};
// Nom logique -> fichier selon la qualité (LOD1 en Moyenne)
const PICK = {
  tree: q => q >= 2 ? 'tree_giant' : 'tree_giant_lod1',
  palm: q => q >= 2 ? 'oil_palm' : 'oil_palm_lod1',
  cacao: q => q >= 2 ? 'cacao' : 'cacao_lod1',
};
export const stats = { loaded: [], failed: [], ms: 0 };

const loader = new GLTFLoader();
const pending = {};
function loadOne(name) {
  if (GLTF[name]) return Promise.resolve(GLTF[name]);
  // version PC autonome : les modèles sont embarqués dans js/modeles.js (window.WAKA_MODELS), car un fichier ouvert en local ne peut pas en charger un autre
  const emb = globalThis.WAKA_MODELS && globalThis.WAKA_MODELS[name];
  if (!pending[name]) pending[name] = (emb ? loader.parseAsync(emb, '') : loader.loadAsync(`models/${name}.gltf.json`)).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { o.geometry.userData.shared = true; o.castShadow = true; o.receiveShadow = true; } });
    GLTF[name] = g; stats.loaded.push(name); return g;
  }).catch(e => { stats.failed.push(name); console.warn('modèle indisponible', name, e?.message || e); return null; });
  return pending[name];
}
// Charge les modèles du niveau q. onProgress(fait, total). Ne rejette jamais.
export async function loadModels(q, onProgress) {
  MQ = q; const t0 = performance.now();
  const list = SETS[q] || SETS[0]; let done = 0;
  await Promise.all(list.map(n => loadOne(n).then(() => onProgress?.(++done, list.length))));
  stats.ms = Math.round(performance.now() - t0);
}
export function setModelQ(q) { MQ = q; }
export const modelQ = () => MQ;
// Nom de fichier à utiliser pour un élément logique, ou null s'il n'est pas disponible à ce niveau
export function M(logical) {
  if (MQ < 1 && logical !== 'junior') return null;
  const name = PICK[logical] ? PICK[logical](MQ) : logical;
  return GLTF[name] ? name : null;
}
// Morceaux instanciables d'un modèle : une géométrie par primitive, cuite dans le repère du modèle
export function parts(name) {
  if (PARTS[name]) return PARTS[name];
  const g = GLTF[name]; if (!g) return null;
  g.scene.updateMatrixWorld(true);
  const out = [];
  g.scene.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); geo.userData.shared = true;
    out.push({ geo, mat: o.material, node: o.name });
  });
  return (PARTS[name] = out);
}
// Copie indépendante d'un modèle (nœuds propres, géométries et matériaux partagés)
export function cloneModel(name) { const g = GLTF[name]; return g ? g.scene.clone(true) : null; }

// ---------- Junior : maillage skinné + animations ----------
// Atlas de Junior (1024 px) : zones utilisées pour changer de tenue ou habiller un poursuivant.
const ATLAS = { shirt: [0, 0, 512, 256], sleeve: [512, 0, 128, 128], socks: [512, 128, 256, 128], shoes: [768, 0, 256, 256], band: [512, 256, 256, 64],
  shorts: [0, 256, 256, 256], skin: [256, 256, 128, 128], bag: [0, 512, 256, 256], bagStrap: [512, 320, 64, 64], dark: [640, 384, 128, 128] };
const hex = c => '#' + new THREE.Color(c).getHexString();
// Recolore l'atlas : couleur unie « multipliée » pour garder le grain de la texture d'origine
function tint(g, [x, y, w, h], col, keep = .35) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.globalAlpha = 1; g.fillRect(x, y, w, h); // désature
  g.globalCompositeOperation = 'multiply'; g.fillStyle = hex(col); g.fillRect(x, y, w, h);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - keep; g.fillStyle = hex(col); g.fillRect(x, y, w, h);
  g.restore();
}
// Écusson du sac redessiné avec le nom du jeu (« La Waka du Maka’a ») par-dessus celui de l'atlas d'origine
function patchLogo(g, sc) {
  const x = 256 * sc, y = 512 * sc, w = 256 * sc, h = 128 * sc;
  g.save(); g.fillStyle = '#2a1c14'; g.fillRect(x, y, w, h);
  g.fillStyle = '#163a24'; g.beginPath(); g.roundRect(x + 5 * sc, y + 5 * sc, w - 10 * sc, h - 10 * sc, 16 * sc); g.fill();
  g.strokeStyle = '#f2c01e'; g.lineWidth = 5 * sc; g.beginPath(); g.roundRect(x + 7 * sc, y + 7 * sc, w - 14 * sc, h - 14 * sc, 14 * sc); g.stroke();
  const cx = x + 40 * sc, cy = y + 72 * sc; g.fillStyle = '#f6c21c'; g.beginPath(); g.arc(cx, cy, 15 * sc, Math.PI, 0); g.fill();
  g.strokeStyle = '#f6c21c'; g.lineWidth = 3 * sc; for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(a) * 19 * sc, cy + Math.sin(a) * 19 * sc); g.lineTo(cx + Math.cos(a) * 26 * sc, cy + Math.sin(a) * 26 * sc); g.stroke(); }
  g.fillStyle = '#d3192b'; g.fillRect(cx - 22 * sc, cy + 2 * sc, 44 * sc, 4 * sc);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.font = `900 ${34 * sc}px 'Lilita One', 'Arial Black', sans-serif`; g.fillText('La Waka', x + 152 * sc, y + 42 * sc);
  g.fillStyle = '#f6c21c'; g.font = `900 ${32 * sc}px 'Lilita One', 'Arial Black', sans-serif`; g.fillText('du Maka’a', x + 152 * sc, y + 86 * sc);
  g.restore();
}
export function juniorAtlas(src, { shirtImg = null, shirt = null, sleeve = null, shorts = null, bag = null, socks = null, shoes = null, band = null, skin = null, strap = null, sandal = null } = {}) {
  const img = src.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const sc = c.width / 1024, R = r => r.map(v => v * sc);
  const sk = g.getImageData(300 * sc, 300 * sc, 1, 1).data, skinCol = (sk[0] << 16) | (sk[1] << 8) | sk[2];
  const K = v => (v === 'skin' ? skinCol : v); sleeve = K(sleeve); socks = K(socks); shoes = K(shoes);
  if (shirtImg) { const [x, y, w, h] = R(ATLAS.shirt); g.drawImage(shirtImg, x, y, w, h); }
  else if (shirt != null) { const [x, y, w, h] = R(ATLAS.shirt); g.fillStyle = hex(shirt); g.fillRect(x, y, w, h); }
  if (sleeve != null) { const [x, y, w, h] = R(ATLAS.sleeve); g.fillStyle = hex(sleeve); g.fillRect(x, y, w, h); }
  else if (shirtImg) { const [x, y, w, h] = R(ATLAS.sleeve); g.drawImage(shirtImg, 0, 0, shirtImg.width / 4, shirtImg.height / 2, x, y, w, h); }
  if (shorts != null) tint(g, R(ATLAS.shorts), shorts, .25);
  if (bag != null) tint(g, R(ATLAS.bag), bag, .3);
  if (socks != null) { const [x, y, w, h] = R(ATLAS.socks); g.fillStyle = hex(socks); g.fillRect(x, y, w, h); }
  if (shoes != null) { if (shoes === skinCol) { const [x, y, w, h] = R(ATLAS.shoes); g.fillStyle = hex(shoes); g.fillRect(x, y, w, h); } else tint(g, R(ATLAS.shoes), shoes, .1); }
  if (sandal != null) { // sandales en cuir : pied nu (couleur de peau), brides et semelle en cuir peintes sur la chaussure
    const [x, y, w, h] = R(ATLAS.shoes), L = hex(sandal), D = hex(new THREE.Color(sandal).multiplyScalar(.6).getHex());
    g.fillStyle = hex(skinCol); g.fillRect(x, y, w, h);
    g.fillStyle = D; g.fillRect(x, y + h * .8, w, h * .2);                 // semelle
    g.fillStyle = L; for (const f of [.36, .58]) g.fillRect(x, y + h * f, w, h * .09); // deux brides
    g.fillRect(x + w * .46, y + h * .36, w * .08, h * .44);                // bride d'orteil
    g.fillStyle = L; g.fillRect(576 * sc, 320 * sc, 64 * sc, 32 * sc); // pastilles vert et rouge des baskets → cuir
    g.fillStyle = 'rgba(0,0,0,.25)'; for (const f of [.36, .58]) g.fillRect(x, y + h * (f + .08), w, h * .012);
  }
  if (band != null) { const [x, y, w, h] = R(ATLAS.band); g.fillStyle = hex(band); g.fillRect(x, y, w, h); }
  if (skin != null) tint(g, R(ATLAS.skin), skin, .5);
  if (strap != null) { const [x, y, w, h] = R(ATLAS.bagStrap); g.fillStyle = hex(strap); g.fillRect(x, y, w, h); }
  patchLogo(g, sc);
  const t = new THREE.CanvasTexture(c); t.flipY = src.flipY; t.colorSpace = src.colorSpace; t.wrapS = src.wrapS; t.wrapT = src.wrapT;
  t.anisotropy = 4; return t;
}
// Instance de Junior : { root, mixer, actions, mat, bones }
export function makeJunior() {
  const g = GLTF.junior; if (!g) return null;
  const root = skClone(g.scene);
  let skinned = null; const bones = {};
  root.traverse(o => { if (o.isSkinnedMesh) skinned = o; if (o.isBone) bones[o.name] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  if (!skinned) return null;
  const mat = skinned.material.clone(); skinned.material = mat;
  const srcMap = mat.map, baseMap = juniorAtlas(srcMap); mat.map = baseMap; // atlas d'origine + écusson au nouveau nom
  const mixer = new THREE.AnimationMixer(root), actions = {};
  for (const clip of g.animations) actions[clip.name] = mixer.clipAction(clip);
  // variante sans les bretelles du sac (triangles dont les UV tombent dans la case des bretelles), pour les tenues sans sac
  const geo = skinned.geometry, uv = geo.attributes.uv, ix = geo.index.array, keep = [];
  const inS = i => { const u = uv.getX(i) * 1024, v = uv.getY(i) * 1024; return u >= 511 && u <= 577 && v >= 319 && v <= 385; };
  for (let i = 0; i < ix.length; i += 3) if (!(inS(ix[i]) && inS(ix[i + 1]) && inS(ix[i + 2]))) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  const noStraps = geo.clone(); noStraps.setIndex(keep); noStraps.userData.shared = true;
  return { root, mixer, actions, mat, baseMap, srcMap, bones, skinned, geo, noStraps };
}

// ---------- Vêtements longs (gandoura, sanja, ndop, raphia) : tube évasé skinné sur le bassin et les cuisses ----------
const _m = new THREE.Matrix4();
export function bindPos(J, name) { // position d'un os en pose de liaison (repère du modèle)
  const sk = J.skinned.skeleton, i = sk.bones.findIndex(b => b.name === name);
  return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(_m.copy(sk.boneInverses[i]).invert());
}
export function boneLocal(J, name, matrix) { // matrice (repère du modèle, pose de liaison) -> repère local de l'os
  const sk = J.skinned.skeleton, i = sk.bones.findIndex(b => b.name === name);
  return i < 0 ? null : { bone: sk.bones[i], m: sk.boneInverses[i].clone().multiply(matrix) };
}
// ---------- Manches et jambes de pantalon : tube skinné le long d'une chaîne d'os, ajusté au membre ----------
// chain : noms d'os (articulations successives), ex. ['thigh_L', 'shin_L', 'foot_L'] ; le rayon est mesuré sur le maillage
// (distance des sommets du membre à l'axe), puis élargi de `ease` ; `flare` élargit le bout (manche de boubou, bas de pantalon).
const _fit = new WeakMap();
function limbRadius(J, bone, a, b) {
  const key = bone + a.toArray().join(); let cache = _fit.get(J); if (!cache) _fit.set(J, cache = {}); if (cache[key]) return cache[key];
  const sk = J.skinned.skeleton, bi = sk.bones.findIndex(x => x.name === bone), g = J.geo, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const M = J.skinned.bindMatrix, v = new THREE.Vector3(), ab = new THREE.Vector3().subVectors(b, a), L2 = ab.lengthSq(), d = [];
  for (let i = 0; i < P.count; i++) {
    let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === bi) w = SW.getComponent(i, k);
    if (w < .6) continue;
    v.fromBufferAttribute(P, i).applyMatrix4(M); const t = THREE.MathUtils.clamp(v.clone().sub(a).dot(ab) / L2, 0, 1);
    if (t < .15 || t > .85) continue; d.push(v.distanceTo(a.clone().addScaledVector(ab, t)));
  }
  d.sort((x, y) => x - y); const r = d.length ? d[Math.floor(d.length * .9)] : .06;
  return (cache[key] = r);
}
export function makeTube(J, chain, { map = null, color = 0xffffff, ease = .012, flare = 0, start = 0, end = 0, rough = .85, endR = null } = {}) {
  const sk = J.skinned.skeleton, bi = n => sk.bones.findIndex(b => b.name === n);
  const pts = chain.map(n => bindPos(J, n)); if (pts.some(p => !p)) return null;
  const rad = []; for (let i = 0; i < pts.length - 1; i++) rad.push(limbRadius(J, chain[i], pts[i], pts[i + 1]) + ease);
  const SEG = 18, ROWS_PER = 8, pos = [], uv = [], si = [], sw = [], idx = [];
  const nSeg = pts.length - 1, rows = nSeg * ROWS_PER;
  const up = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Vector3();
  for (let r = 0; r <= rows; r++) {
    const T = r / rows; // paramètre le long de la chaîne
    const f = T * nSeg, i = Math.min(nSeg - 1, Math.floor(f)), t = f - i;
    dir.subVectors(pts[i + 1], pts[i]).normalize(); c.copy(pts[i]).lerp(pts[i + 1], t);
    if (r === rows && end) c.addScaledVector(dir, end); if (r === 0 && start) c.addScaledVector(dir, -start);
    u.crossVectors(dir, Math.abs(dir.dot(up)) > .9 ? new THREE.Vector3(1, 0, 0) : up).normalize(); w.crossVectors(dir, u).normalize();
    const r0 = rad[i], r1 = rad[Math.min(nSeg - 1, i + 1)] ?? r0;
    let R = t < .8 || i === nSeg - 1 ? r0 : THREE.MathUtils.lerp(r0, r1, (t - .8) / .2);
    const g = r / rows; R += flare * Math.pow(g, 2.2); if (endR != null && r === rows) R = endR;
    // poids : os du segment, fondu vers l'os suivant près de l'articulation
    const nb = Math.min(chain.length - 1, i + 1), blend = i < nSeg - 1 ? THREE.MathUtils.smoothstep(t, .75, 1) * .5 : 0;
    const pb = i > 0 ? (1 - THREE.MathUtils.smoothstep(t, 0, .25)) * .5 : 0;
    for (let k = 0; k <= SEG; k++) {
      const a = k / SEG * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R;
      pos.push(c.x + u.x * x + w.x * y, c.y + u.y * x + w.y * y, c.z + u.z * x + w.z * y); uv.push(k / SEG, 1 - g);
      si.push(bi(chain[i]), bi(chain[nb]), bi(chain[Math.max(0, i - 1)]), 0); sw.push(1 - blend - pb, blend, pb, 0);
    }
  }
  for (let r = 0; r < rows; r++) for (let k = 0; k < SEG; k++) { const a = r * (SEG + 1) + k, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).applyMatrix4(_m.copy(J.skinned.bindMatrix).invert());
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ map, color, roughness: rough, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false;
  J.skinned.parent.add(m); m.position.copy(J.skinned.position); m.quaternion.copy(J.skinned.quaternion); m.scale.copy(J.skinned.scale);
  m.bind(sk, J.skinned.bindMatrix);
  return m;
}
export function makeRobe(J, { map, color = 0xffffff, len = 'ankle', rHem = .32, top = .06, alpha = false, legMax = .72 }) {
  const sk = J.skinned.skeleton, bi = n => sk.bones.findIndex(b => b.name === n);
  const hips = bindPos(J, 'hips'), tL = bindPos(J, 'thigh_L'), knee = bindPos(J, 'shin_L'), ank = bindPos(J, 'foot_L');
  const sideL = Math.sign(tL.x - hips.x) || 1;
  const yTop = hips.y + top, yHem = len === 'thigh' ? knee.y + .1 : len === 'knee' ? knee.y - .04 : len === 'calf' ? (knee.y + ank.y) / 2 - .02 : ank.y + .1, rTop = .2;
  const SEG = 32, ROWS = 12, pos = [], uv = [], si = [], sw = [], idx = [];
  const iH = bi('hips'), iL = bi('thigh_L'), iR = bi('thigh_R');
  for (let r = 0; r <= ROWS; r++) {
    const t = r / ROWS, y = yTop + (yHem - yTop) * t, rad = rTop + (rHem - rTop) * Math.pow(t, .8);
    const legW = legMax * Math.min(1, t * 1.5);
    for (let k = 0; k <= SEG; k++) {
      const a = k / SEG * Math.PI * 2, x = Math.sin(a) * rad, z = Math.cos(a) * rad * .82;
      pos.push(hips.x + x, y, hips.z + z); uv.push(k / SEG * 2, 1 - t);
      const sL = THREE.MathUtils.smoothstep(x * sideL / rad, -.45, .45);
      si.push(iH, iL, iR, 0); sw.push(1 - legW, legW * sL, legW * (1 - sL), 0);
    }
  }
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < SEG; k++) { const a = r * (SEG + 1) + k, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).applyMatrix4(_m.copy(J.skinned.bindMatrix).invert());
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map, color, roughness: .85, side: THREE.DoubleSide, ...(alpha ? { alphaTest: .45 } : {}) });
  const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = true; m.frustumCulled = false;
  J.skinned.parent.add(m); m.position.copy(J.skinned.position); m.quaternion.copy(J.skinned.quaternion); m.scale.copy(J.skinned.scale);
  m.bind(sk, J.skinned.bindMatrix);
  return m;
}

// ---------- Buste : gilet ou haut de boubou ajusté au torse (sans manches) ----------
// Le profil du torse est mesuré sur le maillage : pour chaque hauteur, le rayon dans 32 directions (sommets des os du bassin, du dos et de la poitrine).
// En pose de liaison le modèle regarde vers +z ; l'avant du vêtement est au milieu de la texture (u = 0,5).
const _torso = new WeakMap(), TS = 32, TROWS = 14;
export function torsoFit(J) {
  if (_torso.has(J)) return _torso.get(J);
  const hips = bindPos(J, 'hips'), neck = bindPos(J, 'neck'); if (!hips || !neck) return null;
  const sk = J.skinned.skeleton, ok = new Set(['hips', 'spine', 'chest'].map(n => sk.bones.findIndex(b => b.name === n)).filter(i => i >= 0));
  const g = J.geo, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, M = J.skinned.bindMatrix, v = new THREE.Vector3();
  const pts = [];
  for (let i = 0; i < P.count; i++) { let bw = 0, bb = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bb = SI.getComponent(i, k); } } if (!ok.has(bb)) continue; v.fromBufferAttribute(P, i).applyMatrix4(M); pts.push(v.x, v.y, v.z); }
  const y0 = hips.y - .03, y1 = neck.y - .015, rows = [];
  for (let r = 0; r <= TROWS; r++) {
    const y = y0 + (y1 - y0) * r / TROWS, band = [];
    for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 1] - y) < .03) band.push(pts[i], pts[i + 2]);
    if (band.length < 40) { rows.push(rows.length ? { ...rows[rows.length - 1], y } : { y, cx: hips.x, cz: hips.z, rad: new Array(TS).fill(.15) }); continue; }
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (let i = 0; i < band.length; i += 2) { mnx = Math.min(mnx, band[i]); mxx = Math.max(mxx, band[i]); mnz = Math.min(mnz, band[i + 1]); mxz = Math.max(mxz, band[i + 1]); }
    const cx = (mnx + mxx) / 2, cz = (mnz + mxz) / 2, rad = new Array(TS).fill(0);
    for (let i = 0; i < band.length; i += 2) { const dx = band[i] - cx, dz = band[i + 1] - cz, a = (Math.atan2(dx, dz) + Math.PI * 2) % (Math.PI * 2), b = Math.floor(a / (Math.PI * 2) * TS) % TS; rad[b] = Math.max(rad[b], Math.hypot(dx, dz)); }
    for (let k = 0; k < TS; k++) if (!rad[k]) { let a = 1; while (!rad[(k - a + TS) % TS] && a < TS) a++; let b = 1; while (!rad[(k + b) % TS] && b < TS) b++; rad[k] = (rad[(k - a + TS) % TS] + rad[(k + b) % TS]) / 2 || .15; }
    rows.push({ y, cx, cz, rad: rad.map((x, k) => (rad[(k + TS - 1) % TS] + 2 * x + rad[(k + 1) % TS]) / 4) });
  }
  for (let r = 1; r < rows.length - 1; r++) rows[r].sm = rows[r].rad.map((x, k) => (rows[r - 1].rad[k] + 2 * x + rows[r + 1].rad[k]) / 4);
  for (const r of rows) if (r.sm) r.rad = r.sm;
  const at = (y, a) => { // point de la surface du torse à la hauteur y, dans la direction a
    const f = THREE.MathUtils.clamp((y - y0) / (y1 - y0) * TROWS, 0, TROWS), i = Math.min(TROWS - 1, Math.floor(f)), t = f - i, A = rows[i], B = rows[i + 1];
    const kf = ((a % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * TS, k = Math.floor(kf) % TS, s = kf - Math.floor(kf), k2 = (k + 1) % TS;
    const ra = A.rad[k] * (1 - s) + A.rad[k2] * s, rb = B.rad[k] * (1 - s) + B.rad[k2] * s, r = ra * (1 - t) + rb * t;
    return { x: A.cx * (1 - t) + B.cx * t, z: A.cz * (1 - t) + B.cz * t, r };
  };
  const fit = { y0, y1, rows, at };
  _torso.set(J, fit); return fit;
}
export function makeTorso(J, { map = null, color = 0xffffff, ease = .025, bottom = 0, rough = .85 } = {}) {
  const F = torsoFit(J); if (!F) return null;
  const sk = J.skinned.skeleton, bi = n => sk.bones.findIndex(b => b.name === n);
  const hips = bindPos(J, 'hips'), spine = bindPos(J, 'spine') || hips, chest = bindPos(J, 'chest') || spine;
  const iH = bi('hips'), iS = bi('spine') >= 0 ? bi('spine') : iH, iC = bi('chest') >= 0 ? bi('chest') : iS;
  const ROWS = 18, SEG = TS, pos = [], uv = [], si = [], sw = [], idx = [], yb = F.y0 + bottom;
  for (let r = 0; r <= ROWS; r++) {
    const y = yb + (F.y1 - yb) * r / ROWS;
    const lo = y < spine.y, t = lo ? THREE.MathUtils.smoothstep(y, hips.y, spine.y) : THREE.MathUtils.smoothstep(y, spine.y, chest.y);
    for (let k = 0; k <= SEG; k++) {
      const a = k / SEG * Math.PI * 2 + Math.PI, p = F.at(y, a), R = p.r + ease * (r === ROWS ? .5 : 1); // le modèle regarde vers +z en pose de liaison : avant du vêtement à u = 0,5
      pos.push(p.x + Math.sin(a) * R, y, p.z + Math.cos(a) * R); uv.push(k / SEG, r / ROWS);
      if (lo) { si.push(iH, iS, 0, 0); sw.push(1 - t, t, 0, 0); } else { si.push(iS, iC, 0, 0); sw.push(1 - t, t, 0, 0); }
    }
  }
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < SEG; k++) { const a = r * (SEG + 1) + k, b = a + SEG + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).applyMatrix4(_m.copy(J.skinned.bindMatrix).invert());
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ map, color, roughness: rough, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false;
  J.skinned.parent.add(m); m.position.copy(J.skinned.position); m.quaternion.copy(J.skinned.quaternion); m.scale.copy(J.skinned.scale);
  m.bind(sk, J.skinned.bindMatrix);
  return m;
}
