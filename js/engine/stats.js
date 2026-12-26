/* CappySimCoin – wskaźniki: indeks cen, inflacja, realna wartość gotówki, punkty. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {};

/** Uzupełnia indeks i inflację. Ceny po denominacji są przeliczane na pierwotne KB (unit), więc skreślenie zer nie udaje spadku cen. */
function index(history) {
  let base = null, prev = null;
  for (const h of history) {
    h.shown = h.price === null ? (prev === null ? null : prev / h.unit) : h.price;             // runda bez transakcji przejmuje cenę
    const p = h.price === null ? prev : h.price * h.unit;
    if (base === null && p !== null) base = p;
    h.priceIndex = base === null ? 100 : Math.round(1000 * p / base) / 10;
    h.inflationPct = prev === null || p === null ? null : Math.round(1000 * (p / prev - 1)) / 10;
    prev = p;
  }
}
/** Ostatnia cena w obecnych KB (null, gdy jeszcze nie było transakcji). */
function price(s) { const h = s.history[s.history.length - 1]; return h && h.shown !== null ? h.shown * h.unit / s.unit : null; }
const real = (s, id) => { const p = price(s); return p ? s.cash[id] / p : null; };
/** Szeregi do wykresu: cena i M jako indeksy (początek = 100). */
function series(s) {
  const m0 = s.config.groups.length * s.config.startCash;
  return { price: s.history.map(h => h.shown === null ? null : h.priceIndex), money: s.history.map(h => Math.round(1000 * h.M * (h.mUnit || h.unit) / m0) / 10) };
}
const printedShare = s => { const all = Object.values(s.issued).reduce((a, b) => a + b, 0); return (all - s.issued.A) / all; };
/** Punkty końcowe: zadowolenie + audyt + marchewki w spiżarni + tyle, ile marchewek da się kupić za gotówkę po ostatniej cenie. */
function ranking(s) {
  const rows = s.config.groups.map(g => { const r = real(s, g.id) || 0, savings = Math.floor(r + 1e-9); return { groupId: g.id, name: g.name, happiness: s.happiness[g.id], audit: s.auditBonus[g.id], pantry: s.carrots[g.id], savings, real: r, cash: s.cash[g.id], total: s.happiness[g.id] + s.auditBonus[g.id] + s.carrots[g.id] + savings }; });
  rows.sort((a, b) => b.total - a.total || b.real - a.real || a.groupId - b.groupId);
  rows.forEach((r, i) => { const p = rows[i - 1]; r.place = p && p.total === r.total && Math.abs(p.real - r.real) < 1e-9 ? p.place : i + 1; });
  return rows;
}
C.stats = { index, price, real, series, printedShare, ranking };
})(typeof window !== 'undefined' ? window : globalThis);
