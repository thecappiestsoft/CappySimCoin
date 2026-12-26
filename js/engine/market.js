/* CappySimCoin – rozliczenie rynku jedną ceną. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {};

/** Liczby losowe z ziarna, żeby cofnięcie i powtórzenie rundy dawało ten sam wynik. */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Podział `units` sztuk proporcjonalnie do zamówień, metodą największych reszt. Równe reszty rozstrzyga los z ziarna. */
function share(tier, units, rand) {
  const want = tier.reduce((s, o) => s + o.qty, 0);
  const rows = tier.map(o => { const x = units * o.qty / want, n = Math.floor(x + 1e-9); return { o, n, r: x - n, k: rand() }; });
  let left = units - rows.reduce((s, r) => s + r.n, 0);
  [...rows].sort((a, b) => Math.abs(b.r - a.r) > 1e-9 ? b.r - a.r : a.k - b.k).forEach(r => { if (left > 0 && r.n < r.o.qty) { r.n++; left--; } });
  return rows;
}

/** orders: [{groupId, qty, maxPrice}], supply: Q → {price, sold, fills, demand}. Cena to najniższa cena maks. wśród tych, którzy coś dostali. */
function clear(orders, supply, seed) {
  const rand = rng(seed), live = orders.filter(o => o.qty > 0 && o.maxPrice >= 1).sort((a, b) => b.maxPrice - a.maxPrice || a.groupId - b.groupId);
  const got = {}; let left = supply, price = null;
  for (let i = 0; i < live.length && left > 0;) {
    const p = live[i].maxPrice, tier = []; while (i < live.length && live[i].maxPrice === p) tier.push(live[i++]);
    const want = tier.reduce((s, o) => s + o.qty, 0);
    if (want <= left) tier.forEach(o => { got[o.groupId] = o.qty; }); else share(tier, left, rand).forEach(r => { got[r.o.groupId] = r.n; });
    left -= Math.min(want, left); price = p;
  }
  const fills = orders.map(o => ({ groupId: o.groupId, qty: got[o.groupId] || 0, paid: (got[o.groupId] || 0) * (price || 0) }));
  return { price, sold: supply - left, demand: live.reduce((s, o) => s + o.qty, 0), fills };
}

C.market = { rng, clear };
})(typeof window !== 'undefined' ? window : globalThis);
