'use strict';
/* The ring: two to five fighters, everyone against everyone, last one standing. Pure rules like sim.js: no drawing,
   sound or browser calls. The host device runs it; the others run the same steps ahead of the host's last snapshot.
   x runs along the ropes, z into the ring (0 is the front rope), y is height. */
(() => {
const D = globalThis.FF, N = D.NORMALS, I = globalThis.Sim.I;
const MAX = 5, W = 1400, DEEP = 250, HP = 1600, SEC = 60, GRAV = .85, BUF = 9, TIME = 150, WEAK = .3, LANE = 42;
const SCALE = [1, .9, .8, .65], SPOTS = [[260, 60], [1140, 60], [420, 200], [980, 200], [700, 125]];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const blank = (id, i) => ({ i, id, d: D.FIGHTERS[id], x: SPOTS[i][0], z: SPOTS[i][1], y: 0, vx: 0, vy: 0, vz: 0, push: 0, face: SPOTS[i][0] > W / 2 ? -1 : 1, st: 'idle', t: 0, mv: null, chain: '', conn: '', hit: 0, hits: 0, hp: HP, taali: 0, armor: 0, stun: 0,
  buf: null, prev: 0, edge: 0, tap: 0, tapT: 99, dashDir: 0, dashV: 0, at: 0, inv: 0, fz: 0, rope: 0, back: false, low: false, out: 0, outT: 0, kos: 0, total: 0, ack: 0 });
// ids: the hero of every seat.
function create(o) { const s = { f: 0, seed: (o.seed >>> 0) || 1, phase: 'intro', pt: 0, clock: TIME * SEC, flash: null, thr: [], proj: [], traps: [], winner: -1, a: o.ids.slice(0, MAX).map(blank), ev: [] }; s.ev.push({ type: 'round' }); return s; }
const emit = (s, type, o) => s.ev.push(Object.assign({ type }, o));
const alive = (s) => s.a.reduce((n, f) => n + !f.out, 0);
const set = (f, st) => { f.st = st; f.t = 0; };
const free = (f) => f.st === 'idle' || f.st === 'walk' || f.st === 'guard';
const tall = () => 185;
const live = (f) => !f.out && !f.inv && f.st !== 'down' && f.st !== 'rise' && f.st !== 'fall' && f.st !== 'held';
function gain(s, f, n) { const was = f.taali; f.taali = Math.min(100, f.taali + n); if (was < 100 && f.taali >= 100) emit(s, 'ready', { i: f.i }); }
function near(s, f, far = 1e9) { let b = null, q = far; for (const o of s.a) if (o !== f && !o.out) { const g = Math.hypot(o.x - f.x, (o.z - f.z) * 1.6); if (g < q) { q = g; b = o; } } return b; }

/* ---------- Moves ---------- */
function start(s, f, mv, dir) {
  if (dir) f.face = dir; else { const o = near(s, f, 230); if (o) f.face = o.x >= f.x ? 1 : -1; }
  f.mv = mv; f.conn = ''; f.hit = 0; f.armor = mv.armor || 0; set(f, 'attack'); f.buf = null;
  if (mv.sup) { f.taali = 0; s.flash = { i: f.i, t: 0, len: 30 }; emit(s, 'super', { i: f.i }); } else emit(s, 'move', { i: f.i, key: mv.key });
}
const can = (s, f, m) => !(m.proj && s.proj.some((p) => p.own === f.i && p.kind === m.proj)) && !(m.trap && s.traps.filter((t) => t.own === f.i).length >= 2);
const special = (f, b) => (b.d === 'b' ? (b.b === 'P' ? f.d.moves.dP : null) : b.d ? f.d.moves['f' + b.b] : null);
function act(s, f) {
  const b = f.buf; if (!b) return false; const dir = b.d === 'l' ? -1 : b.d === 'r' ? 1 : 0;
  if (b.b === 'S') { if (f.taali < 100) { f.buf = null; return false; } start(s, f, f.d.moves.S, dir); f.chain = ''; return true; }
  if (b.b === 'G') { start(s, f, N.grab, dir); f.chain = ''; return true; }
  if (b.b === 'T') { f.buf = null; set(f, 'taunt'); emit(s, 'taunt', { i: f.i }); return true; }
  const sp = special(f, b); if (sp && can(s, f, sp)) { start(s, f, sp, dir); f.chain = ''; return true; }
  start(s, f, N[b.b], dir); f.chain = b.b; return true;
}
function cancel(s, f) {
  const b = f.buf; if (!b || !f.conn || !f.chain) return; const face = f.face;
  if (b.b === 'S') { if (f.taali >= 100) { start(s, f, f.d.moves.S, face); f.chain = ''; } return; }
  if (b.b !== 'P' && b.b !== 'K') return; const sp = special(f, b), next = f.chain + b.b;
  if (sp && can(s, f, sp)) { start(s, f, sp, face); f.chain = ''; } else if (D.CHAINS.includes(next)) { start(s, f, N[b.b], face); f.chain = next; }
}
function press(f, inp) {
  const e = inp & ~f.prev; f.prev = inp; f.edge = e;
  const d = inp & I.B ? 'b' : inp & I.R ? 'r' : inp & I.L ? 'l' : '';
  for (const k of ['P', 'K', 'G', 'T', 'S']) if (e & I[k]) f.buf = { b: k, d, n: BUF };
  const dir = e & I.L ? I.L : e & I.R ? I.R : 0; f.tapT++;
  if (dir) { f.dashDir = dir === f.tap && f.tapT < 15 ? dir : 0; f.tap = dir; f.tapT = 0; } else if (f.tapT > 5) f.dashDir = 0;
}
function control(s, f, inp) {
  const spd = 4.6 * f.d.speed * (f.d.rage && f.hp < 300 ? f.d.rage : 1);
  f.t++; if (f.inv) f.inv--; if (f.buf && --f.buf.n < 0) f.buf = null;
  const mx = (inp & I.R ? 1 : 0) - (inp & I.L ? 1 : 0), mz = (inp & I.U ? 1 : 0) - (inp & I.D ? 1 : 0);
  switch (f.st) {
    case 'idle': case 'walk': case 'guard':
      f.vx = f.vz = 0; f.hits = 0; f.rope = 0;
      if (act(s, f)) return;
      if (f.edge & I.C) { set(f, 'jump'); f.vy = 16.6; f.vx = mx * spd * 1.35; f.vz = mz * spd * .6; f.y = .1; f.mv = null; f.hit = 0; f.conn = ''; if (mx) f.face = mx; emit(s, 'jump', { i: f.i }); return; }
      if (inp & I.B) { if (f.st !== 'guard') set(f, 'guard'); const o = near(s, f, 260); if (o) f.face = o.x >= f.x ? 1 : -1; return; }
      if (f.dashDir) { f.dashV = f.face = f.dashDir === I.R ? 1 : -1; f.dashDir = 0; set(f, 'dash'); emit(s, 'dash', { i: f.i }); return; }
      if (mx || mz) { if (f.st !== 'walk') set(f, 'walk'); if (mx) f.face = mx; f.vx = mx * spd; f.vz = mz * spd * .62; } else if (f.st !== 'idle') set(f, 'idle');
      return;
    case 'dash': {
      const len = f.rope ? 46 : 26; f.vx = f.dashV * (f.rope ? 11.5 : 10.5 * (.7 + f.d.speed * .3)) * (1 - f.t / (len * 1.6)); f.vz = mz * spd * .5;
      if (f.t > 5 && act(s, f)) return; if (f.t >= len) { f.vx = 0; set(f, 'idle'); } return;
    }
    case 'jump': if (!f.mv && f.buf && (f.buf.b === 'P' || f.buf.b === 'K')) { f.mv = N.air; f.at = 0; f.hit = 0; f.conn = ''; f.buf = null; emit(s, 'move', { i: f.i, key: 'air' }); } if (f.mv) f.at++; return;
    case 'attack': attack(s, f); return;
    case 'hit': f.vz = 0; if (--f.stun <= 0) { set(f, 'idle'); f.hits = 0; } return;
    case 'block': if (--f.stun <= 0) set(f, 'idle'); return;
    case 'fall': if (f.y <= 0 && f.vy <= 0) { f.y = 0; f.vx = f.vz = 0; set(f, 'down'); emit(s, 'land', { i: f.i }); } return;
    case 'down': f.vx = f.vz = 0; if (f.t > 28 || (f.t > 12 && f.buf)) { set(f, 'rise'); f.buf = null; f.inv = 40; } return;
    case 'rise': if (f.t > 14) { set(f, 'idle'); f.hits = 0; } return;
    case 'taunt': if (f.t >= 50) { gain(s, f, f.d.tauntGain || 15); set(f, 'idle'); } return;
  }
}
function attack(s, f) {
  const m = f.mv, a = m.st, on = f.t > a && f.t <= a + m.ac; f.vx = f.vz = 0;
  // Lanes are hard to judge from the front, so a blow steps a little towards the lane of whoever it is aimed at.
  if (f.t <= a) { let b = null, q = 96; for (const o of s.a) if (o !== f && !o.out) { const dx = (o.x - f.x) * f.face, g = Math.abs(o.z - f.z); if (dx > -40 && dx < (m.reach || 700) + 90 && g < q) { q = g; b = o; } } if (b) f.z += clamp(b.z - f.z, -4.5, 4.5); }
  if (f.rope && !m.dash && f.t <= a + m.ac) f.vx = f.face * 7;
  if (m.dash) {
    if (m.walk) { if (f.t < a + m.ac) f.vx = f.face * m.dash * .55; } else if (on && !f.conn) f.vx = f.face * m.dash;
    if (m.swing) f.y = f.t > 4 && f.t <= a + m.ac ? Math.sin((f.t - 4) / (a + m.ac - 4) * Math.PI) * 95 : 0;
  }
  if (f.t === a + 1) {
    if (m.proj) { const k = m.proj, v = f.face; s.proj.push({ kind: k, own: f.i, x: f.x + v * 50, z: f.z, y: k === 'curl' ? 60 : k === 'rose' ? 108 : 150, vx: v * (k === 'rose' ? 8.8 : 7.4), vy: k === 'coco' ? 9.5 : 0, t: 0 }); emit(s, 'throw', { i: f.i }); }
    if (m.taali) { gain(s, f, m.taali); emit(s, 'taav', { i: f.i }); }
    if (m.trap) { s.traps.push({ own: f.i, x: clamp(f.x + f.face * 62, 40, W - 40), z: f.z, t: 8 * SEC }); emit(s, 'plant', { i: f.i }); }
  }
  if (m.deflect && on) for (const p of s.proj) if (p.own !== f.i && Math.abs(p.x - f.x) < 120 && Math.abs(p.z - f.z) < LANE + 20) { p.own = f.i; p.vx = -p.vx * 1.15; if (p.kind === 'coco') p.vy = 8; p.t = 0; emit(s, 'deflect', { i: f.i }); }
  if (f.conn) { cancel(s, f); if (f.mv !== m || f.t === 0) return; }
  if (f.t > a + m.ac + m.rc) { f.y = 0; f.rope = 0; set(f, 'idle'); f.chain = ''; }
}

/* ---------- Damage ---------- */
function hurt(s, a, v, dmg) { dmg = Math.round(dmg); v.hp = Math.max(0, v.hp - dmg); a.total += dmg; gain(s, a, dmg / 14); gain(s, v, dmg / (v.d.hurtGain || 20)); return dmg; }
// The last one left can never be put out, so there is always exactly one winner.
function gone(s, by, v, how) { const n = alive(s); if (v.out || n < 2) return false; v.out = n; v.outT = 0; v.mv = null; v.buf = null; if (by) by.kos++; emit(s, 'out', { i: v.i, by: by ? by.i : -1, how, n }); return true; }
function drop(s, f) { const g = s.thr.find((q) => q.a === f.i); if (!g) return; s.thr = s.thr.filter((q) => q !== g); const v = s.a[g.v]; set(v, 'idle'); v.buf = null; }
function connect(s, a, v, m, src) {
  const dir = src ? (src.vx ? Math.sign(src.vx) : v.x >= src.x ? 1 : -1) : a.face, left = src ? 14 : m === N.air ? 9 : m.ac + m.rc, rush = !src && a.rope;
  if ((free(v) || v.st === 'block') && v.y <= 0 && v.prev & I.B) {
    v.stun = Math.max(6, left + (m.blk || 0)); set(v, 'block'); v.push = dir * m.push; v.vx = 0; if (!src && !a.conn) a.conn = 'block';
    const dmg = m.sup ? hurt(s, a, v, Math.min(v.hp - 1, m.dmg * .2)) : 0; a.fz = Math.max(a.fz, src ? 0 : m.stop - 1); emit(s, 'block', { i: v.i, dmg, x: v.x, z: v.z, y: 115 }); return;
  }
  if (!src) a.conn = 'hit'; if (v.st !== 'hit') v.hits = 0;
  const dmg = hurt(s, a, v, m.dmg * (SCALE[v.hits] || .5) * (rush ? 1.4 : 1)); v.hits++; const armoured = v.st === 'attack' && v.armor > 0 && v.hp > 0, stop = src ? 4 : m.stop;
  if (!src) a.fz = Math.max(a.fz, stop); v.fz = Math.max(v.fz, stop); emit(s, 'hit', { i: v.i, by: a.i, key: rush ? 'rope' : m.key, dmg, n: v.hits, x: (v.x * 2 + (src ? src.x : a.x)) / 3, z: v.z, y: m === N.air || m.key === 'K' ? 120 : 135 });
  if (armoured) { v.armor--; v.hits = 0; return; }
  drop(s, v); v.mv = null; v.chain = '';
  // Four hits in a row always end on the mat: a crowd can not hold one player for ever.
  if (v.hp <= 0 || m.kd || m.sup || rush || v.y > 0 || v.hits >= 4) { set(v, 'fall'); v.vy = v.hp <= 0 ? 12 : m.sup ? 11 : 8.5; v.vx = dir * (v.hp <= 0 || m.sup ? 8 : 5.5); v.y = Math.max(v.y, 1); v.push = 0; if (v.hp <= 0 && !gone(s, a, v, 'ko')) v.hp = 1; }
  else { v.stun = Math.max(8, left + (m.daze && v.hits > 1 ? 0 : m.hit || 0)); set(v, 'hit'); v.push = dir * m.push; if (m.pull) { v.x = clamp(a.x + a.face * 92, 40, W - 40); v.z = a.z; v.push = 0; } }
}
function reaches(a, v) {
  const m = a.st === 'jump' || a.st === 'attack' ? a.mv : null; if (!m || !m.reach || a.hit >> v.i & 1 || !live(v)) return null;
  const t = a.st === 'jump' ? a.at : a.t; if (t <= m.st || t > m.st + m.ac) return null;
  const dx = (v.x - a.x) * a.face; if (dx < -30 || dx > m.reach + 34 || Math.abs(v.z - a.z) > (m.sup ? 95 : LANE)) return null;
  if (m.lvl === 'grab') return !a.conn && v.y <= 0 && v.st !== 'hit' && v.st !== 'block' && !s_thr(v) ? m : null;
  if (m.ground && v.y > 0) return null; const base = a.st === 'jump' || m.swing ? a.y : 0;
  return base + m.lo < v.y + tall() && base + m.hi > v.y ? m : null;
}
const s_thr = (v) => v.st === 'held' || v.st === 'grip';

/* ---------- One step ---------- */
function step(s, inputs) {
  s.ev = []; s.f++; s.pt++; for (const f of s.a) press(f, inputs[f.i] | 0);
  if (s.phase === 'intro') { if (s.pt >= 130) { s.phase = 'fight'; s.pt = 0; for (const f of s.a) f.buf = null; emit(s, 'fight'); } return s.ev; }
  if (s.phase === 'over') { for (const f of s.a) { f.t++; if (f.out) leave(f); else body(s, f); } return s.ev; }
  if (s.flash) { if (++s.flash.t >= s.flash.len) s.flash = null; return s.ev; }
  s.clock--; if (s.clock === 30 * SEC) emit(s, 'late');
  for (const f of s.a) { if (f.out) { f.t++; leave(f); continue; } if (f.fz) { f.fz--; continue; } if (f.st !== 'held' && f.st !== 'grip') control(s, f, inputs[f.i] | 0); }
  if (s.flash) return s.ev;
  for (const f of s.a) if (!f.out && !f.fz) body(s, f); apart(s); for (const g of s.thr.slice()) grapple(s, g);
  // Every blow of this frame is found first and lands after that, so the seat order gives nobody an edge.
  const blows = []; for (const a of s.a) if (!a.out && !a.fz) for (const v of s.a) if (v !== a) { const m = reaches(a, v); if (m) blows.push([a, v, m]); }
  blows.sort((p, q) => (p[2].lvl === 'grab') - (q[2].lvl === 'grab'));
  for (const [a, v, m] of blows) {
    if (v.out || a.out) continue;
    if (m.lvl === 'grab') { if (a.st !== 'attack' || !live(v) || v.st === 'hit' || v.st === 'grip' || a.conn) continue; a.conn = 'hit'; drop(s, v); s.thr.push({ a: a.i, v: v.i, t: 0 }); v.mv = null; set(a, 'grip'); set(v, 'held'); v.vx = v.push = v.vz = a.vx = a.vz = a.push = 0; v.z = a.z; emit(s, 'grab', { i: a.i, v: v.i }); }
    else { a.hit |= 1 << v.i; connect(s, a, v, m); }
  }
  shots(s); finish(s); return s.ev;
}
function grapple(s, g) {
  const a = s.a[g.a], v = s.a[g.v]; if (!s.thr.includes(g)) return; g.t++;
  const end = () => { s.thr = s.thr.filter((q) => q !== g); a.mv = null; a.buf = v.buf = null; };
  if (a.st !== 'grip' || a.out) { end(); if (v.st === 'held') set(v, 'idle'); return; }
  if (g.t <= 12 && v.edge & I.G) { end(); set(a, 'idle'); set(v, 'idle'); a.push = -a.face * 9; v.push = a.face * 9; emit(s, 'tech', { i: v.i }); return; }
  // The holder may turn, which chooses the rope the other one flies over.
  if (g.t < 40) { if (a.prev & I.L) a.face = -1; else if (a.prev & I.R) a.face = 1; } v.x = clamp(a.x + a.face * 62, 50, W - 50); v.z = a.z; v.face = -a.face;
  if (g.t === 13) emit(s, 'thrown', { i: a.i, v: v.i, over: v.hp < HP * WEAK });
  if (g.t < 48) return;
  end(); set(a, 'idle'); a.inv = 12; const over = v.hp < HP * WEAK, dmg = hurt(s, a, v, over ? 0 : Math.min(v.hp - 1, N.grab.dmg + (a.d.grab || 0))); v.hits = 1;
  emit(s, 'hit', { i: v.i, by: a.i, key: 'grab', dmg, n: 1, x: v.x, z: v.z, y: 80 }); set(v, 'fall'); v.y = 20; v.vy = 9; v.vx = a.face * 9;
  if (over && gone(s, a, v, 'rope')) { v.vy = 15; v.vx = a.face * 15; }
}
function leave(f) { f.outT++; if (f.y > 0 || f.vy > 0) { f.y += f.vy; f.vy -= GRAV; f.x += f.vx; if (f.y <= 0 && f.x > 30 && f.x < W - 30) { f.y = 0; f.vy = f.vx = 0; set(f, 'down'); } if (f.y < -400) { f.vy = f.vx = 0; f.y = -400; } } }
function body(s, f) {
  if (f.y > 0 && !(f.st === 'attack' && f.mv && f.mv.swing)) {
    f.y += f.vy; f.vy -= GRAV; if (f.y <= 0) { f.y = 0; if (f.st === 'jump') { f.vy = f.vx = f.vz = 0; f.mv = null; set(f, 'idle'); emit(s, 'land', { i: f.i, soft: 1 }); } }
  }
  if (Math.abs(f.push) > .3) { f.x += f.push; f.push *= .82; } else f.push = 0;
  f.x += f.vx; f.z = clamp(f.z + f.vz, 0, DEEP); const at = f.x < 40 ? -1 : f.x > W - 40 ? 1 : 0; if (!at) return; f.x = at < 0 ? 40 : W - 40;
  // The ropes throw back whoever runs or flies into them.
  if (f.st === 'dash' && f.dashV === at) { f.dashV = f.face = -at; f.rope = 1; f.t = 0; f.buf = null; emit(s, 'rope', { i: f.i, x: f.x, z: f.z, at }); } else if (f.st === 'fall' && f.vx * at > 0) { f.vx *= -.75; f.push = 0; emit(s, 'rope', { i: f.i, x: f.x, z: f.z, at }); }
}
function apart(s) {
  const ok = (f) => !f.out && f.st !== 'down' && f.st !== 'fall' && !s_thr(f) && f.y < 90;
  for (let i = 0; i < s.a.length; i++) for (let j = i + 1; j < s.a.length; j++) { const a = s.a[i], b = s.a[j]; if (!ok(a) || !ok(b)) continue; const dx = b.x - a.x, g = Math.abs(dx); const dz = b.z - a.z; if (g > 84 || Math.abs(dz) > 34) continue; const m = (84 - g) / 2 * (dx >= 0 ? 1 : -1) * .5, n = (34 - Math.abs(dz)) * .05 * (dz >= 0 ? 1 : -1); a.x = clamp(a.x - m, 40, W - 40); b.x = clamp(b.x + m, 40, W - 40); a.z = clamp(a.z - n, 0, DEEP); b.z = clamp(b.z + n, 0, DEEP); }
}
function shots(s) {
  for (const p of s.proj) {
    p.t++; p.x += p.vx; if (p.kind === 'coco') { p.y += p.vy; p.vy -= .52; if (p.y < 14) { p.dead = 1; emit(s, 'pop', { x: p.x, z: p.z, y: 10, kind: 'coco' }); } } if (p.kind === 'curl') p.y = 26 + Math.abs(Math.cos(p.t * .11)) * 74; if (p.x < -40 || p.x > W + 40) p.dead = 1;
    if (!p.dead) for (const v of s.a) if (v.i !== p.own && live(v) && Math.abs(p.x - v.x) < 42 && Math.abs(p.z - v.z) < LANE && p.y + 16 > v.y && p.y - 16 < v.y + tall()) { const a = s.a[p.own]; p.dead = 1; connect(s, a, v, D.FIGHTERS[{ rose: 'prem', coco: 'kobbari', curl: 'ghungraale' }[p.kind]].moves.fP, p); break; }
  }
  s.proj = s.proj.filter((p) => !p.dead);
  for (const t of s.traps) { t.t--; const own = s.a[t.own]; for (const v of s.a) if (t.t > 0 && v.i !== t.own && v.y < 20 && live(v) && Math.abs(v.x - t.x) < 38 && Math.abs(v.z - t.z) < LANE) { t.t = 0; emit(s, 'pop', { x: t.x, z: t.z, y: 20, kind: 'coco' }); connect(s, own, v, D.FIGHTERS.kobbari.moves.dP, { x: t.x, vx: 0 }); } }
  s.traps = s.traps.filter((t) => t.t > 0);
}
function finish(s) {
  if (s.clock <= 0) for (const f of s.a.filter((q) => !q.out).sort((a, b) => a.hp - b.hp || a.total - b.total)) if (gone(s, null, f, 'time')) { set(f, 'lose'); f.vx = f.vy = f.y = 0; }
  if (alive(s) > 1) return; const w = s.a.find((f) => !f.out); w.out = 0; s.winner = w.i; s.phase = 'over'; s.pt = 0; s.thr = []; s.proj = []; s.flash = null; w.mv = null; w.vx = w.vz = w.vy = w.push = w.y = 0; set(w, 'win'); emit(s, 'over', { w: w.i });
}

/* ---------- Travelling ---------- */
// A snapshot is the whole match as text. Empty values and everything that follows from the hero's name stay out.
const pack = (s) => JSON.stringify(s, (k, v) => (k === 'd' && v && v.moves || k === 'ev' ? undefined : k === 'mv' ? (v ? v.key : undefined) : v === null || v === false || v === '' ? undefined : typeof v === 'number' ? (v === 0 && k !== 'x' ? (/^\d+$/.test(k) ? 0 : undefined) : Math.round(v * 100) / 100) : v));
const NIL = { f: 0, pt: 0, clock: 0, flash: null, thr: [], proj: [], traps: [], winner: 0, seed: 1 };
const zero = (i) => { const f = blank('sher', i); for (const k in f) if (typeof f[k] === 'number') f[k] = 0; f.st = ''; return f; };
function unpack(text) {
  const o = JSON.parse(text), s = Object.assign({}, NIL, o, { ev: [] }); if (!Array.isArray(s.a) || !s.a.length || s.a.length > MAX) throw new Error('bad snapshot');
  s.a = s.a.map((q, i) => { if (!Object.hasOwn(D.FIGHTERS, q.id)) throw new Error('bad hero'); const f = Object.assign(zero(i), q, { i, d: D.FIGHTERS[q.id] }); f.mv = q.mv ? (Object.hasOwn(f.d.moves, q.mv) ? f.d.moves[q.mv] : Object.hasOwn(N, q.mv) ? N[q.mv] : null) : null; return f; });
  if (s.flash) s.flash = { i: 0, t: 0, len: 30, ...s.flash }; s.thr = s.thr.map((g) => ({ a: 0, v: 0, t: 0, ...g })); s.proj = s.proj.map((p) => ({ own: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, t: 0, ...p })); s.traps = s.traps.map((p) => ({ own: 0, z: 0, ...p })); return s;
}

/* ---------- Bots. They look at the ring a few times a second and hold a button for a moment, as people do. ---------- */
const LV = { easy: { think: 26, hit: .4, guard: .15, sp: .2 }, normal: { think: 17, hit: .62, guard: .35, sp: .35 }, hard: { think: 11, hit: .8, guard: .55, sp: .45 } };
function bot(i, level, seed) {
  const L = LV[level] || LV.normal; let r = (seed >>> 0) || 1, wait = 20 + i * 7, held = 0, hold = 0, aim = -1, mood = 0; const rnd = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
  return (s) => {
    const f = s.a[i]; if (!f || f.out || s.phase !== 'fight') return 0; if (f.st === 'held') { return --wait < 0 ? (wait = 30, rnd() < L.guard ? I.G : 0) : 0; }
    if (--mood < 0 || aim < 0 || s.a[aim].out) { mood = 150 + rnd() * 200; let b = -1, q = 1e9; for (const o of s.a) if (o !== f && !o.out) { const g = Math.hypot(o.x - f.x, o.z - f.z) * (.6 + rnd() * .8) * (o.hp < HP * WEAK ? .7 : 1); if (g < q) { q = g; b = o.i; } } aim = b; }
    if (--hold > 0) return held; held = 0; if (aim < 0) return 0; if (--wait > 0) { return move(s, f, s.a[aim]); } wait = Math.floor(L.think * (.6 + rnd() * .8));
    const o = s.a[aim], dx = o.x - f.x, g = Math.abs(dx), dz = Math.abs(o.z - f.z), to = dx > 0 ? I.R : I.L, foe = near(s, f, 170);
    if (f.st === 'grip') { held = f.x < W / 2 ? I.L : I.R; hold = 20; return held; }
    if (foe && foe.st === 'attack' && rnd() < L.guard) { held = I.B; hold = 16 + rnd() * 14; return held; }
    if (o.st === 'down' || o.st === 'rise') { if (g < 200 && rnd() < .12) { held = I.T; hold = 2; return held; } return move(s, f, o); }
    if (dz > 80 || rnd() > L.hit) return move(s, f, o);
    if (f.taali >= 100 && g < (f.d.moves.S.reach || 300) * .8 && dz < 70) { held = to | I.S; hold = 2; return held; }
    if (g < 104 && dz < 60) { const q = rnd(); held = q < (o.hp < HP * WEAK ? .5 : .16) || o.st === 'guard' ? I.G : q < .75 ? I.P : I.K; hold = 2; if (held === I.P) wait = 7; return held; }
    if (g < 130) { held = rnd() < .5 ? I.K : I.P; hold = 2; return held; }
    const fp = f.d.moves.fP, fk = f.d.moves.fK, sp = rnd(); if (sp < L.sp) { const m = (fp.proj ? g > 200 : g < fp.reach) ? 'P' : fk.reach && g < fk.reach + (fk.dash || 0) * fk.ac * .7 ? 'K' : ''; if (m) { held = to | I[m]; hold = 2; return held; } }
    if (g > 420 && rnd() < .3) { held = I.C | to; hold = 2; return held; } return move(s, f, o);
  };
  function move(s, f, o) { const dx = o.x - f.x, dz = o.z - f.z; let b = 0; if (Math.abs(dx) > 90) b |= dx > 0 ? I.R : I.L; if (Math.abs(dz) > 16) b |= dz > 0 ? I.U : I.D; for (const t of s.traps) if (t.own !== f.i && Math.abs(t.x - f.x) < 110 && Math.abs(t.z - f.z) < 50) b = (b & ~I.D) | I.U; return b; }
}
globalThis.Brawl = { create, step, pack, unpack, bot, alive, MAX, W, DEEP, HP, SEC, WEAK };
})();
