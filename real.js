'use strict';
/* The working film set around the fight: one lamp that really lights the fighters, damage that stays,
   a crew and an audience that react, and a camera operator who follows. Only pictures live here:
   nothing in this file can change who wins, so sim.js never reads it. */
(() => {
const A = globalThis.Art, D = globalThis.FF, { cut, P, ell, sheet, clamp, lerp, INK, C, TAU, GROUND, FLOOR, limb } = A;
const rnd = (a, b) => a + Math.random() * (b - a), W = 480, H = 440, OX = 240, OY = 372;
const LAMP = { set: { x: 318, y: 236 }, talkies: { x: 800, y: 300 } };
let stage = 'set', litter = [], holes = [], bulbs = [], tears = [], puffs = [], crew = [], torches = 0, swing = 0, swingV = 0, zoom = 1, tilt = 0, punch = 0, fx = 640, wear = [0, 0], shots = [], falls = 0, glow = 0, struck = 0;

/* ---------- Light ---------- */
const lampX = () => LAMP[stage].x + Math.sin(swing) * 210;
const lab = [0, 1, 2, 3, 4].map(() => ({ k: null, s: null })); let tmp = null;
const canvas = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
// Draws one fighter on his own sheet, then lights him from where the lamp stands. s keeps his outline for the shadow.
// The outline and the edges are worked out at half size: they are soft anyway, and it saves a phone most of the work.
function light(i, id, pose, o, worldX, face, res, plain) {
  const w = Math.ceil(W * res), h = Math.ceil(H * res), hw = Math.ceil(w / 2), hh = Math.ceil(h / 2), L = lab[i]; if (!L.k || L.k.width !== w || L.k.height !== h) { L.k = canvas(w, h); L.s = canvas(hw, hh); }
  // A fall or a spin needs more room, so the sheet is zoomed out for it instead of made bigger.
  L.f = Math.abs(Math.sin(pose[10] * A.R)) > .3 || Math.cos(pose[10] * A.R) < 0 || pose[11] > 10 ? Math.max(1.34, (pose[11] + 620) / OY) : 1; res /= L.f; if (!tmp || tmp.width !== hw || tmp.height !== hh) tmp = canvas(hw, hh);
  const dx = worldX - lampX(), side = clamp(dx / 130, -1, 1), far = clamp(Math.abs(dx) / 1100, 0, 1), g = L.k.getContext('2d'), s = L.s.getContext('2d'), t = tmp.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w, h); g.setTransform(res * face, 0, 0, res, OX * res, OY * res); g.lineJoin = g.lineCap = 'round';
  A.lit(-side * face, .62); A.puppet(g, id, pose, o); A.lit(0, 1);
  g.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'copy'; s.drawImage(L.k, 0, 0, hw, hh); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#1a0710'; s.fillRect(0, 0, hw, hh);
  // The side away from the lamp falls dark; the near edge catches it.
  const edge = (px, py, col, alpha, mode) => { t.globalCompositeOperation = 'copy'; t.drawImage(L.s, 0, 0); t.globalCompositeOperation = 'destination-out'; t.drawImage(L.s, px * res / 2, py * res / 2); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, hw, hh); g.globalCompositeOperation = mode; g.globalAlpha = alpha; g.drawImage(tmp, 0, 0, w, h); };
  if (!plain) { edge(-side * 13, -7, '#1c0818', .34, 'source-atop'); edge(side * 4.5, 4, stage === 'set' ? '#ffd79a' : '#cfe4ff', .8 - far * .45, 'source-atop'); }
  if (far > .3) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = (far - .3) * .28; g.fillStyle = '#22101f'; g.fillRect(0, 0, w, h); }
  if (glow > 0 && struck === i) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = glow / 9 * .26; g.fillStyle = '#fff3d0'; g.fillRect(0, 0, w, h); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
