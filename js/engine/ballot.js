/* CappySimCoin – jedno zlecenie z propozycji wielu osób: wygrywa liczba z największym poparciem, przy remisie wcześniejsza. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {};
const same = (a, b) => !!a && !!b && a.q === b.q && a.p === b.p;
/** votes: { osoba: {q, p, t} } → [{q, p, n, t}] od najbardziej popieranej. */
function tally(votes) {
  const m = new Map();
  for (const v of Object.values(votes || {})) { const k = v.q + ':' + v.p, e = m.get(k); if (e) { e.n++; e.t = Math.min(e.t, v.t); } else m.set(k, { q: v.q, p: v.p, n: 1, t: v.t }); }
  return [...m.values()].sort((a, b) => b.n - a.n || a.t - b.t);
}
C.ballot = { same, tally, winner: v => tally(v)[0] || null };
})(typeof window !== 'undefined' ? window : globalThis);
