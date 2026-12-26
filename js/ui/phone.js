/* CappySimCoin – ekran telefonu: wybór grupy, propozycja zlecenia, portfel grupy.
   Wszystko, co przychodzi z pokoju, jest sprawdzane i wstawiane jako liczby albo zwykły tekst. */
(function (G) {
'use strict';
const C = G.CSC, { L, nf, kb, carrots } = C, A = C.art, K = G.CappyRoom;
let el = null, room = null, view = '', draft = { q: 1, p: '' }, note = '', bad = false, wait = false, roundKey = '', pickOpen = false;
const $ = q => el.querySelector(q), num = (x, a = -1e9, b = 1e9) => typeof x === 'number' && isFinite(x) ? Math.max(a, Math.min(b, x)) : 0, int = (x, a, b) => Math.round(num(x, a, b));
const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(x => x !== null && x !== undefined && x !== '')); return e; };
const btn = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
const pic = (svg, cls) => { const d = h('div', cls); d.innerHTML = svg; return d; };                 // tylko własne rysunki
const kapi = (mood, hat) => pic(`<svg viewBox="0 -18 100 148" aria-hidden="true">${A.bust({ hat: hat || 'straw', mood, scarf: '#d9480f' })}</svg>`, 'pk');
const price = p => nf(p, p % 1 && p < 1000 ? 1 : 0) + ' KB';

/** Stan z sieci sprowadzony do znanych pól i zakresów. */
function clean() {
  const s = room.state && typeof room.state === 'object' ? room.state : {}, d = room.data && typeof room.data === 'object' ? room.data : {}, names = (Array.isArray(s.names) ? s.names : []).slice(0, 8).map(x => K.cleanText(String(x), 18) || '?');
  const o = x => x && typeof x === 'object' ? { q: int(x.q, 0, 99), p: int(x.p, 0, 9999999), n: int(x.n, 0, 99) } : null, g = int(d.g, 0, names.length), R = d.res && typeof d.res === 'object' ? d.res : null;
  return { ph: ['idle', 'wages', 'orders', 'settle', 'eat', 'event', 'done'].includes(s.ph) ? s.ph : 'idle', r: int(s.r, 0, 99), R: int(s.R, 0, 99), pr: s.pr === null || s.pr === undefined ? null : num(s.pr, 0), Q: int(s.Q, 0, 999), names, n: names.map((_, i) => int(Array.isArray(s.n) ? s.n[i] : 0, 0, 99)), pay: int(s.pay, 0), ev: !!s.ev, au: !!s.au, lang: s.lang === 'en' ? 'en' : 'pl',
    g, cash: typeof d.cash === 'number' ? int(d.cash, 0) : null, car: int(d.car, 0, 999), hap: int(d.hap, -99, 99), list: (Array.isArray(d.list) ? d.list : []).slice(0, 8).map(o).filter(Boolean), mine: o(d.mine), now: o(d.now), by: !!d.by, res: R && { price: R.price === null ? null : num(R.price, 0), want: R.want === null ? null : int(R.want, 0, 99), max: int(R.max, 0, 9999999), got: int(R.got, 0, 99), paid: int(R.paid, 0) } };
}

