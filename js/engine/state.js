/* CappySimCoin – stan gry. Czysta funkcja reduce(stan, akcja) → nowy stan; pełny dziennik akcji pozwala cofać i sprawdzać zapis. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, M$ = C.money;
const clone = x => JSON.parse(JSON.stringify(x)), sum = o => Object.values(o).reduce((s, n) => s + n, 0);
const fail = code => { const e = new Error('game: ' + code); e.code = code; throw e; };

const LIMITS = { groups: [4, 8], startCash: [50, 500], supply: [2, 40], rounds: [4, 8] };
const defaultSupply = n => Math.ceil(1.5 * n);
const inRange = (v, [a, b]) => Number.isInteger(v) && v >= a && v <= b;

function checkConfig(c) {
  if (!c || !Array.isArray(c.groups) || !inRange(c.groups.length, LIMITS.groups)) fail('groups');
  if (c.groups.some((g, i) => g.id !== i + 1 || typeof g.name !== 'string')) fail('groups');
  for (const k of ['startCash', 'supply', 'rounds']) if (!inRange(c[k], LIMITS[k])) fail(k);
  if (!C.scenarios.byId(c.scenarioId)) fail('scenario');
}

const M = s => sum(s.cash) + s.farmCash;                                  // pieniądz w obiegu
const denoms = s => s.config.big && s.unit === 1 ? M$.BASE.concat(M$.BIG) : M$.BASE;
const supply = s => Math.max(1, Math.floor(s.config.supply * s.supplyFactor));
const wageOf = s => Math.floor(s.farmCash / s.config.groups.length);

/** Nowa gra. Kwota startowa wszystkich grup leży w kasie farmy i jest wypłacana jako pensja w rundzie 1,
    więc pierwsza wypłata nie tworzy pieniędzy. reserve = banknoty wydrukowane przed lekcją (planer). */
function create(config, seed, reserve) {
  config = clone(config); config.big = !!C.scenarios.byId(config.scenarioId) && !!C.scenarios.byId(config.scenarioId).big; checkConfig(config);
  const n = config.groups.length, zero = () => Object.fromEntries(config.groups.map(g => [g.id, 0]));
  const s = {
    version: 1, seed: seed >>> 0, config, round: 1, phase: 'wages', cash: zero(), carrots: zero(), happiness: zero(), auditBonus: zero(),
    farmCash: n * config.startCash, unit: 1, supplyFactor: 1, moneyBySeries: { A: n * config.startCash }, issued: { A: n * config.startCash },
    notes: { farm: {}, groups: Object.fromEntries(config.groups.map(g => [g.id, {}])) }, bankReserve: clone(reserve || { A: {} }), reserve0: clone(reserve || { A: {} }),
    orders: {}, wages: null, payments: null, eventDone: false, events: [], audits: [], history: [], actions: []
  };
  const p = M$.pack(config.startCash, denoms(s)); for (let i = 0; i < n; i++) { M$.add(s.notes.farm, p); takeFromBank(s, 'A', p); }
  return s;
}

function takeFromBank(s, series, notes) { M$.add(s.bankReserve[series] = s.bankReserve[series] || {}, notes, -1); }
/** Wymiana w banku: drobne idą z najstarszej ważnej serii, a oddany banknot wraca do tej samej koperty. */
function bankOf(s) { const first = Object.keys(s.moneyBySeries)[0]; return { swap(give, get) { const r = s.bankReserve[first] = s.bankReserve[first] || {}; M$.add(r, get, -1); M$.add(r, give); } }; }

function orderProblem(s, o) {
  if (!s.config.groups.some(g => g.id === o.groupId)) return 'group';
  if (!Number.isInteger(o.qty) || o.qty < 0 || o.qty > 99) return 'qty';
  if (o.qty === 0) return null;
  if (!Number.isInteger(o.maxPrice) || o.maxPrice < 1) return 'price';
  if (o.qty * o.maxPrice > s.cash[o.groupId]) return 'cash';
  return null;
}

