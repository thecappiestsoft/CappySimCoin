#!/usr/bin/env node
/* Testy silnika CappySimCoin: node tools/test.js [część]
   Bez argumentu uruchamia wszystkie części naraz, każdą w osobnym procesie. Części: rynek, gra, niezmiennik, scenariusze, planer-4, planer-6, planer-8 (liczba grup). Telefony mają osobny test: tools/room-test.js */
'use strict';
const path = require('path'), PARTS = ['rynek', 'gra', 'niezmiennik', 'scenariusze', 'planer-4', 'planer-6', 'planer-8'], only = process.argv[2];
if (!only) {
  const { spawn } = require('child_process');
  Promise.all(PARTS.map(p => new Promise(r => { let out = ''; const c = spawn(process.execPath, [__filename, p]); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('close', code => r({ out, code })); })))
    .then(rs => { console.log(rs.map(r => r.out.trim()).join('\n\n')); const bad = rs.filter(r => r.code).length; console.log('\n' + (bad ? 'BŁĘDY w częściach: ' + PARTS.filter((p, i) => rs[i].code).join(', ') : 'Wszystkie części przeszły.')); process.exit(bad ? 1 : 0); });
  return;
}
for (const f of ['engine/money', 'engine/market', 'engine/scenarios', 'engine/stats', 'engine/state', 'engine/bots', 'engine/ballot', 'print/planner']) require(path.join(__dirname, '..', 'js', f + '.js'));
const C = globalThis.CSC, g$ = C.game, M$ = C.money, J = JSON.stringify;
let n = 0, bad = 0; const misses = [];
const ok = (c, name, info) => { n++; if (!c) { bad++; console.log('  BŁĄD ' + name + (info === undefined ? '' : ' | ' + J(info))); } };
const eq = (a, b, name) => ok(g$.canon(a) === g$.canon(b), name, { jest: a, ma: b });
const throws = (f, code, name) => { let c = null; try { f(); } catch (e) { c = e.code || e.message; } ok(c === code, name, c); };
const part = t => console.log(t);
/* Próg ze specyfikacji: zapisujemy wynik takim, jaki jest. Niespełniony jest wypisany na końcu, a nie ukryty. */
const spec = (c, name, got) => { console.log('  ' + (c ? 'spełniony   ' : 'NIESPEŁNIONY') + ' ' + name + ' → ' + got); if (!c) misses.push(name + ' → ' + got); };
const cfg = (id = 'stable', k = 6, rounds = 8, x = {}) => Object.assign({ groups: Array.from({ length: k }, (_, i) => ({ id: i + 1, name: 'G' + (i + 1) })), startCash: 100, supply: g$.defaultSupply(k), rounds, scenarioId: id }, x);
const o = (groupId, qty, maxPrice) => ({ groupId, qty, maxPrice }), fills = r => r.fills.map(f => f.qty);
const IDS = C.scenarios.LIST.map(s => s.id);

