/* CappySimCoin – rysunki SVG: Kapi, marchewka, banknoty i ich wzory. Wszystko własne, bez symboli państwowych. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {};
/* Barwy grup: obok koloru zawsze jest numer i nazwa. */
const GROUP = ['#d9480f', '#1971c2', '#2b8a3e', '#9c36b5', '#c2255c', '#0b7285', '#8a5a00', '#4c4fc4'];
/* Serie: kolor tła i wzór. Wzór wystarcza do rozpoznania serii na wydruku czarno-białym. */
const SERIES = [['#ffd8a8', '#d9480f', 'dots'], ['#a5e3dc', '#0b7285', 'lines'], ['#dccbf7', '#6741d9', 'waves'], ['#c5e8b0', '#2b8a3e', 'checks'], ['#fbc4d8', '#a61e4d', 'zigzag'], ['#bcd8fb', '#1864ab', 'rings'], ['#e6e3a1', '#6b6400', 'plus'], ['#f0cbb8', '#8f3a14', 'tri']];
const seriesOf = letter => SERIES[(letter.charCodeAt(0) - 65) % SERIES.length];
const SHAPES = {
  dots: c => `<circle cx="1.5" cy="1.5" r=".75" fill="${c}"/><circle cx="4.5" cy="4.5" r=".75" fill="${c}"/>`,
  lines: c => `<path d="M-1 7L7-1M-1 1L1-1M5 7L7 5" stroke="${c}" stroke-width=".8"/>`,
  waves: c => `<path d="M0 1.5q1.5-2 3 0t3 0M0 4.5q1.5-2 3 0t3 0" fill="none" stroke="${c}" stroke-width=".7"/>`,
  checks: c => `<path d="M0 0h3v3H0zM3 3h3v3H3z" fill="${c}" opacity=".55"/>`,
  zigzag: c => `<path d="M0 2l1.5-1.5L3 2 4.5 .5 6 2M0 5l1.5-1.5L3 5l1.5-1.5L6 5" fill="none" stroke="${c}" stroke-width=".7"/>`,
  rings: c => `<circle cx="3" cy="3" r="1.9" fill="none" stroke="${c}" stroke-width=".7"/>`,
  plus: c => `<path d="M3 1.2v3.6M1.2 3h3.6" stroke="${c}" stroke-width=".9"/>`,
  tri: c => `<path d="M3 1l2 3.6H1z" fill="${c}" opacity=".7"/>`
};
const defs = () => '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + SERIES.map(([bg, ink, shape], i) => `<pattern id="ps${i}" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${bg}"/>${SHAPES[shape](ink)}</pattern>`).join('') + '</defs></svg>';
const fillOf = letter => `url(#ps${(letter.charCodeAt(0) - 65) % SERIES.length})`;

