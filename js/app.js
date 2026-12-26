/* CappySimCoin – spina całość: stan, zapis, klawisze i okno rzutnika. */
(function (G) {
'use strict';
const C = G.CSC, { L } = C, g$ = C.game, S = C.store, PROJ = location.hash === '#rzutnik' || location.hash === '#projector';
const prefs = S.prefs(), nav = (navigator.language || 'pl').toLowerCase();
C.setLang(prefs.lang || (nav.startsWith('pl') ? 'pl' : 'en'));
document.body.insertAdjacentHTML('afterbegin', C.art.defs());
const $ = id => document.getElementById(id), stage = $('stage'), panel = $('panel'), home = $('home');
let state = null, last = null, child = null;
const calm = () => prefs.motion === undefined ? !matchMedia('(prefers-reduced-motion: reduce)').matches : prefs.motion;
const say = (t, ms = 5000) => { const b = $('toast'); b.textContent = t; b.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { b.hidden = true; }, ms); };
const htmlLang = () => { document.documentElement.lang = C.getLang(); document.body.classList.toggle('calm', !X.motion); };
const fullscreen = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); };
let rs; window.addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => C.projector.resize(), 120); });

/* ---------- okno rzutnika ---------- */
const X = { motion: calm(), ui: {}, linked: false, peek: false, pick: null };
if (PROJ) {
  document.body.className = 'is-proj'; stage.hidden = false; htmlLang(); C.projector.mount(stage); document.title = 'CappySimCoin · ' + L('rzutnik', 'projector');
  const wait = $('waiting'), idle = () => { wait.hidden = false; wait.innerHTML = `<svg viewBox="0 -18 100 148">${C.art.bust({ hat: 'straw', mood: 'calm', scarf: '#d9480f' })}</svg><h1>CappySimCoin</h1><p>${L('Zaraz zaczynamy. Naciśnij F, żeby włączyć pełny ekran.', 'Starting soon. Press F for full screen.')}</p>`; }; idle();
  let langNow = C.getLang(), had = null;
  const net = S.link(m => {
    if (m.t === 'who') net.send({ t: 'hello' });
    if (m.t === 'idle') { had = null; C.projector.mount(stage); idle(); }
    if (m.t === 'room') C.projector.room(m.room);
    if (m.t === 'state') { C.setLang(m.lang); X.motion = m.motion; htmlLang(); if (m.lang !== langNow || had !== m.game) { langNow = m.lang; had = m.game; C.projector.mount(stage); } wait.hidden = true; C.projector.show(m); C.projector.room(m.room); }
  });
  net.send({ t: 'hello' }); window.addEventListener('pagehide', () => net.send({ t: 'bye' }));
  document.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'f') fullscreen(); else if ('nutk'.includes(k) && k.length === 1) net.send({ t: 'key', k }); });
  return;
}

/* ---------- telefon ucznia ---------- */
if (location.hash === '#dolacz' || G.CappyRoom.parseJoin(location.hash)) { home.hidden = true; C.phone.mount($('phone')); window.addEventListener('hashchange', () => location.reload()); return; }

/* ---------- okno nauczyciela ---------- */
const net = S.link(m => {
  if (m.t === 'hello') { if (!X.linked) { X.linked = true; X.peek = false; } layout(); if (state) { refresh(true); } else net.send({ t: 'idle' }); }
  if (m.t === 'bye' && X.linked) { X.linked = false; X.peek = false; layout(); if (state) refresh(true); }
  if (m.t === 'key' && state) hot(m.k);
});
setInterval(() => { if (X.linked && net.closed()) { X.linked = false; X.peek = false; layout(); if (state) refresh(true); } }, 1500);