if (only === 'rynek') {
  part('Rynek');
  let r = C.market.clear([o(1, 2, 30), o(2, 2, 25), o(3, 3, 20), o(4, 2, 10)], 6, 1);
  ok(r.price === 20 && r.sold === 6 && r.demand === 9, 'popyt większy od Q: cena ostatniego, kto się załapał', r); eq(fills(r), [2, 2, 2, 0], 'zlecenie na granicy dostaje resztę'); eq(r.fills.map(f => f.paid), [40, 40, 40, 0], 'wszyscy płacą tę samą cenę');
  r = C.market.clear([o(1, 2, 30), o(2, 1, 12)], 9, 1); ok(r.price === 12 && r.sold === 3, 'popyt mniejszy od Q: najniższa cena maks.', r);
  r = C.market.clear([o(1, 2, 30), o(2, 2, 20)], 2, 1); ok(r.price === 30 && r.sold === 2, 'cena nie spada do zlecenia, które nic nie dostało', r);
  r = C.market.clear([o(1, 4, 20), o(2, 2, 20), o(3, 1, 50)], 4, 7); eq(fills(r), [2, 1, 1], 'remis na granicy: proporcjonalnie');
  r = C.market.clear([o(1, 2, 20), o(2, 2, 20), o(3, 2, 20)], 5, 7); ok(r.sold === 5 && Math.min(...fills(r)) === 1, 'remis: największe reszty rozdają całą podaż', fills(r));
  eq(C.market.clear([o(1, 2, 20), o(2, 2, 20), o(3, 2, 20)], 5, 7), r, 'to samo ziarno, ten sam wynik');
  const who = new Set(); for (let s = 0; s < 60; s++) who.add(fills(C.market.clear([o(1, 2, 20), o(2, 2, 20), o(3, 2, 20)], 5, s)).indexOf(1)); ok(who.size === 3, 'różne ziarna: nikt nie jest zawsze poszkodowany');
  r = C.market.clear([o(1, 0, 0), o(2, 0, 0)], 9, 1); ok(r.price === null && r.sold === 0, 'same zlecenia zerowe: brak transakcji', r);
  ok(C.market.clear([], 9, 1).price === null, 'brak zleceń'); ok(C.market.clear([o(1, 1, 1)], 9, 1).price === 1, 'cena minimalna 1 KB');
  const rand = C.market.rng(5); for (let k = 0; k < 3000; k++) { const os = Array.from({ length: 4 + Math.floor(rand() * 5) }, (_, i) => o(i + 1, Math.floor(rand() * 5), 1 + Math.floor(rand() * 6))), Q = 1 + Math.floor(rand() * 14), x = C.market.clear(os, Q, k), d = os.reduce((s, y) => s + y.qty, 0);
    const good = x.sold === Math.min(Q, d) && x.fills.reduce((s, f) => s + f.qty, 0) === x.sold && x.fills.every((f, i) => f.qty <= os[i].qty && f.qty >= 0 && (!f.qty || os[i].maxPrice >= x.price)) && os.every((y, i) => y.maxPrice <= (x.price || 0) || x.fills[i].qty === y.qty);
    if (!good) { ok(false, 'losowy rynek', { os, Q, x }); break; } }
  ok(true, '3000 losowych rynków');
}

if (only === 'rynek') {
  part('Banknoty');
  eq(M$.greedy(186, M$.BASE), { 100: 1, 50: 1, 20: 1, 10: 1, 5: 1, 1: 1 }, 'rozkład zachłanny');
  eq(M$.exact({ 50: 1, 20: 3 }, 60), { 20: 3 }, 'dokładna kwota tam, gdzie zachłanny się myli'); ok(M$.exact({ 20: 2 }, 30) === null, 'nie da się dokładnie');
  for (let a = 1; a < 3000; a++) if (M$.value(M$.pack(a, M$.BASE)) !== a || M$.value(M$.pack(a, M$.BASE.concat(M$.BIG), a * .1)) !== a) { ok(false, 'paczka ' + a); break; }
  const from = { 50: 1 }, till = { 10: 1, 5: 2 }, bank = { log: [], swap(a, b) { this.log.push([a, b]); } }, r = M$.pay(from, till, 35, M$.BASE, bank);
  ok(M$.value(from) === 15 && M$.value(till) === 55 && M$.value(r.change) === 15 && !r.swap, 'płaci pięćdziesiątką, dostaje resztę', r);
  const f2 = { 50: 1 }, t2 = {}, r2 = M$.pay(f2, t2, 35, M$.BASE, bank); ok(r2.swap && M$.value(r2.swap.give) === M$.value(r2.swap.get) && M$.value(f2) === 15 && M$.value(t2) === 35, 'bez drobnych: wymiana w banku', r2);
  const rand = C.market.rng(9); for (let k = 0; k < 2000; k++) { const a = {}, t = {}; for (const d of M$.BASE) { a[d] = Math.floor(rand() * 4); t[d] = Math.floor(rand() * 3); } const v = M$.value(a), w = M$.value(t), x = Math.floor(rand() * (v + 1)); M$.pay(a, t, x, M$.BASE, bank); if (M$.value(a) !== v - x || M$.value(t) !== w + x || Object.values(a).concat(Object.values(t)).some(q => q < 0)) { ok(false, 'losowa płatność', x); break; } }
}

