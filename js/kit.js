// Kit : fusionne des centaines de pièces (arbres, maisons, véhicules) en quelques maillages
// à couleurs de sommets. Résultat : 1 à 3 appels de dessin par segment de décor au lieu de milliers.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { tileUV } from './leaves.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();

// Bruit déterministe (fonction de la position → pas de fissures entre faces)
function hash3(x, y, z) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const f = (t) => t * t * (3 - 2 * t), u = f(xf), v = f(yf), w = f(zf);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
    l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w);
}

function strip(g, keepUV) {
  let n = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && !(keepUV && k === 'uv')) n.deleteAttribute(k);
  if (!n.attributes.normal) n.computeVertexNormals();
  return n;
}

export class Kit {
  constructor() { this.buckets = {}; }
  // opts: x,y,z, rx,ry,rz, sx,sy,sz (ou s), color, ao (0-1 assombrissement vers le bas), vary, m (matrice parente), mat ('matte'|'gloss'|'glow'), stripe:[c1,c2], stripeN
  // feuillage : tile (vignette de l'atlas) → seau 'leaf' avec UV ; quat : orientation ; nc : centre pour des normales « en boule »
  add(geo, o = {}) {
    const leafy = o.tile !== undefined;
    const g = strip(geo, leafy);
    const s = o.s ?? 1;
    if (o.quat) _q.copy(o.quat); else _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ'));
    _m.compose(_p.set(o.x || 0, o.y || 0, o.z || 0), _q, _s.set(o.sx ?? s, o.sy ?? s, o.sz ?? s));
    if (o.m) _m.premultiply(o.m);
    g.applyMatrix4(_m);
    if (leafy) {
      const t = tileUV(o.tile), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, t.u0 + uv.getX(i) * (t.u1 - t.u0), t.v0 + uv.getY(i) * (t.v1 - t.v0));
      if (o.nc) { const p = g.attributes.position, nn = g.attributes.normal;
        for (let i = 0; i < p.count; i++) { _p.set(p.getX(i) - o.nc[0], (p.getY(i) - o.nc[1]) * 1.3 + .6, p.getZ(i) - o.nc[2]).normalize(); nn.setXYZ(i, _p.x, _p.y, _p.z); } }
    }
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
    let y0 = Infinity, y1 = -Infinity;
    if (o.ao) for (let i = 0; i < n; i++) { const y = pos.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
    _c.set(o.color ?? 0xffffff);
    const vary = o.vary ?? 0.06;
    const stripe = o.stripe ? o.stripe.map(c => new THREE.Color(c)) : null, sn = o.stripeN || 2;
    for (let t = 0; t < n; t += 3) {
      const base = stripe ? stripe[Math.floor(t / 3 / sn) % stripe.length] : _c;
      const jit = 1 + (Math.random() - 0.5) * vary * 2;
      for (let k = 0; k < 3; k++) {
        const i = t + k;
        let f = jit;
        if (o.ao) f *= 1 - o.ao * (1 - (pos.getY(i) - y0) / Math.max(1e-3, y1 - y0));
        col[i * 3] = base.r * f; col[i * 3 + 1] = base.g * f; col[i * 3 + 2] = base.b * f;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // filet de sécurité pour les pièces posées directement (hors constructeurs de props.js) : pièce retirée si elle est sur une autre chaussée
    if (this.guard && !this._inP && this.guard({ geos: [g], models: [], objects: [] })) { g.dispose(); this.culledRaw = (this.culledRaw || 0) + 1; return this; }
    const b = leafy ? 'leaf' : (o.mat || 'matte');
    (this.buckets[b] ||= []).push(g);
    return this;
  }
  // Repère / annulation : permet de retirer d'un bloc tout ce qu'un constructeur de décor vient d'ajouter
  mark() { const b = {}; for (const [n, l] of Object.entries(this.buckets)) b[n] = l.length; return { b, m: this.models?.length || 0, o: this.objects?.length || 0 }; }
  added(mk) { const g = []; for (const [n, l] of Object.entries(this.buckets)) for (let i = mk.b[n] || 0; i < l.length; i++) g.push(l[i]); return { geos: g, models: this.models ? this.models.slice(mk.m) : [], objects: this.objects ? this.objects.slice(mk.o) : [] }; }
  rollback(mk) {
    for (const [n, l] of Object.entries(this.buckets)) { const keep = mk.b[n] || 0; l.splice(keep).forEach(g => g.dispose()); }
    if (this.models) this.models.length = mk.m;
    if (this.objects) this.objects.length = mk.o;
  }
  build(mats, { cast = false, receive = true } = {}) {
    const grp = new THREE.Group();
    for (const [k, list] of Object.entries(this.buckets)) {
      if (!list.length) continue;
      const geo = mergeGeometries(list, false);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mats[k]);
      mesh.castShadow = cast; mesh.receiveShadow = receive;
      grp.add(mesh);
      list.forEach(g => g.dispose());
    }
    this.buckets = {};
    return grp;
  }
  // fusionne en une seule géométrie (pour objets réutilisés : véhicules, obstacles)
  geometries() {
    const out = {};
    for (const [k, list] of Object.entries(this.buckets)) if (list.length) { out[k] = mergeGeometries(list, false); out[k].computeBoundingSphere(); list.forEach(g => g.dispose()); }
    this.buckets = {};
    return out;
  }
}

// Enveloppe les constructeurs de props.js : si le kit a un garde (k.guard) et que l'objet construit
// empiète sur la chaussée d'un autre tronçon, l'objet entier est retiré (arbre traversé sans effet, etc.)
export function guarded(P) {
  return new Proxy(P, { get(t, name) {
    const f = t[name]; if (typeof f !== 'function') return f;
    return (k, ...a) => {
      if (!(k instanceof Kit) || !k.guard) return f(k, ...a);
      const mk = k.mark(); k._inP = (k._inP || 0) + 1; let r; try { r = f(k, ...a); } finally { k._inP--; }
      if (k.guard(k.added(mk))) { k.rollback(mk); k.culled = (k.culled || 0) + 1; return null; }
      return r;
    };
  } });
}

// ---------- Formes de base partagées ----------
export const SH = {};
export function initShapes(q) { // q : niveau de détail 0 (low) .. 2 (ultra)
  const d = q >= 2 ? 3 : q >= 1 ? 2 : 1;
  SH.box = new THREE.BoxGeometry(1, 1, 1);
  SH.rbox = roundedBox(1, 1, 1, 0.12, q >= 1 ? 2 : 1);
  SH.cyl = new THREE.CylinderGeometry(1, 1, 1, q >= 1 ? 14 : 8);
  SH.cyl6 = new THREE.CylinderGeometry(1, 1, 1, 6);
  SH.trunk = taperTrunk(q);
  SH.cone = new THREE.ConeGeometry(1, 1, q >= 1 ? 12 : 7);
  SH.sph = new THREE.SphereGeometry(1, q >= 1 ? 16 : 10, q >= 1 ? 12 : 7);
  SH.hemi = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  SH.torus = new THREE.TorusGeometry(1, 0.18, 8, 20);
  SH.plane = new THREE.PlaneGeometry(1, 1);
  SH.blobs = [];
  for (let i = 0; i < 6; i++) SH.blobs.push(blob(d, i * 3.7 + 1, 0.28));
  SH.rock = blob(Math.max(1, d - 1), 9.1, 0.35);
  SH.core = blob(q >= 1 ? 1 : 0, 5.5, 0.25); // cœur de couronne, caché par les cartes de feuillage : 80 faces en Moyenne et Ultra (à 20, il paraît anguleux en paysage), 20 en Basse (18 à 34 % de triangles en moins)
  SH.frond = frond(q >= 1 ? 10 : 5, 0.55, 1.0);
  SH.banana = frond(q >= 1 ? 8 : 4, 1.0, 0.45);
  SH.fern = frond(q >= 1 ? 6 : 3, 0.35, 0.7);
  SH.card = new THREE.PlaneGeometry(1, 1);
  SH.bent = bentCard(q >= 1 ? 6 : 3, .55);   // palme / feuille de bananier : base à l'origine, vers -z
  SH.bentHi = bentCard(q >= 1 ? 6 : 3, .9);
  SH.wheel = new THREE.CylinderGeometry(1, 1, 1, q >= 1 ? 16 : 10).rotateZ(Math.PI / 2);
}

function roundedBox(w, h, dd, r, seg) {
  // boîte arrondie : sphère déformée vers un cube (léger, sans dépendance)
  const g = new THREE.BoxGeometry(w, h, dd, seg * 2 + 2, seg * 2 + 2, seg * 2 + 2);
  const p = g.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3(w / 2 - r, h / 2 - r, dd / 2 - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = new THREE.Vector3(Math.max(-inner.x, Math.min(inner.x, v.x)), Math.max(-inner.y, Math.min(inner.y, v.y)), Math.max(-inner.z, Math.min(inner.z, v.z)));
    const dlt = v.clone().sub(c); if (dlt.lengthSq() > 0) dlt.setLength(r);
    v.copy(c).add(dlt); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
function taperTrunk(q) {
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(0.5 * (1 - t * 0.45) + (t < 0.12 ? (0.12 - t) * 2.2 : 0), t - 0.5)); }
  const g = new THREE.LatheGeometry(pts, q >= 1 ? 10 : 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + (noise3(x * 4, y * 3, z * 4) - .5) * .25; p.setXYZ(i, x * n, y, z * n); }
  g.computeVertexNormals();
  return g;
}
function blob(detail, seed, amp) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise3(v.x * 1.7 + seed, v.y * 1.7, v.z * 1.7 - seed) * 0.7 + noise3(v.x * 4 + seed, v.y * 4, v.z * 4) * 0.3;
    v.multiplyScalar(1 + (n - 0.5) * amp * 2);
    if (v.y < -0.3) v.y = -0.3 + (v.y + 0.3) * 0.5; // dessous aplati comme une vraie couronne
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
// Feuille/palme : ruban effilé, courbé vers le bas, plié en V le long de la nervure
function frond(seg, width, droop) {
  const g = new THREE.PlaneGeometry(1, 1, 2, seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = p.getY(i) + 0.5;
    const wdt = width * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (0.35 + 0.65 * (1 - t * 0.6));
    const xx = x * wdt;
    p.setXYZ(i, xx, -droop * t * t + Math.abs(xx) * 0.35 + t * 0.25, -t);
  }
  g.computeVertexNormals();
  return g;
}

// carte de feuillage courbée : base à l'origine, s'étend vers -z en retombant (UV v : base 0 → pointe 1)
function bentCard(seg, droop) {
  const g = new THREE.PlaneGeometry(1, 1, 2, seg), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = p.getY(i) + .5; p.setXYZ(i, x, -droop * t * t + t * .35 + Math.abs(x) * .18, -t); }
  g.computeVertexNormals();
  return g;
}