/** Lista wypłat jest znana, zanim nauczyciel je zatwierdzi: to ta sama akcja policzona na próbę. */
X.desk = () => state && state.phase === 'wages' ? g$.reduce(state, { type: 'PAY_WAGES' }).wages.list : null;
function refresh(jump) {
  const m = { t: 'state', game: state.seed, view: g$.publicView(state), ui: X.ui, desk: X.desk(), lang: C.getLang(), motion: X.motion, jump: !!jump, room: joinCard() };
  if (X.linked) net.send(m); else { C.projector.show(m); C.projector.room(m.room); }
  C.teacher.render(state); dock(); C.room.sync(state);
}
/* Kod pokoju jest na rzutniku tylko wtedy, gdy nauczyciel go pokaże. Znika przy przejściu do następnego kroku. */
let joinOn = false; const joinCard = () => joinOn ? C.room.card() : null;
X.roomChanged = () => { if (!C.room.isOpen()) joinOn = false; if (!state) return; const r = joinCard(); if (X.linked) net.send({ t: 'room', room: r }); else C.projector.room(r); dock(); if (state.phase === 'orders') state.config.groups.forEach(g => C.teacher.mark(g.id)); };
X.showJoin = v => { if (!C.room.isOpen()) return; joinOn = v === undefined ? !joinOn : v; if (joinOn && !X.linked) panel.hidden = true; X.roomChanged(); };
/** Zlecenie uzgodnione na telefonach (o = null: wycofane). Rzutnik odświeża się tylko, gdy zmienia się to, kto złożył. */
X.roomOrder = (id, o) => {
  const had = !!state.orders[id]; try { state = o ? g$.resubmit(state, o) : g$.reduce(state, { type: 'CANCEL_ORDER', groupId: id }); } catch (e) { return state; }
  S.save(state); if (had !== !!o) refresh(); else C.teacher.render(state); C.teacher.fill(id); return state;
};
X.phones = v => { if (v !== undefined) { prefs.phones = v; S.setPrefs(prefs); } return !!prefs.phones; };
function dock() {
  const d = stage.querySelector('.dock'); if (!d) return;
  d.innerHTML = `<button data-dock="n" class="go" title="${C.teacher.nextLabel(state)}">${L('Dalej', 'Next')} <kbd>N</kbd></button><button data-dock="t" aria-expanded="${!panel.hidden}">${L('Panel', 'Panel')} <kbd>T</kbd></button><button data-dock="k"${C.room.isOpen() ? '' : ' hidden'} aria-pressed="${joinOn}">${L('Kod', 'Code')} <kbd>K</kbd></button><button data-dock="f" aria-label="${L('Pełny ekran', 'Full screen')}"><kbd>F</kbd></button>`;
}
function layout() {
  const on = !!state; home.hidden = on; stage.hidden = !on || X.linked; if (!on) panel.hidden = true; else if (X.linked) panel.hidden = false;
  document.body.className = (on ? 'in-game' : 'at-home') + (X.linked ? ' two' : ''); htmlLang();
}
X.dispatch = (a, ui) => {
  const was = state; try { state = g$.reduce(state, a); } catch (e) { say(L('Tego nie można teraz zrobić.', 'That cannot be done right now.')); return; }
  if (!S.save(state)) say(L('Przeglądarka nie zapisuje gry. Zapisz ją do pliku.', 'The browser is not saving the game. Save it to a file.'), 9000);
  if (ui) Object.assign(X.ui, ui); X.last = null; if (a.type === 'SUBMIT_ORDER') C.room.byTeacher(a.order); if (was.phase !== state.phase) joinOn = false; autoPanel(was, state); refresh();
};
/** W jednym oknie panel wysuwa się na czas wpisywania zleceń, a chowa na czas licytacji. */
function autoPanel(a, b) { if (X.linked) return; if (a.phase !== b.phase) { if (b.phase === 'orders') panel.hidden = false; else if (b.phase === 'settle' || b.phase === 'done' || (b.phase === 'event')) panel.hidden = true; } }
X.setUi = u => { Object.assign(X.ui, u); if (u.showM !== undefined) { prefs.showM = u.showM; S.setPrefs(prefs); } if (u.audit === 'count' && !X.linked) panel.hidden = false; refresh('tab' in u ? false : true); };
X.set = o => { Object.assign(X, o); C.teacher.render(state); };
X.togglePanel = v => { if (X.linked) return; panel.hidden = v === undefined ? !panel.hidden : !v; dock(); if (!panel.hidden) { const i = panel.querySelector('input[data-o], .next'); if (i) i.focus(); } };
X.undo = scope => {
  if (!state.actions.length) return; const to = g$.undo(state, scope);
  const go = () => { X.ui.audit = null; if (state.phase === 'done') X.ui.tab = 0; state = to; S.save(state); refresh(true); C.teacher.reset(); C.teacher.render(state); };
  if (scope === 'step') { const a = state.actions[state.actions.length - 1].type; go(); say(L('Cofnięto: ', 'Undone: ') + ({ PAY_WAGES: L('wypłata. Odbierzcie banknoty.', 'payday. Take the notes back.'), SUBMIT_ORDER: L('ostatnie zlecenie', 'the last order'), CANCEL_ORDER: L('ostatnie zlecenie', 'the last order'), SETTLE: L('rozliczenie. Zlecenia czekają na poprawkę.', 'the market. The orders are ready to correct.'), EAT: L('jedzenie. Oddajcie żetony.', 'the meal. Give the tokens back.'), NEXT: L('przejście dalej', 'moving on'), RUN_EVENT: L('wydarzenie', 'the event'), PRINT_MONEY: L('dodruk', 'printing'), SUPPLY_SHOCK: L('zmiana zbiorów', 'the harvest change'), REDENOMINATE: L('denominacja', 'the redenomination'), AUDIT: L('audyt', 'the audit') })[a]); return; }
  ask(L('Cofnąć do początku rundy ', 'Go back to the start of round ') + to.round + '?', `<p>${L('Tyle grupy powinny wtedy mieć w ręku:', 'This is what the groups should then be holding:')}</p><table class="cash"><tbody>${to.config.groups.map(g => `<tr><td>${C.projector.badge(g.id)} ${C.esc(g.name)}</td><td><b>${C.kb(to.cash[g.id])}</b></td><td>${C.carrots(to.carrots[g.id])}</td></tr>`).join('')}</tbody></table>`, L('Cofnij rundę', 'Undo round'), go);
};
function ask(title, html, yes, fn) { const d = $('dlg'); d.innerHTML = `<h2>${title}</h2>${html}<div class="btns"><button class="go" value="1">${yes}</button><button value="0">${L('Anuluj', 'Cancel')}</button></div>`; d.onclick = e => { const b = e.target.closest('button'); if (b) { d.close(); if (b.value === '1') fn(); } }; d.showModal(); }
X.home = () => { state = null; joinOn = false; C.room.sync(null); layout(); C.setup.home(); net.send({ t: 'idle' }); };
X.openProjector = () => { child = window.open(location.href.split('#')[0] + '#rzutnik', 'cappysimcoin-rzutnik', 'popup,width=1280,height=720'); if (!child) return say(L('Przeglądarka zablokowała okno. Zezwól na wyskakujące okna i spróbuj ponownie.', 'The browser blocked the window. Allow pop-ups and try again.'), 8000); net.setPeer(child); };
X.png = () => C.summary.png(state).then(b => S.download('cappysimcoin-' + S.stamp() + '.png', b), () => say(L('Nie udało się zapisać obrazka.', 'Could not save the image.')));

