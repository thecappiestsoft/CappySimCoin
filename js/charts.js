/* CappySimCoin – wykresy SVG bez bibliotek. Cena i ilość pieniądza to dwie różne wielkości, więc obie są pokazane jako
   indeksy (początek = 100) na jednej osi: widać od razu, czy rosną razem. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, { L, nf } = C;
const COLOR = { price: '#d9480f', money: '#1864ab', ink: '#14213d', soft: '#4a5872', grid: '#d5dde6' };
const FONT = "Bahnschrift,'DIN Alternate','Segoe UI',Arial,sans-serif";
const nice = m => { const p = Math.pow(10, Math.floor(Math.log10(m))); for (const k of [1, 1.5, 2, 3, 4, 5, 6, 8, 10]) if (k * p >= m) return k * p; return 10 * p; };
const dot = (x, y, fs) => `<circle cx="${x}" cy="${y}" r="${fs * .23}" fill="${COLOR.price}" stroke="#fff" stroke-width="2"/>`;
const box = (x, y, fs) => `<rect x="${x - fs * .2}" y="${y - fs * .2}" width="${fs * .4}" height="${fs * .4}" fill="${COLOR.money}" stroke="#fff" stroke-width="2"/>`;

/** s = stan (także widok rzutnika); o: {w, h, fs, money, bg} */
function lines(s, o) {
  const { w, h, fs } = o, d = C.stats.series(s), n = s.config.rounds, showM = o.money !== false;
  const all = [100].concat(d.price.filter(x => x !== null), showM ? d.money : []), top = nice(Math.max(150, ...all) * 1.04);
  const left = Math.round(fs * (.7 + nf(top).length * .56)), right = Math.round(fs * ((showM ? 4.9 : 3.3) + .58 * Math.max(...all.map(x => nf(Math.round(x)).length)))), y0 = h - fs * 1.7, y1 = fs * 2.3;
  const X = r => left + (r - 1) / (n - 1) * (w - left - right), Y = v => y0 - v / top * (y0 - y1);
  let g = `<rect width="${w}" height="${h}" fill="${o.bg || 'none'}"/>`;
  for (const v of [0, top / 2, top]) g += `<path d="M${left} ${Y(v)}H${w - right}" stroke="${COLOR.grid}" stroke-width="1.5"/><text x="${left - fs * .35}" y="${Y(v) + fs * .34}" text-anchor="end" font-size="${fs}" fill="${COLOR.soft}">${nf(v)}</text>`;
  for (let r = 1; r <= n; r++) g += `<text x="${X(r)}" y="${h - fs * .3}" text-anchor="middle" font-size="${fs}" fill="${COLOR.soft}">${r}</text>`;
  /* kiedy coś się wydarzyło: litera serii dodruku, susza, deszcz, nożyczki */
  const marks = {}; s.events.forEach(e => { if (e.type === 'PRINT_MONEY' && !showM) return; const k = e.type === 'PRINT_MONEY' ? '+' + e.series : e.type === 'SUPPLY_SHOCK' ? (e.factor < 1 ? '☀' : '☂') : '✂'; (marks[e.round] = marks[e.round] || new Set()).add(k); });
  for (const r in marks) g += `<path d="M${X(+r)} ${y1 - fs * .1}V${y0}" stroke="${COLOR.soft}" stroke-width="1.5" stroke-dasharray="3 6"/><text x="${X(+r)}" y="${y1 - fs * .3}" text-anchor="middle" font-size="${fs * .8}" fill="${COLOR.soft}">${[...marks[r]].join(' ')}</text>`;
  const ends = [];
  const draw = (vals, key, name) => {
    const pts = vals.map((v, i) => v === null ? null : [X(i + 1), Y(v), v]).filter(Boolean); if (!pts.length) return;
    const last = pts[pts.length - 1];
    g += `<path class="ln" pathLength="1" d="M${pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}" fill="none" stroke="${COLOR[key]}" stroke-width="${fs * .16}" stroke-linejoin="round" stroke-linecap="round"/>` + pts.map(p => (key === 'price' ? dot : box)(p[0], p[1], fs)).join('');
    ends.push({ x: last[0], y: last[1], v: last[2], name });
  };
  if (showM) draw(d.money, 'money', L('Pieniądz', 'Money')); draw(d.price, 'price', L('Cena', 'Price'));
  ends.sort((a, b) => a.y - b.y); if (ends.length === 2 && ends[1].y - ends[0].y < fs * 1.1) { const m = (ends[0].y + ends[1].y) / 2; ends[0].ly = m - fs * .55; ends[1].ly = m + fs * .55; }
  ends.forEach(e => { g += `<text x="${e.x + fs * .5}" y="${(e.ly || e.y) + fs * .34}" font-size="${fs}" font-weight="700" fill="${COLOR.ink}" stroke="#fff" stroke-width="${fs * .2}" paint-order="stroke">${e.name} ${nf(Math.round(e.v))}</text>`; });
  const item = (x, key, t) => `<path d="M${x} ${fs * .62}h${fs * 1.3}" stroke="${COLOR[key]}" stroke-width="${fs * .16}"/>${(key === 'price' ? dot : box)(x + fs * .65, fs * .62, fs)}<text x="${x + fs * 1.6}" y="${fs * .92}" font-size="${fs * .8}" fill="${COLOR.ink}">${t}</text>`;
  g += item(left, 'price', L('indeks cen', 'price index')) + (showM ? item(left + fs * 7.4, 'money', L('indeks ilości pieniądza', 'money index')) : '');
  const cap = L('Wykres: indeks cen', 'Chart: price index') + ' ' + d.price.map(x => x === null ? '–' : nf(x)).join(', ') + (showM ? '; ' + L('ilość pieniądza', 'money') + ' ' + d.money.map(x => nf(x)).join(', ') : '');
  return `<svg class="chart" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${C.esc(cap)}" font-family="${FONT}" data-x0="${left}" data-x1="${w - right}">${g}<path class="cross" stroke="${COLOR.ink}" stroke-width="1.5" visibility="hidden" d="M0 ${y1}V${y0}"/></svg>`;
}
/** Podpowiedź po najechaniu: wszystkie wartości z rundy najbliższej kursorowi. */
function hover(wrap, s, money) {
  const svg = wrap.querySelector('svg.chart'); if (!svg) return;
  const n = s.config.rounds, d = C.stats.series(s), tip = wrap.appendChild(Object.assign(document.createElement('div'), { className: 'tip', hidden: true })), cross = svg.querySelector('.cross');
  const off = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
  svg.onpointerleave = off;
  svg.onpointermove = e => {
    const b = svg.getBoundingClientRect(), k = svg.viewBox.baseVal.width / b.width, x0 = +svg.dataset.x0, x1 = +svg.dataset.x1, r = Math.max(1, Math.min(n, 1 + Math.round(((e.clientX - b.left) * k - x0) / (x1 - x0) * (n - 1)))), h = s.history[r - 1]; if (!h) return off();
    const x = x0 + (r - 1) / (n - 1) * (x1 - x0); cross.setAttribute('visibility', 'visible'); cross.setAttribute('transform', `translate(${x} 0)`);
    tip.innerHTML = `<b>${L('Runda', 'Round')} ${r}</b><span><b>${h.price === null ? '–' : C.kb(h.price)}</b> ${L('cena', 'price')}</span><span><b>${nf(h.priceIndex)}</b> ${L('indeks cen', 'price index')}</span>${money ? `<span><b>${C.kb(h.M)}</b> ${L('w obiegu', 'in circulation')} (${nf(d.money[r - 1])})</span>` : ''}<span><b>${h.sold} / ${h.supply}</b> ${L('sprzedane', 'sold')}</span>`;
    tip.hidden = false; const bb = wrap.getBoundingClientRect(); tip.style.left = Math.max(0, Math.min(b.left - bb.left + x / k + 12, bb.width - tip.offsetWidth - 4)) + 'px'; tip.style.top = Math.max(0, e.clientY - bb.top - tip.offsetHeight - 10) + 'px';
  };
}
C.charts = { lines, hover, COLOR, FONT };
})(typeof window !== 'undefined' ? window : globalThis);
