'use strict';
/* All drawing: paper-puppet fighters, painted stages, supers. Everything is drawn in code.
   Fighters are drawn facing right with their feet at 0,0. Angles are degrees: 0 hangs down, 90 points forward. */
(() => {
const INK = '#2b120f', TAU = Math.PI * 2, R = Math.PI / 180;
const C = { pink: '#e8256f', haldi: '#f6b21b', green: '#0f5a46', cream: '#fff1cf', red: '#c9281f', sky: '#27a3a8', maroon: '#6b1426' };
const FONT = 'Impact,Haettenschweiler,"Arial Narrow Bold","sans-serif-condensed","Roboto Condensed",sans-serif';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sheet = (w, h, fn) => { const k = document.createElement('canvas'); k.width = w; k.height = h; fn(k.getContext('2d')); return k; };
let seed = 7; const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Light on the puppets. LIT is the side the lamp is on (-1 to 1), LINE thins the ink, ROLL is the half width of the part being drawn.
let LIT = -.6, LINE = .62, ROLL = 0; const rolls = {};
const lit = (side, line) => { LIT = side || -.6; LINE = line; };
function roll(c, path) {
  const q = Math.round(LIT * 4) / 4 || .25, k = ROLL + '|' + q; let g = rolls[k];
  if (!g) { const d = Math.sign(q) * ROLL, m = Math.abs(q); g = rolls[k] = c.createLinearGradient(d, -ROLL * .25, -d, ROLL * .25); g.addColorStop(0, `rgba(255,232,190,${.12 + .2 * m})`); g.addColorStop(.38, 'rgba(255,232,190,0)'); g.addColorStop(.56, 'rgba(40,10,30,0)'); g.addColorStop(1, `rgba(40,10,30,${.26 + .24 * m})`); }
  c.fillStyle = g; c.fill(path);
}
// One paper cut-out: flat colour, a painted shadow on the back edge, thick ink outline.
function cut(c, path, fill, shade, lw = 4.5, ox = 6, oy = -5) {
  if (shade) { c.fillStyle = shade; c.fill(path); c.save(); c.clip(path); c.translate(ox, oy); c.fillStyle = fill; c.fill(path); c.restore(); } else { c.fillStyle = fill; c.fill(path); }
  if (ROLL && shade) roll(c, path);
  if (lw) { c.lineWidth = lw * LINE; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(path); }
}
const P = (d) => new Path2D(d);
const ell = (x, y, a, b, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, rot, 0, TAU); return p; };
const limbCache = {};
function limb(c, len, w1, w2, fill, shade) {
  const k = len + '|' + w1 + '|' + w2; let p = limbCache[k];
  if (!p) { p = limbCache[k] = new Path2D(); p.moveTo(-w1, 0); p.arc(0, 0, w1, Math.PI, 0); p.lineTo(w2, len); p.arc(0, len, w2, 0, Math.PI); p.closePath(); }
  const was = ROLL; ROLL = Math.round(Math.max(w1, w2)); cut(c, p, fill, shade, 4.5, 4, 0); ROLL = was;
}
const pin = (c) => { c.fillStyle = '#e9b949'; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke(); };

/* ---------- Who they are ---------- */
// villains.js adds fighters here: EX[id] holds the drawing that only they need.
const EX = {};
const LOOK = {
  prem: { skin: '#b87a4b', skinD: '#8f5730', T: 80, arm: 11, leg: 13, top: '#a7dfe0', topD: '#6cb4bd', leg1: '#6a3f8f', leg2: '#4a2a6b', shoe: ['#8a4b2a', C.red], accent: C.haldi, sh: 24 },
  seeti: { skin: '#a8643a', skinD: '#7f4525', T: 66, arm: 14, leg: 17, top: '#d9b066', topD: '#ae8540', leg1: '#d9b066', leg2: '#ae8540', shoe: ['#5b2a1a', '#5b2a1a'], accent: '#3f7fd0', sh: 27 },
  seenu: { skin: '#cf935f', skinD: '#a46a3b', T: 82, arm: 17, leg: 15, top: '#3fb34a', topD: '#22803a', leg1: '#f3e6c8', leg2: '#cdb98d', shoe: [C.red, C.red], accent: '#ff8a1f', sh: 40 },
  kobbari: { skin: '#744326', skinD: '#532c17', T: 80, arm: 11, leg: 12, top: '#744326', topD: '#532c17', leg1: '#744326', leg2: '#532c17', shoe: ['#5a3a1c', '#5a3a1c'], accent: C.green, sh: 27 },
  sher: { skin: '#ecd9b4', skinD: '#c2a26b', T: 86, arm: 14, leg: 14, top: '#fffaf0', topD: '#d3c6ac', leg1: '#fffaf0', leg2: '#cfc2a8', shoe: ['#fff', '#e9e0cd'], accent: C.haldi, sh: 36 },
  cape: { skin: '#e39a66', skinD: '#b97043', T: 82, arm: 13, leg: 14, top: '#3d3560', topD: '#282142', leg1: '#2c2745', leg2: '#1c1830', shoe: ['#d8a92c', '#b88a1c'], accent: '#7a45b8', sh: 34 },
};
const TORSO = {
  prem: P('M-22 0 C-26 -30 -28 -55 -24 -78 Q0 -90 22 -78 C27 -50 24 -25 20 2 Q0 8 -22 0Z'),
  seeti: P('M-34 2 C-46 -20 -38 -50 -26 -64 Q0 -74 25 -64 C42 -46 46 -18 34 3 Q0 14 -34 2Z'),
  seenu: P('M-21 0 C-26 -26 -44 -46 -45 -68 Q-40 -86 -18 -86 L18 -86 Q42 -84 46 -66 C44 -44 26 -24 21 1 Q0 8 -21 0Z'),
  kobbari: P('M-20 0 C-22 -28 -28 -50 -25 -74 Q0 -88 24 -76 C27 -50 22 -26 19 1 Q0 6 -20 0Z'),
  cape: P('M-24 4 C-28 -28 -40 -48 -38 -70 Q-32 -87 -14 -87 L16 -87 Q36 -85 39 -68 C40 -44 30 -24 26 5 Q0 12 -24 4Z'),
  sher: P('M-28 6 C-30 -26 -42 -48 -40 -72 Q-34 -90 -14 -90 L16 -90 Q38 -88 41 -70 C42 -46 32 -24 30 7 Q0 14 -28 6Z'),
};

/* ---------- Faces ---------- */
function eyes(c, mood, o) {
  const { x1 = 25, x2 = 2, y = -46, r = 7.5, brow = 5, bc = INK, lid = 0 } = o; c.strokeStyle = INK; c.lineCap = 'round';
  for (const [x, k] of [[x2, 1], [x1, .86]]) {
    if (mood === 'hit') { c.lineWidth = 4; c.beginPath(); const q = x === x2 ? 1 : -1; c.moveTo(x - 6 * q, y - 7); c.lineTo(x + 5 * q, y); c.lineTo(x - 6 * q, y + 7); c.stroke(); }
    else if (mood === 'win') { c.lineWidth = 4; c.beginPath(); c.arc(x, y + 3, 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else {
      c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(x, y, r * k, r * 1.1, 0, 0, TAU); c.fill(); c.lineWidth = 2.5; c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(x + 2.6, y + (lid ? 2 : .5), 3.6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 3.8, y - 1, 1.2, 0, TAU); c.fill();
      if (lid) { c.fillStyle = o.skin; c.beginPath(); c.ellipse(x, y - 1, r * k + 1, r * 1.1 + 1, 0, Math.PI, TAU); c.fill(); c.lineWidth = 3; c.beginPath(); c.moveTo(x - r, y - 1); c.lineTo(x + r, y - 1); c.stroke(); }
    }
    const s = mood === 'angry' ? 5 : mood === 'hit' ? -5 : -1, dir = x === x2 ? 1 : -1;
    c.lineWidth = brow; c.strokeStyle = bc; c.beginPath(); c.moveTo(x - 9 * k, y - 14 - (dir > 0 ? s : -s)); c.quadraticCurveTo(x, y - 19, x + 9 * k, y - 14 + (dir > 0 ? s : -s)); c.stroke(); c.strokeStyle = INK;
  }
}
function mouth(c, mood, x, y, w = 11) {
  c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath();
  if (mood === 'n') { c.moveTo(x - w * .7, y); c.quadraticCurveTo(x, y + 5, x + w * .8, y - 2); c.stroke(); return; }
  if (mood === 'angry') { c.rect(x - w * .7, y - 3, w * 1.5, 8); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.stroke(); c.lineWidth = 1.5; c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(x - w * .7 + i * w * .37, y - 3); c.lineTo(x - w * .7 + i * w * .37, y + 5); } c.stroke(); return; }
  if (mood === 'hit') { c.ellipse(x + 2, y + 2, w * .7, 9, 0, 0, TAU); c.fillStyle = '#5a0f18'; c.fill(); c.stroke(); return; }
  c.moveTo(x - w, y - 3); c.quadraticCurveTo(x, y + 17, x + w * 1.1, y - 5); c.closePath(); c.fillStyle = '#7a1420'; c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - w * .6, y - 2, w * 1.3, 4);
}
const nose = (c, x, y, s, fill) => { const p = P(`M${x} ${y - s} Q${x + s * 1.5} ${y + s * .3} ${x + s * .9} ${y + s * .7} Q${x} ${y + s} ${x - 2} ${y + s * .6}`); c.fillStyle = fill; c.fill(p); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(p); };

const HEAD = {
  prem(c, m, t) {
    const L = LOOK.prem, w = Math.sin(t * .09) * 5, w2 = Math.sin(t * .09 + 1) * 6;
    cut(c, P(`M-18 -34 C-46 -40 ${-66 + w} -62 ${-74 + w2} -58 C${-60 + w} -78 -44 -84 -30 -88 C${-46 + w2} -98 ${-52 + w} -104 ${-58 + w2} -108 C-20 -118 22 -112 34 -84 L20 -60Z`), '#3b1c12', '#24100a');
    cut(c, P('M-22 -58 C-24 -90 32 -92 34 -58 C36 -34 28 -8 12 -4 C-8 -4 -22 -26 -22 -58Z'), L.skin, L.skinD);
    cut(c, ell(-20, -42, 7, 10), L.skin, L.skinD, 3.5);
    eyes(c, m, { y: -48, brow: 6 }); nose(c, 18, -36, 8, L.skin); mouth(c, m, 14, -19);
    c.fillStyle = 'rgba(232,37,111,.35)'; c.beginPath(); c.ellipse(-3, -30, 7, 5, 0, 0, TAU); c.fill();
    cut(c, P(`M-24 -62 C-30 -94 10 -108 36 -86 C${46 + w * .5} -84 ${52 + w} -92 ${56 + w2} -98 C${56 + w} -76 38 -66 24 -70 C8 -76 -10 -76 -24 -62Z`), '#4a2517', '#2d140c');
  },
  seeti(c, m) {
    const L = LOOK.seeti;
    cut(c, ell(-38, -44, 15, 17), '#1d1210', '#0d0706');
    cut(c, P('M-36 -48 C-38 -84 42 -84 42 -48 C44 -18 24 -4 4 -4 C-20 -4 -34 -20 -36 -48Z'), L.skin, L.skinD);
    cut(c, P('M-36 -40 C-40 -66 -26 -76 -14 -74 C-20 -62 -22 -52 -26 -38Z'), '#1d1210', null, 3.5);
    eyes(c, m, { x1: 29, x2: 2, y: -42, r: 8 }); nose(c, 20, -30, 6, L.skin);
    c.fillStyle = 'rgba(201,40,31,.4)'; for (const x of [-9, 34]) { c.beginPath(); c.ellipse(x, -25, 7, 5, 0, 0, TAU); c.fill(); }
    mouth(c, m, 16, -16, 10);
    cut(c, P('M-38 -62 C-52 -88 -30 -108 4 -106 C36 -106 50 -86 42 -64 C20 -74 -16 -72 -38 -62Z'), L.top, L.topD);
    cut(c, P('M-38 -62 C-16 -74 20 -76 42 -64 L42 -56 C18 -66 -14 -64 -37 -53Z'), C.red, null, 3.5);
    cut(c, P('M4 -62 C24 -68 50 -66 62 -52 C46 -56 22 -56 6 -54Z'), '#3a1a10', null, 4);
    cut(c, P('M6 -92 l5 8 9 1 -7 6 2 9 -9 -5 -8 5 2 -9 -7 -6 9 -1Z'), '#f2c33c', null, 2.5);
  },
  seenu(c, m, t) {
    const L = LOOK.seenu;
    cut(c, P('M-26 -56 C-28 -92 32 -94 34 -56 L34 -22 Q32 -4 12 -2 L-4 -2 Q-24 -6 -26 -30Z'), L.skin, L.skinD);
    cut(c, P('M-27 -34 L-28 -66 L-14 -66 L-16 -32Z'), '#17100e', null, 3);
    cut(c, ell(-22, -42, 7, 10), L.skin, L.skinD, 3.5);
    eyes(c, m, { y: -48, brow: 8, r: 7 }); nose(c, 18, -34, 9, L.skin); mouth(c, m, 14, -12, 10);
    cut(c, P('M12 -24 C2 -30 -8 -24 -14 -30 C-20 -38 -12 -42 -8 -36 C-16 -12 6 -14 14 -19 C24 -12 44 -16 42 -36 C38 -42 32 -36 36 -30 C32 -24 22 -30 12 -24Z'), '#17100e', null, 2);
    const b = Math.sin(t * .07) * 2;
    cut(c, P(`M-30 -58 C-46 -84 -34 -112 0 ${-116 + b} C32 ${-122 + b} 58 -104 46 -80 C40 -68 22 -76 10 -72 C-6 -66 -18 -70 -30 -58Z`), '#231614', '#0f0807');
    c.strokeStyle = '#5b3d36'; c.lineWidth = 4; c.beginPath(); c.moveTo(-18, -88); c.quadraticCurveTo(6, -108, 34, -94); c.stroke();
  },
  kobbari(c, m) {
    const L = LOOK.kobbari;
    cut(c, P('M-22 -54 C-22 -86 32 -86 32 -54 C34 -30 24 -4 8 -2 C-8 -4 -20 -26 -22 -54Z'), L.skin, L.skinD);
    cut(c, ell(-20, -42, 7, 10), L.skin, L.skinD, 3.5);
    c.fillStyle = 'rgba(230,220,205,.42)'; c.beginPath(); c.moveTo(-14, -28); c.quadraticCurveTo(8, -18, 30, -30); c.quadraticCurveTo(24, -4, 8, -3); c.quadraticCurveTo(-6, -6, -14, -28); c.fill();
    eyes(c, m, { y: -46, lid: m === 'n', skin: L.skin, brow: 5, bc: '#d8d0c4' }); nose(c, 17, -33, 8, L.skin); mouth(c, m, 13, -15, 9);
    const T = P('M-28 -58 C-40 -88 -16 -104 8 -102 C36 -102 44 -82 36 -60 C18 -72 -8 -72 -28 -58Z');
    cut(c, T, '#f4ead2', '#d0bf97');
    c.save(); c.clip(T); c.strokeStyle = C.red; c.lineWidth = 4; for (let i = -5; i < 7; i++) { c.beginPath(); c.moveTo(i * 13, -110); c.lineTo(i * 13 - 12, -50); c.stroke(); c.beginPath(); c.moveTo(-50, -112 + i * 11); c.lineTo(50, -104 + i * 11); c.stroke(); } c.restore();
    c.lineWidth = 4.5; c.strokeStyle = INK; c.stroke(T);
    cut(c, P('M4 -100 C-8 -124 -26 -126 -36 -120 C-24 -116 -8 -108 4 -100 C8 -126 26 -132 40 -126 C28 -120 14 -112 4 -100Z'), '#2f9a4d', '#1b6a35', 3.5);
  },
  cape(c, m, t) {
    const L = LOOK.cape, w = Math.sin(t * .08) * 2.5, H = '#1b1417', calm = m === 'n' || m === 'angry';
    // Long hair behind the face, flicked out at the ends.
    cut(c, P(`M-32 -70 C-38 -40 -34 -18 ${-39 + w} -6 C${-43 + w} 1 ${-51 + w} 3 ${-57 + w} 1 C${-50 + w} 12 ${-40 + w} 13 ${-33 + w} 9 C${-34 + w} 16 ${-39 + w} 19 ${-44 + w} 20 C${-32 + w} 26 -21 18 -17 -4 L-10 -70Z`), H, null, 3);
    cut(c, P(`M46 -70 C52 -40 48 -18 ${52 + w} -6 C${56 + w} 1 ${64 + w} 3 ${70 + w} 1 C${63 + w} 12 ${54 + w} 13 ${47 + w} 9 C${48 + w} 16 ${52 + w} 19 ${57 + w} 20 C${45 + w} 25 35 16 31 -6 L24 -70Z`), H, null, 3);
    for (const x of [-34, 48]) cut(c, ell(x, -42, 7, 12), L.skin, L.skinD, 3.5);
    cut(c, P('M-29 -58 C-30 -96 43 -96 43 -58 C44 -26 34 -1 8 0 C-18 -1 -29 -26 -29 -58Z'), L.skin, L.skinD);
    c.fillStyle = 'rgba(214,72,52,.36)'; for (const [x, r] of [[-15, 8], [32, 7]]) { c.beginPath(); c.ellipse(x, -31, r, 5, 0, 0, TAU); c.fill(); }
    if (calm) {
      for (const [x, r] of [[-7, 12], [24, 11]]) {
        cut(c, ell(x, -49, r, r * 1.02), '#fffdf4', null, 3.5); const k = m === 'angry' ? 4 : 5.5; c.fillStyle = '#a68c34'; c.beginPath(); c.arc(x + 2.5, -48.5, k, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
        c.fillStyle = INK; c.beginPath(); c.arc(x + 2.5, -48.5, 2.6, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 4.4, -50.6, 1.7, 0, TAU); c.fill();
      }
      // One eyebrow is always higher than the other.
      c.fillStyle = H; c.fill(m === 'angry' ? P('M-21 -71 Q-8 -74 5 -62 Q-8 -66 -21 -71Z M14 -62 Q26 -76 40 -74 Q28 -69 14 -62Z') : P('M-22 -61 Q-10 -75 5 -66 Q-9 -68 -22 -61Z M13 -68 Q26 -81 38 -65 Q26 -72 13 -68Z')); c.lineWidth = 3; c.strokeStyle = H; c.stroke(m === 'angry' ? P('M-21 -71 Q-8 -72 5 -62 M14 -62 Q26 -74 40 -74') : P('M-22 -61 Q-10 -73 5 -66 M13 -68 Q26 -79 38 -65'));
    } else eyes(c, m, { x1: 24, x2: -7, y: -48, brow: 7, bc: H });
    cut(c, P('M7 -44 C5 -34 -2 -30 2 -24 Q11 -18 20 -24 C24 -30 16 -36 14 -44'), L.skin, null, 0); c.lineWidth = 3.2; c.strokeStyle = INK; c.stroke(P('M7 -45 C5 -34 -3 -31 1 -24 Q11 -18 20 -24 C24 -31 16 -36 14 -45'));
    if (calm) { cut(c, P('M-1 -10 Q6 -13 11 -11 Q18 -13 26 -15 Q21 -2 9 -3 Q2 -4 -1 -10Z'), '#b8474a', null, 3); c.lineWidth = 2; c.stroke(P('M0 -10 Q12 -7 25 -14')); } else mouth(c, m, 12, -10, 10);
    // The moustache and its two curls.
    c.lineWidth = 3.6; c.strokeStyle = H; c.stroke(P('M-10 -14 C-24 -10 -27 -28 -17 -28 C-9 -28 -10 -19 -15 -20 M31 -14 C43 -11 46 -28 37 -28 C29 -28 29 -19 34 -20'));
    cut(c, P('M11 -21 C4 -26 -3 -21 -13 -16 C-8 -9 -1 -13 11 -14 C22 -13 30 -9 36 -16 C26 -21 19 -26 11 -21Z'), H, null, 2);
    // Hair on top, two shines, and one curl on the forehead.
    cut(c, P('M-30 -32 C-46 -76 -32 -116 8 -116 C48 -116 60 -76 44 -32 C43 -62 38 -88 10 -89 C-16 -89 -27 -66 -30 -32Z'), H, null, 3);
    c.lineWidth = 4; c.strokeStyle = '#5b6c82'; c.stroke(P('M-28 -82 Q-20 -104 0 -107 M-20 -84 Q-13 -96 2 -99 M27 -107 Q40 -100 44 -83'));
    cut(c, P('M0 -91 C-2 -69 24 -66 25 -84 C20 -77 11 -79 13 -91Z'), H, null, 2.5);
  },
  sher(c, m, t) {
    const L = LOOK.sher, w = Math.sin(t * .07) * 2, n = 15, q = new Path2D();
    for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU + .1, r = i % 2 ? 50 : 65 + (i * 7 % 5) + w; q[i ? 'lineTo' : 'moveTo'](-2 + Math.cos(a) * r, -48 + Math.sin(a) * r * .98); } q.closePath();
    cut(c, q, '#fff3d6', '#d8b06a'); c.strokeStyle = '#d8b06a'; c.lineWidth = 3.5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2; c.beginPath(); c.moveTo(Math.cos(a) * 40, -48 + Math.sin(a) * 40); c.lineTo(Math.cos(a) * 51, -48 + Math.sin(a) * 51); c.stroke(); }
    for (const x of [-20, 32]) { cut(c, ell(x, -84, 11, 12), L.skin, L.skinD, 4); c.fillStyle = '#d98f86'; c.beginPath(); c.arc(x + 1, -82, 5, 0, TAU); c.fill(); }
    cut(c, P('M-24 -52 C-26 -88 36 -88 37 -52 C38 -24 26 -6 10 -5 C-8 -5 -22 -24 -24 -52Z'), L.skin, L.skinD);
    const roar = m === 'roar'; if (roar) { cut(c, P('M-2 -30 Q18 -40 38 -30 Q42 2 18 6 Q-4 2 -2 -30Z'), '#7a1420', null, 4); c.fillStyle = '#fff'; for (const x of [4, 28]) c.fill(P(`M${x} -31 h8 l-4 13Z`)); for (const x of [8, 24]) c.fill(P(`M${x} 1 h7 l-3 -10Z`)); }
    if (!roar) { cut(c, P('M-2 -28 Q6 -40 18 -34 Q32 -40 38 -28 Q38 -14 18 -16 Q0 -12 -2 -28Z'), '#fffaf0', '#dcc79d', 3.5); mouth(c, m, 17, m === 'n' ? -11 : -12, 9); }
    cut(c, P('M10 -44 h18 q2 9 -9 13 q-11 -4 -9 -13Z'), '#a8515a', '#6f2c37', 3.5);
    // The sunglasses never come off. A hit only tilts them.
    c.save(); c.translate(10, -58); c.rotate(m === 'hit' ? .32 : -.04); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-32, -4); c.lineTo(28, -5); c.stroke();
    for (const [x, s] of [[-10, 1], [17, .88]]) { const g = P(`M${x - 13 * s} -8 h${26 * s} q2 ${22 * s} ${-12 * s} ${22 * s} q${-15 * s} -1 ${-14 * s} ${-22 * s}Z`); cut(c, g, '#1c1614', null, 7); c.lineWidth = 3; c.strokeStyle = '#f2c33c'; c.stroke(g); c.strokeStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(x - 6 * s, 4); c.lineTo(x + 2 * s, -4); c.stroke(); } c.restore();
  },
};

