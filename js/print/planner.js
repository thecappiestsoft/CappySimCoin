/* CappySimCoin – planer druku: ile banknotów, żetonów i kart przygotować dla scenariusza.
   Rozgrywa grę automatycznymi grupami i zapisuje, ilu sztuk najwięcej brakowało w kopercie banku. Do wyniku dodaje rezerwę. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, g$ = C.game, M$ = C.money, RESERVE = 1.2;
const PER = { note: 10, token: 20, order: 4, card: 2, event: 4 };

function notes(config) {
  const need = {};
  const look = s => { for (const [k, r] of Object.entries(s.bankReserve)) { const t = need[k] = need[k] || {}; for (const d in r) if (-r[d] > (t[d] || 0)) t[d] = -r[d]; } };
  for (const [pick, games] of [[C.bots.order, 2], [C.bots.smart, 2], [C.bots.human, 16]]) for (let seed = 1; seed <= games; seed++) { const s = g$.create(config, seed * 101, { A: {} }); look(s); C.bots.play(s, pick, look); }
  if (config.extra) { const n = config.groups.length, s = g$.create(config, 1, { A: {} }), x = Math.ceil(config.startCash / 2); need[C.scenarios.freeSeries(s)] = Object.fromEntries(Object.entries(M$.pack(x, g$.denoms(s), x * .1)).map(([d, k]) => [d, k * n])); }
  const out = {};
  for (const k of Object.keys(need).sort()) {
    const r = out[k] = {}; for (const d of Object.keys(need[k])) r[d] = Math.ceil(need[k][d] * RESERVE - 1e-9);
    const ds = Object.keys(r).map(Number).sort((a, b) => a - b); for (let i = 0; ds.length && M$.pieces(r) % PER.note; i++) r[ds[i % ds.length]]++;        // pełne arkusze
  }
  return out;
}

function harvest(config) { let f = 1, sum = 0; const ev = C.scenarios.all(config); for (let r = 1; r <= config.rounds; r++) { sum += Math.max(1, Math.floor(config.supply * f)); ev.filter(e => e.round === r && e.type === 'SUPPLY_SHOCK').forEach(e => { f = e.factor; }); } return sum; }

/** → {notes: {seria: {nominał: sztuki}}, tokens, orders, cards, events, sheets: {...}, total} */
function plan(config) {
  config = Object.assign({}, config, { big: !!C.scenarios.byId(config.scenarioId).big });
  const p = { notes: notes(config) }, n = config.groups.length, up = (x, k) => Math.ceil(x / k);
  p.tokens = up(harvest(config) * RESERVE - 1e-9, PER.token) * PER.token; p.orders = n * config.rounds; p.cards = n; p.events = C.scenarios.all(config).length;
  p.sheets = { notes: Object.fromEntries(Object.entries(p.notes).map(([k, r]) => [k, up(M$.pieces(r), PER.note)])), tokens: p.tokens / PER.token, orders: up(p.orders, PER.order), cards: up(p.cards, PER.card), events: up(p.events, PER.event) };
  p.total = Object.values(p.sheets.notes).reduce((a, b) => a + b, 0) + p.sheets.tokens + p.sheets.orders + p.sheets.cards + p.sheets.events;
  return p;
}
C.planner = { plan, harvest, PER };
})(typeof window !== 'undefined' ? window : globalThis);
