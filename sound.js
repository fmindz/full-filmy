'use strict';
/* Every sound is made in code, except the clips in voice.js; the music is in music.js. Off until the player turns it on. */
(() => {
let ac = null, out, mus, bed, low = false, noise, on = false, song = null, talk = null, wait = null, ready = Promise.resolve(); const lines = {};
function boot() {
  if (ac) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; lim.connect(ac.destination); out = ac.createGain(); out.gain.value = .55; out.connect(lim); mus = ac.createGain(); mus.gain.value = .3; bed = ac.createGain(); mus.connect(bed); bed.connect(lim);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ready = Promise.all(Object.entries(globalThis.Voice || {}).map(([id, b64]) => ac.decodeAudioData(Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0)).buffer).then((b) => { lines[id] = b; }, () => { /* no voice, the caption still shows */ })));
}
function tone(f, f2, len, vol, type = 'sine', at = 0, to = out, cut = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); let n = o; if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); n = q; } n.connect(g); g.connect(to); o.start(t); o.stop(t + len + .03); return o; }
function hiss(f, f2, len, vol, q = 1, type = 'bandpass', at = 0, to = out) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random() * .5, len + .02); }
const FX = {
  hit(p = 1) { hiss(1800, 300, .09 + p * .03, .5, .7); tone(190 + p * 20, 48, .13 + p * .05, .7); if (p > 1) { hiss(500, 90, .3, .5, .5, 'lowpass'); } },
  block() { tone(420, 210, .07, .35, 'triangle'); hiss(2400, 1200, .05, .25); }, swing() { hiss(500, 1700, .11, .16, 1.6); }, jump() { tone(220, 420, .1, .12, 'triangle'); }, land() { tone(110, 50, .1, .4); hiss(300, 100, .12, .3, .6, 'lowpass'); },
  whistle() { for (let i = 0; i < 9; i++) tone(i & 1 ? 2350 : 2550, i & 1 ? 2550 : 2350, .05, .13, 'square', i * .04, out, 3800); }, clap() { for (let i = 0; i < 26; i++) hiss(1300 + Math.random() * 900, 900, .04, .12 * Math.random() + .04, 1.2, 'bandpass', Math.random() * .9); },
  board() { hiss(2600, 1500, .04, .8, .8); tone(900, 500, .04, .4, 'square'); }, pop() { tone(300, 90, .12, .5, 'triangle'); hiss(900, 300, .1, .3); }, violin() { [659, 784, 740, 988].forEach((f, i) => { tone(f, f * 1.01, .3, .11, 'sawtooth', i * .17, out, 2600); tone(f * 1.006, f, .3, .08, 'sawtooth', i * .17, out, 2600); }); }, siren() { for (let i = 0; i < 5; i++) tone(i & 1 ? 620 : 830, i & 1 ? 830 : 620, .3, .1, 'triangle', i * .3); }, thunder() { hiss(260, 50, 1.3, .8, .4, 'lowpass'); tone(80, 30, 1, .4); }, tick() { tone(700, 700, .04, .15, 'triangle'); }, ready() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .12, .13, 'triangle', i * .06)); }, slow() { tone(320, 60, .9, .22, 'sawtooth', 0, out, 900); },
  // The set breaking: planks, bulbs.
  crack() { for (let i = 0; i < 4; i++) hiss(1500 - i * 260, 420, .035 + i * .012, .34 - i * .05, 2.2, 'bandpass', i * .028); tone(150, 55, .16, .35, 'triangle'); }, glass() { for (let i = 0; i < 9; i++) { const f = 2600 + Math.random() * 3400; tone(f, f * .97, .09 + Math.random() * .16, .05, 'sine', .02 + i * .03 * Math.random() * 2); } hiss(6200, 4200, .12, .16, .9, 'highpass'); },
  roar() { tone(150, 62, .7, .4, 'sawtooth', 0, out, 700); tone(97, 48, .75, .35, 'square', .02, out, 420); hiss(700, 180, .6, .35, .7); }, throne() { [98, 98, 131, 147, 196].forEach((f, i) => { tone(f, f, .42, .22, 'sawtooth', i * .2, out, 1100); tone(f * 1.5, f * 1.5, .42, .1, 'sawtooth', i * .2, out, 1300); }); tone(80, 45, .5, .6, 'sine', 1); },
  // The super of Sher Seth and Cape Kumar. The biggest hit lands with the blow: 1.97 s in, or .87 s for the short repeat, which skips the start.
  drop(quick) { const b = lines.drop; if (!b) return FX.throne(); const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime, skip = quick ? 1.1 : 0; s.buffer = b; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1.5, t + .01); s.connect(g); g.connect(out); mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.02, t, .03); mus.gain.setTargetAtTime(.3, t + b.duration - skip - .5, .2); s.start(t, skip); },
  boing() { for (let i = 0; i < 4; i++) tone(180 + i * 40, 520 - i * 60, .13, .3 - i * .06, 'triangle', i * .09); }, whoosh() { for (let i = 0; i < 3; i++) hiss(400, 1500, .16, .22, 1.4, 'bandpass', i * .1); }, haha() { for (let i = 0; i < 4; i++) { tone(330 - i * 22, 210 - i * 14, .1, .3, 'sawtooth', i * .12, out, 1300); hiss(900, 500, .07, .12, 2, 'bandpass', i * .12); } },
  // One voice at a time. The music dips under it. now: this line replaces the one being spoken; otherwise another speaker's line waits its turn.
  voice(id, now) {
    const b = lines[id]; if (!b) return; if (talk && !now) { if (talk.id !== id) wait = id; return; } if (talk) { talk.onended = null; talk.stop(); } wait = null;
    const s = talk = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.id = id; s.buffer = b; g.gain.value = 1.7; s.connect(g); g.connect(out); mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.1, t, .04); mus.gain.setTargetAtTime(.3, t + b.duration, .15); s.onended = () => { talk = null; if (wait && ac.currentTime - t < 4.5) FX.voice(wait); wait = null; }; s.start(t);
  },
  sting(id) { const own = { prem: () => FX.violin(), seeti: () => { FX.whistle(); }, seenu: () => { [98, 98, 147].forEach((f, i) => tone(f, f, .5, .28, 'sawtooth', i * .28, out, 800)); }, kobbari: () => { FX.thunder(); [294, 311, 294].forEach((f, i) => tone(f, f, .5, .1, 'triangle', i * .3)); }, sher: () => { if (lines.sher) FX.voice('sher'); else { FX.roar(); FX.throne(); } }, cape: () => { if (lines.cape) FX.voice('cape'); else { hiss(300, 1500, .7, .4, 1.2); FX.siren(); } } }[id]; if (own) own(); else if (lines[id]) FX.voice(id); else FX.throne(); },
};
// The loops are in music.js. A loop that is still being made starts when it is ready, if the fight still wants it.
let loop = null;
function tune() {
  if (loop) { loop.stop(); loop.disconnect(); loop = null; } const want = song; if (!ac || !on || !want) return;
  Score(want).then((b) => { if (song !== want || !on || loop) return; loop = ac.createBufferSource(); loop.buffer = b; loop.loop = true; loop.connect(mus); loop.start(); }, () => { /* no music, the fight goes on */ });
}
globalThis.Snd = {
  play(n, ...a) { if (on && ac && ac.state === 'running') FX[n](...a); },
  music(s) { song = s; tune(); }, get on() { return on; },
  set(v) { on = v; if (v) { boot(); if (ac) ac.resume(); if (!loop) tune(); } else if (ac) ac.suspend(); },
  // Resolves when the clips can play. Never waits longer than .8 s.
  ready() { return ac && on ? Promise.race([Promise.all([ready, ac.resume()]), new Promise((r) => setTimeout(r, 800))]) : Promise.resolve(); },
  // The music steps back while a friend is talking.
  duck(v) { if (!ac || v === low) return; low = v; bed.gain.setTargetAtTime(v ? .3 : 1, ac.currentTime, .12); },
  hush(v) { if (ac && on) v ? ac.suspend() : ac.resume(); },
};
})();