/* ---------- Clothes and props on the body ---------- */
const CLOTH = ['#7a45b8', '#54298a'];
function bloom(c, x, y, r) { c.fillStyle = C.haldi; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.257, X = x + Math.cos(a) * r * .7, Y = y + Math.sin(a) * r * .7; c.moveTo(X + r * .55, Y); c.arc(X, Y, r * .55, 0, TAU); } c.fill(); c.fillStyle = C.red; c.beginPath(); c.arc(x, y, r * .4, 0, TAU); c.fill(); }
// A piece of the curtain between two edges, each a list of points.
function curtain(c, top, bot, step = 2) {
  const q = P('M' + top.concat(bot.slice().reverse()).map((v) => v[0].toFixed(1) + ' ' + v[1].toFixed(1)).join('L') + 'Z'); cut(c, q, CLOTH[0], CLOTH[1], 5, 0, -8);
  for (let i = 1; i < top.length - 1; i += step) { const a = top[i], b = bot[i], h = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(h / 44)); for (let k = 0; k < n; k++) { const u = (k + .5) / n; if (h > 16) bloom(c, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.min(8, h * .2)); } }
}
function dress(c, id, t, o) {
  if (EX[id]) EX[id].dress(c, t, o);
  else if (id === 'prem') {
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(6, -80); c.quadraticCurveTo(14, -50, 8, 2); c.stroke();
    cut(c, P('M-2 -84 L8 -60 L20 -80Z'), LOOK.prem.skin, null, 3); c.fillStyle = INK; for (const y of [-46, -30, -14]) { c.beginPath(); c.arc(13, y, 2.4, 0, TAU); c.fill(); }
  } else if (id === 'seeti') {
    cut(c, P('M-40 -14 C-20 -4 20 -4 41 -14 L38 0 C18 10 -18 10 -37 1Z'), '#4a2415', null, 3.5); cut(c, P('M8 -9 h16 v14 h-16Z'), '#f2c33c', null, 3);
    cut(c, P('M8 -46 h20 v18 h-20Z'), LOOK.seeti.topD, null, 3); cut(c, P('M-24 -64 l20 -4 4 12 -20 6Z'), '#3a1a10', null, 3);
    c.strokeStyle = '#f2c33c'; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, -58); c.quadraticCurveTo(6, -34, 20, -40); c.stroke();
    if (!o.whistle) { cut(c, P('M14 -42 h16 v8 q-3 9 -12 7 q-8 -3 -4 -15Z'), '#ffd34d', '#c58e12', 3); }
  } else if (id === 'seenu') {
    const f = Math.sin(t * .35) * 5;
    cut(c, P('M-6 -86 L10 -52 L24 -86Z'), LOOK.seenu.skin, null, 3.5); c.strokeStyle = '#f2c33c'; c.lineWidth = 4; c.beginPath(); c.arc(8, -86, 18, .4, Math.PI - .5); c.stroke();
    cut(c, P(`M20 -86 L${46 + f} ${-108 - f} L36 -76Z`), '#58c95e', null, 3.5); cut(c, P(`M-14 -88 L${-42 - f} ${-112 + f} L-32 -78Z`), '#22803a', null, 3.5);
    c.fillStyle = INK; for (const y of [-40, -24, -8]) { c.beginPath(); c.arc(8, y, 2.6, 0, TAU); c.fill(); }
    cut(c, P('M-22 -4 h44 v11 h-44Z'), '#ff8a1f', null, 3.5);
  } else if (id === 'cape') {
    // The cape is a hotel curtain. The rings are still on it.
    cut(c, P('M6 -60 L-6 8 Q8 13 24 7 L16 -60Z'), '#e8344a', '#c21f34', 3.5); cut(c, P('M-3 -87 L10 -64 L25 -87Z'), LOOK.cape.skin, null, 3);
    const f = Math.sin(t * .06) * 2, l = P(`M-12 -90 C-34 -88 -46 -72 -46 -44 Q-28 ${-34 + f} -7 -42 L9 -62Z`), r = P(`M24 -90 C40 -88 48 -72 48 -46 Q36 ${-36 + f} 25 -42 L12 -62Z`);
    cut(c, l, CLOTH[0], CLOTH[1], 4); cut(c, r, CLOTH[0], null, 4); for (const [x, y] of [[-32, -62], [-18, -50], [-14, -74], [34, -68], [33, -48]]) bloom(c, x, y, 5);
    for (const [x, y] of [[-38, -72], [-24, -86], [36, -84], [46, -66]]) { c.lineWidth = 5; c.strokeStyle = INK; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.stroke(); c.lineWidth = 2.4; c.strokeStyle = '#f2c33c'; c.stroke(); }
    cut(c, ell(10, -60, 8, 8), '#f2bb35', null, 3.5); cut(c, ell(10, -60, 3.4, 3.4), '#c21f34', null, 2);
  } else if (id === 'sher') {
    cut(c, P('M-8 -88 L6 -4 L14 6 L24 -4 L26 -86Z'), '#efe3ca', '#cdbd9b', 3); c.fillStyle = '#c99a2a'; for (const y of [-36, -23, -10]) { c.beginPath(); c.arc(14, y, 2.8, 0, TAU); c.fill(); }
    cut(c, P('M-10 -89 L-22 -62 L-12 -58 L6 -6 L4 -30Z'), '#fffaf0', '#d3c6ac', 3); cut(c, P('M26 -88 L35 -64 L28 -58 L22 -6 L23 -40Z'), '#fffaf0', null, 3);
    cut(c, P('M-32 -54 l5 -13 6 8 7 -9 2 14Z'), C.haldi, '#b77a0c', 3);
    if (!o.noLocket) { for (const [lw, col] of [[6, INK], [3, '#f2c33c']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(-6, -84); c.lineTo(14, -46); c.lineTo(26, -84); c.stroke(); } locket(c, 14, -42, 1); }
  } else {
    c.strokeStyle = 'rgba(20,8,4,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-4, -56); c.quadraticCurveTo(8, -48, 20, -56); c.moveTo(9, -48); c.lineTo(8, -14); c.stroke();
    c.strokeStyle = '#d9a35a'; c.lineWidth = 6; c.beginPath(); c.moveTo(-22, -70); c.lineTo(20, -6); c.stroke(); c.strokeStyle = INK; c.lineWidth = 1.5; c.setLineDash([3, 5]); c.stroke(); c.setLineDash([]);
  }
}
function locket(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); cut(c, ell(0, 0, 12, 12), '#f2c33c', '#b77a0c', 3.5); cut(c, ell(0, 0, 7.5, 7.5), '#aeb4b8', null, 2); c.fillStyle = INK; c.fill(P('M-4 3 v-6 l2.5 2.5 1.5 -3.5 1.5 3.5 2.5 -2.5 v6Z')); c.restore(); }
const shell = (c) => { cut(c, P('M-19 6 A19 19 0 0 1 19 6 Q0 14 -19 6Z'), '#7a4a22', '#4f2c12', 4); c.strokeStyle = '#b98149'; c.lineWidth = 2; for (const x of [-9, 0, 9]) { c.beginPath(); c.moveTo(x, -9); c.lineTo(x * 1.2, 4); c.stroke(); } };
function hand(c, L, open) {
  if (open) { c.lineWidth = 7; c.lineCap = 'round'; for (const a of [-.6, -.15, .3, .75]) { c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 4); c.lineTo(Math.sin(a) * 17, 4 + Math.cos(a) * 17); c.stroke(); } for (const a of [-.6, -.15, .3, .75]) { c.strokeStyle = L.skin; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 4); c.lineTo(Math.sin(a) * 17, 4 + Math.cos(a) * 17); c.stroke(); } }
  cut(c, ell(0, 4, L.arm * .55 + 6, L.arm * .55 + 7), L.skin, L.skinD, 4, 3, -2);
}
function arm(c, id, u, l, x, y, front, o) {
  const L = LOOK[id]; c.save(); c.translate(x, y); c.rotate(-u * R);
  const skin = id === 'kobbari' || L.bare === 2; limb(c, 40, L.arm, L.arm - 2, skin ? L.skin : L.top, skin ? L.skinD : L.topD);
  c.translate(0, 40); c.rotate(-(l - u) * R);
  const bare = EX[id] ? L.bare : id !== 'prem' && id !== 'seenu' && id !== 'sher' && id !== 'cape';
  limb(c, 34, L.arm - 2, L.arm - 4, bare ? L.skin : L.top, bare ? L.skinD : L.topD);
  if (id === 'seenu') { cut(c, P('M-15 22 h30 v14 h-30Z'), '#ffa726', null, 3.5); c.fillStyle = INK; for (const k of [-9, -1, 7]) c.fillRect(k, 23, 4, 9); }
  if (id === 'seeti') { cut(c, P('M-11 18 h22 v9 h-22Z'), front ? '#e8e2d2' : '#d8a92c', null, 3); cut(c, ell(3, 22, 7, 7), '#fff', null, 2.5); c.lineWidth = 2; c.beginPath(); c.moveTo(3, 22); c.lineTo(front ? 3 : 7, front ? 18 : 23); c.stroke(); }
  if (id === 'sher' && front) { cut(c, P('M-12 24 h24 v9 h-24Z'), '#f2c33c', '#b77a0c', 3); cut(c, ell(3, 28, 7, 7), '#fffaf0', null, 2.5); }
  c.translate(0, 36); hand(c, L, o.open); if (id === 'sher') { c.fillStyle = '#f2c33c'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.rect(-9, 7, 6, 5); c.rect(2, 8, 6, 5); c.fill(); c.stroke(); }
  if (front && o.hold) { c.rotate(l * R); (ITEM[o.hold] || (() => {}))(c); }
  c.restore();
  if (id === 'kobbari' || !front) { c.save(); c.translate(x, y); if (id === 'kobbari') { c.rotate(-.2 * (front ? 1 : -1)); shell(c); } c.restore(); }
  if (front && id !== 'kobbari') { c.save(); c.translate(x, y); pin(c); c.restore(); }
}
const ITEM = {
  rose(c) { c.save(); c.translate(6, -8); c.strokeStyle = '#1d7a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 18); c.lineTo(2, -16); c.stroke(); rose(c, 2, -24, 1); c.restore(); },
  coco(c) { coco(c, 4, -12, 1, 0); }, pen(c) { c.save(); c.rotate(.6); cut(c, P('M-4 -46 h8 v40 l-4 12 -4 -12Z'), '#3159c9', null, 3); c.restore(); },
  paper(c) { cut(c, P('M-4 -34 h34 v40 h-34Z'), '#fff', null, 3); }, whistle(c) { cut(c, P('M-2 -14 h22 v11 q-4 12 -16 9 q-10 -4 -6 -20Z'), '#ffd34d', '#c58e12', 3); }, straw(c) { c.strokeStyle = C.pink; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 6); c.lineTo(8, -46); c.stroke(); },
};
function leg(c, id, a, b, x, front) {
  const L = LOOK[id]; c.save(); c.translate(x, 0); c.rotate(-a * R); limb(c, 46, L.leg + 2, L.leg - 1, front ? L.leg1 : L.leg2, L.leg2);
  c.translate(0, 46); c.rotate(-(b - a) * R); limb(c, 42, L.leg - 1, L.leg - 4, front ? L.leg1 : L.leg2, L.leg2); c.translate(0, 42); c.rotate(clamp(b, -80, 90) * R * .75);
  const small = id === 'seenu' ? .72 : 1, col = L.shoe[front ? 0 : 1]; c.scale(small, small);
  cut(c, id === 'kobbari' ? P('M-12 6 h36 q4 7 -2 8 h-34Z') : id === 'prem' && front ? P('M-14 -20 h22 v14 q22 2 22 20 h-44Z') : P('M-13 -6 q8 -6 18 0 q22 3 24 18 h-42Z'), col, null, 4); c.restore();
}
function ribbon(c, t, blow) {
  const top = [], bot = []; const n = 11;
  for (let i = 0; i <= n; i++) { const k = i / n, x = -14 - k * 150 * blow, y = -4 + k * 60 * (1.25 - blow) + Math.sin(t * .13 - i * .75) * 13 * k; top.push([x, y - 9]); bot.push([x, y + 9]); }
  const p = new Path2D(); p.moveTo(...top[0]); for (const q of top) p.lineTo(...q); for (const q of bot.reverse()) p.lineTo(...q); p.closePath(); cut(c, p, C.haldi, '#c57f0c', 4, 0, -6);
}