/* ---------- ekran startowy ---------- */
function goodConfig(c) { try { g$.create(c, 1); return c.groups.length ? c : null; } catch (e) { return null; } }
X.config = goodConfig(prefs.config) || C.setup.defaults();
X.setConfig = c => { X.config = c; prefs.config = c; S.setPrefs(prefs); };
X.setLang = l => { C.setLang(l); prefs.lang = l; X.setConfig(C.setup.translate(X.config)); htmlLang(); C.setup.render(); };
X.setMotion = v => { X.motion = prefs.motion = v; S.setPrefs(prefs); htmlLang(); C.setup.render(); };
let cache; X.saved = () => cache === undefined ? (cache = S.load()) : cache;
function begin(s) { state = s; cache = undefined; X.ui = { audit: null, tab: 0, showM: prefs.showM !== false }; X.pick = null; layout(); C.projector.mount(stage); C.teacher.reset(); S.save(s); refresh(true); }
X.start = () => {
  const go = () => { const c = g$.clone(X.config); c.groups.forEach((g, i) => { g.name = g.name.trim() || C.pick(C.NAMES[i]); }); const seed = crypto.getRandomValues(new Uint32Array(1))[0]; begin(g$.create(c, seed, C.setup.planFor(c).notes)); if (!X.linked) panel.hidden = true; dock(); if (prefs.phones) { if (C.room.isOpen()) X.showJoin(true); else C.room.open(); } };
  const s = X.saved(); if (s && s.phase !== 'done' && s.actions.length) ask(L('Zacząć nową grę?', 'Start a new game?'), `<p>${L('Niedokończona gra z rundy ', 'The unfinished game in round ')}${s.round}${L(' zostanie zastąpiona.', ' will be replaced.')}</p>`, L('Zacznij nową', 'Start new'), go); else go();
};
X.resume = () => begin(S.load());
X.importFile = f => S.importGame(f).then(s => begin(s), () => say(L('Tego pliku nie da się wczytać. Wybierz plik .cappycoin.json zapisany w CappySimCoin.', 'This file cannot be loaded. Choose a .cappycoin.json file saved in CappySimCoin.'), 8000));

function hot(k) { if ($('dlg').open || C.projector.busy() && k === 'n') return; if (k === 'n') C.teacher.next(); else if (k === 'u') X.undo('step'); else if (k === 't') X.togglePanel(); else if (k === 'k') X.showJoin(); }
document.addEventListener('keydown', e => {
  if (!state || e.ctrlKey || e.metaKey || e.altKey) return; const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox';
  if (e.key === 'Escape' && typing) { e.target.blur(); return; } const k = e.key.toLowerCase(); if (typing && !(e.target.getAttribute('inputmode') === 'numeric')) return;
  if ('nutfk'.includes(k) && k.length === 1) { e.preventDefault(); if (k === 'f') fullscreen(); else hot(k); }
});
stage.addEventListener('click', e => { const b = e.target.closest('[data-dock]'), t = e.target.closest('[data-tab]'); if (b) { if (b.dataset.dock === 'f') fullscreen(); else hot(b.dataset.dock); } if (t) X.setUi({ tab: +t.dataset.tab }); });

C.projector.mount(stage); C.room.mount(X); C.teacher.mount(panel, X); C.setup.mount(home, X); layout();
const old = X.saved(); if (old && old.actions.length && prefs.live) begin(old); else C.setup.render();
window.addEventListener('pagehide', () => { prefs.live = !!state; S.setPrefs(prefs); });
net.send({ t: 'who' }); C.room.resume();
G.CSC.debug = () => state;
})(window);
