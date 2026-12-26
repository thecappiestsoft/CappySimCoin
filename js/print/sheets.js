/* CappySimCoin – arkusze A4: banknoty, żetony, zlecenia, karty gospodarstw i karty wydarzeń. Wymiary w milimetrach. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, { L, esc, pick, nf } = C;
const at = (x, y, w, h, html, cls = '') => `<div class="pc ${cls}" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm">${html}</div>`;
/** Linie cięcia: pełne kreski przez całą kartkę, dobrze widoczne w czerni. */
const cuts = (xs, ys) => `<svg class="cuts" viewBox="0 0 210 297">${xs.map(x => `<path d="M${x} 0V297"/>`).join('')}${ys.map(y => `<path d="M0 ${y}H210"/>`).join('')}</svg>`;
const sheet = (inner, cap) => `<section class="sheet">${inner}${cap ? `<div class="foot">${esc(cap)}</div>` : ''}</section>`;
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const range = n => Array.from({ length: n }, (_, i) => i);

function notes(set, letter) {
  const list = []; Object.keys(set).map(Number).sort((a, b) => a - b).forEach(d => { for (let i = 0; i < set[d]; i++) list.push(d); });
  const pages = chunk(list.map((d, i) => [d, i + 1]), 10), xs = [5, 105, 205], ys = range(6).map(i => 20 + i * 50);
  return pages.map((p, k) => sheet(p.map(([d, nr], i) => at(5 + (i % 2) * 100, 20 + Math.floor(i / 2) * 50, 100, 50, C.art.note(d, letter, nr))).join('') + cuts(xs, ys), 'CappySimCoin · ' + L('seria', 'series') + ' ' + letter + ' · ' + L('arkusz', 'sheet') + ' ' + (k + 1) + '/' + pages.length + ' · ' + L('banknot ma 100 × 50 mm', 'each note is 100 × 50 mm')));
}
function tokens(n) {
  const xs = range(5).map(i => 25 + i * 40), ys = range(6).map(i => 48.5 + i * 40), pages = Math.ceil(n / 20);
  return range(pages).map(k => sheet(range(20).map(i => at(25 + (i % 4) * 40, 48.5 + Math.floor(i / 4) * 40, 40, 40, `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17.5" fill="#fff4e6" stroke="#5c2502" stroke-width=".6" stroke-dasharray="1.6 1.2"/><svg x="8" y="4.5" width="24" height="24" viewBox="0 0 40 40">${C.art.carrot()}</svg><text x="20" y="33.5" font-size="3.4" text-anchor="middle" font-family="Arial,sans-serif" fill="#1b1b1b">${L('runda ____', 'round ____')}</text></svg>`)).join('') + cuts(xs, ys), 'CappySimCoin · ' + L('żetony marchewek', 'carrot tokens') + ' · ' + (k + 1) + '/' + pages + ' · 40 × 40 mm'));
}
const badge = (g, s = 14) => `<svg width="${s}mm" height="${s}mm" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff" stroke="${C.art.GROUP[g.id - 1]}" stroke-width="3.5"/><text x="20" y="28" font-size="23" font-weight="800" text-anchor="middle" fill="#1b1b1b" font-family="Bahnschrift,Arial,sans-serif">${g.id}</text></svg>`;
function orders(c) {
  const list = []; for (let r = 1; r <= c.rounds; r++) c.groups.forEach(g => list.push([g, r]));
  return chunk(list, 4).map(p => sheet(p.map(([g, r], i) => at((i % 2) * 105, Math.floor(i / 2) * 148.5, 105, 148.5, `<div class="ord"><header>${badge(g)}<div><b>${esc(g.name)}</b><span>${L('Tajne zlecenie, runda', 'Secret order, round')} ${r}</span></div></header><p>${L('Kupujemy', 'We are buying')} <i></i> ${L('sztuk marchewek', 'carrots')}</p><p>${L('i płacimy najwyżej', 'and will pay at most')} <i></i> ${L('KB za sztukę.', 'KB each.')}</p><small>${L('Ilość × cena nie może być większa niż wasza gotówka. Złóżcie kartkę na pół i oddajcie nauczycielowi.', 'Quantity × price cannot be more than your cash. Fold the slip and hand it to the teacher.')}</small></div>`)).join('') + cuts([105], [148.5])));
}
function cards(c) {
  const rows = range(c.rounds).map(i => `<tr><td>${i + 1}</td><td></td><td></td><td></td><td></td></tr>`).join('');
  return chunk(c.groups, 2).map(p => sheet(p.map((g, i) => at(0, i * 148.5, 210, 148.5, `<div class="hh"><header>${badge(g, 18)}<div><b>${esc(g.name)}</b><span>${L('Karta gospodarstwa · skarbnik:', 'Household card · treasurer:')} ____________________</span></div><svg width="22mm" height="24mm" viewBox="0 -8 100 112">${C.art.head({ hat: 'straw', mood: 'happy' })}</svg></header><table><tr><th>${L('Runda', 'Round')}</th><th>${L('Cena', 'Price')}</th><th>${L('Kupione marchewki', 'Carrots bought')}</th><th>${L('Gotówka na koniec', 'Cash at the end')}</th><th>${L('Zadowolenie', 'Happiness')}</th></tr>${rows}</table><small>${L('Zjedzona marchewka: +1. Runda bez marchewki: −1. Na koniec liczą się też marchewki w spiżarni i to, ile marchewek kupicie za gotówkę.', 'A carrot eaten: +1. A round without one: −1. At the end, carrots in the pantry and the carrots your cash can buy also count.')}</small></div>`)).join('') + cuts([], [148.5])));
}
function events(c) {
  return chunk(C.scenarios.all(c), 4).map(p => sheet(p.map((e, i) => at((i % 2) * 105, Math.floor(i / 2) * 148.5, 105, 148.5, `<div class="evc"><span>${L('Wydarzenie po rundzie', 'Event after round')} ${e.round}</span>${C.eventArt(e)}<b>${pick(e.card.title)}</b><p>${pick(e.card.text)}</p></div>`)).join('') + cuts([105], [148.5])));
}
/** Ilustracja karty wydarzenia, pole 200 × 120. */
C.eventArt = e => {
  const kapi = (x, y, w, o) => `<svg x="${x}" y="${y}" width="${w}" height="${w * 1.45}" viewBox="0 -16 100 146">${C.art.bust(o)}</svg>`, bill = (x, y, r, l) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect width="30" height="15" rx="1.5" fill="${C.art.seriesOf(l || 'B')[0]}" stroke="${C.art.seriesOf(l || 'B')[1]}" stroke-width="1.2"/><circle cx="22" cy="7.5" r="4.5" fill="#fff"/><path d="M4 5h9M4 9h7" stroke="${C.art.seriesOf(l || 'B')[1]}" stroke-width="2"/></g>`;
  const ground = '<rect width="200" height="120" rx="8" fill="#cfe9ef"/><path d="M0 92q50-14 100-4t100-4v28q0 8-8 8H8q-8 0-8-8z" fill="#8cc06a"/>';
  let inner = '';
  if (!e || e.type === 'quiet') inner = ground + '<circle cx="164" cy="26" r="13" fill="#ffd43b"/>' + kapi(66, 26, 66, { mood: 'calm', hat: 'mandarin' });
  else if (e.type === 'SUPPLY_SHOCK') inner = e.factor < 1 ? '<rect width="200" height="120" rx="8" fill="#ffe3a3"/><circle cx="160" cy="28" r="19" fill="#f76707"/><path d="M0 88h200v24q0 8-8 8H8q-8 0-8-8z" fill="#c99a5b"/><path d="M20 95l14 8-4 14M74 92l-8 12 12 12M130 94l16 6-2 16M176 92l-8 14" fill="none" stroke="#6b4a21" stroke-width="2"/>' + kapi(20, 26, 60, { mood: 'sad' }) + `<svg x="112" y="66" width="26" height="26" viewBox="0 0 40 40">${C.art.carrot('#c98a4b')}</svg>` : ground + '<path d="M120 34q0-12 14-12 6-12 20-8t14 14q12 2 10 12H120z" fill="#fff" stroke="#6b8a99" stroke-width="1.5"/><path d="M130 46l-4 10M146 46l-4 10M162 46l-4 10M138 58l-4 10M154 58l-4 10" stroke="#1971c2" stroke-width="3" stroke-linecap="round"/>' + kapi(22, 26, 60, { mood: 'happy' }) + [104, 126, 148, 170].map(x => `<svg x="${x}" y="76" width="22" height="22" viewBox="0 0 40 40">${C.art.carrot()}</svg>`).join('');
  else if (e.type === 'REDENOMINATE') inner = ground + kapi(18, 26, 60, { mood: 'happy', hat: 'glasses' }) + '<g font-family="Bahnschrift,Arial,sans-serif" font-weight="800"><rect x="92" y="18" width="94" height="38" rx="5" fill="#fff" stroke="#1b1b1b" stroke-width="1.5"/><text x="101" y="47" font-size="30">100</text><path d="M120 24l42 26M120 50l42-26" stroke="#c92a2a" stroke-width="3.5"/><path d="M139 60v14m-6-6l6 7 6-7" fill="none" stroke="#1b1b1b" stroke-width="3"/><rect x="118" y="78" width="42" height="34" rx="5" fill="#c5e8b0" stroke="#1b1b1b" stroke-width="1.5"/><text x="132" y="105" font-size="30">1</text></g>';
  else if (e.to === 'one') inner = ground + '<rect x="112" y="84" width="64" height="16" fill="#adb5bd" stroke="#495057" stroke-width="1.5"/><g style="filter:grayscale(1) brightness(1.25)">' + kapi(116, 10, 52, { mood: 'calm', scarf: '#888' }) + '</g>' + kapi(24, 38, 50, { mood: 'happy', hat: 'straw' }) + bill(80, 70, -14, e.series) + bill(76, 90, 8, e.series);
  else if (e.pct === 50) inner = ground + '<g transform="translate(70 12)"><path d="M-22 4h100" stroke="#343a40" stroke-width="3"/><path d="M28 4v8" stroke="#343a40" stroke-width="3"/><path d="M2 26q0-14 26-14 22 0 24 14l34-2v6l-36 4q-6 8-24 8-24 0-24-16z" fill="#e8590c" stroke="#5c2502" stroke-width="1.5"/><path d="M4 26q2-10 16-11v11z" fill="#d0ebff" stroke="#5c2502"/></g>' + bill(40, 62, -18, e.series) + bill(88, 58, 10, e.series) + bill(134, 66, -8, e.series) + bill(64, 88, 6, e.series) + bill(112, 90, 20, e.series);
  else inner = '<rect width="200" height="120" rx="8" fill="#dfe7f5"/><rect y="98" width="200" height="22" fill="#8d99ae"/><rect x="84" y="40" width="96" height="60" rx="6" fill="#364a63"/><circle cx="110" cy="62" r="13" fill="#adb5bd" stroke="#1b1b1b" stroke-width="2"/><circle cx="142" cy="62" r="13" fill="#adb5bd" stroke="#1b1b1b" stroke-width="2"/><rect x="160" y="50" width="12" height="7" rx="2" fill="#ffd43b"/><path d="M84 88h-34" stroke="#1b1b1b" stroke-width="4"/>' + bill(52, 72, 0, e.series) + bill(44, 88, -10, e.series) + bill(22, 98, 6, e.series) + kapi(2, 22, 50, { mood: e.pct > 100 ? 'wow' : 'happy', hat: 'goggles' });
  return `<svg class="evart" viewBox="0 0 200 120">${inner}</svg>`;
};
/** what: {notes: {A: true…}, tokens, orders, cards, events} → HTML wszystkich arkuszy. */
function build(config, plan, what) {
  let out = []; for (const k of Object.keys(plan.notes)) if (what.notes[k]) out = out.concat(notes(plan.notes[k], k));
  if (what.tokens) out = out.concat(tokens(plan.tokens)); if (what.orders) out = out.concat(orders(config)); if (what.cards) out = out.concat(cards(config)); if (what.events) out = out.concat(events(config));
  return out;
}
C.sheets = { build, notes, tokens, orders, cards, events };
})(typeof window !== 'undefined' ? window : globalThis);
