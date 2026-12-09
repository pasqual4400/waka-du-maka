// Ciel, particules (poussière, éclaboussures, étincelles, feuilles), pluie et oiseaux.
import * as THREE from 'three';
import { getTex } from './textures.js';

export class Sky {
  constructor(scene) {
    this.u = { top: { value: new THREE.Color(0x3f8fd8) }, bot: { value: new THREE.Color(0xcfe7f2) }, sunDir: { value: new THREE.Vector3(0, .5, -1).normalize() }, sunCol: { value: new THREE.Color(0xfff2d0) },
      time: { value: 0 }, cover: { value: .45 }, cloudDark: { value: new THREE.Color(0x9aa6b4) } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      // dégradé + soleil + nuages cumulus procéduraux (bruit fractal), plus denses quand il pleut
      fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float time; uniform float cover; uniform vec3 cloudDark; varying vec3 vD;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float v = 0.0, a = .5; for (int i = 0; i < 5; i++){ v += a * n2(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
        void main(){ vec3 d = normalize(vD); float h = clamp(d.y*1.6+0.08,0.0,1.0); vec3 c = mix(bot, top, pow(h,0.7));
          float s = max(dot(d, normalize(sunDir)),0.0);
          c += sunCol * (pow(s,600.0)*2.5 + pow(s,12.0)*0.35);
          if (d.y > 0.0) {
            vec2 uv = d.xz / (d.y + .12) * .9 + vec2(time * .006, time * .002);
            float f = fbm(uv), m = smoothstep(1.0 - cover - .05, 1.0 - cover + .28, f) * smoothstep(0.0, .18, d.y);
            float lit = clamp(fbm(uv + normalize(sunDir).xz * .08) - f + .55, 0.0, 1.0);
            vec3 cc = mix(cloudDark, vec3(1.0, .99, .96), lit) + sunCol * pow(s, 6.0) * .35;
            c = mix(c, cc, m * .92);
          }
          gl_FragColor = vec4(c,1.0); }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), mat);
    this.mesh.renderOrder = -1; scene.add(this.mesh);
    // collines lointaines dans la brume (deux rideaux), suivent la caméra comme le ciel
    this.hills = new THREE.Group(); this.hillMats = [];
    // trois rideaux : collines lointaines, puis deux lisières de forêt dont le bord est découpé en couronnes d'arbres
    [[250, 30, .78, 1], [330, 34, .55, 1], [420, 46, .3, 0]].forEach(([rad, amp, k, crowns], j) => {
      const N = crowns ? 720 : 160, pos = [], idx = [];
      const crown = (a) => { if (!crowns) return 0; const u = a * 140 + j * 3.1, c = Math.abs(Math.sin(u)) ** .6, big = Math.abs(Math.sin(a * 37 + j)) ** 3; return 5 * c + 9 * big * c; };
      for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, hh = amp * (.35 + .65 * Math.abs(Math.sin(a * 3 + j) * .5 + Math.sin(a * 7.3 + j * 2) * .3 + Math.sin(a * 17 + j) * .2)) * (crowns ? .7 : 1) + crown(a);
        pos.push(Math.cos(a) * rad, -20, Math.sin(a) * rad, Math.cos(a) * rad, hh, Math.sin(a) * rad); if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = new THREE.MeshBasicMaterial({ color: 0x5a7a60, fog: false, side: THREE.DoubleSide, depthWrite: false }); m.userData.k = k;
      const mesh = new THREE.Mesh(g, m); mesh.renderOrder = -.99 - j * .005; this.hills.add(mesh); this.hillMats.push(m);
    });
    this.hills.renderOrder = -1; scene.add(this.hills);
  }
  update(t, camPos, fogCol) {
    this.u.time.value = t; this.mesh.position.copy(camPos); this.hills.position.set(camPos.x, 0, camPos.z);
    for (const m of this.hillMats) m.color.setRGB(.12, .26, .16).lerp(fogCol, 1 - m.userData.k);
  }
}

export class Particles {
  constructor(scene, max = 600) {
    this.max = max; this.n = 0;
    this.p = []; for (let i = 0; i < max; i++) this.p.push({ life: 0 });
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('col', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: getTex('spark') }, scale: { value: 400 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 col; attribute float size; uniform float scale; varying vec4 vC; void main(){ vC = col; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = size*scale/max(0.1,-mv.z); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a*t.a); if(gl_FragColor.a<0.01) discard; }',
    });
    this.mat = mat;
    this.pts = new THREE.Points(g, mat); this.pts.frustumCulled = false; scene.add(this.pts);
    this.c = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, life, size, color, grav = 0, drag = 0, alpha = 1, wobble = 0) {
    let p = this.p.find(q => q.life <= 0); if (!p) p = this.p[(Math.random() * this.max) | 0];
    this.c.set(color);
    Object.assign(p, { x, y, z, vx, vy, vz, life, max: life, size, r: this.c.r, g: this.c.g, b: this.c.b, grav, drag, alpha, wobble, ph: Math.random() * 6 });
  }
  burst(x, y, z, n, color, spd = 3, life = .6, size = .25, grav = -6) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(); this.emit(x, y, z, Math.cos(a) * spd * u, spd * (.5 + Math.random()), Math.sin(a) * spd * u, life * (.6 + Math.random() * .6), size * (.6 + Math.random() * .8), color, grav, 1.5); }
  }
  update(dt) {
    let k = 0;
    for (const p of this.p) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += p.grav * dt; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vz *= d;
      p.x += (p.vx + (p.wobble ? Math.sin(p.ph + p.life * 5) * p.wobble : 0)) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.life <= 0) continue;
      const f = p.life / p.max;
      this.pos[k * 3] = p.x; this.pos[k * 3 + 1] = p.y; this.pos[k * 3 + 2] = p.z;
      this.col[k * 4] = p.r; this.col[k * 4 + 1] = p.g; this.col[k * 4 + 2] = p.b; this.col[k * 4 + 3] = p.alpha * Math.min(1, f * 2.5);
      this.size[k] = p.size; k++;
    }
    const g = this.pts.geometry; g.setDrawRange(0, k);
    g.attributes.position.needsUpdate = g.attributes.col.needsUpdate = g.attributes.size.needsUpdate = true;
  }
}

