'use strict';
/* The daily villain and the streak. Pure rules: the page passes in the time and the saved record.
   The day changes at midnight in India, so everyone gets the same villain. */
(() => {
const DAY = 864e5, IST = 5.5 * 36e5, FIRST = Date.UTC(2026, 11, 28) / DAY;
const VILLAINS = ['kobbari', 'seenu', 'prem', 'sher', 'seeti', 'cape'], TWISTS = ['full', 'moon', 'drama', 'xl', 'fast', 'glass'];
const mod = (a, n) => ((a % n) + n) % n;
const day = (now) => Math.floor((now + IST) / DAY) - FIRST + 1;
const left = (now) => { const m = Math.ceil((DAY - mod(now + IST, DAY)) / 6e4); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
// Six villains and six twists. The twist slips one place every six days, so no pair repeats for 36 days.
const villain = (n) => ({ n, id: VILLAINS[mod(n - 1, 6)], twist: TWISTS[mod(n - 1 + Math.floor((n - 1) / 6), 6)], stage: mod(n, 2) ? 'talkies' : 'set' });
const EMPTY = { last: 0, streak: 0, best: 0, skip: -99, tday: 0, tries: 0, won: 0 };
function read(o) { const r = { ...EMPTY }; if (o && typeof o === 'object') for (const k in r) if (Number.isInteger(o[k])) r[k] = o[k]; return r; }
// One missed day is forgiven, at most once in 7 days.
const forgiven = (r, n) => n - r.last === 2 && n - r.skip >= 7;
const alive = (r, n) => (r.last === n || r.last === n - 1 || forgiven(r, n) ? r.streak : 0);
const tries = (r, n) => (r.tday === n ? r.tries : 0);
const done = (r, n) => r.won === n;
// Records one finished match. Once the day is won, replays change nothing.
function record(o, n, won) {
  const r = read(o); if (done(r, n)) return r;
  r.tries = tries(r, n) + 1; r.tday = n; if (!won) return r;
  const on = alive(r, n); if (on && r.last !== n - 1) r.skip = n;
  r.streak = on + 1; r.last = r.won = n; r.best = Math.max(r.best, r.streak); return r;
}
globalThis.Daily = { day, left, villain, read, alive, tries, done, record, VILLAINS, TWISTS };
})();