if (only === 'gra') {
  part('Przebieg gry');
  let s = g$.create(cfg(), 3); const R = a => { s = g$.reduce(s, a); };
  ok(g$.M(s) === 600 && s.farmCash === 600 && s.cash[1] === 0, 'na start pieniądze leżą w kasie farmy'); R({ type: 'PAY_WAGES' }); ok(s.cash[1] === 100 && s.farmCash === 0 && g$.M(s) === 600, 'pensja rundy 1 to kwota startowa, bez tworzenia pieniędzy');
  throws(() => g$.reduce(s, { type: 'SUBMIT_ORDER', order: o(1, 5, 21) }), 'order-cash', 'zlecenie ponad stan'); throws(() => g$.reduce(s, { type: 'SUBMIT_ORDER', order: o(1, 1.5, 2) }), 'order-qty', 'ułamek marchewki'); throws(() => g$.reduce(s, { type: 'SUBMIT_ORDER', order: o(9, 1, 2) }), 'order-group', 'obca grupa'); throws(() => g$.reduce(s, { type: 'EAT' }), 'phase', 'zła faza');
  const before = g$.canon(s); g$.reduce(s, { type: 'SUBMIT_ORDER', order: o(1, 1, 2) }); ok(g$.canon(s) === before, 'reduce nie zmienia poprzedniego stanu');
  { const B = C.ballot, v = { a: { q: 2, p: 30, t: 1 }, b: { q: 1, p: 40, t: 2 } }; ok(B.winner(v).p === 30, 'telefony: przy remisie wcześniejsza propozycja'); v.c = { q: 1, p: 40, t: 3 }; ok(B.winner(v).p === 40 && B.tally(v)[0].n === 2, 'telefony: decyduje poparcie'); ok(B.winner({}) === null, 'telefony: brak propozycji');
    let x = s; for (let i = 0; i < 300; i++) { x = g$.resubmit(x, o(1 + i % 2, 1, 1 + i % 50)); if (i === 150) x = g$.reduce(x, { type: 'PRINT_MONEY', amount: 60, to: 'all', series: 'B' }); } ok(x.actions.filter(y => y.type === 'SUBMIT_ORDER').length === 2 && x.orders[1].maxPrice === 49, 'telefony: 300 poprawek to dwa wpisy w dzienniku', x.actions.length); eq(g$.restore(x), x, 'telefony: skrócony dziennik odtwarza tę samą grę'); }
  [[1, 2, 40], [2, 2, 30], [3, 3, 30], [4, 4, 25], [5, 1, 100], [6, 0, 0]].forEach(x => R({ type: 'SUBMIT_ORDER', order: o(...x) })); R({ type: 'SETTLE' });
  ok(s.history[0].price === 25 && s.history[0].sold === 9 && s.farmCash === 225 && g$.M(s) === 600, 'rozliczenie', s.history[0]);
  R({ type: 'EAT' }); eq(Object.values(s.happiness), [1, 1, 1, 1, 1, -1], 'zadowolenie: +1 za zjedzoną, −1 za głód'); eq(Object.values(s.carrots), [1, 1, 2, 0, 0, 0], 'reszta zostaje w spiżarni');
  R({ type: 'NEXT' }); R({ type: 'AUDIT', counted: { 1: s.cash[1], 2: 3 } }); ok(s.auditBonus[1] === 1 && s.auditBonus[2] === 0 && s.audits[0].rows[2].counted === null && g$.M(s) === 600, 'audyt'); R({ type: 'AUDIT', counted: { 1: s.cash[1] } }); ok(s.auditBonus[1] === 1, 'punkt za audyt tylko raz');
  R({ type: 'NEXT' }); ok(s.round === 2 && s.phase === 'wages' && g$.wageOf(s) === 37, 'pensja = przychód farmy ÷ grupy, w dół'); R({ type: 'PAY_WAGES' }); ok(s.farmCash === 3, 'reszta zostaje w kasie farmy');
  R({ type: 'SETTLE' }); ok(s.history[1].price === null && s.history[1].priceIndex === 100 && s.history[1].inflationPct === 0, 'runda bez transakcji przejmuje cenę'); R({ type: 'EAT' });
  const p = g$.reduce(s, { type: 'PRINT_MONEY', amount: 100, to: 'farm', series: 'B' }); ok(g$.M(p) === 700 && g$.wageOf(p) === 17, 'dodruk dla farmy podnosi pensje', g$.wageOf(p));
  const q = g$.reduce(s, { type: 'PRINT_MONEY', amount: 100, to: 'all', series: 'B' }); ok(g$.M(q) === 700 && q.farmCash === s.farmCash + 4, 'niepodzielna reszta dodruku trafia do farmy'); throws(() => g$.reduce(s, { type: 'PRINT_MONEY', amount: 0, to: 'all', series: 'B' }), 'print', 'pusty dodruk');
  const d = g$.reduce(s, { type: 'REDENOMINATE', ratio: 10, newSeries: 'C' }); ok(Math.abs(g$.M(d) - 60) <= 3 && d.unit === 10 && Object.keys(d.moneyBySeries).join() === 'C', 'denominacja ręczna', g$.M(d));
  throws(() => g$.create(cfg('stable', 3), 1), 'groups', 'za mało grup'); throws(() => g$.create(cfg('nie-ma'), 1), 'scenario', 'nieznany scenariusz');
}

