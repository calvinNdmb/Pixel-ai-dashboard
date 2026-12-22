/* The app's native features for Pixel's pages, each written once for both (webBridge.ts says how a plug works):
   - keepAwake: in Pixel mode (his face alone, or the Pixel de poche while he is awake) the phone's screen stays on;
   - pleinPlug (plein.ts): a page of the Pi that draws up to the edges of the screen;
   - pochePlug (poche.ts): Pixel de poche held sideways, full screen, with the phone's accelerometer and battery;
   - phoneNotifs: no Pi linked, the phone's notifications (only if switched on, only the apps ticked) make the phone's own
     Pixel react while the app is open; nothing leaves the phone (with a Pi linked, the native listener sends them to him);
   - piSeed: while his Pi's page is shown, its last snapshot, so that the phone's Pixel looks and behaves like him;
   - panels: his panels (Caractère, Ses habitudes, Photo, Exos de maths, Souvenirs, Album, Ses amis), opened from the app's menu on either page;
   - visit: the panels only his former page has, on the phone: it is shown for the time of one;
   - sheets: the back button closes such a panel when one is open, before it opens the app's menu;
   - cameraPlug: Android camera permission for the Exos panel of both pages, only when asked;
   - photoPlug: read an exercise on the phone without a Pi;
   - quizPlug: no Pi, a quiz made to measure: the app asks Claude with the key typed in the menu (claude.ts);
   - cartesPlug (cartesPlug.ts): the bus and the diary for the « Cartes » page, its ticked homework, the screens it opens. */
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { Camera } from 'expo-camera';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { notifications as PixelNative, type PhoneNotif } from '../modules/pixel-native';
import { readAsk, writeQuiz } from './claude';
import { saveSeed } from './localStore';
import { photoPlug } from './photoPlug';
import { cartesPlug } from './cartesPlug';
import { landscapeBoot, landscapeReady } from './landscape';
import { getNextAlarm } from './Reveil';
import { pleinPlug } from './plein';
import { pochePlug } from './poche';
import type { Page, Plug } from './webBridge';

const keepAwake: Plug = {                               // no start(): every page load says its {mode} again (app.js setMode)
  message(m) { if (m.mode === 'pixel') activateKeepAwakeAsync('pixel'); else if (m.mode) deactivateKeepAwake('pixel'); },
  gone() { deactivateKeepAwake('pixel'); },
};

/* ---------- the phone's notifications, for the phone's own Pixel ---------- */
const phones = new Set<Page>();                         // the phone's Pixel, while it is shown
let heard: { remove(): void } | null = null;
/* a notification (or the settings' test) for the phone's Pixel: local.js shows it as the Pi would (pixel/telephone.py) */
export function showOnPhone(n: PhoneNotif): boolean {
  for (const page of phones) page.inject(`window.PixelLocal&&PixelLocal.notif&&PixelLocal.notif(${JSON.stringify(n)});`);
  return phones.size > 0;
}
const phoneNotifs: Plug = {
  ready(page) {
    if (page.kind !== 'phone' || !PixelNative) return;
    phones.add(page);
    heard ??= PixelNative.addListener('onNotif', n => { if (AppState.currentState === 'active') showOnPhone(n); });   // the app open, in front
  },
  gone(page) {
    phones.delete(page);
    if (!phones.size && heard) { heard.remove(); heard = null; }   // nobody listens: the listener stops handing them over
  },
};

/* ---------- his Pi's snapshot: app.js keeps it in the Pi page's localStorage (pixel_snap); read once loaded, then every minute ---------- */
const READ_SNAP = "(function(){try{var s=localStorage.getItem('pixel_snap');if(s&&s.length<500000&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({pi_snap:s}));}catch(e){}})();";
const seedTimers = new WeakMap<Page, ReturnType<typeof setInterval>>();
let lastSeed = '';
const piSeed: Plug = {
  ready(page) {
    if (page.kind !== 'pi') return;
    clearInterval(seedTimers.get(page)); page.inject(READ_SNAP);
    seedTimers.set(page, setInterval(() => page.inject(READ_SNAP), 60000));
  },
  gone(page) { clearInterval(seedTimers.get(page)); seedTimers.delete(page); },
  message(m, page) {
    if (page.kind !== 'pi' || typeof m.pi_snap !== 'string' || m.pi_snap === lastSeed) return;
    lastSeed = m.pi_snap; saveSeed(m.pi_snap);
  },
};