/** Po akcji: kto ile ma w gotówce, tyle ma w banknotach, a M zmienia się tylko o to, co wynika z dodruku lub denominacji. */
function checkMoney(before, s, action) {
  const a = M(before), b = M(s);
  if (Object.values(s.cash).some(x => x < 0 || !Number.isInteger(x)) || s.farmCash < 0 || !Number.isInteger(s.farmCash)) fail('invariant-cash');
  if (action.type === 'PRINT_MONEY') { if (b !== a + action.amount) fail('invariant-print'); }
  else if (action.type === 'REDENOMINATE') { if (Math.abs(b - a / action.ratio) > (before.config.groups.length + 1) / 2) fail('invariant-redenomination'); }
  else if (action.type !== 'RUN_EVENT' && a !== b) fail('invariant-money');              // RUN_EVENT sprawdza każdą swoją akcję osobno
  if (sum(s.moneyBySeries) !== b) fail('invariant-series');
  if (M$.value(s.notes.farm) !== s.farmCash || s.config.groups.some(g => M$.value(s.notes.groups[g.id]) !== s.cash[g.id])) fail('invariant-notes');
}

const DO = {
  PAY_WAGES(s) {
    if (s.phase !== 'wages') fail('phase');
    const w = wageOf(s), list = s.config.groups.map((g, i) => { const same = M$.fair(s.notes.farm, w, s.config.groups.length - i), r = same ? { notes: M$.add({}, same), swap: null } : M$.give(s.notes.farm, w, denoms(s), bankOf(s)); if (same) M$.add(s.notes.farm, same, -1); M$.add(s.notes.groups[g.id], r.notes); s.cash[g.id] += w; s.farmCash -= w; return { groupId: g.id, amount: w, notes: r.notes, swap: r.swap }; });
    s.wages = { round: s.round, each: w, list }; s.payments = null; s.phase = 'orders';
  },
  SUBMIT_ORDER(s, a) {
    if (s.phase !== 'orders') fail('phase');
    const p = orderProblem(s, a.order); if (p) fail('order-' + p);
    s.orders[a.order.groupId] = { groupId: a.order.groupId, qty: a.order.qty, maxPrice: a.order.qty ? a.order.maxPrice : 0 };
  },
  CANCEL_ORDER(s, a) { if (s.phase !== 'orders') fail('phase'); delete s.orders[a.groupId]; },
  SETTLE(s) {
    if (s.phase !== 'orders') fail('phase');
    const orders = s.config.groups.map(g => s.orders[g.id]).filter(Boolean), Q = supply(s), r = C.market.clear(orders, Q, s.seed + s.round * 7919);
    const list = r.fills.filter(f => f.qty).map(f => { const p = M$.pay(s.notes.groups[f.groupId], s.notes.farm, f.paid, denoms(s), bankOf(s)); s.cash[f.groupId] -= f.paid; s.farmCash += f.paid; s.carrots[f.groupId] += f.qty; return Object.assign({ groupId: f.groupId, qty: f.qty, amount: f.paid }, p); });
    s.payments = { round: s.round, price: r.price, list };
    s.history.push({ round: s.round, orders, price: r.price, sold: r.sold, demand: r.demand, supply: Q, fills: r.fills, wages: Object.fromEntries(s.config.groups.map(g => [g.id, s.wages.each])), M: M(s), unit: s.unit, priceIndex: 0, inflationPct: null });
    C.stats.index(s.history); s.orders = {}; s.phase = 'settle';
  },
  EAT(s) {
    if (s.phase !== 'settle') fail('phase');
    s.config.groups.forEach(g => { if (s.carrots[g.id] > 0) { s.carrots[g.id]--; s.happiness[g.id]++; } else s.happiness[g.id]--; });
    s.history[s.history.length - 1].happiness = clone(s.happiness); s.phase = 'eat';
  },
  NEXT(s) {
    if (s.phase === 'eat') { s.phase = 'event'; s.eventDone = !C.scenarios.at(s.config, s.round).length; }
    else if (s.phase === 'event' && s.eventDone) { if (s.round >= s.config.rounds) s.phase = 'done'; else { s.round++; s.phase = 'wages'; s.payments = null; s.eventDone = false; } }
    else fail('phase');
  },
  RUN_EVENT(s, a) {
    if (s.phase !== 'event' || s.eventDone) fail('phase');
    for (const e of C.scenarios.at(s.config, s.round)) { const x = C.scenarios.concrete(e, s, a.to), was = copy(s); DO[x.type](s, x); checkMoney(was, s, x); }
    s.eventDone = true;
  },
  PRINT_MONEY(s, a) {
    if (s.phase === 'done') fail('phase');
    if (!Number.isInteger(a.amount) || a.amount < 1 || a.amount > 1e7 || !/^[A-Z]$/.test(a.series)) fail('print');
    const g = s.config.groups, ds = denoms(s), get = {};
    const hand = (id, x) => { if (!x) return; const p = M$.pack(x, ds, x * .1); takeFromBank(s, a.series, p); M$.add(id === 'farm' ? s.notes.farm : s.notes.groups[id], p); if (id === 'farm') s.farmCash += x; else s.cash[id] += x; get[id] = { amount: x, notes: p }; };
    if (a.to === 'all') { const x = Math.floor(a.amount / g.length); g.forEach(q => hand(q.id, x)); hand('farm', a.amount - x * g.length); }
    else if (a.to === 'farm' || g.some(q => q.id === a.to)) hand(a.to, a.amount); else fail('print');
    s.moneyBySeries[a.series] = (s.moneyBySeries[a.series] || 0) + a.amount; s.issued[a.series] = (s.issued[a.series] || 0) + a.amount * s.unit;
    note(s, { type: 'PRINT_MONEY', amount: a.amount, to: a.to, series: a.series, get, manual: !a.card, card: a.card || null });
  },
  SUPPLY_SHOCK(s, a) {
    if (s.phase === 'done') fail('phase');
    if (!(a.factor >= .1 && a.factor <= 3)) fail('supply');
    s.supplyFactor = a.factor; note(s, { type: 'SUPPLY_SHOCK', factor: a.factor, supply: supply(s), manual: !a.card, card: a.card || null });
  },
  REDENOMINATE(s, a) {
    if (s.phase === 'done' || s.phase === 'orders') fail('phase');
    if (![10, 100, 1000].includes(a.ratio) || !/^[A-Z]$/.test(a.newSeries) || s.moneyBySeries[a.newSeries]) fail('redenominate');
    const r = a.ratio, get = {}; s.unit *= r;
    s.config.groups.forEach(g => { const old = s.cash[g.id], x = Math.round(old / r), p = M$.pack(x, M$.BASE); s.cash[g.id] = x; s.notes.groups[g.id] = p; takeFromBank(s, a.newSeries, p); get[g.id] = { old, amount: x, notes: M$.add({}, p) }; });
    { const x = Math.round(s.farmCash / r), p = M$.pack(x, M$.BASE); get.farm = { old: s.farmCash, amount: x, notes: M$.add({}, p) }; s.farmCash = x; s.notes.farm = p; takeFromBank(s, a.newSeries, p); }
    for (const k of Object.keys(s.bankReserve)) if (s.moneyBySeries[k] !== undefined) delete s.bankReserve[k];
    s.moneyBySeries = { [a.newSeries]: M(s) };
    note(s, { type: 'REDENOMINATE', ratio: r, series: a.newSeries, get, manual: !a.card, card: a.card || null });
  },
  AUDIT(s, a) {
    if (s.phase === 'done' || s.phase === 'orders') fail('phase');
    const rows = s.config.groups.map(g => { const c = a.counted[g.id], app = s.cash[g.id], ok = c === app, first = ok && !s.auditBonus[g.id]; if (c !== null && c !== undefined && (!Number.isInteger(c) || c < 0)) fail('audit'); if (first) s.auditBonus[g.id] = 1; return { groupId: g.id, counted: c === undefined ? null : c, app, ok, bonus: first }; });
    s.audits.push({ round: s.round, rows });
  }
};
function note(s, e) { e.round = s.round; s.events.push(e); const h = s.history[s.history.length - 1]; if (h) { h.M = M(s); h.mUnit = s.unit; h.event = h.event ? h.event + '+' + e.type : e.type; } }

