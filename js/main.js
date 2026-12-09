// LA WAKA DU MAKA — boucle de jeu, commandes, caméra, séquence d'ouverture, progression et interface.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { initShapes } from './kit.js';
import { clearProtos, setFoliageDetail } from './props.js';
import { leafAtlas } from './leaves.js';
import { World, LANE, HALF, DAPPLE, DAPPLE_T } from './world.js';
import { Hero } from './hero.js';
import { Gorilla } from './gorilla.js';
import { Sky, Particles, Rain, Birds } from './fx.js';
import { Sound } from './audio.js';
import { CHAPTERS, TREASURES, TREASURE_ORDER, DAILY_POOL, MISSIONS, OUTFITS, UPGRADES, AMBIANCES, LAST, TOUR, FOOD, MUSIC_FILE, CHARACTERS } from './data.js';
import { t, setLang, LANG } from './i18n.js';
import { getTex } from './textures.js';
import { loadModels, setModelQ, stats as modelStats } from './assets.js';
import { COURSES, fmtTime, cleanName, addLocal, renameLocal, bestLocal, pushShared, readShared, sharedNow } from './ranking.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const fmt = (n) => Math.floor(n).toLocaleString(LANG === 'fr' ? 'fr-FR' : 'en-US');
const fmt1 = (n) => (Math.round(n * 10) / 10).toLocaleString(LANG === 'fr' ? 'fr-FR' : 'en-US');
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Sauvegarde ----------
const KEY = 'waka_du_maka_v2';
const DEF = () => ({ bank: 0, best: 0, unlocked: 0, done: [], treasures: [], sv: 3, stats: { totalCoins: 0, totalDist: 0, totalDodged: 0, chaptersDone: 0, bscSeen: 0, treasureCount: 0, trainingDone: 0 }, claimed: {}, daily: { date: '', ids: [], prog: {}, claimed: {} }, outfit: 'trad', owned: ['trad', 'aventure'], tv: 4, times: {}, player: '', up: { magnet: 0, shield: 0, sprint: 0 }, rank: [], chBest: {}, set: { lang: (navigator.language || 'fr').startsWith('en') ? 'en' : 'fr', quality: 'auto', music: true, sfx: true, shake: true, fps: false } });
let S = DEF();
try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && !raw.sv) { // v3 : le chapitre 0 (entraînement) décale les numéros
    raw.done = (raw.done || []).map(i => i + 1); raw.unlocked = Math.min(LAST, (raw.unlocked || 0) + 1);
    const cb = {}; for (const [kk, v] of Object.entries(raw.chBest || {})) cb[kk === 'endless' ? kk : String(+kk + 1)] = v; raw.chBest = cb;
    raw.rank = (raw.rank || []).map(r => ({ ...r, c: r.c === 'E' ? 'E' : r.c + 1 })); raw.sv = 3; }
  if (raw) { const d = DEF(); S = { ...d, ...raw, stats: { ...d.stats, ...raw.stats }, set: { ...d.set, ...raw.set }, up: { ...d.up, ...raw.up }, daily: { ...d.daily, ...raw.daily } }; } } catch (e) { /* stockage indisponible */ }
if (!S.tv) { S.tv = 4; S.outfit = 'trad'; if (!S.owned.includes('trad')) S.owned.unshift('trad'); if (S.char === 'junior') S.char = 'asafor'; } // v4 : tenue traditionnelle par défaut, Junior remplacé par Asafor
if (!S.stats.tutDone && (S.stats.totalDist > 3000 || S.done.length > 1)) S.stats.tutDone = 1; // joueurs déjà aguerris : pas de prise en main
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignoré */ } };
if (location.hash === '#dev') S.unlocked = LAST;
setLang(S.set.lang);
function today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function rollDaily() {
  if (S.daily.date === today()) return;
  let h = 0; for (const c of today()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const ids = []; const pool = DAILY_POOL.map(d => d.id);
  for (let guard = 0; ids.length < 3 && guard < 200; guard++) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const id = pool[(h >>> 16) % pool.length]; if (!ids.includes(id)) ids.push(id); }
  for (const id of pool) if (ids.length < 3 && !ids.includes(id)) ids.push(id);
  S.daily = { date: today(), ids, prog: {}, claimed: {} }; save();
}
rollDaily();

