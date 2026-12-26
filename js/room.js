/* CappySimCoin – telefony (dodatek): pokój CappyRoom, w którym każda osoba proponuje zlecenie swojej grupy.
   Bez otwartego pokoju ten plik nie łączy się z niczym. Treść zleceń trafia tylko do telefonów tej samej grupy (setData), nigdy do stanu wspólnego ani na rzutnik. */
(function (G) {
'use strict';
const C = G.CSC, { L, esc } = C, g$ = C.game, B = C.ballot, K = G.CappyRoom, MAX = 80;
let X = null, room = null, S = null, busy = false, err = '', votes = {}, manual = {}, at = '', seq = 0, sent = '', timer = 0, box = null, list = null;
const cache = new Map(), tid = p => { const m = /^g([1-8])$/.exec(p.team || ''), id = m ? +m[1] : 0; return S && id > S.config.groups.length ? 0 : id; };

/** Ustawienia pokoju. Własny broker można wskazać tylko na tym samym komputerze (testy). */
function cfg() {
  const o = { app: 'cappysimcoin', lang: C.getLang(), nicks: 'generated', max: MAX }, port = /^\d+$/.exec(new URLSearchParams(location.search).get('broker') || ''), file = location.protocol === 'file:';
  if (file) o.joinUrl = 'https://app.cappysoft.pl/CappySimCoin/';
  if (port && (file || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) o.brokers = ['ws://127.0.0.1:' + port[0]];
  return o;
}

function attach(r) {
  room = r; err = ''; sent = ''; cache.clear(); const h = r.hostData || {}; votes = h.votes || {}; manual = h.manual || {}; at = h.at || ''; seq = h.seq || 0;
  const kick = r.kick.bind(r); r.kick = id => { kick(id); drop(id); };
  r.on('people', people); r.on('message', message); r.on('status', () => { paint(); X.roomChanged(); }); r.on('end', () => { room = null; list = null; votes = {}; manual = {}; paint(); X.roomChanged(); });
  sync(S); paint(); people(); X.roomChanged();
}
async function open() {
  if (room || busy) return; busy = true; err = ''; paint();
  try { attach(await K.create(cfg())); X.showJoin(true); } catch (e) { err = K.errorText(e, C.getLang()); }
  busy = false; paint();
}
async function resume() { try { const r = await K.resumeHost(cfg()); if (r) attach(r); } catch (e) { err = K.errorText(e, C.getLang()); paint(); } }

/* ---------- propozycje i zlecenia ---------- */
const keep = () => room.setHostData({ votes, manual, at, seq });
const locked = id => !!(manual[id] && S.orders[id] && B.same(manual[id], { q: S.orders[id].qty, p: S.orders[id].maxPrice }));
/** Zlecenie grupy = propozycja z największym poparciem. */
function apply(id) {
  if (S.phase !== 'orders' || locked(id)) return; const w = B.winner(votes[id]), o = S.orders[id];
  if (!w) { if (o) S = X.roomOrder(id, null); } else if (!o || !B.same(w, { q: o.qty, p: o.maxPrice })) S = X.roomOrder(id, { groupId: id, qty: w.q, maxPrice: w.p });
}
/** Usuwa głos osoby, która wyszła z grupy lub z pokoju. */
function drop(pid, but) { for (const id of Object.keys(votes)) if (+id !== but && votes[id][pid]) { delete votes[id][pid]; if (S) apply(+id); if (!Object.keys(votes[id] || {}).length) delete votes[id]; } later(); }
function people() { if (!room) return; if (S) for (const p of room.people) drop(p.id, tid(p)); later(); paint(); X.roomChanged(); }

function message(m) {
  const d = m.data && typeof m.data === 'object' ? m.data : {}, int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  if (!S) return m.reject('late');
  if (m.type === 'group') {
    if (!int(d.g, 1, S.config.groups.length)) return m.reject('numbers');
    if (S.phase === 'orders' && tid(m.person)) return m.reject('secret');              // zmiana grupy w trakcie zleceń pokazałaby cudze tajne propozycje
    m.reply(1); room.setTeam(m.from, 'g' + d.g); return;
  }
  if (m.type !== 'order') return m.reject('numbers');
  const id = tid(m.person); if (!id) return m.reject('group'); if (S.phase !== 'orders' || d.r !== S.round) return m.reject('late'); if (locked(id)) return m.reject('teacher');
  if (!int(d.q, 0, 99) || (d.q && !int(d.p, 1, 9999999))) return m.reject('numbers');
  const v = { q: d.q, p: d.q ? d.p : 0 }, bad = g$.orderProblem(S, { groupId: id, qty: v.q, maxPrice: v.p }); if (bad) return m.reject(bad === 'cash' ? 'cash' : 'numbers');
  const g = votes[id] = votes[id] || {}, old = g[m.from]; v.t = B.same(old, v) ? old.t : ++seq; g[m.from] = v; m.reply(1);
  apply(id); C.teacher.mark(id); keep(); later();
}

/* ---------- co widzą telefony ---------- */
/** Wspólne dla wszystkich: tylko to, co i tak jest na rzutniku. */
function common() {
  if (!S) return { ph: 'idle', lang: C.getLang() };
  const n = S.config.groups.map(() => 0); room.people.forEach(p => { const id = tid(p); if (id && p.online) n[id - 1]++; });
  return { ph: S.phase, r: S.round, R: S.config.rounds, pr: C.stats.price(S), Q: g$.supply(S), names: S.config.groups.map(g => g.name), n, pay: S.phase === 'wages' ? g$.wageOf(S) : 0, ev: S.phase === 'event' && S.eventDone, au: !!X.ui.audit, lang: C.getLang() };
}
/** Dla jednej osoby: portfel i propozycje jej grupy. */
function personal(p) {
  const id = tid(p); if (!S || !id) return { g: id };
  const h = S.history[S.history.length - 1], o = { g: id, cash: X.ui.audit === 'count' ? null : S.cash[id], car: S.carrots[id], hap: S.happiness[id] };
  if (S.phase === 'orders') { const v = votes[id] || {}, m = v[p.id], s = S.orders[id]; o.list = B.tally(v).slice(0, 8).map(x => ({ q: x.q, p: x.p, n: x.n })); if (m) o.mine = { q: m.q, p: m.p }; if (s) o.now = { q: s.qty, p: s.maxPrice }; o.by = locked(id) ? 1 : 0; }
  else if (h && h.round === S.round) { const x = h.orders.find(y => y.groupId === id), f = S.payments && S.payments.list.find(y => y.groupId === id); o.res = { price: h.price, want: x ? x.qty : null, max: x ? x.maxPrice : 0, got: f ? f.qty : 0, paid: f ? f.amount : 0 }; }
  return o;
}
function later() { if (!timer) timer = setTimeout(push, 120); }
function push() {
  timer = 0; if (!room) return; const s = common(), j = JSON.stringify(s); if (j !== sent) { sent = j; room.setState(s); }
  for (const p of room.people) { const d = personal(p), k = JSON.stringify(d); if (cache.get(p.id) !== k) { cache.set(p.id, k); room.setData(p.id, d); } }
}

/** Po każdej zmianie w grze. Propozycje, które nie zgadzają się już z grą (cofnięcie, wpis z panelu, nowa runda), znikają. */
function sync(s) {
  S = s; if (!room) return;
  if (S) {
    const teams = S.config.groups.map(g => ({ id: 'g' + g.id, name: g.name, color: C.art.GROUP[g.id - 1] })); if (JSON.stringify(room.teams.map(t => [t.id, t.name])) !== JSON.stringify(teams.map(t => [t.id, t.name]))) room.setTeams(teams, 'host');
    const now = S.seed + ':' + S.round; if (now !== at || S.phase === 'wages') { at = now; votes = {}; manual = {}; }
    if (S.phase === 'orders') for (const g of S.config.groups) { const o = S.orders[g.id], w = B.winner(votes[g.id]); if (w && !(o && B.same(w, { q: o.qty, p: o.maxPrice }))) delete votes[g.id]; }
  } else { votes = {}; manual = {}; at = ''; }
  keep(); later(); paint();
}
/** Zlecenie wpisane w panelu ma pierwszeństwo przed telefonami do końca rundy albo do cofnięcia. */
function byTeacher(o) { if (room) { manual[o.groupId] = { q: o.qty, p: o.qty ? o.maxPrice : 0 }; delete votes[o.groupId]; } }
const active = id => { if (!room || !S) return ''; const n = room.people.filter(p => p.online && tid(p) === id).length; return n ? Object.keys(votes[id] || {}).length + '/' + n : ''; };

/** Do rzutnika: kod i liczba osób w grupach. */
function card() { return room && { code: room.displayCode, url: room.joinUrl, addr: room.joinAddress, online: room.online, locked: room.locked, n: S ? common().n : [], none: room.people.filter(p => p.online && !tid(p)).length }; }

/* ---------- część panelu nauczyciela ---------- */
function panel() { if (!box) { box = document.createElement('section'); box.className = 'phones'; box.addEventListener('click', click); paint(true); } return box; }
function paint(force) {
  if (!box) return; const k = [!!room, busy, err, C.getLang(), room && room.status].join('|');
  if (force === true || box.dataset.k !== k) {
    box.dataset.k = k; list = null;
    box.innerHTML = `<h4>${L('Telefony uczniów', 'Students’ phones')}</h4>` + (!room ? `<p class="tiny">${L('Dodatek do 60 osób. Każda osoba proponuje zlecenie swojej grupy, a wygrywa to z największym poparciem. Potrzebny internet.', 'An add-on for up to 60 people. Everyone proposes an order for their group, and the one with most support wins. Needs the internet.')}</p>${err ? `<p class="hint">${esc(err)}</p>` : ''}<button data-r="open"${busy ? ' disabled' : ''}>${busy ? L('Łączę…', 'Connecting…') : L('Otwórz pokój', 'Open a room')}</button>`
      : `<p class="rc"><b>${esc(room.displayCode)}</b> <span class="ro"></span></p>${room.status === 'connected' ? '' : `<p class="hint">${room.status === 'reconnecting' ? L('Brak połączenia, próbuję ponownie. Zlecenia możesz wpisać ręcznie.', 'No connection, trying again. You can type the orders in yourself.') : esc(K.errorText(room.status, C.getLang()))}</p>`}<div class="row"><button data-r="show">${L('Pokaż kod klasie', 'Show the class the code')} <kbd>K</kbd></button><button data-r="lock"></button><button data-r="fill">${L('Przydziel osoby bez grupy', 'Place people without a group')}</button><button data-r="mix">${L('Rozlosuj wszystkich', 'Shuffle everyone')}</button><button data-r="end">${L('Zakończ pokój', 'End the room')}</button></div><details><summary>${L('Osoby w pokoju', 'People in the room')}</summary><div class="pl"></div></details>`);
    if (room) list = K.ui.people(box.querySelector('.pl'), room, { teams: true, lang: C.getLang() });
  }
  if (room) { const none = room.people.filter(p => p.online && !tid(p)).length; box.querySelector('.ro').textContent = C.count(room.online, ['osoba', 'osoby', 'osób'], ['person', 'people']) + (none ? L(', bez grupy: ', ', no group: ') + none : ''); box.querySelector('[data-r="lock"]').textContent = room.locked ? L('Otwórz wejście', 'Open the door') : L('Zamknij wejście', 'Close the door'); box.querySelector('[data-r="mix"]').disabled = !!S && S.phase === 'orders'; box.querySelector('[data-r="fill"]').disabled = !none; }
}
function click(e) {
  const b = e.target.closest('[data-r]'); if (!b) return; const r = b.dataset.r;
  if (r === 'open') open(); else if (r === 'show') X.showJoin(); else if (r === 'lock') { room.setLocked(!room.locked); paint(); X.roomChanged(); } else if (r === 'mix') room.shuffleTeams(); else if (r === 'fill') fill();
  else if (r === 'end') { if (b.dataset.sure) room.end(); else { b.dataset.sure = 1; b.textContent = L('Na pewno zakończyć?', 'End it for everyone?'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = L('Zakończ pokój', 'End the room'); } }, 3500); } }
}
function fill() { for (const p of room.people.filter(x => x.online && !tid(x))) { const n = common().n; room.setTeam(p.id, 'g' + (n.indexOf(Math.min(...n)) + 1)); } }

C.room = { mount: api => { X = api; }, cfg, open, resume, sync, byTeacher, active, card, panel, isOpen: () => !!room, get room() { return room; } };
})(window);