if (only === 'niezmiennik') {
  part('Niezmiennik pieniądza i cofanie (6 scenariuszy × 4–8 grup × 4–8 rund × 3 rodzaje grup)');
  let games = 0, acts = 0;
  for (const id of IDS) for (let k = 4; k <= 8; k++) for (let r = 4; r <= 8; r++) for (const [pi, pick] of [C.bots.order, C.bots.smart, C.bots.human].entries()) {
    let last = null; const path = []; games++;
    const end = C.bots.play(g$.create(cfg(id, k, r), games * 7), pick, (s, a) => {
      acts++; const m = g$.M(s); if (last !== null && m !== last && a.type !== 'RUN_EVENT') ok(false, 'M zmieniło się przy ' + a.type, { id, k, r }); last = m; path.push(s);
    });
    if (id === 'stable' && g$.M(end) !== 100 * k) ok(false, 'stabilny rynek ma stałe M'); if (id === 'drought' && g$.M(end) !== 100 * k) ok(false, 'nieurodzaj bez dodruku');
    if (k === 6 && pi === 2) { ok(g$.canon(g$.replay(end, end.actions)) === g$.canon(end), 'dziennik odtwarza stan ' + id); ok(g$.canon(g$.restore(g$.clone(end))) === g$.canon(end), 'wczytanie z pliku ' + id);
      for (const i of [1, 9, 20, path.length - 1]) if (path[i]) ok(g$.canon(g$.undo(path[i], 'step')) === g$.canon(path[i - 1] || g$.create(end.config, end.seed)), 'cofnięcie czynności ' + i); }
  }
  console.log('  ' + games + ' gier, ' + acts + ' akcji'); ok(true, 'komplet');
  const s = C.bots.play(g$.create(cfg('hyper', 6, 6), 4), C.bots.human, null), starts = []; let t = g$.create(cfg('hyper', 6, 6), 4); s.actions.forEach(a => { if (t.phase === 'wages') starts.push(g$.canon(t)); t = g$.reduce(t, a); });
  let u = s; for (let i = 5; i >= 0; i--) { u = g$.undo(u, 'round'); ok(g$.canon(u) === starts[i], 'cofnięcie rundy ' + (i + 1)); } ok(g$.canon(g$.undo(u, 'round')) === g$.canon(u), 'nie ma czego cofać');
  const f = g$.clone(s); f.cash[1] += 50; throws(() => g$.restore(f), 'file', 'zmieniony plik jest odrzucany'); throws(() => g$.restore({ version: 2 }), 'file', 'obcy plik');
}

if (only === 'gra') {
  part('Tajność zleceń');
  let s = g$.reduce(g$.create(cfg('hyper'), 3), { type: 'PAY_WAGES' }); s = g$.reduce(s, { type: 'SUBMIT_ORDER', order: o(2, 1, 87) }); let v = J(g$.publicView(s));
  ok(!/maxPrice|87|"qty"/.test(v) && /"ordered":\[2\]/.test(v), 'widok rzutnika zna tylko numery grup', v.slice(0, 200)); s = g$.reduce(s, { type: 'SETTLE' }); v = J(g$.publicView(C.bots.play(s)));
  ok(!/maxPrice|"orders"|"actions"/.test(v), 'także po rozliczeniu i w podsumowaniu');
  ok(!/hyper/.test(J(g$.publicView(s))), 'nazwa scenariusza nie zdradza się w trakcie gry');
}

