'use strict';
/* The background music, written for this game: no film tune. Each stage has a 16-bar loop, played by code into one buffer, once.
   set: a bhangra shuffle, plucked tumbi, brass and a crowd. talkies: fast street drums and a reed pipe. */
(() => {
const RATE = 32000, TAIL = 1.5;
// Steps per bar: 12 = shuffle (4 beats of 3), 16 = straight. Notes are semitones above the root, '.' = rest, '-' = hold the note before.
const T = {
  set: {
    bpm: 112, steps: 12, root: 196, bass: [0, 0, -2, 0, 0, 0, 3, -2, -4, -4, -2, -2, 0, 0, 3, -2],
    low: ['x....xx....x', 'x....xx..x.x'], high: ['x.xx.x..xx.x', 'x.xx.x..xxxx'], fill: 'x.xxxxx.xxxx', clap: '...x.....x..',
    pluck: ['0 . 0 3 . 0 5 . 3 0 . -2', '0 . 0 3 . 5 7 . 5 3 . 0'],
    lead: ['7 - - 7 . 5 3 - 5 7 - -', '10 - 7 5 - 3 5 - - - . .', '8 - - 8 . 7 5 - 7 8 - -', '10 - 8 7 - 5 7 - - - . .'],
    late: ['12 - - 12 . 10 7 - 10 12 - -', '15 - 12 10 - 7 12 - - - . .', '8 - 7 8 - 10 12 - 10 8 - -', '10 - 8 7 - 5 7 - - 7 9 10'],
    stab: 'x.....x..x..', shout: [3, 7, 11, 15],
  },
  talkies: {
    bpm: 128, steps: 16, root: 165, bass: [0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 2, 0, -5, -5, -2, 0],
    low: ['x..x..x.x..x..x.', 'x..x..x.x.xx.xx.'], high: ['..xx.xx...xx.xxx', 'x.xx.xx.x.xx.xxx'], fill: 'x.xxx.xxx.xxxxxx', clap: '....x.......x...',
    pluck: ['0 . 7 . 6 . 3 . 2 . 3 . 0 . . .', '0 . 7 . 9 . 7 . 6 . 3 . 2 . 0 .'],
    lead: ['7 - - - 6 - 7 - 9 - 7 - 6 - 3 -', '2 - 3 - 6 - 3 - 2 - - - 0 - - -', '7 - - - 9 - 10 - 12 - - - 10 - 9 -', '7 - 6 - 3 - 2 - 0 - - - . . . .'],
    late: ['12 - - - 14 - 12 - 10 - 9 - 7 - - -', '9 - 10 - 9 - 7 - 6 - - - 3 - 2 -', '3 - 6 - 7 - 9 - 7 - 6 - 3 - 2 -', '0 - - - 0 - 2 - 0 - - - . . . .'],
    stab: 'x..x..x.........', shout: [7, 15],
  },
};
function play(c, S, bar) {
  const st = 60 / S.bpm * 4 / S.steps, bus = c.createGain(), hz = (n) => S.root * 2 ** (n / 12); bus.connect(c.destination);
  const nb = c.createBuffer(1, RATE, RATE), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const env = (t, vol, len, up = .004) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + up); g.gain.exponentialRampToValueAtTime(.0006, t + len); g.connect(bus); return g; };
  const osc = (type, f, t, len, to) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + len + .02); return o; };
  const pass = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const air = (t, len, vol, f, q, type = 'bandpass') => { const s = c.createBufferSource(); s.buffer = nb; s.connect(pass(type, f, q, env(t, vol, len, .002))); s.start(t, Math.random() * .6, len + .02); };
  // Drum skins: the bass side bends down after the blow; the stick side is a short dry crack.
  const low = (t, v) => { const o = osc('sine', 150, t, .34, env(t, .85 * v, .34)); o.frequency.exponentialRampToValueAtTime(62, t + .07); o.frequency.exponentialRampToValueAtTime(54, t + .3); air(t, .03, .3 * v, 900, .8); };
  const high = (t, v) => { const o = osc('triangle', 520, t, .08, env(t, .22 * v, .08, .002)); o.frequency.exponentialRampToValueAtTime(390, t + .06); air(t, .05, .3 * v, 2700, 1.4); };
  const clap = (t) => { for (const d of [0, .012, .026]) air(t + d, .09, .22, 1500, 1.1); };
  const shake = (t, v) => air(t, .04, .07 * v, 7000, .8, 'highpass');
  const bass = (t, n, len) => { const f = hz(n) / 2; const g = env(t, .3, len, .01); osc('sawtooth', f, t, len, pass('lowpass', 420, 2, g)); osc('sine', f, t, len, g); };
  const pluck = (t, n, v) => { const f = hz(n) * 2, g = env(t, .17 * v, .26, .002), q = pass('lowpass', 5200, 3, g); q.frequency.setValueAtTime(5200, t); q.frequency.exponentialRampToValueAtTime(700, t + .2); osc('sawtooth', f, t, .26, q); osc('square', f * 1.004, t, .26, q); };
  const brass = (t, chord, len) => { const g = env(t, .2, len, .02), q = pass('lowpass', 900, 1, g); q.frequency.setValueAtTime(700, t); q.frequency.linearRampToValueAtTime(2600, t + .05); q.frequency.exponentialRampToValueAtTime(800, t + len); for (const n of chord) for (const d of [.996, 1.005]) osc('sawtooth', hz(n) * d, t, len, q); };
  // Reed pipe: slides into each note from the one before, then shakes a little if the note is held.
  const reed = (t, n, from, len) => {
    const f = hz(n) * 2, g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.09, t + .02); g.gain.setValueAtTime(.08, t + len * .75); g.gain.linearRampToValueAtTime(.0001, t + len); g.connect(bus);
    const mix = pass('peaking', 1500, 1.2, g); mix.gain.value = 7; const top = pass('lowpass', 2900, .7, mix);
    for (const [type, d] of [['sawtooth', 1], ['square', 1.003]]) { const o = osc(type, hz(from) * 2 * d, t, len, top); o.frequency.exponentialRampToValueAtTime(f * d, t + .045); if (len > .3) { const w = c.createOscillator(), a = c.createGain(); w.frequency.value = 5.6; a.gain.setValueAtTime(0, t + .14); a.gain.linearRampToValueAtTime(f * .013, t + .3); w.connect(a); a.connect(o.frequency); w.start(t); w.stop(t + len); } }
  };
  // The crowd: rough voices through two mouth shapes, "hoi".
  const shout = (t) => { for (let i = 0; i < 6; i++) { const f = 150 + i * 23, at = t + Math.random() * .025, g = env(at, .13, .24, .02), a = pass('bandpass', 520, 4, g), b = pass('bandpass', 950, 5, g); b.frequency.linearRampToValueAtTime(1900, at + .18); const o = osc('sawtooth', f, at, .24, a); o.connect(b); o.frequency.linearRampToValueAtTime(f * .82, at + .22); } air(t, .16, .1, 1100, 1); };
  // Bars 1-4 drums and pluck, 5-8 tune, 9-12 brass and shouts with half the drums, 13-16 everything.
  {
    const part = bar >> 2, t0 = 0, last = bar % 4 === 3, root = S.bass[bar], thin = part === 2 && !last;
    const lo = S.low[last ? 1 : 0], hi = last ? S.fill : S.high[bar & 1], pk = S.pluck[bar & 1].split(' '), line = part === 1 ? S.lead : part === 3 ? S.late : null, notes = line && line[bar % 4].split(' ');
    for (let i = 0; i < S.steps; i++) {
      const t = t0 + i * st, beat = i % (S.steps / 4) === 0;
      if (lo[i] === 'x') low(t, i ? .82 : 1); if (hi[i] === 'x' && (!thin || beat)) high(t, beat ? 1 : .62); if (S.clap[i] === 'x' && part) clap(t); shake(t, beat ? 1 : .5);
      if (beat && !(thin && i)) bass(t, root, st * S.steps / 4 * .9);
      if (pk[i] !== '.' ) pluck(t, +pk[i], line || thin ? .5 : 1);
      if (S.stab[i] === 'x' && (part === 2 || (part === 3 && !i))) brass(t, [root, root + 7, root + 12, root + 19], i ? .32 : .5);
      if (notes && notes[i] !== '.' && notes[i] !== '-') { let k = i + 1; while (k < S.steps && notes[k] === '-') k++; let p = i - 1; while (p >= 0 && !/\d/.test(notes[p])) p--; reed(t, +notes[i], p < 0 ? +notes[i] - 2 : +notes[p], (k - i) * st * .97); }
    }
    if (S.shout.includes(bar)) { shout(t0 + (S.steps * .75) * st); if (part > 1) shout(t0 + S.steps * .5 * st); }
  }
}
const made = {};
// Resolves to one gapless loop. Each bar is played on its own (one long take is many times slower), and what rings past the end is laid over the start.
globalThis.Score = (id) => made[id] ||= (async () => {
  const S = T[id], secs = 60 / S.bpm * 64, n = Math.round(secs * RATE), len = n / 16, O = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = new Float32Array(n); let c;
  for (let bar = 0; bar < 16; bar++) {
    c = new O(1, Math.ceil(len + TAIL * RATE), RATE); play(c, S, bar); const at = Math.round(bar * len);
    const raw = await new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer.getChannelData(0)); const p = c.startRendering(); if (p) p.catch(no); });
    for (let i = 0; i < raw.length; i++) d[(at + i) % n] += raw[i];
  }
  let sum = 0; for (const v of d) sum += v * v; const k = .125 / Math.sqrt(sum / n); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * k); const b = c.createBuffer(1, n, RATE); b.getChannelData(0).set(d); return b;
})();
})();
