/* CappySimCoin – widok na rzutnik. Dostaje tylko widok publiczny (game.publicView), więc nie zna treści zleceń. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, { L, nf, kb, esc, carrots, pick } = C, A = C.art;
const PHASES = ['wages', 'orders', 'settle', 'eat', 'event'];
const phaseName = p => ({ wages: L('Wypłata', 'Payday'), orders: L('Zlecenia', 'Orders'), settle: L('Rynek', 'Market'), eat: L('Jedzenie', 'Meal'), event: L('Wydarzenie', 'Event') })[p];
const carrotIcon = '<svg class="ic" viewBox="0 0 40 40" aria-hidden="true">' + A.carrot() + '</svg>', smile = '<svg class="ic" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#ffd43b" stroke="#5f4200" stroke-width="2"/><path d="M12 23q8 10 16 0" fill="none" stroke="#5f4200" stroke-width="3" stroke-linecap="round"/><circle cx="14" cy="16" r="2.4" fill="#5f4200"/><circle cx="26" cy="16" r="2.4" fill="#5f4200"/></svg>';
/** Banknoty słownie: „2×20, 1×5”. */
const noteList = n => C.money.desc(n).map(d => `<span class="nt">${n[d]}×<b>${nf(d)}</b></span>`).join(' ') || '–';
const badge = id => `<span class="bd" style="--g:${A.GROUP[id - 1]}">${id}</span>`;
const bill = l => `<svg viewBox="0 0 100 50"><rect x="1" y="1" width="98" height="48" rx="5" fill="${A.fillOf(l)}" stroke="${A.seriesOf(l)[1]}" stroke-width="2"/><rect x="8" y="9" width="42" height="32" rx="4" fill="#fff"/><text x="29" y="33" text-anchor="middle" font-size="21" font-weight="800" fill="${A.seriesOf(l)[1]}">KB</text><circle cx="75" cy="25" r="15" fill="#fff"/><svg x="62" y="11" width="26" height="26" viewBox="0 0 100 100">${A.head()}</svg></svg>`;
const envelope = '<svg viewBox="0 0 60 40"><rect x="1.5" y="1.5" width="57" height="37" rx="4" fill="#fff" stroke="#14213d" stroke-width="3"/><path d="M3 4l27 20L57 4" fill="none" stroke="#14213d" stroke-width="3"/></svg>';

let el = null, now = null, UI = {}, desk = null, run = 0, motion = true, chartKey = '';
const $ = q => el.querySelector(q), $$ = q => [...el.querySelectorAll(q)], wait = ms => new Promise(r => setTimeout(r, ms));
const name = id => now.config.groups[id - 1].name;

function mount(root) {
  el = root; now = null; chartKey = '';
  el.innerHTML = `<header class="awn"><div class="brand">${carrotIcon}<span>CappySimCoin</span></div><div class="yr" aria-live="polite"></div><ol class="phs"></ol><div class="dock"></div></header>
<div class="market"><section class="stall"><div class="sign"><h2></h2><div class="flaps" role="img"></div><p class="chg"></p></div><div class="shop"><svg class="booth" viewBox="0 0 520 176" preserveAspectRatio="xMidYMax meet"></svg><div class="lbl"></div><p class="say" aria-live="polite"></p></div></section><section class="board"></section></div>
<div class="tiles"></div><div class="fx" aria-hidden="true"></div><div class="ov" hidden></div><div class="sum" hidden></div><div class="rj" hidden></div>`;
}

