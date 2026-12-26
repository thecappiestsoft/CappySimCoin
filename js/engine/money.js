/* CappySimCoin – banknoty: rozkład kwot, płacenie z wydawaniem reszty, wymiana w banku.
   Zbiór banknotów to obiekt nominał → liczba sztuk, np. {20: 2, 5: 1}. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {};
const BASE = [1, 5, 10, 20, 50, 100], BIG = [500, 1000, 10000];

const desc = notes => Object.keys(notes).map(Number).filter(d => notes[d] > 0).sort((a, b) => b - a);
const value = notes => Object.keys(notes).reduce((s, d) => s + d * notes[d], 0);
const pieces = notes => Object.values(notes).reduce((s, n) => s + n, 0);
const add = (to, notes, sign = 1) => { for (const d of Object.keys(notes)) { const n = (to[d] || 0) + sign * notes[d]; if (n) to[d] = n; else delete to[d]; } return to; };

/** Najmniej banknotów na daną kwotę, bez ograniczenia zapasu. */
function greedy(amount, denoms) {
  const out = {};
  for (const d of [...denoms].sort((a, b) => b - a)) { const n = Math.floor(amount / d); if (n) { out[d] = n; amount -= n * d; } }
  return out;
}

/** Paczka „z drobnymi”: tak dzieli kwotę, żeby dało się nią płacić. Nie schodzi poniżej nominału min. */
function pack(amount, denoms, min = 1) {
  const out = {}, ds = [...denoms].sort((a, b) => b - a), put = (d, n) => { if (n) out[d] = (out[d] || 0) + n; };
  let rem = amount;
  for (const d of ds) {
    if (d > 1 && d > amount * .4) continue;
    let n = Math.floor(rem / d);
    if (n > 1 && n * d === rem && d > Math.max(1, min)) n--;
    put(d, n); rem -= n * d;
  }
  return out;
}

/** Dokładna kwota z posiadanych banknotów (z nawrotami) albo null. Zwykle największe najpierw; small = najpierw drobne, żeby wracały do kasy. */
function exact(notes, amount, small) {
  const ds = small ? desc(notes).reverse() : desc(notes), rest = [], dead = new Set(); let s = 0;
  for (let i = ds.length - 1; i >= 0; i--) { s += ds[i] * notes[ds[i]]; rest[i] = s; }
  const go = (i, a) => {
    if (a === 0) return {};
    if (i >= ds.length || rest[i] < a || dead.has(i + ':' + a)) return null;
    const d = ds[i];
    for (let n = Math.min(notes[d], Math.floor(a / d)); n >= 0; n--) { const r = go(i + 1, a - n * d); if (r) { if (n) r[d] = n; return r; } }
    dead.add(i + ':' + a); return null;
  };
  return go(0, amount);
}

/** Zachłannie z posiadanych banknotów; short = kwota, której zabrakło, extra = najmniejszy wolny banknot większy od niej. */
function upTo(notes, amount) {
  const take = {}; let short = amount;
  for (const d of desc(notes)) { const n = Math.min(notes[d], Math.floor(short / d)); if (n) { take[d] = n; short -= n * d; } }
  const extra = desc(notes).reverse().find(d => d > short && notes[d] > (take[d] || 0));
  return { take, short, extra };
}

/** Wydaje kwotę z zapasu `from`. Gdy brakuje drobnych, rozmienia jeden banknot w banku (bank.swap). Zmienia `from`. */
function give(from, amount, denoms, bank) {
  let g = exact(from, amount), swap = null;
  if (!g) {
    const u = upTo(from, amount), d = u.extra;
    if (!d) throw new Error('money: brak pokrycia ' + amount + ' w ' + JSON.stringify(from));
    const lower = denoms.filter(x => x < d), into = add(greedy(u.short, lower), greedy(d - u.short, lower));
    bank.swap({ [d]: 1 }, into); add(from, { [d]: 1 }, -1); add(from, into);
    swap = { give: { [d]: 1 }, get: into };
    g = add(u.take, greedy(u.short, lower));
  }
  add(from, g, -1);
  return { notes: g, swap };
}

/** Kwota z równej części zapasu: tak, żeby każdej z `parts` osób starczyło podobnych banknotów. null, gdy się nie da. */
const fair = (from, amount, parts) => exact(Object.fromEntries(Object.entries(from).map(([d, n]) => [d, Math.floor(n / parts)])), amount);

/** Grupa płaci farmie: dokładnie albo z resztą. Zmienia oba zapasy. */
function pay(from, till, amount, denoms, bank) {
  if (!amount) return { notes: {}, change: {}, swap: null };
  const g = exact(from, amount, true);
  if (g) { add(from, g, -1); add(till, g); return { notes: g, change: {}, swap: null }; }
  const u = upTo(from, amount), notes = add(u.take, { [u.extra]: 1 });
  add(from, notes, -1); add(till, notes);
  const c = give(till, u.extra - u.short, denoms, bank);
  add(from, c.notes);
  return { notes, change: c.notes, swap: c.swap };
}

C.money = { BASE, BIG, desc, value, pieces, add, greedy, pack, exact, fair, give, pay };
})(typeof window !== 'undefined' ? window : globalThis);