/* ---------- wejście ---------- */
function mount(root) {
  el = root; el.hidden = false; document.body.className = 'is-phone' + (matchMedia('(prefers-reduced-motion: reduce)').matches ? ' calm' : ''); document.documentElement.lang = C.getLang(); document.title = 'CappySimCoin'; start();
}
async function start() {
  message(L('Łączę…', 'Connecting…')); const link = K.parseJoin(location.hash);
  try { const g = await K.resumeJoin(C.room.cfg()); if (g && (!link || link.code === g.code)) return joined(g); if (g) g.leave(); } catch (e) { /* tamtego pokoju już nie ma */ }
  form(!!link);
}
const message = t => el.replaceChildren(h('main', 'pm', kapi('calm'), h('h1', '', 'CappySimCoin'), h('p', '', t)));
function form(auto) {
  const f = h('div', 'pj'); el.replaceChildren(h('main', 'pm', kapi('happy'), h('h1', '', 'CappySimCoin'), h('p', '', L('Wpisz kod z ekranu. Bez konta i bez nazwiska: pseudonim wylosuje aplikacja.', 'Enter the code on the screen. No account and no surname: the app picks a nickname for you.')), f, btn('lnk', L('English', 'Polski'), () => { C.setLang(L('en', 'pl')); document.documentElement.lang = C.getLang(); form(false); })));
  const j = K.ui.join(f, C.room.cfg(), { nick: false, lang: C.getLang(), onJoin: joined }); if (auto) j.submit();
}
function joined(g) {
  room = g; view = ''; room.on('state data me people', draw); room.on('status', draw); room.on('end', draw); draw();
}
function over(status) {
  const t = { ended: L('Pokój jest zamknięty. Dziękujemy za grę!', 'The room is closed. Thanks for playing!'), kicked: L('Osoba prowadząca usunęła ten telefon z pokoju.', 'The host removed this phone from the room.'), replaced: L('Gra jest otwarta w innej karcie.', 'The game is open in another tab.'), left: L('Ten telefon jest już poza pokojem.', 'This phone has left the room.') }[status] || K.errorText(status, C.getLang());
  view = ''; el.replaceChildren(h('main', 'pm', kapi('calm'), h('h1', '', 'CappySimCoin'), h('p', '', t), btn('go', L('Dołącz do pokoju', 'Join a room'), () => { room = null; form(false); })));
}

/* ---------- ekran gry ---------- */
const PH = () => ({ idle: L('Przerwa', 'Break'), wages: L('Wypłata', 'Payday'), orders: L('Zlecenia', 'Orders'), settle: L('Rynek', 'Market'), eat: L('Jedzenie', 'Meal'), event: L('Wydarzenie', 'Event'), done: L('Koniec gry', 'Game over') });
function draw() {
  if (!room) return; if (!['connected', 'reconnecting', 'connecting'].includes(room.status)) return over(room.status);
  const v = clean(); if (v.lang !== C.getLang()) { C.setLang(v.lang); document.documentElement.lang = v.lang; view = ''; }
  const rk = v.r + v.ph; if (rk !== roundKey) { roundKey = rk; note = ''; bad = false; wait = false; pickOpen = false; if (v.ph === 'orders') draft = { q: 1, p: '' }; }
  const picking = v.ph !== 'idle' && (!v.g || pickOpen), want = picking ? 'pick' : v.ph === 'orders' && !v.by ? 'form' : 'info', k = [want, v.g, C.getLang(), v.names.join()].join('|');
  if (k !== view) { view = k; el.replaceChildren(head(v), h('p', 'pw'), h('main', 'pb2')); if (want === 'form') order(); }
  const w = $('.pw'); w.hidden = room.status === 'connected'; w.textContent = L('Brak połączenia, łączę ponownie…', 'No connection, reconnecting…');
  $('.phn').textContent = PH()[v.ph] + (v.r && v.ph !== 'idle' && v.ph !== 'done' ? L(', runda ', ', round ') + v.r + '/' + v.R : '');
  if (want === 'pick') pick(v); else if (want === 'form') update(v); else info(v);
}
function head(v) {
  const e = h('header', 'pt'); e.style.setProperty('--g', v.g ? A.GROUP[v.g - 1] : '#0f5c4d'); if (v.g) e.append(h('span', 'pn', String(v.g)));
  e.append(h('div', '', h('b', '', v.g ? v.names[v.g - 1] : 'CappySimCoin'), h('small', '', K.cleanText(String((room.me && room.me.nick) || ''), 24))), h('span', 'phn')); return e;
}
function wallet(v) {
  const s = (t, x) => h('div', '', h('span', '', t), h('b', '', x));
  return h('div', 'pwl', s(L('Gotówka', 'Cash'), v.cash === null ? '? KB' : kb(v.cash)), s(L('Marchewki', 'Carrots'), nf(v.car)), s(L('Zadowolenie', 'Happiness'), nf(v.hap).replace('-', '−')));
}
const send = async (type, data) => { wait = true; note = ''; draw(); try { await room.send(type, data); bad = false; note = type === 'order' ? L('Propozycja wysłana.', 'Proposal sent.') : ''; if (type === 'group') pickOpen = false; } catch (e) { bad = true; note = WHY()[e && e.detail] || K.errorText(e, C.getLang()); } wait = false; draw(); };
const WHY = () => ({ cash: L('Grupa nie ma tyle gotówki. Zmniejsz liczbę sztuk albo cenę.', 'The group does not have that much cash. Lower the quantity or the price.'), late: L('Zlecenia są już zamknięte.', 'Orders are closed now.'), teacher: L('Zlecenie tej grupy wpisała osoba prowadząca.', 'The host has entered this group’s order.'), numbers: L('Sprawdź liczby.', 'Check the numbers.'), group: L('Najpierw wybierz grupę.', 'Choose a group first.'), secret: L('W czasie tajnych zleceń nie można zmienić grupy.', 'You cannot change groups while secret orders are being written.') });