const HATS = {
  leaf: '<path d="M50 14q-2-12 12-13 1 13-12 13z" fill="#5c940d" stroke="#2b3a10" stroke-width="1.5"/>',
  flower: '<g stroke="#5b2338" stroke-width="1.2" fill="#fff">' + [0, 72, 144, 216, 288].map(a => `<circle cx="50" cy="4" r="4.5" transform="rotate(${a} 50 10)"/>`).join('') + '</g><circle cx="50" cy="10" r="4" fill="#f59f00" stroke="#5b2338" stroke-width="1.2"/>',
  mandarin: '<circle cx="50" cy="8" r="9.5" fill="#f76707" stroke="#5c2502" stroke-width="1.5"/><path d="M50-1q5-5 9-2-3 5-9 2z" fill="#5c940d" stroke="#2b3a10"/>',
  glasses: '<g fill="#fff" fill-opacity=".75" stroke="#22150c" stroke-width="2.5"><circle cx="31" cy="39" r="9"/><circle cx="69" cy="39" r="9"/><path d="M40 38q10-5 20 0" fill="none"/></g>',
  straw: '<ellipse cx="50" cy="17" rx="36" ry="6" fill="#ffd43b" stroke="#5f4200" stroke-width="1.5"/><path d="M32 16Q33-4 50-4t18 20z" fill="#ffd43b" stroke="#5f4200" stroke-width="1.5"/><path d="M32 13h36" stroke="#c92a2a" stroke-width="4"/>',
  top: '<ellipse cx="50" cy="16" rx="26" ry="4.5" fill="#212529"/><path d="M34 15V-8h32v23z" fill="#212529"/><path d="M34 9h32" stroke="#e8590c" stroke-width="4"/>',
  goggles: '<path d="M14 24h72" stroke="#5f3b1c" stroke-width="5"/><g fill="#a5d8ff" stroke="#343a40" stroke-width="3"><circle cx="38" cy="22" r="9"/><circle cx="62" cy="22" r="9"/></g>',
  party: '<path d="M36 16L50-14l14 30z" fill="#e64980" stroke="#5b1132" stroke-width="1.5"/><circle cx="50" cy="-14" r="4" fill="#ffd43b" stroke="#5f4200"/><path d="M42 5l12 8M46-4l8 6" stroke="#fff" stroke-width="2.5"/>',
  carrots: '<g stroke="#5c2502" stroke-width="1.2">' + [-38, -13, 13, 38].map(a => `<g transform="rotate(${a} 50 60)"><path d="M46-2h8l-4 17z" fill="#f76707"/><path d="M50-2q-5-6-6-9 5 1 6 5 1-4 6-5-1 4-6 9z" fill="#5c940d"/></g>`).join('') + '</g>'
};
/** Głowa Kapiego, pole 100 × 100 (kapelusz może wystawać w górę). mood: calm | happy | sad | wow */
function head(o = {}) {
  const e = { calm: '<path d="M26 40q5 5 10 0M64 40q5 5 10 0" fill="none" stroke="#22150c" stroke-width="3" stroke-linecap="round"/>', happy: '<path d="M26 42q5-7 10 0M64 42q5-7 10 0" fill="none" stroke="#22150c" stroke-width="3" stroke-linecap="round"/>', sad: '<circle cx="31" cy="41" r="3.5" fill="#22150c"/><circle cx="69" cy="41" r="3.5" fill="#22150c"/><path d="M24 34l11-4M76 34l-11-4" stroke="#22150c" stroke-width="2.5" stroke-linecap="round"/>', wow: '<circle cx="31" cy="40" r="5.5" fill="#fff" stroke="#22150c" stroke-width="2"/><circle cx="69" cy="40" r="5.5" fill="#fff" stroke="#22150c" stroke-width="2"/><circle cx="31" cy="40" r="2.5"/><circle cx="69" cy="40" r="2.5"/>' }[o.mood || 'calm'];
  const m = { calm: 'M42 78q8 5 16 0', happy: 'M38 75q12 13 24 0', sad: 'M42 81q8-6 16 0', wow: 'M46 78a4 4 0 1 0 8 0 4 4 0 1 0-8 0' }[o.mood || 'calm'];
  return `<g class="kh"><ellipse cx="20" cy="22" rx="8" ry="9" fill="#8a5a33" stroke="#3b2412" stroke-width="2"/><ellipse cx="80" cy="22" rx="8" ry="9" fill="#8a5a33" stroke="#3b2412" stroke-width="2"/><path d="M14 44Q14 14 50 14t36 30v26q0 25-36 25T14 70z" fill="#b07a48" stroke="#3b2412" stroke-width="2"/><path d="M27 64q0-13 23-13t23 13v9q0 17-23 17T27 73z" fill="#8a5a33"/><ellipse cx="41" cy="60" rx="3.5" ry="2.5" fill="#3b2412"/><ellipse cx="59" cy="60" rx="3.5" ry="2.5" fill="#3b2412"/><path d="${m}" fill="none" stroke="#3b2412" stroke-width="2.5" stroke-linecap="round"/><g class="eyes">${e}</g>${o.hat ? HATS[o.hat] : ''}</g>`;
}
/** Cały Kapi od pasa w górę, pole 100 × 130; scarf = kolor chustki. */
const bust = (o = {}) => `<path d="M8 130q0-44 42-44t42 44z" fill="#a06c3e" stroke="#3b2412" stroke-width="2"/>${head(o)}<path d="M22 88q28 16 56 0l3 11q-31 17-62 0z" fill="${o.scarf || '#2b8a3e'}" stroke="#00000055" stroke-width="1.5"/>`;
/** Marchewka, pole 40 × 40. */
const carrot = (o = '#f76707') => `<g stroke="#5c2502" stroke-width="1.2" stroke-linejoin="round"><path d="M27 13q-4-9 1-11 2 4 1 9 3-7 9-6-1 6-7 8 6 0 7 4-5 4-11-2z" fill="#5c940d" stroke="#2b3a10"/><path d="M29 12q5 5 0 11Q20 34 4 38 6 21 18 12q6-5 11 0z" fill="${o}"/><path d="M15 16l4 4M10 23l5 4M23 23l-4-3" fill="none"/></g>`;