// ---------- Rendu ----------
const qIndex = () => S.set.quality === 'low' ? 0 : S.set.quality === 'ultra' ? 2 : S.set.quality === 'medium' ? 1 : (S.set.autoQ ?? (matchMedia('(pointer:coarse)').matches ? 1 : 2)); // autoQ : niveau abaissé par le mode Auto quand l'appareil peine
let Q = qIndex();
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: Q > 0, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = Q >= 1; renderer.shadowMap.type = Q >= 2 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
let maxPR = [1, 1.5, 2][Q], PR = Math.min(devicePixelRatio, maxPR);
renderer.setPixelRatio(PR);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, .1, 600);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environmentIntensity = .55;
scene.fog = new THREE.Fog(0xc8dfe6, 50, 210);
const hemi = new THREE.HemisphereLight(0xd8ecff, 0x6a5a38, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4dc, 2.6); scene.add(sun); scene.add(sun.target);
sun.castShadow = Q >= 1; sun.shadow.mapSize.setScalar(Q >= 2 ? 2048 : 1024);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
const sky = new Sky(scene), fx = new Particles(scene, 700), rain = new Rain(scene), birds = new Birds(scene);
// Éclairage d'environnement calculé à partir du ciel de l'ambiance (reflets bleutés, flaques qui reflètent les nuages)
const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.mesh.geometry, sky.mesh.material));
let envRT = null;
function bakeEnv(a) {
  const u = sky.u, keep = [u.top.value.clone(), u.bot.value.clone(), u.sunCol.value.clone(), u.sunDir.value.clone(), u.cover.value];
  u.top.value.set(a.sky[0]); u.bot.value.set(a.sky[1]); u.sunCol.value.set(a.sun); u.sunDir.value.set(...a.sunPos).normalize(); u.cover.value = a.cover ?? .45;
  const rt = pmrem.fromScene(envScene, 0, .1, 1000); if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture;
  u.top.value.copy(keep[0]); u.bot.value.copy(keep[1]); u.sunCol.value.copy(keep[2]); u.sunDir.value.copy(keep[3]); u.cover.value = keep[4];
}
// Post-traitement (qualités Moyenne et Ultra) : étalonnage chaud, saturation, vignette ; halo lumineux en Ultra
let composer = null, bloom = null;
const GradeShader = { uniforms: { tDiffuse: { value: null }, sat: { value: 1.2 }, warm: { value: new THREE.Vector3(1.04, 1.0, .95) }, vig: { value: .32 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat; uniform vec3 warm; uniform float vig; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(.2126, .7152, .0722));
      c.rgb = pow(max(mix(vec3(l), c.rgb, sat), 0.0), vec3(1.06)) * warm * 1.05;
      vec2 d = vUv - .5; c.rgb *= 1.0 - vig * smoothstep(.25, .85, dot(d, d) * 2.2);
      gl_FragColor = c; }` };
function setupPost() {
  if (composer) { composer.dispose(); composer = null; bloom = null; }
  if (Q < 1) return;
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  if (Q >= 2) { bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .32, .55, .92); composer.addPass(bloom); }
  composer.addPass(new ShaderPass(GradeShader));
  composer.addPass(new OutputPass());
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); } }
setupPost();
addEventListener('resize', resize); resize();

const mats = {};
function makeMats() {
  const low = Q === 0;
  mats.matte = low ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: THREE.DoubleSide });
  mats.gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .25 });
  mats.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  mats.mirror = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .03, metalness: .35, envMapIntensity: 1.7 }); // flaques
  const lt = leafAtlas(Q), lo = { vertexColors: true, map: lt, alphaTest: .42, side: THREE.DoubleSide };
  mats.leaf = low ? new THREE.MeshLambertMaterial(lo) : new THREE.MeshStandardMaterial({ ...lo, roughness: .72, metalness: 0, alphaToCoverage: true });
  // vent léger dans le feuillage (sommets décalés selon la hauteur et la position)
  mats.leaf.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = windU;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wpw = modelMatrix * vec4(transformed, 1.0); float hw = clamp(wpw.y - .6, 0.0, 6.0) * .03;
      transformed.x += sin(uWind * 1.7 + wpw.x * .35 + wpw.z * .27) * hw; transformed.z += cos(uWind * 1.3 + wpw.x * .21 + wpw.z * .33) * hw * .8;`);
  };
  mats.paint = new THREE.MeshStandardMaterial({ color: 0x8a9096, roughness: .5, metalness: .4 });
  mats.post = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: .4, metalness: .6 });
}
const windU = { value: 0 };
initShapes(Q); setFoliageDetail(Q); makeMats();
const world = new World(scene, mats, Q);
const hero = new Hero(); scene.add(hero.root);
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: getTex('blob'), transparent: true, depthWrite: false }));
scene.add(blob);
// Effets visibles des bonus autour du coureur : anneaux dorés (aimant), bulle (masque), halo vert aux pieds (sandales à ressort)
const fresnel = (col) => new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(col) }, uO: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 uC; uniform float uO; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.0); gl_FragColor = vec4(uC, (f * .8 + .05) * uO); }' });
const glowMat = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
const aura = { shield: new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 18), fresnel(0xf6c21c)), magnet: new THREE.Group(), jump: new THREE.Mesh(new THREE.TorusGeometry(.55, .06, 8, 32).rotateX(Math.PI / 2), glowMat(0x7ad04a, .8)) };
for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.75 + i * .12, .03, 8, 40), glowMat(0xffd24a, .55)); r.rotation.x = Math.PI / 2 + (i ? .28 : -.28); aura.magnet.add(r); }
for (const m of Object.values(aura)) { m.visible = false; m.renderOrder = 5; scene.add(m); }
let auraHit = 0;
function updateAura(dt, now) {
  const on = (T) => T > 0 && !st.dead && (T > 2 || Math.sin(now * .025) > 0); // clignote les 2 dernières secondes
  auraHit = Math.max(0, auraHit - dt);
  aura.shield.visible = on(st.shieldT); aura.shield.position.set(pw.x, pw.y + 1, pw.z); aura.shield.scale.setScalar(1 + Math.sin(now * .006) * .03 + auraHit * .5); aura.shield.material.uniforms.uO.value = .75 + auraHit * 3;
  aura.magnet.visible = on(st.magnetT); aura.magnet.position.set(pw.x, pw.y + 1.05, pw.z); aura.magnet.rotation.y += dt * 4;
  aura.jump.visible = on(st.jumpT); aura.jump.position.set(pw.x, pw.y + .08, pw.z); aura.jump.scale.setScalar(1 + Math.sin(now * .012) * .12);
  if (st.jumpT > 0 && Q > 0 && Math.random() < dt * 18) fx.emit(pw.x + (Math.random() - .5) * .6, pw.y + .1, pw.z + (Math.random() - .5) * .6, 0, 1.2, 0, .5, .08, 0x9aea6a, 0, 0, .9);
}
hero.setOutfit(OUTFITS.find(o => o.id === S.outfit) || OUTFITS[0]);
const CHAR = () => CHARACTERS.find(c => c.id === S.char) || CHARACTERS[0];
hero.setCharacter(CHAR());
const snd = new Sound(); snd.setMusic(S.set.music); snd.setSfx(S.set.sfx);
// « Ma musique » : fichier audio choisi par le joueur, gardé dans le navigateur (IndexedDB), jamais envoyé ni publié
const idb = (mode, fn) => new Promise((res, rej) => { try { const r = indexedDB.open('waka_music', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => rej(r.error);
  r.onsuccess = () => { const tx = r.result.transaction('f', mode), q = fn(tx.objectStore('f')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }; } catch (e) { rej(e); } });
let tracks = {}, trackUrl = null, trackFor = null; // un fichier par personnage ('*' : ancien fichier commun à tous)
const myTrack0 = () => tracks[S.char] || tracks['*'] || null;
function applyTrack() {
  if (trackUrl) { URL.revokeObjectURL(trackUrl); trackUrl = null; }
  const tr = myTrack0(); trackFor = tr;
  if (tr && S.set.myMusic !== false) { trackUrl = URL.createObjectURL(tr.blob); snd.setTrack(trackUrl); }
  else snd.setTrack(MUSIC_FILE || null);
}
Promise.all(['track', ...CHARACTERS.map(c => 'track:' + c.id)].map(k => idb('readonly', st => st.get(k)).catch(() => null))).then(vs => {
  vs.forEach((v, i) => { if (v && v.blob) tracks[i ? CHARACTERS[i - 1].id : '*'] = v; }); applyTrack(); }).catch(() => applyTrack());
// le navigateur n'autorise le son qu'après un geste : la musique démarre au premier appui, dès le menu
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => snd.init(), { capture: true, passive: true });

// ---------- État de la partie ----------
let qaFreeze = false, chaseCam = 0; // tests (?qa) : fige l'intro pendant les captures
let mode = 'boot', run = null, st = null, introT = 0, countT = 0;
const pw = new THREE.Vector3(), camF = new THREE.Vector3(0, 0, -1), fwd = new THREE.Vector3(0, 0, -1), camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let amb = AMBIANCES.jour, shake = 0;
const ambCur = { top: new THREE.Color(), bot: new THREE.Color(), fog: new THREE.Color(), sun: new THREE.Color(), h0: new THREE.Color(), h1: new THREE.Color() };
function setAmbiance(name, instant) {
  const prev = amb; amb = AMBIANCES[name] || AMBIANCES.jour;
  if (prev !== amb || !envRT) bakeEnv(amb);
  if (instant) { ambCur.top.set(amb.sky[0]); ambCur.bot.set(amb.sky[1]); ambCur.fog.set(amb.fog); ambCur.sun.set(amb.sun); ambCur.h0.set(amb.hemi[0]); ambCur.h1.set(amb.hemi[1]); scene.fog.near = amb.fogN; scene.fog.far = amb.fogF; }
}
const _c = new THREE.Color(), _jg = new THREE.Color(0x8fb4b4); // brume bleu-vert sous la canopée (perspective atmosphérique)
const DAP_B = { forest: 1, piste: .95, bridge: .75, plantation: .85, village: .45, road: .5, mine: .4, scierie: .5, town: .25, arrival: .3, bsc: .3, tour: .5 }, DAP_A = { matin: 1, jour: 1, couchant: .8, brume: .45, pluie: .15 };
function applyAmbiance(dt) {
  const k = Math.min(1, dt * .8);
  ambCur.top.lerp(_c.set(amb.sky[0]), k); const jf = ['forest', 'piste', 'bridge', 'plantation'].includes(st && seg()?.kind) ? .32 : 0; ambCur.bot.lerp(_c.set(amb.sky[1]).lerp(_jg, jf * 1.2), k); ambCur.fog.lerp(_c.set(amb.fog).lerp(_jg, jf), k); ambCur.sun.lerp(_c.set(amb.sun), k); ambCur.h0.lerp(_c.set(amb.hemi[0]), k); ambCur.h1.lerp(_c.set(amb.hemi[1]), k);
  sky.u.top.value.copy(ambCur.top); sky.u.bot.value.copy(ambCur.bot); sky.u.sunCol.value.copy(ambCur.sun);
  scene.fog.color.copy(ambCur.fog); scene.fog.near = lerp(scene.fog.near, amb.fogN, k); scene.fog.far = lerp(scene.fog.far, amb.fogF * (Q === 0 ? .7 : 1), k);
  sun.color.copy(ambCur.sun); sun.intensity = lerp(sun.intensity, amb.sunI, k); hemi.color.copy(ambCur.h0); hemi.groundColor.copy(ambCur.h1); hemi.intensity = lerp(hemi.intensity, amb.hemiI, k);
  sky.u.sunDir.value.set(...amb.sunPos).normalize();
  const g0 = st && seg(); DAPPLE.value = lerp(DAPPLE.value, (DAP_B[g0?.kind] ?? .5) * (DAP_A[Object.keys(AMBIANCES).find(n => AMBIANCES[n] === amb)] ?? .8), k); DAPPLE_T.value += dt;
  sky.u.cover.value = lerp(sky.u.cover.value, amb.cover ?? .45, k); sky.u.cloudDark.value.lerp(_c.set(amb.rain ? 0x5a6470 : 0xa8b2c0), k);
}
const X2T = 18, JUMPT = 12; // durées des bonus non améliorables (pièces ×2, sandales à ressort)
const upVal = (id) => { const u = UPGRADES.find(x => x.id === id); return u.base + u.step * (S.up[id] || 0); };

function newState() {
  return { cur: 0, s: 6, lat: 0, lane: 0, y: 0, vy: 0, slideT: 0, slideQ: false, v: 0, dist: 0, score: 0, coins: 0, mult: 1, x2T: 0, magnetT: 0, shieldT: 0, sprintT: 0, jumpT: 0, sprintStored: false,
    lastStumble: -99, slowT: 0, stumbleT: 0, combo: 0, maxCombo: 0, dodged: 0, jumps: 0, slides: 0, turns: 0, powerups: 0, dead: false, deadT: 0, cause: '', pend: null, pendT: 0,
    revives: 0, time: 0, laneDir: 0, laneT: 0, stepIdx: 0, complete: false, completeT: 0, treasures: [], bscToast: false, hints: 0, lastBiome: '', invulnT: 0, chase: null, food: 0, escapes: 0, tut: {}, seen: {}, clock: 0, splits: [], lastChap: -1 };
}
function startRun(chapter, endless = false, full = false) {
  $('score').classList.remove('rec');
  if (full) { chapter = 1; endless = false; }
  snd.init();
  let autoMsg = false;
  if (autoDown && S.set.quality === 'auto' && Q > 0) { S.set.autoQ = Q - 1; save(); autoMsg = true; } autoDown = false; floorN = 0;
  const nq = qIndex();
  if (nq !== Q) { Q = nq; setModelQ(Q); if (!noModels) loadModels(Q); initShapes(Q); setFoliageDetail(Q); clearProtos(); makeMats(); world.q = Q; maxPR = [1, 1.5, 2][Q]; PR = Math.min(devicePixelRatio, maxPR); renderer.setPixelRatio(PR); sun.castShadow = Q >= 1; setupPost(); resize(); }
  if (autoMsg) setTimeout(() => banner(t('autoQ', { q: t(['qLow', 'qMed', 'qUltra'][Q]) }), 4.5), 3200); // après le compte à rebours
  const tDone = new Set(); // trésors déjà trouvés : ils ne réapparaissent pas
  CHAPTERS.forEach((c, i) => { if (!c.treasure || S.treasures.includes(c.treasure)) tDone.add(i); });
  run = { chapter, endless, full, tDone, viaShown: false, letter: nextLetter() };
  world.reset(run);
  st = newState();
  const s0 = world.segs[0];
  st.s = s0.kind === 'bsc' ? s0.gateS : 6;
  setAmbiance(CHAPTERS[chapter].amb, true);
  camF.set(0, 0, -1); fwd.set(0, 0, -1);
  hero.set('idle'); placeHero();
  showOnly(null); $('hud').classList.remove('hide');
  const intro = s0.kind === 'bsc';
  hideChasers(); hidePack();
  if (intro) { mode = 'intro'; introT = 0; $('skip').classList.remove('hide'); }
  else { mode = 'count'; countT = 0; }
  hud(true);
}
function seg() { return world.segs[st.cur]; }
function placeHero() {
  const g = seg();
  pw.set(g.x + g.dx * st.s + g.rx * st.lat, st.y, g.z + g.dz * st.s + g.rz * st.lat);
  hero.root.position.copy(pw); hero.root.rotation.y = Math.atan2(-fwd.x, -fwd.z);
  blob.position.set(pw.x, .03, pw.z); const sc = clamp(1 - st.y * .25, .35, 1); blob.scale.setScalar(sc); blob.visible = st.y > -.5;
}

// ---------- Commandes ----------
// ---------- Prise en main : au tout premier lancement, le jeu se fige devant chaque nouveau geste ----------
let tuto = null; // { need: 'L' | 'R' | 'U' | 'D', kind }
const IS_QA = new URLSearchParams(location.search).has('qa');
function tutoCheck(g) {
  if (tuto || S.stats.tutDone || (IS_QA && !window.__tutoForce) || run.endless || st.dead || st.time < 1 || st.sprintT > 0) return;
  const seen = S.tutoSeen || (S.tutoSeen = {});
  if (!seen.turn && g.turn && st.s > g.L - 13 && st.s < g.L - HALF - 3 && st.pend !== g.turn) return tutoStart(g.turn, 'turn');
  for (const o of g.obs) {
    const ahead = o.s0 - st.s; if (ahead < 6.5 || ahead > 9.5 || o.passed || o.hit) continue;
    if (o.type === 'gap') { if (!seen.U) return tutoStart('U', 'U'); continue; }
    if (!o.lanes || !o.lanes[st.lane + 1]) continue;
    if (o.type === 'low' && !seen.U) return tutoStart('U', 'U');
    if (o.type === 'high' && !seen.D) return tutoStart('D', 'D');
    if (o.type === 'block' && !seen.lane) { const free = [-1, 0, 1].filter(l => !o.lanes[l + 1]).sort((a, b) => Math.abs(a - st.lane) - Math.abs(b - st.lane))[0]; if (free !== undefined) return tutoStart(free < st.lane ? 'L' : 'R', 'lane'); }
  }
}
function tutoStart(need, kind) {
  tuto = { need, kind };
  const touch = matchMedia('(pointer:coarse)').matches;
  const msg = t((touch ? 'tuto_' : 'tutoK_') + need);
  $('tutoT').textContent = kind === 'turn' ? t('tutoTurn') + ' ' + msg.charAt(0).toLowerCase() + msg.slice(1) : msg;
  $('tuto').dataset.dir = need; $('tuto').classList.remove('hide');
}
function tutoEnd(done) {
  if (!tuto) return;
  if (done) { (S.tutoSeen || (S.tutoSeen = {}))[tuto.kind] = 1; if (['lane', 'U', 'D', 'turn'].every(k => S.tutoSeen[k])) { S.stats.tutDone = 1; setTimeout(() => toast(t('tutoDone'), 2.6), 600); } save(); }
  tuto = null; $('tuto').classList.add('hide');
}
function act(a) {
  if (mode !== 'play' || st.dead || st.complete) return;
  if (tuto && a === tuto.need) tutoEnd(true);
  const g = seg();
  if (a === 'L' || a === 'R') {
    if (a === g.turn && st.s > g.L - HALF - 2.2) { doTurn(); return; }
    if (a === g.turn && st.s > g.L - 20) { st.pend = a; st.pendT = .9; return; }
    const nl = clamp(st.lane + (a === 'L' ? -1 : 1), -1, 1);
    if (nl !== st.lane) { st.lane = nl; st.laneDir = a === 'L' ? -1 : 1; st.laneT = .25; snd.play('lane'); }
  } else if (a === 'U') {
    if (st.y <= .02 && st.vy <= 0) { st.vy = st.jumpT > 0 ? 15 : 10.2; st.slideT = 0; st.jumps++; snd.play('jump'); if (st.jumpT > 0) fx.burst(pw.x, .1, pw.z, 14, 0x7ad04a, 3, .5, .25, -3); }
  } else if (a === 'D') {
    if (st.y > .05) { st.vy = Math.min(st.vy, -18); st.slideQ = true; } else { st.slideT = .75; }
    st.slides++; snd.play('slide');
  } else if (a === 'B') useSprint();
}
function useSprint() {
  if (!st.sprintStored || st.sprintT > 0) return; st.sprintStored = false; st.sprintT = upVal('sprint'); snd.play('power'); toast(t('pw_sprint') + ' : ' + t('pd_sprint'), 2.4);
  if (st.chase && st.chase.phase !== 'end') { st.chase.phase = 'end'; st.chase.t = 0; st.escapes++; } // le turbo sème le poursuivant
}
addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === 'Escape' && !$('lb').classList.contains('hide')) { $('lb').classList.add('hide'); return; }
  if ((mode === 'menu') && (k === 'Enter')) { e.preventDefault(); $('bPlay').click(); return; }
  if (k === 'p' || k === 'P' || k === 'Escape') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); return; }
  if (mode === 'intro' && (k === ' ' || k === 'Enter')) { skipIntro(); return; }
  const m = { ArrowLeft: 'L', a: 'L', q: 'L', ArrowRight: 'R', d: 'R', ArrowUp: 'U', w: 'U', z: 'U', ' ': 'U', ArrowDown: 'D', s: 'D', e: 'B', E: 'B' }[k] || { A: 'L', Q: 'L', D: 'R', W: 'U', Z: 'U', S: 'D' }[k];
  if (m && (mode === 'play')) { e.preventDefault(); if (!e.repeat) act(m); }
});
let tx = 0, ty = 0, tdone = true, lastTap = 0;
const cv = $('c');
cv.addEventListener('touchstart', (e) => { const p = e.touches[0]; tx = p.clientX; ty = p.clientY; tdone = false; }, { passive: true });
cv.addEventListener('touchmove', (e) => { if (tdone) return; const p = e.touches[0], dx = p.clientX - tx, dy = p.clientY - ty; if (Math.hypot(dx, dy) > 26) { tdone = true; act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D')); } }, { passive: true });
cv.addEventListener('touchend', () => { if (!tdone) { const n = performance.now(); if (n - lastTap < 320) { act('B'); lastTap = 0; } else lastTap = n; if (mode === 'intro') skipIntro(); } tdone = true; });
// souris : glisser avec le bouton enfoncé (pratique sur ordinateur sans clavier)
let mdown = false, mx = 0, my = 0;
cv.addEventListener('mousedown', (e) => { mdown = true; mx = e.clientX; my = e.clientY; });
addEventListener('mouseup', () => { mdown = false; });
cv.addEventListener('mousemove', (e) => { if (!mdown) return; const dx = e.clientX - mx, dy = e.clientY - my; if (Math.hypot(dx, dy) > 40) { mdown = false; act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D')); } });
cv.addEventListener('dblclick', () => act('B'));
$('bonus').onclick = () => act('B');

// ---------- Logique de course ----------
function doTurn() {
  const g = seg(), ns = world.segs[st.cur + 1];
  const rx = pw.x - ns.x, rz = pw.z - ns.z;
  st.s = rx * ns.dx + rz * ns.dz; st.lat = rx * ns.rx + rz * ns.rz; st.lane = Math.round(clamp(st.lat, -LANE, LANE) / LANE);
  st.cur++; st.pend = null; st.turns++; st.score += 50 * st.mult; snd.play('turn');
  while (st.cur > 1) { world.shift(); st.cur--; }
  world.ensure(st.cur);
  void g;
}
const BIG_BLOCK = new Set(['bus', 'saviem', 'agence', 'grumier', 'touristTrain']);
function laneHit(o, tol) { return o.lanes.some((on, i) => on && Math.abs(st.lat - (i - 1) * LANE) < tol); }
function stumble(o) {
  o.hit = true;
  if (st.sprintT > 0 || st.invulnT > 0 || st.shieldT > 0) { // turbo, masque ou invulnérabilité : l'obstacle est balayé (un animal s'écarte, indemne)
    if (o.mesh && !o.animal) { o.mesh.visible = false; fx.burst(pw.x, .8, pw.z, 16, st.shieldT > 0 ? 0xf6c21c : 0xffffff, 4); }
    if (st.shieldT > 0 && st.sprintT <= 0) { snd.play('lane'); auraHit = .35; }
    return;
  }
  if (st.chase && st.chase.phase !== 'end') { st.chase.d = 1.4; die('caught_' + st.chase.who); return; }
  if (CHAPTERS[seg().chapIdx % CHAPTERS.length]?.training) { if (st.time - st.lastStumble < 6) { die('stumble'); return; } } // entraînement au complexe : règle d'origine
  else if (st.gor && st.gor.phase === 'chase') { st.gor.phase = 'caught'; st.gor.t = 0; die('gorilla'); return; } // 2e faux pas pendant la poursuite : la meute rattrape le coureur
  else startGorillas();
  st.stumbleN = (st.stumbleN || 0) + 1; st.lastStumble = st.time; st.slowT = 1; st.stumbleT = .5; st.combo = 0; shake = .35; snd.play('stumble'); buzz(35);
  flash(.25);
}
function crash(o) {
  o.hit = true; st.crashO = o; // gardé pour les tests
  if (st.sprintT > 0 || st.invulnT > 0) { if (o.mesh) o.mesh.visible = false; fx.burst(pw.x, 1.2, pw.z, 26, 0xffffff, 6); return; }
  if (st.shieldT > 0) { breakShield(); if (o.mesh) o.mesh.visible = false; return; }
  die('rock');
}
function breakShield() { // le masque se brise en sauvant le coureur, puis 2 s d'invulnérabilité
  st.shieldT = 0; st.invulnT = Math.max(st.invulnT, 2); snd.play('power'); buzz(45); toast(t('shieldSaved'), 2); fx.burst(pw.x, 1, pw.z, 30, 0xf6c21c, 5); flash(.15);
}
function die(cause) {
  if (st.dead) return;
  st.dead = true; st.cause = cause; st.deadT = 0; shake = .6; buzz([60, 40, 90]);
  hero.set(cause === 'gap' ? 'fall' : 'crash');
  snd.play(cause === 'gap' ? 'splash' : 'crash'); flash(.45);
  if (cause !== 'gap') st.vy = 3;
}
// frôler un véhicule ou un rocher dans la voie d'à côté rapporte des points (récompense la prise de risque)
function nearMiss(o) {
  let dmin = 9; o.lanes.forEach((on, i) => { if (on) dmin = Math.min(dmin, Math.abs(st.lat - (i - 1) * LANE)); });
  if (dmin < 1.2 || dmin > LANE * 1.25) return;
  const pts = 50 * st.mult; st.score += pts; st.nearN = (st.nearN || 0) + 1; snd.play('near'); buzz(12); floatText(t('near', { n: fmt(pts) }));
  fx.burst(pw.x + fwd.z * (st.lat > 0 ? -1 : 1) * .3, 1.1, pw.z, 6, 0xffffff, 3, .3, .18, 0);
}
function dodge() { st.dodged++; st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo); st.score += 10 * st.combo * st.mult; if (st.combo % 5 === 0) { snd.play('combo', st.combo / 5); floatText(`${t('combo')} ×${st.combo}`); } }

function update(dt) {
  st.time += dt;
  let g = seg();
  const chap = CHAPTERS[g.chapIdx % CHAPTERS.length];
  if (!st.dead && !st.complete) {
    st.clock += dt; // chrono : il ne tourne que pendant la course
    if (run.full && g.chapIdx !== st.lastChap) { if (st.lastChap >= 0) setAmbiance(chap.amb); st.lastChap = g.chapIdx; }
    st.slowT = Math.max(0, st.slowT - dt); st.stumbleT = Math.max(0, st.stumbleT - dt); st.invulnT = Math.max(0, st.invulnT - dt);
    const wasSprint = st.sprintT > 0;
    for (const k of ['x2T', 'magnetT', 'shieldT', 'sprintT', 'jumpT']) st[k] = Math.max(0, st[k] - dt);
    if (wasSprint && st.sprintT <= 0) st.invulnT = Math.max(st.invulnT, 1.5); // sortie du turbo : un court répit
    const prog = run.endless ? 0 : clamp((g.chapCumStart + st.s) / chap.len, 0, 1);
    const base = run.endless ? Math.min(27, 12 + st.dist * .0045) : CHAPTERS[run.chapter].training ? 10 + prog * 2 : Math.min(23.5, 11.5 + ((run.full ? g.chapIdx % CHAPTERS.length : run.chapter) - 1) * .7 + prog * 4); // la vitesse monte doucement au fil du chapitre et d'un chapitre à l'autre
    st.v = lerp(st.v, base * (st.slowT > 0 ? .7 : 1) * (st.sprintT > 0 ? 1.7 : 1), Math.min(1, dt * 3));
    st.s += st.v * dt; st.dist += st.v * dt;
    st.mult = (1 + Math.min(4, Math.floor(st.dist / 500))) * (st.x2T > 0 ? 2 : 1);
    st.score += st.v * dt * st.mult;
    if (st.pendT > 0) { st.pendT -= dt; if (st.pend === g.turn && st.s > g.L - HALF - 2.2) { doTurn(); g = seg(); } }
    if (st.sprintT > 0 && st.s > g.L - HALF - 2.2) { doTurn(); g = seg(); } // en turbo, le virage se prend tout seul
    if (st.s > g.L + HALF - .6) { die('turn'); }
    st.lat = lerp(st.lat, st.lane * LANE, Math.min(1, dt * 13));
    st.laneT -= dt; if (st.laneT <= 0) st.laneDir = 0;
    if (st.slideT > 0) st.slideT -= dt;
    // sauts, ravins
    const overGap = st.sprintT <= 0 && g.obs.some(o => o.type === 'gap' && st.s > o.s0 + .3 && st.s < o.s1 - .3);
    if (overGap && st.y <= .02 && st.vy <= 0 && (st.shieldT > 0 || st.invulnT > 0)) { if (st.invulnT <= 0) breakShield(); st.vy = 11; snd.play('jump'); } // rebond de secours au-dessus du trou
    if (st.y > 0 || st.vy > 0 || overGap) {
      st.vy -= 30 * dt; st.y += st.vy * dt;
      if (st.y <= 0 && !overGap) { if (st.vy < -6) { fx.burst(pw.x, .1, pw.z, 8, dustCol(g), 2, .5, .35, -2); } st.y = 0; st.vy = 0; if (st.slideQ) { st.slideT = .75; st.slideQ = false; } }
      else if (st.y < -.5 && overGap) die('gap');
    }
    // obstacles
    for (const o of g.obs) {
      if (o.type === 'deco' || o.hit) continue;
      if (!o.passed && st.s > o.s1 + .6) { o.passed = true; dodge(); if (o.type === 'block' && st.y < 1.2 && !st.dead) nearMiss(o); continue; }
      if (st.s < o.s0 - .35 || st.s > o.s1 + .35) continue;
      if (o.type === 'low') { if (st.y < .62 && laneHit(o, 1.15)) { if (o.animal) { o.flee = 1; toast(t('a_' + o.animal), 2.6); } stumble(o); } }
      else if (o.type === 'high') { if (st.slideT <= 0 && laneHit(o, 3)) stumble(o); }
      else if (o.type === 'block') { if (laneHit(o, 1.2) && !(st.jumpT > 0 && st.y > (BIG_BLOCK.has(o.proto) ? 3.1 : 1.9))) crash(o); }
      else if (o.type === 'cross') { if (o.cross.active && Math.abs(st.lat - o.x) < 1 && st.y < 1) { if (o.animal) toast(t('a_' + o.animal), 2.6); stumble(o); o.cross.speed = o.animal === 'pangolin' ? 4 : 12; } }
    }
    tutoCheck(g);
    // animaux en vue : un message éducatif la première fois
    for (const o of g.obs) if (o.animal && !st.seen[o.animal] && o.s0 - st.s < 30 && o.s0 > st.s) { st.seen[o.animal] = true; toast(t('a_' + o.animal), 2.6); }
    // poursuite déclenchée à un endroit du segment
    if (g.chase && !g.chase.done && st.s > g.chase.s && !st.chase && st.sprintT <= 0) { g.chase.done = true; startChase(g.chase.who); }
    // entraînement : consignes au début de chaque étape, puis au premier carrefour
    if (g.tour && g.sub && g.sub !== 'sortie' && !st.tut[g.sub] && st.time > .3) { st.tut[g.sub] = true; toast(t('tut_' + g.sub), 3.2); }
    if (g.tour && !st.tut.turn && st.s > g.L - 26) { st.tut.turn = true; toast(t('hintTurn'), 2.6); }
    // flaques : éclaboussures
    for (const o of g.obs) if (o.type === 'deco' && !o.splashed && Math.abs(st.s - o.s0) < 1.6 && Math.abs(st.lat - o.x) < 1.3 && st.y < .2) { o.splashed = true; snd.play('splash'); for (let i = 0; i < 18; i++) fx.emit(pw.x, .15, pw.z, (Math.random() - .5) * 4, 2 + Math.random() * 3, (Math.random() - .5) * 4, .7, .22, 0xcfe6f0, -12, .5, .9); }
    // repères
    if (g.kind === 'bsc' && !st.bscToast && st.s > g.gateS + 2) { st.bscToast = true; S.stats.bscSeen = 1; }
    if (g.kind === 'arrival' && st.s > g.gateS) arrive(g);
    if (g.kind !== st.lastBiome) { st.lastBiome = g.kind; if (g.viaName) banner(g.viaName); }
    if (st.hints === 0 && st.time > 1.5 && !g.tour) { st.hints = 1; toast(t('hintTurn'), 3); }
  } else if (st.dead) {
    st.deadT += dt;
    if (st.cause === 'gap') { st.vy -= 30 * dt; st.y += st.vy * dt; st.s += 3 * dt; }
    else { st.vy -= 30 * dt; st.y = Math.max(0, st.y + st.vy * dt); st.s -= 2.5 * dt * Math.max(0, 1 - st.deadT * 2); }
    if (st.deadT > 1.6 && mode === 'play') showOver();
  } else if (st.complete) {
    st.completeT += dt; st.v = Math.max(0, st.v - dt * 14); st.s += st.v * dt; st.lat = lerp(st.lat, 0, dt * 3);
    if (st.v <= .1) hero.set('cheer');
    if (st.completeT > 2.6 && mode === 'play') showDone();
  }
  placeHero();
  updateAura(dt, performance.now());
  updateChase(dt);
  updateGorillas(dt);
  movers(dt);
  collect(dt);
  // animation du héros
  if (!st.dead && !st.complete) hero.set(st.stumbleT > 0 ? 'stumble' : st.slideT > 0 ? 'slide' : st.y > .05 ? 'jump' : 'run');
  hero.update(dt, { speed: st.v, vy: st.vy, laneDir: st.laneDir });
  // pas, poussière
  const stepI = Math.floor(hero.phase / Math.PI);
  if (stepI !== st.stepIdx && hero.state === 'run') {
    st.stepIdx = stepI; const surf = g.surface;
    snd.play('step', surf === 'planks' ? 'wood' : surf === 'laterite' || surf === 'worn' ? 'dirt' : 'road');
    const pud = g.puddles.find(p => Math.abs(p.s - st.s) < 1.5 && Math.abs(p.x - st.lat) < 1.3);
    if (pud && st.y < .05) { snd.play('step', 'splash'); for (let i = 0; i < (Q > 0 ? 14 : 6); i++) fx.emit(pw.x + (Math.random() - .5) * .4, .1, pw.z + (Math.random() - .5) * .4, (Math.random() - .5) * 2.4 - fwd.x * 1.5, 1.6 + Math.random() * 2.2, (Math.random() - .5) * 2.4 - fwd.z * 1.5, .5 + Math.random() * .3, .09 + Math.random() * .08, Math.random() < .6 ? 0xc8d8e0 : 0x8a4a28, -9, .5, .9); }
    else if (surf !== 'steel' && Q > 0) for (let i = 0; i < (surf === 'laterite' ? 3 : 1); i++) fx.emit(pw.x + (Math.random() - .5) * .3, .08, pw.z + (Math.random() - .5) * .3, (Math.random() - .5) * .8 - fwd.x * 1.5, .6 + Math.random() * .6, (Math.random() - .5) * .8 - fwd.z * 1.5, .7, .45, dustCol(g), .4, 2, .55);
  }
  if (st.sprintT > 0) for (let i = 0; i < 2; i++) fx.emit(pw.x + (Math.random() - .5) * 6 + fwd.x * 6, .5 + Math.random() * 3, pw.z + (Math.random() - .5) * 6 + fwd.z * 6, -fwd.x * 40, 0, -fwd.z * 40, .25, .12, 0xffffff, 0, 0, .8);
  if ((g.kind === 'forest' || g.kind === 'plantation') && Math.random() < dt * 6 && Q > 0) fx.emit(pw.x + (Math.random() - .5) * 16 + fwd.x * 12, 7 + Math.random() * 4, pw.z + (Math.random() - .5) * 16 + fwd.z * 12, 0, -.8, 0, 6, .22, Math.random() < .5 ? 0x6a9a3a : 0xb8a040, 0, 0, .9, 1.2);
  if (g.train) { const a = st.time * .25; g.train.position.z = g.trainZ0 + Math.sin(a) * 14; g.train.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; }
  if (g.water) g.water.material.map.offset.x += dt * .05;
}
function dustCol(g) { return g.surface === 'laterite' || g.ground === 'earth' ? 0xc8784a : 0xb0a090; }
// ---------- Poursuites (policier, écogarde) ----------
// Une poursuite dure quelques secondes : le poursuivant court derrière le coureur ; un faux pas pendant ce temps
// et il le rattrape (fin de course, sans violence). La bitter kola le fait renoncer.
const chasers = {};
function chaser(who) {
  if (!chasers[who]) { const h = new Hero(); h.setUniform(who); h.attachModel(); h.root.visible = false; scene.add(h.root); chasers[who] = h; }
  return chasers[who];
}
function hideChasers() { for (const k in chasers) chasers[k].root.visible = false; }
function startChase(who) {
  st.chase = { who, phase: 'run', t: 0, d: 8, lat: st.lat };
  const h = chaser(who); h.root.visible = true; h.set('run');
  snd.play('whistle'); banner(t('chase_' + who), 2.6);
}
function updateChase(dt) {
  const c = st.chase; if (!c) return;
  const h = chaser(c.who); c.t += dt;
  if (c.phase === 'run') { c.d = lerp(c.d, 2.8, Math.min(1, dt * 1.2)); if ((c.t > 9 || seg()?.kind === 'arrival') && !st.dead) { c.phase = 'end'; c.t = 0; st.escapes++; toast(t('chaseLost'), 2); } }
  else if (c.phase === 'end') { c.d += dt * 6; if (c.t > 2.5) { st.chase = null; h.root.visible = false; return; } }
  if (st.dead && !st.cause.startsWith('caught')) c.phase = 'end';
  c.lat = lerp(c.lat, st.lat + (st.lat > .5 ? -1.15 : 1.15), Math.min(1, dt * 2.5)); // un peu décalé pour ne pas masquer le coureur
  const f = camF, d = c.d, dl = c.lat - st.lat;
  h.root.position.set(pw.x - f.x * d - f.z * dl, 0, pw.z - f.z * d + f.x * dl);
  h.root.rotation.y = Math.atan2(-f.x, -f.z);
  const sp = st.dead ? (st.cause.startsWith('caught') ? 0 : 3) : c.phase === 'end' ? Math.max(0, st.v - c.t * 6) : st.v;
  h.set(sp > 1 ? 'run' : 'idle'); h.update(dt, { speed: sp });
}
// ---------- Meute de gorilles : 1er faux pas → elle surgit et poursuit 10 s ; 2e faux pas pendant ce temps → capture ----------
// (fiction du jeu, sans violence : la meute encercle le coureur puis retourne en forêt ; aucun animal n'est blessé)
const pack = [], GOR_T = 10;
const PACK_POS = [[1.7, 1.75], [2.2, -1.85], [3.2, 2.9]]; // [distance derrière, décalage latéral] : sur les côtés, sans masquer le coureur
function packMeshes() { if (!pack.length) for (let i = 0; i < 3; i++) { const g = new Gorilla(i === 0, i === 0 ? .9 : .76); g.root.visible = false; scene.add(g.root); pack.push(g); } return pack; }
function hidePack() { for (const g of pack) g.root.visible = false; st && (st.gor = null); }
function startGorillas() {
  st.gor = { phase: 'chase', t: 0, d: 11, lat: [st.lat, st.lat, st.lat] };
  packMeshes().forEach(g => g.root.visible = true);
  snd.play('gorilla'); banner(t('gorChase'), 2.6);
  if (!S.gorSeen) { S.gorSeen = 1; save(); setTimeout(() => toast(t('gorInfo'), 4.5), 3200); }
}
function updateGorillas(dt) {
  const G = st.gor; if (!G) return;
  G.t += dt;
  if (G.phase === 'chase') {
    G.d = lerp(G.d, 0, Math.min(1, dt * .9));
    if (!st.dead && (G.t > GOR_T || st.sprintT > 0 || seg()?.kind === 'arrival')) { G.phase = 'leave'; G.t = 0; toast(t('gorLost'), 2); }
  } else if (G.phase === 'leave') { G.d += dt * 7; if (G.t > 2.2) { hidePack(); return; } }
  else if (G.phase === 'caught') G.d = lerp(G.d, -1.2, Math.min(1, dt * 3));
  const f = camF;
  pack.forEach((g, i) => {
    const [d0, off] = PACK_POS[i], caught = G.phase === 'caught';
    const d = caught ? [1.4, 1.6, -1.2][i] - G.d * 0 : d0 + G.d, side = G.phase === 'leave' ? off * (1 + G.t * 1.5) : caught ? [1.3, -1.3, .9][i] : off;
    G.lat[i] = lerp(G.lat[i], st.lat + side, Math.min(1, dt * 3));
    const dl = G.lat[i] - st.lat;
    g.root.position.set(pw.x - f.x * d - f.z * dl, 0, pw.z - f.z * d + f.x * dl);
    g.root.rotation.y = caught ? Math.atan2(-(pw.x - g.root.position.x), -(pw.z - g.root.position.z)) + Math.PI : Math.atan2(-f.x, -f.z);
    const sp = caught ? 0 : G.phase === 'leave' ? Math.max(0, st.v - G.t * 8) : st.v;
    g.update(dt, sp, caught && G.t > .6);
  });
}
function movers(dt) {
  for (let k = st.cur; k < Math.min(world.segs.length, st.cur + 2); k++) {
    const g = world.segs[k], rx = pw.x - g.x, rz = pw.z - g.z, ls = rx * g.dx + rz * g.dz;
    for (const o of g.obs) if (o.animal === 'viper' && o.mesh) { // la vipère ondule ; touchée, elle file se cacher dans l'herbe
      o.mesh.rotation.y = (o.ry || 0) + Math.sin(st.time * 3 + o.s0) * .12;
      if (o.flee) { o.mesh.position.x += Math.sign(o.x || 1) * dt * 4; if (Math.abs(o.mesh.position.x) > 9) o.mesh.visible = false; }
    }
    for (const o of g.movers) {
      if (o.mover) {
        if (!o.active && o.sc - ls < 60 && o.sc - ls > 0) { o.active = true; if (k === st.cur) snd.play(o.proto === 'moto' ? 'horn' : 'engine'); }
        if (o.active && o.mover.moved < o.mover.travel) { const sp = o.mover.speed, d = Math.min(o.mover.travel - o.mover.moved, Math.abs(sp) * dt), ds = Math.sign(sp) * d; o.mover.moved += d; o.sc -= ds; o.s0 -= ds; o.s1 -= ds; o.mesh.position.z = -o.sc; }
      } else if (o.cross) {
        const c = o.cross;
        if (o.animal === 'pangolin' && !c.done) { o.mesh.visible = true; if (!c.active && o.sc - ls < 30 && o.sc - ls > 2) c.active = true; }
        if (!c.active && !c.done && o.sc - ls < 26 && o.sc - ls > 3) { c.active = true; o.mesh.visible = true; }
        if (c.active) { o.x += c.dir * c.speed * dt; o.mesh.position.x = o.x; o.mesh.position.y = Math.abs(Math.sin(st.time * 12)) * .15; if (Math.abs(o.x) > 12) { c.active = false; c.done = true; o.mesh.visible = false; } }
      }
    }
  }
}
function collect(dt) {
  const mR = st.magnetT > 0 || st.sprintT > 0 ? 26 : 0; // l'aimant attire les pièces des 3 voies jusqu'à 26 m (le turbo aussi)
  for (let k = st.cur; k < Math.min(world.segs.length, st.cur + 3); k++) {
    const g = world.segs[k], rx = pw.x - g.x, rz = pw.z - g.z, ls = rx * g.dx + rz * g.dz, ll = rx * g.rx + rz * g.rz, ly = st.y + .9;
    if (k < st.cur + 2 && !st.dead) {
      for (const c of g.coins) {
        if (c.taken) continue;
        const dx = ll - c.ox, dy = ly - c.oy, dz = -ls - c.oz, d = Math.hypot(dx, dy, dz);
        if (mR && d < mR && -c.oz > ls - 2) { const f = Math.min(1, dt * (d < 8 ? 14 : 7)); c.ox += dx * f; c.oy += dy * f; c.oz += dz * f; }
        if (d < 1.2) { c.taken = true; st.coinN = (st.coinN || 0) + 1; st.coins += st.x2T > 0 ? 2 : 1; st.score += 10 * st.mult; st.coinChain = st.time - (st.coinT ?? -9) < .45 ? Math.min(5, (st.coinChain || 0) + 1) : 0; st.coinT = st.time; snd.play('coin', [0, 2, 4, 7, 9, 12][st.coinChain]); fx.burst(pw.x, 1.2, pw.z, 5, 0xffd24a, 2.5, .35, .25, -4); coinFly(); }
      }
      for (const it of g.items) {
        if (it.taken) continue;
        const p = it.mesh.position;
        if (mR && FOOD[it.kind]) { const dd = Math.hypot(ll - p.x, -ls - p.z); if (dd < mR * .6) { const f = Math.min(1, dt * 8); p.x += (ll - p.x) * f; p.z += (-ls - p.z) * f; } } // l'aimant attire aussi les produits du terroir
        if (Math.hypot(ll - p.x, ly - p.y, -ls - p.z) < 1.5) { it.taken = true; it.mesh.visible = false; pickItem(it.kind); }
      }
    }
    world.updateCoins(g, st.time);
    recCheck();
    for (const it of g.items) if (!it.taken) { it.mesh.rotation.y += dt * 2; it.mesh.position.y = 1.3 + Math.sin(st.time * 3) * .15; }
  }
}
// ---------- Mot du jour : W-A-K-A, une lettre par course ; le mot complet rapporte 300 pièces ----------
const WORD = 'WAKA', WORD_GIFT = 300;
function wordState() { if (!S.word || S.word.date !== today()) S.word = { date: today(), got: 0 }; return S.word; }
function nextLetter() { const w = wordState(); return w.got < WORD.length ? WORD[w.got] : null; }
function wordShow(n) { return WORD.split('').map((c, i) => i < n ? c : '·').join(' '); }
function pickItem(kind) {
  fx.burst(pw.x, 1.3, pw.z, 24, 0xf6c21c, 4, .7, .35, -3);
  if (kind.startsWith('letter:')) {
    const w = wordState(); w.got = Math.min(WORD.length, w.got + 1); st.letters = (st.letters || 0) + 1;
    if (w.got === WORD.length) { S.bank += WORD_GIFT; snd.play('treasure'); banner(t('wordDone', { n: fmt(WORD_GIFT) }), 3); }
    else { snd.play('power'); banner(t('letterGot', { l: kind.slice(7), w: wordShow(w.got) }), 2.4); }
    save(); return;
  }
  if (kind.startsWith('treasure:')) {
    const id = kind.slice(9);
    if (!S.treasures.includes(id)) { S.treasures.push(id); S.stats.treasureCount = S.treasures.length; st.treasures.push(id); save(); }
    snd.play('treasure'); banner(t('treasureFound', { t: TREASURES[id].name[LANG] }), 3);
    st.score += 1000 * st.mult; return;
  }
  if (FOOD[kind]) { // produits du terroir
    st.food++; snd.play('food'); floatText(FOOD[kind][LANG]);
    if (kind === 'cacao') st.coins += 10 + (CHAR().perk?.k === 'cacao' ? CHAR().perk.n : 0);
    else if (kind === 'mais') st.score += 500 * st.mult;
    else if (kind === 'kola') { st.lastStumble = -99; if (st.gor && st.gor.phase === 'chase') { st.gor.phase = 'leave'; st.gor.t = 0; toast(t('gorKola'), 2.4); } if (st.chase && st.chase.phase !== 'end') { st.chase.phase = 'end'; st.chase.t = 0; st.escapes++; toast(t('chaseKola'), 2.4); } }
    return;
  }
  st.powerups++; snd.play('power');
  if (kind === 'magnet') st.magnetT = upVal('magnet');
  else if (kind === 'shield') st.shieldT = upVal('shield');
  else if (kind === 'x2') st.x2T = X2T;
  else if (kind === 'jump') st.jumpT = JUMPT;
  else if (kind === 'sprint') { st.sprintStored = true; toast(t('sprintReady'), 2.5); return; }
  const pk = CHAR().perk; if (pk && pk.k === kind && pk.s) st[kind + 'T'] += pk.s; // atout du personnage
  toast(t('pw_' + kind) + ' : ' + t('pd_' + kind), 2.4);
}
function arrive(g) {
  if (run.endless) {
    if (!g.arrivedSeen) { g.arrivedSeen = true; banner(t('welcome', { t: g.town })); snd.play('cheer'); st.score += 2000 * st.mult; }
    return;
  }
  if (st.complete) return;
  const ci = g.chapIdx % CHAPTERS.length;
  if (run.full && ci < LAST) { // tour complet : chaque ville est un point de passage, la course continue
    if (g.arrivedSeen) return; g.arrivedSeen = true;
    st.splits.push({ c: ci, t: st.clock }); st.score += 1000 * st.mult; snd.play('cheer');
    banner(t('checkpoint', { t: g.town, k: ci, n: LAST, c: fmtTime(st.clock) }), 3);
    for (let i = 0; i < 30; i++) fx.emit(pw.x + (Math.random() - .5) * 8, 4 + Math.random() * 3, pw.z - 6 + (Math.random() - .5) * 6, (Math.random() - .5) * 3, Math.random() * 2, (Math.random() - .5) * 3, 2.5, .3, [0x138a48, 0xd3192b, 0xf6c21c][i % 3], -3, .5, 1, 1);
    return;
  }
  if (run.full) st.splits.push({ c: ci, t: st.clock });
  st.complete = true; st.completeT = 0; snd.play('cheer'); banner(run.full ? t('fullDone', { c: fmtTime(st.clock) }) : t('welcome', { t: g.town }), 3);
  for (let i = 0; i < 60; i++) fx.emit(pw.x + (Math.random() - .5) * 8, 4 + Math.random() * 3, pw.z - 6 + (Math.random() - .5) * 6, (Math.random() - .5) * 3, Math.random() * 2, (Math.random() - .5) * 3, 2.5, .3, [0x138a48, 0xd3192b, 0xf6c21c][i % 3], -3, .5, 1, 1);
}

// ---------- Caméra ----------
function updateCamera(dt) {
  const g = seg(), tf = new THREE.Vector3(g.dx, 0, g.dz);
  // anticipation du virage : la caméra commence à regarder vers la nouvelle direction
  const toEnd = g.L - st.s;
  if (toEnd < 14 && !st.dead) { const sgn = g.turn === 'L' ? -1 : 1; tf.addScaledVector(new THREE.Vector3(g.rx, 0, g.rz), sgn * .18 * (1 - toEnd / 14)).normalize(); }
  fwd.lerp(new THREE.Vector3(g.dx, 0, g.dz), Math.min(1, dt * 14)).normalize();
  camF.lerp(tf, Math.min(1, dt * 5.5)).normalize();
  const portrait = innerHeight > innerWidth;
  const fov = (portrait ? 65 : 56) + (S.set.cam === 'near' ? 0 : 3) + clamp((st.v - 12) * .45, 0, 7) + (st.sprintT > 0 ? 6 : 0);
  camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 3)); camera.updateProjectionMatrix();
  const ck = st.chase || (st.gor && st.gor.phase === 'chase') ? 1 : 0; chaseCam = lerp(chaseCam, ck, Math.min(1, dt * 2));
  const W = S.set.cam === 'near' ? 0 : 1; // vue large : caméra plus haute et plus reculée, regard plus loin devant
  const dist = (portrait ? 3.3 : 3.9) + W * (portrait ? 1.5 : 1.25) + chaseCam * 1.8, h = (portrait ? 1.95 : 2.15) + W * (portrait ? 1.05 : .85) + chaseCam * 1.3;
  const cy = st.dead && st.cause === 'gap' ? Math.max(st.y, -2) : st.y * .45;
  camPos.set(pw.x - camF.x * dist, h + cy, pw.z - camF.z * dist);
  const ahead = 9 + W * 7; camLook.set(pw.x + camF.x * ahead, 1.55 - W * .25 + cy * .6, pw.z + camF.z * ahead);
  shake = Math.max(0, shake - dt); const sh = S.set.shake ? shake * .35 : 0;
  camera.position.lerp(camPos, Math.min(1, dt * 10)); camera.position.x += (Math.random() - .5) * sh; camera.position.y += (Math.random() - .5) * sh;
  camera.lookAt(camLook);
}
// Séquence d'ouverture : vue aérienne du complexe → descente vers la route → le portail → le coureur → derrière lui → 3, 2, 1, GO
const INTRO_LEN = 6.4;
function introCam(dt) {
  introT += dt;
  const g = world.segs[0], sd = g.bscSide, gs = g.gateS, near = HALF + 3.2;
  const K = [
    [0, [sd * 70, 62, -gs - 70], [sd * 35, 0, -gs - 25]],
    [2.5, [-sd * 4.2, 3.6, -gs + 7], [sd * 10.7, 2.8, -gs]],   // depuis la route, face au portail
    [4.2, [-sd * 2.4, 1.9, -gs - 5.5], [0, 1.35, -gs]],
    [INTRO_LEN, [0, 2.45, -gs + 4.5], [0, 1.4, -gs - 7]],
  ];
  let i = 0; while (i < K.length - 2 && introT > K[i + 1][0]) i++;
  const [t0, p0, l0] = K[i], [t1, p1, l1] = K[i + 1];
  let u = clamp((introT - t0) / (t1 - t0), 0, 1); u = u * u * (3 - 2 * u);
  camera.position.set(lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u));
  camera.lookAt(lerp(l0[0], l1[0], u), lerp(l0[1], l1[1], u), lerp(l0[2], l1[2], u));
  camera.fov = 60; camera.updateProjectionMatrix();
  hero.set(introT > 3.5 && introT < 5.3 ? 'cheer' : 'idle'); hero.update(dt, {});
  if (introT > 2.4 && !st.bscBanner) { st.bscBanner = true; banner(t('bscToast'), 3.2); S.stats.bscSeen = 1; }
  if (introT >= INTRO_LEN) skipIntro();
}
function skipIntro() {
  if (mode !== 'intro') return;
  $('skip').classList.add('hide'); mode = 'count'; countT = 0; hero.set('idle');
  if (!st.bscBanner) { st.bscBanner = true; S.stats.bscSeen = 1; }
  camera.position.set(pw.x, 2.7, pw.z + 5.2); camera.lookAt(pw.x, 1.15, pw.z - 6.5);
}
function countdown(dt) {
  const prev = Math.ceil(2.4 - countT); countT += dt; const n = Math.ceil(2.4 - countT);
  const el = $('count');
  if (countT < 2.4) { el.textContent = String(n); el.className = 'show'; if (n !== prev || countT === dt) snd.play('beep', 660); }
  else { el.textContent = t('go'); el.className = 'show go'; snd.play('go'); mode = 'play'; setTimeout(() => { if (el.className === 'show go') el.className = 'go'; }, 900); /* le « GO » s'efface avec son propre style */ }
  hero.update(dt, {});
  updateCameraIdle(dt);
}
function updateCameraIdle(dt) {
  camPos.set(pw.x - camF.x * 5.2, 2.7, pw.z - camF.z * 5.2); camLook.set(pw.x + camF.x * 6.5, 1.15, pw.z + camF.z * 6.5);
  camera.position.lerp(camPos, Math.min(1, dt * 4)); camera.lookAt(camLook);
}

// ---------- Interface ----------
let toastTO, bannerTO;
// pièce qui s'envole vers le compteur (quelques éléments réutilisés, au plus une toutes les 70 ms)
const flyPool = [], _fp = new THREE.Vector3(); let flyLast = 0, flyI = 0;
function coinFly() {
  const now = performance.now(); if (now - flyLast < 70) return; flyLast = now;
  const tgt = $('coins').closest('.pill'); if (!tgt) return;
  if (!flyPool.length) for (let i = 0; i < 8; i++) { const e = document.createElement('i'); e.className = 'coin fly'; document.body.append(e); flyPool.push(e); }
  const e = flyPool[flyI++ % flyPool.length];
  _fp.set(pw.x, st.y + 1.3, pw.z).project(camera);
  const x0 = (_fp.x * .5 + .5) * innerWidth, y0 = (-_fp.y * .5 + .5) * innerHeight, r = tgt.getBoundingClientRect();
  e.getAnimations().forEach(a => a.cancel());
  e.animate([{ transform: `translate(${x0 - 11}px,${y0 - 11}px) scale(1)`, opacity: 1 }, { transform: `translate(${(x0 + r.left + 16) / 2}px,${Math.min(y0, r.top) - 60}px) scale(1.15)`, opacity: 1, offset: .45 }, { transform: `translate(${r.left + 5}px,${r.top + 12}px) scale(.7)`, opacity: .9 }], { duration: 520, easing: 'cubic-bezier(.4,0,.6,1)' })
    .onfinish = () => { tgt.classList.remove('bump'); void tgt.offsetWidth; tgt.classList.add('bump'); };
}
// vibrations sur téléphone (suivent le réglage « secousses de l'écran »)
function buzz(ms) { if (S.set.shake === false) return; try { navigator.vibrate?.(ms); } catch (e) { /* refusé */ } }
function clearMsgs() { clearTimeout(toastTO); clearTimeout(bannerTO); for (const id of ['toast', 'banner', 'float']) $(id).classList.remove('on'); }
// les résultats défilent de 0 à leur valeur (0,7 s)
function countUp(id, to, f = fmt) { const e = $(id), t0 = performance.now(); const step = (now) => { const k = Math.min(1, (now - t0) / 700), v = to * (1 - (1 - k) ** 3); e.textContent = f(v); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function toast(msg, sec = 1.8) { const e = $('toast'); e.textContent = msg; e.classList.add('on'); clearTimeout(toastTO); toastTO = setTimeout(() => e.classList.remove('on'), sec * 1000); }
function banner(msg, sec = 2.4) { const e = $('banner'); e.textContent = msg; e.classList.add('on'); clearTimeout(bannerTO); bannerTO = setTimeout(() => e.classList.remove('on'), sec * 1000); }
function floatText(msg) { const e = $('float'); e.textContent = msg; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function flash(a) { const f = $('flash'); f.style.opacity = a; setTimeout(() => f.style.opacity = 0, 140); }
let hudT = 0;
function recCheck() { // record battu en pleine course : on le fête tout de suite
  if (st.recShown || S.best < 500 || st.score <= S.best || st.dead) return;
  st.recShown = true; $('score').classList.add('rec'); banner(t('newRecord'), 2); snd.play('treasure'); buzz(25);
  const pw = hero.root.position; fx.burst(pw.x, 2.2, pw.z, 40, 0xffd04a, 6, .9, .3, -5); fx.burst(pw.x, 2.2, pw.z, 20, 0xe2400c, 5, .8, .3, -5);
}
function hud(force) {
  hudT -= 1 / 60; if (hudT > 0 && !force) return; hudT = .1;
  $('score').textContent = fmt(st.score); $('dist').textContent = fmt(st.dist) + ' m'; $('coins').textContent = fmt(st.coins); if ($('mult').textContent !== '×' + st.mult) { $('mult').textContent = '×' + st.mult; const m = $('mult'); m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); } $('clock').textContent = fmtTime(st.clock);
  const g = seg(), chap = CHAPTERS[g.chapIdx % CHAPTERS.length];
  if (run.endless) { $('loc').textContent = t('endlessHud') + ' · ' + chap.from + ' → ' + chap.to; $('bar').style.width = '0%'; }
  else if (run.full) {
    const ci = g.chapIdx % CHAPTERS.length, before = CHAPTERS.slice(1, ci).reduce((a, c) => a + c.len, 0), tot = CHAPTERS.slice(1).reduce((a, c) => a + c.len, 0);
    $('loc').textContent = t('fullHud', { k: ci, n: LAST }) + ' · ' + t('toward', { t: chap.to, n: fmt(Math.max(0, chap.len - g.chapCumStart - st.s)) });
    $('bar').style.width = (clamp((before + Math.min(chap.len, g.chapCumStart + st.s)) / tot, 0, 1) * 100).toFixed(1) + '%';
  } else {
    const done = clamp((g.chapCumStart + st.s) / chap.len, 0, 1);
    $('loc').textContent = g.tour ? `${t('training')} · ${(TOUR.find(x => x.id === g.sub)?.name[LANG]) || t('byeBsc')}` : t('toward', { t: chap.to, n: fmt(Math.max(0, chap.len - g.chapCumStart - st.s)) });
    $('bar').style.width = (done * 100).toFixed(1) + '%';
  }
  const pws = [];
  const add = (k, v, max) => pws.push(`<div class="pu"><span>${esc(t('pw_' + k))}</span><i style="width:${Math.min(100, v / max * 100).toFixed(0)}%"></i></div>`);
  if (st.magnetT > 0) add('magnet', st.magnetT, upVal('magnet'));
  if (st.shieldT > 0) add('shield', st.shieldT, upVal('shield'));
  if (st.sprintT > 0) add('sprint', st.sprintT, upVal('sprint'));
  if (st.x2T > 0) add('x2', st.x2T, X2T);
  if (st.jumpT > 0) add('jump', st.jumpT, JUMPT);
  if (st.gor && st.gor.phase === 'chase') pws.push(`<div class="pu danger"><span>${esc(t('pw_gor'))}</span><i style="width:${Math.max(0, (GOR_T - st.gor.t) / GOR_T * 100).toFixed(0)}%"></i></div>`);
  $('pw').innerHTML = pws.join('');
  $('bonus').classList.toggle('hide', !st.sprintStored);
  const dm = S.daily.ids.map(id => DAILY_POOL.find(d => d.id === id)).find(d => !S.daily.claimed[d.id] && (S.daily.prog[d.id] || 0) < d.goal);
  $('mission').textContent = dm ? '◎ ' + dm[LANG].replace('{n}', fmt(dm.goal)) : '';
}
const screens = ['gift', 'menu', 'map', 'missions', 'treasures', 'shop', 'rank', 'settings', 'pause', 'over', 'done', 'card', 'confirm', 'load'];
function showOnly(id) { for (const s of screens) $(s).classList.toggle('hide', s !== id); }
function i18nAll() { document.querySelectorAll('[data-i]').forEach(e => { e.textContent = t(e.dataset.i); }); document.querySelectorAll('[data-back]').forEach(e => e.setAttribute('aria-label', t(e.dataset.back === 'treasures' ? 'close' : 'back'))); document.documentElement.lang = LANG; }
function toMenu() {
  hidePack();
  mode = 'menu'; $('hud').classList.add('hide'); $('count').className = ''; $('skip').classList.add('hide');
  run = { chapter: 1, endless: false, full: false, tDone: new Set(CHAPTERS.map((c, i) => i)), viaShown: true };
  world.reset(run); st = newState(); st.s = world.segs[0].gateS; setAmbiance('matin', true); placeHero(); hero.set('idle');
  $('mBank').textContent = fmt(S.bank); $('mBest').textContent = fmt(S.best);
  { const w = wordState(); $('mWord').innerHTML = `${esc(t('wordT'))} : ` + WORD.split('').map((c, i) => `<b class="${i < w.got ? 'on' : ''}">${c}</b>`).join(''); $('mWord').title = t('wordHelp', { n: fmt(WORD_GIFT) }); }
  $('ctl').textContent = matchMedia('(pointer:coarse)').matches ? t('controlsTouch') : t('controls');
  renderChars();
  showOnly('menu');
  if (!giftSeen && !new URLSearchParams(location.search).has('qa')) { giftSeen = true; setTimeout(() => { if (mode === 'menu' && !$('menu').classList.contains('hide')) showGift(); }, 700); }
}
// ---------- Cadeau du jour : série de 7 jours (pièces virtuelles) ----------
const GIFT = [50, 75, 100, 150, 200, 300, 500];
let giftSeen = false;
function dayStr(d) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function giftState() {
  const g = S.gift || { last: '', streak: 0 }, td = today(), yd = dayStr(new Date(Date.now() - 864e5));
  if (g.last === td) return { due: false, day: (g.streak - 1) % 7 };
  const streak = g.last === yd ? g.streak + 1 : 1;
  return { due: true, streak, day: (streak - 1) % 7 };
}
function showGift(force) {
  const gs = giftState(); if (!gs.due && !force) return false;
  $('giftRow').innerHTML = GIFT.map((n, i) => `<div class="${i < gs.day ? 'done' : i === gs.day ? 'cur' : ''}"><span>${esc(t('giftDay', { n: i + 1 }))}</span><b>${fmt(n)}</b>${i < gs.day ? '✓' : ''}</div>`).join('');
  $('giftBtn').textContent = gs.due ? t('giftBtn', { n: fmt(GIFT[gs.day]) }) : t('back');
  $('giftBtn').onclick = () => {
    if (gs.due) { const n = GIFT[gs.day]; S.gift = { last: today(), streak: gs.streak }; S.bank += n; save(); snd.init(); snd.play('treasure'); $('mBank').textContent = fmt(S.bank); toast(t('giftOk', { n: fmt(n) }), 2.6); }
    showOnly('menu');
  };
  showOnly('gift'); return true;
}
let cheerTO = 0;
function renderChars() { // choix du personnage à l'accueil : le personnage change aussitôt dans la scène du menu
  const cur = CHAR();
  $('charRow').innerHTML = CHARACTERS.map(c => `<button role="radio" aria-checked="${c === cur}" class="${c === cur ? 'on' : ''}" data-c="${c.id}">${esc(c.name)}</button>`).join('');
  $('charDesc').textContent = (LANG === 'fr' ? cur.fr : cur.en) + ' · ♪ ' + t('style_' + (cur.region || 'est')) + (cur.perk ? ` · ${t('perk')} : ${t('perk_' + cur.perk.k, cur.perk)}` : '');
  $('charRow').querySelectorAll('button').forEach(b => b.onclick = () => { snd.init(); S.char = b.dataset.c; save(); hero.setCharacter(CHAR()); renderChars(); if (myTrack0() !== trackFor) applyTrack(); hero.set('cheer'); clearTimeout(cheerTO); cheerTO = setTimeout(() => { if (mode === 'menu') hero.set('idle'); }, 1800); }); // le personnage choisi salue
}
const _mt = new THREE.Vector3(), _md = new THREE.Vector3(), _mr = new THREE.Vector3();
function menuCam(dt) {
  const a = performance.now() / 1000 * .15, sd = world.segs[0].bscSide || 1, portrait = innerHeight > innerWidth;
  // le coureur devant le portail, vu de trois quarts ; en portrait il est cadré au-dessus des boutons
  camera.position.set(pw.x - sd * (2.6 + Math.sin(a) * .6), 1.5, pw.z - 5.2 - Math.cos(a) * .5);
  // le personnage est cadré dans la moitié gauche (les boutons du menu occupent la droite en paysage)
  const stage = portrait ? $('charStage').getBoundingClientRect() : null;
  if (stage && stage.height > 40) { // portrait : le personnage est cadré dans la « scène » laissée vide entre le score et le choix du personnage
    const fov = 50, H = innerHeight, want = stage.height * .92 / H; // part de la hauteur d'écran occupée par le personnage (1,72 m)
    const d = Math.min(16, Math.max(2.5, 1.75 / (2 * Math.tan(fov * Math.PI / 360) * want)));
    _md.set(-sd * (2.6 + Math.sin(a) * .6), 0, -5.2 - Math.cos(a) * .5).normalize().multiplyScalar(d);
    camera.position.set(pw.x + _md.x, 1.25, pw.z + _md.z); _mt.set(pw.x, .88, pw.z); camera.lookAt(_mt);
    camera.fov = fov; const f = (stage.top + stage.height / 2) / H; camera.setViewOffset(innerWidth, H, 0, (.5 - f) * H, innerWidth, H); // décale l'image pour poser le personnage dans la scène
  } else {
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    _mt.set(pw.x, portrait ? .2 : 1.15, pw.z); if (portrait) _mt.x += sd * 1.2;
    else { _md.subVectors(_mt, camera.position).normalize(); _mr.crossVectors(_md, camera.up).normalize(); _mt.addScaledVector(_mr, innerWidth >= 900 ? 1.7 : .9); }
    camera.lookAt(_mt); camera.fov = portrait ? 72 : 40; // paysage : champ plus serré, le personnage paraît plus grand
  }
  camera.updateProjectionMatrix();
  hero.root.rotation.y = sd * .4; hero.update(dt, {});
}
function pause() { if (mode !== 'play') return; mode = 'pause'; showOnly('pause'); }
function resume() { if (mode !== 'pause') return; showOnly(null); mode = 'play'; last = performance.now(); }
function finishRun(completed) {
  const sc = Math.floor(st.score);
  const rec = sc > S.best; if (rec) S.best = sc;
  S.bank += st.coins; S.stats.totalCoins += st.coins; S.stats.totalDist += Math.floor(st.dist); S.stats.totalDodged += st.dodged;
  const key = run.endless ? 'endless' : run.full ? 'full' : String(run.chapter); S.chBest[key] = Math.max(S.chBest[key] || 0, sc);
  S.rank.push({ s: sc, d: Math.floor(st.dist), c: run.endless ? 'E' : run.full ? 'F' : run.chapter, at: today() }); S.rank.sort((a, b) => b.s - a.s); S.rank = S.rank.slice(0, 10);
  // missions du jour
  const runVals = { coins: st.coins, dist: st.dist, combo: st.maxCombo }, cum = { jumps: st.jumps, slides: st.slides, dodged: st.dodged, powerups: st.powerups, turns: st.turns, food: st.food, escapes: st.escapes };
  const doneNow = [];
  for (const id of S.daily.ids) {
    const d = DAILY_POOL.find(x => x.id === id), before = S.daily.prog[id] || 0;
    S.daily.prog[id] = d.run ? Math.max(before, Math.floor(runVals[id] || 0)) : before + (cum[id] || 0);
    if (before < d.goal && S.daily.prog[id] >= d.goal) doneNow.push(d[LANG].replace('{n}', fmt(d.goal)));
  }
  let timeRec = null; // chrono enregistré seulement à l'arrivée d'un parcours chronométré (hors entraînement et mode infini)
  if (completed && !run.endless && COURSES.includes(key)) {
    const name = S.player || t('anon'), prevBest = bestLocal(S, key, name);
    const entry = { n: name, t: Math.round(st.clock * 10) / 10, c: S.char || '', at: today() + ' ' + Date.now() % 100000 };
    const pos = addLocal(S, key, entry);
    timeRec = { key, entry, pos, pb: prevBest == null || entry.t < prevBest };
    if (S.player) pushShared(S.player, key, entry.t, S.char);
  }
  if (completed && run.full) { for (let i = 1; i <= LAST; i++) if (!S.done.includes(i)) S.done.push(i); S.unlocked = LAST; S.stats.chaptersDone = S.done.filter(i => i > 0).length; }
  else if (completed) { if (!S.done.includes(run.chapter)) S.done.push(run.chapter); S.unlocked = Math.max(S.unlocked, Math.min(LAST, run.chapter + 1)); S.stats.chaptersDone = S.done.filter(i => i > 0).length; if (run.chapter === 0) S.stats.trainingDone = 1; }
  save();
  return { sc, rec, doneNow, timeRec };
}
function showOver() {
  mode = 'over'; $('hud').classList.add('hide'); clearMsgs();
  const cost = 500 * (st.revives + 1), c = t('c_' + st.cause);
  $('oTitle').textContent = c[0]; $('oText').textContent = c[1].replace('{n}', CHAR().name);
  countUp('oS', st.score); countUp('oD', st.dist, v => fmt(v) + ' m'); countUp('oC', st.coins); $('oT').textContent = fmtTime(st.clock);
  const canRevive = st.revives < 2 && S.bank + st.coins >= cost;
  $('revive').classList.toggle('hide', !canRevive); $('revive').textContent = t('revive', { n: fmt(cost) }); $('revive').dataset.cost = cost;
  $('oR').textContent = st.score > S.best ? t('newRecord') : `${t('best')} : ${fmt(S.best)}`; $('oM').innerHTML = '';
  const rb = $('oRB'), gap = Math.ceil(S.best - st.score); rb.classList.toggle('hide', !(S.best > 0 && gap > 0)); // « plus que N points » : donne envie de relancer
  if (gap > 0) { rb.querySelector('i').style.width = '0'; rb.querySelector('span').textContent = t('toRec', { n: fmt(gap) }); requestAnimationFrame(() => requestAnimationFrame(() => { rb.querySelector('i').style.width = Math.min(100, st.score / S.best * 100).toFixed(1) + '%'; })); }
  showOnly('over'); $('again').focus();
  $('over').dataset.pending = '1';
}
function commitOver() { // la course est enregistrée quand le joueur renonce à reprendre
  if ($('over').dataset.pending !== '1') return; $('over').dataset.pending = '0';
  const r = finishRun(false);
  $('oR').textContent = r.rec ? t('newRecord') : `${t('best')} : ${fmt(S.best)}`;
  $('oM').innerHTML = r.doneNow.map(m => `<li>${esc(t('missionDone', { t: m }))}</li>`).join('');
}
function showDone() {
  mode = 'done'; $('hud').classList.add('hide'); clearMsgs();
  const r = finishRun(true), ch = CHAPTERS[run.full ? LAST : run.chapter];
  $('dTitle').textContent = run.full ? t('fullTitle') : ch.training ? t('training') + ' ✓' : t('welcome', { t: ch.to });
  countUp('dS', st.score); countUp('dD', st.dist, v => fmt(v) + ' m'); countUp('dC', st.coins); $('dTm').textContent = fmtTime(st.clock);
  $('dR').textContent = [r.timeRec && r.timeRec.pb ? t('newTime') : '', r.rec ? t('newRecord') : ''].filter(Boolean).join(' · ');
  showStars(); // 3 étoiles par chapitre : arrivée, sans faux pas, la moitié des pièces
  doneRec = r.timeRec; $('nameRow').classList.toggle('hide', !r.timeRec); $('pName').value = S.player || ''; $('nameMsg').textContent = r.timeRec ? (r.timeRec.pos >= 0 ? t('rankPos', { n: r.timeRec.pos + 1 }) : '') + (S.player ? '' : ' ' + t('nameAsk')) : '';
  const tid = ch.treasure, tr = TREASURES[tid];
  const lines = [];
  if (run.full) {
    lines.push(esc(t('fullText')));
    lines.push(st.splits.map(sp => `${esc(CHAPTERS[sp.c].to)} : <b>${fmtTime(sp.t)}</b>`).join('<br>'));
    if (st.treasures.length) lines.push(esc(t('fullTreasures', { n: st.treasures.length })));
  } else if (ch.training) lines.push(esc(t('trainingDone')));
  else if (S.treasures.includes(tid)) lines.push(`<b>${esc(tr.name[LANG])}</b> — ${esc(tr.fact[LANG])}`);
  else lines.push(esc(t('tMissed', { t: tr.place })));
  if (run.chapter >= LAST && !run.full) lines.push(`<b>${esc(t('endlessOpen'))}</b>`);
  $('dT').innerHTML = lines.join('<br><br>');
  $('dM').innerHTML = r.doneNow.map(m => `<li>${esc(t('missionDone', { t: m }))}</li>`).join('');
  $('next').classList.toggle('hide', run.chapter >= LAST || run.full);
  showOnly('done');
}
function doRevive() {
  const cost = +$('revive').dataset.cost; let fromRun = Math.min(st.coins, cost); st.coins -= fromRun; S.bank -= cost - fromRun; save();
  st.revives++; st.dead = false; st.invulnT = 3; st.jumpT = 0; st.chase = null; hideChasers(); hidePack(); st.shieldT = 0; st.vy = 0; st.y = 0; st.lastStumble = -99;
  const g = seg();
  if (st.cause === 'turn') { st.s = g.L - 1; st.lat = 0; st.lane = 0; placeHero(); doTurn(); }
  if (st.cause === 'gap') { const gp = g.obs.find(o => o.type === 'gap' && st.s > o.s0 - 3 && st.s < o.s1 + 3); if (gp) st.s = gp.s1 + .8; }
  for (const o of seg().obs) if (o.s0 > st.s - 2 && o.s0 < st.s + 25) { o.hit = true; if (o.mesh) o.mesh.visible = false; }
  hero.set('run'); showOnly(null); $('hud').classList.remove('hide'); mode = 'play'; $('over').dataset.pending = '0';
}

// --- écrans de menu ---
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.6l-6 3.3 1.3-6.7-5-4.7 6.8-.8z"/></svg>';
function showStars() {
  const box = $('dStars'), ch = run.chapter; box.innerHTML = '';
  if (run.full || run.endless) { box.classList.add('hide'); return; }
  const tot = world.coinTot[ch] || 0, got = st.coinN || 0;
  const ok = [true, !st.stumbleN && !st.revives, tot > 0 && got >= tot / 2];
  S.stars = S.stars || {}; const n = ok.filter(Boolean).length, prev = S.stars[ch] || 0; if (n > prev) { S.stars[ch] = n; save(); }
  box.classList.remove('hide');
  box.innerHTML = ok.map((o, i) => `<span class="${o ? 'on' : ''}"><i>${STAR}</i><small>${esc(t(['star1', 'star2', 'star3'][i], { a: got, b: tot }))}</small></span>`).join('');
  box.querySelectorAll('i').forEach((e, i) => setTimeout(() => { e.classList.add('pop'); if (ok[i]) snd.play('coin', [0, 4, 7][i]); }, 350 + i * 320));
}
function renderMap() {
  const all = S.done.includes(LAST);
  $('mapList').innerHTML = CHAPTERS.map((c, i) => {
    const lock = i > S.unlocked, done = S.done.includes(i), best = S.chBest[i];
    return `<li class="${lock ? 'lock' : ''} ${done ? 'ok' : ''}"><button data-ch="${i}" ${lock ? 'disabled' : ''}><span class="n">${i}</span><span class="tw"><b>${c.training ? esc(t('training')) + ' · ' + esc(c.from) : esc(c.from) + ' → ' + esc(c.to)}</b><small>${lock ? esc(t('locked')) : (best ? esc(t('best')) + ' ' + fmt(best) + ((S.stars || {})[i] ? ' · ' + '★'.repeat(S.stars[i]) + '☆'.repeat(3 - S.stars[i]) : '') : c.training ? esc(t('trainingSub')) : '~' + c.km + ' km')}</small></span>${done ? '<i class="tick">✓</i>' : ''}</button></li>`;
  }).join('');
  $('endlessBtn').disabled = !all; $('endlessBtn').textContent = all ? t('endless') : t('endlessLocked');
  $('mapList').querySelectorAll('button[data-ch]').forEach(b => b.onclick = () => startRun(+b.dataset.ch));
}
function renderMissions() {
  rollDaily();
  const row = (label, prog, goal, reward, done, claimed, id, daily) => `<li class="${claimed ? 'got' : ''}"><div class="mt"><b>${esc(label)}</b><small>${fmt(Math.min(prog, goal))} / ${fmt(goal)} · ${esc(t('reward'))} ${fmt(reward)}</small><i style="--p:${Math.min(100, prog / goal * 100).toFixed(0)}%"></i></div>${claimed ? `<span class="tag">${esc(t('claimed'))}</span>` : done ? `<button class="sm" data-claim="${id}" data-daily="${daily ? 1 : 0}">${esc(t('claim'))}</button>` : ''}</li>`;
  $('dailyList').innerHTML = S.daily.ids.map(id => { const d = DAILY_POOL.find(x => x.id === id), p = S.daily.prog[id] || 0; return row(d[LANG].replace('{n}', fmt(d.goal)), p, d.goal, d.reward, p >= d.goal, S.daily.claimed[id], id, true); }).join('');
  $('permList').innerHTML = MISSIONS.map(m => { const p = S.stats[m.stat] || 0; return row(m[LANG], p, m.goal, m.reward, p >= m.goal, S.claimed[m.id], m.id, false); }).join('');
  document.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => {
    const id = b.dataset.claim, daily = b.dataset.daily === '1';
    const rw = daily ? DAILY_POOL.find(x => x.id === id).reward : MISSIONS.find(x => x.id === id).reward;
    if (daily) S.daily.claimed[id] = true; else S.claimed[id] = true;
    S.bank += rw; save(); snd.init(); snd.play('power'); renderMissions();
  });
}
$('lb').onclick = () => $('lb').classList.add('hide');
function renderTreasures() {
  $('tCount').textContent = `${S.treasures.length} / ${TREASURE_ORDER.length} ${t('tFound')}`;
  $('tGrid').innerHTML = TREASURE_ORDER.map(id => { const tr = TREASURES[id], has = S.treasures.includes(id); return `<button class="tc ${has ? '' : 'no'}" data-t="${id}"><span class="ti">${has ? '★' : '?'}</span><b>${has ? esc(tr.name[LANG]) : esc(tr.place)}</b><small>${has ? esc(tr.place) : esc(t('tUnknown'))}</small></button>`; }).join('');
  $('tGrid').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const id = b.dataset.t; if (!S.treasures.includes(id)) return; openCard(id); });
}
function openCard(id) {
  const tr = TREASURES[id];
  $('cName').textContent = tr.name[LANG]; $('cPlace').textContent = tr.place;
  $('cObj').textContent = t('tObject');
  $('cStatus').textContent = t('st_' + tr.status); $('cStatus').className = 'stat ' + tr.status;
  $('cFact').textContent = tr.fact[LANG]; $('cSrc').textContent = `${t('tSource')} : ${tr.src}`;
  const gal = $('cGal'); gal.classList.toggle('hide', !tr.photos);
  gal.innerHTML = (tr.photos || []).map(([f, fr, en]) => `<button data-ph="${f}"><img loading="lazy" src="assets/bsc/${f}.jpg" alt="${esc(LANG === 'fr' ? fr : en)}"><span>${esc(LANG === 'fr' ? fr : en)}</span></button>`).join('');
  gal.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { const im = b.querySelector('img'); $('lbImg').src = im.src; $('lbImg').alt = im.alt; $('lbCap').textContent = im.alt; $('lb').classList.remove('hide'); });
  showOnly('card');
}
function renderShop() {
  $('sBank').textContent = fmt(S.bank);
  $('outfitList').innerHTML = OUTFITS.map(o => { const own = S.owned.includes(o.id), eq = S.outfit === o.id; return `<li><span class="sw" style="background:#${o.bag.toString(16).padStart(6, '0')}"></span><span class="tw"><b>${esc(o[LANG])}</b><small>${own ? '' : fmt(o.price)}</small></span><button class="sm" data-o="${o.id}" ${eq || (!own && S.bank < o.price) ? 'disabled' : ''}>${esc(eq ? t('equipped') : own ? t('equip') : t('buy'))}</button></li>`; }).join('');
  $('upList').innerHTML = UPGRADES.map(u => { const lv = S.up[u.id] || 0, mx = lv >= u.max, cost = u.cost[lv]; return `<li><span class="tw"><b>${esc(u[LANG])}</b><small>${esc(t('pd_' + u.id))}</small><small>${t('level')} ${lv}/${u.max} · ${fmt1(u.base + u.step * lv)} ${t('sec')}</small><span class="pips">${'●'.repeat(lv)}${'○'.repeat(u.max - lv)}</span></span><button class="sm" data-u="${u.id}" ${mx || S.bank < cost ? 'disabled' : ''}>${mx ? esc(t('max')) : esc(t('buy')) + ' ' + fmt(cost)}</button></li>`; }).join('');
  $('outfitList').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const o = OUTFITS.find(x => x.id === b.dataset.o); if (!S.owned.includes(o.id)) { if (S.bank < o.price) return; S.bank -= o.price; S.owned.push(o.id); } S.outfit = o.id; hero.setOutfit(o); save(); renderShop(); });
  $('upList').querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const u = UPGRADES.find(x => x.id === b.dataset.u), lv = S.up[u.id] || 0; if (lv >= u.max || S.bank < u.cost[lv]) return; S.bank -= u.cost[lv]; S.up[u.id] = lv + 1; save(); renderShop(); });
}
let rankCourse = 'full', rankTok = 0;
function courseName(k) { return k === 'full' ? t('fullTour') : `${k}. ${CHAPTERS[+k].from} → ${CHAPTERS[+k].to}`; }
function timeRows(list, mine) {
  if (!list || !list.length) return `<tr><td colspan="4">${esc(t('rankEmpty'))}</td></tr>`;
  return list.slice(0, 20).map((r, i) => { const ch = CHARACTERS.find(c => c.id === r.c); return `<tr class="${mine(r) ? 'me' : ''}"><td>${i + 1}</td><td class="nm">${esc(r.n)}</td><td class="num">${fmtTime(r.t)}</td><td class="ch">${ch ? esc(ch.name) : ''}</td></tr>`; }).join('');
}
function renderRank() {
  $('rName').value = S.player || '';
  $('rCourse').innerHTML = COURSES.map(k => `<option value="${k}" ${k === rankCourse ? 'selected' : ''}>${esc(courseName(k))}</option>`).join('');
  $('rCourse').onchange = () => { rankCourse = $('rCourse').value; renderRank(); };
  $('rankLocal').innerHTML = timeRows(S.times?.[rankCourse], r => r.n === S.player);
  $('rankList').innerHTML = S.rank.length ? S.rank.map((r, i) => `<tr><td>${i + 1}</td><td class="num">${fmt(r.s)}</td><td class="num">${fmt(r.d)} m</td><td>${r.c === 'E' ? esc(t('endless')) : r.c === 'F' ? esc(t('fullTour')) : esc(CHAPTERS[r.c].to)}</td></tr>`).join('') : `<tr><td colspan="4">${esc(t('rankEmpty'))}</td></tr>`;
  const tok = ++rankTok, k = rankCourse;
  $('rankShared').innerHTML = `<tr><td colspan="4">${esc(t('sharedLoading'))}</td></tr>`; $('sharedNote').textContent = '';
  sharedNow().then(async sh => {
    if (tok !== rankTok) return;
    if (sh === 'wait') { $('rankShared').innerHTML = `<tr><td colspan="4">${esc(t('sharedSlow'))}</td></tr>`; return; }
    if (!sh) { $('rankShared').innerHTML = `<tr><td colspan="4">${esc(t('sharedOff'))}</td></tr>`; return; }
    const all = await readShared(k).catch(() => null);
    if (tok !== rankTok) return;
    if (!all) { $('rankShared').innerHTML = `<tr><td colspan="4">${esc(t('sharedErr'))}</td></tr>`; return; }
    $('rankShared').innerHTML = timeRows(all[k], r => r.me);
    $('sharedNote').textContent = sh.canWrite === false ? t('sharedRead') : S.player ? '' : t('nameAsk');
  });
}
function renderSettings() {
  const seg = (id, val, opts) => { $(id).innerHTML = opts.map(([v, l]) => `<button class="${String(val) === String(v) ? 'on' : ''}" data-v="${v}">${esc(t(l))}</button>`).join(''); };
  seg('setLang', S.set.lang, [['fr', 'Français'], ['en', 'English']]);
  seg('setQ', S.set.quality, [['auto', 'qAuto'], ['low', 'qLow'], ['medium', 'qMed'], ['ultra', 'qUltra']]);
  if (S.set.quality === 'auto') { const b = $('setQ').querySelector('[data-v="auto"]'); if (b) b.innerHTML += `<small class="qsub">${esc(t(['qLow', 'qMed', 'qUltra'][qIndex()]))}</small>`; } // niveau réellement choisi par le mode Auto
  seg('setMusic', S.set.music, [[true, 'on'], [false, 'off']]); seg('setSfx', S.set.sfx, [[true, 'on'], [false, 'off']]);
  seg('setShake', S.set.shake, [[true, 'on'], [false, 'off']]); seg('setFps', S.set.fps, [[true, 'on'], [false, 'off']]);
  const bind = (id, fn) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { fn(b.dataset.v); save(); renderSettings(); });
  bind('setLang', v => { S.set.lang = v; setLang(v); i18nAll(); renderChars(); });
  bind('setQ', v => { S.set.quality = v; if (v === 'auto') delete S.set.autoQ; });
  seg('setCam', S.set.cam || 'wide', [['wide', 'camWide'], ['near', 'camNear']]); bind('setCam', v => { S.set.cam = v; });
  bind('setMusic', v => { S.set.music = v === 'true'; snd.setMusic(S.set.music); });
  const myTrack = myTrack0();
  $('trackFor').textContent = t('trackFor', { n: CHAR().name, s: t('style_' + (CHAR().region || 'est')) });
  $('trackName').textContent = myTrack ? myTrack.name : t('trackNone');
  $('trackRow').classList.toggle('hide', !myTrack);
  if (myTrack) { seg('setTrack', S.set.myMusic !== false, [[true, 'trackMine'], [false, 'trackGame']]); bind('setTrack', v => { S.set.myMusic = v === 'true'; applyTrack(); }); }
  bind('setSfx', v => { S.set.sfx = v === 'true'; snd.setSfx(S.set.sfx); });
  bind('setShake', v => { S.set.shake = v === 'true'; });
  bind('setFps', v => { S.set.fps = v === 'true'; $('fps').classList.toggle('hide', !S.set.fps); });
}
$('trackFile').onchange = (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; if (f.size > 40e6) { toast(t('trackBig'), 3); return; }
  tracks[S.char] = { name: f.name, blob: f }; S.set.myMusic = true; save(); snd.init(); applyTrack(); renderSettings(); idb('readwrite', st => st.put({ name: f.name, blob: f }, 'track:' + S.char)).catch(() => toast(t('trackNoSave'), 3)); e.target.value = ''; };
