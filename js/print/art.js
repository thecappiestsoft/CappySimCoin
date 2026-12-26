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

/* Kapi: ta sama kapibara co w serii Echo. Rysunek w jej układzie (środek głowy w 0,0), potem zmniejszony do pola 100 × 100. */
const INK = '#1b1230', FUR = '#c98a52', DARK = '#956648', LIGHT = '#e8c49c';
const pair = f => f + `<g transform="scale(-1 1)">${f}</g>`;
const EAR = `<path d="M46-46C42-66 54-80 68-79S86-62 76-42z" fill="${DARK}"/><path d="M56-52C53-64 60-71 67-70S74-60 69-49z" fill="${LIGHT}" stroke="none"/>`;
/* Kapelusz z rondem ma otwory na uszy, żeby kapibara nie traciła swojego kształtu. */
const HOLE_EAR = `<ellipse cx="72" cy="-62" rx="21" ry="8.5" fill="#8a6424" stroke-width="4"/><path d="M52-60C48-84 58-98 71-97S94-80 88-60C80-55 60-55 52-60z" fill="${DARK}"/><path d="M62-62C59-78 65-87 72-86S82-76 79-62z" fill="${LIGHT}" stroke="none"/>`;
const HATS = {
  leaf: '<path d="M-4-61C-46-69-52-107-22-125C-6-115 2-107 6-93C14-109 30-117 48-113C54-85 32-61-4-61zM-4-63L-18-103M0-65L34-97" fill="#58b84f"/>',
  flower: '<g fill="#ff9ec4">' + [0, 72, 144, 216, 288].map(a => `<circle cy="-105" r="14" transform="rotate(${a} 0 -86)"/>`).join('') + '</g><circle cy="-86" r="12" fill="#ffd23c"/>',
  mandarin: '<ellipse cy="-83" rx="27" ry="25" fill="#ff9226"/><path d="M-15-91C-11-98-4-100 2-100" fill="none" stroke="#ffd38a"/><path d="M0-105C4-119 18-121 25-115C20-105 9-102 0-105z" fill="#4fb04c" stroke-width="4"/>',
  glasses: '<g fill="#fff" fill-opacity=".45" stroke-width="7"><circle cx="-47" cy="-15" r="25"/><circle cx="47" cy="-15" r="25"/><path d="M-22-18Q0-30 22-18M-72-20l-11-5M72-20l11-5" fill="none"/></g>',
  straw: '<ellipse cy="-59" rx="91" ry="17" fill="#f3cf6b"/>' + pair(`<g transform="translate(-7)">${HOLE_EAR}</g>`) + '<path d="M-50-62C-50-118 50-118 50-62C20-54-20-54-50-62z" fill="#f9df8f"/><path d="M-50-75C-20-67 20-67 50-75V-62C20-54-20-54-50-62z" fill="#ff6b57" stroke-width="4"/>',
  top: '<ellipse cy="-62" rx="48" ry="11" fill="#3b2f63"/><path d="M-32-64L-35-116C-14-122 14-122 35-116L32-64C12-58-12-58-32-64z" fill="#3b2f63"/><path d="M-33-79C-12-73 12-73 33-79L32-64C12-58-12-58-32-64z" fill="#ff9226" stroke-width="4"/>',
  goggles: '<path d="M-73-46C-46-60 46-60 73-46L79-30C48-44-48-44-79-30z" fill="#7d5231"/><g fill="#9adcf5"><circle cx="-24" cy="-56" r="21"/><circle cx="24" cy="-56" r="21"/></g><path d="M-34-60q4-8 12-8M14-60q4-8 12-8" fill="none" stroke="#fff"/>',
  party: '<path d="M-28-61L0-120L28-61C10-56-10-56-28-61z" fill="#ff7fb0"/><path d="M-17-79L13-89M-23-65L19-76" fill="none" stroke="#fff3b0" stroke-width="6"/><circle cy="-120" r="10" fill="#ffcf3a" stroke-width="4"/>',
  carrots: '<g>' + [-26, 26, 0].map(a => `<g transform="rotate(${a} 0 0)"><path d="M0-104C-16-110-18-124-13-130C-5-126-2-120 0-114C2-122 6-128 13-130C18-122 14-110 0-104z" fill="#4fb04c" stroke-width="4"/><path d="M-15-101C-6-108 6-108 15-101C14-84 7-66 0-58C-7-66-14-84-15-101z" fill="#ff8126"/><path d="M-12-90h9M11-82h-8" stroke-width="3.5"/></g>`).join('') + '</g>'
};
const EYES = {
  calm: '<ellipse cx="47" cy="-15" rx="11" ry="13.5" fill="' + INK + '" stroke="none"/>',
  happy: '<path d="M36-8C38-24 56-24 58-8" fill="none" stroke-width="7"/>',
  wow: '<ellipse cx="47" cy="-15" rx="13" ry="15.5" fill="' + INK + '" stroke="none"/>'
};
EYES.sad = EYES.calm;
const TEETH = y => `<path d="M-10 ${y}h20v10q0 3-3 3h-14q-3 0-3-3z" fill="#fff" stroke-width="3.5"/><path d="M0 ${y}v12" stroke-width="3"/>`;
const OPEN = '<path d="M-29 26C-14 31 14 31 29 26C28 50 13 58 0 58S-28 50-29 26z" fill="#7c2740"/><path d="M-17 48C-8 41 8 41 17 48C10 56-10 56-17 48z" fill="#ff8b96" stroke="none"/>' + TEETH(29);
const MOUTH = { calm: TEETH(32) + '<path d="M-30 25C-18 38-4 36 0 27C4 36 18 38 30 25" fill="none"/>', happy: OPEN, wow: OPEN, sad: '<path d="M-22 44C-12 32 12 32 22 44" fill="none"/>' };
const box = s => `<g transform="translate(50 50) scale(.52)" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;
/** Głowa Kapiego, pole 100 × 100 (kapelusz może wystawać w górę). mood: calm | happy | sad | wow */
function head(o = {}) {
  const m = o.mood || 'calm', glint = m === 'happy' ? '' : '<g fill="#fff" stroke="none"><circle cx="-43" cy="-20" r="4.5"/><circle cx="51" cy="-20" r="4.5"/></g>';
  return `<g class="kh">${box((o.hat === 'straw' ? '' : pair(EAR))
    + `<path d="M-86 6C-90-38-66-66-34-69C-12-71 12-71 34-69C66-66 90-38 86 6C86 44 66 66 38 69C14 72-14 72-38 69C-66 66-86 44-86 6z" fill="${FUR}"/><path d="M-56 22C-56 0-34-8 0-8S56 0 56 22L58 40C58 58 40 66 0 66S-58 58-58 40z" fill="${LIGHT}" stroke="none"/>`
    + pair(`<ellipse cx="72" cy="22" rx="10" ry="8" fill="#e07a6c" stroke="none"/><path d="M7 2C15-2 24 2 23 8C19 13 10 12 7 2z" fill="${INK}" stroke="none"/>` + (m === 'sad' ? '<path d="M35-42L57-35" fill="none"/>' : ''))
    + MOUTH[m] + `<g class="eyes">${pair(EYES[m])}${glint}</g>` + (o.hat ? HATS[o.hat] : ''))}</g>`;
}
/** Cały Kapi od pasa w górę, pole 100 × 130; scarf = kolor chustki. Chustka leży pod głową i pod łapkami. */
const bust = (o = {}) => box(`<path d="M-80 154C-84 110-74 58-44 48C-20 40 20 40 44 48C74 58 84 110 80 154z" fill="${FUR}"/><path d="M-53 154C-53 118-30 98 0 98S53 118 53 154z" fill="${LIGHT}" stroke="none"/><path d="M8 84L30 122L6 118z" fill="${o.scarf || '#2b8a3e'}"/><path d="M-62 60C-34 74 34 74 62 60L66 78C36 98-36 98-66 78z" fill="${o.scarf || '#2b8a3e'}"/>`
  + pair(`<path d="M60 88Q80 108 66 126" fill="none" stroke-width="40"/><path d="M60 88Q80 108 66 126" fill="none" stroke="${FUR}" stroke-width="30"/><ellipse cx="65" cy="127" rx="22" ry="20" fill="${DARK}"/><path d="M55 131v8M64 133v8M73 131v8" stroke-width="4"/>`)) + head(o);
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