/* ---------- his panels: Caractère, Ses habitudes, Photo, Exos de maths, Souvenirs, Album, Ses amis (pixel-app/web/app.js PixelPanel) ----------
   The page says which ones it has ({panels}); the app's menu (PixelMenu.tsx) offers them, and opens one on the page shown,
   the Pi's or the phone's own Pixel, in this order. An older Pi's page says nothing: no such items; a page without a panel
   (« Ses amis » without a Pi) does not offer it. */
export const PANELS = ['caractere', 'habitudes', 'exos', 'photo', 'souvenirs', 'album', 'amis', 'jeux', 'reveil', 'minuteur'] as const;
export type PanelId = (typeof PANELS)[number];
const legacyPhoto = new WeakSet<Page>();
const panelPages = new Map<Page, PanelId[]>();
let offered: PanelId[] = [];
const panelSubs = new Set<() => void>();
function offer() {
  const next = [...panelPages.values()].pop() ?? [];   // the page shown last (one at a time)
  if (next.join() === offered.join()) return;
  offered = next; for (const f of panelSubs) f();
}
const subscribePanels = (f: () => void) => { panelSubs.add(f); return () => { panelSubs.delete(f); }; };
export const usePanels = () => useSyncExternalStore(subscribePanels, () => offered);
export function openPanel(id: PanelId) {
  for (const page of panelPages.keys()) page.inject(`(window.PixelLandscape?.open || window.PixelPanel)?.(${JSON.stringify(id)});`);
}
const panels: Plug = {                                  // no start(): a new document of the page says {panels} again
  message(m, page) {
    if (m.legacyPhoto === true) legacyPhoto.add(page);
    else if (!Array.isArray(m.panels)) return;
    const ids = Array.isArray(m.panels) ? m.panels : panelPages.get(page) ?? [];
    const photo = legacyPhoto.has(page) && ids.includes('exos');
    panelPages.set(page, PANELS.filter(id => ids.includes(id) || (photo && id === 'photo'))); offer();
  },
  start(page) { legacyPhoto.delete(page); },
  gone(page) { legacyPhoto.delete(page); panelPages.delete(page); offer(); },
};

/* ---------- on the phone, only his former page has some panels (Photo, Caractère, Souvenirs…) ----------
   The menu offers them all the same: App.tsx shows the former page, the panel opens once that page is ready and has it,
   and done() brings the new page back when the panel is closed. */
let wanted: PanelId | null = null, visited: Page | null = null, seen = false, done = () => {};
export function visitFormer(id: PanelId | null, end = () => {}) { wanted = id; visited = null; done = end; }
const readyPages = new WeakSet<Page>();
export const visitPlug: Plug = {                        // after « companion » (it leaves the Pixel de poche) and « panels »
  start(page) { readyPages.delete(page); },
  ready(page) { readyPages.add(page); visitPlug.message?.({}, page); },
  message(m, page) {
    if (wanted && page.kind === 'phone' && readyPages.has(page) && panelPages.get(page)?.includes(wanted)) {
      page.inject(`(window.PixelLandscape?.open || window.PixelPanel)?.(${JSON.stringify(wanted)});`);
      wanted = null; visited = page; seen = false;
    }
    if (page !== visited) return;
    if (m.sheet === true) seen = true;
    else if (m.sheet === false && seen) { visited = null; done(); }
  },
  gone(page) { readyPages.delete(page); if (visited === page) visited = null; },
};

/* ---------- the back button: a panel open on the page (app.js {sheet}) closes before anything else ----------
   An older Pi's page says nothing: the button does what it did. */
const sheetPages = new WeakSet<Page>();
const sheets: Plug = {
  start(page) { sheetPages.delete(page); },             // a new document: nothing open on it yet
  message(m, page) { if (m.sheet === true) sheetPages.add(page); else if (m.sheet === false) sheetPages.delete(page); },
  gone(page) { sheetPages.delete(page); },
};
/* the back button, on a page: true when it closed a panel there (the page says again whether another one is open) */
export function closeSheet(page: Page): boolean {
  if (!sheetPages.has(page)) return false;
  sheetPages.delete(page); page.inject('window.PixelSheet&&window.PixelSheet.close();');
  return true;
}

