// Son entièrement synthétisé (Web Audio) : musique originale, ambiances par biome, bruitages. Aucun fichier sous licence.
// Musique de l'Est (Sembong) : traits généraux des musiques de l'Est du Cameroun et des Baka ; les autres personnages ont leur style régional (voir regional()).
// La musique de l'Est s'inspire de traits généraux des musiques de l'Est du Cameroun et des Baka : polyphonie vocale en
// tuilage (« hoquet »), sauts de registre façon yodel, percussions d'eau (liquindi), harpe, sanza, cloche en 12/8.
// Ce sont des compositions originales générées par le code : aucun morceau ni enregistrement d'artiste n'est repris.
export class Sound {
  constructor() { this.ctx = null; this.music = true; this.sfxOn = true; this.step = 0; this.next = 0; this.intensity = 0; this.biome = 'road'; this.playing = false; this.amb = 0; this.bar = 0; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = .9;
      const comp = this.ctx.createDynamicsCompressor(); this.master.connect(comp); comp.connect(this.ctx.destination);
      this.mBus = this.ctx.createGain(); this.mBus.gain.value = this.music ? .55 : 0; this.mBus.connect(this.master);
      this.sBus = this.ctx.createGain(); this.sBus.gain.value = this.sfxOn ? .9 : 0; this.sBus.connect(this.master);
      this.aBus = this.ctx.createGain(); this.aBus.gain.value = this.sfxOn ? .5 : 0; this.aBus.connect(this.master);
      const len = this.ctx.sampleRate; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // nappe continue (pluie / rivière) : bruit filtré en boucle
      this.bed = this.ctx.createBufferSource(); this.bed.buffer = this.noise; this.bed.loop = true;
      this.bedF = this.ctx.createBiquadFilter(); this.bedF.type = 'lowpass'; this.bedF.frequency.value = 900;
      this.bedG = this.ctx.createGain(); this.bedG.gain.value = 0;
      this.bed.connect(this.bedF); this.bedF.connect(this.bedG); this.bedG.connect(this.aBus); this.bed.start();
      this.wireTrack();
    } catch (e) { this.ctx = null; }
  }
  // morceau choisi par le joueur (fichier de son appareil) ou fichier sous licence : remplace la musique synthétique
  setTrack(url) {
    if (this.trackEl) { this.trackEl.pause(); this.trackEl.src = ''; this.trackEl = null; if (this.trackSrc) { this.trackSrc.disconnect(); this.trackSrc = null; } }
    if (!url) return;
    const el = new Audio(); el.src = url; el.loop = true; el.preload = 'auto'; this.trackEl = el;
    if (this.ctx) this.wireTrack();
  }
  wireTrack() {
    if (!this.trackEl || this.trackSrc) return;
    try { this.trackSrc = this.ctx.createMediaElementSource(this.trackEl); const g = this.ctx.createGain(); g.gain.value = 1.4; this.trackSrc.connect(g); g.connect(this.mBus); } catch (e) { this.trackSrc = null; }
  }
  setMusic(on) { this.music = on; if (this.mBus) this.mBus.gain.value = on ? .55 : 0; }
  setSfx(on) { this.sfxOn = on; if (this.sBus) { this.sBus.gain.value = on ? .9 : 0; this.aBus.gain.value = on ? .5 : 0; } }
  osc(type, f, t, dur, vol, bus, slide, attack = .005) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .05);
  }
  nz(t, dur, vol, type, freq, bus, q = 1) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  }
  balafon(f, t, vol = .2) { // lame de bois frappée : fondamentale + partiel aigu + petit grésillement
    this.osc('triangle', f, t, .38, vol, this.mBus);
    this.osc('sine', f * 3.93, t, .08, vol * .35, this.mBus);
    this.nz(t, .05, vol * .25, 'bandpass', f * 2, this.mBus, 6);
  }
  drum(t, low, vol = .5) {
    if (low) { this.osc('sine', 130, t, .32, vol, this.mBus, .45); this.nz(t, .04, vol * .3, 'lowpass', 600, this.mBus); }
    else { this.osc('sine', 330, t, .12, vol * .5, this.mBus, .7); this.nz(t, .07, vol * .5, 'bandpass', 2200, this.mBus, 1.5); }
  }
  harp(f, t, vol = .14) { // corde pincée : attaque nette, extinction rapide, léger partiel d'octave
    this.osc('triangle', f, t, .9, vol, this.mBus, .995, .003);
    this.osc('sine', f * 2, t, .35, vol * .3, this.mBus);
  }
  sanza(f, t, vol = .12) { // lamelle de sanza : fondamentale, partiel métallique, grésillement des capsules
    this.osc('sine', f, t, .5, vol, this.mBus);
    this.osc('sine', f * 5.4, t, .05, vol * .25, this.mBus);
    this.nz(t, .09, vol * .25, 'bandpass', 3200, this.mBus, 4);
  }
  water(t, deep, vol = .5) { // percussion d'eau : coup creux grave (main en coupe) ou claque aiguë
    if (deep) { this.osc('sine', 150, t, .28, vol, this.mBus, .4); this.nz(t, .12, vol * .35, 'lowpass', 380, this.mBus); }
    else { this.osc('sine', 420, t, .09, vol * .35, this.mBus, .55); this.nz(t, .1, vol * .4, 'bandpass', 1100, this.mBus, 1.2); }
  }
  sticks(t, vol = .12) { this.nz(t, .04, vol, 'bandpass', 2600, this.mBus, 5); this.osc('square', 1400, t, .03, vol * .25, this.mBus); }
  voice(f, t, dur, vol, jump = 0, vowel = 0) { // voix synthétique (deux formants) ; jump : saut de registre en cours de note (yodel)
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
    if (jump) { const tj = t + dur * .45; o.frequency.setValueAtTime(f, tj); o.frequency.exponentialRampToValueAtTime(f * jump, tj + .04); }
    lfo.frequency.value = 5.2; lg.gain.value = f * .012; lfo.connect(lg); lg.connect(o.frequency);
    const F = vowel ? [[480, 7], [820, 9]] : [[760, 6], [1150, 8]];
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol, t + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    for (const [ff, q] of F) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = jump ? ff * 1.15 : ff; bp.Q.value = q; o.connect(bp); bp.connect(g); }
    g.connect(this.mBus); o.start(t); lfo.start(t); o.stop(t + dur + .05); lfo.stop(t + dur + .05);
  }
  // --- instruments des styles régionaux (tous synthétisés) ---
  kick(t, vol = .6) { this.osc('sine', 120, t, .28, vol, this.mBus, .35); this.nz(t, .02, vol * .3, 'lowpass', 900, this.mBus); }
  snare(t, vol = .3) { this.nz(t, .14, vol, 'bandpass', 1800, this.mBus, .8); this.osc('triangle', 220, t, .08, vol * .5, this.mBus, .7); }
  clap(t, vol = .22) { for (let k = 0; k < 3; k++) this.nz(t + k * .011, .06, vol, 'bandpass', 1500, this.mBus, 1.5); }
  hat(t, vol = .05, open = false) { this.nz(t, open ? .18 : .035, vol, 'highpass', 7000, this.mBus); }
  shaker(t, vol = .04) { this.nz(t, .06, vol, 'bandpass', 5200, this.mBus, 1.2); }
  bass(f, t, dur, vol = .3) { this.osc('sine', f, t, dur, vol, this.mBus, 0, .004); this.osc('triangle', f * 2, t, dur * .4, vol * .25, this.mBus, 0, .004); }
  guitar(f, t, vol = .07, dur = .22) { // guitare électrique claire, notes piquées
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; o2.type = 'square'; o2.frequency.value = f * 1.004; lp.type = 'lowpass'; lp.Q.value = 2;
    lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.mBus); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
  }
  brass(fs, t, dur, vol = .04) { // accord de cuivres
    for (const f of fs) { const c = this.ctx, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass';
      lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(2400, t + .06); lp.frequency.linearRampToValueAtTime(1200, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(this.mBus); o.start(t); o.stop(t + dur + .05); }
  }
  shawm(f, t, dur, vol = .045, orn = 0) { // hautbois sahélien (type algaita) : son nasal, vibrato, appoggiature
    const c = this.ctx, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(), b1 = c.createBiquadFilter(), b2 = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(orn ? f * Math.pow(2, orn / 12) : f, t); if (orn) o.frequency.exponentialRampToValueAtTime(f, t + .08);
    lfo.frequency.value = 6; lg.gain.value = f * .015; lfo.connect(lg); lg.connect(o.frequency);
    b1.type = 'bandpass'; b1.frequency.value = 1300; b1.Q.value = 3; b2.type = 'bandpass'; b2.frequency.value = 2700; b2.Q.value = 4;
    o.connect(b1); o.connect(b2); b1.connect(g); b2.connect(g);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .04); g.gain.setValueAtTime(vol, t + dur * .8); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    g.connect(this.mBus); o.start(t); lfo.start(t); o.stop(t + dur + .05); lfo.stop(t + dur + .05);
  }
  lute(f, t, vol = .1) { // luth à cordes pincées (type hoddu) : attaque sèche
    this.osc('triangle', f, t, .35, vol, this.mBus, .998, .002); this.osc('sawtooth', f * 2, t, .06, vol * .2, this.mBus); this.nz(t, .02, vol * .4, 'bandpass', f * 4, this.mBus, 8);
  }
  talk(t, f0, bend, vol = .3) { // tambour d'aisselle : la hauteur glisse
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * bend, t + .18);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(g); g.connect(this.mBus); o.start(t); o.stop(t + .35);
    this.nz(t, .03, vol * .3, 'bandpass', 900, this.mBus, 2);
  }
  agogo(t, hi, vol = .05) { this.osc('square', hi ? 1320 : 990, t, .09, vol, this.mBus); this.osc('sine', hi ? 2640 : 1980, t, .05, vol * .5, this.mBus); }
  whistle(f, t, dur, vol = .035) { this.osc('sine', f, t, dur, vol, this.mBus, 1.06, .01); }
  // --- styles régionaux, joués selon le personnage choisi (compositions originales générées par le code) ---
  // sawa : groove inspiré du makossa (basse syncopée, guitares piquées, charleston, cuivres) ; nw : njang des Grassfields (balafon en
  // tuilage, hochets, cloche en 12/8, appel et réponse) ; ouest : ben skin / mangambeu bamiléké (shuffle rapide, riff de guitare) ;
  // nord : musique sahélienne (luth pincé, tambour d'aisselle, calebasse, hautbois). L'Est garde la musique d'origine (traits baka).
  regional(style, calm, I, t, i, bar, spb) {
    const n = s => 440 * Math.pow(2, s / 12);
    if (style === 'sawa') {
      const roots = [-21, -28, -26, -28], ch = [[3, 7, 10], [8, 12, 15], [10, 14, 17], [8, 12, 15]], b4 = bar % 4, R = roots[b4], C = ch[b4];
      const bp = { 0: 0, 3: 12, 6: 7, 8: 0, 10: 12, 11: 9, 14: 7 };
      if (bp[i] != null && (!calm || i === 0 || i === 8 || i === 6)) this.bass(n(R + bp[i]), t, spb * 1.7, calm ? .22 : .3);
      const gp = [0, 2, 3, 5, 6, 8, 10, 11, 13, 14], gi = gp.indexOf(i);
      if (gi >= 0 && (!calm || i % 2 === 0)) this.guitar(n(C[[0, 1, 2, 1, 0, 2, 1, 2, 0, 1][gi]]), t, calm ? .045 : .06 + I * .02);
      if (!calm && I > .45 && (i === 4 || i === 12)) this.guitar(n(C[2] + 12), t, .035, .3);
      if (calm) { if (i === 4 || i === 12) this.hat(t, .035); return; }
      if (i === 0 || i === 8 || (I > .4 && i === 11)) this.kick(t, .55);
      if (i === 4 || i === 12) { this.snare(t, .22); this.clap(t, .12); }
      if (i % 2 === 0 || I > .55) this.hat(t, i % 4 === 2 ? .06 : .035, i === 14);
      if ((b4 === 3 && (i === 12 || i === 14)) || (bar % 8 === 0 && i === 0)) this.brass(C.map(x => n(x - 12)), t, spb * 1.6, .035);
    } else if (style === 'ouest') {
      const S = [-7, -4, -2, 0, 3, 5, 8, 10, 12], rA = [5, null, 4, 5, 3, null, 4, null, 5, null, 4, 3, 2, null, 3, null], rB = [6, null, 5, 6, 4, null, 5, null, 3, null, 4, 5, 4, null, 2, null];
      const riff = bar % 2 ? rB : rA, sw = i % 2 ? spb * .18 : 0, tt = t + sw;
      if (riff[i] != null && (!calm || i % 2 === 0)) this.guitar(n(S[riff[i]]), tt, calm ? .045 : .065, .18);
      if (!calm && I > .5 && riff[i] != null) this.balafon(n(S[riff[i]] + 12), tt, .05);
      const bp = { 0: -31, 3: -31, 6: -24, 8: -31, 11: -21, 14: -24 };
      if (bp[i] != null && (!calm || i === 0 || i === 8)) this.bass(n(bp[i]), tt, spb * 1.5, calm ? .2 : .28);
      if (calm) { if (i % 4 === 2) this.shaker(tt, .04); return; }
      if (i === 0 || i === 6 || i === 8 || i === 14) this.kick(tt, .5);
      if (i === 4 || i === 12) this.snare(tt, .26); else if (i === 7 || i === 15) this.snare(tt, .07);
      this.hat(tt, i % 4 === 2 ? .06 : .03);
      if (bar % 4 === 3 && (i === 12 || i === 14)) this.whistle(n(17), tt, spb * 1.2);
    } else if (style === 'nw') {
      const PN = [-14, -12, -10, -7, -5, -2, 0, 2, 5, 7, 10, 12], A = [[6, 8, 7, 6, 9, 8, 6, 5], [5, 7, 6, 5, 8, 7, 5, 4], [6, 8, 9, 10, 9, 8, 7, 6], [4, 6, 5, 4, 7, 6, 5, 4]][bar % 4];
      const sa = [0, 2, 3, 5, 6, 8, 9, 11].indexOf(i);
      if (sa >= 0) this.balafon(n(PN[A[sa]]), t, calm ? .12 : .16);
      if (!calm && [1, 4, 7, 10].includes(i)) this.balafon(n(PN[[9, 10, 9, 11][(i - 1) / 3]]), t, .09);
      if (i === 0) this.balafon(n(PN[[0, 2, 1, 3][bar % 4]]), t, .14);
      this.shaker(t, i % 3 === 0 ? (calm ? .035 : .06) : (calm ? .015 : .03));
      if (calm) return;
      if ([1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1][i]) this.agogo(t, i % 2 === 0, .04 + I * .02);
      if (i === 0 || i === 7) this.drum(t, true, .45); if ((i === 3 || i === 9 || i === 10) && I > .25) this.drum(t, false, .35);
      if (bar % 4 === 0 && (i === 0 || i === 3 || i === 6)) this.voice(n(PN[[10, 9, 8][i / 3]]), t, spb * 2.6, .045, 0, 1);
      if (bar % 4 === 1 && (i === 0 || i === 6)) this.voice(n(PN[[8, 6][i / 6]]), t, spb * 4, .04, 0, 0);
    } else if (style === 'nord') {
      const S = [-12, -9, -7, -5, -2, 0, 3, 5, 7, 10, 12], L = [[5, 7, 5, 4, 5, 7, 8, 7], [4, 5, 4, 2, 4, 5, 7, 5], [5, 7, 8, 9, 8, 7, 5, 4], [2, 4, 5, 4, 2, 1, 2, 0]][bar % 4];
      const sl = [0, 1, 3, 4, 6, 7, 9, 10].indexOf(i);
      if (sl >= 0 && (!calm || i % 3 === 0)) this.lute(n(S[L[sl]] - 12), t, calm ? .09 : .11);
      if (i === 0) this.lute(n(S[0] - 12), t, .12);
      const td = { 0: [140, .8], 2: [110, 1.5], 5: [160, .7], 6: [120, 1.4], 9: [150, .8], 11: [100, 1.6] };
      if (td[i] && (!calm || i === 0 || i === 6)) this.talk(t, td[i][0], td[i][1], calm ? .2 : .3);
      if (i === 0 || i === 6) this.water(t, true, calm ? .25 : .4); else if (!calm && (i === 3 || i === 9)) this.water(t, false, .3);
      if (!calm && I > .3 && (i === 3 || i === 9)) this.clap(t, .1);
      const ph = [[0, 0, 9, 5, 2], [0, 6, 8, 3, 0], [0, 9, 7, 3, 0], [1, 0, 5, 6, 0], [1, 6, 7, 3, 2], [1, 9, 8, 3, 0], [2, 0, 10, 4, 2], [2, 4, 9, 2, 0], [2, 6, 8, 3, 0], [2, 9, 7, 3, 0], [3, 0, 5, 9, 2]];
      if (!calm || bar % 8 < 4) for (const [b, st, k, d, o] of ph) if (bar % 4 === b && i === st) this.shawm(n(S[k]), t, spb * d, calm ? .03 : .045, o);
    }
  }
  // --- musique adaptative, en 12/8 ---
  // trois climats : « calme » (menu, harpe et voix), « route » (sanza, percussions d'eau, voix en tuilage), « forêt » (polyphonie et eau).
  tick(state) {
    if (!this.ctx) return;
    const c = this.ctx; this.playing = state.playing; this.intensity = state.intensity; this.biome = state.biome;
    const style = state.style || 'est'; if (style !== this.style) { this.style = style; this.step = 0; }
    const mood = !this.playing ? 'calm' : ['forest', 'plantation', 'bridge'].includes(this.biome) ? 'forest' : 'road';
    const grid = style === 'sawa' || style === 'ouest' ? 4 : 3, per = grid * 4; // doubles croches en 4/4, croches en 12/8
    const tempo = { est: [84, 100, 22], sawa: [96, 118, 12], ouest: [100, 126, 14], nw: [92, 114, 16], nord: [76, 98, 16] }[style] || [84, 100, 22];
    const bpm = mood === 'calm' ? tempo[0] : tempo[1] + this.intensity * tempo[2], spb = 60 / bpm / grid;
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    const P = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784]; // pentatonique (la, do, ré, mi, sol)
    const roots = [0, 3, 2, 0], bars = [[5, 7, 6, 5], [8, 6, 5, 4], [7, 5, 6, 8], [5, 4, 2, 5]];
    const bell = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1];
    while (this.next < c.currentTime + .12) {
      const t = this.next, i = this.step % per, bar = (this.step / per | 0), b4 = bar % 4, r = roots[b4];
      if (this.trackEl) { // morceau du joueur : on ne joue pas la musique synthétique
        const want = this.music && state.musicOn && this.ctx.state === 'running';
        if (want && this.trackEl.paused) this.trackEl.play().catch(() => {}); else if (!want && !this.trackEl.paused) this.trackEl.pause();
      } else if (this.music && state.musicOn && style !== 'est') {
        this.regional(style, mood === 'calm', this.intensity, t, i, bar, spb);
      } else if (this.music && state.musicOn) {
        if (mood === 'calm') {
          if (i % 3 === 0) this.harp(P[(r + [0, 2, 4, 2][i / 3]) % 10] / (i === 0 ? 2 : 1), t, .12);
          if (i === 6 && bar % 2) this.harp(P[(r + 5) % 10], t, .08);
          if (i === 0 && bar % 4 === 1) this.voice(P[r + 4], t, spb * 5, .05, 1.5, 1);
          if (i === 9) this.water(t, true, .25);
        } else {
          const I = this.intensity;
          if (bell[i]) this.sticks(t, .08 + I * .04);
          if (i % 3 === 0) this.nz(t, .05, .06, 'highpass', 6500, this.mBus); else if (I > .3) this.nz(t, .03, .03, 'highpass', 7500, this.mBus);
          if (i === 0 || i === 7) this.water(t, true, .5); // percussions d'eau
          if (i === 3 || i === 5 || i === 10 || (I > .5 && i === 11)) this.water(t, false, .4);
          if (i === 0 || i === 6) this.harp(P[r] / 2, t, .18); // basse à la harpe
          if (mood === 'road') { // ostinato de sanza, plus dense quand ça accélère
            const pat = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, I > .4 ? 1 : 0];
            if (pat[i]) this.sanza(P[Math.min(9, r + [4, 5, 6, 5, 7, 6][(i + bar) % 6])], t, .09 + I * .04);
          }
          // voix en tuilage : la voix 1 lance une cellule, la voix 2 répond dans les silences ; sauts de registre (yodel)
          const v1 = bars[b4], vol = mood === 'forest' ? .065 : .045;
          if (i === 0 || i === 4 || i === 8) this.voice(P[Math.min(9, v1[i / 4])], t, spb * 1.6, vol, i === 4 ? 1.5 : 0, 0);
          if ((i === 2 || i === 6 || i === 10) && (mood === 'forest' || I > .35)) this.voice(P[Math.min(9, v1[(i - 2) / 4 + 1] - 2)], t, spb * 1.4, vol * .85, i === 6 ? 1.33 : 0, 1);
          if (mood === 'forest' && i === 9 && bar % 2) this.voice(P[9], t, spb * 2.5, vol * .7, .75, 0);
          if (I > .65 && i % 4 === 1) this.balafon(P[Math.min(9, r + 6)], t, .07);
        }
      }
      this.next += spb; this.step++;
    }
    // ambiances
    this.amb -= 1 / 60;
    const b = this.biome;
    if (this.amb <= 0 && this.sfxOn) {
      const t = c.currentTime;
      if (b === 'forest' || b === 'plantation' || b === 'bridge') { // oiseaux
        const f0 = 2200 + Math.random() * 1800, n = 2 + (Math.random() * 4 | 0);
        for (let k = 0; k < n; k++) this.osc('sine', f0 * (1 + k * .08), t + k * .09, .08, .05, this.aBus, Math.random() < .5 ? 1.4 : .7);
        this.amb = .6 + Math.random() * 1.4;
      } else if (b === 'village' || b === 'town' || b === 'arrival') { // marché : brouhaha, klaxon de moto
        this.nz(t, .25, .05, 'bandpass', 500 + Math.random() * 600, this.aBus, 3);
        if (Math.random() < .15) { this.osc('square', 520, t, .12, .04, this.aBus); this.osc('square', 520, t + .16, .12, .04, this.aBus); }
        this.amb = .3 + Math.random() * .6;
      } else { if (Math.random() < .2 && this.playing) this.osc('sawtooth', 70 + Math.random() * 30, t, 1.2, .03, this.aBus, 1.6, .4); this.amb = 1 + Math.random() * 2; }
    }
    const bedTarget = (state.rain ? .22 : 0) + (b === 'bridge' ? .14 : 0);
    this.bedG.gain.value += (bedTarget - this.bedG.gain.value) * .05;
    this.bedF.frequency.value = state.rain ? 2400 : 700;
  }
  play(name, arg) {
    if (!this.ctx || !this.sfxOn) return;
    const t = this.ctx.currentTime, S = this.sBus;
    switch (name) {
      case 'tap': this.osc('triangle', 660, t, .09, .07, S); this.osc('sine', 2594, t, .03, .025, S); this.nz(t, .025, .03, 'bandpass', 1300, S, 5); break; // touche d'interface : petit « tok » de bois
      case 'coin': { const k = Math.pow(2, (arg || 0) / 12); this.osc('square', 1318 * k, t, .07, .06, S); this.osc('square', 1975 * k, t + .05, .1, .05, S); break; } // arg : demi-tons, monte quand on enchaîne les pièces
      case 'jump': this.osc('triangle', 260, t, .2, .14, S, 2.2); this.nz(t, .12, .05, 'bandpass', 1400, S); break;
      case 'slide': this.nz(t, .3, .12, 'bandpass', 900, S, .8); break;
      case 'lane': this.nz(t, .09, .06, 'highpass', 2500, S); break;
      case 'near': this.nz(t, .28, .14, 'bandpass', 1200, S, 2.6); this.osc('triangle', 784, t + .06, .12, .05, S, 1.6); this.osc('triangle', 1175, t + .14, .16, .05, S); break; // souffle + deux notes : « frôlé ! »
      case 'turn': this.nz(t, .2, .1, 'bandpass', 1800, S, 1.2); this.osc('triangle', 500, t, .15, .06, S, 1.5); break;
      case 'stumble': this.osc('sine', 160, t, .25, .3, S, .5); this.nz(t, .15, .15, 'lowpass', 500, S); break;
      case 'crash': this.osc('sine', 110, t, .5, .45, S, .4); this.nz(t, .4, .3, 'lowpass', 700, S); this.osc('triangle', 880, t + .15, .5, .06, S, .5); break;
      case 'splash': this.nz(t, .35, .25, 'lowpass', 1600, S); this.nz(t + .05, .2, .1, 'highpass', 3000, S); break;
      case 'power': [523, 659, 784, 1046].forEach((f, i) => this.osc('square', f, t + i * .06, .14, .05, S)); break;
      case 'treasure': [392, 523, 659, 784, 1046].forEach((f, i) => this.balafon(f, t + i * .09, .25)); break;
      case 'beep': this.osc('square', arg || 660, t, .18, .08, S); break;
      case 'go': [523, 659, 784].forEach(f => this.osc('square', f, t, .45, .06, S)); this.drum(t, true, .6); break;
      case 'horn': this.osc('sawtooth', 330, t, .5, .06, S); this.osc('sawtooth', 392, t, .5, .05, S); break;
      case 'engine': this.osc('sawtooth', 60, t, 1.6, .05, S, 1.8, .5); break;
      case 'step': if (arg === 'splash') { this.nz(t, .18, .09, 'bandpass', 1800, S, .8); this.nz(t + .03, .12, .05, 'highpass', 3500, S); break; }
        this.nz(t, .04, .045, arg === 'wood' ? 'bandpass' : 'lowpass', arg === 'wood' ? 900 : arg === 'dirt' ? 500 : 1200, S, 2); break;
      case 'combo': this.balafon(784 + (arg || 0) * 40, t, .15); break;
      case 'whistle': for (let k = 0; k < 2; k++) { this.osc('sine', 2900, t + k * .28, .22, .09, S, 1.04); this.osc('sine', 3120, t + k * .28, .22, .04, S); } break;
      case 'gorilla': for (let k = 0; k < 7; k++) { this.osc('sine', 95 - k * 3, t + k * .075, .09, .16, S, .6); this.nz(t + k * .075, .05, .05, 'lowpass', 300, S); } this.osc('sawtooth', 110, t + .62, .45, .05, S, .7, .05); break; // tambourinage sur la poitrine, puis grognement
      case 'food': this.sanza(880, t, .14); this.sanza(1174, t + .08, .12); break;
      case 'cheer': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.balafon(f, t + i * .12, .2)); break;
    }
  }
}
