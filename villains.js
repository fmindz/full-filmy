'use strict';
/* Drawings for Mooch Maharaj, Choti Cyclone, Ghungraale Bhai, Hasmukh Hathoda and Gamcha Guru.
   All invented characters. Rules and numbers are in data.js; this file only draws.
   Each EX entry: dress (body), back (behind the body), held (on a rival being thrown), act (pose extras),
   fx (special moves), cine (super pose), cineBack and cineFront (super). */
(() => {
const A = globalThis.Art, { EX, LOOK, TORSO, HEAD, POSE, SPEC, taunt, C, INK, FONT, GROUND, TAU, P, cut, ell, eyes, mouth, nose, clamp, lerp, sign } = A;
const Z = [0, 0, 0], BLACK = '#1a1316', RED = '#d5202f';

/* ---------- Shared shapes ---------- */
const line = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i));
const path = (pts) => P('M' + pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'));
// A tapering lock of hair along a list of points, with a shine.
function lock(c, pts, w0, w1, col = BLACK, shine = '#5b4a4c') {
  c.lineCap = c.lineJoin = 'round';
  for (const [add, k, s] of [[5, 1, INK], [0, 1, col], [0, .22, shine]]) { c.strokeStyle = s; for (let i = 1; i < pts.length; i++) { c.lineWidth = (w0 + (w1 - w0) * i / pts.length) * k + add; c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke(); } }
}
// The red checked gamcha along a list of points.
function cloth(c, pts, w) {
  const up = [], dn = [], at = (i) => pts[clamp(i, 0, pts.length - 1)];
  pts.forEach((q, i) => { const a = at(i - 1), b = at(i + 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = (typeof w === 'function' ? w(i / (pts.length - 1)) : w) / 2; up.push([q[0] - dy / l * h, q[1] + dx / l * h]); dn.push([q[0] + dy / l * h, q[1] - dx / l * h]); });
  const q = path(up.concat(dn.slice().reverse())); q.closePath(); c.lineJoin = 'round'; cut(c, q, RED, null, 5);
  c.save(); c.clip(q); c.strokeStyle = 'rgba(255,244,225,.85)'; c.lineWidth = 2.4;
  for (const u of [.28, .72]) c.stroke(path(up.map((a, i) => [lerp(a[0], dn[i][0], u), lerp(a[1], dn[i][1], u)])));
  let run = 0; for (let i = 1; i < pts.length; i++) { run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (run > 13) { run = 0; c.stroke(path([up[i], dn[i]])); } } c.restore();
}
const bez = (a, b, d, e, n = 14) => line(n, (u) => { const v = 1 - u; return [0, 1].map((k) => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * d[k] + u * u * u * e[k]); });
// One springy ball of hair. rot turns it.
function curlBall(c, x, y, r, rot, small) {
  const n = small ? 9 : 12, p = new Path2D(); for (let i = 0; i < n; i++) { const a = i / n * TAU + rot, X = x + Math.cos(a) * r * .8, Y = y + Math.sin(a) * r * .8; p.moveTo(X + r * .32, Y); p.arc(X, Y, r * .32, 0, TAU); } p.moveTo(x + r * .85, y); p.arc(x, y, r * .85, 0, TAU);
  c.lineWidth = 9; c.strokeStyle = INK; c.stroke(p); c.fillStyle = BLACK; c.fill(p); c.strokeStyle = '#6a5254'; c.lineWidth = clamp(r * .07, 2, 7); c.lineCap = 'round';
  const m = r > 90 ? 16 : r < 20 ? 1 : 7; for (let i = 0; i < m; i++) { const a = i * 2.4 + rot, d = m === 1 ? 0 : r * .8 * Math.sqrt((i + .4) / m), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, q = r * (m === 1 ? .42 : r > 90 ? .11 : .15); c.beginPath(); for (let k = 0; k <= 10; k++) { const b = k * .85 + rot + i, z = q * (.25 + k * .075); c[k ? 'lineTo' : 'moveTo'](X + Math.cos(b) * z, Y + Math.sin(b) * z); } c.stroke(); }
}
A.curlBall = curlBall;
const hoop = (c, x, y, r) => { for (const [w, s] of [[6, INK], [3, '#f2c33c']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } };
// A smile for people who did not ask for one.
function grin(c, x, y, w, h) { const q = P(`M${x - w} ${y} Q${x} ${y + h * .5} ${x + w} ${y - 3} Q${x + w * .7} ${y + h * 1.5} ${x} ${y + h * 1.5} Q${x - w * .8} ${y + h * 1.4} ${x - w} ${y}Z`); cut(c, q, '#fffdf4', null, 4); c.save(); c.clip(q); c.lineWidth = 2; c.strokeStyle = INK; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(x + i * w * .24, y - 4); c.lineTo(x + i * w * .22, y + h * 2); c.stroke(); } c.beginPath(); c.moveTo(x - w, y + h * .55); c.quadraticCurveTo(x, y + h * 1.15, x + w, y + h * .5); c.stroke(); c.restore(); }
// The big hammer, held at 0,0 with the head at the top.
function hammer(c, s, happy) {
  c.save(); c.scale(s, s); cut(c, P('M-6 14 L-5 -96 h10 L6 14Z'), '#c98a4b', '#8f5a2a', 4.5); cut(c, P('M-46 -138 Q-50 -112 -46 -84 L46 -84 Q50 -112 46 -138Z'), '#8d97a8', '#5f6878', 5); cut(c, P('M-46 -138 h16 v54 h-16Z'), '#f2b21b', null, 4); cut(c, P('M30 -138 h16 v54 h-16Z'), '#f2b21b', null, 4);
  if (happy) { c.fillStyle = INK; for (const x of [-10, 12]) { c.beginPath(); c.ellipse(x, -121, 4, 6, 0, 0, TAU); c.fill(); } c.lineWidth = 4; c.strokeStyle = INK; c.beginPath(); c.arc(1, -112, 16, .3, Math.PI - .3); c.stroke(); } c.restore();
}

/* ---------- Mooch Maharaj ---------- */
LOOK.mooch = { skin: '#bd7a4c', skinD: '#925631', T: 84, arm: 15, leg: 15, top: '#7c1f3f', topD: '#54112a', leg1: '#fff3dc', leg2: '#d9c39a', shoe: ['#f2b21b', '#c4860f'], accent: '#7c1f3f', sh: 42 };
TORSO.mooch = P('M-31 8 C-36 -24 -48 -46 -46 -68 Q-40 -88 -18 -88 L18 -88 Q42 -86 47 -66 C48 -42 38 -20 34 9 Q0 18 -31 8Z');
function mooch(c, t, dx = 0) {
  const w = Math.sin(t * .09) * 3;
  for (const d of [-1, 1]) lock(c, bez([9, -21], [9 + d * 22, -10], [9 + d * 64, -8 + w * d], [9 + d * 60, -46 + w]).concat(bez([9 + d * 60, -46 + w], [9 + d * 56, -58 + w], [9 + d * 40, -54 + w], [9 + d * 45, -43 + w], 6)), 17, 5);
}
HEAD.mooch = (c, m, t, o = {}) => {
  const L = LOOK.mooch; cut(c, ell(-24, -42, 7, 11), L.skin, L.skinD, 3.5); hoop(c, -25, -28, 5);
  cut(c, P('M-27 -56 C-28 -92 38 -92 38 -56 L38 -26 Q34 0 10 0 Q-20 -2 -26 -28Z'), L.skin, L.skinD); eyes(c, m, { x1: 26, x2: 0, y: -47, r: 7.5, brow: 9, bc: BLACK }); if (m === 'win' || m === 'hit') mouth(c, m, 12, -10, 10); nose(c, 17, -32, 10, L.skin);
  // The turban, its jewel and its feather.
  cut(c, P(`M2 -104 C-6 -136 ${12 + Math.sin(t * .08) * 4} -150 ${30 + Math.sin(t * .08) * 6} -152 C26 -134 20 -122 14 -104Z`), '#fff3dc', '#f2b21b', 4);
  cut(c, P('M-32 -58 C-50 -82 -36 -116 4 -116 C46 -118 58 -84 42 -60 C22 -74 -8 -74 -32 -58Z'), '#17807a', '#0d5450'); c.lineWidth = 3.5; c.strokeStyle = '#0a3f3c'; c.stroke(P('M-36 -74 Q0 -106 48 -78 M-30 -96 Q10 -116 44 -94 M-34 -64 Q4 -88 46 -66'));
  cut(c, ell(9, -88, 10, 12), '#f2b21b', '#c4860f', 3.5); cut(c, ell(9, -88, 4.5, 6), RED, null, 2); if (!o.noMooch) mooch(c, t);
};
EX.mooch = {
  dress(c, t, o) {
    cut(c, P('M-32 6 C-40 26 -36 40 -34 50 L-4 46 L2 4Z'), '#7c1f3f', '#54112a', 4); cut(c, P('M34 6 C40 26 38 40 36 50 L10 46 L8 4Z'), '#7c1f3f', null, 4);
    cut(c, P('M2 -88 L0 48 L16 48 L18 -88Z'), '#f2b21b', '#c4860f', 3.5); for (const y of [-52, -34, -16, 2, 20]) cut(c, ell(9, y, 3.4, 3.4), '#fff8e6', null, 2); cut(c, P('M-34 -2 Q0 12 36 -2 L36 9 Q0 22 -34 9Z'), '#17807a', '#0d5450', 3.5);
    for (const [r, y] of [[17, -84], [26, -80]]) for (let i = 0; i <= 8; i++) { const a = .25 + i / 8 * 2.64; cut(c, ell(9 + Math.cos(a) * r, y + Math.sin(a) * r, 3.4, 3.4), '#fffaf0', null, 1.8); }
  },
  held(c, t) { for (let i = 0; i < 5; i++) { const y = -70 + i * 34, w = 50 - i * 2; lock(c, line(12, (u) => { const a = u * Math.PI; return [6 + Math.cos(a) * w, y + Math.sin(a) * 15 + u * 14]; }), 14, 14); } },
  act(o, m, on, done) { if (m.key === 'fP' && on && !done) o.noMooch = true; if (m.key === 'dP') o.mood = 'n'; },
  fx(c, f, m, k, x, d, G, on) {
    if (m.key === 'fP' && on) { const q = 225 * Math.sin(Math.min(1, k / 3) * 1.571) * (k > 6 ? .8 : 1); for (const e of [-1, 1]) lock(c, line(12, (u) => [x + d * (16 + q * u), G - 194 + e * 7 + Math.sin(u * 6 - k * .9 + e) * 17 * u - Math.max(0, u - .85) * 170 * e]), 20, 6); }
    if (m.key === 'fK' && on) for (let i = 0; i < 4; i++) { const y = G - 50 - i * 40; for (const [w, s] of [[9, INK], [5, '#f2b21b']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(x - d * 60, y); c.lineTo(x - d * (110 + (i * 31 % 40)), y); c.stroke(); } }
    if (m.key === 'dP') for (let i = 0; i < 3; i++) { const a = k * .3 + i * 2.1; sign(c, '✦', x + d * 14 + Math.cos(a) * 62, G - 200 + Math.sin(a) * 34, 26, C.haldi, { skew: 0 }); }
  },
  cine: (k, o) => { o.noMooch = true; return POSE.sMooch; },
  cineBack(c, k, a, ax, vx, p) { const q = clamp(p / .4, 0, 1), d = a.face; if (q > .05) lock(c, line(40, (u) => { const s = u * q, b = s * 11; return [ax - d * (10 + s * 300 + Math.cos(b) * 60 * s), GROUND - 200 - s * 230 - Math.sin(b) * 90 * s]; }), 44, 14); },
  cineFront(c, k, a, ax, vx, p) {
    // The moustache crosses the stage, winds round the rival and squeezes.
    const out = clamp((k.t - k.imp) / 20, 0, 1), q = clamp((p - .1) / .7, 0, 1), d = a.face, squeeze = p > .86 ? .72 : 1, n = 70; if (out >= 1) return; c.save(); c.globalAlpha = 1 - out;
    const pts = line(n, (u) => { const s = u * q; if (s < .3) { const v = s / .3; return [lerp(ax + d * 14, vx - d * 62, v), GROUND - 206 - Math.sin(v * Math.PI) * 120 - 20 * v]; } const v = (s - .3) / .7, b = v * 5 * TAU + (d > 0 ? Math.PI : 0) + k.t * .1 * (p > .8 ? 1 : 0); return [vx + Math.cos(b) * 64 * squeeze, GROUND - 226 + v * 215 + Math.sin(b) * 16]; });
    lock(c, pts, 34, 12); if (q >= 1) for (let i = 0; i < 5; i++) { const b = k.t * .15 + i * 1.257; sign(c, '★', vx + Math.cos(b) * 90, GROUND - 270 + Math.sin(b) * 20, 34, C.haldi, { skew: 0 }); } c.restore();
  },
};

/* ---------- Choti Cyclone ---------- */
LOOK.choti = { skin: '#c98555', skinD: '#9d5f36', T: 70, arm: 12, leg: 15, top: '#f2a51e', topD: '#bd7409', leg1: '#1d8a86', leg2: '#125d5a', shoe: ['#d5202f', '#8c1019'], accent: '#1d8a86', sh: 28, bare: 1 };
TORSO.choti = P('M-26 4 C-34 -14 -22 -34 -30 -52 Q-26 -72 -10 -73 L12 -73 Q28 -72 30 -52 C24 -34 36 -14 28 5 Q0 14 -26 4Z');
// The plait. Points run from the knot to the tip.
function plait(c, pts, w) {
  for (let i = 0; i < pts.length; i++) { const u = i / pts.length, r = w * (1 - u * .45), a = pts[Math.min(pts.length - 1, i + 1)], b = pts[Math.max(0, i - 1)], an = Math.atan2(a[1] - b[1], a[0] - b[0]); cut(c, ell(pts[i][0], pts[i][1], r * .8, r, an + (i % 2 ? .5 : -.5)), BLACK, null, 4); c.lineWidth = 2; c.strokeStyle = '#6b5557'; c.stroke(P(`M${pts[i][0] - r * .3} ${pts[i][1] - r * .4} l${r * .5} ${r * .6}`)); }
  const e = pts[pts.length - 1]; cut(c, ell(e[0], e[1], w * .75, w * .6), RED, null, 3.5);
}
HEAD.choti = (c, m, t, o = {}) => {
  const L = LOOK.choti, w = Math.sin(t * .1) * 5; if (!o.noPlait) { plait(c, line(6, (u) => [2 + w * u * u, -98 - u * 62]), 14); cut(c, ell(2, -98, 17, 8), RED, null, 4); }
  cut(c, ell(-24, -40, 6, 9), L.skin, L.skinD, 3.5); hoop(c, -24, -24, 9);
  cut(c, P('M-28 -54 C-28 -92 38 -92 37 -54 C38 -26 24 -3 9 -2 C-8 -3 -26 -26 -28 -54Z'), L.skin, L.skinD);
  cut(c, P('M-30 -40 C-38 -84 -18 -100 4 -100 C32 -100 46 -80 39 -48 C36 -66 26 -80 4 -80 C-14 -80 -24 -66 -30 -40Z'), BLACK, null, 3.5); c.lineWidth = 2.5; c.strokeStyle = '#6b5557'; c.stroke(P('M-22 -72 Q-10 -92 2 -97 M30 -74 Q18 -92 4 -97'));
  eyes(c, m, { x1: 26, x2: 0, y: -46, r: 8, brow: 6, bc: BLACK }); if (m === 'n' || m === 'angry') { c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke(P('M-9 -51 l-6 -4 M34 -51 l6 -4')); }
  cut(c, ell(13, -66, 3.6, 3.6), RED, null, 1.5); nose(c, 17, -34, 7, L.skin); cut(c, ell(23, -29, 1.8, 1.8), '#f2c33c', null, 1.2);
  if (m === 'n') { c.lineWidth = 5; c.strokeStyle = '#a81f33'; c.stroke(P('M5 -16 Q14 -20 23 -18')); } else mouth(c, m, 14, -17, 10);
};
EX.choti = {
  dress(c, t) {
    cut(c, P(`M-28 2 C-36 16 -38 28 -36 36 Q0 46 38 34 C38 24 34 12 29 2Z`), '#f2a51e', '#bd7409', 4); cut(c, P('M-34 26 Q0 38 38 25 L38 35 Q0 47 -36 36Z'), RED, null, 3);
    cut(c, P('M-24 -70 L18 -2 L32 -6 L-8 -74Z'), '#d5267a', '#971552', 4); cut(c, P(`M22 -6 Q38 10 ${34 + Math.sin(t * .1) * 4} 42 l-14 2 Q22 16 14 2Z`), '#d5267a', '#971552', 4); cut(c, P('M-6 -72 Q3 -60 13 -72Z'), LOOK.choti.skin, null, 3);
  },
  held(c, t) { cut(c, P('M-6 -112 C-44 -142 -52 -98 -6 -104 C40 -98 36 -142 -6 -112Z'), RED, '#8c1019', 5); cut(c, ell(-6, -108, 9, 9), '#ff6d7a', null, 4); cut(c, P(`M-10 -100 l${-16 + Math.sin(t * .4) * 5} 42 14 -6 8 -34Z`), RED, null, 4); for (let i = 0; i < 3; i++) lock(c, line(8, (u) => [6 + Math.cos(u * Math.PI) * 46, 8 + i * 30 + Math.sin(u * Math.PI) * 12]), 13, 13, RED, '#ff9aa4'); },
  act(o, m, on, done) { if (on && !done && m.key !== 'S' && SPEC.choti[m.key]) o.noPlait = true; },
  fx(c, f, m, k, x, d, G, on) {
    if (!on) return;
    if (m.key === 'fP') { const a = k * .75, y = G - 200; plait(c, line(9, (u) => [x + d * (6 + u * 130 * Math.max(.2, Math.sin(a * .55 + .5))), y + Math.sin(a + u * 2) * 26 * u + u * 24]), 15); for (const r of [90, 130]) { c.lineWidth = 5; c.strokeStyle = 'rgba(255,248,224,.85)'; c.beginPath(); c.ellipse(x + d * 14, y + 14, r, r * .22, 0, d > 0 ? -.9 : Math.PI - .9, d > 0 ? .9 : Math.PI + .9); c.stroke(); } }
    if (m.key === 'fK') { for (let i = 0; i < 6; i++) { const y = G - 20 - i * 42, w = 44 + i * 9, a = k * .9 + i; for (const [lw, s] of [[11, INK], [6, i % 2 ? '#f2a51e' : '#fff8e0']]) { c.lineWidth = lw; c.strokeStyle = s; c.beginPath(); c.ellipse(x, y, w, 14, 0, a, a + 3.6); c.stroke(); } } plait(c, line(6, (u) => [x + Math.cos(k * .9) * 100 * u, G - 226 - Math.sin(k * .9) * 20 * u]), 13); }
    if (m.key === 'dP') plait(c, line(10, (u) => { const b = -1.1 + u * 1.9 * Math.min(1, k / 3); return [x + d * (22 + Math.cos(b) * 74), G - 190 - Math.sin(b) * 130]; }), 17);
  },
  cine(k, o, done) { const p = k.t / k.imp; o.noPlait = p > .1 && k.t < k.imp + 20; if (p < .22) return POSE.drop; const q = POSE.sChoti.slice(); if (k.t < k.imp + 14) q[11] = 900; return q; },
  cineBack(c, k, a, ax, vx, p) { if (p < .5) for (let i = 0; i < 5; i++) { const y = GROUND - 210 - i * 14 - Math.max(0, p - .2) * 1700, b = k.t * .8 + i; c.lineWidth = 10; c.strokeStyle = i % 2 ? '#f2a51e' : 'rgba(255,248,224,.9)'; c.beginPath(); c.ellipse(ax, y, 120 + i * 14, 20, 0, b, b + 4); c.stroke(); } },
  cineFront(c, k, a, ax, vx, p) {
    // She takes off, then comes down plait first like a drill.
    if (p > .28 && p < .6 && k.t % 16 < 9) sign(c, '!', vx, GROUND - 330, 90, C.haldi); if (p < .5 || k.t > k.imp + 18) return;
    const q = clamp((p - .5) / .5, 0, 1), y = lerp(-300, GROUND - 200, q ** 1.6), w = Math.cos(k.t * .9);
    for (let i = 0; i < 7; i++) { const u = i / 6, b = k.t * .9 + i; for (const [lw, s] of [[14, INK], [8, i % 2 ? '#f2a51e' : '#fff8e0']]) { c.lineWidth = lw; c.strokeStyle = s; c.beginPath(); c.ellipse(vx, y + 150 - u * 330, 26 + u * 105, 10 + u * 16, 0, b, b + 4.2); c.stroke(); } }
    c.save(); c.translate(vx, y - 60); c.scale(1.25 * (Math.abs(w) < .25 ? .25 : w), -1.25); HEAD.choti(c, 'angry', k.t, { noPlait: true }); c.restore(); plait(c, line(8, (u) => [vx + Math.sin(k.t * .9 + u * 9) * 9 * (1 - u), y + 62 + u * 96]), 24);
  },
};

/* ---------- Ghungraale Bhai ---------- */
LOOK.ghungraale = { skin: '#a8683d', skinD: '#7d4826', T: 80, arm: 12, leg: 13, top: '#ef6a22', topD: '#b5450d', leg1: '#3f6fb0', leg2: '#2a4d80', shoe: ['#fff', '#d9d2c4'], accent: '#ef6a22', sh: 31, bare: 1 };
TORSO.ghungraale = P('M-23 3 C-28 -28 -36 -48 -34 -68 Q-28 -84 -12 -84 L14 -84 Q32 -82 35 -66 C36 -44 28 -24 24 4 Q0 10 -23 3Z');
HEAD.ghungraale = (c, m, t, o = {}) => {
  const L = LOOK.ghungraale, b = Math.sin(t * .1) * 1.6; if (!o.noHair) { curlBall(c, 2, -80, 53 + b, Math.sin(t * .05) * .06); for (const x of [-34, 41]) curlBall(c, x, -48, 17, .4, true); }
  cut(c, P('M-24 -58 C-24 -86 35 -86 35 -58 C37 -30 26 -3 10 -2 C-8 -4 -23 -28 -24 -58Z'), L.skin, L.skinD); cut(c, ell(-23, -42, 6, 9), L.skin, L.skinD, 3.5); cut(c, ell(-24, -31, 3, 3), '#f2c33c', null, 2);
  if (!o.noHair) { const q = [[-20, -76], [-6, -82], [10, -83], [25, -78]]; for (const [x, y] of q) curlBall(c, x, y, 10, x, true); }
  c.lineWidth = 7; c.strokeStyle = BLACK; c.lineCap = 'round'; c.stroke(m === 'angry' ? P('M-10 -64 L3 -60 M20 -60 L33 -65') : P('M-10 -63 Q-3 -67 4 -64 M19 -66 Q26 -70 33 -65'));
  c.save(); c.translate(11, -49); c.rotate(m === 'hit' ? .35 : 0); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(P('M-34 -2 L26 -2')); for (const x of [-12, 15]) { cut(c, ell(x, 0, 12, 12), '#17121c', null, 4); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(x - 4, -4, 3.2, 2, -.6, 0, TAU); c.fill(); } c.restore();
  nose(c, 17, -32, 8, L.skin); mouth(c, m, 13, -15, 10); if (m === 'n') { c.lineWidth = 3; c.strokeStyle = '#e6d9a8'; c.stroke(P('M20 -16 L42 -22')); }
};
EX.ghungraale = {
  dress(c, t) {
    cut(c, P('M-10 -84 L-8 4 L18 5 L22 -84 Q6 -66 -10 -84Z'), '#fffaf0', '#d9cfb8', 3.5); for (const [x, y] of [[-26, -60], [-20, -34], [-22, -10], [29, -58], [26, -30]]) { c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }
    for (const [w, s] of [[7, INK], [4, '#f2c33c']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.arc(6, -82, 20, .3, Math.PI - .3); c.stroke(); } cut(c, ell(6, -58, 7, 7), '#f2c33c', null, 3); cut(c, P('M-24 -2 Q0 8 25 -2 L25 7 Q0 16 -24 7Z'), '#3a241a', null, 3); cut(c, P('M2 0 h11 v10 h-11Z'), '#f2c33c', null, 2.5);
  },
  held(c, t) { curlBall(c, 4, -84, 50, t * .02); for (const x of [-34, 42]) curlBall(c, x, -52, 18, .3, true); },
  act(o, m, on, done) { if (m.key === 'dP' && on && !done) o.mood = 'win'; },
  fx(c, f, m, k, x, d, G, on) {
    if (!on) return;
    if (m.key === 'fK') { c.save(); c.translate(x + d * 72, G - 6); c.scale(d, 1); cut(c, P('M-52 -26 h104 v12 h-104Z'), '#ffd84a', '#c4860f', 4.5); for (let i = 0; i < 12; i++) cut(c, P(`M${-50 + i * 8.6} -14 h5 v18 h-5Z`), '#ffd84a', null, 2.5); c.restore(); }
    if (m.key === 'dP') { const q = 92 * Math.sin(Math.min(1, k / 3) * 1.571); for (const [w, s] of [[13, INK], [7, '#6a5254']]) { c.lineWidth = w; c.strokeStyle = s; c.stroke(path(line(48, (u) => [x + d * (22 + u * q + Math.cos(u * 34) * 9), G - 122 + Math.sin(u * 34) * 27]))); } curlBall(c, x + d * (32 + q), G - 122, 30, k * .3, true); }
  },
  cine: (k, o, done) => (done ? POSE.tGhung : POSE.sGhung),
  cineBack() {},
  cineFront(c, k, a, ax, vx, p) {
    // One curl rolls in and keeps growing.
    const q = clamp((p - .12) / .88, 0, 1), d = a.face, r = p > 1 ? 185 : 40 + 145 * Math.min(1, q * 1.25), x = p > 1 ? vx + d * (k.t - k.imp) * 24 : lerp(ax - d * 720, vx - d * 60, q * q * (1.6 - .6 * q)); if (p < .12 || x < -400 || x > 2100) return;
    const y = GROUND + 14 - r - Math.abs(Math.sin(k.t * .16)) * 26 * (1 - q); curlBall(c, x, y, r, (x - vx) / r); c.save(); c.translate(x, y); c.rotate((x - vx) / r); const s = r / 62; c.lineWidth = 6 * s; c.strokeStyle = INK; c.stroke(path([[-34 * s, 0], [34 * s, 0]])); for (const g of [-17, 17]) { cut(c, ell(g * s, 0, 14 * s, 14 * s), '#17121c', null, 5); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse((g - 5) * s, -5 * s, 4 * s, 2.4 * s, -.6, 0, TAU); c.fill(); } c.restore();
    if (q < .95) for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,240,205,.6)'; c.beginPath(); c.arc(x - d * (r + i * 26), GROUND + 4 - (i * 17 % 30), 14 - i * 2, 0, TAU); c.fill(); }
  },
};

/* ---------- Hasmukh Hathoda ---------- */
LOOK.hasmukh = { skin: '#e2a273', skinD: '#b6764a', T: 74, arm: 16, leg: 17, top: '#fff3dc', topD: '#d6c096', leg1: '#7a4a2a', leg2: '#54301a', shoe: ['#2b1a14', '#2b1a14'], accent: '#7a4a2a', sh: 45 };
TORSO.hasmukh = P('M-34 10 C-60 -4 -58 -42 -42 -62 Q-30 -78 -12 -78 L14 -78 Q34 -76 45 -60 C62 -40 64 -4 38 10 Q0 24 -34 10Z');
HEAD.hasmukh = (c, m) => {
  const L = LOOK.hasmukh; for (const [x, r] of [[-33, 13], [-28, 11], [44, 10]]) cut(c, ell(x, x === -28 ? -66 : -50, r, r), '#3a2a26', null, 3.5);
  cut(c, ell(-31, -40, 7, 11), L.skin, L.skinD, 3.5); cut(c, P('M-33 -52 C-34 -100 46 -100 46 -52 C50 -20 30 2 8 2 C-16 2 -36 -20 -33 -52Z'), L.skin, L.skinD);
  c.lineWidth = 4; c.strokeStyle = '#3a2a26'; c.lineCap = 'round'; c.stroke(P('M2 -92 Q-6 -110 8 -112 M8 -92 Q12 -108 24 -106')); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-8, -78, 9, 5, -.5, 0, TAU); c.fill();
  eyes(c, m, { x1: 28, x2: 0, y: -55, r: 9, brow: 6, bc: '#3a2a26' }); c.fillStyle = 'rgba(224,60,50,.45)'; for (const x of [-18, 38]) { c.beginPath(); c.ellipse(x, -36, 8, 6, 0, 0, TAU); c.fill(); }
  if (m === 'hit') mouth(c, m, 12, -18, 13); else grin(c, 11, -31, 27, 17); cut(c, ell(18, -41, 8, 7), '#eb8f6a', '#b6764a', 3);
};
EX.hasmukh = {
  dress(c, t) {
    c.save(); c.clip(TORSO.hasmukh); c.fillStyle = '#e8432f'; for (let i = -4; i < 6; i++) c.fillRect(i * 15 - 3, -90, 7, 120); c.restore(); c.lineWidth = 4.5; c.strokeStyle = INK; c.stroke(TORSO.hasmukh);
    cut(c, P('M-46 -8 Q2 14 52 -8 L42 14 Q0 28 -36 14Z'), '#7a4a2a', '#54301a', 4); for (const q of ['M-26 -74 L-18 4 h9 L-15 -77Z', 'M28 -74 L30 4 h-9 L17 -77Z']) cut(c, P(q), '#2f7f4f', null, 3); for (const x of [-13, 25]) cut(c, ell(x, 2, 3.5, 3.5), '#f2c33c', null, 2);
    cut(c, P('M7 -72 L-13 -84 L-13 -60Z M7 -72 L27 -84 L27 -60Z'), '#2f7f4f', null, 4); cut(c, ell(7, -72, 5, 6), '#1c5c38', null, 3);
  },
  back(c, t, o) { if (!o.noHammer) { c.save(); c.translate(24, 6); c.rotate(-.72); hammer(c, .92, true); c.restore(); } },
  held(c) { cut(c, ell(8, -20, 40, 26), '#ffd84a', '#c4860f', 5); grin(c, 8, -26, 31, 18); },
  act(o, m, on, done) { if (m.key === 'fP' && !done) o.noHammer = true; if (m.key === 'fK' || m.key === 'dP') o.mood = 'win'; },
  fx(c, f, m, k, x, d, G, on) {
    if (m.key === 'fP' && k <= m.ac + 5) { const q = clamp(k / 3, 0, 1), w = clamp((k + m.st) / 12, 0, 1), a = lerp(-.7 - .5 * w, 1.72, q); c.save(); c.translate(x + d * lerp(-6, 34, q), G - lerp(166, 88, q)); c.scale(d, 1); c.rotate(a); hammer(c, 1.15, true); c.restore(); if (k > 2) for (let i = 0; i < 5; i++) { c.lineWidth = 6; c.strokeStyle = '#fff8e0'; c.beginPath(); c.moveTo(x + d * (120 + i * 16 - 32), G - 8); c.lineTo(x + d * (120 + (i - 2) * 34), G - 30 - (i % 2) * 16); c.stroke(); } }
    if (m.key === 'fK' && on) for (let i = 0; i < 4; i++) sign(c, 'HA', x + d * (62 + i * 42 + k * 5), G - 176 + Math.sin(i * 2 + k * .3) * 40, 40 + i * 9, [C.haldi, '#fff', '#ff7eac', '#9df0a8'][i]);
    if (m.key === 'dP' && on) for (let i = 0; i < 2; i++) { c.save(); c.translate(x + d * 78, G - 100 - i * 46); c.rotate(Math.sin(k * 1.2 + i) * .5 + d * 1.1); cut(c, P('M0 26 C-20 6 -15 -26 0 -38 C15 -26 20 6 0 26Z'), i ? '#ff7eac' : '#8fe3ff', null, 4); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(P('M0 40 L0 -26')); c.restore(); }
  },
  cine(k, o, done) { o.mood = 'win'; o.noHammer = true; const p = POSE.tHas.slice(); if (!done) p[11] = Math.abs(Math.sin(k.t * .25)) * 10; return p; },
  cineBack(c, k, a, ax, vx, p) { for (let i = 0; i < 9; i++) { const u = clamp(p * 3 - i * .22, 0, 1); if (u) { c.globalAlpha = .75; sign(c, 'HA', vx - 430 + i * 108, 150 + (i * 97 % 210) + Math.sin(k.t * .15 + i) * 12, 54 * u + (i % 3) * 14, ['#ffb52b', '#ff7eac', '#fff'][i % 3], { rot: (i % 5 - 2) * .1 }); c.globalAlpha = 1; } } },
  cineFront(c, k, a, ax, vx, p) {
    const q = clamp((p - .8) / .2, 0, 1), u = clamp((p - .25) / .2, 0, 1), d = a.face, out = clamp((k.t - k.imp - 20) / 12, 0, 1); if (!u || out >= 1) return; const sway = q ? 0 : Math.sin(k.t * .2) * .08;
    c.fillStyle = `rgba(20,6,14,${.45 * u})`; c.beginPath(); c.ellipse(vx, GROUND + 8, 60 + 110 * u, 20, 0, 0, TAU); c.fill();
    // The hammer hangs head down, smiling, then drops.
    c.save(); c.globalAlpha = 1 - out; c.translate(vx, lerp(-440, 170, u) + q * q * (GROUND - 168) - (q ? 0 : 0)); c.rotate(sway); c.translate(0, -20); c.scale(1, -1); c.save(); c.translate(0, 0); hammer(c, 2.6, false); c.restore(); c.scale(1, -1); c.translate(3, 291); c.fillStyle = INK; for (const x of [-34, 34]) { c.beginPath(); c.ellipse(x, -24, 9, 15, 0, 0, TAU); c.fill(); } grin(c, 0, -2, 58, 26); c.restore();
  },
};

/* ---------- Gamcha Guru ---------- */
LOOK.gamcha = { skin: '#955f39', skinD: '#6d4124', T: 80, arm: 13, leg: 14, top: '#f6ecd6', topD: '#cfbd95', leg1: '#2f6d8f', leg2: '#1f4b64', shoe: ['#6b3f22', '#4d2b15'], accent: RED, sh: 33, bare: 2 };
TORSO.gamcha = P('M-24 3 C-27 -28 -38 -48 -36 -68 Q-30 -84 -13 -84 L15 -84 Q34 -82 37 -66 C38 -44 28 -24 25 4 Q0 10 -24 3Z');
HEAD.gamcha = (c, m, t) => {
  const L = LOOK.gamcha, w = Math.sin(t * .07) * 4, H = '#5c5552', H2 = '#8f8883';
  cut(c, P(`M-24 -78 C-48 -56 -36 -26 ${-46 + w} 4 C${-44 + w} 22 ${-30 + w} 30 -18 26 C-8 14 -14 -20 -12 -70Z`), H, null, 4); cut(c, P(`M32 -78 C54 -56 42 -26 ${48 + w} 0 C${46 + w} 14 36 20 28 16 C22 0 30 -30 22 -70Z`), H, null, 4); c.lineWidth = 3; c.strokeStyle = H2; c.stroke(P(`M-28 -62 C-38 -36 -26 -14 ${-34 + w} 14 M38 -58 C44 -38 36 -16 ${40 + w} 6`));
  cut(c, P('M-24 -56 C-26 -92 36 -92 35 -56 C36 -28 26 -4 10 -3 C-8 -4 -23 -28 -24 -56Z'), L.skin, L.skinD);
  // Beard, tied at the end.
  const b = Math.sin(t * .09) * 3; cut(c, P(`M-22 -36 C-20 -18 -10 -22 0 -24 Q12 -30 24 -24 C32 -22 36 -28 35 -38 C40 -10 26 12 ${15 + b} 30 L${5 + b} 30 C-12 14 -24 -8 -22 -36Z`), H, null, 4); c.lineWidth = 2.5; c.strokeStyle = H2; c.stroke(P(`M-10 -14 Q-2 8 ${8 + b} 20 M26 -14 Q20 8 ${12 + b} 20`)); cut(c, P(`M${2 + b} 24 h16 v7 h-16Z`), RED, null, 3); cut(c, P(`M${4 + b} 31 L${10 + b} 44 L${17 + b} 31Z`), H, null, 3);
  if (m === 'n') { c.lineWidth = 3; c.strokeStyle = INK; c.stroke(P('M6 -15 Q14 -12 22 -16')); } else mouth(c, m, 14, -16, 9);
  eyes(c, m, { x1: 25, x2: 1, y: -49, r: 7, lid: m === 'n', skin: L.skin, brow: 7, bc: H }); nose(c, 17, -35, 9, L.skin);
  cut(c, P('M-28 -58 C-36 -94 -12 -104 6 -104 C36 -104 46 -84 38 -58 C32 -74 22 -82 6 -82 C-12 -82 -22 -74 -28 -58Z'), H, null, 4); c.lineWidth = 3; c.strokeStyle = H2; c.stroke(P('M-20 -78 Q-8 -96 6 -99 M32 -76 Q22 -94 8 -99'));
  cloth(c, line(8, (u) => [-29 + u * 68, -68 - Math.sin(u * Math.PI) * 9]), 14);
};
const coil = (x, top, h, r, turns, spin) => line(turns * 12, (u) => [x + Math.cos(u * turns * TAU + spin) * r, top + u * h + Math.sin(u * turns * TAU + spin) * 13]);
EX.gamcha = {
  dress(c, t, o) {
    cut(c, P('M-12 -85 Q2 -54 18 -85Z'), LOOK.gamcha.skin, null, 3.5); cut(c, P('M-26 -2 Q0 8 27 -2 L27 9 Q0 19 -26 9Z'), '#1f4b64', null, 3.5);
    if (!o.noGamcha) { const w = Math.sin(t * .08) * 3; cloth(c, bez([-24, -84], [-36, -60], [-30, -30], [-28 + w, 4]), 19); cloth(c, bez([24, -84], [36, -60], [28, -36], [30 + w, -8]), 19); cloth(c, line(8, (u) => [-26 + u * 52, -84 + Math.sin(u * Math.PI) * 9]), 15); }
  },
  held(c, t) { cloth(c, coil(6, -84, 190, 46, 4, 0), 26); },
  act(o, m, on, done) { if (!done && SPEC.gamcha[m.key]) o.noGamcha = true; },
  fx(c, f, m, k, x, d, G, on) {
    if (!on) return;
    if (m.key === 'fP') { const q = 188 * Math.sin(Math.min(1, k / 3) * 1.571) * (k > 6 ? .8 : 1); cloth(c, line(14, (u) => [x + d * (32 + q * u), G - 134 + Math.sin(u * 6 - k) * 20 * u]), (u) => 14 + u * 16); }
    if (m.key === 'fK') { const q = 262 * Math.min(1, k / 3); cloth(c, line(14, (u) => [x + d * (32 + q * u), G - 138 + Math.sin(u * 5 + k * .5) * 9 * u]), 17); cloth(c, line(14, (u) => [x + d * (32 + q) + Math.cos(u * TAU) * 34, G - 132 + Math.sin(u * TAU) * 17]), 15); }
    if (m.key === 'dP') { const b = k * .8; cloth(c, line(26, (u) => [x + d * 56 + Math.cos(b + u * 5.2) * 30, G - 150 + Math.sin(b + u * 5.2) * 86]), 22); c.lineWidth = 4; c.strokeStyle = 'rgba(255,248,224,.8)'; c.beginPath(); c.ellipse(x + d * 56, G - 150, 42, 104, 0, b, b + 2); c.stroke(); }
  },
  cine: (k, o, done) => { o.noGamcha = true; return done ? POSE.tGuru : POSE.sGuru; },
  cineBack() {},
  cineFront(c, k, a, ax, vx, p) {
    // The gamcha wakes up like a snake, sways, and strikes.
    const d = a.face, up = clamp((p - .06) / .3, 0, 1), hit = clamp((p - .8) / .2, 0, 1), out = clamp((k.t - k.imp - 12) / 16, 0, 1); if (!up || out >= 1) return; const e = up * up * (3 - 2 * up), s = Math.sin(k.t * .13) * 34 * (1 - hit), bx = ax + d * 86;
    const hx = lerp(bx + s * 1.4, vx, hit * hit), hy = lerp(GROUND - 30 - 400 * e, GROUND - 150, hit * hit), mid = [bx - d * 90 * e + s, GROUND - 210 * e], over = [lerp(bx, vx, hit * .5) + d * 20, hy - 120 * e * (1 + hit)];
    c.save(); c.globalAlpha = 1 - out; for (let i = 0; i < 3; i++) cloth(c, line(10, (u) => [bx + (u * 2 - 1) * (58 - i * 11), GROUND + 6 - i * 13 + Math.sin(u * Math.PI) * 9]), 17); cloth(c, bez([bx, GROUND - 8], mid, over, [hx, hy], 30), (u) => 34 + u * 14);
    const an = hit ? lerp(0, .9, hit) * d : s * .008; c.translate(hx, hy); c.rotate(an); c.scale(d * (.6 + .4 * e), .6 + .4 * e); cloth(c, [[0, 60], [0, 40], [0, 15], [0, -12], [0, -36], [0, -50]], (u) => 40 + Math.sin(u * Math.PI) * 118);
    cut(c, P('M-32 -40 C-34 -78 26 -84 46 -56 Q58 -40 40 -26 Q0 -12 -32 -40Z'), RED, '#971019', 5); for (const x of [-4, 24]) { cut(c, ell(x, -56, 10, 11), '#fff8d8', null, 4); c.fillStyle = INK; c.beginPath(); c.ellipse(x + 3, -55, 3, 7, 0, 0, TAU); c.fill(); } c.lineWidth = 5; c.strokeStyle = INK; c.stroke(P('M-16 -70 L4 -66 M18 -66 L36 -72')); if (hit || k.t % 30 < 14) { c.lineWidth = 6; c.strokeStyle = '#ff7eac'; c.stroke(P('M46 -40 l22 4 12 -8 M68 -36 l12 8')); } c.restore();
  },
};

/* ---------- Poses ---------- */
Object.assign(POSE, {
  sMooch: [-12, -12, 40, 84, -40, -60, 24, 6, -22, -34, ...Z], tMooch: [-10, -12, 74, 160, -34, 30, 20, 6, -18, -28, ...Z], sChoti: [0, 0, 20, 30, -20, -30, 14, 4, -14, -22, ...Z], tChoti: [-6, -8, -40, 30, 40, 118, 22, 6, -18, -28, ...Z],
  sGhung: [-10, -8, 98, 94, -40, 20, 24, 6, -20, -32, ...Z], tGhung: [-10, -10, 50, 120, -40, 40, 18, 4, -18, -28, ...Z], tHas: [-16, -14, 26, 80, -30, -70, 20, 6, -20, -30, ...Z], ham1: [-14, -4, -40, -10, 30, 90, 24, 4, -20, -34, ...Z], ham2: [26, 4, 62, 70, 58, 72, 44, 12, -30, -46, ...Z],
  sGuru: [-8, -8, 84, 124, 70, 120, 22, 6, -18, -30, ...Z], tGuru: [-8, -10, 60, 96, -50, -80, 18, 4, -16, -26, ...Z], gu: [4, -4, 92, 94, 50, 100, 30, 8, -26, -40, ...Z],
});
Object.assign(POSE.idle, { mooch: [-6, -3, 24, 96, -30, 34, 22, 8, -20, -20, ...Z], choti: [6, 0, 42, 128, 24, 116, 26, 6, -22, -40, ...Z], ghungraale: [-7, -2, -20, 40, 30, 88, 18, 4, -16, -26, ...Z], hasmukh: [-5, -3, 30, 88, -24, 30, 20, 6, -18, -20, ...Z], gamcha: [-3, -3, 30, 96, -24, 26, 18, 6, -16, -26, ...Z] });
Object.assign(taunt, { mooch: POSE.tMooch, choti: POSE.tChoti, ghungraale: POSE.tGhung, hasmukh: POSE.tHas, gamcha: POSE.tGuru });
Object.assign(SPEC, {
  mooch: { fP: ['roarW', 'roar'], fK: ['grabw', 'raid'], dP: ['tMooch', 'tMooch'], S: ['sMooch', 'sMooch'] }, choti: { fP: ['Pw', 'Ph'], fK: ['crouch', 'sChoti'], dP: ['crouch', 'drop'], S: ['drop', 'drop'] },
  ghungraale: { fP: ['throwW', 'throwH'], fK: ['sweepw', 'sweeph'], dP: ['roarW', 'roar'], S: ['sGhung', 'sGhung'] }, hasmukh: { fP: ['ham1', 'ham2'], fK: ['tHas', 'roar'], dP: ['grabw', 'grabh'], S: ['tHas', 'tHas'] },
  gamcha: { fP: ['throwW', 'throwH'], fK: ['throwW', 'grabh'], dP: ['capeW', 'gu'], S: ['sGuru', 'sGuru'] },
});
})();