/* ---------- The puppet ----------
   pose: [lean, head, armF upper, lower, armB upper, lower, legF thigh, shin, legB thigh, shin, rotate, lift, slide] */
function puppet(c, id, p, o = {}) {
  const L = LOOK[id], t = o.t || 0; c.save();
  const foot = (a, b) => Math.cos(a * R) * 46 + Math.cos(b * R) * 42 + 13, hip = Math.max(foot(p[6], p[7]), foot(p[8], p[9]));
  const lie = Math.abs(Math.sin(p[10] * R)); c.translate(p[12], -lerp(hip, 24, lie) - p[11]); c.rotate(p[10] * R);
  const sx = L.sh * .8;
  if (id === 'prem' && !o.noScarf) { c.save(); c.rotate(p[0] * R); c.translate(0, -L.T - 4); ribbon(c, t, o.blow == null ? .9 : o.blow); c.restore(); }
  if (id === 'sher') { const w = Math.sin(t * .06) * 12; for (const [lw, col] of [[14, INK], [7, L.skin]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(-16, 0); c.quadraticCurveTo(-62, 26, -64, -18 + w); c.stroke(); } cut(c, ell(-65, -28 + w, 11, 15, .3), '#fff3d6', '#d8b06a', 4); }
  if (id === 'cape' && !o.noCape) {
    const w = Math.sin(t * .07) * 7, y = o.fly ? -46 : 0, k = o.fly ? 1.5 : 1; c.save(); c.rotate(p[0] * R * .6);
    cut(c, P(`M-26 ${-L.T} C-48 -50 ${-50 * k + w} ${10 + y} ${-62 * k + w} ${52 + y} Q${-44 * k + w} ${62 + y} ${-28 * k + w} ${53 + y} Q${-8 + w} ${64 + y} ${14 + w * .5} ${52 + y * .3} L26 ${-L.T}Z`), C.haldi, '#c57f0c');
    cut(c, P(`M-26 ${-L.T} C-48 -50 ${-50 * k + w} ${10 + y} ${-62 * k + w} ${52 + y} Q${-50 * k + w} ${58 + y} ${-42 * k + w} ${57 + y} C${-34 * k + w} ${10 + y} -26 -40 -16 ${-L.T}Z`), CLOTH[0], CLOTH[1]); for (const [x, v] of [[-34, -30], [-42 * k + w * .6, 4 + y * .7], [-49 * k + w, 36 + y]]) bloom(c, x, v, 6); c.restore();
  }
  if (EX[id] && EX[id].back) { c.save(); c.rotate(p[0] * R); EX[id].back(c, t, o); c.restore(); }
  c.save(); c.rotate(p[0] * R); arm(c, id, p[4], p[5], sx * .55, -L.T + 10, false, { open: o.open }); c.restore();
  leg(c, id, p[8], p[9], 7, false); leg(c, id, p[6], p[7], -5, true);
  if (id === 'kobbari') {
    const kx = (a) => Math.sin(a * R) * 50, ky = (a) => Math.cos(a * R) * 50, q = new Path2D(); const fr = p[6] > p[8] ? p[6] : p[8], bk = p[6] > p[8] ? p[8] : p[6];
    q.moveTo(-23, -8); q.lineTo(22, -8); q.quadraticCurveTo(28 + kx(fr) * .4, 10, kx(fr) + 19, ky(fr) + 6); q.quadraticCurveTo(4, 60, kx(bk) - 20, ky(bk) + 6); q.closePath(); cut(c, q, '#f7efe0', '#c9b991');
    c.save(); c.clip(q); c.lineWidth = 5; for (let i = -8; i < 9; i++) { c.strokeStyle = i % 2 ? '#1f6fa8' : C.green; c.beginPath(); c.moveTo(i * 13, -20); c.lineTo(i * 15, 90); c.stroke(); c.beginPath(); c.moveTo(-90, i * 13 + 40); c.lineTo(90, i * 13 + 34); c.stroke(); } c.restore(); c.lineWidth = 4.5; c.strokeStyle = INK; c.stroke(q);
  }
  c.rotate(p[0] * R); ROLL = 42; cut(c, TORSO[id], L.top, L.topD);
  // Cloth pulls towards the waist as he leans.
  if (id !== 'kobbari') { c.save(); c.clip(TORSO[id]); c.lineWidth = 2.6; const q = p[0] * .5; for (let i = 0; i < 4; i++) { const y = -L.T * .72 + i * L.T * .2; c.strokeStyle = i % 2 ? 'rgba(255,240,210,.22)' : 'rgba(40,10,30,.24)'; c.beginPath(); c.moveTo(-40, y - q); c.quadraticCurveTo(-14, y + 12 + q, 6 + i * 3, y + 4 - q * .5); c.stroke(); } c.restore(); }
  dress(c, id, t, o); if (o.wear) scuffs(c, id, o.wear);
  c.save(); c.translate(3, -L.T); cut(c, P('M-9 8 L-8 -12 L12 -12 L13 8Z'), L.skinD, null, 3.5); c.rotate(p[1] * R); c.translate(-2, -6); ROLL = 36; HEAD[id](c, o.mood || 'n', t, o); ROLL = 0; if (o.wear) patches(c, o.wear, t);
  if (o.whistle) { c.save(); c.translate(26, -20); ITEM.whistle(c); c.restore(); }
  if (o.chalaan) { c.save(); c.translate(6, -66); c.rotate(-.1); c.scale(o.face || 1, 1); cut(c, P('M-25 -18 h50 v46 h-50Z'), '#fff', null, 3.5); c.fillStyle = C.red; c.font = '16px ' + FONT; c.fillText('₹₹₹', -16, 4); c.fillText('FINE', -14, 21); c.restore(); }
  if (o.held) EX[o.held].held(c, t);
  if (o.wrap) { const q = P('M-46 150 C-54 60 -48 -70 6 -124 C62 -70 66 60 56 150 Q40 138 26 152 Q8 138 -8 152 Q-26 138 -46 150Z'); cut(c, q, CLOTH[0], CLOTH[1]); for (const [x, y] of [[-20, 10], [18, 30], [38, 0], [-30, 70], [10, 84], [42, 70], [-26, 122], [28, 124], [6, -92]]) bloom(c, x, y, 8); for (const x of [-10, 24]) { cut(c, ell(x, -48, 13, 13), '#fffdf4', null, 4); c.fillStyle = INK; c.beginPath(); c.arc(x + Math.sin(t * .5) * 5, -48, 4.5, 0, TAU); c.fill(); } }
  if (o.straw) { c.strokeStyle = C.pink; c.lineWidth = 7; c.beginPath(); c.moveTo(4, -88); c.lineTo(-22, -140); c.stroke(); }
  if (o.sign) { c.strokeStyle = '#2145c0'; c.lineWidth = 4; c.beginPath(); c.moveTo(-14, -30); c.bezierCurveTo(-4, -60, 4, -10, 10, -36); c.bezierCurveTo(16, -56, 20, -16, 34, -34); c.stroke(); }
  c.restore();
  if (id === 'prem') cut(c, P(`M-20 ${-L.T - 14} Q4 ${-L.T - 2} 24 ${-L.T - 14} L26 ${-L.T + 4} Q4 ${-L.T + 16} -22 ${-L.T + 3}Z`), C.haldi, '#c57f0c');
  arm(c, id, p[2], p[3], -sx * .7, -L.T + 10, true, o);
  c.restore();
  if (id === 'kobbari' && o.cloud !== false) { c.save(); c.translate(-4, -hip - L.T - 158 - p[11]); c.globalAlpha = .95 * Math.max(0, 1 - lie * 1.7); cloud(c, t); c.restore(); }
}
// What the fight has done to him so far this round. 1: dust and a scrape. 2: a torn shirt and a plaster. 3: a bandage and sweat.
function scuffs(c, id, n) {
  c.save(); c.clip(TORSO[id]); for (const [x, y, a, b, q] of [[-20, -18, 15, 8, .4], [16, -58, 12, 7, -.3], [-12, -66, 8, 5, .2], [22, -20, 11, 6, .7]].slice(0, 1 + n)) { c.fillStyle = 'rgba(116,76,48,.42)'; c.beginPath(); c.ellipse(x, y, a, b, q, 0, TAU); c.fill(); c.fillStyle = 'rgba(214,176,130,.4)'; c.beginPath(); c.ellipse(x + 2, y - 2, a * .6, b * .5, q, 0, TAU); c.fill(); }
  if (n > 1 && id !== 'kobbari') for (const d of n > 2 ? ['M-36 -44 L-14 -38 L-20 -33 L-6 -28 L-22 -26 L-36 -30Z', 'M12 -30 L30 -24 L20 -20 L32 -12 L16 -15Z'] : ['M-36 -44 L-14 -38 L-20 -33 L-6 -28 L-22 -26 L-36 -30Z']) { const p = P(d); c.fillStyle = LOOK[id].skinD; c.fill(p); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(p); }
  c.restore();
}
function patches(c, n, t) {
  c.fillStyle = 'rgba(96,52,40,.38)'; c.beginPath(); c.ellipse(-6, -24, 8, 4.5, -.4, 0, TAU); c.fill(); if (n < 2) return;
  c.save(); c.translate(-5, -30); c.rotate(-.5); for (const a of [0, 1.57]) { c.save(); c.rotate(a); cut(c, P('M-10 -3.6 h20 v7.2 h-20Z'), '#f3cfa2', null, 2.6); c.restore(); } c.restore(); if (n < 3) return;
  c.save(); c.translate(3, -66); c.rotate(-.12); cut(c, P('M-32 -5 Q2 -14 35 -4 L34 7 Q2 -3 -32 7Z'), '#fbf6ea', '#cfc3ae', 3); c.restore();
  for (let i = 0; i < 3; i++) { const k = ((t + i * 19) % 57) / 57; c.globalAlpha = 1 - k; c.fillStyle = '#d5f3ff'; c.beginPath(); c.ellipse(-26 - k * 24, -62 + i * 9 + k * k * 44, 2.6, 4.6, .5, 0, TAU); c.fill(); } c.globalAlpha = 1;
}
function cloud(c, t) {
  const y = Math.sin(t * .05) * 4, p = new Path2D(); for (const [x, yy, r] of [[-22, 4, 13], [-6, -5, 17], [14, -2, 15], [28, 5, 10]]) { p.moveTo(x + r, yy + y); p.arc(x, yy + y, r, 0, TAU); }
  c.lineWidth = 8; c.strokeStyle = INK; c.stroke(p); c.fillStyle = '#6b7590'; c.fill(p); if (t % 170 < 9) { c.fillStyle = '#ffe34d'; c.fill(P('M0 16 l12 0 -7 12 9 0 -18 20 5 -15 -8 0Z')); }
}
function rose(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); cut(c, ell(0, 0, 13, 12), C.red, '#8c1019', 3.5); c.strokeStyle = '#ffb0b0'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 6, .5, 5); c.stroke(); c.restore(); }
function coco(c, x, y, s, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); cut(c, ell(0, 0, 18, 16), '#7a4a22', '#4c2a11', 4); c.fillStyle = INK; for (const [a, b] of [[5, -5], [11, 0], [5, 5]]) { c.beginPath(); c.arc(a, b, 2.4, 0, TAU); c.fill(); } c.restore(); }

