#!/usr/bin/env node
/* Test w prawdziwej przeglądarce (Chrome lub Edge bez okna), na pliku dist/CappySimCoin.html otwartym z dysku.
   node tools/browser-test.js [gra|okna|druk|ekrany]   Bez argumentu: wszystkie części naraz. SHOTS=katalog zapisuje zrzuty. Najpierw node tools/bundle.js */
'use strict';
const path = require('path'), fs = require('fs'), PARTS = ['gra', 'okna', 'druk', 'ekrany'], part = process.argv[2];
if (!part) {
  const { spawn } = require('child_process');
  Promise.all(PARTS.map(p => new Promise(r => { let out = ''; const c = spawn(process.execPath, [__filename, p]); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('close', code => r({ out, code })); }))).then(rs => { console.log(rs.map(r => r.out.trim()).join('\n\n')); process.exit(rs.some(r => r.code) ? 1 : 0); });
  return;
}
const URL_ = 'file:///' + path.join(__dirname, '..', 'dist', 'CappySimCoin.html').replace(/\\/g, '/'); let bad = 0;
const ok = (c, t, i) => { if (!c) bad++; console.log((c ? '  ok   ' : '  BŁĄD ') + t + (c || i === undefined ? '' : ' | ' + JSON.stringify(i))); };
const S = 'CSC.debug()';
/* Każdy widoczny tekst z cyfrą na rzutniku ma mieć co najmniej 28 px (z uwzględnieniem skali SVG). Pomija przyciski nauczyciela. */
const SMALL = `(()=>{const out=[],w=document.createTreeWalker(document.getElementById('stage'),4);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(!/\\d/.test(n.data)||e.closest('.dock,.fx,.tip,nav'))continue;const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).visibility==='hidden')continue;const m=e.getScreenCTM?e.getScreenCTM().a:1,f=parseFloat(getComputedStyle(e).fontSize)*m;if(f<27.9)out.push(n.data.trim()+':'+f.toFixed(1))}return out})()`;
const CUT = `[...document.querySelectorAll('.tile p,.lbl,.sign,.stats,.card,.rank,.qs,.past,.desk')].filter(e=>e.getBoundingClientRect().width&&(e.scrollWidth>e.clientWidth+2||e.getBoundingClientRect().bottom>innerHeight+1||e.getBoundingClientRect().right>innerWidth+1)).map(e=>e.className+':'+e.textContent.slice(0,40))`;

