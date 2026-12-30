'use strict';
/* The ring on screen: the room where friends meet, the match on every device, and the drawing.
   The host's device decides everything. The others send their buttons, run the match a few frames ahead so their own
   hero answers at once, and slide to the host's version whenever it arrives. */
(() => {
const B = globalThis.Brawl, D = globalThis.FF, A = globalThis.Art, Real = globalThis.Real, Snd = globalThis.Snd, Net = globalThis.Net, T = globalThis.Talk || null, C = A.C, I = globalThis.Sim.I;
const $ = (id) => document.getElementById(id), clamp = A.clamp, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const COL = ['#ffd23f', '#4cc9ff', '#ff6fae', '#7be06a', '#ff9d3c'], PLACE = ['', '1st', '2nd', '3rd', '4th', '5th'], SEND = 5, AWAY = 90;
let P = null, net = null, seats = [], me = 0, hero = 'sher', on = false, sim = null, bots = [], anims = [], slide = [], queues = [], past = [], seq = 0, out = [], evs = [], heard = 0, busy = '', note = '', overT = 0, last = null, bits0 = 0, cx = B.W / 2, zoom = .8, shake = 0, cheer = 0, parts = [], ropeK = [0, 0], stopped = false, bell = null, lines = {};

/* ---------- The room ---------- */
const okHero = (h) => (Object.hasOwn(D.FIGHTERS, h) ? h : 'sher'), nameOf = (s, i) => s.name || (s.bot ? 'Bot' : 'Player ' + (i + 1));
const WHY = { server: 'The online service does not answer. Check your internet and try again.', none: 'No room with that code. Check it with your friend.', full: 'That room is full.', link: 'Your networks could not be joined. Try another Wi-Fi or mobile data.', taken: 'Try again.' };
function open(code) { last = null; note = ''; P.show('room'); render(); if (code && !net) join(code); }
const calls = () => ({
  join: () => { /* a new friend says hello first */ },
  leave: (id) => { const i = seats.findIndex((s) => s.id === id); if (i < 0) return; if (on) { const s = seats[i]; P.say(nameOf(s, i) + ' left. A bot plays on.'); s.bot = true; s.id = ''; } else seats.splice(i, 1); if (net && net.host) tellRoom(); render(); },
  msg: hear, host: () => takeOver(false), lost: () => { net = null; takeOver(true); },
});
async function make() { if (busy) return; busy = 'Opening a room...'; render(); try { const n = await Net.open('', calls()); if (P.screen() !== 'room') { n.close(); busy = ''; return; } net = n; seats = [{ id: n.id, name: P.cfg.name, hero, bot: false }]; me = 0; note = ''; } catch (e) { note = WHY[e.message] || WHY.server; } busy = ''; render(); }
async function join(code) {
  code = Net.clean(code); if (busy || code.length < 4) { if (!busy) { note = 'Type the code your friend sent.'; render(); } return; } busy = 'Joining ' + code + '...'; render();
  try { const n = await Net.open(code, calls()); if (P.screen() !== 'room') { n.close(); busy = ''; return; } net = n; seats = []; me = -1; note = ''; n.send({ t: 'hi', name: P.cfg.name, hero }, 'host'); } catch (e) { note = WHY[e.message] || WHY.server; } busy = ''; render();
}
function leaveRoom() { if (T) T.stop(); if (net) { net.close(); net = null; } seats = []; busy = note = ''; on = false; last = null; }
const tellRoom = () => { if (net && net.host) { net.send({ t: 'room', on, seats: seats.map((s) => ({ id: s.id, name: s.name, hero: s.hero, bot: s.bot, mic: !!s.mic })) }); voice(); } };
/* Voice: the host passes the notes of the other players on, and says who is speaking to him so that nobody can pretend. */
const seated = (id) => typeof id === 'string' && id !== '' && seats.some((s) => s.id === id && !s.bot);
function voice() { if (T && net) T.sync(net.id, me >= 0 ? seats.filter((s) => s.id && !s.bot) : [], (to, d) => { if (net) net.send(net.host ? { t: 'rtc', from: net.id, d } : { t: 'rtc', to, d }, net.host ? to : 'host'); }); }
function micIs() { const v = T.mic; if (net && net.host) { if (seats[me]) seats[me].mic = v; tellRoom(); } else if (net) { voice(); net.send({ t: 'mic', on: v }, 'host'); } micLook(); render(); }
async function micTap() { if (!T || !net || me < 0) return; const n = net; try { await T.toggle(); } catch (e) { if (net !== n) return; const t = 'The microphone is blocked. Allow it for this page in your browser.'; if (on) P.say(t); else { note = t; render(); } return; } if (net === n) { if (/microphone/.test(note)) note = ''; micIs(); } }
function micLook() { const has = !!(T && T.can && net), v = has && T.mic; $('talkb').hidden = !has; $('rtalk').hidden = !has; $('rtalk').disabled = me < 0; $('rtalk').textContent = v ? 'Mic is on' : 'Turn on mic'; for (const b of [$('talkb'), $('rtalk')]) { b.setAttribute('aria-pressed', v); b.classList.toggle('live', v); } $('talkb').setAttribute('aria-label', v ? 'Turn microphone off' : 'Turn microphone on'); }
const loud = (i) => { const s = seats[i]; return !!(T && net && s && s.id && !s.bot && i !== me && T.level(s.id) > .02); };
let quiet = 0; function listen() { if (!T || !net) return; let any = false; const row = $('seats').children; for (let i = 0; i < B.MAX; i++) { const v = loud(i); any = any || v; if (!on && row[i]) row[i].classList.toggle('loud', v); } if (any) quiet = 0; else quiet++; Snd.duck(any || quiet < 6); }
function choose(h) { hero = h; if (net && net.host) { seats[me].hero = h; tellRoom(); } else if (net) net.send({ t: 'hero', hero: h }, 'host'); render(); }
// Everything that arrives was written on somebody else's device, so names, heroes and buttons are checked before use.
function hear(from, d) {
  if (net && net.host) {
    let i = seats.findIndex((s) => s.id === from && !s.bot);
    if (d.t === 'hi' && i < 0) { if (on || seats.length >= B.MAX) { waiting.set(from, d); net.send({ t: 'wait', full: !on }, from); return; } seats.push({ id: from, name: P.clean(d.name), hero: okHero(d.hero), bot: false }); Snd.play('ready'); tellRoom(); render(); }
    else if (i >= 0 && d.t === 'hero' && !on) { seats[i].hero = okHero(d.hero); tellRoom(); render(); }
    else if (i >= 0 && d.t === 'mic') { seats[i].mic = !!d.on; tellRoom(); render(); }
    else if (i >= 0 && d.t === 'rtc' && T && d.d && typeof d.d === 'object') { if (d.to === net.id) T.hear(from, d.d); else if (d.to !== from && seated(d.to)) net.send({ t: 'rtc', from, d: d.d }, d.to); }
    else if (i >= 0 && d.t === 'in' && on && Array.isArray(d.b) && Number.isInteger(d.q)) { const q = queues[i]; d.b.slice(0, 30).forEach((b, k) => { if (d.q + k > q.got && Number.isInteger(b)) { q.got = d.q + k; q.list.push([d.q + k, b & 2047]); } }); q.quiet = 0; }
    return;
  }
  if (from !== 'host') return; heard = 0;
  if (d.t === 'room' && Array.isArray(d.seats)) { seats = d.seats.slice(0, B.MAX).map((s) => ({ id: String(s.id), name: P.clean(s.name), hero: okHero(s.hero), bot: !!s.bot, mic: !!s.mic })); if (!on) { me = seats.findIndex((s) => s.id === net.id); if (me >= 0) hero = seats[me].hero; note = ''; } voice(); render(); }
  else if (d.t === 'rtc' && T && seated(d.from)) T.hear(d.from, d.d);
  else if (d.t === 'wait') { note = d.full ? 'That room is full.' : 'They are fighting now. You join the next match.'; render(); }
  else if (d.t === 'go' && me >= 0) begin();
  else if (d.t === 's' && on && typeof d.p === 'string') { try { correct(B.unpack(d.p), Array.isArray(d.e) ? d.e : []); } catch (e) { /* a broken snapshot: the next one comes soon */ } }
}
const waiting = new Map();
function letIn() { for (const [id, d] of waiting) { if (seats.length >= B.MAX) break; seats.push({ id, name: P.clean(d.name), hero: okHero(d.hero), bot: false }); waiting.delete(id); } }
// The host is gone. In a Playgama room the next player takes over for all; on our own site everyone finishes the match against bots.
function takeOver(alone) {
  if (alone && T) { T.stop(); micLook(); Snd.duck(false); }
  if (!on) { if (alone) { seats = []; note = 'The host closed the room.'; render(); } else { seats = seats.filter((s) => s.id === net.id || !s.bot); me = seats.findIndex((s) => s.id === net.id); if (me < 0) { seats = [{ id: net.id, name: P.cfg.name, hero, bot: false }]; me = 0; } tellRoom(); render(); } return; }
  P.say(alone ? 'The host left. Bots finish the film.' : 'You are the host now.'); if (alone) seats.forEach((s, i) => { if (i !== me) { s.bot = true; s.id = ''; } }); ready(); out = []; evs = []; if (!alone) tellRoom();
}

/* ---------- Starting ---------- */
function start(solo) {
  if (solo) { leaveRoom(); seats = [{ id: 'me', name: P.cfg.name, hero, bot: false }]; me = 0; } else if (!net || !net.host || on) return; seats = seats.filter((s) => !s.bot);
  const rest = Object.keys(D.FIGHTERS).filter((h) => !seats.some((s) => s.hero === h)).sort(() => Math.random() - .5); while (seats.length < B.MAX) { const h = rest.pop(); seats.push({ id: '', name: '', hero: h, bot: true }); }
  me = Math.max(0, seats.findIndex((s) => s.id === (net ? net.id : 'me'))); tellRoom(); if (net) net.send({ t: 'go' }); begin();
}
function ready() { queues = seats.map(() => ({ list: [], got: 0, bits: 0, quiet: 0 })); bots = seats.map((s, i) => B.bot(i, 'normal', (Math.random() * 4294967295) >>> 0)); }
function begin() {
  sim = B.create({ ids: seats.map((s) => s.hero), seed: (Math.random() * 4294967295) >>> 0 }); anims = sim.a.map((f) => A.makeAnim(f.id)); slide = sim.a.map(() => ({ x: 0, z: 0, y: 0 })); past = []; out = []; evs = []; seq = 0; heard = 0; overT = 0; parts = []; stopped = false; cx = B.W / 2; zoom = .7; ropeK = [0, 0]; lines = {}; ready(); on = true; last = null; micLook(); Real.reset('talkies');
  if (net) P.roll(() => { P.show('ring'); Snd.music('talkies'); }, true); else P.roll(() => { P.show('ring'); Snd.music('talkies'); }); handle(sim.ev, () => true); sim.ev = [];
}
function quit() { const h = net && net.host; leaveRoom(); micLook(); if (T) Snd.duck(false); sim = null; Snd.music(null); return h; }

/* ---------- Every frame ---------- */
const boss = () => !net || net.host;
function tick(bits, paused) {
  if (!on || !sim) return; if (paused) { if (!net) return; bits = 0; } stopped = false;
  if (boss()) {
    const put = sim.a.map((f, i) => {
      if (i === me) return bits; const s = seats[i], q = queues[i]; if (s.bot) return bots[i](sim);
      // One step of a friend's buttons per frame. If their steps pile up, two are pressed as one.
      if (q.list.length) { let [n, b] = q.list.shift(); while (q.list.length > 7) { const x = q.list.shift(); n = x[0]; b |= x[1]; } q.bits = b; f.ack = n; } else if (++q.quiet > AWAY) return bots[i](sim); return q.bits;
    });
    const ev = B.step(sim, put); if (net) { for (const e of ev) evs.push(e); if (sim.f % SEND === 0 || sim.phase === 'over' && sim.pt === 0) { net.send({ t: 's', p: B.pack(sim), e: evs }); evs = []; } } handle(ev, () => true);
  } else {
    if (++heard > 240) { const n = net; net = null; n.close(); takeOver(true); return; }
    seq++; past.push([seq, bits]); if (past.length > 40) past.shift(); out.push(bits); if (out.length >= 2) { net.send({ t: 'in', q: seq - out.length + 1, b: out }, 'host'); out = []; }
    if (sim.phase !== 'over') handle(B.step(sim, sim.a.map((f, i) => (i === me ? bits : f.prev))), (e) => e.i === me && (e.type === 'move' || e.type === 'jump' || e.type === 'dash')); else B.step(sim, []);
  }
  frame();
}
function correct(s, ev) {
  const was = sim.a.map((f) => [f.x, f.z, f.y]), ack = s.a[me].ack; past = past.filter((p) => p[0] > ack);
  if (s.a.length !== sim.a.length || s.a.some((f, i) => f.id !== sim.a[i].id)) return;
  if (s.phase !== 'over') for (const p of past) B.step(s, s.a.map((f, i) => (i === me ? p[1] : f.prev))); const old = sim; sim = s; sim.ev = [];
  sim.a.forEach((f, i) => { const o = slide[i], dx = was[i][0] + o.x - f.x, dz = was[i][1] + o.z - f.z, dy = was[i][2] + o.y - f.y; if (Math.abs(dx) + Math.abs(dz) < 260) Object.assign(o, { x: dx, z: dz, y: dy }); else Object.assign(o, { x: 0, z: 0, y: 0 }); f.ghost = old.a[i].ghost; });
  handle(ev.filter((e) => e && typeof e.type === 'string' && (e.i == null || sim.a[e.i]) && (e.by == null || e.by < 0 || sim.a[e.by])), (e) => !(e.i === me && (e.type === 'move' || e.type === 'jump' || e.type === 'dash')));
}
function frame() {
  for (const o of slide) { o.x *= .8; o.z *= .8; o.y *= .7; }
  sim.a.forEach((f, i) => { const thr = f.st === 'held' || f.st === 'grip' ? sim.thr.find((g) => g.a === i || g.v === i) : null; if (!f.out || f.outT < 200) A.animate(anims[i], { f: sim.f, a: sim.a, thr: thr || null, cine: null }, f); });
  shake *= .86; if (cheer > 0) cheer--; ropeK = ropeK.map((k) => k * .9);
  for (const p of parts) { p.t++; p.x += p.vx; p.y = Math.max(0, p.y + p.vy); p.vy -= .5; p.vx *= .95; } parts = parts.filter((p) => p.t < 34);
  const near = sim.a.filter((f) => !f.out), xs = near.map((f) => f.x), lo = Math.min(...xs), hi = Math.max(...xs), my = sim.a[me], vw = P.vw();
  const want = clamp((vw - 200) / (hi - lo + 160), .6, .95), half = (vw / 2 - 40) / want; let to = (lo + hi) / 2; if (my && !my.out) to = to * .65 + my.x * .35; to = clamp(to, Math.min(B.W / 2, half - 120), Math.max(B.W / 2, B.W + 120 - half)); zoom += (want - zoom) * .04; cx += (to - cx) * .08;
  if (sim.phase === 'over' && ++overT > 230) finish();
}
function finish() {
  const w = sim.a[sim.winner], my = sim.a[me]; on = false; last = { w: sim.winner, name: seats[sim.winner].bot || !seats[sim.winner].name ? w.d.name : seats[sim.winner].name, place: sim.winner === me ? 1 : my.out, kos: my.kos, id: w.id }; sim = null; Snd.music(null);
  if (!net) { seats = []; } else if (net.host) { seats = seats.filter((s) => !s.bot); me = 0; letIn(); me = seats.findIndex((s) => s.id === net.id); tellRoom(); } P.show('room'); render(); Snd.play('clap');
}

/* ---------- What the audience hears and sees ---------- */
const once = (k, text) => { if (!lines[k]) { lines[k] = 1; P.say(text); } }, label = (i) => (i === me ? 'You' : !seats[i] || seats[i].bot || !seats[i].name ? sim.a[i].d.name : seats[i].name);
const sparks = (x, y, z, n, cols = [C.haldi, C.pink, '#fff8e0', '#8fe3ff']) => { for (let i = 0; i < n && parts.length < 120; i++) parts.push({ x, y, z, vx: (Math.random() - .5) * 15, vy: Math.random() * 10 - 2, r: 4 + Math.random() * 6, t: 0, col: cols[i % cols.length] }); };
function handle(ev, mine) {
  for (const e of ev) { if (!mine(e)) continue; const f = sim.a[e.i]; switch (e.type) {
    case 'round': P.pop('RING MEIN AAO!', 110, C.haldi, 100); break; case 'fight': P.pop('ACTION!', 130, C.haldi, 44); Snd.play('board'); once('start', 'Weak hero? Grab him and throw him over the rope!'); break;
    case 'move': Snd.play('swing'); { const n = (f.d.moves[e.key] || {}).snd; if (n) setTimeout(() => Snd.play(n), 160); } break; case 'jump': Snd.play('jump'); break; case 'throw': case 'grab': Snd.play('swing'); break;
    case 'land': if (!e.soft) { Snd.play('land'); shake = Math.max(shake, 5); sparks(f.x, 4, f.z, 5, ['#fff1cf', '#d8b28a']); } break;
    case 'hit': { const h = e.key === 'S' ? 3 : e.dmg >= 75 || e.key === 'grab' || e.key === 'rope' ? 2 : 1; Snd.play('hit', h); if (e.i === me || e.by === me) shake = Math.max(shake, [0, 3, 8, 18][h]); cheer = 30 * h; sparks(e.x, e.y, e.z, h * 4); if (e.by === me && e.n >= 3) P.pop(e.n + ' HITS!', 70, '#fff', 30); break; }
    case 'block': Snd.play('block'); sparks(e.x, 120, e.z, 3, ['#9fe4ff']); break; case 'tech': Snd.play('block'); break; case 'rope': Snd.play('jump'); ropeK[e.at > 0 ? 1 : 0] = 1; break;
    case 'thrown': if (e.over && e.v === me) P.pop('OH NO!', 90, '#ff4b3a', 40); break; case 'ready': if (e.i === me) { Snd.play('ready'); P.say(P.touch() ? 'Taali is full. Tap SUPER!' : 'Taali is full. Press L for your super!'); } break;
    case 'taunt': if (e.i === me) { P.say(f.d.entry); Snd.play('voice', f.id); } break; case 'taav': Snd.play('ready'); break; case 'plant': case 'deflect': Snd.play('pop'); break; case 'pop': Snd.play('pop'); sparks(e.x, e.y, e.z, 8, e.kind === 'coco' ? ['#7a4a22', '#fff8ea'] : undefined); break;
    case 'super': P.pop(f.d.moves.S.name.toUpperCase(), 92, C.haldi, 46); Snd.play('board'); Snd.play('voice', f.id + 'Super', true); break;
    case 'late': P.say('30 seconds! The strongest one left wins.'); break;
    case 'out': { cheer = 120; shake = Math.max(shake, 12); Snd.play('clap'); const by = e.by >= 0 ? label(e.by) : '', v = label(e.i); if (e.i === me) P.pop(`OUT! ${PLACE[e.n]} OF ${sim.a.length}`, 100, '#ff4b3a', 90); else if (e.how === 'rope') P.pop('OVER THE ROPE!', 84, '#fff', 50); P.say(e.how === 'time' ? `Time! ${v} is out.` : e.how === 'rope' ? `${by} threw ${e.i === me ? 'you' : v} out of the ring!` : `${by} knocked ${e.i === me ? 'you' : v} out!`); break; }
    case 'over': P.pop(e.w === me ? 'YOU WIN!' : label(e.w).toUpperCase() + ' WINS!', 120, C.haldi, 200); Snd.play('clap'); cheer = 240; break;
  } }
}

/* ---------- Drawing ---------- */
const MATY = 628, FLAT = .62, thin = (z) => 1 - z * .0007;
const at = (x, z, y = 0) => ({ x: P.vw() / 2 + (x - cx) * thin(z) * zoom, y: MATY - (z * FLAT + y * thin(z)) * zoom, k: thin(z) * zoom });
function quad(c, pts, fill) { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p.x, p.y)); c.closePath(); c.fillStyle = fill; c.fill(); }
function rope(c, pts, col, w) { for (const [lw, s] of [[w + 5, A.INK], [w, col]]) { c.lineWidth = lw; c.strokeStyle = s; c.beginPath(); c.moveTo(pts[0].x, pts[0].y); if (pts.length > 2) c.quadraticCurveTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y); else c.lineTo(pts[1].x, pts[1].y); c.stroke(); } }
const ROPE = [[58, '#e8256f'], [102, '#fff1cf'], [146, '#13806a']], X0 = -30, X1 = B.W + 30, Z0 = -26, Z1 = B.DEEP + 26;
const post = (c, x, z) => { const a = at(x, z), b = at(x, z, 166), w = 13 * a.k / .8; c.fillStyle = A.INK; c.fillRect(a.x - w - 3, b.y - 4, w * 2 + 6, a.y - b.y + 8); c.fillStyle = '#a8232c'; c.fillRect(a.x - w, b.y, w * 2, a.y - b.y); c.fillStyle = C.haldi; c.beginPath(); c.arc(a.x, b.y - 4, w * 1.15, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = A.INK; c.stroke(); };
function ringBack(c) {
  const f0 = at(X0, Z0), f1 = at(X1, Z0), b0 = at(X0, Z1), b1 = at(X1, Z1); quad(c, [{ x: f0.x - 8, y: f0.y }, { x: f1.x + 8, y: f1.y }, { x: f1.x + 8, y: 730 }, { x: f0.x - 8, y: 730 }], A.INK); c.fillStyle = '#7a1230'; c.fillRect(f0.x, f0.y + 6, f1.x - f0.x, 130);
  quad(c, [f0, f1, b1, b0], '#e9d3a4'); quad(c, [at(X0 + 70, 0), at(X1 - 70, 0), at(X1 - 90, B.DEEP), at(X0 + 90, B.DEEP)], '#f6e4bb'); c.lineWidth = 6; c.strokeStyle = A.INK; c.beginPath(); [f0, f1, b1, b0].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p.x, p.y)); c.closePath(); c.stroke();
  const m = at(B.W / 2, B.DEEP / 2); c.save(); c.globalAlpha = .55; c.translate(m.x, m.y); c.scale(1, .5); c.fillStyle = C.pink; c.beginPath(); c.arc(0, 0, 190 * zoom, 0, 7); c.fill(); A.sign(c, 'FULL FILMY', 0, 0, 86 * zoom, C.haldi, { depth: 0, skew: 0 }); c.restore();
  for (const [y, col] of ROPE) { rope(c, [at(X0, Z1, y), at(X1, Z1, y)], col, 5 * zoom); for (const s of [0, 1]) { const x = s ? X1 : X0, q = at(x + (s ? 1 : -1) * ropeK[s] * 70, B.DEEP / 2, y); rope(c, [at(x, Z1, y), q, at(x, Z0, y)], col, 6 * zoom); } } post(c, X0, Z1); post(c, X1, Z1);
}
function ringFront(c) { c.globalAlpha = .5; for (const [y, col] of ROPE) rope(c, [at(X0, Z0, y), at(X1, Z0, y)], col, 5 * zoom); c.globalAlpha = 1; post(c, X0, Z0); post(c, X1, Z0); }
function draw(c, scale, plain, t) {
  if (!sim) return; const s = sim, vw = P.vw(), sh = P.cfg.shake ? shake : 0, cam = clamp(cx + 100 - vw / 2, 0, Math.max(0, 1600 - vw)); c.save(); c.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh);
  A.backdrop(c, 'talkies', cam, vw, t, null); c.fillStyle = 'rgba(28,8,24,.42)'; c.fillRect(-20, -20, vw + 40, 760); ringBack(c);
  const pos = s.a.map((f, i) => { const o = slide[i], x = f.x + o.x, z = clamp(f.z + o.z, 0, B.DEEP), y = f.y + o.y, q = at(x, z, y); q.g = at(x, z); q.z = z; q.wx = x; return q; }), seen = s.a.filter((f) => !f.out || f.outT < 170);
  for (const tr of s.traps) { const q = at(tr.x, tr.z); A.coco(c, q.x, q.y - 9 * q.k, q.k, 0); }
  for (const f of seen) { if (f.x < 0 || f.x > B.W) continue; const q = pos[f.i]; c.fillStyle = 'rgba(43,18,15,.34)'; c.beginPath(); c.ellipse(q.g.x, q.g.y + 2, 56 * q.k, 15 * q.k, 0, 0, 7); c.fill(); if (!f.out) { c.lineWidth = f.i === me ? 7 : 4; c.strokeStyle = COL[f.i]; c.beginPath(); c.ellipse(q.g.x, q.g.y + 2, 62 * q.k, 18 * q.k, 0, 0, 7); c.stroke(); } }
  for (const f of seen.slice().sort((a, b) => pos[b.i].z - pos[a.i].z || a.i - b.i)) {
    const q = pos[f.i], an = anims[f.i], o = an.o || { t }; o.face = f.face; o.wear = f.hp < B.HP * .22 ? 3 : f.hp < B.HP * .48 ? 2 : f.hp < B.HP * .74 ? 1 : 0; Real.light(f.i, f.id, an.cur, o, q.wx + 100, f.face, Math.min(1.5, scale * 1.05 * q.k), plain || P.touch());
    if (f.out && f.outT > 110) c.globalAlpha = clamp((170 - f.outT) / 60, 0, 1); if (f.inv && !f.out && t >> 2 & 1) c.globalAlpha = .6; fx(c, f, q, true); Real.paste(c, f.i, q.x, q.y, q.k); fx(c, f, q, false); c.globalAlpha = 1;
  }
  for (const p of s.proj) { const q = at(p.x, p.z, p.y); if (p.kind === 'curl') A.curlBall(c, q.x, q.y, 25 * q.k, p.t * .16 * Math.sign(p.vx)); else if (p.kind === 'rose') A.rose(c, q.x, q.y, 1.35 * q.k); else A.coco(c, q.x, q.y, 1.2 * q.k, p.t * .22); }
  for (const p of parts) { const q = at(p.x, p.z, p.y); c.globalAlpha = 1 - p.t / 34; c.fillStyle = p.col; c.fillRect(q.x - p.r * q.k, q.y - p.r * q.k / 2, p.r * 2 * q.k, p.r * q.k); } c.globalAlpha = 1;
  ringFront(c);
  for (const f of seen) { if (f.out) continue; const q = pos[f.i]; const pal = f.i !== me && seats[f.i] && !seats[f.i].bot; A.sign(c, f.i === me ? 'YOU' : pal ? label(f.i) : '▼', q.x, q.y - 300 * q.k, f.i === me ? 30 : 21, COL[f.i], { depth: 2, skew: 0 }); if (f.hp < B.HP * B.WEAK && t >> 3 & 1) A.sign(c, 'THROW!', q.x, q.y - 300 * q.k - 28, 19, '#ff6a55', { depth: 1, skew: 0 }); }
  if (s.flash) { c.fillStyle = 'rgba(20,6,14,.5)'; c.fillRect(-20, -20, vw + 40, 760); const q = pos[s.flash.i]; Real.paste(c, s.flash.i, q.x, q.y, q.k * (1 + .14 * clamp(s.flash.t / 10, 0, 1))); }
  A.foreground(c, 'talkies', cam, vw, t, cheer / 30); c.restore(); board(c, vw);
}
function fx(c, f, q, behind) {
  if (f.st !== 'attack' || !f.mv) return; c.save(); c.translate(q.x, q.y); c.scale(q.k, q.k); c.translate(0, f.y - A.GROUND);
  if (f.mv.sup) { const k = f.t - f.mv.st, len = f.mv.reach || 500; if (behind && k > 0 && k <= f.mv.ac + 10) { const u = clamp(k / 14, 0, 1), fade = clamp((f.mv.ac + 10 - k) / 12, 0, 1); c.globalAlpha = fade; for (let i = 0; i < 5; i++) { const v = u * (i + 1) / 5; A.burst(c, f.face * (40 + len * v), A.GROUND - 110 + Math.sin(i * 2 + k * .3) * 20, 46 + i * 13, [C.red, C.haldi, '#fff8d8'][(i + (k >> 2)) % 3], k * .05 + i); } } }
  else P.effects(c, f, behind); c.restore();
}
function mic(c, x, y, col, say) { c.fillStyle = c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 3, y - 9, 6, 11, 3); c.fill(); c.beginPath(); c.arc(x, y - 1, 6, 0, Math.PI); c.moveTo(x, y + 5); c.lineTo(x, y + 9); c.stroke(); if (say) for (const s of [-1, 1]) { c.beginPath(); c.arc(x, y - 3, 11, s > 0 ? -.7 : Math.PI - .7, s > 0 ? .7 : Math.PI + .7); c.stroke(); } }
function board(c, vw) {
  const n = sim.a.length, w = Math.min(250, (vw - 24) / n - 10), x0 = (vw - n * (w + 10) + 10) / 2;
  sim.a.forEach((f, i) => {
    const x = x0 + i * (w + 10), y = 12; c.globalAlpha = f.out ? .5 : 1; c.fillStyle = A.INK; c.fillRect(x, y, w, 62); c.fillStyle = COL[i]; c.fillRect(x, y, 6, 62); if (i === me) { c.lineWidth = 4; c.strokeStyle = COL[i]; c.strokeRect(x, y, w, 62); }
    c.save(); c.beginPath(); c.rect(x + 8, y + 2, 54, 58); c.clip(); c.drawImage(P.portrait(f.id, f.out || f.hp < B.HP * B.WEAK ? 'hit' : 'n'), x - 32, y - 16, 126, 105); c.restore();
    f.ghost = f.ghost == null || f.ghost < f.hp ? f.hp : f.ghost + (f.hp - f.ghost) * .06; const bw = w - 78; c.fillStyle = '#5a2a22'; c.fillRect(x + 68, y + 28, bw, 14); c.fillStyle = '#fff'; c.fillRect(x + 68, y + 28, bw * f.ghost / B.HP, 14); c.fillStyle = f.hp < B.HP * B.WEAK ? '#ff4b3a' : '#2fae7e'; c.fillRect(x + 68, y + 28, bw * f.hp / B.HP, 14);
    c.fillStyle = '#4a3420'; c.fillRect(x + 68, y + 47, bw, 7); c.fillStyle = f.taali >= 100 ? (sim.f >> 2 & 1 ? '#fff6b8' : C.haldi) : '#c98a16'; c.fillRect(x + 68, y + 47, bw * f.taali / 100, 7);
    c.font = '18px ' + A.FONT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = COL[i]; const say = loud(i), hot = seats[i] && seats[i].mic && !seats[i].bot; c.fillText(f.out ? `${PLACE[f.out]}  ${label(i)}` : label(i), x + 68, y + 15, bw - (hot ? 26 : 0)); if (hot) mic(c, x + w - 20, y + 15, say || i === me && T && T.mic ? '#7be06a' : '#a58a78', say); c.globalAlpha = 1;
  });
  const left = Math.max(0, Math.ceil(sim.clock / 60)); A.sign(c, left, vw / 2 - 62, 110, 34, left < 31 ? '#ff6a55' : C.cream, { depth: 2, skew: 0 });
}

