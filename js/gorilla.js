// Gorille des plaines de l'Ouest (procédural) : se déplace à quatre pattes en appui sur les phalanges.
// Le mâle dominant (« dos argenté ») porte une selle grise sur le dos. Création du jeu, formes simplifiées.
import * as THREE from 'three';

const FUR = new THREE.MeshStandardMaterial({ color: 0x1c1a1a, roughness: 1 });
const SKIN = new THREE.MeshStandardMaterial({ color: 0x232020, roughness: .6 });
const SILVER = new THREE.MeshStandardMaterial({ color: 0x8a8884, roughness: 1 });
const EYE = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: .3 });
const SPH = new THREE.SphereGeometry(1, 16, 12), CYL = new THREE.CylinderGeometry(1, .8, 1, 10);

function part(geo, mat, parent, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m;
}
// membre : pivot à l'épaule ou à la hanche, segment supérieur puis inférieur
function limb(parent, x, y, z, up, low, r) {
  const a = new THREE.Group(); a.position.set(x, y, z); parent.add(a);
  part(CYL, FUR, a, 0, -up / 2, 0, r, up, r);
  const b = new THREE.Group(); b.position.y = -up; a.add(b);
  part(CYL, FUR, b, 0, -low / 2, 0, r * .85, low, r * .85);
  part(SPH, SKIN, b, 0, -low, .02, r * .95, r * .6, r * 1.2); // main ou pied
  return { a, b };
}

export class Gorilla {
  constructor(silverback = false, scale = 1) {
    this.root = new THREE.Group(); this.root.scale.setScalar(scale);
    const body = this.body = new THREE.Group(); body.position.y = .95; this.root.add(body);
    // tronc massif incliné vers l'avant (épaules plus hautes que les hanches)
    part(SPH, FUR, body, 0, .08, -.1, .42, .44, .62, -.25);
    part(SPH, FUR, body, 0, .22, -.42, .44, .42, .38); // épaules
    if (silverback) part(SPH, SILVER, body, 0, .3, .02, .36, .2, .46, -.25);
    // tête : crête sagittale, visage sombre, arcades marquées
    const head = this.head = new THREE.Group(); head.position.set(0, .38, -.78); body.add(head);
    part(SPH, FUR, head, 0, .02, 0, .2, .21, .2);
    part(SPH, FUR, head, 0, .2, .04, .08, .12, .16); // crête
    part(SPH, SKIN, head, 0, -.03, -.15, .15, .14, .09);
    part(SPH, SKIN, head, 0, .05, -.16, .16, .04, .07); // arcades
    for (const s of [-1, 1]) part(SPH, EYE, head, s * .06, .01, -.215, .018, .018, .01);
    part(SPH, SKIN, head, 0, -.1, -.2, .09, .06, .06); // museau
    // bras longs (appui sur les phalanges), jambes courtes
    this.arms = [-1, 1].map(s => limb(body, s * .38, .2, -.48, .5, .48, .11));
    this.legs = [-1, 1].map(s => limb(body, s * .26, -.05, .3, .38, .36, .12));
    this.t = Math.random() * 6;
  }
  // allure : galop à quatre pattes, cadence liée à la vitesse ; « watch » : assis, il observe
  update(dt, speed, watch = false) {
    this.t += dt * (3.2 + speed * .32);
    const t = this.t, sw = Math.min(1, speed / 6);
    if (watch) {
      this.body.rotation.x = THREE.MathUtils.lerp(this.body.rotation.x, -.7, Math.min(1, dt * 4));
      this.body.position.y = THREE.MathUtils.lerp(this.body.position.y, 1.05, Math.min(1, dt * 4));
      this.arms.forEach((l, i) => { l.a.rotation.x = .5 + Math.sin(this.t * 2 + i) * .05; l.b.rotation.x = -.6; });
      this.legs.forEach(l => { l.a.rotation.x = -1.2; l.b.rotation.x = 1.4; });
      this.head.rotation.x = .6;
      return;
    }
    this.body.rotation.x = Math.sin(t * 2) * .06 * sw; this.head.rotation.x = -Math.sin(t * 2) * .05;
    this.body.position.y = .95 + Math.abs(Math.sin(t)) * .1 * sw;
    this.arms.forEach((l, i) => { const p = t + i * .5; l.a.rotation.x = Math.sin(p) * .7 * sw; l.b.rotation.x = -Math.max(0, Math.sin(p + 1)) * .5 * sw; });
    this.legs.forEach((l, i) => { const p = t + Math.PI + i * .5; l.a.rotation.x = Math.sin(p) * .6 * sw; l.b.rotation.x = Math.max(0, Math.sin(p - 1)) * .6 * sw; });
  }
}