const put = (c, i, which) => { const f = lab[i].f || 1; c.drawImage(lab[i][which], -OX * f, -OY * f, W * f, H * f); };
const paste = (c, i, x, y, k = 1) => { c.save(); c.translate(x, y); c.scale(k, k); put(c, i, 'k'); c.restore(); };
function shadow(c, i, f, x, k) {
  const dx = f.x - lampX(), lift = f.y; c.save();
  c.fillStyle = `rgba(20,6,12,${.42 - Math.min(.26, lift * .0016)})`; c.beginPath(); c.ellipse(x, GROUND + 5, (44 - Math.min(20, lift * .1)) * k, 10, 0, 0, TAU); c.fill();
  // Film city: the lamp stands behind, so shadows run towards the camera. Talkies: the projector is in front, so they climb the screen.
  if (stage === 'set') { c.globalAlpha = .34; c.translate(x + clamp(dx / 700, -1, 1) * lift * .5, GROUND + 3 + lift * .1); c.transform(k, 0, -clamp(dx / 520, -1.5, 1.5), -.27 * k, 0, 0); put(c, i, 's'); }
  c.restore();
}
function onScreen(c, s, cam) {
  if (stage !== 'talkies') return; const x = 386 - cam * .85; c.save(); c.beginPath(); c.moveTo(x, 498); c.lineTo(x, 178); c.quadraticCurveTo(x + 414, 94, x + 828, 178); c.lineTo(x + 828, 498); c.clip();
  s.a.forEach((f, i) => { if (!lab[i].s) return; const X = x + 414 + (f.x - 800) * 1.12 + Math.sin(swing) * 60; c.globalAlpha = .3; c.save(); c.translate(X, 545 - f.y * 1.1); c.scale(1.42, 1.42); put(c, i, 's'); c.restore(); }); c.restore();
}