const HAT_OF = { 1: 'leaf', 5: 'flower', 10: 'mandarin', 20: 'glasses', 50: 'straw', 100: 'top', 500: 'goggles', 1000: 'party', 10000: 'carrots' };
/** Banknot 100 × 50 (jednostka = 1 mm). */
function note(d, letter, nr, o = {}) {
  const [bg, ink] = seriesOf(letter), t = C.nf(d), w = t.length, fs = w < 3 ? 25 : w < 4 ? 21 : w < 6 ? 16.5 : 13;
  return `<svg class="note" viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${C.esc(t + ' KB, ' + C.L('seria', 'series') + ' ' + letter)}"><rect width="100" height="50" fill="${bg}"/><rect x="2" y="2" width="96" height="46" rx="4" fill="${fillOf(letter)}" stroke="${ink}" stroke-width=".7"/>`
    + `<rect x="5" y="5" width="51" height="28" rx="3.5" fill="#fff"/><text x="8" y="${27 - (25 - fs) * .3}" font-size="${fs}" font-weight="800" fill="${ink}" font-family="Bahnschrift,'DIN Alternate','Arial Narrow',Arial,sans-serif">${t}</text><text x="53.5" y="11.5" font-size="6" font-weight="700" text-anchor="end" fill="#1b1b1b" font-family="Bahnschrift,'DIN Alternate',Arial,sans-serif">KB</text><text x="8.3" y="31.2" font-size="3.2" fill="#1b1b1b" font-family="Arial,sans-serif">${C.L('kapibucksów', 'capybucks').replace('kapibucksów', d === 1 ? 'kapibucks' : 'kapibucksów').replace('capybucks', d === 1 ? 'capybuck' : 'capybucks')}</text>`
    + `<circle cx="77" cy="21.5" r="16" fill="#fff" stroke="${ink}" stroke-width=".8"/><svg x="64.5" y="7" width="25" height="28" viewBox="0 -14 100 112" overflow="visible">${head({ hat: HAT_OF[d], mood: d >= 500 ? 'wow' : d >= 50 ? 'happy' : 'calm' })}</svg>`
    + `<rect x="5" y="36" width="90" height="9" rx="2" fill="#fff"/><text x="7" y="39.7" font-size="2.9" font-weight="700" fill="#1b1b1b" font-family="Arial,sans-serif">${C.L('Pieniądz szkolny.', 'School play money.')}</text><text x="7" y="43.3" font-size="2.9" fill="#1b1b1b" font-family="Arial,sans-serif">${C.L('Nie jest środkiem płatniczym.', 'Not legal tender.')}</text>`
    + `<text x="93" y="42.6" font-size="5.6" font-weight="700" text-anchor="end" fill="${ink}" font-family="Bahnschrift,'DIN Alternate',Arial,sans-serif">${letter} ${o.blank ? '' : String(nr).padStart(4, '0')}</text></svg>`;
}
C.art = { GROUP, SERIES, seriesOf, fillOf, defs, head, bust, carrot, note, HAT_OF };
})(typeof window !== 'undefined' ? window : globalThis);
