'use strict';
/* The fight itself. Pure rules: no drawing, sound or browser calls, and the same seed and
   inputs always give the same match. The page reads sim.ev after each step to react. */
(() => {
const D = globalThis.FF, N = D.NORMALS;
const I = { L: 1, R: 2, U: 4, D: 8, P: 16, K: 32, B: 64, G: 128, S: 256, C: 512, T: 1024 };
const W = 1600, GAP = 860, MARKS = [620, 980], HP = 1000, SEC = 60, GRAV = .85, BUF = 9;
const SCALE = [1, .9, .8, .7, .6, .5];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function fighter(id, i) {
  return { i, id, d: D.FIGHTERS[id], x: MARKS[i], y: 0, vx: 0, vy: 0, push: 0, face: i ? -1 : 1, st: 'idle', t: 0, mv: null, chain: '', conn: '', hits: 0, combo: 0,
    hp: HP, shield: 0, taali: 0, pop: false, cut: false, healed: false, mass: true, armor: 0, stun: 0, buf: null, prev: 0, tap: 0, tapT: 99, taps: 0, airHit: false,
    lastHurt: 0, hurt: 0, total: 0, best: 0, lowest: HP, supers: 0, pick: '', ready: false, wins: 0, inv: 0, whiffs: 0 };
}
function create(o) {
  const s = { f: 0, seed: (o.seed >>> 0) || 1, stage: o.stage || 'set', mode: o.mode || 'cpu', fair: !!o.fair, gentle: o.gentle | 0, boost: o.boost | 0, a: [fighter(o.a, 0), fighter(o.b, 1)],
    phase: 'intro', pt: 0, round: 1, climax: false, clock: 60 * SEC, freeze: 0, flash: null, cutT: 0, cine: null, thr: null, jam: 0, proj: [], traps: [], evt: null, winner: -1, last: null, ev: [], quiet: 0, first: false };
  s.tw = D.TWISTS[o.twist] || {}; if (s.tw.big) s.a[1].big = s.tw.big;
  // boost: index + 1 of a new player whose first super fills at double speed.
  // gentle: index + 1 of the human whose CPU rival must go easy.
  s.mul = [s.gentle === 2 ? .5 : 1, s.gentle === 1 ? .5 : 1];
  begin(s); return s;
}
const rnd = (s) => { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed / 4294967296; };
const emit = (s, type, o) => s.ev.push(Object.assign({ type }, o));
const maxHp = (s, f) => Math.round((s.climax ? 300 : HP) * (s.tw.hp ? s.tw.hp[f.i] : 1));

function begin(s) {
  s.clock = (s.climax ? 20 : 60) * SEC; s.phase = 'intro'; s.pt = 0; s.proj = []; s.traps = []; s.cine = s.flash = s.thr = null; s.freeze = s.cutT = s.jam = s.quiet = 0; s.first = false;
  s.evt = s.fair || s.mode === 'practice' || s.climax ? null : { at: Math.floor((25 + rnd(s) * 15) * SEC), on: false, warned: false, x: -70, done: false };
  for (const f of s.a) {
    Object.assign(f, { x: MARKS[f.i], y: 0, vx: 0, vy: 0, push: 0, face: f.i ? -1 : 1, st: 'idle', t: 0, mv: null, chain: '', conn: '', hits: 0, combo: 0, hp: maxHp(s, f), max: maxHp(s, f), shield: 0, pop: false, mass: true, armor: 0, stun: 0, buf: null, inv: 0, hurt: 0, lastHurt: 0, ready: false, whiffs: 0 });
    if (f.pick === 'samosa') f.shield = 80;
    if (f.pick === 'cola') gain(s, f, 25);
    if (f.pick === 'popcorn') f.pop = true;
    f.pick = '';
    if (s.tw.full || (s.tw.drama && f.i)) gain(s, f, 100);
    if (f.id === 'sher') gain(s, f, 10);
    if (s.mode === 'practice') f.taali = 100;
  }
  emit(s, 'round', { n: s.round, climax: s.climax });
}
function gain(s, f, n) { if (s.boost === f.i + 1 && !f.supers) n *= 2; const was = f.taali; f.taali = Math.min(100, f.taali + n); if (was < 100 && f.taali >= 100) emit(s, 'ready', { i: f.i }); }
const set = (f, st) => { f.st = st; f.t = 0; };
const free = (f) => f.st === 'idle' || f.st === 'walk' || f.st === 'crouch' || f.st === 'guard';
const back = (f, inp) => !!(inp & (f.face > 0 ? I.L : I.R));
const fwd = (f, inp) => !!(inp & (f.face > 0 ? I.R : I.L));
const tall = (f) => (f.st === 'crouch' || (f.st === 'attack' && f.mv.key === 'sweep') || (f.st === 'block' && f.low) ? 122 : 185);

/* ---------- Starting moves ---------- */
function start(s, f, mv) {
  f.mv = mv; f.conn = ''; f.armor = mv.armor || 0; set(f, 'attack'); f.buf = null; s.quiet = 0;
  if (mv.sup) {
    f.taali = s.mode === 'practice' ? 100 : 0; f.supers++;
    s.flash = { i: f.i, t: 0, len: f.supers > 1 ? 26 : 55 }; emit(s, 'super', { i: f.i });
  } else emit(s, 'move', { i: f.i, key: mv.key });
}
const can = (s, f, mv) => !(mv.proj && s.proj.some((p) => p.own === f.i && p.kind === mv.proj)) && !(mv.trap && s.traps.filter((t) => t.own === f.i).length >= 2);
function act(s, f) {
  const b = f.buf; if (!b) return false;
  const M = f.d.moves;
  if (b.b === 'S') { if (f.taali < 100 && s.mode !== 'practice') { f.buf = null; return false; } start(s, f, M.S); return true; }
  if (b.b === 'G') { start(s, f, N.grab); f.chain = ''; return true; }
  if (b.b === 'T') { f.buf = null; set(f, 'taunt'); emit(s, 'taunt', { i: f.i }); return true; }
  if (b.b === 'P' || b.b === 'K') {
    if (b.d === 'd' && b.b === 'K') { start(s, f, N.sweep); f.chain = ''; return true; }
    const sp = b.d === 'd' ? M.dP : b.d === 'f' ? M['f' + b.b] : null;
    if (sp && can(s, f, sp)) { start(s, f, sp); f.chain = ''; return true; }
    start(s, f, N[b.b]); f.chain = b.b; return true;
  }
  return false;
}
function cancel(s, f) {
  const b = f.buf; if (!b || !f.conn || !f.chain) return;
  const M = f.d.moves;
  if (b.b === 'S') { if (f.taali >= 100 || s.mode === 'practice') { start(s, f, M.S); f.chain = ''; } return; }
  if (b.b !== 'P' && b.b !== 'K') return;
  const sp = b.d === 'd' ? (b.b === 'K' ? N.sweep : M.dP) : b.d === 'f' ? M['f' + b.b] : null;
  const next = f.chain + b.b;
  if (sp && sp.key !== 'sweep' && can(s, f, sp)) { start(s, f, sp); f.chain = ''; } else if (D.CHAINS.includes(next)) { start(s, f, N[b.b]); f.chain = next; }
}

/* ---------- Per-frame control ---------- */
function press(s, f, inp) {
  const e = inp & ~f.prev; f.prev = inp; f.edge = e;
  const d = inp & I.D ? 'd' : fwd(f, inp) ? 'f' : '';
  for (const k of ['P', 'K', 'G', 'T', 'S']) if (e & I[k]) f.buf = { b: k, d, n: BUF };
  if (e & I.C) f.wantCut = 6; else if (f.wantCut) f.wantCut--;
  const dir = e & I.L ? I.L : e & I.R ? I.R : 0; f.tapT++;
  if (dir) { f.dashDir = dir === f.tap && f.tapT < 15 ? dir : 0; f.tap = dir; f.tapT = 0; } else if (f.tapT > 5) f.dashDir = 0;
  return e;
}
function control(s, f, o, inp) {
  const spd = 4.3 * (s.tw.speed || 1) * f.d.speed * (f.id === 'seeti' && s.clock < 15 * SEC && s.mode !== 'practice' ? 1.1 : 1) * (f.d.rage && f.hp < 300 ? f.d.rage : 1);
  f.t++; if (f.inv) f.inv--;
  if (f.buf && --f.buf.n < 0) f.buf = null;
  switch (f.st) {
    case 'idle': case 'walk': case 'crouch': case 'guard': {
      f.face = o.x >= f.x ? 1 : -1; f.vx = 0; f.hits = 0;
      if (act(s, f)) return;
      if (inp & I.B) { if (f.st !== 'guard') set(f, 'guard'); f.low = !!(inp & I.D); return; }
      if (inp & I.D) { if (f.st !== 'crouch') set(f, 'crouch'); return; }
      const mv = (inp & I.R ? 1 : 0) - (inp & I.L ? 1 : 0);
      if (inp & I.U) { set(f, 'jump'); f.vy = 16.6; f.vx = mv * spd * 1.35; f.airHit = false; f.mv = null; f.y = .1; emit(s, 'jump', { i: f.i }); return; }
      if (f.dashDir) { f.dashV = f.dashDir === I.R ? 1 : -1; f.dashDir = 0; set(f, 'dash'); emit(s, 'dash', { i: f.i }); return; }
      if (mv) { if (f.st !== 'walk') set(f, 'walk'); f.back = mv !== f.face; f.vx = mv * spd * (f.back ? .8 : 1); } else if (f.st !== 'idle') set(f, 'idle');
      return;
    }
    case 'dash':
      f.vx = f.dashV * (f.dashV === f.face ? 10.5 : 9.5) * (.7 + f.d.speed * .3) * (1 - f.t / 26);
      if (f.dashV === f.face && f.t > 5 && act(s, f)) return;
      if (f.t >= 15) { f.vx = 0; set(f, 'idle'); }
      return;
    case 'jump':
      if (!f.mv && f.buf && (f.buf.b === 'P' || f.buf.b === 'K')) { f.mv = N.air; f.at = 0; f.conn = ''; f.buf = null; emit(s, 'move', { i: f.i, key: 'air' }); }
      if (f.mv) f.at++;
      return;
    case 'attack': attack(s, f, o); return;
    case 'hit':
      if (f.wantCut && !f.cut && f.taali >= 25 && s.mode !== 'practice') { f.wantCut = 0; f.cut = true; f.taali -= 25; doCut(s, f); return; }
      if (--f.stun <= 0) { set(f, 'idle'); f.hits = 0; }
      return;
    case 'block': if (--f.stun <= 0) set(f, 'idle'); return;
    case 'fall': if (f.y <= 0 && f.vy <= 0) { f.y = 0; f.vx = 0; set(f, 'down'); emit(s, 'land', { i: f.i }); } return;
    case 'down': f.vx = 0; if (f.t > 24 || (f.t > 10 && f.buf)) { set(f, 'rise'); f.buf = null; f.inv = 22; } return;
    case 'rise': if (f.t > 14) { set(f, 'idle'); f.hits = 0; } return;
    case 'taunt': if (f.t >= 50) { gain(s, f, f.i && s.tw.drama || f.d.tauntGain || 15); set(f, 'idle'); } return;
  }
}
function attack(s, f, o) {
  const m = f.mv, a = m.st, end = m.st + m.ac + m.rc;
  f.vx = 0;
  const on = f.t > a && f.t <= a + m.ac;
  if (m.dash) {
    if (m.walk) { if (f.t < a + m.ac) f.vx = f.face * m.dash * .55; } else if (on && !f.conn) f.vx = f.face * m.dash;
    if (m.swing) f.y = f.t > 4 && f.t <= a + m.ac ? Math.sin((f.t - 4) / (a + m.ac - 4) * Math.PI) * 95 : 0;
  }
  if (f.t === a + 1) {
    if (m.proj) {
      const fast = f.id === 'prem' && s.pt - f.lastHurt > 3 * SEC;
      s.proj.push(m.proj === 'curl' ? { kind: 'curl', own: f.i, x: f.x + f.face * 50, y: 60, vx: f.face * 7.4, vy: 0, t: 0 } : m.proj === 'rose' ? { kind: 'rose', own: f.i, x: f.x + f.face * 60, y: 108, vx: f.face * (fast ? 11 : 8.4), vy: 0, fast, t: 0 } : { kind: 'coco', own: f.i, x: f.x + f.face * 45, y: 150, vx: f.face * 7.2, vy: 9.5, t: 0 });
      if (fast) f.lastHurt = s.pt;
      emit(s, 'throw', { i: f.i, kind: m.proj });
    }
    if (m.taali) { gain(s, f, m.taali); emit(s, 'taav', { i: f.i }); }
    if (m.trap) { s.traps.push({ own: f.i, x: clamp(f.x + f.face * 62, 40, W - 40), t: 6 * SEC }); emit(s, 'plant', { i: f.i }); }
  }
  if (m.deflect && on) for (const p of s.proj) if (p.own !== f.i && Math.abs(p.x - f.x) < 120) { p.own = f.i; p.vx = -p.vx * 1.15; if (p.kind === 'coco') p.vy = 8; p.t = 0; f.conn = 'hit'; emit(s, 'deflect', { i: f.i }); }
  if (f.conn) { cancel(s, f); if (f.mv !== m || f.st !== 'attack' || f.t === 0) return; }
  if (f.t > end) {
    f.y = 0;
    if (!f.conn && m.reach) emit(s, 'whiff', { i: f.i });
    set(f, 'idle'); f.chain = '';
  }
}
function doCut(s, f) {
  s.cutT = 40; s.proj = []; s.jam = 0;
  for (const g of s.a) { Object.assign(g, { x: MARKS[g.i], y: 0, vx: 0, vy: 0, push: 0, face: g.i ? -1 : 1, mv: null, hits: 0, stun: 0, buf: null, conn: '', chain: '' }); set(g, 'idle'); }
  emit(s, 'cut', { i: f.i });
}

/* ---------- Damage ---------- */
function hurt(s, a, v, dmg, chip) {
  if (!chip && a.pop) { a.pop = false; dmg += 60; emit(s, 'popcorn', { i: a.i }); }
  dmg = Math.round(dmg * s.mul[a.i]);
  const sh = Math.min(v.shield, dmg); v.shield -= sh;
  const real = Math.min(v.hp, dmg - sh); v.hp -= real; v.hurt += dmg; v.lastHurt = s.pt; v.lowest = Math.min(v.lowest, v.hp);
  a.total += dmg; gain(s, a, dmg / 12); gain(s, v, dmg / (v.d.hurtGain || 20));
  if (v.id === 'kobbari' && !v.healed && v.hp > 0 && v.hp < 200 && !s.climax) { v.healed = true; v.hp += 40; emit(s, 'heal', { i: v.i }); }
  return dmg;
}
const live = (f) => f.st !== 'down' && f.st !== 'rise' && f.st !== 'fall' && !f.inv;
function blocks(v, inp, lvl) {
  if (v.y > 0 || !(free(v) || v.st === 'block') || !(inp & I.B || back(v, inp))) return false;
  const low = !!(inp & I.D);
  return lvl === 'low' ? low : lvl === 'high' ? !low : lvl === 'mid';
}
function connect(s, a, v, m, inp, src) {
  // src is a projectile or a trap; otherwise the attacker's body makes contact.
  const dir = src ? (src.vx ? Math.sign(src.vx) : v.x >= src.x ? 1 : -1) : a.face;
  const left = src ? 14 : m === N.air ? 9 : m.ac + m.rc;
  if (blocks(v, inp, m.lvl)) {
    v.low = !!(inp & I.D); v.stun = Math.max(6, left + (m.blk || 0)); set(v, 'block'); v.push = dir * m.push; v.vx = 0;
    if (!src) a.conn = 'block';
    let dmg = 0;
    if (m.sup) dmg = hurt(s, a, v, m.dmg * .2, true); else if (a.d.moves[m.key] && !v.d.chipless) dmg = hurt(s, a, v, m.dmg * .1, true);
    s.freeze = Math.max(s.freeze, m.stop - 1); emit(s, 'block', { i: v.i, dmg, x: v.x, y: 115 });
    if (Math.abs(v.x - (dir > 0 ? W - 50 : 50)) < 30 && !src) a.push = -dir * m.push;
    return;
  }
  if (!src) a.conn = 'hit';
  if (m.sup) {
    s.cine = { a: a.i, t: 0, len: a.supers > 1 ? 78 : 165, imp: a.supers > 1 ? 52 : 118, x: v.x }; v.st = 'cine'; v.t = 0; v.y = 0; v.vx = v.push = 0;
    v.x = clamp(v.x, 60, W - 60); emit(s, 'cine', { i: a.i, len: s.cine.len }); return;
  }
  if (v.st !== 'hit') v.hits = 0;
  const dmg = hurt(s, a, v, m.dmg * (SCALE[v.hits] || .4)); v.hits++; a.best = Math.max(a.best, v.hits); a.combo = v.hits;
  const armoured = (v.st === 'attack' && v.armor > 0) || (v.id === 'seenu' && v.mass && v.y <= 0) || (s.tw.drama && v.i && v.st === 'taunt');
  s.freeze = Math.max(s.freeze, m.stop);
  emit(s, 'hit', { i: v.i, by: a.i, key: m.key, dmg, n: v.hits, x: (v.x * 2 + (src ? src.x : a.x)) / 3, y: m.lvl === 'low' ? 30 : m === N.air || m.key === 'K' ? 120 : 135, armoured });
  if (!s.first) { s.first = true; emit(s, 'first', {}); }
  if (armoured && v.hp > 0) { if (v.st === 'attack' && v.armor > 0) v.armor--; else v.mass = false; v.hits = 0; return; }
  v.mass = false; v.mv = null; v.chain = '';
  if (v.hp <= 0 || m.kd || v.y > 0) { set(v, 'fall'); v.vy = v.hp <= 0 ? 12 : 8.5; v.vx = dir * (v.hp <= 0 ? 7 : 4.6); v.y = Math.max(v.y, 1); }
  else { v.stun = Math.max(8, left + (m.daze && v.hits > 1 ? 0 : m.hit || 0)); set(v, 'hit'); v.push = dir * m.push; if (m.pull) { v.x = clamp(a.x + a.face * 92, 40, W - 40); v.push = 0; } }
  if (Math.abs(v.x - (dir > 0 ? W - 50 : 50)) < 30 && !src) a.push = -dir * m.push;
}
function reaches(a, v) {
  const m = a.st === 'jump' ? a.mv : a.st === 'attack' ? a.mv : null;
  if (!m || !m.reach || a.conn || !live(v) || v.st === 'cine') return null;
  const t = a.st === 'jump' ? a.at : a.t; if (t <= m.st || t > m.st + m.ac) return null;
  const dx = (v.x - a.x) * a.face; if (dx < -30 || dx > m.reach + 34) return null;
  if (m.lvl === 'grab') return v.y <= 0 && v.st !== 'hit' && v.st !== 'block' ? m : null;
  if (m.ground && v.y > 0) return null;
  const base = a.st === 'jump' || m.swing ? a.y : 0;
  return base + m.lo < v.y + tall(v) && base + m.hi > v.y ? m : null;
}

/* ---------- One step ---------- */
function step(s, inputs) {
  s.ev = []; s.f++;
  const [a, b] = s.a;
  for (const f of s.a) press(s, f, inputs[f.i] | 0);
  s.pt++;
  if (s.phase === 'intro') { if (s.pt >= (s.round === 1 && !s.climax && s.mode !== 'practice' ? 150 : 80)) { s.phase = 'fight'; s.pt = 0; for (const f of s.a) f.buf = null; emit(s, 'fight', {}); } return s.ev; }
  if (s.phase === 'ko') { for (const f of s.a) { f.t++; body(s, f); } if (s.pt > 170) after(s); return s.ev; }
  if (s.phase === 'interval') {
    for (const f of s.a) if (!f.ready) for (const k of ['P', 'K', 'B']) if (f.edge & I[k]) { f.pick = D.SNACKS[k].id; f.ready = true; emit(s, 'pick', { i: f.i }); break; }
    if (s.pt >= 5 * SEC || (s.pt > 40 && a.ready && b.ready)) { for (const f of s.a) if (!f.ready) f.pick = 'popcorn'; begin(s); }
    return s.ev;
  }
  if (s.phase === 'over') return s.ev;

  if (s.cine) { cine(s); return s.ev; }
  if (s.flash) { if (++s.flash.t >= s.flash.len) s.flash = null; return s.ev; }
  if (s.cutT) { s.cutT--; return s.ev; }
  if (s.thr) { grapple(s); return s.ev; }
  if (s.freeze) { s.freeze--; return s.ev; }
  if (s.jam) { s.jam--; if (s.jam & 1) return s.ev; }

  if (s.mode !== 'practice') s.clock--;
  if (++s.quiet === 5 * SEC) emit(s, 'idle', {});
  control(s, a, b, inputs[0] | 0); if (s.cutT) return s.ev;
  control(s, b, a, inputs[1] | 0); if (s.cutT) return s.ev;
  if (s.flash) return s.ev;
  body(s, a); body(s, b); separate(s, a, b);

  const ha = reaches(a, b), hb = reaches(b, a);
  if (ha && hb && ha.lvl === 'grab' && hb.lvl === 'grab') { a.conn = b.conn = 'block'; a.push = -a.face * 9; b.push = -b.face * 9; emit(s, 'tech', {}); }
  else {
    // A strike beats a grab; two strikes trade.
    if (ha && !(ha.lvl === 'grab' && hb)) strike(s, a, b, ha, inputs[1] | 0);
    if (hb && !(hb.lvl === 'grab' && ha) && !s.cine && !s.thr) strike(s, b, a, hb, inputs[0] | 0);
  }
  if (!s.cine && !s.thr) { shots(s, inputs); stageEvent(s); }
  if (!s.cine && !s.thr) finish(s);
  return s.ev;
}
function strike(s, a, v, m, inp) {
  if (m.lvl === 'grab') { a.conn = 'hit'; s.thr = { a: a.i, t: 0, x: v.x }; v.mv = null; set(v, 'held'); v.vx = v.push = a.push = 0; v.wantTech = 0; emit(s, 'grab', { i: a.i }); s.quiet = 0; return; }
  connect(s, a, v, m, inp);
}
function grapple(s) {
  const g = s.thr, a = s.a[g.a], v = s.a[1 - g.a]; g.t++;
  if (g.t <= 10 && v.edge & I.G) { s.thr = null; set(a, 'idle'); set(v, 'idle'); a.push = -a.face * 9; v.push = a.face * 9; a.buf = v.buf = null; emit(s, 'tech', {}); return; }
  if (g.t === 11) emit(s, 'thrown', { i: a.i });
  if (g.t === 58) {
    v.hits = 0; const dmg = hurt(s, a, v, N.grab.dmg + (a.d.grab || 0)); a.best = Math.max(a.best, 1); v.mass = false;
    emit(s, 'hit', { i: v.i, by: a.i, key: 'grab', dmg, n: 1, x: v.x, y: 80 }); if (!s.first) { s.first = true; emit(s, 'first', {}); }
    set(v, 'fall'); v.y = 20; v.vy = 8; v.vx = a.face * 6.5; set(a, 'idle'); a.mv = null; a.buf = v.buf = null; s.thr = null; finish(s);
  }
}
function cine(s) {
  const c = s.cine, a = s.a[c.a], v = s.a[1 - c.a]; c.t++; s.quiet = 0;
  if (c.t === c.imp) {
    const n = v.hits, dmg = hurt(s, a, v, a.d.moves.S.dmg * (SCALE[n] || .4)); v.hits = n + 1; a.best = Math.max(a.best, v.hits); a.combo = v.hits;
    emit(s, 'hit', { i: v.i, by: a.i, key: 'S', dmg, n: v.hits, x: v.x, y: 110 }); if (!s.first) { s.first = true; emit(s, 'first', {}); }
  }
  if (c.t >= c.len) { s.cine = null; v.mass = false; set(v, v.hp <= 0 ? 'fall' : 'down'); v.y = 0; v.vy = 0; v.vx = 0; set(a, 'idle'); a.mv = null; a.buf = v.buf = null; finish(s); }
}
function body(s, f) {
  if (f.y > 0 && !(f.st === 'attack' && f.mv && f.mv.swing)) {
    f.y += f.vy; f.vy -= GRAV * (s.tw.grav || 1) * (f.id === 'cape' && f.st === 'jump' && f.vy < 0 && f.prev & I.U ? .4 : 1);
    if (f.y <= 0) { f.y = 0; if (f.st === 'jump') { f.vy = 0; f.vx = 0; const m = f.mv; f.mv = null; if (m && !f.conn) emit(s, 'whiff', { i: f.i }); set(f, 'idle'); emit(s, 'land', { i: f.i, soft: 1 }); } }
  }
  if (Math.abs(f.push) > .3) { f.x += f.push; f.push *= .82; } else f.push = 0;
  f.x = clamp(f.x + f.vx, 50, W - 50);
}
function separate(s, a, b) {
  const d = b.x - a.x, g = Math.abs(d), min = 78;
  if (g < min && Math.abs(a.y - b.y) < 120 && a.st !== 'down' && b.st !== 'down' && a.st !== 'fall' && b.st !== 'fall') {
    const m = (min - g) / 2 * (d >= 0 ? 1 : -1); a.x -= m; b.x += m;
    if (a.x < 50) { b.x += 50 - a.x; a.x = 50; } if (a.x > W - 50) { b.x -= a.x - W + 50; a.x = W - 50; }
    if (b.x < 50) { a.x += 50 - b.x; b.x = 50; } if (b.x > W - 50) { a.x -= b.x - W + 50; b.x = W - 50; }
  } else if (g > GAP) { const m = (g - GAP) / 2 * (d >= 0 ? 1 : -1); a.x += m; b.x -= m; }
}
function shots(s, inputs) {
  for (const p of s.proj) {
    p.t++; p.x += p.vx; if (p.kind === 'coco') { p.y += p.vy; p.vy -= .52; if (p.y < 14) { p.dead = true; emit(s, 'pop', { x: p.x, y: 10, kind: 'coco' }); } }
    if (p.kind === 'curl') p.y = 26 + Math.abs(Math.cos(p.t * .11)) * 74;
    if (p.x < -40 || p.x > W + 40) p.dead = true;
    if (p.dead) continue;
    const v = s.a[1 - p.own], a = s.a[p.own];
    if (live(v) && v.st !== 'cine' && v.st !== 'held' && Math.abs(p.x - v.x) < 42 && p.y + 16 > v.y && p.y - 16 < v.y + tall(v)) { p.dead = true; connect(s, a, v, a.d.moves.fP.proj === p.kind ? a.d.moves.fP : v.d.moves.fP, inputs[v.i] | 0, p); if (s.cine) return; }
  }
  for (let i = 0; i < s.proj.length; i++) for (let j = i + 1; j < s.proj.length; j++) { const p = s.proj[i], q = s.proj[j]; if (!p.dead && !q.dead && p.own !== q.own && Math.abs(p.x - q.x) < 26 && Math.abs(p.y - q.y) < 40) { p.dead = q.dead = true; emit(s, 'pop', { x: p.x, y: p.y, kind: 'clash' }); } }
  s.proj = s.proj.filter((p) => !p.dead);
  for (const t of s.traps) {
    t.t--; const v = s.a[1 - t.own];
    if (t.t > 0 && v.y < 20 && live(v) && v.st !== 'held' && Math.abs(v.x - t.x) < 38) { t.t = 0; emit(s, 'pop', { x: t.x, y: 20, kind: 'coco' }); const own = s.a[t.own]; if (own.id === 'kobbari') connect(s, own, v, own.d.moves.dP, inputs[v.i] | 0, { x: t.x, vx: 0 }); }
  }
  s.traps = s.traps.filter((t) => t.t > 0);
}
function stageEvent(s) {
  const e = s.evt; if (!e || e.done) return;
  const gone = 60 * SEC - s.clock;
  if (!e.warned && gone >= e.at - 120) { e.warned = true; emit(s, 'warn', { stage: s.stage }); }
  if (!e.on) { if (gone >= e.at) { e.on = true; if (s.stage === 'talkies') { s.jam = 180; e.done = true; } emit(s, 'event', { stage: s.stage }); } return; }
  e.x += 6; if (e.x > W + 80) { e.done = true; return; }
  if (!e.slip && s.a.some((f) => f.y <= 0 && live(f) && Math.abs(f.x - e.x) < 44)) {
    e.slip = true; emit(s, 'slip', { x: e.x });
    for (const f of s.a) if (f.y <= 0 && live(f)) { f.mv = null; f.chain = ''; f.y = 1; f.vy = 5; f.vx = 0; set(f, 'fall'); }
  }
}

/* ---------- Rounds ---------- */
function finish(s) {
  const [a, b] = s.a;
  if (s.mode === 'practice') { for (const f of s.a) { f.taali = 100; if (f.hp <= 0) f.hp = 1; if (f.st === 'idle' && f.hp < HP && s.pt - f.lastHurt > 50) f.hp = HP; } return; }
  const ko = a.hp <= 0 || b.hp <= 0, time = s.clock <= 0;
  if (!ko && !time) return;
  const ra = a.hp / a.max, rb = b.hp / b.max; let w = ra === rb ? -1 : ra > rb ? 0 : 1;
  if (s.climax && w < 0) w = a.total >= b.total ? 0 : 1;
  if (w < 0) { a.wins++; b.wins++; } else s.a[w].wins++;
  const win = w >= 0 ? s.a[w] : null;
  s.last = { w, time: time && !ko, hp: win ? win.hp : 0, perfect: !!win && win.hurt === 0, comeback: !!win && win.lowest < 150 };
  s.phase = 'ko'; s.pt = 0; s.proj = []; s.jam = 0; s.freeze = 0;
  for (const f of s.a) { f.mv = null; f.vx = 0; if (w < 0 && !ko) set(f, 'lose'); else if (win === f) { f.y = 0; set(f, 'win'); } else if (f.st !== 'fall' && f.st !== 'down') { if (ko) { set(f, 'fall'); f.y = Math.max(1, f.y); f.vy = 6; } else { f.y = 0; set(f, 'lose'); } } }
  emit(s, 'ko', { w, time: s.last.time, perfect: s.last.perfect, comeback: s.last.comeback });
}
function after(s) {
  const [a, b] = s.a;
  if (s.climax || (a.wins !== b.wins && Math.max(a.wins, b.wins) >= 2)) {
    s.winner = s.climax ? s.last.w : a.wins > b.wins ? 0 : 1; s.phase = 'over'; s.pt = 0; emit(s, 'over', { w: s.winner }); return;
  }
  if (a.wins >= 2) { s.climax = true; s.round++; begin(s); return; }
  s.round++; s.phase = 'interval'; s.pt = 0; for (const f of s.a) { f.ready = false; f.pick = ''; }
  emit(s, 'interval', {});
}
const result = (s) => { const f = s.a[s.winner]; return { w: s.winner, hp: f.hp, combo: f.best, perfect: s.last.perfect, comeback: s.last.comeback, time: s.last.time, close: Math.min(s.a[0].wins, s.a[1].wins) > 0 || f.hp < 300 }; };

globalThis.Sim = { create, step, result, I, W, MARKS, SEC, HP };
})();
