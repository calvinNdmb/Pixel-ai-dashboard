/* Pixel app: connection to the server, keys, typed commands, on-screen keyboard. */
(() => {
const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search), kiosk = qs.has('kiosk');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
let token = qs.get('t') || store.get('pixel_t');
if (qs.get('t')) { store.set('pixel_t', qs.get('t')); history.replaceState(null, '', location.pathname + (kiosk ? '?kiosk=1' : '')); }
document.body.classList.toggle('kiosk', kiosk);
if (!kiosk) document.querySelector('.recess').after($('cmdForm'));    // phone/PC: the command bar sits under the screen
const L = Screens.local; L.kiosk = kiosk;
let P = null, ws = null, retry = 500, opened = false, follow = store.get('pixel_follow') !== '0', oskLocal = false;
const NAV = ['visage', 'lumieres', 'claude', 'codex', 'meteo', 'minuteur', 'agenda', 'systeme', 'reglages', 'veille'];

/* inside the Pixel phone app (pixel-mobile, a WebView): a word to the app */
const toApp = m => { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
/* Pixel sans Pi: in the phone app's own Pixel (its bundle sets window.PIXEL_LOCAL), the hub in this page (lab/demo-hub.js
   with local.js) stands in for the Pi, behind a socket shaped like the WebSocket; everything else is the same page */
const LOCAL = !!(window.PIXEL_LOCAL && window.PixelLocal);

/* ---------- connection ---------- */
const WS = `/ws${token ? '?t=' + encodeURIComponent(token) : ''}`;
let reT = 0;
function connect() {
  ws = LOCAL ? PixelLocal.socket() : new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${WS}`);
  ws.onopen = () => { opened = true; retry = 500; L.error = null; $('conn').textContent = 'connecté'; $('conn').classList.add('ok'); };
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type !== 'state') return; P = m.data; Screens.setState(P); keep(P); if (companion?.active) L.scr = 'visage';
    else if (kiosk || follow) L.scr = P.screen;
    if (!LOCAL) window.PixelReveil?.state(P);
    tellPanels(); companion?.refresh(P); render();
  };
  ws.onclose = () => {
    if (!LOCAL) { window.PixelReveil?.state(null); tellPanels(); companion?.refresh(); }
    $('conn').textContent = 'déconnecté'; $('conn').classList.remove('ok');
    if (!opened && !kiosk) never();
    clearTimeout(reT); reT = setTimeout(connect, retry = Math.min(retry * 2, 8000));
  };
  if (!LOCAL) { ws.addEventListener('open', () => toApp({ pi: true })); ws.addEventListener('close', () => toApp({ pi: false })); }   // the phone app: the Pi answers, or no more
  if (POCHE) POCHE.watch(ws);                         // the Pixel de poche hears the snapshots, and whether the Pi answers
}
addEventListener('online', () => { if (ws && ws.readyState === WebSocket.CLOSED) { clearTimeout(reT); retry = 500; connect(); } });   // a network again: try the Pi now
function never() {                                    // never connected: no access (a 403), or no Pi at all (away from home)
  if (!P) { const s = kept(); if (s) { P = s; Screens.setState(s); if (POCHE) POCHE.state(s); render(); } }   // he wakes up anyway, from the last snapshot
  fetch(WS, { cache: 'no-store' }).then(r => {
    if (opened) return;
    if (r.status === 403) { L.error = "Pas d'accès : scanne le QR code dans Réglages, sur l'écran de Pixel."; toApp({ access: false }); }
  }, () => { if (!opened) L.error = "Pixel ne répond pas. Vérifie qu'il est allumé et que ton téléphone est sur le même Wi-Fi."; });
}
/* the last snapshot, kept on the phone (without the chat and Codex's lines): when the Pi does not answer at all, away
   from home and the page loaded again (sw.js keeps the app's files), Pixel still wakes up here, his theme, his personality */
let keptAt = 0;
function keep(p, now) {
  if (kiosk || (!now && Date.now() - keptAt < 20000)) return;
  keptAt = Date.now();
  store.set('pixel_snap', JSON.stringify({ ...p, chat: p.chat && { ...p.chat, messages: [] }, codex: p.codex && { ...p.codex, lines: [] }, humeur: undefined, reveil: undefined, kept_at: keptAt }));   // humeur: the mood journal stays on the Pi (pixel/souvenirs.py)
}
function kept() {
  try { const s = JSON.parse(store.get('pixel_snap')); if (!s || !s.view || !s.keys) return null; s.server_now += Date.now() - s.kept_at; return s; } catch { return null; }   // his clock goes on
}
document.addEventListener('visibilitychange', () => { if (document.hidden && P && ws && ws.readyState === 1) keep(P, true); });
function send(action, args = {}) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ action, args })); }
Screens.setSend(send);
if (kiosk) {
  L.direct = qs.get('startup') === 'direct';
  if (L.direct) L.onFirstDraw = () => {
    document.documentElement.classList.remove('pixel-opening');
    // Let the browser paint the canvas before asking the optional backlight service to uncover it.
    requestAnimationFrame(() => send('kiosk.ready'));
  };
  // Local to the Pi. Keep the system and touch controller running, even if a phone changes screens.
  // A modal absorbs the entire waking tap, including over a video or the power buttons.
  const night = document.createElement('dialog');
  night.id = 'pixelNight';
  night.setAttribute('aria-label', 'Écran noir. Touche pour réveiller Pixel.');
  document.body.append(night);
  // On touchscreens the menu's pointerup can produce a click on the newly opened dialog.
  let pressed = false;
  L.blackout = () => { pressed = false; night.showModal(); L.covered = true; };
  night.addEventListener('pointerdown', () => { pressed = true; });
  night.addEventListener('pointercancel', () => { pressed = false; });
  night.addEventListener('click', e => { if (pressed || e.detail === 0) night.close(); });
  night.addEventListener('keydown', e => {
    e.stopPropagation();
    e.preventDefault();
    night.close();
  });
  night.addEventListener('close', () => {
    L.covered = false; L.dirty = true;
    Screens.input();
    if (L.scr === 'visage' && !P?.anim && !P?.cast && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      L.pack = { id: 'reveil', until: performance.now() + 4000 };
  });
}
const POCHE = window.PixelPoche ? window.PixelPoche.app({ send, kiosk }) : null;   // poche.js: the phone sideways becomes a second Pixel
if (window.PixelCaractere) window.PixelCaractere.app({ send, kiosk });            // caractere.js: the « Caractère » panel (his snapshot: screens.js)
if (!LOCAL) window.PixelReveil?.app({ send, kiosk });

function show(screen) {
  if (!NAV.includes(screen)) return;
  L.scr = screen;
  if (kiosk || follow) send('screen.show', { screen });
  render();
}

/* ---------- keys (phone / computer) ---------- */
const KB = [];
if (!kiosk) for (let i = 0; i < 15; i++) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'key' + (i >= 10 ? ' act' : '');
  b.addEventListener('click', () => press(i)); $('keys').append(b); KB.push(b);
}
function press(i) {
  if (!P) return;
  if (Screens.input()) return;
  if (i < 10) return show(NAV[i]);
  const k = P.keys.row3[L.scr]?.[i - 10]; if (!k) return;
  if (k.action === 'view.toggle' && k.args.key === 'osk') { $('cmd').focus(); return; }
  if (k.action === 'screen.show') return show(k.args.screen);
  send(k.action, k.args);
}
/* ---------- modes (phone / computer): Pixel (his screen), Clavier (the keys and the command bar), Les deux ---------- */
const MODES = ['pixel', 'clavier', 'both'];
function setMode(m) {
  store.set('pixel_mode', m); document.body.dataset.mode = m;
  if (m === 'clavier') $('keys').before($('cmdForm')); else document.querySelector('.recess').after($('cmdForm'));   // the command bar goes with the keys
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
  dispatchEvent(new Event('resize'));                 // his screen takes its new size
  toApp({ mode: m });                                 // the phone app keeps the screen on in Pixel mode
  render();
}
if (!kiosk) {
  document.querySelectorAll('#modes button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  setMode(MODES.includes(qs.get('mode')) ? qs.get('mode') : MODES.includes(store.get('pixel_mode')) ? store.get('pixel_mode') : 'both');   // ?mode=: the app's shortcuts
  if (!LOCAL && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});   // so that it installs as an app (on a secure address)
  if (!LOCAL && /Android/i.test(navigator.userAgent) && !window.ReactNativeWebView)                       // in Chrome on Android: the link to the real app, if Pixel has it
    fetch('/pixel.apk', { method: 'HEAD' }).then(r => { if (r.ok) $('apk').hidden = false; }, () => {});
}
// The Android app only offers panels supported by the current page and hub.
const PANELS = {
  caractere: () => PixelCaractere.open(),
  nourrir: () => PixelNourrir.panel(true),
  exos: () => PixelExos.panel(true),
  photo: () => PixelExos.photo(),
  amis: () => PixelAmis.panel(true),
  souvenirs: () => PixelSouvenirs.panel(true, 'souvenirs'),
  album: () => PixelSouvenirs.panel(true, 'album'),
  habitudes: () => PixelHabitudes.panel(true),
  jeux: () => PixelHabitudes.panel(true, 'jeux'),
  reveil: () => PixelReveil.panel(true),
  minuteur: () => companion.timer(),
};
function availablePanels() {
  const available = {
    caractere: window.PixelCaractere, nourrir: !window.PIXEL_LANDSCAPE && window.PixelNourrir, exos: window.PixelExos,
    photo: window.PixelExos?.photo && window.PixelCours && (LOCAL || P?.cours),
    amis: !LOCAL && window.PixelAmis?.panel, souvenirs: window.PixelSouvenirs, album: window.PixelSouvenirs,
    habitudes: window.PixelHabitudes, jeux: window.PixelHabitudes,
    reveil: !LOCAL && window.PixelReveil?.available(), minuteur: companion?.active && P?.timer,
  };
  return Object.keys(PANELS).filter(id => available[id]);
}
window.PixelPanel = id => {
  if (kiosk || !availablePanels().includes(id) || document.body.classList.contains('poche')) return false;
  if (document.body.dataset.mode === 'pixel') setMode('both');
  PANELS[id](); return true;
};
let lastPanels = '';
function tellPanels() {
  if (kiosk) return;
  const panels = availablePanels();
  if (panels.join() === lastPanels) return;
  lastPanels = panels.join();
  if ($('alarmGo')) $('alarmGo').hidden = !panels.includes('reveil');
  toApp({ panels });
}
// Stable order even when panels mount asynchronously.
const FOOT = document.querySelector('.kb .kfoot > span'), FOOT_ORDER = ['#follow', 'a[href$="reglages.html"]', '#piSettings', '.car-go', '#alarmGo',
  '.hab-go', '.nour-go', '.exos-go', '.souv-go', '.amis-go', '#apk'];
if (LOCAL && $('piSettings')) $('piSettings').hidden = true;   // « Réglages du Pi » (/nfc: a code on his screen, his Wi-Fi, Claude's key): a Pi's
if (FOOT && !kiosk) {
  if (!LOCAL && window.PixelReveil) {
    const alarm = document.createElement('button');
    Object.assign(alarm, { type: 'button', id: 'alarmGo', className: 'follow', textContent: 'Réveil du Pi', hidden: true });
    alarm.onclick = () => window.PixelPanel('reveil');
    FOOT.append(alarm);
  }
  const rank = e => { const i = FOOT_ORDER.findIndex(q => e.matches(q)); return i < 0 ? FOOT_ORDER.length : i; };
  const sortFoot = () => {
    const kids = [...FOOT.children], sorted = kids.map((e, i) => [e, rank(e), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
    if (sorted.some((e, i) => e !== kids[i])) { footMO.disconnect(); FOOT.append(...sorted); footMO.observe(FOOT, { childList: true }); }
  };
  const footMO = new MutationObserver(sortFoot); sortFoot(); footMO.observe(FOOT, { childList: true });
}
/* the phone app's back button closes an open panel first (PixelSheet.close(): true when one was), the topmost first; the page
   tells the app whether one is shown ({sheet}), so that the button knows (pixel-mobile src/plugs.ts) */
const SHEETS = [['#exos', () => PixelExos.panel(false)], ['#nour', () => PixelNourrir.panel(false)], ['.car-sheet', () => PixelCaractere.close()],
  ['#amis', () => PixelAmis.panel(false)]];
SHEETS.push(['#souv', () => PixelSouvenirs.back()]);   // souvenirs.js: its full screen photo first, then the sheet
SHEETS.push(['#reveil', () => PixelReveil.panel(false)], ['#compTimer', () => companion.closeTimer()]);
SHEETS.push(['.hab-sheet', () => PixelHabitudes.panel(false)]);                     // « Ses habitudes » (habitudes.js)
const openSheets = () => SHEETS.filter(([q]) => { const e = document.querySelector(q); return !!e && !e.hidden && e.getClientRects().length > 0; });
let sheetTold = null;                                 // what the app was last told
const tellSheet = () => { const now = openSheets().length > 0; if (now !== sheetTold) { sheetTold = now; toApp({ sheet: now }); } };
window.PixelSheet = { close() { const s = openSheets().pop(); if (s) { s[1](); sheetTold = null; tellSheet(); } return !!s; } };   // told again: another may be open
if (!kiosk && window.ReactNativeWebView) {
  new MutationObserver(tellSheet).observe(document.body, { subtree: true, attributeFilter: ['hidden'] });       // a panel opens or closes
  new MutationObserver(tellSheet).observe(document.body, { attributeFilter: ['data-mode', 'class'] });          // Pixel mode, the Pixel de poche hide them
}
const setT = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function render() {
  if (!P) return;
  if (!kiosk) {
    P.keys.nav.forEach((k, i) => { setT(KB[i], k.label); KB[i].classList.toggle('cur', k.id === L.scr); KB[i].setAttribute('aria-label', 'Écran ' + k.label); });
    (P.keys.row3[L.scr] || []).forEach((k, j) => { const b = KB[10 + j]; setT(b, k ? k.label : ''); b.disabled = !k; if (k) b.setAttribute('aria-label', k.label.replace('\n', ' ')); });
  }
  document.body.dataset.theme = P.view.theme || 'retro';
  $('screen').classList.toggle('flat', !!P.view.crt_off || (P.view.theme || 'retro') !== 'retro');
  $('crt').style.filter = kiosk && !P.sys.hw_bright && P.sys.bright < 1 ? `brightness(${P.sys.bright})` : '';
  const osk = kiosk && (oskLocal || P.view.osk);
  $('osk').hidden = !osk;
  $('cmdForm').style.bottom = osk ? $('osk').offsetHeight + 'px' : '';
  $('cmdForm').classList.toggle('hide', kiosk && !osk && !['claude', 'codex'].includes(L.scr) && document.activeElement !== $('cmd'));
  castRender();
  if (window.PixelEcran && !kiosk) PixelEcran.panel(P, send, token);   // « Partager un écran » (ecran.js)
}
$('follow').setAttribute('aria-pressed', String(follow));
$('follow').addEventListener('click', () => {
  follow = !follow; store.set('pixel_follow', follow ? '1' : '0'); $('follow').setAttribute('aria-pressed', String(follow));
  if (follow && P) L.scr = P.screen; render();
});

/* ---------- typed commands ---------- */
const input = $('cmd'), hist = []; let hi = 0;
/* a question in the command bar (web/wifi.js: a Wi-Fi password): its own label and hint, and what is typed goes to who
   asked, as it is (not trimmed), never to the commands nor to their history; ✕, Échap or another question cancels it. On
   Pixel's screen the on-screen keyboard comes with it (what you type shows); a phone gets a password field (its keyboard
   must not learn it), and in Pixel mode the bar comes back first. */
const cmdLabel = $('cmdForm').querySelector('label'), LABEL0 = cmdLabel.textContent, HINT0 = input.placeholder;
let asking = null;
function askEnd(cancelled) {
  const a = asking; if (!a) return;
  asking = null; cmdLabel.textContent = LABEL0; input.placeholder = HINT0; input.type = 'text'; input.value = '';
  $('cmdForm').classList.remove('asking');
  if (kiosk) { oskLocal = false; input.blur(); }
  render();
  if (cancelled && a.cancel) try { a.cancel(); } catch (e) { console.warn('Pixel: a question', e); }
}
window.PixelAsk = {
  open(q) {
    if (asking) askEnd(true);
    asking = q || {};
    cmdLabel.textContent = asking.label || '?'; input.placeholder = asking.placeholder || ''; input.value = '';
    input.type = asking.secret && !kiosk ? 'password' : 'text';
    $('cmdForm').classList.add('asking');
    if (!kiosk && document.body.dataset.mode === 'pixel') setMode('both');
    if (kiosk) oskLocal = true;
    render(); input.focus();                      // shown first: a hidden field takes no focus (a keyboard plugged in types there)
  },
  close() { askEnd(true); },
  get active() { return !!asking; },
};
$('cmdForm').addEventListener('submit', e => {
  e.preventDefault();
  if (asking) {
    const a = asking, answer = input.value; if (!answer.trim()) return;
    askEnd(false);
    try { if (a.submit) a.submit(answer); } catch (err) { console.warn('Pixel: a question', err); }
    return;
  }
  const text = input.value.trim(); if (!text) return;
  send('cmd', { text }); hist.push(text); hi = hist.length; input.value = '';
  if (kiosk && !['claude', 'codex'].includes(L.scr)) input.blur();
  render();
});
input.addEventListener('keydown', e => {
  if (asking && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) return;        // no history in a password
  if (e.key === 'ArrowUp' && hi > 0) { input.value = hist[--hi]; e.preventDefault(); }
  else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
  else if (e.key === 'Escape') { if (asking) { askEnd(true); return; } input.value = ''; input.blur(); oskLocal = false; render(); }
});
input.addEventListener('focus', () => { Screens.input(); render(); });
input.addEventListener('input', () => Screens.event && Screens.event('typing'));   // he sees you typing
input.addEventListener('blur', () => setTimeout(render, 50));
if (kiosk) input.addEventListener('pointerdown', () => { oskLocal = true; render(); });
document.addEventListener('keydown', e => {
  if (e.target === input || e.ctrlKey || e.metaKey || e.altKey) return;
  Screens.input();
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = NAV.indexOf(L.scr); show(NAV[(i + (e.key === 'ArrowRight' ? 1 : NAV.length - 1)) % NAV.length]); return; }
  if (e.key.length === 1 && !e.target.closest?.('button')) { input.focus(); render(); }
});

/* ---------- touch / mouse on the screen ---------- */
const cv = $('crt'); let down = null;
cv.addEventListener('pointermove', e => { L.ptr = Screens.toCanvas(e); if (e.pointerType === 'mouse') L.lastInput = L.inputAt = performance.now(); });
cv.addEventListener('pointerleave', () => { L.ptr = null; });
cv.addEventListener('pointerdown', e => { down = { ...Screens.toCanvas(e), t: performance.now() }; });
cv.addEventListener('pointerup', e => {
  if (!down) return; const p = Screens.toCanvas(e), dx = p.x - down.x, dy = p.y - down.y, down0y = down.y; down = null;
  if (Screens.input()) return;
  if (POCHE && POCHE.up(p)) return;                  // Pixel de poche: only his face, no swipe nor quick menu
  // swipe down opens the quick menu (from the top edge even while petting Pixel), swipe up closes it
  const vertical = Math.abs(dy) > 90 && Math.abs(dy) > 1.5 * Math.abs(dx), across = Math.abs(dx) > 90 && Math.abs(dx) > 2 * Math.abs(dy);
  if (companion?.active) {
    if (vertical) { L.petted = false; toApp({ menu: true }); return; }
    if (!across) { Screens.hit(p.x, p.y); companion.hint(); }
    return;
  }
  if (Screens.menuOpen) { if ((vertical && dy < 0) || (across && dx > 0)) Screens.menu(false); else if (!vertical && Math.abs(dx) < 20 && Math.abs(dy) < 20) Screens.hit(p.x, p.y); return; }
  if (vertical && window.PixelNourrir && PixelNourrir.swipe(dy, down0y)) return;   // Nourrir: a swipe up from the bottom edge brings his food tray, down puts it away
  if (vertical && dy > 0 && (!L.petted || down0y < 120)) { L.petted = false; Screens.menu(true); return; }
  // a swipe changes screen (not while petting Pixel); on the Pi's screen, a swipe left on his face shows the QR code to install the app
  if (!L.petted && across) {
    if (kiosk && L.scr === 'visage' && dx < 0) { Screens.menu(true, 'phone'); return; }
    const i = NAV.indexOf(L.scr); show(NAV[(i + (dx < 0 ? 1 : NAV.length - 1)) % NAV.length]); return;
  }
  Screens.hit(p.x, p.y);
});

/* ---------- on-screen keyboard (Pixel's touch screen) ----------
   Letters (AZERTY), digits, and a page of signs (#+=): every character a Wi-Fi password may have. ⇧ once: one capital;
   twice quickly: capitals until ⇧ again (⇪). */
const LETTERS = ['azertyuiop', 'qsdfghjklm', 'wxcvbn,.'], DIGITS = ['1234567890', '@#€%&-+()/', "'\":;!?,."],
  SIGNS = ['[]{}<>=*$^', '_\\|~`£§°²µ', "'\":;!?,."];
let caps = false, capsLock = false, digits = false, signs = false, shiftAt = 0;
function buildOsk() {
  const o = $('osk'); o.replaceChildren();
  const up = (caps || capsLock) && !digits;
  const rows = (digits ? (signs ? SIGNS : DIGITS) : LETTERS).map(r => [...r].map(c => [up ? c.toUpperCase() : c, c]));
  rows[2].unshift(digits ? [signs ? '123' : '#+=', 'signs', 'w2'] : [capsLock ? '⇪' : '⇧', 'shift', up ? 'w2 on' : 'w2']); rows[2].push(['⌫', 'back', 'w2']);
  rows.push([[digits ? 'abc' : '123', 'digits', 'w2'], ['é', 'é'], ['è', 'è'], ['à', 'à'], ['ç', 'ç'], ['espace', ' ', 'w5'], ['↵', 'enter', 'w2'], ['✕', 'close']]);
  for (const r of rows) {
    const row = document.createElement('div'); row.className = 'row';
    for (const [label, val, cls] of r) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls;
      b.addEventListener('pointerdown', e => { e.preventDefault(); key(val.length === 1 && (caps || capsLock) && !digits ? val.toUpperCase() : val); });
      row.append(b);
    }
    o.append(row);
  }
}
function key(v) {
  Screens.input();
  if (v === 'shift') {
    const t = performance.now();
    if (capsLock) capsLock = caps = false;
    else if (caps && t - shiftAt < 450) { capsLock = true; caps = false; }
    else caps = !caps;
    shiftAt = t; return buildOsk();
  }
  if (v === 'signs') { signs = !signs; return buildOsk(); }
  if (v === 'digits') { digits = !digits; signs = false; return buildOsk(); }
  if (v === 'close') { if (asking) { askEnd(true); return; } oskLocal = false; if (P?.view.osk) send('view.set', { key: 'osk', value: false }); input.blur(); return render(); }
  if (v === 'enter') return $('cmdForm').requestSubmit();
  const s = input.selectionStart ?? input.value.length, f = input.selectionEnd ?? s;
  if (v === 'back') { input.setRangeText('', s === f ? Math.max(0, s - 1) : s, f, 'end'); return; }
  input.setRangeText(v, s, f, 'end');
  if (caps) { caps = false; buildOsk(); }
}
/* ---------- Caster sur Pixel (phone / computer): a photo, a video, a link or a text on his screen (pixel/cast.py) ----------
   Files go to /api/cast (XMLHttpRequest, for the progress), with the access code; the server checks what they really are.
   The share sheet of Android (manifest share_target) lands on /share, then back here with ?cast=ok or why it failed. */
const CMSG = { ok: "C'est sur l'écran de Pixel !", acces: "Pas d'accès : ouvre l'appli une fois avec le QR code de Pixel.", 'trop-gros': 'Fichier trop gros.',
  format: 'Format non pris en charge. Photos : JPEG, PNG, GIF, WebP. Vidéos : MP4, WebM.', vide: 'Rien à afficher.', lien: "Ce lien n'est pas une adresse web.",
  erreur: "Pixel n'a pas pu l'afficher.", 'hors-ligne': 'Pixel ne répond pas. Ton téléphone est-il sur le même Wi-Fi ?' };
const castMsg = t => setT($('castMsg'), t || '');
let castKey = '';
if (!kiosk) {
  // the code in a cookie too: the pictures of the casts (/cast/...) and the share sheet carry it (SameSite=Strict: never another site)
  if (token) document.cookie = `pixel_t=${encodeURIComponent(token)}; path=/; max-age=31536000; samesite=strict`;
  if (token && 'serviceWorker' in navigator) navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage({ token })).catch(() => {});   // sw.js: for the share sheet
  if (qs.has('cast')) {                                     // back from the share sheet
    $('cast').open = true; castMsg(CMSG[qs.get('cast')] || CMSG.erreur);
    const u = new URL(location.href); u.searchParams.delete('cast'); history.replaceState(null, '', u.pathname + u.search);
  } else if (store.get('pixel_cast') === '1') $('cast').open = true;
  $('cast').addEventListener('toggle', () => store.set('pixel_cast', $('cast').open ? '1' : '0'));
  $('castRaw').checked = store.get('pixel_cast_raw') === '1';
  if ([...$('castSecs').options].some(o => o.value === store.get('pixel_cast_secs'))) $('castSecs').value = store.get('pixel_cast_secs');
  $('castRaw').addEventListener('change', () => { store.set('pixel_cast_raw', $('castRaw').checked ? '1' : '0'); if (P && P.cast) send('cast.colors', { raw: $('castRaw').checked }); });
  $('castSecs').addEventListener('change', () => store.set('pixel_cast_secs', $('castSecs').value));
  $('castPick').addEventListener('click', () => $('castFile').click());
  $('castStop').addEventListener('click', () => send('cast.stop'));
  $('castFile').addEventListener('change', () => { const f = $('castFile').files[0]; $('castFile').value = ''; if (f) castFile(f); });
  $('castLinkForm').addEventListener('submit', e => { e.preventDefault(); let url = $('castLink').value.trim(); if (url && !/^[a-z]+:/i.test(url)) url = 'https://' + url;   // youtu.be/… without https://
    if (url) castSend({ url, raw: $('castRaw').checked, seconds: $('castSecs').value }).then(ok => { if (ok) $('castLink').value = ''; }); });
  $('castTextForm').addEventListener('submit', e => { e.preventDefault(); const text = $('castText').value.trim(); if (text) castSend({ text, seconds: $('castSecs').value }).then(ok => { if (ok) $('castText').value = ''; }); });
}
function castSend(body) {                                   // a file (FormData) or {text} / {url}; resolves true when it shows
  const file = body instanceof FormData;
  return new Promise(done => {
    const x = new XMLHttpRequest(); x.open('POST', '/api/cast');
    if (token) x.setRequestHeader('X-Pixel-Token', token);
    if (!file) x.setRequestHeader('Content-Type', 'application/json');
    if (file) x.upload.onprogress = e => { if (e.lengthComputable) castMsg(`Envoi… ${Math.round(e.loaded / e.total * 100)} %`); };
    x.onload = () => { let r = {}; try { r = JSON.parse(x.responseText); } catch { /* not JSON */ } castMsg(r.ok ? CMSG.ok : r.error || `Erreur ${x.status}.`); done(!!r.ok); };
    x.onerror = () => { castMsg(CMSG['hors-ligne']); done(false); };
    castMsg(file ? 'Envoi…' : ''); x.send(file ? body : JSON.stringify(body));
  });
}
function castFile(f) {
  const max = (P && P.settings.cast && P.settings.cast.max_mb) || 40;
  if (f.size > max * 1048576) return castMsg(`Fichier trop gros : ${String(max).replace('.', ',')} Mo au plus.`);
  const fd = new FormData(); fd.append('raw', $('castRaw').checked ? '1' : ''); fd.append('seconds', $('castSecs').value); fd.append('file', f, f.name);
  castSend(fd);
}
const castLabel = c => c.kind === 'text' ? '« ' + c.text + ' »' : c.kind === 'link' ? c.title || c.site : c.title || c.kind;
function castRender() {                                     // what is on his screen, the stop button, the last ones to show again
  if (kiosk || !P) return;
  if (window.PixelYTRemote) PixelYTRemote.render(P, send);    // YouTube on Pixel: its remote control, the YouTube app (ytremote.js)
  const c = P.cast && (!P.cast.until || P.server_now < P.cast.until) ? P.cast : null;
  setT($('castNow'), c ? "À l'écran : " + castLabel(c) : "Rien à l'écran pour le moment.");
  $('castStop').disabled = !c;
  const list = P.cast_recent || [], key = list.map(e => e.id).join() + '|' + (c ? c.src || c.url || c.text : '');
  if (key === castKey) return; castKey = key;
  $('castRecent').replaceChildren(...list.map(e => {
    const b = document.createElement('button'); b.type = 'button'; b.title = 'Afficher encore : ' + castLabel(e);
    const cur = c && (c.src || c.url || 't:' + c.text) === (e.src || e.url || 't:' + e.text); b.classList.toggle('cur', !!cur);
    if ((e.kind === 'image' || e.kind === 'gif') && /^\/cast\//.test(e.src || '')) b.style.backgroundImage = `url("${e.src}")`;
    else b.textContent = e.kind === 'video' ? '▶' : e.kind === 'text' ? '« ' + e.text.slice(0, 24) + ' »' : (e.site || 'lien');
    const s = document.createElement('span'); s.textContent = e.kind === 'text' ? 'Texte' : e.title || e.kind; b.append(s);
    b.addEventListener('click', () => send('cast.again', { id: e.id, raw: $('castRaw').checked }));
    return b;
  }));
}

const companion = !kiosk && window.ReactNativeWebView ? window.PixelCompanion : null;
if (companion) {
  companion.init({ send, menu: () => toApp({ menu: true }), activate() {
    L.scr = 'visage';
    if (document.body.dataset.mode !== 'both') setMode('both');
    tellPanels();
  } });
  if (window.PIXEL_COMPANION) companion.start();
}
tellPanels();
buildOsk();
connect();
if (companion && window.PIXEL_LANDSCAPE) POCHE?.enter('fixe'); // render the correct layout on the first frame
Screens.start();
})();
