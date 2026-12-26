/* CappySimCoin – panel nauczyciela: następny krok, wpisywanie zleceń, lista dla kasjera, bank i audyt.
   Dopóki nie działa osobne okno rzutnika, wpisywane liczby są zakryte kropkami, bo klasa widzi ten sam ekran. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, { L, nf, kb, esc, carrots } = C, g$ = C.game;
let el = null, S = null, X = null, key = '', armed = false, open = '', msg = {}, draft = {}, dirty = 0;
const $ = q => el.querySelector(q), $$ = q => [...el.querySelectorAll(q)];
const masked = () => !(X.linked && X.peek);
const P = () => C.projector;

function mount(root, api) { el = root; X = api; key = ''; el.addEventListener('click', click); el.addEventListener('keydown', keys); el.addEventListener('input', input); el.addEventListener('focusout', leave); el.addEventListener('change', change); el.addEventListener('submit', e => e.preventDefault()); }

const nextLabel = s => ({ wages: L('Wypłacone. Czas na zlecenia', 'Paid. On to orders'), orders: L('Rozlicz rynek', 'Clear the market'), settle: L('Rozdane. Czas na jedzenie', 'Handed out. Time to eat'), eat: L('Dalej: wydarzenie', 'Next: event'), event: !s.eventDone ? L('Odkryj kartę wydarzenia', 'Reveal the event card') : s.round < s.config.rounds ? L('Zacznij rundę ', 'Start round ') + (s.round + 1) : L('Zakończ i podsumuj', 'Finish and sum up'), done: L('Następna zakładka', 'Next tab') })[s.phase];
const cell = n => P().noteList(n);
function swaps(list) {
  const r = list.filter(x => x.swap); if (!r.length) return '';
  return `<div class="hint"><b>${L('Brakuje drobnych. Najpierw wymień w banku:', 'Short of change. First swap at the bank:')}</b><ul>${r.map(x => `<li>${cell(x.swap.give)} → ${cell(x.swap.get)}</li>`).join('')}</ul></div>`;
}
function cashier(s, list, wages) {
  return `<table class="cash"><thead><tr><th>${L('Grupa', 'Group')}</th>${wages ? '' : `<th>${L('Żetony', 'Tokens')}</th>`}<th>${wages ? L('Wypłać', 'Pay out') : L('Płaci', 'Pays')}</th><th>${L('Banknoty', 'Notes')}</th></tr></thead><tbody>${list.map(r => `<tr><td>${P().badge(r.groupId)} ${esc(s.config.groups[r.groupId - 1].name)}</td>${wages ? '' : `<td><b>${r.qty}</b></td>`}<td><b>${kb(r.amount)}</b></td><td>${cell(r.notes)}${r.change && Object.keys(r.change).length ? `<br><i>${L('reszta', 'change')}: ${cell(r.change)}</i>` : ''}</td></tr>`).join('')}</tbody></table>${swaps(list)}`;
}
function orders(s) {
  const m = masked();
  return `<p class="lead">${m ? L('Klasa widzi ten ekran, więc liczby są zakryte.', 'The class can see this screen, so the numbers are hidden.') : L('Klasa nie widzi tego okna.', 'The class cannot see this window.')}${X.linked ? ` <label class="ck"><input type="checkbox" data-x="peek"${X.peek ? ' checked' : ''}> ${L('Pokaż liczby', 'Show numbers')}</label>` : ''}</p>
<div class="ords${m ? ' mask' : ''}"><div class="oh"><span>${L('Grupa', 'Group')}</span><span>${L('Ile sztuk', 'Quantity')}</span><span>${L('Najwyżej KB', 'Max KB')}</span><span></span></div>${s.config.groups.map(g => { const o = s.orders[g.id], d = draft[g.id] || (o ? [o.qty, o.qty ? o.maxPrice : ''] : ['', '']), f = (k, lab) => `<input data-o="${g.id}" data-k="${k}" type="text" placeholder=" " inputmode="numeric" autocomplete="off" data-lpignore="true" data-1p-ignore maxlength="${k ? 7 : 2}" value="${d[k]}" aria-label="${esc(lab + ', ' + g.name)}">`; return `<div class="or" data-g="${g.id}"><span class="who">${P().badge(g.id)} ${esc(g.name)}</span>${f(0, L('Ile sztuk', 'Quantity'))}${f(1, L('Najwyżej KB za sztukę', 'Max KB each'))}<span class="st" aria-live="polite"></span></div>`; }).join('')}</div>
<p class="tiny">${L('Tab: dalej. Enter: zatwierdź grupę. Ilość 0: grupa nic nie kupuje.', 'Tab: move on. Enter: confirm the group. Quantity 0: the group buys nothing.')}</p><button class="lnk" data-x="sample">${L('Próba bez klasy: wpisz przykładowe zlecenia', 'Rehearsal without a class: fill in sample orders')}</button>`;
}
function phase(s) {
  if (X.ui.audit) return audit(s);
  if (s.phase === 'wages') { const w = X.desk() || []; return `<h3>${L('Kasjer wypłaca pensje', 'The cashier pays wages')}</h3><p class="lead">${s.round === 1 ? L('To pieniądze startowe z kasy farmy.', 'This is the starting money from the farm till.') : L('W kasie farmy jest ', 'The farm till holds ') + `<b>${kb(s.farmCash)}</b>` + L(', po równo dla każdej grupy.', ', shared equally.')}</p>${cashier(s, w, true)}`; }
  if (s.phase === 'orders') return `<h3>${L('Tajne zlecenia', 'Secret orders')}</h3>${orders(s)}`;
  if (s.phase === 'settle') { const p = s.payments, h = s.history[s.history.length - 1]; return `<h3>${p.price === null ? L('Brak transakcji', 'No trades') : L('Cena: ', 'Price: ') + kb(p.price)}</h3><p class="lead">${L('Sprzedano ', 'Sold ') + h.sold + L(' z ', ' of ') + h.supply}.</p>${p.list.length ? cashier(s, p.list, false) : ''}`; }
  if (s.phase === 'eat') { const h = s.history[s.history.length - 1].happiness, b = s.history.length > 1 ? s.history[s.history.length - 2].happiness : null, hungry = s.config.groups.filter(g => h[g.id] < (b ? b[g.id] : 0)); return `<h3>${L('Każda grupa oddaje 1 żeton', 'Each group hands in 1 token')}</h3><p class="lead">${hungry.length ? L('Bez marchewki, minus 1 punkt: ', 'No carrot, minus 1 point: ') + `<b>${hungry.map(g => esc(g.name)).join(', ')}</b>.` : L('Nikt nie jest głodny.', 'Nobody is hungry.')}</p>`; }
  if (s.phase === 'event') {
    if (!s.eventDone) { const e = C.scenarios.at(s.config, s.round), one = e.some(x => x.to === 'one'), who = X.pick || C.scenarios.suggested(s); return `<h3>${L('Karta czeka na odkrycie', 'A card is waiting')}</h3>` + (one ? `<label class="fld">${L('Kto dostaje nowe pieniądze', 'Who gets the new money')}<select data-x="pick">${s.config.groups.map(g => `<option value="${g.id}"${g.id === who ? ' selected' : ''}>${g.id}. ${esc(g.name)}</option>`).join('')}</select></label>` : ''); }
    const ev = s.events.filter(e => e.round === s.round && !e.manual); return `<h3>${ev.length ? L('Co zrobić z banknotami', 'What to do with the notes') : L('Spokojny rok', 'A quiet year')}</h3>${ev.map(e => handout(s, e)).join('')}${!ev.length ? `<p class="lead">${L('Możesz dodrukować pieniądze albo zrobić audyt.', 'You can print money or run an audit.')}</p>` : ''}${s.round === Math.ceil(s.config.rounds / 2) && !s.audits.length ? `<div class="hint"><b>${L('Połowa gry: dobry moment na audyt.', 'Halfway: a good moment for an audit.')}</b> <button class="lnk" data-x="audit">${L('Zacznij audyt', 'Start the audit')}</button></div>` : ''}`;
  }
  return `<h3>${L('Podsumowanie', 'Summary')}</h3><p class="lead">${L('Klawisz N przełącza zakładki na rzutniku.', 'The N key switches tabs on the projector.')}</p><div class="btns"><button data-x="png">${L('Zapisz obrazek PNG', 'Save as PNG')}</button><button data-x="export">${L('Zapisz grę do pliku', 'Save game to file')}</button></div>`;
}
function handout(s, e) {
  if (e.type === 'SUPPLY_SHOCK') return `<p class="lead">${L('Zbiory od następnej rundy: ', 'Harvest from next round: ')}<b>${carrots(e.supply)}</b>. ${L('Banknoty zostają bez zmian.', 'Notes stay as they are.')}</p>`;
  const who = k => k === 'farm' ? L('Kasa farmy', 'Farm till') : P().badge(+k) + ' ' + esc(s.config.groups[k - 1].name), re = e.type === 'REDENOMINATE';
  return `<p class="lead">${re ? L('Zbierz wszystkie stare banknoty. Wydaj serię ', 'Collect all the old notes. Hand out series ') : L('Z koperty „Bank” wydaj serię ', 'From the “Bank” envelope hand out series ')}<b>${e.series}</b>.</p><table class="cash"><tbody>${Object.entries(e.get).sort(([a], [b]) => (a === 'farm') - (b === 'farm')).map(([k, x]) => `<tr><td>${who(k)}</td><td>${re ? `${nf(x.old)} → ` : '+'}<b>${kb(x.amount)}</b></td><td>${cell(x.notes)}</td></tr>`).join('')}</tbody></table>${re ? `<p class="tiny">${L('Kwoty są zaokrąglone do 1 nowego KB.', 'Amounts are rounded to 1 new KB.')}</p>` : ''}`;
}
function audit(s) {
  const done = X.ui.audit === 'done', a = s.audits[s.audits.length - 1];
  if (done) return `<h3>${L('Wynik audytu', 'Audit result')}</h3><table class="cash"><thead><tr><th>${L('Grupa', 'Group')}</th><th>${L('Policzyła', 'Counted')}</th><th>${L('Powinna mieć', 'Should have')}</th><th></th></tr></thead><tbody>${a.rows.map(r => `<tr><td>${P().badge(r.groupId)} ${esc(s.config.groups[r.groupId - 1].name)}</td><td>${r.counted === null ? '–' : kb(r.counted)}</td><td><b>${kb(r.app)}</b></td><td>${r.ok ? '✓' + (r.bonus ? ' +1' : '') : r.counted === null ? '' : r.counted > r.app ? L('oddaje do kasy ', 'returns ') + kb(r.counted - r.app) : L('dostaje z banku ', 'gets from the bank ') + kb(r.app - r.counted)}</td></tr>`).join('')}</tbody></table><div class="btns"><button class="go" data-x="audit-end">${L('Wróć do gry', 'Back to the game')}</button></div>`;
  return `<h3>${L('Audyt: ile gotówki policzyły grupy?', 'Audit: how much cash did the groups count?')}</h3><p class="lead">${L('Kwoty na rzutniku są teraz zakryte.', 'Amounts on the projector are hidden now.')}</p><div class="ords aud">${s.config.groups.map(g => `<div class="or"><span class="who">${P().badge(g.id)} ${esc(g.name)}</span><input data-a="${g.id}" type="text" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="${esc(L('Policzona gotówka', 'Cash counted') + ', ' + g.name)}"><span>KB</span></div>`).join('')}</div><div class="btns"><button class="go" data-x="audit-check">${L('Porównaj', 'Compare')}</button><button data-x="audit-end">${L('Anuluj', 'Cancel')}</button></div>`;
}
function bank(s) {
  const free = C.scenarios.freeSeries(s), can = s.phase !== 'done', low = []; for (const [k, r] of Object.entries(s.bankReserve)) for (const d in r) if (r[d] < 0 && s.issued[k]) low.push(`${-r[d]}×${d} (${k})`);
  const used = Object.keys(s.moneyBySeries).filter(k => k !== 'A');
  return `<details data-d="bank"${open === 'bank' ? ' open' : ''}><summary>${L('Bank: dodruk, zbiory, denominacja', 'Bank: printing, harvest, redenomination')}</summary>${low.length ? `<div class="hint">${L('Według planu w kopercie zabrakło: ', 'According to the plan the envelope is short of: ')}${low.join(', ')}. ${L('Wymień z grupą, która ma drobne.', 'Swap with a group that has small notes.')}</div>` : ''}${can ? `<form class="mini"><label>${L('Dodrukuj KB', 'Print KB')}<input name="amt" inputmode="numeric" maxlength="7" value="${Math.round(g$.M(s) / 2)}"></label><label>${L('Dla kogo', 'For whom')}<select name="to"><option value="all">${L('po równo dla grup', 'all groups equally')}</option><option value="farm">${L('farma (wzrosną pensje)', 'the farm (wages rise)')}</option>${s.config.groups.map(g => `<option value="${g.id}">${g.id}. ${esc(g.name)}</option>`).join('')}</select></label><label>${L('Seria', 'Series')}<select name="ser">${[free].concat(used).map(k => `<option>${k}</option>`).join('')}</select></label><button data-x="print">${L('Drukuj', 'Print')}</button></form><div class="row"><span>${L('Zbiory od teraz:', 'Harvest from now:')}</span>${[[.5, L('połowa', 'half')], [1, L('zwykłe', 'normal')], [1.5, L('półtora raza', '1.5×')]].map(([f, t]) => `<button data-x="supply" data-f="${f}"${s.supplyFactor === f ? ' aria-pressed="true"' : ''}>${t}</button>`).join('')}</div>${s.phase === 'orders' ? '' : `<div class="row"><span>${L('Skreśl zera:', 'Cross out zeros:')}</span><button data-x="redenom" data-f="10">10 → 1</button><button data-x="redenom" data-f="100">100 → 1</button></div>`}` : ''}</details>`;
}
function tools(s) {
  return `<div class="tools"><button data-x="undo"${s.actions.length ? '' : ' disabled'}>${L('Cofnij krok', 'Undo step')} <kbd>U</kbd></button><button data-x="undo-round"${s.actions.length ? '' : ' disabled'}>${L('Cofnij rundę', 'Undo round')}</button>${s.phase === 'done' || s.phase === 'orders' || X.ui.audit ? '' : `<button data-x="audit">${L('Audyt', 'Audit')}</button>`}<button data-x="export">${L('Zapisz do pliku', 'Save to file')}</button><button data-x="home">${L('Wyjdź', 'Exit')}</button></div>${s.phase === 'done' ? '' : bank(s)}<label class="ck"><input type="checkbox" data-x="showM"${X.ui.showM !== false ? ' checked' : ''}> ${L('Pokazuj klasie ilość pieniądza w obiegu', 'Show the class how much money is in circulation')}</label>`;
}
function wallets(s) { const p = C.stats.price(s); return `<table class="cash wal"><thead><tr><th>${L('Grupa', 'Group')}</th><th>${L('Gotówka', 'Cash')}</th><th>${L('W marchewkach', 'In carrots')}</th><th>${L('Spiżarnia', 'Pantry')}</th><th>${L('Zadowolenie', 'Happiness')}</th></tr></thead><tbody>${s.config.groups.map(g => `<tr><td>${P().badge(g.id)} ${esc(g.name)}</td><td>${kb(s.cash[g.id])}</td><td>${p ? nf(s.cash[g.id] / p, 1) : '–'}</td><td>${s.carrots[g.id]}</td><td>${nf(s.happiness[g.id]).replace('-', '−')}</td></tr>`).join('')}</tbody></table><p class="tiny">${L('Kasa farmy: ', 'Farm till: ') + kb(s.farmCash)} · ${L('razem w obiegu: ', 'total in circulation: ') + kb(g$.M(s))}</p>`; }

function render(s) {
  S = s; const k = [s.actions.filter(a => !/_ORDER$/.test(a.type)).length, s.phase, X.ui.audit, X.linked, X.peek, C.getLang(), X.ui.tab, X.ui.showM].join('|');
  if (k !== key) {
    const sameOrders = s.phase === 'orders' && key.split('|')[1] === 'orders'; if (!sameOrders) { draft = {}; msg = {}; } key = k; armed = false;
    el.innerHTML = `<div class="ph"><b>${L('Panel nauczyciela', 'Teacher panel')}</b><span>${L('Runda', 'Round')} ${s.round}/${s.config.rounds}</span>${X.linked ? `<em>${L('Rzutnik połączony', 'Projector connected')}</em>` : `<button data-x="window" title="${L('Drugie okno na ekran rzutnika', 'A second window for the projector screen')}">${L('Okno rzutnika', 'Projector window')}</button><button data-x="close" aria-label="${L('Ukryj panel', 'Hide panel')}">✕</button>`}</div><div class="pb"><div class="main">${X.ui.audit ? '' : `<button class="go next" data-x="next"><span>${nextLabel(s)}</span> <kbd>N</kbd></button><p class="warn" role="status" hidden></p>`}${phase(s)}</div><div class="side">${X.linked && s.phase !== 'done' ? wallets(s) : ''}${tools(s)}</div></div>`; $('.side').append(C.room.panel());
    if (s.phase === 'orders' && !X.ui.audit && !sameOrders) { const i = $('input[data-o]'); if (i) i.focus({ preventScroll: true }); } else if (X.ui.audit === 'count') $('input[data-a]').focus();
  }
  if (s.phase === 'orders' && !X.ui.audit) s.config.groups.forEach(g => mark(g.id));
}
function mark(id) {
  const st = $(`.or[data-g="${id}"] .st`); if (!st) return; const m = msg[id], o = S.orders[id];
  st.className = 'st' + (m ? ' bad' : o ? ' ok' : ''); const t = C.room.active(id); st.textContent = m || (!o ? '' : o.qty || masked() ? L('✓ złożone', '✓ in') : L('✓ nie kupuje', '✓ not buying')) + (t ? (o ? ', ' : '') + t + L(' os.', ' ppl') : '');
}
/** Zlecenie przyszło z telefonów: pokaż je w wierszu, chyba że właśnie tu ktoś pisze. */
function fill(id) { const o = S.orders[id], r = $(`.or[data-g="${id}"]`); if (!r || (dirty === id && r.contains(document.activeElement))) return; delete msg[id]; if (!o) delete draft[id]; else draft[id] = [String(o.qty), o.qty ? String(o.maxPrice) : '']; const d = draft[id] || ['', '']; field(id, 0).value = d[0]; field(id, 1).value = d[1]; }
const field = (id, k) => $(`input[data-o="${id}"][data-k="${k}"]`);
/** Zatwierdza wiersz. Zwraca true, gdy zlecenie przyjęte. fix: drugi Enter zmniejsza ilość do możliwej. */
function submit(id, fix) {
  if (dirty === id) dirty = 0;
  const q = field(id, 0).value, p = field(id, 1).value; if (q === '') return false;
  const o = { groupId: id, qty: +q, maxPrice: +q ? +p : 0 }; if (o.qty && p === '') return false;
  const same = S.orders[id]; if (same && same.qty === o.qty && same.maxPrice === o.maxPrice) { if (msg[id]) { delete msg[id]; mark(id); } return true; }
  const bad = g$.orderProblem(S, o);
  if (bad === 'cash') {
    const can = Math.floor(S.cash[id] / o.maxPrice);
    if (fix && msg[id] && can > 0) { field(id, 0).value = can; draft[id] = [String(can), p]; delete msg[id]; return submit(id); }
    msg[id] = can > 0 ? (masked() ? L('Za mało gotówki. Enter: zmniejsz ilość', 'Not enough cash. Enter: reduce the quantity') : L('Za mało gotówki. Enter: zmień na ', 'Not enough cash. Enter: change to ') + can) : L('Grupa nie ma tyle na jedną sztukę', 'The group cannot afford even one'); if (S.orders[id]) X.dispatch({ type: 'CANCEL_ORDER', groupId: id }); mark(id); return false;
  }
  if (bad) { msg[id] = L('Sprawdź liczby', 'Check the numbers'); mark(id); return false; }
  delete msg[id]; X.dispatch({ type: 'SUBMIT_ORDER', order: o }); return true;
}
function keys(e) {
  const i = e.target; if (e.key !== 'Enter') return;
  if (i.dataset.o) {
    e.preventDefault(); const id = +i.dataset.o; if (i.dataset.k === '0' && +i.value !== 0 && field(id, 1).value === '') { field(id, 1).focus(); return; }
    if (submit(id, true)) { const n = S.config.groups.find(g => g.id > id && !S.orders[g.id]) || S.config.groups.find(g => !S.orders[g.id]); if (n) { field(n.id, 0).focus(); field(n.id, 0).select(); } else $('.next').focus(); }
  } else if (i.dataset.a) { e.preventDefault(); const n = field2(+i.dataset.a + 1); if (n) n.focus(); else $('[data-x="audit-check"]').focus(); }
}
const field2 = id => $(`input[data-a="${id}"]`);
function input(e) { const i = e.target; if (i.inputMode !== 'numeric' && i.getAttribute('inputmode') !== 'numeric') return; const v = i.value.replace(/\D/g, ''); if (v !== i.value) i.value = v; if (i.dataset.o) { const id = dirty = +i.dataset.o; draft[id] = [field(id, 0).value, field(id, 1).value]; if (msg[id]) { delete msg[id]; mark(id); } } }
function leave(e) { const i = e.target; if (!i.dataset || !i.dataset.o || S.phase !== 'orders') return; const id = i.dataset.o, to = e.relatedTarget; if (to && to.dataset && to.dataset.o === id) return; submit(+id); }
function change(e) {
  const x = e.target.dataset && e.target.dataset.x; if (x === 'peek') X.set({ peek: e.target.checked }); if (x === 'showM') X.setUi({ showM: e.target.checked }); if (x === 'pick') X.set({ pick: +e.target.value });
}
function warn(t) { const w = $('.warn'); if (w) { w.hidden = !t; w.textContent = t; } }
/** Następna faza (N, przycisk). */
function next() {
  const s = S; if (X.ui.audit) { if (X.ui.audit === 'done') X.setUi({ audit: null }); return; }
  if (s.phase === 'orders') {
    s.config.groups.forEach(g => { if (field(g.id, 0)) submit(g.id); });
    const left = S.config.groups.filter(g => !S.orders[g.id]); if (left.length && !armed) { armed = true; warn(L('Brakuje zleceń: ', 'Missing orders: ') + left.map(g => g.name).join(', ') + '. ' + L('Naciśnij jeszcze raz, żeby rozliczyć bez nich.', 'Press again to clear the market without them.')); return; }
    X.dispatch({ type: 'SETTLE' }); return;
  }
  if (s.phase === 'wages') X.dispatch({ type: 'PAY_WAGES' }); else if (s.phase === 'settle') X.dispatch({ type: 'EAT' }); else if (s.phase === 'event' && !s.eventDone) X.dispatch({ type: 'RUN_EVENT', to: X.pick || C.scenarios.suggested(s) });
  else if (s.phase === 'done') X.setUi({ tab: ((X.ui.tab || 0) + 1) % C.summary.tabs(s).length }); else X.dispatch({ type: 'NEXT' });
}
function click(e) {
  const b = e.target.closest('[data-x]'); if (e.target.closest('summary')) { const d = e.target.closest('details'); open = d.open ? '' : d.dataset.d; } if (!b || b.tagName !== 'BUTTON') return; const x = b.dataset.x;
  if (x === 'next') next(); else if (x === 'window') X.openProjector(); else if (x === 'close') X.togglePanel(false); else if (x === 'undo') X.undo('step'); else if (x === 'undo-round') X.undo('round'); else if (x === 'export') C.store.exportGame(S); else if (x === 'home') X.home(); else if (x === 'png') X.png();
  else if (x === 'sample') { const who = S.config.groups.filter(g => !C.room.isOpen() || !S.orders[g.id]); who.forEach(g => { delete msg[g.id]; const o = C.bots.human(S, g.id); field(g.id, 0).value = o.qty; field(g.id, 1).value = o.qty ? o.maxPrice : ''; draft[g.id] = [String(o.qty), String(o.qty ? o.maxPrice : '')]; }); who.forEach(g => submit(g.id)); $('.next').focus(); }
  else if (x === 'audit') X.setUi({ audit: 'count' }); else if (x === 'audit-end') X.setUi({ audit: null });
  else if (x === 'audit-check') { const c = {}; $$('input[data-a]').forEach(i => { if (i.value !== '') c[i.dataset.a] = +i.value; }); X.dispatch({ type: 'AUDIT', counted: c }, { audit: 'done' }); }
  else if (x === 'print') { const f = b.closest('form'), n = +f.amt.value, to = f.to.value; if (!n) { f.amt.focus(); return; } open = ''; X.dispatch({ type: 'PRINT_MONEY', amount: n, to: /\d/.test(to) ? +to : to, series: f.ser.value }); }
  else if (x === 'supply') X.dispatch({ type: 'SUPPLY_SHOCK', factor: +b.dataset.f }); else if (x === 'redenom') { open = ''; X.dispatch({ type: 'REDENOMINATE', ratio: +b.dataset.f, newSeries: C.scenarios.freeSeries(S) }); }
}
C.teacher = { mount, fill, mark: id => { if (S && S.phase === 'orders' && !X.ui.audit) mark(id); }, render, next, nextLabel, handout, reset: () => { key = ''; } };
})(window);