/** Kopia robocza. Dziennik, konfiguracja i zapas początkowy nigdy nie są zmieniane w miejscu, więc nie trzeba ich kopiować. */
function copy(s) { const { actions, config, reserve0, ...rest } = s; return Object.assign(clone(rest), { actions, config, reserve0 }); }

function reduce(state, action) {
  if (action.type === 'UNDO') return undo(state, action.scope);
  if (!Object.prototype.hasOwnProperty.call(DO, action.type)) fail('action');
  const s = copy(state); DO[action.type](s, action); checkMoney(state, s, action);
  s.actions = state.actions.concat(clone(action)); return s;
}

const replay = (g, actions) => actions.reduce(reduce, create(g.config, g.seed, g.reserve0));
/** scope: 'step' – ostatnia czynność; 'round' – od początku bieżącej rundy, a gdy właśnie się zaczęła, od początku poprzedniej. */
function undo(s, scope) {
  const a = s.actions; if (!a.length) return s;
  let cut = a.length - 1;
  if (scope === 'round') { const starts = [0]; let ph = 'eat'; a.forEach((x, i) => { if (x.type === 'NEXT') { if (ph === 'event') starts.push(i + 1); ph = ph === 'eat' ? 'event' : 'eat'; } }); const last = starts.filter(i => i < a.length); cut = last[last.length - 1]; }
  return replay(s, a.slice(0, cut));
}