// installation sur l'écran d'accueil : l'invite n'existe que sur le site web (Chrome, Edge, Samsung Internet…)
let instEv = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instEv = e; $('instRow').classList.remove('hide'); });
addEventListener('appinstalled', () => { instEv = null; $('instRow').classList.add('hide'); toast(t('installed'), 3); });
$('bInstall').onclick = () => { const e = instEv; if (!e) return; instEv = null; $('instRow').classList.add('hide'); e.prompt(); };
$('trackDel').onclick = () => { const k = tracks[S.char] ? S.char : '*'; delete tracks[k]; applyTrack(); renderSettings(); idb('readwrite', st => st.delete(k === '*' ? 'track' : 'track:' + k)).catch(() => {}); };
const open = (id, fn) => () => { snd.init(); fn && fn(); showOnly(id); };
$('bPlay').onclick = () => { let c = 1; for (let i = 0; i <= LAST; i++) if (!S.done.includes(i)) { c = i; break; } startRun(Math.min(S.unlocked, c)); };
$('bMap').onclick = open('map', renderMap); $('bMissions').onclick = open('missions', renderMissions); $('bTreasures').onclick = open('treasures', renderTreasures);
$('bShop').onclick = open('shop', renderShop); $('bRank').onclick = open('rank', renderRank); $('bSettings').onclick = open('settings', renderSettings);
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { if (b.dataset.back === 'treasures') { renderTreasures(); showOnly('treasures'); } else toMenu(); });
$('endlessBtn').onclick = () => startRun(1, true);
$('fullBtn').onclick = $('bFull').onclick = () => startRun(1, false, true);
// pseudo : demandé à l'arrivée, modifiable dans le classement ; il est public (visible des autres joueurs)
let doneRec = null;
function setPlayer(v) {
  const n = cleanName(v); if (!n) return false;
  S.player = n;
  if (doneRec) { renameLocal(S, doneRec.key, doneRec.entry, n); doneRec.entry.n = n; pushShared(n, doneRec.key, doneRec.entry.t, S.char); }
  save(); return true;
}
$('pSave').onclick = () => { if (setPlayer($('pName').value)) { $('nameMsg').textContent = t('nameSaved', { n: S.player }); $('pName').value = S.player; } };
$('pName').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') $('pSave').click(); };
$('rName').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') $('rSave').click(); };
$('rSave').onclick = () => { doneRec = null; if (setPlayer($('rName').value)) { $('rName').value = S.player; renderRank(); } };
$('skip').onclick = skipIntro;
$('pbtn').onclick = pause; $('resume').onclick = resume;
$('restart').onclick = () => { const r = run; startRun(r.chapter, r.endless, r.full); };
$('quit').onclick = toMenu;
$('revive').onclick = doRevive;
$('again').onclick = () => { commitOver(); startRun(run.chapter, run.endless, run.full); };
$('toMenu').onclick = () => { commitOver(); toMenu(); };
$('next').onclick = () => startRun(Math.min(LAST, run.chapter + 1));
$('dMenu').onclick = toMenu; $('dMap').onclick = () => { renderMap(); showOnly('map'); };
$('bReset').onclick = () => showOnly('confirm');
$('rNo').onclick = () => { renderSettings(); showOnly('settings'); };
$('rYes').onclick = () => { const set = S.set; S = DEF(); S.set = set; rollDaily(); save(); hero.setOutfit(OUTFITS[0]); hero.setCharacter(CHAR()); toMenu(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// ---------- Boucle ----------
let last = performance.now(), fpsAcc = 0, fpsN = 0, slowAcc = 0, fastAcc = 0, floorN = 0, autoDown = false;
let qaCam = null;
const _sd = new THREE.Vector3();
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = (now - last) / 1000; last = now; const dt = Math.min(.05, rawDt);
  windU.value = now / 1000;
  // résolution dynamique : on baisse la définition si le jeu rame, on la remonte s'il est fluide
  fpsAcc += rawDt; fpsN++;
  if (fpsAcc > .5) {
    const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    if (S.set.fps) $('fps').textContent = `${fps.toFixed(0)} FPS · ${PR.toFixed(2)}x`;
    if (mode === 'play') {
      if (fps < 45) { slowAcc++; fastAcc = 0; } else if (fps > 57) { fastAcc++; slowAcc = 0; } else { slowAcc = fastAcc = 0; }
      if (slowAcc >= 3 && PR > .6) { PR = Math.max(.6, PR - .15); renderer.setPixelRatio(PR); resize(); slowAcc = 0; }
      // déjà à la définition minimale et toujours lent (environ 6 s) : en mode Auto, la qualité baissera d'un cran à la prochaine course
      else if (slowAcc >= 3) { slowAcc = 0; if (++floorN >= 4) autoDown = true; }
      if (fastAcc >= 8 && PR < Math.min(devicePixelRatio, maxPR)) { PR = Math.min(Math.min(devicePixelRatio, maxPR), PR + .1); renderer.setPixelRatio(PR); resize(); fastAcc = 0; }
    }
  }
  if (mode === 'boot') return;
  if (mode !== 'menu' && camera.view && camera.view.enabled) camera.clearViewOffset(); // décalage d'image propre au menu en portrait
  // ralenti au moment du choc (0,35 s de jeu, environ 1 s réelle), pour voir ce qui s'est passé
  if (tuto && (mode !== 'play' || st.dead)) tutoEnd(false);
  if (mode === 'play') { const ts = tuto ? .04 : st.dead && st.deadT < .35 && st.cause !== 'gap' ? .35 : 1; update(dt * ts); updateCamera(dt); hud(); }
  else if (mode === 'intro') { if (!qaFreeze) introCam(dt); }
  else if (mode === 'count') countdown(dt);
  else if (mode === 'menu') { menuCam(dt); for (const g of world.segs.slice(0, 2)) world.updateCoins(g, now / 1000); if (world.segs[0].train) { const a = now / 4000; world.segs[0].train.position.z = world.segs[0].trainZ0 + Math.sin(a) * 14; } }
  else if (mode === 'over' || mode === 'done') { if (st) { if (mode === 'done') hero.update(dt, {}); } }
  applyAmbiance(dt);
  sky.update(now / 1000, camera.position, scene.fog.color);
  // boîte d'ombre décalée de 14 m vers ce que regarde la caméra : derrière le coureur, on ne voit presque rien,
  // et devant, la limite des ombres découpait l'herbe (verte à l'ombre des arbres, jaune au-delà au coucher du soleil)
  camera.getWorldDirection(_sd); _sd.y = 0; _sd.normalize().multiplyScalar(14); const sx = pw.x + _sd.x, sz = pw.z + _sd.z;
  sun.position.set(sx + amb.sunPos[0], amb.sunPos[1], sz + amb.sunPos[2]); sun.target.position.set(sx, 0, sz);
  fx.update(dt); rain.update(dt, camera.position.x, camera.position.y, camera.position.z, amb.rain && mode !== 'menu');
  birds.update(dt, now / 1000, pw.x, pw.z);
  if (st) snd.tick({ playing: mode === 'play' && !st.dead, intensity: clamp((st.v - 11) / 12, 0, 1), biome: seg()?.kind || 'road', rain: amb.rain && mode === 'play', musicOn: S.set.music, style: CHAR().region || 'est' });
  if (qaCam) { camera.position.set(pw.x + qaCam[0], pw.y + qaCam[1], pw.z + qaCam[2]); camera.lookAt(pw.x, pw.y + qaCam[3], pw.z); } // vue de contrôle (?qa uniquement)
  if (composer) composer.render(); else renderer.render(scene, camera);
}

// ---------- Démarrage ----------
i18nAll();
$('fps').classList.toggle('hide', !S.set.fps);
requestAnimationFrame(loop);
// Modèles 3D (coureur animé, végétation, objets) : chargés avant le menu, avec repli procédural en cas d'échec ou de lenteur (15 s)
const noModels = new URLSearchParams(location.search).has('nomodels');
const bootModels = noModels ? Promise.resolve() : loadModels(Q, (d, n) => { $('load').querySelector('span').textContent = `${t('loading')} ${Math.round(d / n * 100)} %`; $('ldI').style.width = Math.max(4, d / n * 100) + '%'; });
// conseils de jeu qui défilent pendant le chargement
let tipN = Math.floor(Math.random() * 6); const showTip = () => { const e = $('ldTip'); e.style.opacity = 0; setTimeout(() => { e.textContent = t('tip' + (tipN++ % 6 + 1)); e.style.opacity = .92; }, 300); };
showTip(); const tipTO = setInterval(showTip, 3200);
let booted = false;
const boot = () => { if (booted) return; booted = true; clearInterval(tipTO); hero.attachModel(); toMenu(); $('load').classList.add('hide'); };
Promise.race([bootModels, new Promise(r => setTimeout(r, 15000))]).then(boot);
bootModels.then(() => { if (booted && hero.attachModel() && mode === 'menu') toMenu(); });
// Crochet de test automatisé (QA), actif seulement avec ?qa dans l’URL.
// petit son de bois à chaque bouton de l'interface (pas pendant la course : les gestes ont leurs propres sons)
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && mode !== 'play') { snd.init(); snd.play('tap'); } }, true);
if (new URLSearchParams(location.search).has("qa")) window.__waka = { modelStats, hero, scene, camera, get info() { const I = renderer.info; I.autoReset = false; I.reset(); renderer.render(scene, camera); const r = { calls: I.render.calls, tris: I.render.triangles, geos: I.memory.geometries, tex: I.memory.textures }; I.autoReset = true; return r; }, get st() { return st; }, get world() { return world; }, get mode() { return mode; }, startRun, act, skipIntro, stumble, cam(v) { qaCam = v; }, snd, showGift, giftState, get tuto() { return tuto; }, get S() { return S; },
  intro(sec) { qaFreeze = true; for (let i = 0; i < sec * 60; i++) if (mode === 'intro') introCam(1 / 60); return mode; },
  sim(sec, bot) { const dt = 1 / 60; for (let i = 0; i < sec * 60; i++) { if (mode === 'count') { countdown(dt); continue; } if (mode !== 'play') break; if (bot && bot(st, seg(), act) === true) break; update(dt); updateCamera(dt); fx.update(dt); } hud(true); return mode; } };