/* ---------- The room's page ---------- */
function render() {
  if (P.screen() !== 'room') return; const host = net && net.host, inside = net && (host || seats.length > 0 || note);
  $('rh').textContent = last ? (last.place === 1 ? 'You win the ring!' : last.name + ' wins the ring!') : 'The ring: last hero standing';
  $('rinfo').textContent = last ? `You: ${PLACE[last.place]} place, ${last.kos} thrown or knocked out.` : 'Up to 5 players, each on their own phone or computer. Bots take the empty places.';
  $('heads').replaceChildren(...D.ORDER.map((id) => { const b = el('button', 'head ' + D.FIGHTERS[id].side), k = el('canvas'); k.width = 180; k.height = 150; k.getContext('2d').drawImage(P.portrait(id, 'n'), 0, 0); b.append(k, el('span', '', D.FIGHTERS[id].name)); b.setAttribute('aria-pressed', id === hero); b.onclick = () => { Snd.play('tick'); choose(id); }; return b; }));
  micLook(); $('rout').hidden = !!net; $('rin').hidden = !inside; $('rmake').disabled = $('rjoin').disabled = !!busy; $('rmake').hidden = $('rjoinbox').hidden = !Net.can; $('rnote').textContent = busy || note || (Net.can ? '' : 'Online rooms are not available here. Play with bots.');
  if (net) { $('rcode').textContent = net.code; $('seats').replaceChildren(...Array.from({ length: B.MAX }, (_, i) => { const s = seats[i], d = el(s && T && s.mic && i !== me ? 'button' : 'div', 'seat', s ? nameOf(s, i) + (i === me ? ' (you)' : '') : 'Empty: bot'); d.style.borderColor = COL[i]; if (s) { d.append(el('small', '', D.FIGHTERS[s.hero].name)); if (T && s.mic) d.append(el('small', 'mc', i === me ? 'mic on' : T.lost(s.id) ? 'no voice link' : T.muted(s.id) ? 'muted: tap to hear' : 'mic on: tap to mute')); if (d.tagName === 'BUTTON') d.onclick = () => { T.mute(s.id); render(); }; } else d.style.opacity = .55; return d; })); $('rgo').hidden = !host; $('rwait').hidden = host || !!note; $('rgo').textContent = seats.length > 1 ? `Start with ${seats.length} players` : 'Start'; }
}
function invite() {
  if (!net) return; const url = `${location.origin}${location.pathname}?room=${net.code}`, text = `Full Filmy ring! 5 heroes, only one stays. Room ${net.code}: ${url}`, M = globalThis.bridge && globalThis.bridge.multiplayer;
  if (globalThis.Host) { if (M && M.isInviteSupported) M.inviteToRoom({ text: 'Join my ring!' }); return; } window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
}
function setup(page) {
  P = page; $('rmake').onclick = make; $('rjoin').onclick = () => join($('rcodein').value); $('rcodein').onkeydown = (e) => { if (e.key === 'Enter') join($('rcodein').value); }; $('rbots').onclick = () => start(true); $('rgo').onclick = () => start(false); $('rshare').onclick = invite; $('rshare').hidden = !!globalThis.Host && !(globalThis.bridge && globalThis.bridge.multiplayer && globalThis.bridge.multiplayer.isInviteSupported);
  $('rname').value = P.cfg.name; $('rname').oninput = () => { P.cfg.name = P.clean($('rname').value); P.store(); }; $('rback').onclick = () => { if (net) { leaveRoom(); render(); } else P.home(); };
  // A hidden tab gets no animation frames. The host must go on for the others, so a worker keeps the time.
  document.addEventListener('visibilitychange', () => { if (bell) { bell.terminate(); bell = null; } if (document.hidden && on && net && net.host && net.code) { let t0 = performance.now(); bell = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)']))); bell.onmessage = () => { const n = performance.now(); let k = 0; while (n - t0 >= 1000 / 60 && k++ < 8) { t0 += 1000 / 60; tick(0, false); } if (k > 8) t0 = n; }; } });
  addEventListener('pagehide', () => { if (T) T.stop(); if (net) net.close(); });
  if (T) { T.changed = () => { if (net && me >= 0 && seats[me] && !!seats[me].mic !== T.mic) micIs(); else render(); }; $('rtalk').onclick = micTap; $('talkb').onclick = () => { $('talkb').blur(); micTap(); }; setInterval(listen, 120); }
}
globalThis.Ring = { setup, open, tick, draw, quit, get online() { return !!net; }, get on() { return on; }, get peek() { return { sim, seats, me, net, last, note, busy, past: past.length, slide, queues }; } };
})();