/** Zapis z pliku: odtwarza grę z dziennika i porównuje. Rzuca błąd, gdy plik jest uszkodzony lub zmieniony ręcznie. */
function restore(g) {
  if (!g || g.version !== 1 || !Array.isArray(g.actions) || g.actions.length > 5000) fail('file');
  const r = replay(g, g.actions); if (canon(r) !== canon(g)) fail('file'); return r;
}
const canon = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v);

/** To, co wolno zobaczyć na rzutniku: bez treści zleceń, bez dziennika i bez nazwy scenariusza. */
function publicView(s) {
  const p = clone(s); p.ordered = Object.keys(s.orders).map(Number); delete p.orders; delete p.actions; delete p.reserve0; delete p.bankReserve; delete p.seed;
  p.history.forEach(h => { delete h.orders; });
  if (s.phase !== 'done') delete p.config.scenarioId;
  p.supply = supply(s); p.M = M(s); return p;
}

/** Zlecenie z telefonów: zastępuje w dzienniku wcześniejsze zlecenie tej grupy z tej samej fazy, żeby setki poprawek nie wydłużały zapisu. */
function resubmit(s, order) {
  const r = reduce(s, { type: 'SUBMIT_ORDER', order }), a = r.actions;
  for (let i = a.length - 2; i >= 0 && ['SUBMIT_ORDER', 'CANCEL_ORDER', 'PRINT_MONEY', 'SUPPLY_SHOCK'].includes(a[i].type); i--) if ((a[i].type === 'SUBMIT_ORDER' ? a[i].order.groupId : a[i].type === 'CANCEL_ORDER' ? a[i].groupId : 0) === order.groupId) r.actions.splice(i, 1);
  return r;
}

C.game = { LIMITS, resubmit, defaultSupply, create, reduce, undo, replay, restore, publicView, M, supply, denoms, wageOf, orderProblem, clone, canon };
})(typeof window !== 'undefined' ? window : globalThis);
