// Classement des chronos.
// - Local : tous les pseudos qui ont joué sur cet appareil (plusieurs joueurs sur un même téléphone ou PC).
// - Partagé : un document par joueur dans la base de l'artefact (times/<id>), lisible par les autres joueurs.
//   Il ne s'active que si la plateforme fournit `db` et un identifiant `user` : en pratique, pour les personnes
//   connectées à Claude qui y ont droit. Ailleurs (page ouverte hors de claude.ai, visiteurs sans compte),
//   le jeu reste sur le classement local. Toute valeur lue dans la base est traitée comme non fiable.
// - Version web (GitHub Pages, version PC) : si la page fournit window.WAKA_FB = { apiKey, projectId }, le classement
//   partagé passe par Firebase (compte anonyme + Firestore, API REST, sans bibliothèque). Même forme de document,
//   times/<uid> = { n, b: { parcours: { t, c, at } } } ; les règles de sécurité sont dans outils/firestore.rules.

export const COURSES = ['full', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const MAX_LOCAL = 15, NAME_MAX = 18;

export function cleanName(s) { return String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX); }
const okTime = (t) => typeof t === 'number' && isFinite(t) && t >= 10 && t <= 36000;
const okId = (c) => typeof c === 'string' && /^[a-z]{2,12}$/.test(c);