/* ---------- stałe części ---------- */
const priceNow = v => C.stats.price(v);
const fmtPrice = p => nf(p, p % 1 && p < 1000 ? 1 : 0);
function head(v) {
  $('.yr').innerHTML = `${L('Runda', 'Round')} <b>${v.round}</b> ${L('z', 'of')} <b>${v.config.rounds}</b>`;
  $('.phs').innerHTML = PHASES.map(p => `<li${p === v.phase ? ' class="on" aria-current="step"' : ''}>${phaseName(p)}</li>`).join('');
}
function setFlaps(text) { $('.flaps').innerHTML = [...text].map(c => /\d/.test(c) ? `<span class="fl"><i>${c}</i></span>` : `<span class="fl sep"><i>${c === '\u00a0' ? ' ' : c}</i></span>`).join('') + '<span class="u">KB</span>'; $('.flaps').setAttribute('aria-label', text + ' KB'); }
function sign(v) {
  const p = priceNow(v), h = v.history[v.history.length - 1];
  $('.sign h2').textContent = p === null ? L('Cena marchewki w dniu zerowym', 'Carrot price on day zero') : L('Cena marchewki', 'Price of a carrot');
  setFlaps(p === null ? nf(Math.max(1, Math.round(v.config.startCash * .3))) : fmtPrice(p)); change(v, h);
}
function change(v, h) {
  const c = $('.chg'); c.className = 'chg';
  if (!h) { c.classList.add('soft'); c.textContent = L('Orientacyjna. Prawdziwą ustalicie sami.', 'A rough guide. You will set the real one.'); return; }
  if (h.unit !== v.unit) { c.textContent = L('w nowych KB, wartość ta sama', 'in new KB, same value'); return; }
  const x = h.inflationPct;
  if (h.price === null) c.textContent = L('Brak transakcji, cena bez zmian', 'No trades, price unchanged');
  else if (x === null) c.textContent = L('Pierwsza cena rynkowa', 'First market price');
  else if (x === 0) c.textContent = L('■ bez zmian', '■ no change');
  else { c.classList.add(x > 0 ? 'up' : 'down'); c.innerHTML = `<b>${x > 0 ? '▲' : '▼'} ${x > 0 ? L('wzrost o', 'up') : L('spadek o', 'down')} ${nf(Math.abs(x), Math.abs(x) < 10 && x % 1 ? 1 : 0)}%</b> ${L('w rok', 'in a year')}`; }
}
function booth(v, sold) {
  const Q = v.supply, h = v.history[v.history.length - 1], after = ['settle', 'eat', 'event'].includes(v.phase) && h, all = after ? h.supply : Q, left = after ? all - (sold === undefined ? h.sold : sold) : Q;
  const per = Math.ceil(all / 2), w = Math.min(34, 200 / per), rot = after && v.phase !== 'settle';
  let car = ''; for (let i = 0; i < all; i++) { const x = 292 + (i % per) * w, y = i < per ? 112 : 86; if (i < left) car += `<g class="cr" transform="translate(${x} ${y})"><svg width="38" height="38" viewBox="0 0 40 40">${A.carrot(rot ? '#a58a63' : undefined)}</svg></g>`; }
  $('.booth').innerHTML = `<g class="kapi" transform="translate(112 18) scale(1.15)">${A.bust({ hat: 'straw', mood: v.phase === 'event' && v.supplyFactor < 1 ? 'sad' : v.phase === 'settle' || v.phase === 'eat' ? 'happy' : 'calm', scarf: '#d9480f' })}</g>${car}<path d="M278 142h224l-10 34H288z" fill="#c98a4b" stroke="#5b3510" stroke-width="3"/><path d="M283 158h214" stroke="#5b3510" stroke-width="2"/><rect x="0" y="162" width="520" height="12" rx="3" fill="#e9c46a" stroke="#5b3510" stroke-width="2"/><g class="till"><rect x="16" y="104" width="88" height="58" rx="6" fill="#364a63" stroke="#14213d" stroke-width="3"/><rect x="25" y="113" width="70" height="22" rx="3" fill="#cfe9ef"/><path d="M28 148h64" stroke="#e9c46a" stroke-width="5"/></g>`;
  $('.lbl').innerHTML = `<span title="${L('Kasa farmy', 'Farm till')}">${UI.audit === 'count' ? '? KB' : kb(v.farmCash)}</span><span>${after ? L('zostało ', 'left: ') + left : carrots(Q)}</span>`;
}
function say(v) {
  const h = v.history[v.history.length - 1], n = v.config.groups.length, s = $('.say');
  const t = { wages: v.round === 1 ? L('Pierwsza wypłata! Skarbnicy, po banknoty.', 'First payday! Treasurers, come and get your notes.') : L('Wypłata! Tyle farma zarobiła rok temu, po równo.', 'Payday! Last year’s takings, shared equally.'), orders: L('Piszcie tajne zlecenia.', 'Write your secret orders.') + ' ' + L('Złożone', 'In') + `: <b>${v.ordered.length}</b> ${L('z', 'of')} <b>${n}</b>`,
    settle: !h || h.price === null ? L('Nikt nic nie kupił. Marchewki zgniją.', 'Nobody bought anything. The carrots will rot.') : L('Wszyscy płacą tyle, ile dał ostatni, kto się załapał.', 'Everyone pays what the last buyer to make it offered.'), eat: L('Smacznego! Każda grupa oddaje jeden żeton.', 'Enjoy! Each group hands in one token.'), event: L('Co przyniesie rok?', 'What will the year bring?') }[v.phase] || '';
  s.innerHTML = v.phase === 'eat' && h && h.sold < h.supply ? t + ' ' + L('Niesprzedane gniją: ', 'Unsold ones rot: ') + `<b>${h.supply - h.sold}</b>.` : t;
}
function tiles(v) {
  const p = priceNow(v), au = v.audits[v.audits.length - 1];
  $('.tiles').style.setProperty('--n', v.config.groups.length);
  $('.tiles').innerHTML = v.config.groups.map(g => {
    const c = v.cash[g.id], real = p ? c / p : null, h = v.history[v.history.length - 1], ate = v.phase === 'eat' || v.phase === 'event', last = v.history.length > 1 ? v.history[v.history.length - 2].happiness : null, d = ate && h && h.happiness ? h.happiness[g.id] - (last ? last[g.id] : 0) : 0, sent = v.phase === 'orders' && v.ordered.includes(g.id);
    const row = UI.audit === 'done' && au ? au.rows.find(r => r.groupId === g.id) : null;
    return `<article class="tile${sent ? ' sent' : ''}" data-g="${g.id}" style="--g:${A.GROUP[g.id - 1]}"><svg class="face" viewBox="-2 -16 104 116" aria-hidden="true">${A.head({ mood: d < 0 ? 'sad' : d > 0 ? 'happy' : 'calm' })}</svg>${badge(g.id)}<h3><span>${esc(g.name)}</span></h3><p class="cash${c >= 10000 ? ' long' : ''}">${UI.audit === 'count' ? '? KB' : kb(c)}</p>`
      + (row ? `<p class="au ${row.ok ? 'ok' : 'no'}">${row.ok ? '✓ ' + L('zgadza się', 'matches') : row.counted === null ? L('nie policzono', 'not counted') : '≠ ' + L('policzono', 'counted') + ' ' + nf(row.counted)}</p>` : `<p class="real" title="${L('Tyle marchewek kupi ta gotówka po ostatniej cenie', 'Carrots this cash would buy at the last price')}">= ${UI.audit === 'count' || real === null ? '?' : nf(real, 1)} ${carrotIcon}</p>`)
      + `<p class="pts"><span title="${L('Zadowolenie', 'Happiness')}">${smile}${nf(v.happiness[g.id]).replace('-', '−')}</span><span title="${L('Marchewki w spiżarni', 'Carrots in the pantry')}">${pantry}${v.carrots[g.id]}</span></p>${sent ? `<span class="env">${envelope}<em>${L('złożone', 'in')}</em></span>` : ''}</article>`;
  }).join('');
}
const pantry = '<svg class="ic" viewBox="0 0 40 40" aria-hidden="true"><path d="M4 16h32l-4 20H8z" fill="#c98a4b" stroke="#5b3510" stroke-width="2.5"/><path d="M8 16q12-22 24 0" fill="none" stroke="#5b3510" stroke-width="3"/></svg>';
const stat = (t, x) => `<div><span>${t}</span><b>${x}</b></div>`;
function table(v, kind, list) {
  const w = kind === 'wages', rows = v.config.groups.map(g => { const r = list.find(x => x.groupId === g.id); return `<tr data-g="${g.id}"><th scope="row">${badge(g.id)}<span>${esc(g.name)}</span></th>` + (r ? (w ? '' : `<td class="q">${r.qty} ${carrotIcon}</td>`) + `<td class="amt">${kb(r.amount)}</td><td class="nts">${noteList(r.notes)}${r.change && Object.keys(r.change).length ? ` <em>${L('reszta', 'change')} ${noteList(r.change)}</em>` : ''}</td>` : `<td colspan="${w ? 2 : 3}" class="none">${L('bez marchewki', 'no carrots')}</td>`) + '</tr>'; }).join('');
  return `<table class="desk n${v.config.groups.length}"><caption>${w ? L('Kasjer wypłaca', 'The cashier pays out') : L('Kto ile dostaje i płaci', 'Who gets what and pays what')}</caption><thead><tr><td>${L('Grupa', 'Group')}</td>${w ? '' : `<td>${L('Dostaje', 'Gets')}</td>`}<td>${w ? L('Pensja', 'Wage') : L('Płaci', 'Pays')}</td><td>${L('Banknoty', 'Notes')}</td></tr></thead><tbody>${rows}</tbody></table>`;
}
function board(v, force) {
  const b = $('.board'), kind = v.phase === 'wages' && desk ? 'wages' : v.phase === 'settle' && v.payments ? 'settle' : 'chart';
  el.dataset.board = kind;
  if (kind !== 'chart') { chartKey = ''; b.innerHTML = kind === 'wages' ? table(v, 'wages', desk) : table(v, 'settle', v.payments.list); b.classList.remove('tight'); if (b.scrollHeight > b.clientHeight + 2) { b.classList.add('tight'); b.querySelector('caption').insertAdjacentHTML('beforeend', `<small>${L('banknoty: patrz panel', 'notes: see the panel')}</small>`); } return; } b.classList.remove('tight');
  const h = v.history[v.history.length - 1], showM = UI.showM !== false;
  b.innerHTML = `<div class="stats">${stat(L('Indeks cen', 'Price index'), h ? nf(h.priceIndex) : '100')}${showM ? stat(L('Pieniądze w obiegu', 'Money in circulation'), kb(v.M)) : ''}${stat(L('Sprzedane', 'Sold'), h ? h.sold + ' / ' + h.supply : '– / ' + v.supply)}</div><div class="plot"></div>`;
  const plot = b.querySelector('.plot'), r = plot.getBoundingClientRect(); if (r.width < 80) return;
  const fs = 1.75 * parseFloat(getComputedStyle(document.documentElement).fontSize);
  if (!v.history.length) { plot.innerHTML = `<p class="empty">${L('Tu pojawi się wykres cen. Pierwszy punkt powstanie, gdy rozliczycie rynek.', 'The price chart will appear here. The first point comes when the market clears.')}</p>`; return; }
  plot.innerHTML = C.charts.lines(v, { w: Math.floor(r.width), h: Math.floor(r.height), fs, money: showM }); C.charts.hover(plot, v, showM);
  const k = v.history.length + ':' + v.M; if (motion && !force && k !== chartKey) plot.classList.add('draw'); chartKey = k;
}
function overlay(v, open) {
  const o = $('.ov');
  if (UI.audit) { const au = v.audits[v.audits.length - 1], ok = au ? au.rows.filter(r => r.ok).length : 0; o.hidden = false; o.className = 'ov audit'; o.innerHTML = `<div class="card flat"><svg class="kc" viewBox="0 -16 100 146">${A.bust({ hat: 'glasses', mood: 'calm', scarf: '#1864ab' })}</svg><div><h2>${UI.audit === 'count' ? L('Audyt!', 'Audit!') : L('Wynik audytu', 'Audit result')}</h2><p>${UI.audit === 'count' ? L('Policzcie gotówkę i zapiszcie kwotę na karcie gospodarstwa. Zgodność z bankiem to dodatkowy punkt.', 'Count your cash and write the amount on your household card. Matching the bank earns an extra point.') : L('Zgadza się w grupach: ', 'Matching groups: ') + `<b>${ok}</b> ${L('z', 'of')} <b>${v.config.groups.length}</b>. ` + L('Kto ma inną kwotę, wyrównuje ją z kasjerem.', 'Anyone with a different amount settles up with the cashier.')}</p></div></div>`; return; }
  const ev = open || (v.phase === 'event' ? (v.eventDone ? v.events.filter(e => e.round === v.round && !e.manual) : null) : undefined);
  if (ev === undefined) { o.hidden = true; o.innerHTML = ''; return; }
  o.hidden = false; o.className = 'ov ev'; const back = `<div class="back"><svg viewBox="0 -16 100 130">${A.head({ hat: 'mandarin' })}</svg><b>?</b></div>`;
  o.innerHTML = `<div class="flip${ev ? ' open' : ''}"><div class="card">${ev ? cardFace(v, ev) : ''}</div>${back}</div>`;
}
function cardFace(v, list) {
  const e = list[list.length - 1];
  if (!e) return `<div class="art">${C.eventArt(null)}</div><div><h2>${L('Spokojny rok', 'A quiet year')}</h2><p>${L('Nic się nie wydarzyło. Bank odpoczywa, marchewki rosną.', 'Nothing happened. The bank rests and the carrots grow.')}</p></div>`;
  const sc = e.card ? C.scenarios.cardOf(e.card, v.config.rounds) : null;
  const to = e.type !== 'PRINT_MONEY' ? '' : e.to === 'all' ? L('Każda grupa dostaje', 'Each group gets') + ' <b>' + kb(e.get[1].amount) + '</b>: ' + noteList(e.get[1].notes) : e.to === 'farm' ? L('Pieniądze trafiają do kasy farmy, więc wzrosną pensje.', 'The money goes to the farm till, so wages will rise.') : L('Całość dostaje', 'All of it goes to') + ` <b>${esc(v.config.groups[e.to - 1].name)}</b>.`;
  const big = e.type === 'PRINT_MONEY' ? `<p class="big">+${kb(e.amount)} <span class="ser" style="--s:${A.seriesOf(e.series)[0]};--i:${A.seriesOf(e.series)[1]}">${L('seria', 'series')} ${e.series}</span></p>` : e.type === 'SUPPLY_SHOCK' ? `<p class="big">${L('Zbiory:', 'Harvest:')} ${carrots(e.supply)}</p>` : `<p class="big">${nf(e.ratio)} ${L('starych', 'old')} KB → 1 ${L('nowy', 'new')} KB</p>`;
  const title = sc ? pick(sc.card.title) : e.type === 'PRINT_MONEY' ? L('Bank drukuje', 'The bank prints') : e.type === 'SUPPLY_SHOCK' ? (e.factor < 1 ? L('Gorsze zbiory', 'A poor harvest') : e.factor > 1 ? L('Świetne zbiory', 'A bumper harvest') : L('Zwykłe zbiory', 'A normal harvest')) : L('Denominacja', 'Redenomination');
  const text = sc ? pick(sc.card.text) : e.type === 'PRINT_MONEY' ? L('Przybyło pieniędzy, a marchewek nie.', 'There is more money, but no more carrots.') : e.type === 'SUPPLY_SHOCK' ? L('Ilość pieniędzy się nie zmieniła.', 'The amount of money has not changed.') : L('Oddajcie stare banknoty i odbierzcie nowe.', 'Hand in the old notes and collect new ones.');
  return `<div class="art">${C.eventArt(sc || { type: e.type, factor: e.factor, to: e.to === 'all' ? 'all' : 'one', pct: 100, series: e.series })}</div><div><h2>${title}</h2>${big}<p>${text} ${to}</p></div>`;
}

