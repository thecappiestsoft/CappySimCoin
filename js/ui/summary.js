/* CappySimCoin – podsumowanie: ranking, wykres, pytania, notka historyczna i eksport PNG. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, { L, nf, kb, esc, pick } = C, A = C.art;
const tabs = v => { const s = C.scenarios.byId(v.config.scenarioId); return ['rank', 'chart', 'talk'].concat(s.history ? ['past'] : []); };
const tabName = k => ({ rank: L('Ranking', 'Ranking'), chart: L('Ceny i pieniądze', 'Prices and money'), talk: L('Pytania', 'Questions'), past: L('Jak było naprawdę', 'In real life') })[k];
/** Udział serii w pieniądzu, w procentach; serie poniżej 1% dostają dokładność do dziesiątej. */
const parts = v => { const all = Object.values(v.issued).reduce((a, b) => a + b, 0); return Object.entries(v.issued).map(([k, x]) => ({ k, p: x / all * 100 })); };
const pct = p => nf(p, p < 10 && p % 1 > .04 ? 1 : 0) + '%';

function rank(v) {
  const rows = C.stats.ranking(v), P = C.projector;
  return `<table class="rank n${rows.length}"><thead><tr><td></td><td>${L('Grupa', 'Group')}</td><td>${L('Zadowolenie', 'Happiness')}</td><td>${L('Audyt', 'Audit')}</td><td>${L('Spiżarnia', 'Pantry')}</td><td>${L('Oszczędności', 'Savings')}</td><td>${L('Punkty', 'Points')}</td></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.place === 1 ? 'win' : ''}" style="--i:${rows.length - i}"><td class="pl">${r.place}.</td><th scope="row">${P.badge(r.groupId)}<span>${esc(r.name)}</span>${r.place === 1 ? `<svg class="hat" viewBox="0 -18 100 118">${A.head({ hat: 'party', mood: 'happy' })}</svg>` : ''}</th><td>${nf(r.happiness).replace('-', '−')}</td><td>${r.audit}</td><td>${r.pantry}</td><td>${r.savings} <small>${kb(r.cash)}</small></td><td class="tot">${nf(r.total).replace('-', '−')}</td></tr>`).join('')}</tbody></table><p class="how">${L('Oszczędności: tyle marchewek kupi wasza gotówka po ostatniej cenie.', 'Savings: how many carrots your cash buys at the last price.')}</p>`;
}
function share(v) {
  const ps = parts(v);
  return `<div class="share"><h3>${ps.length > 1 ? L('Skąd są pieniądze w obiegu', 'Where the money in circulation came from') : L('Wszystkie pieniądze są z początku gry. Nikt nic nie dodrukował.', 'All the money dates from the start. Nothing was printed.')}</h3><div class="bar">${ps.map(x => `<i style="flex:${x.p} 0 0"><svg width="100%" height="100%"><rect width="100%" height="100%" fill="${A.fillOf(x.k)}"/></svg></i>`).join('')}</div><ul>${ps.map(x => `<li><svg viewBox="0 0 20 20"><rect width="20" height="20" rx="3" fill="${A.fillOf(x.k)}" stroke="${A.seriesOf(x.k)[1]}"/></svg>${x.k === 'A' ? L('start', 'start') : L('dodruk', 'print')} ${x.k} <b>${pct(x.p)}</b></li>`).join('')}</ul></div>`;
}
/** Jedno zdanie z liczbami z tej gry. */
function fact(v) {
  const d = C.stats.series(v), p = d.price[d.price.length - 1], m = d.money[d.money.length - 1], x = k => k >= 300 ? '×' + nf(k / 100, k < 1000 && Math.round(k / 10) % 10 ? 1 : 0) : Math.round(k) === 100 ? L('bez zmian', 'unchanged') : (k > 100 ? '+' : '−') + nf(Math.abs(k - 100)) + '%';
  return p === null ? '' : `${L('Od początku gry. Ilość pieniądza:', 'Since the start. Amount of money:')} <b>${x(m)}</b>. ${L('Cena marchewki:', 'Price of a carrot:')} <b>${x(p)}</b>.`;
}
function render(el, v, ui, anim) {
  const T = tabs(v), t = T[Math.min(ui.tab || 0, T.length - 1)], s = C.scenarios.byId(v.config.scenarioId); el.hidden = false;
  const body = { rank: () => rank(v), chart: () => `<p class="fact">${fact(v)}</p><div class="plot"></div>${share(v)}`, talk: () => `<ol class="qs">${s.questions.map((q, i) => `<li style="--i:${i}">${pick(q)}</li>`).join('')}</ol>`, past: () => `<div class="past"><svg viewBox="0 -18 100 148">${A.bust({ hat: 'glasses', mood: 'calm', scarf: '#1864ab' })}</svg><div><h3>${pick(s.history.title)}</h3><p>${pick(s.history.text)}</p></div></div>` }[t]();
  el.innerHTML = `<div class="sh"><div><h2>${pick(s.title)}</h2><p>${pick(s.teaches)}</p></div><nav role="tablist">${T.map((k, i) => `<button role="tab" data-tab="${i}" aria-selected="${k === t}">${tabName(k)}</button>`).join('')}</nav></div><div class="sb t-${t}${anim ? ' in' : ''}">${body}</div>${anim && t === 'rank' ? confetti() : ''}`;
  if (t === 'chart') { const p = el.querySelector('.plot'), r = p.getBoundingClientRect(), fs = 1.75 * parseFloat(getComputedStyle(document.documentElement).fontSize); if (r.width > 80) { p.innerHTML = C.charts.lines(v, { w: Math.floor(r.width), h: Math.floor(r.height), fs }); C.charts.hover(p, v, true); if (anim) p.classList.add('draw'); } }
}
const confetti = () => '<div class="conf" aria-hidden="true">' + Array.from({ length: 26 }, (_, i) => `<svg viewBox="0 0 40 40" style="left:${(i * 37) % 100}%;animation-delay:${(i * 131) % 1500 + 900}ms;--r:${(i * 67) % 360}deg">${A.carrot()}</svg>`).join('') + '</div>';

/** Obrazek podsumowania 1600 × 1240 jako samodzielny SVG. */
function poster(v) {
  const s = C.scenarios.byId(v.config.scenarioId), rows = C.stats.ranking(v), ps = parts(v), F = C.charts.FONT; let x = 60;
  const bar = ps.map(p => { const w = p.p / 100 * 1480, r = `<rect x="${x}" y="690" width="${Math.max(1, w - 2)}" height="44" fill="${A.fillOf(p.k)}"/>`; x += w; return r; }).join(''); let lx = 60;
  const leg = ps.map(p => { const t = (p.k === 'A' ? 'start' : L('dodruk', 'print')) + ' ' + p.k + ': ' + pct(p.p), r = `<rect x="${lx}" y="750" width="24" height="24" rx="3" fill="${A.fillOf(p.k)}"/><text x="${lx + 32}" y="770" font-size="24">${t}</text>`; lx += 60 + t.length * 13; return r; }).join('');
  const cols = [[60, 'start', ''], [110, 'start', L('Grupa', 'Group')], [760, 'end', L('Zadowolenie', 'Happiness')], [900, 'end', L('Audyt', 'Audit')], [1070, 'end', L('Spiżarnia', 'Pantry')], [1370, 'end', L('Oszczędności', 'Savings')], [1540, 'end', L('Punkty', 'Points')]];
  const H = 880 + rows.length * 42 + 60, cell = (i, y, t, b) => `<text x="${cols[i][0]}" y="${y}" text-anchor="${cols[i][1]}" font-size="26"${b ? ' font-weight="800"' : ''}>${t}</text>`;
  const table = rows.map((r, i) => { const y = 876 + i * 42; return (i ? `<path d="M60 ${y - 30}H1540" stroke="#d5dde6"/>` : '') + cell(0, y, r.place + '.', 1) + cell(1, y, esc(r.name), 1) + cell(2, y, r.happiness) + cell(3, y, r.audit) + cell(4, y, r.pantry) + cell(5, y, r.savings + ' (' + kb(r.cash) + ')') + cell(6, y, r.total, 1); }).join('');
  const defs = A.defs().match(/<defs>.*<\/defs>/s)[0], chart = C.charts.lines(v, { w: 1480, h: 480, fs: 26, bg: '#fff' });
  return { w: 1600, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${H}" viewBox="0 0 1600 ${H}" font-family="${F}" fill="#14213d">${defs}<rect width="1600" height="${H}" fill="#fff"/><rect width="1600" height="120" fill="#0f5c4d"/><text x="60" y="58" font-size="40" font-weight="800" fill="#fff">CappySimCoin · ${esc(pick(s.title))}</text><text x="60" y="96" font-size="24" fill="#fff">${C.store.stamp()} · ${esc(pick(s.teaches))}</text><svg x="60" y="150" width="1480" height="480">${chart}</svg><text x="60" y="674" font-size="26" font-weight="700">${L('Skąd są pieniądze w obiegu', 'Where the money in circulation came from')}</text>${bar}${leg}<g fill="#4a5872">${cols.map((c, i) => `<text x="${c[0]}" y="832" text-anchor="${c[1]}" font-size="22">${c[2]}</text>`).join('')}</g>${table}<text x="1540" y="${H - 22}" text-anchor="end" font-size="20" fill="#4a5872">© 2026 CappySoft.pl</text></svg>` };
}
function png(v) {
  const p = poster(v), img = new Image(); return new Promise((ok, no) => { img.onload = () => { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').drawImage(img, 0, 0, p.w, p.h); c.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png'); }; img.onerror = () => no(new Error('svg')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(p.svg); });
}
C.summary = { render, tabs, poster, png };
})(window);
