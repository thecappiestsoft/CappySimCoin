/* CappySimCoin – zapis w przeglądarce i w pliku oraz łączność z oknem rzutnika. Nic nie wychodzi z komputera. */
(function (G) {
'use strict';
const C = G.CSC = G.CSC || {}, KEY = 'cappysimcoin.v1', PREF = 'cappysimcoin.prefs';
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const set = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
function load() { const g = get(KEY); if (!g) return null; try { return C.game.restore(g); } catch (e) { return null; } }
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const stamp = () => { const d = new Date(), p = x => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
const exportGame = s => download(C.L('gra-', 'game-') + stamp() + '.cappycoin.json', new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' }));
async function importGame(file) { if (file.size > 5e6) throw new Error('size'); return C.game.restore(JSON.parse(await file.text())); }

/** Połączenie okien: BroadcastChannel, a gdy przeglądarka go nie łączy (np. pliki z dysku), postMessage do otwartego okna. */
function link(onMsg) {
  let peer = window.opener || null, bc = null; const seen = [];
  const take = (m, src) => { if (!m || m.app !== 'cappysimcoin' || seen.includes(m.id)) return; seen.push(m.id); if (seen.length > 60) seen.shift(); if (src) peer = src; onMsg(m); };
  const file = location.protocol === 'file:';
  try { bc = new BroadcastChannel('cappysimcoin'); bc.onmessage = e => take(e.data, null); } catch (e) { /* zostaje postMessage */ }
  window.addEventListener('message', e => { if (e.source === window || (file ? !['null', 'file://'].includes(e.origin) : e.origin !== location.origin)) return; take(e.data, e.source); });
  return {
    send(m) { m = Object.assign({ app: 'cappysimcoin', id: Math.random().toString(36).slice(2) }, m); if (bc) bc.postMessage(m); if (peer && !peer.closed) try { peer.postMessage(m, file ? '*' : location.origin); } catch (e) { /* okno zamknięte */ } },
    setPeer(w) { peer = w; }, closed: () => !!peer && peer.closed
  };
}
C.store = { load, save: s => set(KEY, s), clear: () => set(KEY, null), prefs: () => get(PREF) || {}, setPrefs: p => set(PREF, p), exportGame, importGame, download, stamp, link };
})(typeof window !== 'undefined' ? window : globalThis);