/* Android's WebView drops <input capture> without a CAMERA grant. The panel needs to know the current grant
   synchronously: after a permission dialog it takes a fresh tap to open the picker. Only the trusted page's
   {photo_permission:true} can prompt. A new document invalidates pending checks and permission results. */
const cameras = new WeakMap<Page, { ask(): void; stop(): void }>();
function watchCamera(page: Page) {
  let version = 0, asking = false;
  const check = async (ask = false) => {
    if (asking) return;
    asking = ask;
    const id = ++version;
    let granted = false;
    try {
      const current = await Camera.getCameraPermissionsAsync();
      if (id !== version) return;
      granted = current.granted || (ask && current.canAskAgain && (await Camera.requestCameraPermissionsAsync()).granted);
    } catch { /* the gallery is still available */ }
    if (id !== version) return;
    asking = false;
    page.inject(`window.PixelCameraGranted=${granted};` + (ask ? `window.PixelCours?.cameraReady?.(${granted});` : ''));
  };
  page.inject('window.PixelPhotoPermission=true;');
  check();
  const sub = AppState.addEventListener('change', state => { if (state === 'active') check(); });   // back from settings
  cameras.set(page, { ask: () => check(true), stop() { version++; sub.remove(); cameras.delete(page); } });
}
const stopCamera = (page: Page) => cameras.get(page)?.stop();
const cameraPlug: Plug = {
  start: stopCamera, gone: stopCamera,
  message(m, page) {
    if (Platform.OS !== 'android') return;
    if (Array.isArray(m.panels) && m.panels.includes('exos')) { stopCamera(page); watchCamera(page); }
    if (m.photo_permission === true) cameras.get(page)?.ask();
  },
};

/* ---------- a quiz made to measure, for the phone's own Pixel: the app asks Claude (claude.ts) and hands the questions back ----------
   Only his own page may ask (with a Pi, the Pi writes them), one quiz at a time; a page gone before the answer gets nothing. */
const quizPages = new WeakSet<Page>();
const quizPlug: Plug = {
  start(page) { quizPages.delete(page); },                // a new document: it asked for nothing
  gone(page) { quizPages.delete(page); },
  message(m, page) {
    const ask = page.kind === 'phone' ? readAsk(m.quiz_write) : null;
    if (!ask || quizPages.has(page)) return;
    quizPages.add(page);
    writeQuiz(ask).catch(() => ({ error: 'api' as const })).then(answer => {
      if (!quizPages.delete(page)) return;                 // another document since: nobody waits for it
      page.inject(`window.PixelLocal&&PixelLocal.quizDone&&PixelLocal.quizDone(${ask.id},${JSON.stringify(answer)});`);
    });
  },
};

// Refresh on returning from Clock. Only the bundled, offline document gets Android's next alarm.
const clockPages = new WeakMap<Page, () => void>();
const stopClock = (page: Page) => clockPages.get(page)?.();
const companion: Plug = {
  beforeLoad: landscapeBoot,
  ready(page) {
    stopClock(page);
    page.inject(landscapeReady);
    if (page.kind !== 'phone') return;
    let revision = 0;
    async function refresh() {
      if (AppState.currentState !== 'active') return;
      const request = ++revision;
      const next = await getNextAlarm();
      if (revision === request) page.inject(`window.PixelNextAlarm=${JSON.stringify(next)};window.PixelCompanion?.refresh();`);
    }
    const sub = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    const timer = setInterval(refresh, 30000);
    clockPages.set(page, () => { revision++; sub.remove(); clearInterval(timer); clockPages.delete(page); });
    refresh();
  },
  start: stopClock,
  gone: stopClock,
};

export const PLUGS: Plug[] = [companion, pleinPlug, keepAwake, pochePlug, phoneNotifs, piSeed, panels, visitPlug, sheets, cameraPlug, photoPlug, quizPlug, cartesPlug];