/* ---------- Poses ---------- */
const Z = [0, 0, 0];
const POSE = {
  idle: { prem: [0, -3, 28, 100, -30, 20, 16, 4, -14, -24, ...Z], seeti: [8, 0, 45, 130, 20, 118, 26, 4, -20, -38, ...Z], seenu: [-5, -3, 52, -28, -40, 34, 20, 8, -20, -14, ...Z], kobbari: [0, 2, 34, 104, 24, 96, 14, 4, -12, -22, ...Z], sher: [-3, -4, 14, 40, -14, 14, 18, 4, -16, -20, ...Z], cape: [-4, -3, -26, 34, 34, 92, 18, 4, -16, -22, ...Z] },
  guard: [-4, -6, 72, 168, 60, 160, 28, 4, -20, -38, ...Z], cguard: [6, -6, 80, 168, 66, 160, 92, -14, 30, -84, ...Z],
  crouch: [14, -8, 60, 128, 42, 122, 92, -14, 30, -84, ...Z], jump: [8, 0, 105, 150, -35, -5, 84, -12, 20, -66, ...Z], dash: [22, -8, 40, 110, -40, 10, 58, 12, -42, -70, ...Z], bdash: [-14, 6, 60, 130, 30, 110, 34, 30, -10, -46, ...Z],
  Pw: [-6, 0, -30, 100, 40, 125, 26, 6, -24, -40, ...Z], Ph: [16, 0, 96, 92, -8, 100, 40, 10, -34, -46, ...Z], P2h: [20, 0, 10, 110, 98, 92, 42, 10, -34, -46, ...Z],
  Kw: [-8, 0, 50, 120, 20, 100, 78, -34, -8, -16, ...Z], Kh: [-24, 12, 34, 96, -46, -14, 104, 98, -10, -8, ...Z],
  sweepw: [20, -8, 60, 128, 42, 122, 92, -14, 30, -84, ...Z], sweeph: [2, -4, 54, 40, -60, -46, 86, 82, 58, -72, ...Z], airw: [6, 0, 60, 120, -20, 60, 80, -20, 30, -70, ...Z], airh: [12, 4, 50, 110, -60, -40, 66, 62, 34, -80, ...Z],
  grabw: [0, 0, 50, 100, 40, 96, 26, 6, -22, -38, ...Z], grabh: [18, 0, 92, 84, 82, 80, 36, 8, -28, -42, ...Z],
  hit: [-24, -20, 62, 26, -20, -64, 12, 4, -26, -30, ...Z], block: [-10, -8, 76, 170, 64, 162, 26, 8, -22, -34, ...Z], fall: [-10, -14, 120, 100, -60, -80, 50, 20, 20, -10, -64, 10, 0], down: [0, -6, 100, 110, -120, -130, 12, 4, -10, -16, -90, 0, 0], held: [-8, -10, 70, 30, 60, 20, 14, -4, -6, -14, 0, 0, 0],
  lose: [30, 26, 4, 0, -6, -2, 14, -6, -10, -20, ...Z], up: [-4, -10, 150, 172, -150, -170, 16, 4, -14, -24, ...Z],
  tPrem: [-6, -14, 70, 160, -50, -10, 18, 4, -14, -24, ...Z], tSeeti: [4, 14, 66, 140, 60, 134, 18, 4, -14, -24, ...Z], tSeenu: [-12, -10, 74, 158, -44, 30, 22, 8, -20, -14, ...Z], tKob: [-4, -16, 84, 150, 10, 60, 14, 4, -12, -22, ...Z],
  tSher: [-8, -10, 62, 164, -30, 40, 20, 4, -18, -24, ...Z], roarW: [-18, -16, 40, 90, 10, 60, 24, 4, -22, -36, ...Z], roar: [22, -14, -34, -58, -52, -80, 46, 8, -36, -50, ...Z], sit: [-7, -2, 44, 86, 30, 78, 86, 8, 80, -4, ...Z],
  throwW: [-14, 0, -70, -30, 50, 110, 20, 2, -20, -36, ...Z], throwH: [18, 2, 100, 94, -30, -10, 42, 12, -32, -46, ...Z], lob: [-14, -6, -150, -172, 40, 90, 22, 4, -20, -36, ...Z],
  breath: [-16, -14, 70, 130, -60, 10, 18, 4, -16, -28, ...Z], whistle: [12, 0, 62, 146, -40, 10, 34, 8, -28, -42, ...Z], raid: [40, -20, 50, 110, 40, 100, 64, 10, -46, -76, ...Z],
  slapW: [-10, -4, 156, 168, 30, 60, 60, 4, -20, -36, ...Z], slapH: [22, 6, 34, 18, -30, 10, 74, -4, -26, -46, ...Z], swing: [-16, 6, 172, 176, 164, 170, 88, 74, 66, 46, ...Z], plant: [46, 10, 30, 10, -20, 0, 92, -14, 30, -84, ...Z],
  fly: [14, -34, -24, -34, 138, 142, 22, 2, 4, -22, 52, 8, 0], capeW: [-12, -6, -40, -10, 40, 110, 24, 4, -20, -34, ...Z], capeH: [14, -4, 104, 98, -40, -20, 40, 10, -32, -46, ...Z], drop: [-4, -6, 40, 96, 140, 146, 28, 4, -22, -36, ...Z], tCape: [-10, -12, 128, 34, -60, -100, 20, 4, -18, -26, ...Z],
  sCape: [-12, -10, 98, 92, -64, -100, 26, 6, -22, -34, ...Z],
  away: [-4, -2, 20, 40, -24, -10, 20, 6, -20, -30, ...Z],
};
const taunt = { prem: POSE.tPrem, seeti: POSE.tSeeti, seenu: POSE.tSeenu, kobbari: POSE.tKob, sher: POSE.tSher, cape: POSE.tCape };
function walkPose(id, t, k = 1) { const p = POSE.idle[id].slice(), s = Math.sin(t * .2 * k), d = Math.cos(t * .2 * k); p[6] = 30 * s; p[7] = 30 * s - 16 - 20 * Math.max(0, -d); p[8] = -30 * s; p[9] = -30 * s - 16 - 20 * Math.max(0, d); p[0] += 3; return p; }
const SPEC = { prem: { fP: ['throwW', 'throwH'], fK: ['throwW', 'grabh'], dP: ['breath', 'breath'], S: ['tPrem', 'tPrem'] }, seeti: { fP: ['grabw', 'whistle'], fK: ['sweepw', 'raid'], dP: ['grabw', 'grabh'], S: ['tSeeti', 'tSeeti'] }, seenu: { fP: ['slapW', 'slapH'], dP: ['grabw', 'tSeenu'], S: ['tSeenu', 'tSeenu'] }, kobbari: { fP: ['lob', 'throwH'], fK: ['jump', 'swing'], dP: ['plant', 'plant'], S: ['tKob', 'tKob'] }, sher: { fP: ['throwW', 'throwH'], fK: ['roarW', 'roar'], dP: ['tSher', 'tSher'], S: ['tSher', 'tSher'] }, cape: { fP: ['capeW', 'capeH'], fK: ['crouch', 'fly'], dP: ['capeW', 'drop'], S: ['sCape', 'sCape'] } };