export class Rain {
  constructor(scene) {
    const n = 900; this.n = n;
    const pos = new Float32Array(n * 6); this.v = [];
    for (let i = 0; i < n; i++) this.v.push([Math.random() * 60 - 30, Math.random() * 25, Math.random() * 60 - 30]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcfe0f0, transparent: true, opacity: .45 }));
    this.lines.frustumCulled = false; this.lines.visible = false; scene.add(this.lines);
  }
  update(dt, cx, cy, cz, on) {
    this.lines.visible = on; if (!on) return;
    const a = this.lines.geometry.attributes.position, p = a.array;
    for (let i = 0; i < this.n; i++) {
      const d = this.v[i]; d[1] -= dt * 28; if (d[1] < -2) { d[1] = 22 + Math.random() * 4; d[0] = Math.random() * 60 - 30; d[2] = Math.random() * 60 - 30; }
      const x = cx + d[0], y = cy + d[1] - 4, z = cz + d[2];
      p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x + .1; p[i * 6 + 4] = y - .9; p[i * 6 + 5] = z;
    }
    a.needsUpdate = true;
  }
}

export class Birds {
  constructor(scene) {
    this.list = [];
    const mat = new THREE.MeshLambertMaterial({ color: 0x2a2a2a, side: THREE.DoubleSide });
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -.25, 0, 0, .25, .9, 0, 0]), 3)); wing.computeVertexNormals();
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group(), w1 = new THREE.Mesh(wing, mat), w2 = new THREE.Mesh(wing, mat); w2.scale.x = -1;
      const body = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 4), mat); body.scale.z = 2.5; g.add(w1, w2, body);
      scene.add(g); this.list.push({ g, w1, w2, a: Math.random() * 6, r: 15 + Math.random() * 25, h: 14 + Math.random() * 12, sp: .2 + Math.random() * .25, ox: Math.random() * 20 - 10, oz: Math.random() * 20 - 10 });
    }
  }
  update(dt, t, cx, cz, color) {
    for (const b of this.list) {
      b.a += b.sp * dt;
      const x = cx + b.ox + Math.cos(b.a) * b.r, z = cz + b.oz - 40 + Math.sin(b.a) * b.r;
      b.g.position.set(x, b.h + Math.sin(t + b.a * 3) * 1.5, z);
      b.g.rotation.y = -b.a;
      const f = Math.sin(t * 9 + b.a * 10) * .7; b.w1.rotation.z = f; b.w2.rotation.z = -f;
    }
    void color;
  }
}
