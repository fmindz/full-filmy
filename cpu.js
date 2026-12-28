'use strict';
/* CPU player. It sees the rival only as they looked some frames ago (its reaction time)
   and never reads buttons. Its own fighter it knows exactly, as a person would. */
(() => {
const D = globalThis.FF, { I, W } = globalThis.Sim;
// Distances each fighter likes, and how often each special is chosen when it fits.
const STYLE = {
  prem: { near: 230, far: 430, use: { fP: 1, fK: .9, dP: .12 } },
  seeti: { near: 80, far: 200, use: { fP: .5, fK: .7, dP: .8 } },
  seenu: { near: 90, far: 280, use: { fP: .8, fK: .5, dP: .25 } },
  kobbari: { near: 120, far: 330, use: { fP: .9, fK: .9, dP: .4 } },
  sher: { near: 90, far: 220, use: { fP: .8, fK: .5, dP: .5 } },
  cape: { near: 90, far: 240, use: { fP: .8, fK: .6, dP: .4 } },
  // when: the distances (or situations) in which a special fits. end: the special that finishes a combo.
  mooch: { near: 130, far: 260, use: { fP: .8, fK: .5, dP: .5 }, end: 'fK', when: { fP: (d) => d > 100 && d < 235, fK: (d) => d < 220, dP: (d) => d > 330 } },
  choti: { near: 80, far: 190, use: { fP: .8, fK: .6, dP: .7 }, end: 'fP', when: { fP: (d) => d < 150, fK: (d) => d > 110 && d < 240, dP: (d, o) => o.y > 40 && d < 120 } },
  ghungraale: { near: 200, far: 400, use: { fP: 1, fK: .6, dP: .2 }, end: 'dP', when: { fP: (d, o, own) => d > 190 && !own, fK: (d) => d > 100 && d < 210, dP: (d) => d < 115 } },
  hasmukh: { near: 80, far: 230, use: { fP: .7, fK: .6, dP: .7 }, end: 'fK', when: { fP: (d) => d > 80 && d < 160, fK: (d) => d < 225, dP: (d) => d < 95 } },
  gamcha: { near: 120, far: 290, use: { fP: .8, fK: .8, dP: .3 }, end: 'fP', when: { fP: (d) => d > 95 && d < 200, fK: (d) => d > 150 && d < 280, dP: (d) => d < 105 } },
};
// Quicker reactions change which moves pay off, so a level can replace some of the numbers above.
const BY_LEVEL = {
  easy: { mooch: { use: { fK: .2 } }, hasmukh: { near: 60, far: 170 } },
  normal: { seenu: { use: { fP: .65 } } },
  hard: { prem: { near: 150, far: 350, use: { fP: .4, fK: .65 } }, seenu: { use: { fP: .86, fK: .2 } }, sher: { use: { fP: .48 } }, cape: { use: { fK: .12 } }, gamcha: { use: { fP: .4, fK: .55 } }, ghungraale: { use: { fP: .7 } }, mooch: { use: { fK: .8 } } },
};
const styleOf = (id, level) => { const s = STYLE[id], o = BY_LEVEL[level][id] || {}; return { ...s, ...o, use: { ...s.use, ...o.use } }; };
function make(i, level, seed, gentle) {
  const L = D.LEVELS[level]; let S = null; let r = (seed >>> 0) || 7;
  const rnd = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
  const seen = []; let plan = [], hold = 0, holdN = 0, think = 0, judged = -1, blocking = false, delay = 24, snack = 0;
  const press = (b, n = 2, gap = 0) => { for (let k = 0; k < n; k++) plan.push(b); for (let k = 0; k < gap; k++) plan.push(0); };

  return function cpu(s) {
    const me = s.a[i], op = s.a[1 - i];
    if (s.phase === 'interval') { if (s.pt === 1) snack = 30 + Math.floor(rnd() * 80); return s.pt === snack ? [I.P, I.K, I.B][Math.floor(rnd() * 3)] : 0; }
    if (s.phase !== 'fight') { seen.length = 0; plan = []; holdN = 0; return 0; }
    seen.push({ x: op.x, y: op.y, st: op.st, key: op.mv ? op.mv.key : '', mv: op.mv, t: op.t, id: s.f - op.t, proj: s.proj.filter((p) => p.own !== i).map((p) => ({ x: p.x, vx: p.vx, y: p.y })) });
    if (seen.length > 48) seen.shift();
    const o = seen[Math.max(0, seen.length - 1 - delay)];
    const F = me.face > 0 ? I.R : I.L, B = me.face > 0 ? I.L : I.R, M = me.d.moves, dist = Math.abs(o.x - me.x); S ||= styleOf(me.id, level);

    if (s.thr && s.thr.a !== i) return s.thr.t === 5 && rnd() < L.block * .55 ? I.G : 0;
    if (me.st === 'hit') { plan = []; if (!gentle && !me.cut && me.taali >= 25 && me.hits >= 3 && me.hp < 520 && rnd() < L.special * .12) return I.C; return 0; }
    if (me.st === 'down') return 0;

    // Daily twist "Overacting": this villain never blocks or strikes. It taunts until the super is full.
    if (s.tw.drama && i === 1) {
      if (plan.length) return plan.shift(); if (me.st !== 'idle' && me.st !== 'walk') return 0;
      if (--think > 0) return dist > 260 ? F : 0; think = 3 + Math.floor(rnd() * 8);
      if (me.taali >= 100) { if (dist < 420) press(I.S); } else press(I.T); return 0;
    }

    // Defence: judge each attack once, when it is finally seen.
    const danger = o.st === 'attack' && o.mv && o.mv.reach && dist < o.mv.reach + 110 && o.t <= o.mv.st + o.mv.ac + 4, air = o.st === 'jump' && dist < 210;
    if ((danger || air) && o.id !== judged) { judged = o.id; blocking = rnd() < L.block; delay = L.react[0] + Math.floor(rnd() * (L.react[1] - L.react[0] + 1)); if (blocking) { plan = []; hold = B | I.B | (o.key === 'sweep' ? I.D : 0); holdN = 20; if (air && rnd() < .45) { plan = me.id === 'seenu' ? [I.D, I.D | I.P, I.D | I.P] : []; if (plan.length) holdN = 0; } } }
    const shot = o.proj.find((p) => (me.x - p.x) * p.vx > 0 && Math.abs(me.x - p.x) < 260);
    if (shot && !plan.length && holdN <= 0 && rnd() < L.block * .16) { if ((me.id === 'prem' || me.id === 'cape' || me.id === 'gamcha') && rnd() < .5) plan = [I.D, I.D | I.P, I.D | I.P]; else if (rnd() < .5) plan = [I.U | F, I.U | F]; else { hold = B | I.B; holdN = 24; } }
    // Seeing the rival guard for a while invites a grab.
    if (!plan.length && holdN <= 0 && me.st !== 'attack' && (o.st === 'guard' || o.st === 'block') && dist < 125 && rnd() < L.rate * .09) press(I.G);

    // Continue a combo only when our own hit landed.
    if (me.st === 'attack' && me.conn && me.chain && !me.told) {
      me.told = true;
      const max = gentle ? 2 : 3, n = me.chain.length;
      if (rnd() < L.combo && me.conn === 'hit') {
        if (!gentle && me.taali >= 100 && n >= 2) { plan = []; press(I.S); }
        else if (n < max && !(n === 2 && me.chain[1] === 'K' && me.chain[0] === 'K')) { plan = []; press(n === 2 || rnd() < .4 ? I.K : I.P); }
        else if (!gentle && n >= 2 && rnd() < L.special + .25) { plan = []; const k = S.end || (me.id === 'seenu' ? 'dP' : me.id === 'prem' ? 'fK' : me.id === 'kobbari' || me.id === 'sher' ? 'fK' : 'fP'); press(k === 'dP' ? I.D | I.P : k === 'fK' ? F | I.K : F | I.P); }
      }
    }
    if (me.st !== 'attack' || me.t === 0) me.told = false;

    // His own flash landed: walk in and kick while the rival is dazed.
    if (me.id === 'sher' && me.st === 'idle' && me.t < 3 && me.mv && me.mv.key === 'dP' && me.conn === 'hit' && !plan.length && rnd() < L.combo) { for (let k = 0; k < Math.min(9, Math.ceil((dist - 110) / 4)); k++) plan.push(F); press(I.K); }

    if (plan.length) return plan.shift();
    if (holdN > 0) { holdN--; return hold; }
    if (me.st === 'attack' || me.st === 'block' || me.y > 0) return 0;

    if (--think > 0) return hold0(me, dist, S, F, B);
    think = 5 + Math.floor(rnd() * (14 - L.rate * 9)); delay = L.react[0] + Math.floor(rnd() * (L.react[1] - L.react[0] + 1));
    move = '';
    const punish = o.st === 'attack' && o.mv && o.t > o.mv.st + o.mv.ac;
    if (!gentle && me.taali >= 100 && dist < 480 && (punish || o.st === 'taunt') && rnd() < L.special * 1.4) { press(I.S); return 0; }
    if (rnd() < L.rate * (punish ? 1.3 : 1)) {
      if (rnd() < L.special) {
        const opt = [];
        const add = (k, ok) => { if (ok && rnd() < S.use[k]) opt.push(k); };
        if (me.id === 'prem') { add('fP', dist > 200 && !s.proj.some((p) => p.own === i)); add('fK', dist > 110 && dist < 310); }
        if (me.id === 'seeti') { add('fP', dist < 180 && dist > 90); add('fK', dist > 110 && dist < 300); add('dP', dist < 100); }
        if (me.id === 'seenu') { add('fP', dist > 110 && dist < 340); add('fK', dist < 200); add('dP', o.y > 40 && dist < 170); }
        if (me.id === 'kobbari') { add('fP', dist > 230 && dist < 400 && !s.proj.some((p) => p.own === i)); add('fK', dist > 130 && dist < 250); add('dP', dist > 260 && s.traps.filter((t) => t.own === i).length < 2); }
        if (me.id === 'sher') { add('fP', dist > 95 && dist < 200); add('fK', dist < 245); add('dP', dist < 155); }
        if (me.id === 'cape') { add('fP', dist > 95 && dist < 185); add('fK', dist > 130 && dist < 240); add('dP', dist < 110); }
        for (const k in S.when) add(k, S.when[k](dist, o, s.proj.some((p) => p.own === i)));
        if (opt.length) { const k = opt[Math.floor(rnd() * opt.length)]; const d = k[0] === 'd' ? I.D : F; press(d | (k[1] === 'P' ? I.P : I.K)); return 0; }
      }
      if (dist < 118) { const z = rnd(); if (z < .44) press(I.P); else if (z < .68) press(I.K); else if (z < .82) press(I.D | I.K); else press(I.G); return 0; }
      if (dist < 145 && rnd() < .5) { press(rnd() < .6 ? I.K : I.D | I.K); return 0; }
      if (dist > 130 && dist < 250 && rnd() < .16) { plan = [I.U | F, I.U | F]; for (let k = 0; k < 19; k++) plan.push(0); press(I.K); return 0; }
      if (dist > S.far && rnd() < .3) { plan = [F, F, 0, F, F]; return 0; }
      if (dist > 520 && rnd() < .03 && !gentle) { press(I.T); return 0; }
    }
    const z = rnd(); move = z < .62 ? 'close' : z < .8 ? 'range' : '';
    return hold0(me, dist, S, F, B);
  };
  function hold0(me, dist, S, F, B) {
    if (move === 'close') return dist > 100 ? F : 0;
    if (move === 'range') return dist < S.near && me.x > 90 && me.x < W - 90 ? B : dist > S.far ? F : 0;
    return 0;
  }
  var move; // eslint-disable-line no-var
}
globalThis.CPU = { make, STYLE, BY_LEVEL };
})();