/* ---------- Things that break and stay broken ---------- */
const KINDS = { ply: ['#d9a35a', '#b77f3f', '#8a5a2b'], button: ['#fff1cf', '#f2c33c', '#e8256f'], glass: ['#e6fbff', '#bfe9ee'], coin: ['#f2c33c', '#d8a92c'], paper: ['#fffaf0', '#f0e0bb'], popcorn: ['#fff8ea', '#ffe07a'] };
function toss(kind, x, y, n, vx, vy, spread = 5) { for (let i = 0; i < n; i++) { const col = KINDS[kind]; litter.push({ kind, x, y, z: rnd(-52, 62), vx: vx + rnd(-spread, spread), vy: vy * rnd(.5, 1.15), a: rnd(0, 6), va: rnd(-.4, .4), r: kind === 'ply' ? rnd(7, 19) : rnd(3, 6), col: col[Math.floor(rnd(0, col.length))], still: 0 }); } if (litter.length > 64) litter.splice(0, litter.length - 64); }
function smoke(x, y, n, size, vx = 0, vy = 1) { for (let i = 0; i < n && puffs.length < 46; i++) puffs.push({ x: x + rnd(-size, size) * .5, y: y + rnd(0, size * .3), vx: vx + rnd(-2.6, 2.6), vy: vy * rnd(.4, 1.3), r: size * rnd(.5, 1), t: 0, life: rnd(26, 52), a: rnd(0, 6) }); }
let puffArt = null; const puff = () => puffArt || (puffArt = sheet(128, 128, (c) => { for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), d = rnd(0, 34), r = rnd(12, 28), g = c.createRadialGradient(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 0, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r); g.addColorStop(0, i % 3 ? 'rgba(226,190,146,.2)' : 'rgba(120,72,50,.17)'); g.addColorStop(1, 'rgba(200,150,110,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } }));
// A plank that gave way. Nothing repairs it until the next match.
function crack(x, big) {
  if (holes.some((h) => Math.abs(h.x - x) < 110 && h.big >= big)) return; const w = big ? 82 : 40, h = big ? 18 : 9, top = [], bot = []; for (let i = 0; i <= 9; i++) { const u = i / 9, e = Math.sin(u * Math.PI); top.push([-w + u * w * 2 + rnd(-5, 5), -h * e * rnd(.55, 1.1)]); bot.push([-w + u * w * 2 + rnd(-6, 6), h * e * rnd(.6, 1.25)]); }
  const line = (a) => a.map((q) => q.join(' ')).join('L'), ribs = []; for (let i = 0; i < (big ? 9 : 5); i++) { const a = rnd(0, TAU), l = rnd(.9, 1.55); ribs.push([Math.cos(a) * w * .7, Math.sin(a) * h * .8, Math.cos(a) * w * l, Math.sin(a) * h * l * 1.5]); }
  holes.push({ x, z: rnd(2, 16), big, path: P('M' + line(top) + 'L' + line(bot.reverse()) + 'Z'), lip: P('M' + line(top)), ribs }); if (holes.length > 5) holes.shift();
}
// Mountains are plywood. A super that lands in front of them goes through.
function tear(x) {
  const at = stage === 'set' ? clamp(x, 470, 1140) : clamp(x, 470, 1130), y = rnd(285, 375); if (tears.length > 2 || tears.some((q) => Math.abs(q.x - at) < 150)) return;
  const p = [], big = stage === 'set' ? 62 : 54; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, r = big * (i % 2 ? rnd(.62, .82) : rnd(1, 1.3)); p.push(`${Math.cos(a) * r * (stage === 'set' ? 1 : .5)} ${Math.sin(a) * r * (stage === 'set' ? 1 : 1.7)}`); }
  tears.push({ x: at, y, path: P('M' + p.join('L') + 'Z'), t: 0, who: tears.length });
}

/* ---------- People who are paid to be here ---------- */
const TEAM = [ // x on the floor, shirt, trousers, skin, job
  { x: 212, top: '#d9d2c4', leg: '#38435e', skin: '#9a5e38', job: 'board' }, { x: 404, top: '#34495e', leg: '#6b5a45', skin: '#7a4729', job: 'reflector' },
  { x: 1190, top: '#b4472f', leg: '#2f3440', skin: '#b87a4b', job: 'powder' }, { x: 1296, top: '#2f6f63', leg: '#4b3b2c', skin: '#8f5730', job: 'boom' }, { x: 1398, top: '#c9a23f', leg: '#2b2f3c', skin: '#a8643a', job: 'phone' }];
let teamArt = null;
function team() {
  return teamArt || (teamArt = TEAM.map((m, n) => [0, 1, 2].map((pose) => sheet(200, 270, (c) => { // 0 working, 1 ducking, 2 cheering
    c.translate(100, 260); c.lineCap = c.lineJoin = 'round'; A.lit(-1, .55); const dk = 'rgba(30,8,20,.5)', duck = pose === 1, up = pose === 2, hip = duck ? -44 : -78;
    for (const a of duck ? [[52, -46], [30, -62]] : [[5, 0], [-6, -2]]) { c.save(); c.translate(a[0] > 20 && a[0] < 40 ? 6 : -4, hip); c.rotate(-a[0] * A.R); limb(c, 40, 13, 10, m.leg, dk); c.translate(0, 40); c.rotate(-(a[1] - a[0]) * A.R); limb(c, 34, 10, 8, m.leg, dk); cut(c, P('M-9 30 h22 q8 4 6 11 h-28Z'), '#201713', null, 4); c.restore(); }
    c.save(); c.translate(0, hip); c.rotate(duck ? .5 : up ? -.06 : .05); const sh = 23; const armAt = (x, u, l) => { c.save(); c.translate(x, -60); c.rotate(-u * A.R); limb(c, 32, 9, 8, m.top, dk); c.translate(0, 32); c.rotate(-(l - u) * A.R); limb(c, 30, 7.5, 6, m.skin, dk); cut(c, ell(0, 33, 8, 8), m.skin, null, 4); if (x < 0 || m.job !== 'boom') { c.translate(0, 34); c.rotate(l * A.R); prop(c, m.job, x < 0); } c.restore(); };
    const arms = duck ? [[125, 205], [140, 215]] : up ? [[160, 175], [195, 178]] : m.job === 'boom' ? [[150, 172], [150, 172]] : m.job === 'reflector' ? [[70, 95], [55, 95]] : m.job === 'phone' ? [[40, 125], [10, 20]] : [[30, 95], [-6, 12]];
    armAt(sh - 7, ...arms[1]); cut(c, P(`M${-sh} 4 L${-sh - 2} -60 Q0 -76 ${sh} -60 L${sh - 2} 4 Q0 10 ${-sh} 4Z`), m.top, dk); c.strokeStyle = 'rgba(30,8,20,.3)'; c.lineWidth = 2.5; for (const y of [-44, -24, -8]) { c.beginPath(); c.moveTo(-sh + 3, y); c.quadraticCurveTo(-4, y + 9, 6, y + 1); c.stroke(); }
    cut(c, P('M-7 -62 v-16 h15 v16Z'), m.skin, null, 3); cut(c, P('M-17 -92 C-18 -120 20 -120 20 -93 C21 -76 12 -68 4 -68 C-8 -68 -17 -78 -17 -92Z'), m.skin, dk);
    if (n % 2) { cut(c, P('M-20 -96 C-22 -126 24 -126 23 -101 L36 -98 L22 -94Z'), n === 3 ? '#8c1019' : '#1f3f6b', null, 4); } else cut(c, P('M-20 -86 C-26 -126 24 -128 22 -99 C8 -106 -8 -106 -12 -90Z'), '#1d1210', null, 4);
    c.fillStyle = INK; if (duck) { c.fillRect(6, -93, 9, 3); } else { c.beginPath(); c.arc(10, -92, 2.6, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(11, -79, up || duck ? 4.5 : 3.5, up || duck ? 5 : 1.4, 0, 0, TAU); c.fill();
    if (n === 0 || n === 3) { c.lineWidth = 4; c.strokeStyle = '#15100f'; c.beginPath(); c.arc(1, -96, 21, Math.PI * 1.02, Math.PI * 1.95); c.stroke(); cut(c, ell(-6, -92, 7, 9), '#2c2422', null, 3); }
    armAt(-sh + 8, ...arms[0]); c.restore(); A.lit(0, 1);
  }))));
}
function prop(c, job, front) {
  if (!front) return;
  if (job === 'board') { cut(c, P('M-6 -6 h48 v34 h-48Z'), '#221a18', null, 3); cut(c, P('M-6 -14 l46 -12 3 10 -47 11Z'), '#fff1cf', null, 3); c.fillStyle = '#fff1cf'; c.font = '11px ' + A.FONT; c.textAlign = 'left'; c.fillText('TAKE 73', 1, 15); }
  else if (job === 'reflector') cut(c, P('M4 -52 l46 -8 8 96 -46 8Z'), '#e9edf0', '#9aa7ae', 3.5);
  else if (job === 'powder') cut(c, ell(8, 2, 12, 9), '#f4b8c8', '#c97b91', 3);
  else if (job === 'phone') { cut(c, P('M-2 -14 h13 v25 h-13Z'), '#15161c', null, 2.5); c.fillStyle = '#9fdcff'; c.fillRect(1, -11, 8, 19); }
  else if (job === 'boom') { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-36, 12); c.lineTo(80, -46); c.stroke(); cut(c, ell(82, -48, 16, 9, -.45), '#7d7a80', '#4b484f', 3); }
}

/* ---------- What each blow does to the place ---------- */
function reset(st) { stage = st; litter = []; holes = []; bulbs = []; tears = []; puffs = []; shots = []; wear = [0, 0]; torches = falls = 0; swing = swingV = tilt = punch = glow = 0; zoom = 1; crew = TEAM.map((m) => ({ x: m.x, pose: 0, t: Math.floor(rnd(0, 200)), hold: 0 })); }
const scare = (x, how) => { for (const p of crew) { const near = Math.abs(p.x - x) < (how > 2 ? 2000 : how > 1 ? 430 : 210); if (near) { p.pose = 1; p.hold = 26 + how * 14 + Math.floor(rnd(0, 14)); } } };
const applause = (n) => { for (const p of crew) { p.pose = 2; p.hold = n + Math.floor(rnd(0, 30)); } };
function slam(s, x, power) { // power 1: someone lands on their back. 2: a throw. 3: a super.
  smoke(x, 4, 5 + power * 4, 30 + power * 15, 0, .8 + power * .5); falls++; if (power > 1 || falls % 3 === 0) crack(x, power > 1 ? 1 : 0); toss('ply', x, 6, power * 3 - 1, 0, 5 + power * 3, 4 + power * 2); swingV += (x > lampX() ? 1 : -1) * (.012 + power * .014); scare(x, power); for (const l of litter) if (Math.abs(l.x - x) < 120 + power * 120 && l.still) { l.still = 0; l.vy = rnd(2, 3 + power * 2.5); l.vx = (l.x - x) * .02 + rnd(-1, 1); l.va = rnd(-.3, .3); }
  if (stage === 'talkies') { let n = power; for (let i = 0; i < 31 && n; i++) { const j = Math.round((x - 358) / 884 * 30) + (i & 1 ? 1 : -1) * Math.ceil(i / 2); if (j < 0 || j > 30 || bulbs[j]) continue; bulbs[j] = 1; n--; shots.push({ bulb: j, t: 0 }); } if (power > 1) toss('coin', x, -40, power * 4, 0, 17, 9); }
}
function on(e, s) {
  const say = (n) => globalThis.Snd.play(n);
  if (e.type === 'hit') {
    const v = s.a[e.i], a = s.a[e.by], heavy = e.key === 'S' ? 3 : e.dmg >= 75 || e.key === 'grab' ? 2 : 1, d = Math.sign(v.x - a.x) || a.face; glow = heavy > 1 ? 7 : 3; struck = e.i;
    shots.push({ x: e.x, y: e.y, d, k: heavy, t: 0 }); smoke(e.x, e.y - 14, 1 + heavy, 20 + heavy * 9, d * (1.5 + heavy), .8); if (heavy > 1 || Math.random() < .35) toss('button', e.x, e.y, heavy, d * 5, 7, 3); punch = Math.max(punch, [0, .02, .075, .14][heavy]); tilt += d * [0, .002, .009, .02][heavy];
    if (heavy > 1) { slam(s, v.x, heavy); say('crack'); if (heavy > 2) { tear(v.x); say('glass'); } } else scare(e.x, 1); if (stage === 'talkies' && heavy > 1) say('glass'); if (stage === 'talkies' && e.n >= 3) toss('paper', e.x + rnd(-260, 260), -40, 4, 0, 19, 4);
  } else if (e.type === 'land' && !e.soft) { slam(s, s.a[e.i].x, 1); say('crack'); }
  else if (e.type === 'jump' || e.type === 'dash') smoke(s.a[e.i].x, 0, 3, 24, -s.a[e.i].face * 1.4, .7);
  else if (e.type === 'ko') { applause(150); if (stage === 'talkies') { for (let i = 0; i < 5; i++) toss(i % 2 ? 'coin' : 'paper', rnd(360, 1240), -40, 6, 0, 20, 5); } }
  else if (e.type === 'round') { wear = [0, 0]; for (const p of crew) p.pose = 0; }
  else if (e.type === 'popcorn') toss('popcorn', s.a[e.i].x, 130, 14, 0, 8, 6);
}
function tick(s, vw, cam, shaking, quiet) {
  for (const l of litter) { if (l.still) continue; l.x += l.vx; l.y += l.vy; l.vy -= .62; l.a += l.va; if (l.y <= 0 && l.vy < 0) { l.y = 0; l.vy *= -.34; l.vx *= .6; l.va *= .5; if (l.vy < 1.1) { l.still = 1; l.vy = 0; if (l.kind === 'ply') l.a = Math.round(l.a / 3.14) * 3.14 + rnd(-.18, .18); } } }
  for (const p of puffs) { p.t++; p.x += p.vx; p.y += p.vy; p.vx *= .93; p.vy *= .96; } puffs = puffs.filter((p) => p.t < p.life); for (const q of shots) q.t++; shots = shots.filter((q) => q.t < (q.bulb == null ? 9 : 30)); for (const q of tears) q.t++;
  swingV += -swing * .012; swingV *= .984; swing = clamp(swing + swingV, -.9, .9); if (glow > 0) glow--;
  for (const p of crew) { p.t++; if (p.hold && !--p.hold) p.pose = 0; } torches = lerp(torches, s.a.some((f) => f.hp < f.max * .25) || s.phase === 'ko' ? 1 : 0, .03);
  s.a.forEach((f, i) => { const k = 1 - f.hp / f.max; wear[i] = s.phase === 'intro' ? 0 : Math.max(wear[i], k > .78 ? 3 : k > .52 ? 2 : k > .26 ? 1 : 0); });
  // The camera operator: close when they are close, wide when they are apart or in the air, closest on the last blow.
  const [a, b] = s.a, gap = Math.abs(a.x - b.x), high = Math.max(a.y, b.y), end = s.phase === 'ko' && s.pt < 70; let want = s.cine ? 1 : s.phase === 'fight' || end ? clamp(1.36 - gap / 1150, 1, 1.27) - clamp(high / 900, 0, .25) : 1; if (end) want = s.pt < 34 ? Math.min(want, 1.1) : want + .14; // first the words, then his face
    if (quiet) want = Math.min(want, 1.05); if (!shaking) want = 1 + (want - 1) * .4;
  zoom += (Math.max(1, want) - zoom) * (end ? .12 : .045); punch *= .84; tilt *= .86; fx += (clamp((a.x + b.x) / 2 - cam, vw * .25, vw * .75) - fx) * .2;
}
const view = (shaking) => ({ z: zoom + (shaking ? punch : 0), x: fx, y: 706, r: shaking ? tilt : 0 });

/* ---------- Drawing ---------- */
function behind(c, s, cam, vw, t) {
  const mx = -cam * .85;
  for (const q of tears) { const x = q.x + mx, y = q.y; c.save(); c.translate(x, y); c.fillStyle = stage === 'set' ? '#0d1d1c' : '#2a0b16'; c.fill(q.path); c.save(); c.clip(q.path);
    if (stage === 'set' && q.t > 70) { const up = clamp((q.t - 70) / 24, 0, 1), im = team()[(q.who * 2 + 1) % 5][0]; c.globalAlpha = .95; c.drawImage(im, -106, -44 + (1 - up) * 90, 200, 270); } c.restore();
    c.lineWidth = 9; c.strokeStyle = stage === 'set' ? '#d9a35a' : '#f4efe0'; c.lineJoin = 'miter'; c.stroke(q.path); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(q.path); c.lineJoin = 'round'; c.restore(); }
  if (stage === 'talkies') for (let i = 0; i < 31; i++) if (bulbs[i]) { const k = i / 30, x = 358 + k * 884 + mx, y = 154 - Math.sin(k * Math.PI) * 74; c.fillStyle = '#3a2412'; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); c.strokeStyle = '#d6cfae'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6, y + 3); c.lineTo(x - 2, y - 3); c.lineTo(x + 2, y + 4); c.lineTo(x + 6, y - 2); c.stroke(); }
  for (const q of shots) if (q.bulb != null) { const k = q.bulb / 30, x = 358 + k * 884 + mx, y = 154 - Math.sin(k * Math.PI) * 74; for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#fff8d8' : '#bfe9ee'; c.fillRect(x + Math.cos(i * 2.3) * q.t * 2.2, y + q.t * q.t * .4 + Math.sin(i * 3) * q.t, 5, 4); } }
  onScreen(c, s, cam);
}
const pools = {}; const pool = (st) => pools[st] || (pools[st] = sheet(1100, 110, (c) => { c.scale(.25, .5); c.translate(2200, GROUND - 8 - FLOOR); c.scale(1, .34); const g = c.createRadialGradient(0, 0, 60, 0, 0, 760); g.addColorStop(0, st === 'set' ? 'rgba(255,214,140,.3)' : 'rgba(214,230,255,.2)'); g.addColorStop(.42, 'rgba(120,50,30,0)'); g.addColorStop(1, 'rgba(18,5,16,.6)'); c.fillStyle = g; c.fillRect(-2200, -700, 4400, 1500); }));
function floor(c, s, cam, vw, t) {
  // The pool of light on the boards, and the dark outside it.
  const X = lampX() + (stage === 'set' ? 330 : 0) - cam; c.drawImage(pool(stage), X - 2200, FLOOR, 4400, 220);
  if (stage === 'set') {
    const T = team(); crew.forEach((p, i) => { const x = p.x - cam * .94 - 60 * .06, im = T[i][p.pose], left = p.x > 800, hop = p.pose === 2 ? Math.abs(Math.sin(p.t * .22)) * 12 : p.pose ? Math.sin(p.t * .9) * 1.2 : Math.sin(p.t * .05) * 1.4; c.fillStyle = 'rgba(20,6,12,.35)'; c.beginPath(); c.ellipse(x + 8, 531, 32, 6, 0, 0, TAU); c.fill(); c.save(); c.translate(x, 534 - hop); c.scale(left ? -.92 : .92, .92); c.drawImage(im, -100, -260); c.restore(); }); lamp(c, cam);
  }
  for (const h of holes) { const x = h.x - cam; c.save(); c.translate(x, GROUND + h.z); c.lineCap = 'round'; for (const [a, b, e, f] of h.ribs) { c.strokeStyle = 'rgba(28,8,6,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); } c.fillStyle = '#170807'; c.fill(h.path); c.save(); c.clip(h.path); c.translate(0, h.big ? 9 : 5); c.strokeStyle = '#5a2d17'; c.lineWidth = h.big ? 11 : 7; c.stroke(h.lip); c.restore(); c.strokeStyle = '#e0a868'; c.lineWidth = 2.5; c.stroke(h.path); c.restore(); }
  rubbish(c, cam, false);
}
let beamArt = null; const beam = () => beamArt || (beamArt = sheet(360, 225, (c) => { c.scale(.5, .5); c.translate(-40, 215); const g = c.createLinearGradient(40, 0, 760, 0); g.addColorStop(0, 'rgba(255,226,160,.34)'); g.addColorStop(1, 'rgba(255,214,140,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(42, -24); c.lineTo(760, -210); c.lineTo(760, 230); c.lineTo(42, 24); c.fill(); }));
function lamp(c, cam) {
  const x = LAMP.set.x - cam * .94, y = LAMP.set.y; c.lineCap = 'round'; for (const [w, col] of [[9, INK], [5, '#77736f']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(x, y + 26); c.lineTo(x, 490); c.moveTo(x, 440); c.lineTo(x - 38, 530); c.moveTo(x, 440); c.lineTo(x + 38, 530); c.moveTo(x, 440); c.lineTo(x + 4, 536); c.stroke(); }
  c.save(); c.translate(x, y); c.rotate(.34 + swing * .8); c.drawImage(beam(), 40, -215, 720, 450);
  cut(c, P('M-46 -26 h66 l22 -10 v72 l-22 -10 h-66Z'), '#34302f', '#171312', 4); cut(c, P('M42 -37 l30 -22 v18 l-28 14Z M42 37 l30 22 v-18 l-28 -14Z'), '#211c1b', null, 4); c.fillStyle = '#fffbe8'; c.fillRect(40, -30, 6, 60); c.strokeStyle = '#55504d'; c.lineWidth = 3; for (const q of [-34, -24, -14]) { c.beginPath(); c.moveTo(q, -16); c.lineTo(q, 16); c.stroke(); } c.restore();
}
function rubbish(c, cam, near) {
  for (const l of litter) { if ((l.z > 14) !== near) continue; const x = l.x - cam, y = GROUND + l.z - l.y; if (l.y < 50) { c.fillStyle = 'rgba(20,6,12,.3)'; c.fillRect(x - l.r, GROUND + l.z + 2, l.r * 2, 3); } c.save(); c.translate(x, y); c.rotate(l.a); c.fillStyle = l.col; c.strokeStyle = 'rgba(43,18,15,.8)'; c.lineWidth = 1.5; c.beginPath(); if (l.kind === 'ply') { c.moveTo(-l.r, -3); c.lineTo(l.r * .7, -4); c.lineTo(l.r, 1); c.lineTo(l.r * .4, 3); c.lineTo(-l.r * .8, 4); c.closePath(); } else if (l.kind === 'paper') c.rect(-6, -4, 12, 8); else c.ellipse(0, 0, l.r, l.still && l.kind !== 'popcorn' ? l.r * .5 : l.r, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
}
function front(c, s, cam, vw, t) {
  for (const q of shots) if (q.bulb == null) { const x = q.x - cam, y = GROUND - q.y, k = q.t / 9; c.save(); c.translate(x, y); // Contact: a white core, then sweat and air thrown the way the blow went.
    if (q.t < 4) { c.fillStyle = '#fffdf2'; c.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + q.x, r = (i % 2 ? 11 : 24 + (i * 7 % 5) * 6) * (.7 + q.k * .42) * (1.15 - q.t * .16); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); }
    c.globalAlpha = 1 - k; c.lineCap = 'round'; for (let i = 0; i < 5 + q.k * 3; i++) { const a = (i / (4 + q.k * 3) - .5) * 2.1, r0 = 20 + k * 74 * (.6 + (i * 5 % 4) * .22) * (.7 + q.k * .3); c.strokeStyle = i % 3 ? '#eafaff' : '#ffe9b8'; c.lineWidth = 4.5 * (1 - k) + 1; c.beginPath(); c.moveTo(Math.cos(a) * r0 * q.d, Math.sin(a) * r0); c.lineTo(Math.cos(a) * (r0 + 15) * q.d, Math.sin(a) * (r0 + 15)); c.stroke(); } c.restore(); }
  rubbish(c, cam, true); const im = puff(); for (const p of puffs) { const k = p.t / p.life, r = p.r * (1 + k * 1.7); c.save(); c.globalAlpha = Math.sin(Math.min(1, k * 3 + .25) * 1.57) * (1 - k) * .62; c.translate(p.x - cam, GROUND - p.y); c.rotate(p.a + k * .7); c.drawImage(im, -r * 1.5, -r * 1.5, r * 3, r * 3); c.restore(); }
}
// Phone torches come up in the hall when someone is nearly finished.
function hall(c, cam, vw, t) {
  if (stage !== 'talkies' || torches < .03) return; for (let i = 0; i < 15; i++) { const x = i * 121 + (i * 47 % 60) - cam * 1.05, y = 640 + (i * 31 % 34) - torches * 34 + Math.sin(t * .05 + i) * 7; if (x < -30 || x > vw + 30) continue; c.globalAlpha = torches; c.fillStyle = 'rgba(190,225,255,.16)'; c.beginPath(); c.arc(x, y, 25, 0, TAU); c.fill(); c.fillStyle = '#12060c'; c.fillRect(x - 6, y - 9, 12, 60); c.fillStyle = '#f4fbff'; c.beginPath(); c.arc(x, y - 3, 4.5, 0, TAU); c.fill(); } c.globalAlpha = 1;
}
// The super's blow: a dust column from the hole in the floor. The painted star is gone.
function blast(c, x, y, q) {
  const im = puff(); c.save(); if (q < .3) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 100); g.addColorStop(0, 'rgba(255,250,232,1)'); g.addColorStop(.35, 'rgba(255,238,200,.55)'); g.addColorStop(1, 'rgba(255,225,170,0)'); c.save(); c.globalAlpha = 1 - q / .3; c.translate(x, y + 24); c.scale(2.2 + q * 6, 1.3 + q * 2); c.fillStyle = g; c.fillRect(-100, -100, 200, 200); c.restore(); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI, sp = 110 + (i * 53 % 170), e = 1 - (1 - q) ** 3, r = 46 + (i * 29 % 40) + q * 66; c.globalAlpha = (1 - q) * .95; c.drawImage(im, x + Math.cos(a) * sp * e * 1.7 - r * 1.4, y + 60 - Math.sin(a) * sp * e * 1.25 - r * 1.4, r * 2.8, r * 2.8); } c.restore();
}
globalThis.Real = { reset, on, tick, view, light, paste, shadow, behind, floor, front, hall, blast, wear: (i) => wear[i], room: (i) => lab[i].f * OY, // how far above the feet his sheet reaches
  get counts() { return { litter: litter.length, holes: holes.length, bulbs: bulbs.filter(Boolean).length, tears: tears.length, zoom }; } };
})();
