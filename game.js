'use strict';
/* The page around the fight: loop, controls, HUD, commentary, menus and the result poster. */
(() => {
const D = globalThis.FF, S = globalThis.Sim, A = globalThis.Art, Snd = globalThis.Snd, Y = globalThis.Daily, Real = globalThis.Real, I = S.I, C = A.C;
const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)];
const cv = $('g'), c = cv.getContext('2d', { alpha: false }), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pick = (a) => a[Math.floor(Math.random() * a.length)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- Saved choices ---------- */
let cfg = { sound: false, shake: true, fair: false, seen: false, losses: 0, asked: false, name: '' };
try { const v = JSON.parse(localStorage.getItem('fullfilmy') || '{}'); for (const k in cfg) if (typeof v[k] === typeof cfg[k]) cfg[k] = v[k]; } catch (e) { /* private mode */ }
if (!localStorageSet() && matchMedia('(prefers-reduced-motion:reduce)').matches) cfg.shake = false;
function localStorageSet() { try { return !!localStorage.getItem('fullfilmy'); } catch (e) { return false; } }
const store = () => { try { localStorage.setItem('fullfilmy', JSON.stringify(cfg)); } catch (e) { /* private mode */ } };
// The daily record has its own key, so a broken value can never harm the settings above.
let days = Y.read(null); try { days = Y.read(JSON.parse(localStorage.getItem('fullfilmy-daily') || 'null')); } catch (e) { /* private mode */ }
const today = () => Y.day(Date.now());
// Names travel in links, so only letters, digits and spaces survive.
const clean = (t) => [...String(t || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').replace(/ +/g, ' ').trim()].slice(0, 12).join('');
cfg.name = clean(cfg.name);
const LABEL = { sound: ['Sound: off', 'Sound: on'], shake: ['Screen shake: off', 'Screen shake: on'], fair: ['Stage surprises: on', 'Stage surprises: off'] };
const labels = () => all('[data-set]').forEach((b) => { b.textContent = LABEL[b.dataset.set][+cfg[b.dataset.set]]; });

/* ---------- View ---------- */
let vw = 1280, scale = 1, quality = Math.min(2, window.devicePixelRatio || 1), slowFrames = 0, plain = false; // plain: a slow phone loses the edge light first, then sharpness
function size() {
  const w = innerWidth, h = innerHeight; vw = clamp(720 * w / h, 960, 1600); const k = Math.min(w / vw, h / 720);
  cv.style.width = vw * k + 'px'; cv.style.height = 720 * k + 'px'; cv.width = Math.round(vw * k * quality); cv.height = Math.round(720 * k * quality); scale = cv.height / 720;
}
addEventListener('resize', size); size();

/* ---------- Match state ---------- */
let screen = 'title', sim = null, anims = [], cpu = null, setup = { mode: 'cpu', a: 'sher', b: 'seenu', stage: 'set', level: 'normal' }, paused = false, rival = null, daily = null;
let cam = 160, shake = 0, parts = [], pops = null, bubble = null, line = null, lineAt = -999, used = new Set(), cheer = 0, streak = [0, 0], demo = null, done = {}, hint = 0, overT = 0, stars = [], flashes = [];

const playing = () => screen === 'fight' || screen === 'ring';
function show(id) { screen = id; document.body.classList.toggle('film', id === 'fight' || id === 'over' || id === 'ring'); document.body.classList.toggle('ring', id === 'ring'); for (const s of ['title', 'pick', 'over', 'room']) $(s).hidden = s !== id; $('ib').hidden = !playing(); $('touch').hidden = !playing() || !touch; $('pad').querySelector('.c').textContent = id === 'ring' ? 'JUMP' : 'CUT!'; if (id === 'ring') for (const b of all('#pad .c, #pad .hint')) b.classList.remove('off', 'hint'); $('snack').hidden = true; $('hint').hidden = true; $('moves').hidden = !(id === 'fight' && setup.mode === 'practice'); }
function startMatch(o) {
  Object.assign(setup, o); const st = setup, first = st.mode === 'cpu' && !cfg.seen, ease = st.mode === 'cpu' && st.level === 'easy' && (first || cfg.losses >= 2);
  // After three lost takes at a daily villain, he hits half as hard. The page says so.
  const seed = (Math.random() * 4294967295) >>> 0, dua = daily && mercy();
  sim = S.create({ a: st.a, b: st.b, stage: st.stage, mode: st.mode, fair: cfg.fair, seed, twist: daily ? daily.twist : '', gentle: ease || dua ? 1 : 0, boost: first ? 1 : 0 });
  cpu = st.mode === 'cpu' ? CPU.make(1, st.level, seed ^ 77, ease) : null;
  anims = sim.a.map((f) => A.makeAnim(f.id)); parts = []; flashes = []; Real.reset(st.stage); pops = bubble = line = null; lineAt = -999; used = new Set(); streak = [0, 0]; done = {}; hint = first ? 1 : 0; overT = 0; cam = 800 - vw / 2; paused = false; $('pause').hidden = true; keys.clear(); padBits = stickBits = 0;
  if (st.mode === 'practice') moveList(); show('fight'); Snd.music(st.stage); handle(sim.ev); sim.ev = []; if (daily) { const w = D.TWISTS[daily.twist]; line = { text: `${w.name}! ${w.text}`, t: 0 }; }
}

/* ---------- Words on screen. Never more than two at once: one caption and one painted word. ---------- */
const pop = (text, x, y, size2, col, life = 38) => { bubble = null; pops = { text, x, y, size: size2, col, t: 0, life, rot: (Math.random() - .5) * .16 }; };
const say = (f, text, life = 100) => { pops = null; bubble = { f, text, t: 0, life }; };
function director(key, force) {
  if (setup.mode === 'practice' || (hint && !force)) return; if (!force && sim.f - lineAt < 480) return;
  const free = D.DIRECTOR[key].filter((l) => !used.has(l)); if (!free.length) return; const text = pick(free); used.add(text); line = { text, t: 0 }; lineAt = sim.f;
}
const human = (i) => i === 0 || setup.mode === 'duel';
function handle(ev) {
  for (const e of ev) { Real.on(e, sim); switch (e.type) {
    case 'round': if (sim.round === 1) { Snd.play('sting', sim.a[0].id); say(0, sim.a[0].d.entry, 74); } else pop(e.climax ? 'CLIMAX!' : 'ROUND ' + e.n, vw / 2, 300, 120, C.haldi, 75); break;
    case 'fight': pop('ACTION!', vw / 2, 300, 130, C.haldi, 44); Snd.play('board'); director('round'); break;
    case 'move': Snd.play('swing'); if (e.i === 0) tick(e.key); if (e.key === 'fP' && sim.a[e.i].id === 'seeti') setTimeout(() => Snd.play('whistle'), 150); if (e.key === 'fK' && sim.a[e.i].id === 'sher') setTimeout(() => Snd.play('roar'), 160); { const n = (sim.a[e.i].d.moves[e.key] || {}).snd; if (n) setTimeout(() => Snd.play(n), 160); } break;
    case 'jump': Snd.play('jump'); break;
    case 'land': if (!e.soft) { Snd.play('land'); dust(sim.a[e.i].x, 0, 9); } else dust(sim.a[e.i].x, 0, 3); break;
    case 'hit': {
      sim.a[e.i].dazed = e.key === 'dP' && e.n === 1 && sim.a[e.by].id === 'sher';
      const heavy = e.key === 'S' ? 3 : e.dmg >= 75 || e.key === 'grab' ? 2 : 1; Snd.play('hit', heavy); shake = Math.max(shake, [0, 4, 9, 20][heavy]); cheer = 30 * heavy; if (heavy > 1) sparks(e.x, e.y, heavy * 4);
      streak[e.by] = 0; const by = sim.a[e.by];
      if (e.n >= 3) { pop(e.n + ' HITS!', onX(e.x - cam), 250, 74, '#fff'); director('combo'); } else if (heavy > 1 && e.key !== 'grab') pop(Math.random() < .3 ? pick(D.STAMPS) : pick(D.HITS[by.d.side]), onX(e.x - cam), 250, 70, heavy > 2 ? C.haldi : pick([C.haldi, '#ff7eac', '#fff']));
      if (e.i === 0 || setup.mode !== 'cpu') { const v = sim.a[e.i]; if (v.hp > 0 && v.hp < 200) director('low'); } if (hint === 1 && e.by === 0) hint = 2; break;
    }
    case 'first': director('first'); break;
    case 'block': Snd.play('block'); flashes.push({ x: e.x + sim.a[e.i].face * 34, y: 125, r: 26, t: 0, col: '#9fe4ff', rot: 0 }); if (hint === 2 && e.i === 0) hint = 3; break;
    case 'whiff': if (++streak[e.i] === 3 && human(e.i)) { director('whiff'); streak[e.i] = 0; } break;
    case 'idle': director('idle'); break;
    case 'taunt': tick('taunt'); if (sim.a[e.i].id === 'sher') { say(e.i, sim.a[e.i].d.entry, 100); Snd.play('voice', 'sher'); } if (A.EX[sim.a[e.i].id]) { say(e.i, sim.a[e.i].d.entry, 100); Snd.play('voice', sim.a[e.i].id); } if (sim.a[e.i].id === 'cape') { say(e.i, 'Ha ha ha ha!', 60); Snd.play('voice', 'capeLaugh'); } director('taunt'); break;
    case 'grab': say(1 - e.i, sim.a[e.i].d.throwLine, 40); Snd.play('swing'); break;
    case 'thrown': tick('grab', e.i); director('grab'); break;
    case 'tech': pop('NICE TRY!', vw / 2, 260, 64, '#9fe4ff'); Snd.play('block'); break;
    case 'super': say(e.i, sim.a[e.i].d.setup, 50); if (sim.a[e.i].supers === 1) Snd.play('voice', sim.a[e.i].id + 'Super', true); tick('S', e.i); Snd.play('board'); if (hint === 3 && e.i === 0) hint = 0; break;
    case 'cine': pop(sim.a[e.i].d.moves.S.name.toUpperCase(), vw / 2, 170, 104, C.haldi, 62); Snd.play({ prem: 'violin', seeti: 'siren', seenu: 'slow', kobbari: 'thunder', }[sim.a[e.i].id] || 'drop', e.len < 100); break;
    case 'throw': Snd.play('swing'); break; case 'deflect': Snd.play('pop'); pop(({ cape: 'PARDA!', gamcha: 'WAPAS LE!' }[sim.a[e.i].id] || 'SAANS!'), onX(sim.a[e.i].x - cam), 260, 60, '#a7dfe0'); break;
    case 'taav': Snd.play('ready'); pop('TAAV!', onX(sim.a[e.i].x - cam), 250, 60, C.haldi); break;
    case 'plant': Snd.play('pop'); break; case 'pop': Snd.play('pop'); sparks(e.x, e.y, 10, e.kind === 'coco' ? ['#7a4a22', '#fff8ea'] : [C.red, C.haldi]); break;
    case 'ready': if (human(e.i)) Snd.play('ready'); if (e.i === 0) director('ready'); if (hint && e.i === 0) hint = 3; break;
    case 'heal': pop('NARIYAL PAANI!', onX(sim.a[e.i].x - cam), 250, 54, '#9df0a8'); break; case 'popcorn': sparks(sim.a[e.i].x, 120, 18, ['#fff8ea', '#ffe07a']); break;
    case 'cut': pop('CUT!', vw / 2, 290, 200, '#fff', 40); Snd.play('board'); director('cut', true); break;
    case 'warn': director(e.stage === 'talkies' ? 'jam' : 'spot', true); break; case 'event': if (e.stage === 'talkies') Snd.play('slow'); break;
    case 'slip': Snd.play('pop'); sparks(e.x, 30, 24, ['#b5682c', '#fff4dc']); pop('CHAI GIR GAYI!', onX(e.x - cam), 250, 66, C.haldi); break;
    case 'ko': pop(e.perfect ? 'PERFECT TAKE!' : e.time ? 'SHIFT OVER!' : 'SCENE OVER!', vw / 2, 280, 116, C.haldi, 70); Snd.play('clap'); director(e.time ? 'time' : e.perfect ? 'perfect' : e.comeback ? 'comeback' : 'round', e.time || e.perfect || e.comeback); break;
    case 'interval': openSnacks(); break; case 'pick': Snd.play('tick'); if (setup.mode === 'duel') $('sready').textContent = sim.a.map((f, i) => `P${i + 1}: ${f.ready ? 'ready' : 'choosing'}`).join('   '); break;
    case 'over': overT = 1; break;
  } }
}
const dust = (x, y, n) => { for (let i = 0; i < n; i++) parts.push({ x, y: y + 4, vx: (Math.random() - .5) * 7, vy: Math.random() * 2.4, g: .05, r: 7 + Math.random() * 9, t: 0, life: 24, col: '#d8b28a', kind: 0 }); };
const sparks = (x, y, n, cols = [C.haldi, C.pink, '#fff8e0', '#8fe3ff']) => { for (let i = 0; i < n && parts.length < 170; i++) parts.push({ x, y, vx: (Math.random() - .5) * 15, vy: Math.random() * 10 - 2, g: .5, r: 4 + Math.random() * 6, t: 0, life: 34, col: pick(cols), kind: 1 + (i & 1) }); };

/* ---------- Controls ---------- */
const keys = new Set(); let padBits = 0, stickBits = 0, pulse = 0, touch = matchMedia('(pointer:coarse)').matches;
const MOVE = { KeyA: I.L, KeyD: I.R, KeyW: I.U, KeyS: I.D }, ARW = { ArrowLeft: I.L, ArrowRight: I.R, ArrowUp: I.U, ArrowDown: I.D };
const SOLO = { ...MOVE, ...ARW, KeyJ: I.P, KeyK: I.K, KeyU: I.B, KeyI: I.G, KeyL: I.S, KeyO: I.C, KeyT: I.T };
const ONE = { ...MOVE, KeyF: I.P, KeyG: I.K, KeyH: I.B, KeyR: I.G, KeyT: I.S, KeyY: I.C, KeyQ: I.T };
const TWO = { ...ARW, Numpad1: I.P, Numpad2: I.K, Numpad3: I.B, Numpad4: I.G, Numpad5: I.S, Numpad6: I.C, Numpad0: I.T, Comma: I.P, Period: I.K, Slash: I.B, Semicolon: I.G, Quote: I.S, KeyL: I.C, KeyP: I.T };
const bits = (map) => { let b = 0; for (const k of keys) b |= map[k] || 0; return b; };
const K = (s) => s.split(' ').map((k) => `<kbd>${k}</kbd>`).join('');
const HELP = { cpu: `Move ${K('A D')} or arrows, jump ${K('W')}, crouch ${K('S')} &nbsp; Punch ${K('J')} Kick ${K('K')} Block ${K('U')} Grab ${K('I')} Super ${K('L')} CUT! ${K('O')} Taunt ${K('T')}<br>Specials: towards + punch, towards + kick, down + punch`, duel: `P1: ${K('W A S D')} Punch ${K('F')} Kick ${K('G')} Block ${K('H')} Grab ${K('R')} Super ${K('T')} CUT! ${K('Y')} Taunt ${K('Q')}<br>P2: arrows, number pad ${K('1 2 3 4 5 6 0')} or ${K(', . / ; \' L P')} in the same order` };
HELP.practice = HELP.cpu;
HELP.ring = `Walk ${K('W A S D')} or arrows, jump ${K('O')}, run: the same side twice &nbsp; Punch ${K('J')} Kick ${K('K')} Block ${K('U')} Grab ${K('I')} Super ${K('L')} Taunt ${K('T')}<br>Specials: sideways + punch, sideways + kick, block + punch. Run into the ropes to bounce back harder.`;
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && playing()) { pause(!paused); return; }
  if (!playing() || paused || e.ctrlKey || e.metaKey || e.altKey) return;
  if (SOLO[e.code] || ONE[e.code] || TWO[e.code]) { e.preventDefault(); keys.add(e.code); fresh.add(e.code); }
});
addEventListener('keyup', (e) => keys.delete(e.code));
// A tap shorter than one frame still counts.
const fresh = new Set();
addEventListener('blur', () => { keys.clear(); padBits = stickBits = 0; if (screen === 'fight') pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'fight') pause(true); Snd.hush(document.hidden || paused); });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !touch) { touch = true; setTouch(); } }, true);
function setTouch() { document.body.classList.toggle('touch', touch); $('duelb').hidden = touch && !matchMedia('(any-pointer:fine)').matches; if (playing()) $('touch').hidden = !touch; }
{
  const st = $('stick'), base = $('base'), kn = $('knob'); let id = null;
  const mv = (e) => { const r = base.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2), m = Math.hypot(dx, dy), q = m > 1 ? 1 / m : 1; kn.style.transform = `translate(${dx * q * 38}px,${dy * q * 38}px)`; stickBits = m < .3 ? 0 : (dx / m > .38 ? I.R : dx / m < -.38 ? I.L : 0) | (dy / m > (screen === 'ring' ? .38 : .5) ? I.D : dy / m < (screen === 'ring' ? -.38 : -.55) ? I.U : 0); };
  st.addEventListener('pointerdown', (e) => { id = e.pointerId; try { st.setPointerCapture(id); } catch (x) { /* synthetic event */ } mv(e); }); st.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); });
  const up = (e) => { if (e.pointerId === id) { id = null; stickBits = 0; kn.style.transform = ''; } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(n, up);
  for (const b of all('#pad button')) { const bit = I[b.dataset.k]; b.addEventListener('pointerdown', (e) => { e.preventDefault(); padBits |= bit; pulse |= bit; b.classList.add('dn'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* synthetic event */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { padBits &= ~bit; b.classList.remove('dn'); }); }
  cv.addEventListener('pointerdown', (e) => { if (!playing()) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.height * 720, y = (e.clientY - r.top) / r.height * 720; if (x < 110 && y < 110) pulse |= I.T; });
}
function solo() { let b = bits(SOLO) | padBits | stickBits | pulse; for (const k of fresh) b |= SOLO[k] || 0; fresh.clear(); pulse = 0; return b; }
function inputs() {
  const add = (m) => { let b = 0; for (const k of fresh) b |= m[k] || 0; return b; };
  const a = setup.mode === 'duel' ? bits(ONE) | add(ONE) : bits(SOLO) | add(SOLO) | padBits | stickBits | pulse, b = setup.mode === 'duel' ? bits(TWO) | add(TWO) : cpu ? cpu(sim) : 0;
  fresh.clear(); pulse = 0; return [a, b];
}
function pause(v) { if (!playing() || (screen === 'fight' && sim.phase === 'over')) return; const ring = screen === 'ring'; paused = v; $('pause').hidden = !v; $('pkeys').innerHTML = ring ? (touch ? 'Stick walks, flick twice sideways to run. Specials: sideways + PUNCH, sideways + KICK, BLOCK + PUNCH.' : HELP.ring) + (Ring.online ? '<br>The others play on while this is open.' : '') : touch ? 'Stick moves. Flick twice to dash. Specials: towards + PUNCH, towards + KICK, down + PUNCH. Tap your portrait to taunt.' : HELP[setup.mode]; keys.clear(); Snd.hush(v && !(ring && Ring.online)); if (v) $('res').focus(); }

/* ---------- Rehearsal ---------- */
const LIST = [['P', 'Punch', 'J'], ['K', 'Kick', 'K'], ['sweep', 'Sweep', '↓ K'], ['grab', '', 'I'], ['fP', '', '→ J'], ['fK', '', '→ K'], ['dP', '', '↓ J'], ['S', '', 'L']];
function moveList() { const M = D.FIGHTERS[setup.a]; $('moves').replaceChildren(...LIST.map(([k, n, key]) => { const d = el('div', '', `${touch ? key.replace(/[JKIL]/, (x) => ({ J: 'PUNCH', K: 'KICK', I: 'GRAB', L: 'SUPER' })[x]) : key}   ${n || (k === 'grab' ? 'Grab: ' + M.throwName : M.moves[k].name)}`); d.dataset.m = k; return d; })); }
function tick(k, i = 0) { if (i !== 0 || setup.mode !== 'practice' || done[k]) return; done[k] = 1; const d = document.querySelector(`#moves [data-m="${k}"]`); if (d) d.classList.add('ok'); }

/* ---------- Loop ---------- */
let last = 0, acc = 0, tnow = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(100, now - last); last = now;
  if (playing() && !paused && dt > 24 && dt < 90) { if (++slowFrames > 90 && !plain) { plain = true; slowFrames = 0; } else if (slowFrames > 90 && quality > .8) { quality = Math.max(.75, quality * .8); slowFrames = 0; size(); } } else if (slowFrames > 0) slowFrames -= .5;
  acc += dt; let n = 0; while (acc >= 1000 / 60 && n < 6) { acc -= 1000 / 60; n++; update(); } if (n === 6) acc = 0; if (n) draw();
}
function update() {
  tnow++;
  if (screen === 'ring') Ring.tick(solo(), paused || (touch && innerHeight > innerWidth));
  else if (screen !== 'fight' && screen !== 'over') return;
  if ((paused || (touch && innerHeight > innerWidth)) && screen !== 'ring') return;
  if (screen === 'fight') {
    // The last blow plays at a third of the speed.
    if (sim.phase === 'ko' && sim.pt < 16 && tnow % 3 && cfg.shake) return;
    handle(S.step(sim, inputs())); sim.a.forEach((f, i) => A.animate(anims[i], sim, f));
    if (sim.phase === 'intro' && sim.round === 1 && sim.pt === 76 && setup.mode !== 'practice') { say(1, sim.a[1].d.entry, 74); Snd.play('sting', sim.a[1].id); }
    if (sim.phase === 'ko' && sim.pt === 72 && sim.last.w >= 0) { const w = sim.a[sim.last.w]; say(w.i, w.wins >= 2 || sim.climax ? w.d.win : w.d.name + '!', 95); }
    if (sim.phase === 'interval') { const b = $('bar').firstChild; b.style.width = 100 - sim.pt / 3 + '%'; } else if (!$('snack').hidden) $('snack').hidden = true;
    if (overT && ++overT > 20) finish();
    const mid = (sim.a[0].x + sim.a[1].x) / 2, want = clamp((sim.cine ? sim.cine.x * .6 + mid * .4 : mid) - vw / 2, 0, S.W - vw); cam += (want - cam) * .12; Real.tick(sim, vw, cam, cfg.shake, !!bubble); hud();
  }
  shake *= .86; if (cheer > 0) cheer--; if (line && ++line.t > 170) line = null; if (pops && ++pops.t > pops.life) pops = null; if (bubble && ++bubble.t > bubble.life) bubble = null;
  for (const p of parts) { p.t++; p.x += p.vx; p.y = Math.max(0, p.y + p.vy); p.vy -= p.g; p.vx *= .95; } parts = parts.filter((p) => p.t < p.life); for (const f of flashes) f.t++; flashes = flashes.filter((f) => f.t < 9);
}
function hud() {
  const me = sim.a[0]; if (touch) { const q = $('pad'); q.querySelector('.s').classList.toggle('on', me.taali >= 100); q.querySelector('.c').classList.toggle('off', me.cut || me.taali < 25); q.querySelector('.p').classList.toggle('hint', hint === 1); q.querySelector('.b_').classList.toggle('hint', hint === 2); }
  const on = hint > 0 && sim.phase === 'fight' && !(hint === 3 && me.taali < 100) && !sim.cine; $('hint').hidden = !on; if (on) { const t = touch ? ['', 'Tap PUNCH when you are close', 'Hold BLOCK when they attack', 'Taali is full. Tap SUPER!'] : ['', 'Get close and press J to punch', 'Hold U to block their attack', 'Taali is full. Press L for your super!']; if ($('hint').firstChild.textContent !== t[hint]) $('hint').firstChild.textContent = t[hint]; }
}

/* ---------- Drawing the match ---------- */
function person(f, an, x, y, k = 1, face = f.face) { c.save(); c.translate(x, y); c.scale(face * k * (an.o && an.o.flip ? -1 : 1), k); if (an.o) an.o.face = face; A.puppet(c, f.id, an.cur, an.o || { t: tnow }); c.restore(); }
// Where a fighter stands on screen this frame. A throw moves the caught one around.
function spot(s, i) {
  const f = s.a[i], t = s.f; let x = f.x - cam, face = f.face;
  if (s.thr && s.thr.a !== i) { const g = s.thr.t, a = s.a[s.thr.a]; if (g > 10 && a.id === 'prem') { const w = Math.min(1, (g - 10) / 34) * Math.PI * 4; x = a.x - cam + a.face * (104 + 20 * Math.sin(w)); if (Math.cos(w) < 0) face = -face; } else if (g > 10) x = a.x - cam + a.face * 108; }
  if (f.st === 'cine' && s.cine && s.cine.t < s.cine.imp) x += Math.sin(t * .9) * 2;
  if (s.cine && s.cine.a === i && f.id === 'seenu' && s.cine.t / s.cine.len > .25) x -= f.face * (s.cine.t - s.cine.len * .25) * .8;
  return { x, y: A.GROUND - f.y, face };
}
function lightUp(s, i, p) { const an = anims[i], o = an.o || { t: tnow }; o.face = p.face; o.wear = Real.wear(i); Real.light(i, s.a[i].id, an.cur, o, p.x + cam, p.face * (o.flip ? -1 : 1), Math.min(1.5, scale * 1.05), plain); }
function shadow(x, w) { c.fillStyle = 'rgba(43,18,15,.32)'; c.beginPath(); c.ellipse(x, A.GROUND + 4, w, 12, 0, 0, 7); c.fill(); }
function draw() {
  c.setTransform(scale, 0, 0, scale, 0, 0); c.lineJoin = c.lineCap = 'round';
  if (screen === 'title' || screen === 'pick' || screen === 'room') return drawTitle();
  if (screen === 'ring') { Ring.draw(c, scale, plain, tnow); return words(); }
  if (!sim) return; const s = sim, t = s.f, sh = cfg.shake ? shake : 0, V = Real.view(cfg.shake), at = [spot(s, 0), spot(s, 1)]; at.forEach((p, i) => lightUp(s, i, p));
  c.save(); c.translate(V.x + (Math.random() - .5) * sh, V.y + (Math.random() - .5) * sh); c.rotate(V.r); c.scale(V.z + Math.abs(V.r) * 1.6, V.z + Math.abs(V.r) * 1.6); c.translate(-V.x, -V.y);
  A.backdrop(c, s.stage, cam, vw, t, s); Real.behind(c, s, cam, vw, t); Real.floor(c, s, cam, vw, t); A.cineBack(c, s, cam, vw); s.a.forEach((f, i) => Real.shadow(c, i, f, at[i].x, f.big || 1));
  for (const tr of s.traps) { const x = tr.x - cam; shadow(x, 20); A.coco(c, x, A.GROUND - 9, .95, 0); A.cut(c, A.P(`M${x} ${A.GROUND - 24} q-16 -16 -22 -4 q12 0 22 4 q6 -20 22 -10 q-12 2 -22 10Z`), '#2f9a4d', null, 3); }
  const e = s.evt; if (e && e.on && !e.done && s.stage === 'set') { const x = e.x - cam; shadow(x, 26); c.save(); c.translate(x, A.GROUND - 192); if (e.slip) { c.translate(0, 165); c.rotate(-1.4); c.translate(0, -165); } c.drawImage(A.sprites().spot[Math.floor(t / 9) & 1], -50, 0); c.restore(); }
  const order = s.a[0].st === 'attack' || s.a[0].st === 'win' ? [1, 0] : [0, 1];
  for (const i of order) {
    const f = s.a[i], { x, y } = at[i];
    effects(s, f, x, true); if (f.shield > 0) { c.strokeStyle = 'rgba(246,178,27,.8)'; c.lineWidth = 6; c.beginPath(); c.ellipse(x, y - 125, 84, 140, 0, 0, 7); c.stroke(); }
    Real.paste(c, i, x, y, f.big || 1); effects(s, f, x, false);
    if (f.st === 'hit' && f.dazed) for (let j = 0; j < 4; j++) { const a = t * .12 + j * 1.571; A.sign(c, '★', x - f.face * 26 + Math.cos(a) * 48, y - 292 + Math.sin(a) * 12, 30, C.haldi, { skew: 0 }); }
  }
  for (const p of s.proj) { const x = p.x - cam, y = A.GROUND - p.y; if (p.kind === 'curl') { A.curlBall(c, x, y, 25, p.t * .16 * Math.sign(p.vx)); continue; } if (p.kind === 'rose') { c.save(); c.translate(x, y); c.rotate(p.vx > 0 ? 1.57 : -1.57); c.strokeStyle = '#1d7a3a'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, 44); c.stroke(); A.rose(c, 0, -4, 1.35); c.restore(); if (p.fast) A.sign(c, '♪', x - Math.sign(p.vx) * 60, y - 26, 40, C.haldi); } else A.coco(c, x, y, 1.2, p.t * .22); }
  if (s.cine) A.cineFront(c, s, cam);
  if (s.cine && s.cine.t >= s.cine.imp) { const v = s.a[1 - s.cine.a]; Real.blast(c, v.x - cam, A.GROUND - 70, clamp((s.cine.t - s.cine.imp) / 20, 0, 1)); }
  for (const f of flashes) A.burst(c, f.x - cam, A.GROUND - f.y, f.r * (.6 + Math.min(1, f.t / 3) * .5), f.col, f.rot);
  for (const p of parts) { c.globalAlpha = 1 - p.t / p.life; c.fillStyle = p.col; const x = p.x - cam, y = A.GROUND - p.y; c.beginPath(); if (p.kind === 1) { c.save(); c.translate(x, y); c.rotate(p.t * .3); c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); c.restore(); } else { c.arc(x, y, p.r * (p.kind ? .7 : 1 + p.t * .03), 0, 7); c.fill(); } } c.globalAlpha = 1;
  Real.front(c, s, cam, vw, t); A.foreground(c, s.stage, cam, vw, t, cheer / 30); Real.hall(c, cam, vw, t);
  if (s.flash) { c.fillStyle = 'rgba(20,6,14,.45)'; c.fillRect(-20, -20, vw + 40, 760); const f = s.a[s.flash.i], z = clamp(s.flash.t / 10, 0, 1); Real.paste(c, f.i, at[f.i].x, at[f.i].y, (f.big || 1) + .12 * z); }
  if (s.jam) { c.strokeStyle = 'rgba(255,245,210,.35)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { const x = (i * 311 + Math.floor(t / 5) * 97) % vw; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 6, 720); c.stroke(); } c.fillStyle = 'rgba(150,90,20,.16)'; c.fillRect(0, 0, vw, 720); }
  c.restore(); bars(s); words();
}
function effects(s, f, x, behind) {
  if (f.st !== 'attack' || !f.mv || s.cine) return; const m = f.mv, k = f.t - m.st, on = k > 0 && k <= m.ac + 4, d = f.face, G = A.GROUND;
  if (!behind && A.EX[f.id] && A.EX[f.id].fx) A.EX[f.id].fx(c, f, m, k, x, d, G, on);
  if (f.id === 'kobbari' && m.key === 'fK' && behind && f.t > 5 && k <= m.ac) { const y = G - f.y - 265; c.lineWidth = 12; c.strokeStyle = A.INK; c.beginPath(); c.moveTo(x - d * 90, -20); c.quadraticCurveTo(x - d * 50, y * .5, x + d * 12, y + 20); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#d9a35a'; c.stroke(); }
  if (behind || !on) return;
  if (f.id === 'sher') sherFx(f, m, k, x, d, G); if (f.id === 'cape') capeFx(f, m, k, x, d, G);
  if (f.id === 'prem' && m.key === 'fK') { const len = 300 * Math.min(1, k / 3), y = G - 158; const w = (o) => Array.from({ length: 13 }, (_, i) => [x + d * (30 + len * i / 12), y + Math.sin(i * 1.1 + f.t * .8) * 11 * (i / 12) + o]); const top = w(-10), bot = w(10).reverse(); A.cut(c, A.P('M' + top.concat(bot).map((q) => q.join(' ')).join('L') + 'Z'), C.haldi, '#c57f0c', 5, 0, -7); }
  if (f.id === 'prem' && m.key === 'dP') { c.strokeStyle = 'rgba(220,250,250,.9)'; c.lineWidth = 6; for (let i = 0; i < 3; i++) { const r = 130 - ((k * 6 + i * 40) % 110); c.beginPath(); c.arc(x + d * 20, G - 190, r, d > 0 ? -.8 : Math.PI - .8, d > 0 ? .8 : Math.PI + .8); c.stroke(); } }
  if (f.id === 'seeti' && m.key === 'fP') for (let i = 0; i < 3; i++) { const r = 34 + i * 40 + k * 4; for (const [lw, col] of [[13, A.INK], [7, i % 2 ? '#fff' : C.haldi]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.arc(x + d * 32, G - 168, r, d > 0 ? -.55 : Math.PI - .55, d > 0 ? .55 : Math.PI + .55); c.stroke(); } }
  if (f.id === 'seenu' && m.key === 'fP') for (let i = 0; i < 6; i++) { const q = i / 5, h = (30 + 46 * Math.sin(q * 3)) * (1 - Math.max(0, k - 5) / 6); const X = x + d * (60 + q * 280); A.cut(c, A.P(`M${X - 26} ${G + 6} L${X - 8} ${G - h} L${X + 4} ${G - h * .5} L${X + 16} ${G - h * .8} L${X + 28} ${G + 6}Z`), i % 2 ? C.haldi : '#ff7a2a', null, 4); }
  if (f.id === 'seenu' && m.key === 'dP') { for (let i = 0; i < 5; i++) { const X = x + d * (30 + i * 26), y = G - 190 - i * 14 - k * 6; for (const [lw, col] of [[11, A.INK], [6, '#e9fff0']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(X, y + 60); c.quadraticCurveTo(X + d * 26, y + 20, X + d * 6, y - 40); c.stroke(); } } }
}
function capeFx(f, m, k, x, d, G) {
  const row = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  if (m.key === 'fP') { const len = 175 * Math.sin(Math.min(1, k / 3) * 1.571) * (k > 6 ? .8 : 1), y = (u, o) => G - 140 + Math.sin(u * 5 - k * .9) * 16 * u + o * (14 + u * 40); A.curtain(c, row(7, (u) => [x + d * (34 + len * u), y(u, -1)]), row(7, (u) => [x + d * (34 + len * u), y(u, 1)])); }
  if (m.key === 'fK') for (let i = 0; i < 4; i++) { const y = G - f.y - 60 - i * 36, z = 40 + (i * 37 % 50); for (const [lw, col] of [[8, A.INK], [4, '#fff']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(x - d * 90, y + 14); c.lineTo(x - d * (90 + z), y + 20); c.stroke(); } }
  if (m.key === 'dP') { const h = 205 * Math.min(1, k / 3), X = (u) => x + d * (34 + u * 78); A.curtain(c, row(6, (u) => [X(u), G - 226]), row(6, (u) => [X(u) + Math.sin(k * .8 + u * 9) * 5, G - 226 + h + Math.sin(u * 19) * 7])); for (const [lw, col] of [[13, A.INK], [6, '#f2c33c']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(x + d * 18, G - 230); c.lineTo(x + d * 128, G - 230); c.stroke(); } }
}
function sherFx(f, m, k, x, d, G) {
  if (m.key === 'fP') { const len = 36 + 150 * Math.sin(Math.min(1, k / 4) * 1.571) * (k > 5 ? .8 : 1), y = G - 132 + Math.sin(k * .7) * 10; for (const [lw, col] of [[9, A.INK], [4, '#f2c33c']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.moveTo(x + d * 40, G - 142); c.lineTo(x + d * len, y); c.stroke(); } A.locket(c, x + d * (len + 10), y, 2.1); }
  if (m.key === 'fK') for (let i = 0; i < 4; i++) { const r = 40 + i * 44 + k * 5; for (const [lw, col] of [[17, A.INK], [10, ['#fff', C.haldi, '#ff7a2a', C.red][i]]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); for (let j = 0; j <= 8; j++) { const a = -.62 + j * .155, q = r + (j % 2 ? 9 : -5); c[j ? 'lineTo' : 'moveTo'](x + d * (18 + Math.cos(a) * q), G - 178 + Math.sin(a) * q); } c.stroke(); } }
  if (m.key === 'dP') { const gx = x + d * 4, gy = G - 246, r = 1 - k / 9; c.fillStyle = `rgba(255,252,225,${.75 * r + .1})`; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + d * 165, gy - 40); c.lineTo(gx + d * 165, gy + 150); c.fill(); A.cut(c, A.P(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.2832 + k * .1, q = (i % 2 ? 14 : i % 4 ? 38 : 66) * (.5 + r); return (i ? 'L' : 'M') + (gx + Math.cos(a) * q) + ' ' + (gy + Math.sin(a) * q); }).join('') + 'Z'), '#fffdf0', null, 4); }
}
function bars(s) {
  const W = Math.min(470, vw / 2 - 150);
  s.a.forEach((f, i) => {
    const mx = f.max; c.save(); if (i) { c.translate(vw, 0); c.scale(-1, 1); }
    c.fillStyle = A.INK; c.fillRect(98, 22, W + 12, 36); const w = W * f.hp / mx, g = W * (f.ghost = f.ghost == null || f.ghost < f.hp ? f.hp : f.ghost + (f.hp - f.ghost) * .06) / mx; c.fillStyle = '#5a2a22'; c.fillRect(104, 28, W, 24); c.fillStyle = '#fff'; c.fillRect(104, 28, g, 24); c.fillStyle = f.hp < mx * .2 ? '#ff4b3a' : f.d.side === 'bolly' ? C.pink : '#2fae7e'; c.fillRect(104, 28, w, 24); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(104, 28, w, 8); if (f.shield) { c.fillStyle = C.haldi; c.fillRect(104, 44, W * f.shield / 1000, 8); }
    c.fillStyle = A.INK; c.fillRect(98, 84, 236, 20); const full = f.taali >= 100; c.fillStyle = full ? (Math.floor(tnow / 6) & 1 ? '#fff6b8' : C.haldi) : '#c98a16'; c.fillRect(102, 88, 228 * f.taali / 100, 12); c.fillStyle = 'rgba(255,241,207,.7)'; c.fillRect(102 + 57, 86, 2, 16);
    for (let k = 0; k < 2; k++) { c.beginPath(); for (let j = 0; j < 10; j++) { const a = j * .628 - 1.571, r = j % 2 ? 6 : 13; c.lineTo(W + 92 - k * 32 + Math.cos(a) * r, 74 + Math.sin(a) * r); } c.closePath(); c.fillStyle = f.wins > k ? C.haldi : 'rgba(43,18,15,.55)'; c.fill(); c.lineWidth = 3; c.strokeStyle = A.INK; c.stroke(); }
    c.fillStyle = f.d.side === 'bolly' ? C.pink : C.green; c.beginPath(); c.arc(54, 60, 44, 0, 7); c.fill(); c.save(); c.clip(); c.translate(48, 104); c.scale(.72, .72); c.lineJoin = 'round'; c.drawImage(portrait(f.id, f.hp < mx * .2 ? 'hit' : 'n'), -90, -140); c.restore(); c.lineWidth = 7; c.strokeStyle = A.INK; c.beginPath(); c.arc(54, 60, 44, 0, 7); c.stroke(); c.restore();
    A.sign(c, i && rival && rival.v && rival.n && !rival.x ? `${rival.n} ka ${f.d.name}` : f.d.name, i ? vw - 106 : 106, 70, 23, C.cream, { align: i ? 'right' : 'left', depth: 1, skew: 0 });
    A.sign(c, full ? 'SUPER!' : f.cut ? 'TAALI' : f.taali >= 25 ? 'TAALI + CUT!' : 'TAALI', i ? vw - 350 : 350, 95, 18, full ? C.haldi : C.cream, { align: i ? 'right' : 'left', depth: 1, skew: 0 });
  });
  const x = vw / 2; c.fillStyle = A.INK; c.beginPath(); c.arc(x, 48, 42, 0, 7); c.fill(); c.fillStyle = C.cream; c.beginPath(); c.arc(x, 48, 35, 0, 7); c.fill(); c.fillStyle = 'rgba(43,18,15,.16)'; for (let i = 0; i < 5; i++) { const a = i * 1.257 + tnow * .02; c.beginPath(); c.arc(x + Math.cos(a) * 23, 48 + Math.sin(a) * 23, 8, 0, 7); c.fill(); }
  const n = s.mode === 'practice' ? '∞' : Math.max(0, Math.ceil(s.clock / 60)); c.fillStyle = n < 11 ? C.red : A.INK; c.font = '40px ' + A.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, 50);
}
const faces = {}; const portrait = (id, m) => faces[id + m] || (faces[id + m] = A.face(id, 180, 150, m));
const onX = (x) => { const V = Real.view(false); return V.x + (x - V.x) * V.z; }, onY = (y) => { const V = Real.view(false); return V.y + (y - V.y) * V.z; };
function words() {
  if (line) { const a = Math.min(1, line.t / 8, (170 - line.t) / 10); c.globalAlpha = Math.max(0, a); c.font = '600 21px "Trebuchet MS","Segoe UI",Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(line.text).width + 74, x = vw / 2 - w / 2, y = 150; c.fillStyle = A.INK; c.fillRect(x, y - 19, w, 38); c.save(); c.translate(x + 26, y); A.cut(c, A.P('M-12 -5 L8 -13 L8 13 L-12 5Z'), C.haldi, null, 0); c.fillStyle = C.haldi; c.fillRect(-8, 5, 6, 9); c.restore(); c.fillStyle = C.cream; c.fillText(line.text, vw / 2 + 18, y + 1); c.globalAlpha = 1; }
  if (pops) { const p = pops, k = p.t < 6 ? 1.7 - p.t * .117 : 1; c.globalAlpha = clamp((p.life - p.t) / 7, 0, 1); A.sign(c, p.text, clamp(p.x, Math.min(vw / 2, 30 + p.text.length * p.size * .25), Math.max(vw / 2, vw - 30 - p.text.length * p.size * .25)), p.y >= 240 && p.y <= 300 ? clamp(onY(p.y), (p.size < 100 ? 208 : 232) + (line ? 18 : 0), p.y) : p.y, p.size * k, p.col, { rot: p.rot, max: vw * .82 }); c.globalAlpha = 1; }
  if (bubble && sim) { const f = sim.a[bubble.f], x0 = onX(f.x - cam); c.font = '600 24px "Trebuchet MS","Segoe UI",Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(bubble.text).width + 44, x = clamp(x0, w / 2 + 12, vw - w / 2 - 12), y = onY(272) - Math.min(60, f.y * .4), k = Math.min(1, bubble.t / 6); c.save(); c.translate(x, y + 60); c.scale(k, k); c.translate(-x, -y - 60); const tx = clamp(x0 + f.face * 12, x - w / 2 + 30, x + w / 2 - 30); A.cut(c, A.P(`M${x - w / 2} ${y - 26} h${w} v52 H${tx + 14} l${f.face * 2 - 14} 24 l-10 -24 H${x - w / 2}Z`), '#fffaf0', null, 5); c.fillStyle = A.INK; c.fillText(bubble.text, x, y + 1); c.restore(); }
}

/* ---------- Title ---------- */
function drawTitle() {
  if (!demo) demo = [{ id: 'sher', face: 1, i: 0 }, { id: 'seenu', face: -1, i: 1 }].map((f) => ({ f, an: A.makeAnim(f.id) }));
  const cx = 800 - vw / 2; A.backdrop(c, 'set', cx, vw, tnow, null); const swing = tnow % 240;
  demo.forEach((d, k) => { const p = (swing > 120 + k * 50 && swing < 150 + k * 50 ? A.taunt[d.f.id] : A.POSE.idle[d.f.id]).slice(); p[0] += Math.sin(tnow * .08 + k) * 1.5; for (let i = 0; i < 13; i++) d.an.cur[i] += (p[i] - d.an.cur[i]) * .2; d.an.o = { t: tnow, mood: k ? 'n' : 'angry' }; const x = vw / 2 + (k ? 1 : -1) * Math.min(410, vw * .36); shadow(x, 60); person(d.f, d.an, x, A.GROUND, 1.42, d.f.face); });
  A.sign(c, 'FULL FILMY', vw / 2, 170, 176, C.haldi, { rot: -.05, side: '#8c1019', max: vw * .72, depth: 12 }); A.sign(c, 'Film khatam. Fight shuru.', vw / 2, 290, 40, C.cream, { rot: -.03 });
}

/* ---------- Choosing ---------- */
let turn = 0;
// Against a daily villain or a friend's hero the rival is fixed: only your own hero is chosen.
const locked = () => !!(daily || (rival && rival.v)), mercy = () => !Y.done(days, daily.n) && Y.tries(days, daily.n) >= 3;
const who = () => (rival && rival.n) || 'Dost';
function openDaily() { rival = null; daily = Y.villain(today()); Object.assign(setup, { b: daily.id, stage: daily.stage, level: 'normal' }); openPick('cpu'); }
function openRevenge() { daily = null; Object.assign(setup, { b: rival.v, stage: rival.g, level: rival.l }); openPick('cpu'); }
function info() {
  const box = $('info'), on = locked(); box.hidden = !on; if (!on) return; const v = D.FIGHTERS[setup.b].name;
  if (daily) { const w = D.TWISTS[daily.twist], k = Y.alive(days, daily.n), n = Y.tries(days, daily.n); $('ph').textContent = `Villain #${daily.n}: ${v}`; box.textContent = `${w.name}. ${w.text}\n` + (Y.done(days, daily.n) ? `Done today! 🔥 ${k}. Next villain in ${Y.left(Date.now())}.` : (k ? `🔥 ${k}. Win today to keep your streak.` : 'Win to start a streak.') + (mercy() ? ' Mummy ki dua: he hits half as hard now.' : n ? ` Take ${n + 1}.` : '')); }
  else { $('ph').textContent = rival.x ? `Beat ${v} for ${who()}` : `Beat ${who()} ka ${v}`; box.textContent = 'Pick your hero.' + (rival.s ? ` Score to beat: ₹${rival.s} crore.` : ''); }
}
function openPick(mode) { setup.mode = mode; turn = 0; show('pick'); renderPick(); }
function renderPick() {
  const duel = setup.mode === 'duel'; $('ph').textContent = setup.mode === 'practice' ? 'Who is rehearsing?' : turn ? (duel ? 'Player 2, pick your hero' : 'Pick your rival') : duel ? 'Player 1, pick your hero' : 'Pick your hero';
  $('cards').replaceChildren(...D.ORDER.map((id) => { const f = D.FIGHTERS[id], b = el('button', 'card ' + f.side), art = el('div', 'art'); art.append(cardArt(id)); b.append(art, el('b', '', f.name), el('span', '', `${f.about} ${f.style}. ${f.diff}.`)); if (setup.a === id) b.append(el('i', 'tag p1', duel ? 'P1' : 'YOU')); if (setup.b === id && setup.mode !== 'practice') b.append(el('i', 'tag p2', duel ? 'P2' : daily ? 'VILLAIN' : 'CPU')); b.onclick = () => { Snd.play('tick'); if (turn) setup.b = id; else setup.a = id; if (setup.mode !== 'practice' && !locked()) turn ^= 1; renderPick(); }; return b; }));
  const opts = (box, o, key) => box.replaceChildren(...Object.entries(o).map(([k, n]) => { const b = el('button', 'b sm', n); b.setAttribute('aria-pressed', setup[key] === k); b.onclick = () => { setup[key] = k; renderPick(); }; return b; }));
  opts($('stages'), D.STAGES, 'stage'); opts($('levels'), { easy: 'Easy', normal: 'Normal', hard: 'Hard' }, 'level'); $('stages').hidden = locked(); $('levels').hidden = locked() || setup.mode !== 'cpu'; info(); $('keys').innerHTML = HELP[setup.mode]; $('keys').hidden = touch;
}
const cardCache = {}; const cardArt = (id) => { if (!cardCache[id]) cardCache[id] = A.sheet(300, 260, (k) => { k.translate(150, 382); k.scale(1.25, 1.25); k.lineJoin = 'round'; A.puppet(k, id, A.POSE.idle[id], { mood: 'n', t: 24, cloud: false }); }); const n = el('canvas'); n.width = 300; n.height = 260; n.getContext('2d').drawImage(cardCache[id], 0, 0); return n; };
function openSnacks() {
  const duel = setup.mode === 'duel', keysOf = { P: duel ? 'F  or  1 ,' : 'J', K: duel ? 'G  or  2 .' : 'K', B: duel ? 'H  or  3 /' : 'U' }, ic = { P: '🥟', K: '🥤', B: '🍿' };
  $('snacks').replaceChildren(...['P', 'K', 'B'].map((k) => { const b = el('button', 'card', ic[k]), n = D.SNACKS[k]; b.append(el('b', '', n.name), el('span', '', n.text)); if (!touch) b.append(el('span', '', 'Key: ' + keysOf[k])); b.onclick = () => { if (setup.mode === 'cpu') { pulse |= I[k]; for (const o of $('snacks').children) o.style.opacity = o === b ? 1 : .4; } }; return b; }));
  $('sready').textContent = duel ? 'Keep it secret. No pick means popcorn.' : 'It helps you in the next round. No pick means popcorn.'; $('snack').hidden = false;
}

/* ---------- Result poster ---------- */
let result = null;
function finish() {
  const r = S.result(sim), w = sim.a[r.w], l = sim.a[1 - r.w], solo = setup.mode === 'cpu', won = !solo || r.w === 0; overT = 0;
  if (solo) { cfg.seen = true; cfg.losses = won ? 0 : cfg.losses + 1; store(); }
  const kind = solo && !won ? 'loss' : r.perfect ? 'perfect' : r.comeback ? 'comeback' : r.time ? 'time' : r.close ? 'close' : 'easy';
  result = { ...r, winner: w.id, loser: l.id, won, crore: D.crore(r), title: D.TITLES.map(pick), review: D.REVIEWS[kind], stars: { loss: 1, perfect: 5, comeback: 4.5, time: 2, close: 3.5, easy: 4 }[kind] };
  const top = result.crore > (rival ? rival.s : 0); let head = solo ? (won ? 'Blockbuster!' : 'Flop! Retake?') : w.d.name + ' wins!', text = won ? `Collection: ₹${result.crore} crore. Ab dost ko bhejo.` : l.d.lose, send = solo && !won ? 'Ask a friend for badla' : 'Share on WhatsApp';
  if (daily) {
    days = Y.record(days, daily.n, won); try { localStorage.setItem('fullfilmy-daily', JSON.stringify(days)); } catch (e) { /* private mode */ }
    const k = Y.alive(days, daily.n), n = Y.tries(days, daily.n); head = won ? 'Villain khatam!' : 'Villain jeet gaya!'; send = won ? 'Share your streak' : send;
    text = won ? `Take ${n}. 🔥 Streak ${k}${days.best > k ? ` (best ${days.best})` : ''}. Next villain in ${Y.left(Date.now())}.` : Y.done(days, daily.n) ? 'You already won today. Your streak is safe.' : `Take ${n} flop.` + (mercy() ? ' Mummy ki dua: he hits half as hard next time.' : k ? ` Win today to keep 🔥 ${k}.` : ' One more?');
    result.tag = won ? `Villain #${daily.n} khatam! Take ${n}, streak ${k}` : `Villain #${daily.n} abhi zinda hai!`;
  } else if (rival && rival.v) {
    head = won ? 'Badla poora!' : 'Badla adhoora!'; if (won) send = 'Send badla back';
    text = !won ? (rival.x ? `${w.d.name} ab do logon ko hara chuka hai.` : `${who()} abhi bhi aage. Rematch?`) : rival.s ? (top ? `₹${result.crore} crore. ${who()} ka ₹${rival.s} crore bhi toot gaya!` : `Jeet gaye! Lekin ₹${rival.s} crore abhi bhi ${who()} ka hai.`) : `${who()} ka badla ho gaya. ₹${result.crore} crore!`;
    if (won) result.tag = rival.x ? `${who()} ka badla poora!` : `${who()} ka ${l.d.name} gaya!`;
  } else if (rival && won && solo) text = top ? `Dost ka ₹${rival.s} crore toot gaya!` : `Dost abhi bhi aage hai: ₹${rival.s} crore.`;
  $('oh').textContent = head; $('op').textContent = text; $('share').textContent = send; $('name').value = cfg.name; $('name').hidden = !solo || !!daily; poster($('poster').getContext('2d'), result); pic = null; { const mine = result; blob().then((b) => { if (mine === result) pic = b; }); } show('over'); Snd.play('clap'); $('share').focus({ preventScroll: true });
}
const starRow = (k, x, y, n, r) => { for (let i = 0; i < 5; i++) { const p = new Path2D(); for (let j = 0; j < 10; j++) { const a = j * .628 - 1.571, q = j % 2 ? r * .45 : r; p.lineTo(x + (i - 2) * r * 2.3 + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); k.fillStyle = '#6d4a3c'; k.fill(p); if (n > i) { k.save(); k.beginPath(); k.rect(x + (i - 2) * r * 2.3 - r, y - r, r * 2 * Math.min(1, n - i), r * 2); k.clip(); k.fillStyle = C.haldi; k.fill(p); k.restore(); } k.lineWidth = 6; k.strokeStyle = A.INK; k.stroke(p); } };
function poster(k, r) {
  const W = 1080, H = 1920, side = D.FIGHTERS[r.winner].side, bg = side === 'bolly' ? ['#e8256f', '#c4185a', '#ff6f9c'] : ['#13806a', '#0f5a46', '#35ad8c']; k.setTransform(1, 0, 0, 1, 0, 0); k.lineJoin = k.lineCap = 'round'; k.fillStyle = bg[0]; k.fillRect(0, 0, W, H);
  for (let i = 0; i < 28; i++) { k.fillStyle = i % 2 ? C.haldi : bg[0]; k.beginPath(); k.moveTo(W / 2, 1060); const a = i / 28 * 6.2832, b = (i + 1) / 28 * 6.2832; k.lineTo(W / 2 + Math.cos(a) * 1600, 1060 + Math.sin(a) * 1600); k.lineTo(W / 2 + Math.cos(b) * 1600, 1060 + Math.sin(b) * 1600); k.fill(); }
  A.daub(k, -100, 0, 1200, 1920, [bg[1], bg[2], C.haldi, C.cream], 260, 240);
  const fig = (id, x, y, s, rot, mood, pose) => { k.save(); k.translate(x, y); k.rotate(rot); k.scale(s, Math.abs(s)); A.puppet(k, id, pose, { mood, t: 26, cloud: false }); k.restore(); };
  fig(r.loser, 905, 505, 1.35, Math.PI, 'hit', A.POSE.hit); fig(r.winner, 470, 1545, 3.55, 0, 'win', A.taunt[r.winner]);
  A.sign(k, r.title[0].toUpperCase(), 40, 150, 175, C.cream, { align: 'left', rot: -.04, max: 700, side: '#5c0d1e' }); A.sign(k, r.title[1].toUpperCase(), 40, 330, 215, C.haldi, { align: 'left', rot: -.04, max: 720, side: '#5c0d1e' }); A.sign(k, r.title[2].toUpperCase(), 48, 490, 100, C.cream, { align: 'left', rot: -.04, max: 620, side: '#5c0d1e' });
  k.fillStyle = A.INK; k.fillRect(0, 1440, W, 480); k.fillStyle = C.haldi; k.fillRect(0, 1440, W, 14);
  A.sign(k, `₹${r.crore} CRORE`, W / 2, 1528, 132, C.haldi, { max: 960, side: '#8c1019' }); k.fillStyle = C.cream; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '600 32px "Trebuchet MS","Segoe UI",Roboto,sans-serif'; k.fillText("producer's figure", W / 2, 1612); starRow(k, W / 2, 1668, r.stars, 30);
  k.fillStyle = C.cream; k.font = 'italic 600 38px "Trebuchet MS","Segoe UI",Roboto,sans-serif'; k.fillText(`“${r.review}”`, W / 2, 1744, 1020); A.sign(k, r.tag || 'Tera hero mere hero se jeet sakta hai?', W / 2, 1812, 52, C.cream, { max: 1000, depth: 3 });
  const host = location.hostname && !/^(localhost|127\.)/.test(location.hostname) ? '   ' + (location.host + location.pathname).replace(/(index\.html)?$/, '').replace(/\/$/, '') : ''; k.font = '34px ' + A.FONT; k.fillStyle = C.haldi; k.fillText('FULL FILMY' + host, W / 2, 1878, 1000);
}
// v: the hero to beat. s: the score to beat. n: the sender's name. r: how many times this feud has gone back and forth.
// x=1: the sender lost, so the friend fights the one who beat them. d=1: the daily villain. a and b: a plain pair, as in older links.
function link() {
  const q = new URLSearchParams(), me = clean(cfg.name);
  if (daily) q.set('d', 1);
  else if (setup.mode === 'cpu') { q.set('v', result.winner); q.set('g', setup.stage); q.set('l', setup.level); if (result.won) q.set('s', result.crore); else q.set('x', 1); if (me) q.set('n', me); q.set('r', Math.min(99, (rival && rival.r || 0) + 1)); }
  else { q.set('a', setup.a); q.set('b', setup.b); q.set('g', setup.stage); }
  return location.origin + location.pathname + '?' + q;
}
function message() {
  const W = D.FIGHTERS[result.winner].name, L = D.FIGHTERS[result.loser].name;
  if (daily) { const n = Y.tries(days, daily.n), v = D.FIGHTERS[daily.id].name, x = '❌'.repeat(Math.min(6, Y.done(days, daily.n) ? n - 1 : n)); return Y.done(days, daily.n) ? `Aaj Ka Villain #${daily.n}: ${v} (${D.TWISTS[daily.twist].name})\n${x}✅ Take ${n} 🔥${Y.alive(days, daily.n)}\nTum kar loge?` : `Villain #${daily.n} ${v} ne mujhe hara diya ${x} Mera badla lo!`; }
  if (setup.mode !== 'cpu') return `${result.title.join(' ')}: ₹${result.crore} crore! Tera hero mere hero se jeet sakta hai?`;
  if (!result.won) return `${W} ne mujhe hara diya. Mera badla lo!`;
  if (rival && rival.v) return `${rival.x ? `${who()} ka badla poora!` : `${who()} ka ${L} gaya!`} ${D.ROASTS[result.loser]} Mere ${W} ne ₹${result.crore} crore kamaye. Ab tumhari baari!`;
  return `${result.title.join(' ')}: ₹${result.crore} crore! Mere ${W} ko hara sakte ho?`;
}
let pic = null; const blob = () => new Promise((ok) => $('poster').toBlob(ok, 'image/png'));
async function share() {
  // The picture is made as soon as the match ends, so this runs inside the tap and is not blocked as a popup.
  const text = `${message()} ${link()}`; const f = pic && new File([pic], 'full-filmy-poster.png', { type: 'image/png' });
  if (f && navigator.canShare && touch && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
}
async function save() { const b = pic || await blob(); if (!b) return; const u = URL.createObjectURL(b), a = el('a'); a.href = u; a.download = 'full-filmy-poster.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

/* ---------- Buttons ---------- */
// The first match asks about sound once. Then it waits for the clips, so the entry line is never missed.
let going = false, after = null;
function roll(o) {
  if (going) return; if (!cfg.asked && !cfg.sound) { after = o; $('mic').hidden = false; $('loud').focus(); return; }
  // Upright phones: go full screen and sideways where the browser allows it. Others see the "Phone ghumao" card.
  if (touch && innerHeight > innerWidth && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().then(() => window.screen.orientation.lock('landscape')).catch(() => { /* not allowed here */ });
  if (cfg.sound) Snd.set(true); going = true;
  const go = () => { if (touch && innerHeight > innerWidth) { document.body.classList.add('film'); return; } removeEventListener('resize', go); going = false; if (typeof o === 'function') o(); else startMatch(o); };
  const begin = () => { addEventListener('resize', go); go(); }; Snd.ready().then(begin, begin);
}
for (const [id, v] of [['loud', true], ['quiet', false]]) $(id).onclick = () => { cfg.sound = v; cfg.asked = true; store(); labels(); $('mic').hidden = true; roll(after); };
for (const b of all('[data-side]')) b.onclick = () => { const bol = b.dataset.side === 'bolly'; if (rival && rival.v) { openRevenge(); return; } daily = null; if (rival) { roll({ mode: 'cpu', a: rival.a, b: rival.b, stage: rival.g, level: rival.l }); return; } roll({ mode: 'cpu', a: bol ? 'sher' : 'seenu', b: bol ? 'seenu' : 'sher', stage: bol ? 'set' : 'talkies', level: 'easy' }); };
for (const b of all('[data-go]')) b.onclick = () => { rival = daily = null; openPick(b.dataset.go); };
$('daily').onclick = openDaily; $('name').oninput = () => { cfg.name = clean($('name').value); store(); }; $('name').onchange = () => { $('name').value = cfg.name; };
for (const b of all('[data-set]')) b.onclick = () => { const k = b.dataset.set; cfg[k] = !cfg[k]; store(); labels(); if (k === 'sound') { cfg.asked = true; store(); Snd.set(cfg.sound); Snd.hush(paused && screen === 'fight'); } };
$('pback').onclick = () => home(); $('start').onclick = () => roll({}); $('pbtn').onclick = () => pause(true); $('res').onclick = () => pause(false); $('quit').onclick = () => { paused = false; $('pause').hidden = true; Snd.hush(false); Snd.music(null); if (screen === 'ring') { Ring.quit(); Ring.open(); } else home(); };
$('again').onclick = () => startMatch({}); $('home').onclick = () => { if (daily) { openDaily(); return; } if (!locked()) rival = null; openPick(setup.mode); }; $('out').onclick = () => { rival = null; Snd.music(null); home(); }; $('share').onclick = share; $('save').onclick = save;
function home() {
  daily = null; show('title'); const v = Y.villain(today()), k = Y.alive(days, v.n); $('daily').textContent = `Aaj ka villain: ${D.FIGHTERS[v.id].name}` + (Y.done(days, v.n) ? ' ✓' : '') + (k ? ` 🔥${k}` : '');
  $('sides').children[1].hidden = !!rival; $('sides').children[0].textContent = !rival ? 'Bollywood' : rival.v ? 'Badla lo!' : 'Accept the challenge';
  const n = (id) => D.FIGHTERS[id].name; $('ask').textContent = !rival ? 'Bollywood or Tollywood?' : !rival.v ? `${n(rival.a)} vs ${n(rival.b)}` + (rival.s ? `. Dost ka score: ₹${rival.s} crore` : '') : rival.x ? `${n(rival.v)} ne ${who()} ko hara diya. Badla loge?` : `${who()} ka ${n(rival.v)}: ₹${rival.s} crore. Badla loge?` + (rival.r > 1 ? ` (Round ${rival.r})` : '');
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && screen === 'title') home(); });
// The browser only allows sound after a tap, so a saved "on" starts with the first one.
addEventListener('pointerdown', () => { if (cfg.sound && !Snd.on) Snd.set(true); }, { once: true }); addEventListener('keydown', () => { if (cfg.sound && !Snd.on) Snd.set(true); }, { once: true });

/* ---------- Start. A friend's link carries two fighters and a score to beat; anything unknown is ignored. ---------- */
{
  const q = new URLSearchParams(location.search), has = (o, k) => Object.hasOwn(o, k || ''), a = q.get('a'), b = q.get('b'), v = q.get('v'), num = (k, top) => { const n = Number(q.get(k)); return Number.isInteger(n) && n > 0 && n < top ? n : 0; };
  const rest = { g: has(D.STAGES, q.get('g')) ? q.get('g') : 'set', l: has(D.LEVELS, q.get('l')) ? q.get('l') : 'normal', s: num('s', 1000) };
  if (has(D.FIGHTERS, v) && (rest.s || q.get('x') === '1')) rival = { v, ...rest, x: q.get('x') === '1', n: clean(q.get('n')), r: num('r', 100) };
  else if (has(D.FIGHTERS, a) && has(D.FIGHTERS, b)) rival = { a, b, ...rest };
  Ring.setup({ cfg, store, clean, portrait, home, show, vw: () => vw, touch: () => touch, screen: () => screen, say: (text) => { line = { text, t: 0 }; }, pop: (text, size2, col, life) => pop(text, vw / 2, 240, size2, col, life),
    effects: (k, f, behind) => effects({ cine: null }, f, 0, behind),
    // A match online starts for everyone at once, so nobody is asked about sound first.
    roll: (go, now) => { paused = false; $('pause').hidden = true; keys.clear(); padBits = stickBits = 0; line = pops = bubble = null; if (now) { if (cfg.sound) Snd.set(true); go(); } else roll(go); } });
  $('ringb').onclick = () => { rival = daily = null; Ring.open(); };
  home(); labels(); setTouch(); if (!rival && q.get('d') === '1') openDaily(); if (Net.clean(q.get('room'))) Ring.open(q.get('room'));
}
requestAnimationFrame(frame);
})();