export function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const ds = Math.floor(sec * 10), d = ds % 10, s = Math.floor(ds / 10) % 60, m = Math.floor(ds / 600) % 60, h = Math.floor(ds / 36000);
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}.${d}`;
}

// ---- local ----
export function addLocal(S, course, entry) {
  S.times = S.times || {};
  const L = (S.times[course] = S.times[course] || []);
  L.push(entry); L.sort((a, b) => a.t - b.t);
  const keep = L.slice(0, MAX_LOCAL); S.times[course] = keep;
  return keep.indexOf(entry); // -1 : hors du top
}
export function renameLocal(S, course, entry, name) { const L = S.times?.[course] || []; const e = L.find(x => x.at === entry.at && x.t === entry.t); if (e) e.n = name; }
export function bestLocal(S, course, name) { const L = (S.times?.[course] || []).filter(x => x.n === name); return L.length ? L[0].t : null; }

// ---- partagé ----
let sharedP = null;
function withTimeout(p, ms) { return Promise.race([p, new Promise(r => setTimeout(() => r(undefined), ms))]); }
export function shared() {
  if (sharedP) return sharedP;
  const c = window.claude;
  if ((!c || typeof c.use !== 'function') && globalThis.WAKA_FB) return (sharedP = webShared(globalThis.WAKA_FB));
  if (!c || typeof c.use !== 'function') return (sharedP = Promise.resolve(null));
  sharedP = (async () => {
    try {
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
      if (!db || !user) return null;
      const id = await user.id().catch(() => null);
      if (!id) return null;
      let canWrite = null; try { canWrite = await user.can('data.write'); } catch (e) { /* non précisé */ }
      return claudeBackend(db, id, canWrite);
    } catch (e) { return null; }
  })();
  return sharedP;
}
// le classement partagé met parfois longtemps à répondre : on n'attend pas plus de 12 s pour l'affichage
export async function sharedNow(ms = 12000) { const r = await withTimeout(shared(), ms); return r === undefined ? 'wait' : r; }

let writing = Promise.resolve();
// enregistre le meilleur chrono du joueur pour ce parcours dans son propre document
export function pushShared(name, course, t, char) {
  writing = writing.then(async () => {
    const sh = await shared(); if (!sh || sh.canWrite === false) return 'off';
    const snap = await withTimeout(sh.getMine(), 15000);
    if (!snap) return 'skip'; // pas de lecture fraîche : on n'écrase rien
    const old = snap.data;
    const b = {};
    if (old && old.b && typeof old.b === 'object') for (const k of COURSES) { const v = old.b[k]; if (v && okTime(v.t)) b[k] = { t: v.t, c: okId(v.c) ? v.c : '', at: String(v.at || '').slice(0, 12) }; }
    const prev = b[course];
    const better = !prev || t < prev.t;
    if (better) b[course] = { t: Math.round(t * 10) / 10, c: okId(char) ? char : '', at: new Date().toISOString().slice(0, 10) };
    const nm = cleanName(name) || 'Joueur';
    if (!better && old && old.n === nm) return 'same';
    await sh.setMine({ n: nm, b });
    return 'ok';
  }).catch(() => 'err');
  return writing;
}
// course : parcours affiché (la version web ne lit que celui-là, les meilleurs d'abord)
export async function readShared(course) {
  const sh = await shared(); if (!sh) return null;
  const docs = await withTimeout(sh.list(course), 12000);
  if (!docs) return null;
  const out = {}; for (const k of COURSES) out[k] = [];
  for (const d of docs) {
    const v = d.data;
    if (!v || typeof v !== 'object' || !v.b || typeof v.b !== 'object') continue;
    const n = cleanName(v.n) || '?', me = d.id === sh.id;
    for (const k of COURSES) { const e = v.b[k]; if (e && okTime(e.t)) out[k].push({ n, t: e.t, c: okId(e.c) ? e.c : '', me }); }
  }
  for (const k of COURSES) out[k].sort((a, b) => a.t - b.t);
  return out;
}

// ---- accès à la base : artefact Claude ----
function claudeBackend(db, id, canWrite) {
  return {
    id, canWrite,
    async getMine() { const snap = await db.doc('times/' + id).get(); if (!snap || snap.metadata?.fromCache) return null; return { data: snap.exists ? snap.data() : null }; },
    setMine(doc) { return db.doc('times/' + id).set(doc); },
    async list() { const qs = await db.collection('times').get(); if (!qs) return null; const out = []; for (const d of qs.docs || []) { try { out.push({ id: d.id, data: d.data() }); } catch (e) { /* illisible */ } } return out; },
  };
}

// ---- accès à la base : Firebase (version web) ----
const FB_KEY = 'waka_fb_auth';
function fromFs(v) { // valeur Firestore REST -> JS
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return String(v.stringValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('integerValue' in v) return Number(v.integerValue);
  if ('mapValue' in v) { const o = {}, f = v.mapValue.fields || {}; for (const k in f) o[k] = fromFs(f[k]); return o; }
  return null;
}
function toFs(x) {
  if (typeof x === 'number') return { doubleValue: x };
  if (x && typeof x === 'object') { const fields = {}; for (const k in x) fields[k] = toFs(x[k]); return { mapValue: { fields } }; }
  return { stringValue: String(x ?? '') };
}
async function webShared(cfg) {
  if (!cfg || typeof cfg.apiKey !== 'string' || !/^[a-z0-9-]{4,40}$/.test(cfg.projectId || '')) return null;
  const KEY = encodeURIComponent(cfg.apiKey);
  const DOCS = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  const post = async (url, body, form) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' }, body: form ? new URLSearchParams(body) : JSON.stringify(body) });
    if (!r.ok) throw new Error('auth ' + r.status); return r.json();
  };
  let auth = null; try { auth = JSON.parse(localStorage.getItem(FB_KEY) || 'null'); } catch (e) { /* stockage indisponible */ }
  const keep = () => { try { localStorage.setItem(FB_KEY, JSON.stringify(auth)); } catch (e) { /* stockage indisponible */ } };
  // compte anonyme : créé à la première écriture, puis jeton rafraîchi (valable 1 h)
  async function token() {
    if (auth && auth.tok && auth.exp > Date.now() + 60000) return auth.tok;
    if (auth && auth.rt) {
      try { const j = await post(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, { grant_type: 'refresh_token', refresh_token: auth.rt }, true);
        auth = { uid: j.user_id, rt: j.refresh_token, tok: j.id_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 }; keep(); return auth.tok;
      } catch (e) { if (!/auth 4/.test(e.message)) throw e; } // jeton révoqué : nouveau compte
    }
    const j = await post(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, { returnSecureToken: true });
    auth = { uid: j.localId, rt: j.refreshToken, tok: j.idToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 }; keep(); me.id = auth.uid; return auth.tok;
  }
  const me = {
    id: auth?.uid || null, canWrite: true,
    async getMine() {
      await token();
      const r = await fetch(`${DOCS}/times/${encodeURIComponent(auth.uid)}?key=${KEY}`);
      if (r.status === 404) return { data: null };
      if (!r.ok) return null;
      const j = await r.json(); return { data: fromFs({ mapValue: { fields: j.fields || {} } }) };
    },
    async setMine(doc) {
      const tok = await token();
      const r = await fetch(`${DOCS}/times/${encodeURIComponent(auth.uid)}?key=${KEY}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ fields: toFs(doc).mapValue.fields }) });
      if (!r.ok) throw new Error('écriture ' + r.status);
    },
    async list(course) {
      const k = COURSES.includes(course) ? course : 'full';
      const r = await fetch(`${DOCS}:runQuery?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'times' }], orderBy: [{ field: { fieldPath: `b.\`${k}\`.t` }, direction: 'ASCENDING' }], limit: 50 } }) });
      if (!r.ok) return null;
      const rows = await r.json(); const out = [];
      for (const x of Array.isArray(rows) ? rows : []) { const d = x && x.document; if (!d || !d.name) continue; out.push({ id: d.name.split('/').pop(), data: fromFs({ mapValue: { fields: d.fields || {} } }) }); }
      return out;
    },
  };
  return me;
}