// What a fighter should look like right now: [pose, how fast to get there, extras].
function wanted(s, f) {
  const o = { mood: 'n', t: s.f + f.i * 40 }, id = f.id, idle = POSE.idle[id];
  if (s.cine) return cinePose(s, f, o);
  if (s.thr && s.a[s.thr.a].id === 'sher' && s.thr.t > 10 && s.thr.t < 46) { // A handshake that shakes all of you.
    const q = Math.sin(s.thr.t * .9), mine = s.thr.a === f.i, p = (mine ? POSE.grabh : POSE.held).slice(); o.mood = mine ? 'win' : 'hit'; p[2] = p[3] = mine ? 78 + q * 16 : 78 - q * 16; if (mine) p[4] = p[5] = -20; else { p[11] = 12 + q * 12; p[0] = q * 9; } return [p, .8, o];
  }
  if (s.thr) { const g = s.thr.t; if (s.thr.a === f.i) { o.mood = 'angry'; o.hold = { prem: '', seeti: g < 30 ? 'paper' : '', seenu: 'pen', kobbari: g < 26 ? 'straw' : '' }[id]; return [g < 11 ? POSE.grabh : g < 44 ? (id === 'seenu' ? POSE.whistle : POSE.grabh) : POSE.throwH, .3, o]; } o.mood = 'hit'; const by = s.a[s.thr.a].id; if (by === 'seeti') o.chalaan = g > 28; if (EX[by] && g > 16) o.held = by; if (by === 'cape') o.wrap = g > 16; if (by === 'seenu') o.sign = g > 26; if (by === 'kobbari') o.straw = g > 24; return [POSE.held, .3, o]; }
  switch (f.st) {
    case 'walk': return [walkPose(id, f.t * (f.back ? -1 : 1), .9), .5, o];
    case 'crouch': return [POSE.crouch, .4, o];
    case 'guard': return [f.low ? POSE.cguard : POSE.guard, .5, o];
    case 'block': o.mood = 'angry'; return [f.low ? POSE.cguard : POSE.block, .7, o];
    case 'dash': return [f.dashV === f.face ? POSE.dash : POSE.bdash, .5, o];
    case 'jump': if (f.mv) { o.mood = 'angry'; return [f.at > f.mv.st ? POSE.airh : POSE.airw, .5, o]; } return [POSE.jump, .3, o];
    case 'hit': o.mood = 'hit'; return [POSE.hit, .7, o];
    case 'cine': case 'held': o.mood = 'hit'; return [POSE.held, .3, o];
    case 'fall': o.mood = 'hit'; return [POSE.fall, .35, o];
    case 'down': o.mood = 'hit'; return [POSE.down, .5, o];
    case 'rise': return [POSE.crouch, .3, o];
    case 'taunt': o.mood = 'win'; return [taunt[id], .25, o];
    case 'win': o.mood = 'win'; { const p = (id === 'seeti' ? POSE.up : taunt[id]).slice(); p[11] = Math.abs(Math.sin(f.t * .1)) * (id === 'seenu' || id === 'kobbari' || id === 'sher' ? 0 : 14); return [p, .3, o]; }
    case 'lose': o.mood = 'hit'; return [POSE.lose, .15, o];
    case 'attack': {
      const m = f.mv; if (!m) break; const on = f.t > m.st, done = f.t > m.st + m.ac + 5; o.mood = 'angry';
      if (id === 'seenu' && m.key === 'fK') { const w = walkPose(id, f.t, .55); if (on && !done) { w[2] = 95; w[3] = 95; w[0] = 14; } return [w, .4, o]; }
      const sp = SPEC[id][m.key]; let a, b;
      if (sp) { a = POSE[sp[0]]; b = POSE[sp[1]]; } else if (m.key === 'P') { a = POSE.Pw; b = f.chain.length % 2 ? POSE.Ph : POSE.P2h; } else { a = POSE[m.key + 'w']; b = POSE[m.key + 'h']; }
      if (id === 'prem' && m.key === 'fP' && !on) o.hold = 'rose'; if (id === 'kobbari' && (m.key === 'fP' || m.key === 'dP') && !on) o.hold = 'coco'; if (id === 'seeti' && m.key === 'fP') o.whistle = true;
      if (id === 'cape' && on && !done) { if (m.key === 'fK') o.fly = true; else if (m.key !== 'S') o.noCape = !!(SPEC.cape[m.key]); }
      if (id === 'sher') { if (m.key === 'fP' && on && !done) o.noLocket = true; if (m.key === 'fK' && on && !done) o.mood = 'roar'; if (m.key === 'dP') { o.mood = 'n'; return [done ? idle : POSE.tSher, .38, o]; } }
      if (EX[id] && EX[id].act) EX[id].act(o, m, on, done);
      if (m.key === 'grab' || m.key === 'dP') o.open = true; if (id === 'prem' && m.key === 'fK' && on && !done) o.noScarf = true;
      return done ? [idle, .16, o] : on ? [b, .75, o] : [a, .38, o];
    }
  }
  const p = idle.slice(), br = Math.sin(o.t * .08); p[0] += br * 1.5; p[2] += br * 3; p[4] -= br * 3; p[1] -= br; if (f.hp < 200) o.mood = 'angry'; return [p, .22, o];
}
function cinePose(s, f, o) {
  const c = s.cine, k = c.t / c.len, done = c.t >= c.imp;
  if (f.i !== c.a) { o.mood = 'hit'; return [done ? POSE.down : POSE.held, done ? .35 : .2, o]; }
  if (f.id === 'seenu') { o.mood = 'n'; if (k > .25) { o.flip = true; return [walkPose('seenu', c.t, .45), .3, o]; } return [POSE.slapW, .25, o]; }
  o.mood = done ? 'win' : 'n'; if (f.id === 'seeti') { o.whistle = k > .4; return [k < .4 ? POSE.tSeeti : POSE.whistle, .2, o]; }
  if (EX[f.id]) return [EX[f.id].cine(c, o, done), .25, o];
  if (f.id === 'cape') { o.fly = true; return [POSE.sCape, .25, o]; }
  if (f.id === 'sher') return [k > .2 ? POSE.sit : POSE.tSher, .3, o];
  return [taunt[f.id], .2, o];
}
const makeAnim = (id) => ({ cur: POSE.idle[id].slice() });
function animate(an, s, f) { const [p, e, o] = wanted(s, f); for (let i = 0; i < 13; i++) an.cur[i] += (p[i] - an.cur[i]) * e; an.o = o; }

