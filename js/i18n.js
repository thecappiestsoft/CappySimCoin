/* CappySimCoin – język i drobne formaty. L('po polsku', 'in English'). */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {};
let lang = 'pl';
const L = (pl, en) => lang === 'pl' ? pl : en;
const pick = pair => pair[lang === 'pl' ? 0 : 1];
const nf = (n, d = 0) => Number(n).toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: Math.abs(n) >= 10000 || lang !== 'pl' }).replace(/\s/g, '\u00a0');
/** Odmiana: 1 marchewka, 2 marchewki, 5 marchewek. */
const form = (n, one, few, many) => { const a = Math.abs(n); return a === 1 ? one : a % 10 >= 2 && a % 10 <= 4 && !(a % 100 >= 12 && a % 100 <= 14) ? few : many; };
const count = (n, pl, en) => nf(n) + ' ' + (lang === 'pl' ? form(n, ...pl) : n === 1 ? en[0] : en[1]);
const carrots = n => count(n, ['marchewka', 'marchewki', 'marchewek'], ['carrot', 'carrots']);
const kb = n => nf(n) + '\u00a0KB';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NAMES = [['Błotniaki', 'Mudpies'], ['Trzcinki', 'Reeds'], ['Mandarynki', 'Tangerines'], ['Pluski', 'Splashers'], ['Drzemki', 'Nappers'], ['Chrupki', 'Munchers'], ['Szuwarki', 'Rushes'], ['Bąbelki', 'Bubbles']];
Object.assign(C, { L, pick, nf, count, carrots, kb, esc, NAMES, getLang: () => lang, setLang: l => { lang = l === 'en' ? 'en' : 'pl'; } });
})(typeof window !== 'undefined' ? window : globalThis);