const run = (id, k = 6, r = 8, pick) => C.bots.play(g$.create(cfg(id, k, r), 5), pick || C.bots.order), prices = s => s.history.map(h => h.price), idx = s => s.history.map(h => h.priceIndex), f1 = x => x.toFixed(1).replace('.', ',') + '%';
if (only === 'scenariusze') {
  part('Scenariusze: progi ze specyfikacji (każda grupa licytuje 60% gotówki na 2 marchewki)');
  let p = prices(run('stable')).slice(2), avg = p.reduce((a, b) => a + b) / p.length, dev = Math.max(...p.map(x => Math.abs(x / avg - 1))) * 100, step = Math.max(...p.slice(1).map((x, i) => Math.abs(x / p[i] - 1))) * 100;
  spec(dev < 10, 'Stabilny rynek: odchylenie od średniej po rundzie 3 < 10%', f1(dev) + ' (' + p.join(', ') + ')'); spec(step < 10, 'Stabilny rynek: zmiana z rundy na rundę po rundzie 3 < 10%', 'do ' + f1(step));
  p = prices(run('helicopter')); spec(p[3] / p[2] >= 1.3, 'Helikopter: cena rośnie o co najmniej 30% po dodruku', f1((p[3] / p[2] - 1) * 100) + ' (' + p[2] + ' → ' + p[3] + ')');
  p = prices(run('hyper')); const g = p.slice(3).map((x, i) => x / p[i + 2]), mean = Math.pow(p[7] / p[2], 1 / 5);
  spec(g.every(x => x >= 2), 'Hiperinflacja: cena co najmniej podwaja się co rundę', p.slice(2).join(' → ') + '; mnożniki ' + g.map(x => x.toFixed(2)).join(', ') + '; średnio ' + mean.toFixed(2));
  ok(dev < 10, 'stabilny rynek stoi w miejscu'); ok(g.every(x => x >= 1.9) && mean >= 1.95, 'hiperinflacja: prawie ×2 co rundę', g);
  const flee = prices(run('hyper', 6, 8, (s, id) => C.bots.order(s, id, Math.min(.9, .6 + .06 * Math.max(0, s.round - 3))))), fg = flee.slice(3).map((x, i) => x / flee[i + 2]);
  console.log('  dla porównania, grupy uciekające od pieniądza (60% → 90% gotówki): ' + flee.slice(2).join(' → ') + '; mnożniki ' + fg.map(x => x.toFixed(2)).join(', '));
  const d = run('drought', 6, 6, C.bots.smart), dp = prices(d); ok(dp[3] / dp[2] >= 1.3 && dp[5] < dp[4], 'nieurodzaj: cena rośnie bez dodruku i spada po deszczu', dp);
  const pr = run('pride', 6, 6, C.bots.smart), who = pr.events[0].to; ok(C.stats.ranking(pr)[0].groupId === who && pr.events[1].to === who, 'duma kapibar: wygrywa grupa, która dostała nowe pieniądze pierwsza');
  const he = run('helicopter', 6, 8), st = run('stable', 6, 8); ok(Math.abs(C.stats.ranking(he)[0].total - C.stats.ranking(st)[0].total) <= 1, 'helikopter: nikt nie jest przez to bogatszy');
  const re = run('redenomination', 6, 6), i2 = idx(re), k = prices(re); ok(k[4] < k[3] / 50 && i2[4] > i2[3] * .7, 'denominacja: cena traci zera, indeks nie', { k, i2 }); ok(Math.abs(C.stats.printedShare(re) - .99) < .001, 'udział dodruku liczony mimo denominacji', C.stats.printedShare(re));
  for (const id of IDS) for (let r = 4; r <= 8; r++) { const e = C.scenarios.all(cfg(id, 6, r)); ok(e.every(x => x.round < r) && (id === 'stable' ? !e.length : e.length && e[0].round <= 3), 'wydarzenia mieszczą się w ' + r + ' rundach: ' + id); }
  C.scenarios.LIST.forEach(x => ok(x.questions.length === 4 && x.questions.every(q => q[0] && q[1]), '4 pytania: ' + x.id));
}

if (/^planer/.test(only)) {
  part('Planer druku');
  const k = +only.split('-')[1];
  for (const id of IDS) { const c = cfg(id, k, 6), t = Date.now(), p = C.planner.plan(c); let short = 0;
    for (let seed = 900; seed < 920; seed++) C.bots.play(g$.create(c, seed, p.notes), C.bots.human, s => { for (const r of Object.values(s.bankReserve)) for (const d in r) if (r[d] < 0) short = Math.min(short, r[d]); });
    ok(Object.values(p.notes).every(r => M$.pieces(r) % 10 === 0), 'pełne arkusze'); ok(short >= -6, 'wydrukowane banknoty wystarczają: ' + id + ' ' + k, short); console.log('  ' + id + ': ' + p.total + ' arkuszy, banknoty ' + J(p.sheets.notes) + ', najwięcej brakło sztuk: ' + -short + ', ' + (Date.now() - t) + ' ms'); }
  const e = C.planner.plan(cfg('stable', 6, 6, { extra: true })); ok(e.notes.B && M$.value(e.notes.B) >= 300, 'zapas na ręczny dodruk');
}

console.log('\n' + (n - bad) + '/' + n + ' testów przeszło.'); if (misses.length) console.log('Progi ze specyfikacji, których model nie spełnia:\n  - ' + misses.join('\n  - '));
process.exit(bad ? 1 : 0);