/* ---------- ruch ---------- */
const mid = q => { const r = (typeof q === 'string' ? $(q) : q).getBoundingClientRect(), b = el.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; };
function fly(html, from, to, o = {}) {
  const [x0, y0] = mid(from), [x1, y1] = mid(to), n = document.createElement('div'), w = (o.w || 5) * parseFloat(getComputedStyle(document.documentElement).fontSize); n.className = 'fly'; n.style.width = w + 'px'; n.innerHTML = html; $('.fx').append(n);
  const j = (o.jit || 0) * (Math.random() - .5), up = Math.min(y0, y1) - 60 - Math.random() * 60, T = (x, y, s, r) => `translate(${x - w / 2}px,${y - w / 4}px) scale(${s}) rotate(${r}deg)`;
  return n.animate([{ transform: T(x0 + j, y0, .3, 0), opacity: 0 }, { transform: T(x0 + j, y0 - 20, 1, -14), opacity: 1, offset: .15 }, { transform: T((x0 + x1) / 2 + j, up, 1.1, 160), opacity: 1, offset: .55 }, { transform: T(x1, y1, .5, 360), opacity: .9 }], { duration: o.ms || 900, delay: o.delay || 0, easing: 'cubic-bezier(.45,.1,.4,1)', fill: 'both' }).finished.then(() => n.remove(), () => n.remove());
}
function tween(node, a, b, ms = 700) { const t0 = performance.now(), id = run; const f = t => { if (id !== run || !node.isConnected) return; const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); node.textContent = kb(Math.round(a + (b - a) * e)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
const tile = id => $(`.tile[data-g="${id}"]`);
function pop(id, text, cls) { const s = document.createElement('span'); s.className = 'pop ' + cls; s.textContent = text; tile(id).append(s); setTimeout(() => s.remove(), 1600); }
async function spin(text, me) {
  const old = [...$('.flaps').querySelectorAll('.fl:not(.sep)')].length; if ([...text].length !== old) setFlaps(text.replace(/\d/g, '0'));
  const cells = $$('.flaps .fl:not(.sep)'), goal = [...text].filter(c => /\d/.test(c));
  for (let k = 0; k < 13 + cells.length * 3; k++) { if (me !== run) return; cells.forEach((c, i) => { const stop = 12 + i * 3; if (k > stop) return; c.innerHTML = `<i class="t">${k === stop ? goal[i] : Math.floor(Math.random() * 10)}</i>`; if (k === stop) c.classList.add('set'); }); await wait(65); }
}

async function animate(prev, v, me) {
  const alive = () => me === run, G$ = v.config.groups;
  if (prev.phase === 'wages' && v.phase === 'orders') {
    render(v); G$.forEach((g, i) => { const c = tile(g.id).querySelector('.cash'), a = prev.cash[g.id], b = v.cash[g.id]; if (a === b) return; c.textContent = kb(a); for (let k = 0; k < 3; k++) fly(bill(Object.keys(v.moneyBySeries).pop()), '.till', tile(g.id), { delay: i * 90 + k * 110, jit: 30 }); setTimeout(() => { if (alive()) { tween(c, a, b); tile(g.id).classList.add('bump'); } }, 850 + i * 90); });
    return;
  }
  if (prev.phase === 'orders' && v.phase === 'settle') {
    const h = v.history[v.history.length - 1]; el.dataset.busy = '1';
    head(v); $('.say').innerHTML = L('Licytacja! Otwieramy koperty…', 'Auction time! Opening the envelopes…');
    prev.ordered.forEach((id, i) => { const e = tile(id).querySelector('.env'); fly(envelope, tile(id), '.sign', { delay: i * 110, w: 4.5 }); if (e) e.classList.add('gone'); });
    await wait(700 + prev.ordered.length * 110); if (!alive()) return; $('.sign').classList.add('shake'); $('.chg').textContent = '…'; $('.sign h2').textContent = L('Cena marchewki', 'Price of a carrot');
    if (h.price !== null) await spin(fmtPrice(h.price), me); if (!alive()) return; $('.sign').classList.remove('shake'); change(v, h);
    const done = []; let k = 0; v.payments.list.forEach(r => { for (let i = 0; i < Math.min(r.qty, 6); i++) done.push(fly(carrotIcon, '.booth .cr', tile(r.groupId), { delay: 70 * k++, w: 3, jit: 120 })); fly(bill(Object.keys(v.moneyBySeries).pop()), tile(r.groupId), '.till', { delay: 70 * k + 250 }); });
    await wait(250); if (!alive()) return; booth(v); await wait(500 + 70 * k); if (!alive()) return;
    tiles(v); v.payments.list.forEach(r => { tween(tile(r.groupId).querySelector('.cash'), prev.cash[r.groupId], v.cash[r.groupId]); pop(r.groupId, '+' + r.qty, 'c'); }); await wait(500); if (!alive()) return;
    delete el.dataset.busy; render(v); $('.board').classList.add('rows'); setTimeout(() => $('.board') && $('.board').classList.remove('rows'), 1500); return;
  }
  render(v);
  if (prev.phase === 'settle' && v.phase === 'eat') { G$.forEach((g, i) => { const d = v.happiness[g.id] - prev.happiness[g.id], t = tile(g.id); setTimeout(() => { if (!alive()) return; pop(g.id, d > 0 ? '+1' : '−1', d > 0 ? 'p' : 'm'); t.classList.add(d > 0 ? 'chew' : 'sad'); }, i * 130); }); return; }
  if (v.events.length > prev.events.length) {
    const fresh = v.events.slice(prev.events.length), e = fresh[fresh.length - 1];
    if (v.phase !== 'event' || e.manual) { overlay(v, [e]); setTimeout(() => { if (me === run) overlay(v); }, 6000); }
    const f = $('.flip'); if (f) { f.classList.remove('open'); void f.offsetWidth; f.classList.add('open'); }
    const rain = (id, k0) => { const a = prev.cash[id], b = v.cash[id], c = tile(id).querySelector('.cash'); if (a === b) return; c.textContent = kb(a); for (let k = 0; k < 7; k++) fly(bill(e.series), '.ov .art', tile(id), { delay: 900 + k0 * 60 + k * 170, jit: 260, ms: 1100, w: 6 }); setTimeout(() => { if (alive()) { tween(c, a, b, 1400); tile(id).classList.add('bump'); } }, 1700); };
    if (e.type !== 'SUPPLY_SHOCK' && motion) G$.forEach((g, i) => rain(g.id, i));
  }
}
function render(v, force) { head(v); sign(v); booth(v); say(v); tiles(v); overlay(v); board(v, force); el.dataset.phase = v.phase; el.classList.toggle('dry', v.supplyFactor < 1); }

/** m: {view, ui, desk, motion, jump} – jump = bez animacji (cofnięcie, wczytanie). */
function show(m) {
  if (!el) return; const prev = now, v = m.view; now = v; UI = m.ui || {}; desk = m.desk; motion = m.motion !== false; const me = ++run; $('.fx').innerHTML = ''; delete el.dataset.busy;
  const sum = $('.sum'); if (v.phase === 'done') { el.dataset.phase = 'done'; $('.ov').hidden = true; head(v); C.summary.render(sum, v, UI, motion && !m.jump && !(prev && prev.phase === 'done')); return; } sum.hidden = true; sum.innerHTML = '';
  if (prev && prev.phase !== 'done' && motion && !m.jump && (v.phase !== prev.phase || v.events.length > prev.events.length)) animate(prev, v, me).catch(() => { delete el.dataset.busy; if (me === run) render(v); }); else render(v);
}
/** Kod pokoju dla telefonów; r = null, gdy ma go nie być. */
function room(r) {
  const o = el && $('.rj'); if (!o) return; o.hidden = !r; if (!r) { o.innerHTML = ''; return; }
  o.innerHTML = `<div class="rcard"><div class="qr">${r.url ? G.CappyRoom.qrSvg(r.url, { title: L('Kod QR do gry', 'QR code for the game') }) : ''}</div><div><h2>${r.locked ? L('Wejście jest zamknięte', 'The door is closed') : L('Dołącz telefonem', 'Join with your phone')}</h2><p>${L('Zeskanuj kod albo wejdź na', 'Scan the code or go to')} <b>${esc(r.addr || '')}</b> ${L('i wybierz „Dołącz telefonem”.', 'and choose “Join with a phone”.')}</p><p class="cd">${esc(r.code)}</p><p>${L('W pokoju: ', 'In the room: ')}<b>${r.online}</b>${r.none ? L(', bez grupy: ', ', no group: ') + `<b>${r.none}</b>` : ''}</p></div><div class="grp">${now ? now.config.groups.map((g, i) => `<span>${badge(g.id)} ${esc(g.name)}: ${r.n[i] || 0}</span>`).join('') : ''}</div></div>`;
}
const resize = () => { if (el && now) { if (now.phase === 'done') C.summary.render($('.sum'), now, UI, false); else if (!el.dataset.busy) board(now, true); } };
C.projector = { mount, show, room, resize, badge, noteList, carrotIcon, smile, pantry, phaseName, busy: () => !!(el && el.dataset.busy) };
})(window);