/* ---------- Painted text ---------- */
function sign(c, text, x, y, size, fill = C.haldi, o = {}) {
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.skew !== 0) c.transform(1, 0, -.16, 1, 0, 0); c.font = `${size}px ${FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (o.max) { const w = c.measureText(text).width; if (w > o.max) c.scale(o.max / w, o.max / w); }
  const d = o.depth == null ? size * .09 : o.depth; c.fillStyle = c.strokeStyle = o.side || INK; c.lineWidth = size * .17; c.strokeText(text, d, d); c.strokeText(text, 0, 0); c.fillText(text, d, d); c.fillStyle = fill; c.fillText(text, 0, 0); c.restore();
}

/* ---------- Things that are drawn once and reused ---------- */
function drawJeep(c, body, dark, label) {
  c.translate(130, 128); cut(c, P('M-104 -20 L-104 -62 L-40 -66 L-24 -104 L44 -104 L50 -62 L102 -54 L108 -18Z'), body, dark, 5); cut(c, P('M-18 -66 L-8 -94 L34 -94 L38 -66Z'), '#bfe9ee', '#7fbcc8', 4);
  c.fillStyle = C.cream; c.fillRect(-100, -48, 200, 13); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(-100, -48, 200, 13); if (label) { cut(c, P('M-2 -118 h26 v14 h-26Z'), C.red, null, 4); }
  cut(c, ell(100, -40, 7, 9), '#ffe88a', null, 3); for (const x of [-62, 62]) { cut(c, ell(x, -12, 26, 26), '#2c2422', '#120c0b', 5); cut(c, ell(x, -12, 11, 11), '#cfc6b5', null, 3); }
}
let SPR = null;
function sprites() {
  if (SPR) return SPR; SPR = {};
  SPR.police = sheet(260, 150, (c) => drawJeep(c, '#3a6fb8', '#244a84', 'LATE')); SPR.jeep = sheet(260, 150, (c) => drawJeep(c, '#d1442c', '#962b1b')); SPR.jeep2 = sheet(260, 150, (c) => drawJeep(c, '#e8a91b', '#b07a0c'));
  SPR.fiddle = [C.pink, C.green, '#3b2c8a', C.red].map((col) => sheet(110, 150, (c) => {
    c.translate(48, 146); cut(c, P('M-24 0 L-16 -70 Q0 -84 16 -70 L24 0Z'), col, '#00000055', 4); cut(c, ell(0, -96, 19, 21), '#b97642', '#8d5230', 4); cut(c, P('M-20 -98 C-22 -126 22 -126 20 -100 C6 -110 -8 -108 -20 -98Z'), '#1d1210', null, 3);
    cut(c, P('M8 -78 q14 -14 20 0 q10 -8 12 6 q-4 16 -18 8 q-14 6 -14 -14Z'), '#c9691f', '#8c4210', 3); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(38, -72); c.lineTo(56, -84); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(14, -104); c.lineTo(46, -52); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(6, -96, 4, 3.4, 6); c.stroke();
  }));
  SPR.palm = sheet(420, 560, (c) => { c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 38; c.beginPath(); c.moveTo(200, 560); c.quadraticCurveTo(170, 330, 220, 130); c.stroke(); c.strokeStyle = '#8a5a2b'; c.lineWidth = 28; c.stroke(); c.strokeStyle = '#5f3a18'; c.lineWidth = 4; for (let y = 180; y < 550; y += 34) { c.beginPath(); c.moveTo(178, y); c.lineTo(214, y - 8); c.stroke(); }
    for (let i = 0; i < 9; i++) { c.save(); c.translate(220, 128); c.rotate(i * .7 + .15); cut(c, P('M0 0 Q80 -58 180 -4 Q90 -22 0 14Z'), i % 2 ? '#2f9a4d' : '#1f7a3c', '#145a2a', 4); c.restore(); } for (const [x, y] of [[196, 150], [232, 158], [250, 134]]) coco(c, x, y, 1.1, 0); });
  SPR.spot = [0, 1, 2].map((k) => sheet(110, 200, (c) => { c.translate(50, 196); c.lineCap = 'round'; for (const a of k ? [14, -14] : [3, -3]) { c.save(); c.translate(0, -70); c.rotate(a * R * 2); limb(c, 62, 11, 8, '#2c4a7a', '#1c3258'); c.restore(); } cut(c, P('M-24 -62 L-20 -126 Q0 -136 20 -126 L24 -62Z'), C.pink, '#a8154b', 4.5); c.fillStyle = '#fff'; c.font = '13px ' + FONT; c.textAlign = 'center'; if (k < 2) c.fillText('SPOT', 0, -96); cut(c, ell(4, -154, 21, 23), '#a8643a', '#7f4525', 4.5); cut(c, P('M-18 -156 C-20 -186 28 -186 26 -160 Q4 -170 -18 -156Z'), '#1d1210', null, 3.5); c.fillStyle = INK; c.beginPath(); c.arc(14, -154, 3, 0, TAU); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.beginPath(); c.arc(12, -146, 6, .3, 2.4); c.stroke(); c.save(); c.translate(8, -118); c.rotate(-86 * R); limb(c, 34, 8, 7, '#a8643a', '#7f4525'); c.restore(); cut(c, P('M22 -122 h40 v6 h-40Z'), '#cfd6da', null, 3.5); for (const x of [26, 38, 50]) cut(c, P(`M${x} -136 h9 l-1 14 h-7Z`), '#fff4dc', null, 2.5); }));
  SPR.throne = sheet(260, 340, (c) => { c.translate(130, 330);
    cut(c, P('M-66 -40 L-74 -250 Q-40 -270 -36 -300 Q0 -276 36 -300 Q40 -270 74 -250 L66 -40Z'), '#f2c33c', '#b77a0c', 6); cut(c, P('M-48 -60 L-54 -236 Q0 -266 54 -236 L48 -60Z'), '#b5122f', '#7a0e22', 4);
    c.fillStyle = '#f2c33c'; for (const [x, y] of [[-26, -200], [26, -200], [0, -168], [-26, -136], [26, -136]]) { c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); } cut(c, P('M-22 -276 v-34 l12 14 10 -22 10 22 12 -14 v34Z'), '#f2c33c', '#b77a0c', 5);
    cut(c, P('M-84 -58 h168 v26 h-168Z'), '#d81f45', '#8c1019', 5); cut(c, P('M-90 -34 h180 v18 h-180Z'), '#f2c33c', '#b77a0c', 5); for (const x of [-78, 60]) cut(c, P(`M${x} -18 h18 l6 20 h-30Z`), '#f2c33c', '#b77a0c', 5);
  });
  SPR.lamp = sheet(300, 260, (c) => { c.translate(150, 10); c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 70); c.stroke(); cut(c, P('M-16 60 h32 l12 60 h-56Z'), '#f2c33c', '#b77a0c', 5); cut(c, P('M-130 120 Q0 230 130 120 L118 160 Q0 262 -118 160Z'), '#f2c33c', '#b77a0c', 6);
    for (const x of [-122, -74, -26, 26, 74, 122]) { const y = 122 + (1 - (x / 122) ** 2) * 34; cut(c, P(`M${x - 8} ${y} v-34 h16 v34Z`), '#fffaf0', null, 4); cut(c, ell(x, y - 46, 8, 13), '#ffb02e', null, 3); } for (const x of [-84, -42, 0, 42, 84]) { const y = 176 + (1 - (x / 100) ** 2) * 30; cut(c, P(`M${x} ${y} l9 16 -9 18 -9 -18Z`), '#bfe9ee', '#7fbcc8', 3); } });
  return SPR;
}
function daub(c, x, y, w, h, cols, n, len = 120) { for (let i = 0; i < n; i++) { c.globalAlpha = .1 + rr() * .16; c.strokeStyle = cols[Math.floor(rr() * cols.length)]; c.lineWidth = 4 + rr() * 16; c.lineCap = 'round'; const X = x + rr() * w, Y = y + rr() * h; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + len * .5, Y + (rr() - .5) * 14, X + len * (.6 + rr() * .5), Y + (rr() - .5) * 10); c.stroke(); } c.globalAlpha = 1; }
const FLOOR = 505, GROUND = 622;
const box = (c, x, y, w, h, f, s, lw = 5) => cut(c, P(`M${x} ${y} h${w} v${h} h${-w}Z`), f, s, lw, 8, -7);

function buildSet() {
  const far = sheet(1600, 720, (c) => {
    c.fillStyle = '#123f3c'; c.fillRect(0, 0, 1600, 720); daub(c, -60, 0, 1660, 520, ['#0b2c2b', '#1d5b55', '#0f3634'], 240);
    c.strokeStyle = '#0a2422'; c.lineWidth = 12; for (let x = 40; x < 1600; x += 170) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 90); c.stroke(); } c.beginPath(); c.moveTo(0, 60); c.lineTo(1600, 60); c.stroke();
    for (let x = 90; x < 1600; x += 240) { c.fillStyle = 'rgba(255,220,130,.10)'; c.beginPath(); c.moveTo(x - 22, 96); c.lineTo(x + 22, 96); c.lineTo(x + 170, 520); c.lineTo(x - 170, 520); c.fill(); cut(c, P(`M${x - 24} 62 h48 l9 36 h-66Z`), '#1c1614', null, 4); c.fillStyle = '#ffe9a3'; c.fillRect(x - 26, 94, 52, 6); }
  });
  const mid = sheet(1600, 720, (c) => {
    // The painted Switzerland, with its plywood edge and props showing.
    const B = P('M360 508 L360 150 Q560 118 800 132 Q1040 118 1230 152 L1230 508Z');
    c.strokeStyle = '#6a4322'; c.lineWidth = 16; c.lineCap = 'butt'; for (const [a, b] of [[350, 270], [1240, 1330]]) { c.beginPath(); c.moveTo(a, 190); c.lineTo(b, 510); c.stroke(); }
    cut(c, B, '#f58aa7', '#c98a4a', 9, 12, 0); c.save(); c.clip(B); const g = c.createLinearGradient(0, 130, 0, 508); g.addColorStop(0, '#e8256f'); g.addColorStop(.6, '#f7a43b'); g.addColorStop(1, '#ffd977'); c.globalAlpha = .93; c.fillStyle = g; c.fillRect(372, 0, 1240, 508); c.globalAlpha = 1; daub(c, 340, 120, 900, 260, ['#ff6f9c', '#ffd15a', '#c4185a', '#fff1cf'], 150);
    c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(980, 260, 62, 0, TAU); c.fill(); c.strokeStyle = '#ffe07a'; c.lineWidth = 8; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; c.beginPath(); c.moveTo(980 + Math.cos(a) * 74, 260 + Math.sin(a) * 74); c.lineTo(980 + Math.cos(a) * 104, 260 + Math.sin(a) * 104); c.stroke(); }
    cut(c, P('M330 520 L560 210 L680 370 L800 250 L980 440 L1090 340 L1260 520Z'), '#3b6ea8', '#274d80', 6); cut(c, P('M560 210 L496 296 L530 284 L552 312 L584 280 L616 292Z'), '#fff8ea', '#c9dbe8', 4); cut(c, P('M800 250 L740 307 L772 300 L798 328 L824 300 L852 306Z'), '#fff8ea', '#c9dbe8', 4); cut(c, P('M1090 340 L1052 374 L1084 370 L1104 386 L1126 372Z'), '#fff8ea', '#c9dbe8', 4);
    cut(c, P('M330 520 Q520 420 760 460 Q1000 420 1260 480 L1260 520Z'), '#2f9a4d', '#1c6b34', 6); for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? C.pink : '#fff1cf'; c.beginPath(); c.arc(380 + rr() * 830, 474 + rr() * 28, 5, 0, TAU); c.fill(); }
    c.restore(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(B); c.fillStyle = 'rgba(43,18,15,.75)'; c.font = '24px ' + FONT; c.fillText('SWITZERLAND (REUSE FROM LAST FILM)', 392, 186);
    // Tea stall
    box(c, 40, 330, 210, 180, '#1b7f86', '#0f555b'); cut(c, P('M20 330 L52 262 H238 L270 330Z'), C.haldi, null, 6); for (let i = 0; i < 4; i++) { c.fillStyle = C.red; c.fill(P(`M${72 + i * 50} 262 h25 l${5 + i * 3} 68 h-${30}Z`)); } c.lineWidth = 6; c.stroke(P('M20 330 L52 262 H238 L270 330Z')); sign(c, 'CHAI', 145, 372, 50, C.cream); box(c, 28, 408, 236, 20, '#8a5a2b', null, 5); for (const x of [60, 92, 124]) box(c, x, 386, 18, 22, '#fff4dc', null, 3); cut(c, P('M176 408 v-30 q22 -20 44 0 v30Z'), '#b9c2c6', '#7f8a90', 4);
    // Camera crane
    c.strokeStyle = INK; c.lineWidth = 17; c.lineCap = 'round'; c.beginPath(); c.moveTo(1470, 505); c.lineTo(1470, 330); c.lineTo(1330, 190); c.stroke(); c.strokeStyle = C.haldi; c.lineWidth = 9; c.stroke(); box(c, 1420, 470, 110, 36, '#2c2422', null); box(c, 1278, 158, 78, 52, '#2c2422', '#120c0b'); cut(c, P('M1278 170 l-32 -10 v46 l32 -10Z'), '#4b4440', null, 5); for (const x of [1300, 1338]) cut(c, ell(x, 146, 19, 19), '#4b4440', null, 5);
  });
  const floor = sheet(1600, 220, (c) => { c.fillStyle = '#a4502c'; c.fillRect(0, 0, 1600, 220); daub(c, -100, 0, 1700, 220, ['#c56a35', '#7f371c', '#d98a4a', '#8f4223'], 260, 190); c.strokeStyle = 'rgba(43,18,15,.5)'; c.lineWidth = 4; for (let y = 0, h = 16; y < 220; y += h, h *= 1.45) { c.beginPath(); c.moveTo(0, y); c.lineTo(1600, y); c.stroke(); } c.lineWidth = 11; c.strokeStyle = C.cream; for (const x of [620, 980]) { c.beginPath(); c.moveTo(x - 26, 108); c.lineTo(x + 26, 128); c.moveTo(x + 26, 108); c.lineTo(x - 26, 128); c.stroke(); } c.strokeStyle = '#1c1211'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 60); c.bezierCurveTo(300, 110, 420, 10, 700, 50); c.bezierCurveTo(1000, 92, 1200, 14, 1600, 66); c.stroke(); });
  return { far, mid, floor };
}
function buildTalkies() {
  const far = sheet(1600, 720, (c) => { c.fillStyle = '#4a0f22'; c.fillRect(0, 0, 1600, 720); daub(c, -60, 0, 1660, 520, ['#6b1426', '#2f0815', '#811b33'], 240); });
  const mid = sheet(1600, 720, (c) => {
    for (const x of [0, 1210]) { for (let i = 0; i < 8; i++) { const X = x + i * 50; cut(c, P(`M${X} 60 q26 220 0 450 h50 q-24 -220 0 -450Z`), i % 2 ? '#c21f3f' : '#a3152f', '#7a0e22', 4, 7, 0); } }
    cut(c, P('M330 500 L330 130 Q800 20 1270 130 L1270 500 L1214 500 L1214 176 Q800 92 386 176 L386 500Z'), C.haldi, '#b77a0c', 7); for (let i = 0; i < 31; i++) { const k = i / 30, x = 358 + k * 884, y = 154 - Math.sin(k * Math.PI) * 74; c.fillStyle = '#fff8d8'; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); }
    for (const x of [60, 1440]) { cut(c, P(`M${x} 250 q50 -34 100 0 l-16 46 h-68Z`), '#f6d27a', '#b77a0c', 5); c.fillStyle = 'rgba(255,220,140,.18)'; c.beginPath(); c.arc(x + 50, 240, 110, 0, TAU); c.fill(); }
  });
  const floor = sheet(1600, 220, (c) => { c.fillStyle = '#7b3f22'; c.fillRect(0, 0, 1600, 220); daub(c, -100, 0, 1700, 220, ['#9a5a30', '#5c2a15', '#b87a45', '#6b3219'], 240, 190); c.strokeStyle = 'rgba(43,18,15,.55)'; c.lineWidth = 4; for (let i = -14; i < 15; i++) { c.beginPath(); c.moveTo(800 + i * 62, 0); c.lineTo(800 + i * 128, 220); c.stroke(); } c.fillStyle = C.haldi; c.fillRect(0, 0, 1600, 8); box(c, 620, 5, 360, 48, C.green, '#083b2d', 5); sign(c, 'SAPNA TALKIES', 800, 30, 36, C.cream); });
  const crowd = sheet(1700, 120, (c) => { let i = 0; for (let x = 10; x < 1690; x += 58, i++) { const h = 36 + (i * 37 % 23); c.fillStyle = i % 3 ? '#1b0710' : '#260b17'; c.beginPath(); c.ellipse(x + 20, 120 - h, 21, 24, 0, 0, TAU); c.fill(); c.fillRect(x - 8, 120 - h + 18, 58, 90); if (i % 7 === 3) { c.beginPath(); c.arc(x + 4, 100 - h, 11, 0, TAU); c.fill(); } if (i % 6 === 1) { c.lineWidth = 11; c.strokeStyle = c.fillStyle; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 42, 124 - h); c.lineTo(x + 40, 92 - h); c.stroke(); } if (i === 13) { c.fillStyle = '#bfe9ff'; c.fillRect(x + 36, 112 - h, 11, 19); c.fillStyle = 'rgba(191,233,255,.25)'; c.beginPath(); c.arc(x + 32, 118 - h, 26, 0, TAU); c.fill(); } } });
  return { far, mid, floor, crowd };
}
const built = {}; const stage = (id) => { if (!built[id]) { const w = LINE; LINE = .7; built[id] = id === 'talkies' ? buildTalkies() : buildSet(); LINE = w; } return built[id]; };

function backdrop(c, id, cam, vw, t, s) {
  const S = stage(id); c.drawImage(S.far, -cam * .55, 0);
  if (id === 'talkies') {
    // The film on the screen: a countdown that never reaches the film.
    const x = 386 - cam * .85, jam = s && s.jam; c.save(); c.beginPath(); c.rect(x, 128, 830, 372); c.clip(); c.fillStyle = jam ? '#e9c58a' : '#d9d2bd'; c.fillRect(x, 90, 830, 410); const cx = x + 414, cy = 312, n = jam ? 3 : 5 - Math.floor(t / 60) % 5, a = jam ? 2 : (t % 60) / 60 * TAU;
    c.fillStyle = 'rgba(60,45,40,.22)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 520, -Math.PI / 2, -Math.PI / 2 + a); c.fill(); c.strokeStyle = 'rgba(43,18,15,.6)'; c.lineWidth = 5; for (const r of [110, 132]) { c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); } c.beginPath(); c.moveTo(x, cy); c.lineTo(x + 830, cy); c.moveTo(cx, 90); c.lineTo(cx, 500); c.stroke(); c.fillStyle = 'rgba(43,18,15,.75)'; c.font = '150px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, cx, cy + 6);
    if (jam) { c.fillStyle = 'rgba(120,50,10,.75)'; c.beginPath(); c.ellipse(cx + 190, cy - 50, 90 + Math.sin(t * .1) * 8, 70, .3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,240,190,.9)'; c.beginPath(); c.ellipse(cx + 190, cy - 50, 58, 42, .3, 0, TAU); c.fill(); }
    c.restore();
  }
  c.drawImage(S.mid, -cam * .85, 0); c.drawImage(S.floor, -cam, FLOOR);
}
function foreground(c, id, cam, vw, t, cheer) {
  if (id === 'talkies') { const S = stage(id); c.drawImage(S.crowd, -50 - cam * 1.05 + 20, 640 + Math.sin(t * .06) * 3 - cheer * Math.abs(Math.sin(t * .35)) * 16); }
  else { const k = t % 900; if (k < 260) { const d = Math.sin(k / 260 * Math.PI) * 120; c.save(); c.translate(vw * .7, d - 130); c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.moveTo(150, -60); c.lineTo(0, 60); c.stroke(); cut(c, ell(-6, 72, 42, 21, -.3), '#6d6a72', '#3f3c45', 5); c.restore(); } }
}

/* ---------- Supers ---------- */
function cineBack(c, s, cam, vw) {
  const k = s.cine; if (!k) return; const a = s.a[k.a], p = k.t / k.imp;
  if (a.id === 'kobbari') { const z = clamp(k.t / 14, 0, 1); c.globalAlpha = z * .8; c.fillStyle = '#c9a06a'; c.fillRect(0, 0, vw, 720); c.globalAlpha = 1; const S = sprites(); for (let i = 0; i < 6; i++) { const X = k.x - cam - 480 + i * 170, lean = k.t > k.imp ? .3 : 0; c.save(); c.translate(X + 200, 660); c.rotate((i - 2.5) * .03 + lean * (i % 2 ? 1 : -1) * .3); c.globalAlpha = z; c.drawImage(S.palm, -210, -560 + (1 - z) * 400); c.restore(); } c.fillStyle = '#8a5a2b'; c.fillRect(0, 648, vw, 80); }
  else { c.fillStyle = `rgba(20,6,14,${.5 * clamp(k.t / 14, 0, 1)})`; c.fillRect(0, 0, vw, 720); }
  if (EX[a.id] && EX[a.id].cineBack) EX[a.id].cineBack(c, k, a, a.x - cam, k.x - cam, p);
  if (a.id === 'seenu') jeeps(c, s, cam, p, true);
  if (a.id === 'cape') { // The curtain grows until it is bigger than the stage.
    const q = clamp(p / .45, 0, 1), x = a.x - cam, y = GROUND - 190, n = 9, top = [], bot = []; for (let i = 0; i <= n; i++) { const u = i / n, X = x - a.face * (20 + u * 1150 * q), w = Math.sin(k.t * .16 - i * .8); top.push([X, y - 30 - u * 250 * q + w * 26 * u]); bot.push([X, y + 50 + u * 190 * q + w * 34 * u]); } curtain(c, top, bot, 1);
  }
  if (a.id === 'sher') {
    // The throne slides in from nowhere. The crew bows, and the chandelier falls on whoever does not.
    const S = sprites(), q = clamp((p - .04) / .22, 0, 1), dir = a.face, X = a.x - cam - dir * 10 - dir * (1 - q * (2 - q)) * 900, bow = clamp((p - .38) / .22, 0, 1);
    for (let i = 0; i < 7; i++) { const x = a.x - cam + dir * (i < 2 ? -250 + i * 105 : 20 + i * 88), to = x < a.x - cam ? 1 : -1, z = clamp((p - .1 - i * .02) / .15, 0, 1); c.save(); c.translate(x, GROUND - 14 + (1 - z) * 260); c.scale(to, 1); c.rotate(bow * .95 + Math.sin(k.t * .1 + i) * .03); c.drawImage(S.spot[2], -50, -196); c.restore(); }
    c.save(); c.translate(X, GROUND + 6); c.drawImage(S.throne, -130, -334); c.restore();
  }
}
function jeeps(c, s, cam, p, up) {
  const S = sprites(), k = s.cine;
  for (let i = 0; i < 6; i++) { const d = i * .035, u = clamp((p - .2 - d) / .32, 0, 1), dn = clamp((p - .72 - d * .7) / .28, 0, 1); if (up ? dn > 0 : dn <= 0) continue; const X = k.x - cam + (i - 2.5) * 92, h = up ? Math.sin(u * Math.PI / 2) * 760 : (1 - dn * dn) * 760; c.save(); c.translate(X, GROUND - h + (up ? (1 - u) * 180 : 0)); c.rotate((up ? u * 5 : 5 + dn * 1.4) * (i % 2 ? 1 : -1)); c.scale(.85, .85); c.drawImage(i % 2 ? S.jeep : S.jeep2, -130, -110); c.restore(); }
}
function cineFront(c, s, cam) {
  const k = s.cine, a = s.a[k.a], S = sprites(), p = k.t / k.imp, dir = a.face, vx = k.x - cam;
  if (EX[a.id]) { EX[a.id].cineFront(c, k, a, a.x - cam, vx, p); return; }
  if (a.id === 'prem') { const run = vx + dir * ((p - 1) * 1250); for (let i = 49; i >= 0; i--) { const row = i % 5, x = run - dir * (Math.floor(i / 5) * 62 + row * 17) + dir * 60, y = GROUND + 34 - (4 - row) * 17 + Math.sin(k.t * .4 + i) * 6; if (x < -110 || x > 1700) continue; c.save(); c.translate(x, y); c.scale(dir, 1); c.drawImage(S.fiddle[i % 4], -48, -146); c.restore(); } for (let i = 0; i < 9; i++) sign(c, i % 2 ? '♪' : '♫', vx - dir * 260 + ((i * 137 + k.t * 3) % 620) - 200, 300 - ((k.t * 2 + i * 70) % 230), 46, i % 2 ? C.haldi : C.pink); }
  else if (a.id === 'seeti') { const run = vx + dir * ((p - 1) * 1500 + (p > .55 ? 0 : 0)); if (p > .42) { const wall = vx - dir * 520, q = clamp((p - .42) / .5, 0, 1); for (let i = 0; i < 26; i++) { const an = i * 2.4, sp = 90 + (i * 53) % 190; c.save(); c.translate(wall + Math.cos(an) * sp * q * 1.7 + dir * q * 230, 440 + Math.sin(an) * sp * q - 160 * q + 420 * q * q); c.rotate(an + q * 7); cut(c, P('M-22 -11 h44 v22 h-44Z'), i % 2 ? '#c4552f' : '#a53f20', null, 3.5); c.restore(); } c.save(); c.translate(run + dir * 20, GROUND + 22 + Math.sin(k.t) * 3); c.scale(dir * 1.65, 1.65); c.drawImage(S.police, -130, -146); c.scale(dir, 1); c.fillStyle = INK; c.font = '14px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LATE POLICE', 0, -59); c.restore(); if (k.t % 12 < 6) { c.fillStyle = 'rgba(232,37,60,.16)'; c.fillRect(0, 0, 1700, 720); } } }
  else if (a.id === 'seenu') { jeeps(c, s, cam, p, false); if (p > .94) boom(c, vx, GROUND - 60, clamp((p - .94) / .5, 0, 1)); }
  else if (a.id === 'cape') whirl(c, s, cam, p);
  else if (a.id === 'sher') { const q = clamp((p - .72) / .28, 0, 1), w = p < .72 ? Math.sin(k.t * .5) * clamp((p - .5) / .2, 0, 1) * .12 : 0, y = k.t >= k.imp ? GROUND - 170 : -300 + clamp((p - .3) / .15, 0, 1) * 170 + q * q * (GROUND + 128 - 170); if (k.t < k.imp + 24) { c.save(); c.translate(vx, y); c.rotate(w); c.drawImage(S.lamp, -150, 0); c.restore(); } }
  else for (let i = 0; i < 34; i++) { const st = .3 + (i * 37 % 34) / 34 * .75, q = (p - st) / .24; if (q < 0 || q > 1) continue; coco(c, vx + ((i * 71) % 260) - 130, -40 + q * q * 640, 1 + (i % 3) * .35, q * 6 + i); }
}
// A storm made of curtain, chai and one jeep.
function whirl(c, s, cam, p) {
  const k = s.cine, a = s.a[k.a], S = sprites(), q = clamp((p - .3) / .6, 0, 1), out = clamp((k.t - k.imp) / 26, 0, 1); if (q <= 0 || out >= 1) return;
  const e = q * q * (3 - 2 * q), X = lerp(a.x - cam + a.face * 40, k.x - cam, e), big = .35 + .65 * q; c.save(); c.globalAlpha = 1 - out;
  const thing = (i) => { const an = k.t * .17 + i * 1.05, h = 70 + (i * 83) % 330, r = (60 + h * .42) * big; c.save(); c.translate(X + Math.cos(an) * r, GROUND - h * big); c.rotate(k.t * .12 + i);
    if (i === 0) { c.scale(.6, .6); c.drawImage(S.jeep, -130, -110); } else if (i % 3 === 1) { cut(c, P('M-11 -14 h22 l-4 30 h-14Z'), '#fff', '#c9b08a', 3); c.fillStyle = '#9a5a2c'; c.fillRect(-8, -11, 16, 6); } else if (i % 3 === 2) coco(c, 0, 0, 1.1, 0); else cut(c, P('M-20 8 h36 q8 -6 -2 -12 q-10 0 -14 -8 h-20Z'), C.red, '#8c1019', 4); c.restore(); };
  for (let i = 0; i < 7; i++) if (Math.sin(k.t * .17 + i * 1.05) < 0) thing(i);
  for (let i = 0; i < 9; i++) { const u = i / 8, y = GROUND + 8 - u * 420 * big, w = (34 + u * 150) * big, x = X + Math.sin(k.t * .2 + u * 4) * 20 * u, h = 15 + u * 13; cut(c, ell(x, y, w, h, Math.sin(k.t * .15 + i) * .1), i % 2 ? C.haldi : CLOTH[0], i % 2 ? '#c57f0c' : CLOTH[1], 4.5); if (!(i % 2)) for (let j = 0; j < 3; j++) { const v = Math.sin(k.t * .22 + i + j * 2.1); bloom(c, x + v * w * .8, y + h * .3, 7 + u * 3); } }
  for (let i = 0; i < 7; i++) if (Math.sin(k.t * .17 + i * 1.05) >= 0) thing(i);
  c.restore();
}
function boom(c, x, y, q) { c.save(); c.translate(x, y); c.globalAlpha = 1 - q; for (const [r, col] of [[260, C.red], [190, C.haldi], [110, '#fff8d8']]) { const p = new Path2D(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, d = r * (.35 + q) * (i % 2 ? .62 : 1); p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } p.closePath(); cut(c, p, col, null, 5); } c.restore(); }
function burst(c, x, y, r, col, rot) { const p = new Path2D(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + rot, d = i % 2 ? r * .5 : r * (.85 + (i * 7 % 5) * .07); p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } p.closePath(); cut(c, p, col, null, 5); }

const face = (id, w, h, mood = 'n', zoom = 1) => sheet(w, h, (c) => { c.translate(w / 2 - 6 * zoom, h * .97); c.scale(zoom, zoom); c.lineJoin = 'round'; HEAD[id](c, mood, 20); });
globalThis.Art = { lit, limb, EX, HEAD, TORSO, SPEC, R, TAU, clamp, lerp, ell, eyes, mouth, nose, C, INK, FONT, FLOOR, GROUND, POSE, LOOK, puppet, makeAnim, animate, sign, backdrop, foreground, cineBack, cineFront, boom, burst, rose, coco, locket, curtain, cut, P, sheet, sprites, stage, face, taunt, daub };
})();