(async () => {
  const c = await require('./chrome.js')(), { wait } = c; console.log(part);
  try {
    if (part === 'gra') {
      const t = await c.tab(URL_, 1280, 720); await t.click('[data-sc="hyper"]'); await t.click('[data-h="start"]'); await t.until(S); await t.key('n'); await t.until(`${S}.phase==='orders'&&document.activeElement.dataset.o==='1'`);
      ok(true, 'panel wysuwa się na zlecenia, kursor stoi w pierwszym polu');
      const t0 = Date.now(); for (let g = 1; g <= 6; g++) { await t.type(2); await t.key(g % 2 ? 'Tab' : 'Enter'); await t.type(g === 3 ? 90 : 20 + g); if (g === 3) { await t.key('Enter'); ok(/Enter: zmniejsz/.test(await t.ev(`document.querySelector('.or[data-g="3"] .st').textContent`)) && !(await t.ev(`${S}.orders[3]`)), 'za duże zlecenie: ostrzeżenie bez liczby i propozycja'); } await t.key('Enter'); }
      ok((await t.ev(`Object.values(${S}.orders).map(o=>o.qty+'x'+o.maxPrice).join()`)) === '2x21,2x22,1x90,2x24,2x25,2x26', '6 zleceń samą klawiaturą (' + (Date.now() - t0) + ' ms), drugi Enter zmniejsza ilość', await t.ev(`JSON.stringify(${S}.orders)`));
      ok(await t.ev(`[...document.querySelectorAll('.ords input')].every(i=>getComputedStyle(i).color==='rgba(0, 0, 0, 0)')`), 'w jednym oknie wpisane liczby są niewidoczne'); await t.shot('gra-zlecenia');
      ok(!/(^|\D)(21|22|90|24|25|26)(\D|$)/.test(await t.ev(`document.getElementById('stage').innerText+document.getElementById('panel').innerText`)), 'treści zleceń nie ma w tekście ekranu');
      await t.reload(); ok((await t.ev(`${S}&&Object.keys(${S}.orders).length`)) === 6, 'po odświeżeniu gra wraca do tego samego miejsca'); ok(await t.ev(`!document.querySelector('[data-x="peek"]')`), 'bez okna rzutnika nie ma opcji pokazania liczb');
      await t.key('n'); await t.until(`${S}.phase==='settle'&&!CSC.projector.busy()`); ok((await t.ev(`${S}.history[0].price`)) === 22 && (await t.ev(`document.querySelector('.flaps').getAttribute('aria-label')`)) === '22 KB', 'cena po licytacji na tablicy');
      await t.key('u'); ok((await t.ev(`${S}.phase+Object.keys(${S}.orders).length`)) === 'orders6', 'U cofa rozliczenie, zlecenia zostają'); await t.key('n'); await t.until(`${S}.phase==='settle'&&!CSC.projector.busy()`);
      await t.key('n'); await t.key('n'); await t.key('n'); await t.until(`${S}.round===2`); await t.key('t'); await t.click('[data-x="undo-round"]'); await t.until(`document.getElementById('dlg').open`); await t.click('#dlg .go'); ok((await t.ev(`${S}.round+${S}.phase+${S}.actions.length`)) === '1wages0', 'cofnięcie rundy');
      await t.click('[data-d="bank"] summary'); await t.click('[data-x="print"]'); ok((await t.ev(`CSC.game.M(${S})`)) === 900, 'ręczny dodruk'); await t.key('u');
      while ((await t.ev(`${S}.phase`)) !== 'done') { const p = await t.ev(`${S}.phase`); if (p === 'orders') await t.click('[data-x="sample"]'); await t.key('n'); await t.until(`!CSC.projector.busy()&&(${S}.phase!=='${p}'||${S}.eventDone)`); if (p === 'eat' && (await t.ev(`${S}.round`)) === 3) { await t.click('[data-x="audit"]'); ok(!/\d+ KB/.test(await t.ev(`document.querySelector('.tiles').innerText`)), 'w czasie audytu kwoty grup są zakryte'); await t.ev(`document.querySelectorAll('[data-a]').forEach(i=>{i.value=${S}.cash[i.dataset.a]})`); await t.click('[data-x="audit-check"]'); await t.key('n'); } }
      ok((await t.ev(`Object.values(${S}.auditBonus).join('')`)) === '111111' && (await t.ev(`${S}.history.length`)) === 6, 'cała gra do podsumowania, audyt'); for (const k of ['ranking', 'wykres', 'pytania', 'historia']) { await wait(200); await t.shot('gra-' + k); await t.key('n'); }
      ok((await t.ev(`CSC.summary.png(CSC.game.publicView(${S})).then(b=>b.type+(b.size>30000))`)) === 'image/pngtrue', 'obrazek PNG');
      ok(await t.ev(`CSC.store.importGame(new File([JSON.stringify(${S})],'a.json')).then(s=>CSC.game.canon(s)===CSC.game.canon(${S}))`), 'eksport i wczytanie pliku');
    }
    if (part === 'okna') {
      const t = await c.tab(URL_, 1366, 768); await t.click('[data-h="start"]'); await t.until(S); await t.click('[data-dock="t"]'); await t.click('[data-x="window"]'); const p = await c.popup('rzutnik'); await p.size(1920, 1080); await t.until(`document.body.classList.contains('two')`); await p.until(`document.querySelector('.tile')`); ok(true, 'okna łączą się z pliku na dysku');
      await p.ev(`window.__log=[];const o=CSC.projector.show;CSC.projector.show=m=>{__log.push(JSON.stringify(m));o(m)};1`); await t.key('n'); await t.until(`document.querySelector('[data-o]')`); ok(await t.ev(`!!document.querySelector('.ords.mask')`), 'liczby są zakryte, dopóki nauczyciel ich nie odsłoni'); await t.click('[data-x="peek"]'); ok(await t.ev(`!document.querySelector('.ords.mask')`), 'nauczyciel widzi liczby u siebie');
      await t.click('[data-x="sample"]'); await p.until(`document.querySelectorAll('.tile.sent').length===6`); await wait(400); await p.shot('okna-rzutnik'); await t.shot('okna-panel'); await p.key('n'); await t.until(`${S}.phase==='settle'`); ok(true, 'klawisz N działa też w oknie rzutnika'); await p.until(`document.querySelector('.desk')&&!CSC.projector.busy()`);
      ok(!/maxPrice|"orders":/.test(await p.ev(`__log.join('')`)), 'do okna rzutnika nie trafia treść zleceń'); await p.reload(); await p.until(`document.querySelector('.desk')`); ok(true, 'odświeżony rzutnik wraca do gry'); await t.reload(); await t.until(`document.body.classList.contains('two')`); ok(true, 'odświeżony panel znajduje rzutnik');
      await p.ev(`setTimeout(()=>window.close(),50);1`).catch(() => {}); await t.until(`!document.body.classList.contains('two')`); ok(await t.ev(`!document.getElementById('stage').hidden`), 'zamknięcie rzutnika wraca do jednego okna');
    }
    if (part === 'druk') {
      const t = await c.tab(URL_, 1366, 768); await t.click('[data-sc="redenomination"]'); await t.click('[data-h="print"]'); await t.until(`document.querySelector('.prev .sheet')`); await t.shot('druk-planer'); await t.ev('window.print=()=>{window.__p=1};1'); await t.click('[data-h="do-print"]'); await t.until('window.__p');
      const want = await t.ev(`document.querySelectorAll('#print .sheet').length`), mm = await t.ev(`(()=>{document.getElementById('print').style.display='block';const k=25.4/96,q=s=>{const r=document.querySelector('#print '+s).getBoundingClientRect();return [r.width*k,r.height*k].map(x=>+x.toFixed(1)).join('x')},r={arkusz:q('.sheet'),banknot:q('.note'),zlecenie:q('.pc:has(.ord)'),karta:q('.pc:has(.hh)'),wydarzenie:q('.pc:has(.evc)'),zeton:(()=>{const e=[...document.querySelectorAll('#print .pc')].find(x=>x.style.width==='40mm').getBoundingClientRect();return [e.width*k,e.height*k].map(x=>+x.toFixed(1)).join('x')})(),przyciete:[...document.querySelectorAll('#print .ord,#print .hh,#print .evc')].filter(e=>e.scrollHeight>e.clientHeight+1).length};document.getElementById('print').style.display='';return r})()`);
      console.log('  ', JSON.stringify(mm)); ok(mm.arkusz === '210x297' && mm.banknot === '100x50' && mm.zeton === '40x40' && mm.zlecenie === '105x148.5' && mm.karta === '210x148.5' && mm.wydarzenie === '105x148.5' && !mm.przyciete, 'wymiary w milimetrach', mm);
      ok(await t.ev(`[...document.querySelectorAll('#print .note')].every(n=>/Pieniądz szkolny\\..*Nie jest środkiem płatniczym\\./.test(n.textContent)&&!/złot/i.test(n.textContent))`), 'napis o pieniądzu szkolnym na każdym banknocie, bez słowa „złoty”'); ok(await t.ev(`(()=>{const a=[...document.querySelectorAll('#print .note')].map(n=>n.textContent.match(/[A-Z] \\d{4}/)[0]);return new Set(a).size===a.length})()`), 'numery się nie powtarzają');
      const { data } = await c.cdp('Page.printToPDF', { preferCSSPageSize: true, printBackground: true }, t.s), pdf = Buffer.from(data, 'base64'), txt = pdf.toString('latin1'), pages = (txt.match(/\/Type\s*\/Page\b/g) || []).length, box = txt.match(/\/MediaBox\s*\[([^\]]+)\]/)[1].trim().split(/\s+/).map(Number);
      ok(pages === want, 'PDF: ' + pages + ' stron, ' + want + ' arkuszy'); ok(Math.abs(box[2] - 595) < 1.5 && Math.abs(box[3] - 842) < 1.5, 'PDF: format A4', box); if (process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS, 'druk.pdf'), pdf);
    }
    if (part === 'ekrany') {
      const t = await c.tab(URL_, 1280, 720); for (let i = 0; i < 2; i++) await t.click('[data-s="groups"][data-d="1"]'); await t.click('[data-sc="redenomination"]'); await t.click('[data-h="motion"]'); await t.click('[data-h="start"]'); await t.until(S); const small = new Set(), cut = new Set(), fl = [];
      const look = async n => { for (const [w, h] of [[1280, 720], [1920, 1080], [1366, 768]]) { await t.size(w, h); await wait(150); if (w !== 1366) (await t.ev(SMALL)).forEach(x => small.add(w + ' ' + n + ' ' + x)); (await t.ev(CUT)).forEach(x => cut.add(w + ' ' + n + ' ' + x)); if (n === '4settle') { fl.push(await t.ev(`parseFloat(getComputedStyle(document.querySelector('.fl')).fontSize)`)); await t.shot('ekran-' + w); } } await t.size(1280, 720); };
      while ((await t.ev(`${S}.phase`)) !== 'done') { const p = await t.ev(`${S}.phase`); if (p === 'orders') { await t.click('[data-x="sample"]'); await t.key('t'); } await look((await t.ev(`${S}.round`)) + p); await t.key('n'); }
      for (let i = 0; i < 4; i++) { await look('podsumowanie' + i); await t.key('n'); }
      ok(!small.size, '8 grup, ceny w tysiącach: każda liczba na rzutniku ma co najmniej 28 px', [...small].slice(0, 12)); ok(!cut.size, 'nic nie wychodzi poza kafelki i ekran', [...cut].slice(0, 12)); ok(Math.min(...fl) >= 120, 'cena ma co najmniej 120 px: ' + fl.join(', '));
      await t.key('t'); await t.click('[data-x="home"]'); await t.size(375, 720); await wait(200); ok(await t.ev('document.documentElement.scrollWidth<=375'), 'ekran startowy mieści się w wąskim oknie');
    }
    const net = c.requests.filter(u => !/^(file|data|blob):/.test(u)); ok(!net.length, 'zero zapytań sieciowych', net); ok(!c.errors.length, 'bez błędów w konsoli', c.errors);
  } catch (e) { ok(false, e.message, c.errors); }
  await c.close(); process.exit(bad ? 1 : 0);
})();
