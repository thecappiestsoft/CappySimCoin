/* CappySimCoin – automatyczne grupy: próba bez klasy, testy scenariuszy i planer druku. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, g$ = C.game;

/** Prosta grupa: przeznacza część gotówki (domyślnie 60%) na dwie marchewki. */
function order(s, id, spend = .6, qty = 2) {
  const cash = s.cash[id]; let q = qty, p = Math.floor(cash * spend / q);
  if (p < 1) { q = cash > 0 ? 1 : 0; p = q ? Math.max(1, Math.floor(cash * spend)) : 0; }
  return { groupId: id, qty: q, maxPrice: p };
}
/** Grupa rozważna: jak wyżej, ale gdy marchewek jest mniej niż grup, całą kwotę daje za jedną, a gdy jest wyraźnie bogatsza od innych, kupuje więcej sztuk. */
function smart(s, id, spend = .6) {
  const g = s.config.groups, Q = g$.supply(s), avg = g.reduce((a, x) => a + s.cash[x.id], 0) / g.length, k = s.cash[id] / avg;
  return order(s, id, spend, Q < g.length ? 1 : k > 1.6 ? Math.min(Q, Math.round(2 * k)) : 2);
}
/** Grupa z charakterem, do próby bez klasy: wydaje 45–80% gotówki, zależnie od ziarna i rundy. */
const human = (s, id) => smart(s, id, .45 + .35 * C.market.rng(s.seed + s.round * 131 + id * 17)());
/** pick(s, id) → zlecenie. Zwraca stan po całej grze; each(s) po każdej akcji. */
function play(s, pick, each) {
  const go = a => { s = g$.reduce(s, a); if (each) each(s, a); };
  while (s.phase !== 'done') {
    if (s.phase === 'wages') go({ type: 'PAY_WAGES' });
    else if (s.phase === 'orders') { s.config.groups.forEach(g => go({ type: 'SUBMIT_ORDER', order: (pick || order)(s, g.id) })); go({ type: 'SETTLE' }); }
    else if (s.phase === 'settle') go({ type: 'EAT' });
    else if (s.phase === 'event' && !s.eventDone) go({ type: 'RUN_EVENT' });
    else go({ type: 'NEXT' });
  }
  return s;
}
C.bots = { order, smart, human, play };
})(typeof window !== 'undefined' ? window : globalThis);