function pick(v) {
  $('.pb2').replaceChildren(h('h2', '', L('Do której grupy należysz?', 'Which group are you in?')), h('div', 'pg', ...v.names.map((n, i) => { const b = btn(v.g === i + 1 ? 'on' : '', '', () => send('group', { g: i + 1 })); b.style.setProperty('--g', A.GROUP[i]); b.disabled = wait; b.append(h('span', 'pn', String(i + 1)), h('b', '', n), h('small', '', C.count(v.n[i], ['osoba', 'osoby', 'osób'], ['person', 'people']))); return b; })), msg(), v.g ? btn('lnk', L('Zostań w swojej grupie', 'Stay in your group'), () => { pickOpen = false; draw(); }) : '');
}
function msg() { const p = h('p', 'pe' + (bad ? ' bad' : ''), note); p.setAttribute('role', 'status'); return p; }

/** Formularz powstaje raz na rundę, żeby odświeżenie danych nie przerywało pisania. */
function order() {
  const p = h('input', 'pi'), out = h('output', 'pq'), step = d => () => { draft.q = Math.max(1, Math.min(99, draft.q + d)); draw(); }, a = btn('ps', '−', step(-1)), b = btn('ps', '+', step(1));
  p.inputMode = 'numeric'; p.maxLength = 7; p.autocomplete = 'off'; p.id = 'pmax'; p.value = draft.p; p.oninput = () => { p.value = draft.p = p.value.replace(/\D/g, ''); note = ''; draw(); }; a.setAttribute('aria-label', L('mniej', 'less')); b.setAttribute('aria-label', L('więcej', 'more')); out.setAttribute('aria-live', 'polite');
  const lab = h('label', '', L('Najwyżej KB za sztukę', 'Max KB for each')); lab.htmlFor = 'pmax'; const go = h('button', 'go', ''), f = h('form', 'pf', h('div', 'pr2', h('span', '', L('Ile marchewek', 'How many carrots')), h('div', 'pst', a, out, b)), h('div', 'pr2', lab, p), h('p', 'psum'), go, h('p', 'pe'));
  $('.pb2').append(h('div', 'pwx'), f, h('section', 'pls')); $('.pe').setAttribute('role', 'status'); f.onsubmit = e => { e.preventDefault(); if (!wait && draft.p !== '') { p.blur(); send('order', { q: draft.q, p: +draft.p, r: clean().r }); } };
}
function update(v) {
  $('.pwx').replaceChildren(wallet(v)); $('.pq').textContent = draft.q; const sum = draft.q * +draft.p, over = v.cash !== null && sum > v.cash, s = $('.psum'); s.className = 'psum' + (over ? ' bad' : ''); s.textContent = draft.p === '' ? (v.pr ? L('Ostatnia cena: ', 'Last price: ') + price(v.pr) + '. ' : '') + L('Marchewek w tej rundzie: ', 'Carrots this round: ') + v.Q + '.' : over ? L('Razem ', 'Total ') + kb(sum) + L(', a macie ', ', but you have ') + kb(v.cash) + '.' : L('Zapłacicie najwyżej ', 'You will pay at most ') + kb(sum) + L(' z ', ' of ') + kb(v.cash || 0) + '.';
  const go = $('.pf .go'); go.disabled = wait || draft.p === '' || +draft.p < 1 || over; go.textContent = wait ? L('Wysyłam…', 'Sending…') : v.mine ? L('Zmień moją propozycję', 'Change my proposal') : L('Wyślij propozycję', 'Send my proposal');
  const e = $('.pe'); e.className = 'pe' + (bad ? ' bad' : ''); e.textContent = note; const is = (a, b) => a && b && a.q === b.q && a.p === b.p, word = x => x.q ? carrots(x.q) + L(' po najwyżej ', ' for at most ') + kb(x.p) : L('Nic nie kupujemy', 'We buy nothing');
  const none = { q: 0, p: 0, n: 0 }, all = v.list.some(x => !x.q) ? v.list : v.list.concat(none);
  $('.pls').replaceChildren(h('h2', '', v.list.length ? L('Propozycje grupy', 'Your group’s proposals') : L('Zacznijcie od pierwszej propozycji', 'Start with a first proposal')), h('p', 'small', L('Zleceniem zostaje ta z największym poparciem. Przy remisie wygrywa wcześniejsza.', 'The one with most support becomes the order. In a tie the earlier one wins.')), ...all.map(x => { const top = x.n && is(x, v.now), me = is(x, v.mine) && x.n, b = btn('pp' + (top ? ' won' : '') + (me ? ' me' : ''), '', () => send('order', { q: x.q, p: x.p, r: clean().r })); b.disabled = wait || !!me; b.append(h('span', '', word(x), top ? h('em', '', L('zlecenie grupy', 'the group’s order')) : ''), h('b', '', me ? '✓ ' + x.n : x.n ? L('Popieram', 'Support') + ' · ' + x.n : L('Wybieram', 'Choose'))); return b; }));
}
function info(v) {
  const r = v.res, kids = [], line = t => kids.push(h('p', 'big', t)); let mood = 'calm';
  if (v.ph === 'idle') line(L('Czekamy na początek gry.', 'Waiting for the game to start.'));
  if (v.au) line(L('Audyt: policzcie banknoty i zapiszcie kwotę na karcie.', 'Audit: count your notes and write the amount on your card.'));
  else if (v.ph === 'wages') { line(L('Odbierzcie z kasy ', 'Collect ') + kb(v.pay) + L('.', ' from the till.')); mood = 'happy'; }
  else if (v.ph === 'orders') line(v.now ? L('Zlecenie waszej grupy wpisała osoba prowadząca: ', 'The host has entered your group’s order: ') + (v.now.q ? carrots(v.now.q) + L(' po najwyżej ', ' for at most ') + kb(v.now.p) : L('nic nie kupujecie', 'you buy nothing')) + '.' : L('Czekajcie na osobę prowadzącą.', 'Wait for the host.'));
  else if (v.ph === 'settle' && r) {
    if (r.price !== null) line(L('Cena: ', 'Price: ') + price(r.price)); mood = r.got ? 'happy' : 'sad';
    line(r.got ? L('Kupione: ', 'Bought: ') + carrots(r.got) + L('. Zapłaćcie ', '. Pay ') + kb(r.paid) + '.' : r.want === null ? L('Grupa nie złożyła zlecenia.', 'The group sent no order.') : !r.want ? L('W tej rundzie nic nie kupujecie.', 'You buy nothing this round.') : L('Tym razem bez marchewki. Inni dali więcej niż ', 'No carrots this time. Others offered more than your ') + kb(r.max) + '.');
  } else if (v.ph === 'eat') { line(L('Każda grupa z marchewką oddaje jeden żeton.', 'Each group with a carrot hands in one token.')); mood = 'happy'; } else if (v.ph === 'event') line(v.ev ? L('Zobaczcie na ekranie, co się wydarzyło.', 'Look at the screen to see what happened.') : L('Zaraz odkryjemy kartę wydarzenia.', 'The event card is about to be revealed.')); else if (v.ph === 'done') { line(L('Wyniki są na dużym ekranie.', 'The results are on the big screen.')); mood = 'happy'; }
  if (v.g && v.ph !== 'idle') kids.push(wallet(v)); if (v.g && !['idle', 'orders', 'done'].includes(v.ph)) kids.push(btn('lnk', L('Zmień grupę', 'Change group'), () => { pickOpen = true; draw(); }));
  $('.pb2').replaceChildren(kapi(mood), ...kids, msg());
}
C.phone = { mount }; C.phoneRoom = () => room;
})(window);
