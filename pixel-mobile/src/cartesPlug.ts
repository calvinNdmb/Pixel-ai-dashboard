/* The « Cartes » page (the Pi's, or the phone's own) and the app:
   - the bus and the diary kept by the app go to the page shown, window.PixelApp.agenda({bus, ecole}): when it is ready,
     when it reaches its Pi ({pi:true}), when the app comes back to the front, and after they are saved in the app.
     What cannot be read back is null, never guessed. They go nowhere else. Two phones may share a Pi: one that never had
     a bus (or a diary) does not mention it, and the other's stays;
   - {devoir:{cle, fait}} (cle = date|subject|task): ticked on the page, ticked in the app's diary;
   - {ouvre:'bus'…}: the page asks for one of the app's own screens (App.tsx). The messages reaching a plug are already
     checked to come from Pixel's own page (PixelPage, LocalPixel). */
import { AppState } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { BUS_KEY, CALENDAR_KEY, DIARY_KEY, onSaved, saved } from './appData';
import { decodeBus } from './busTimes';
import { decodeDiary } from './homework';
import { decodeCalendar, weekFor } from './schoolCalendar';
import { PUBLIC_HOLIDAYS, SCHOOL_BREAKS } from './schoolHolidays';
import { isoDay, shift } from './timetable';
import type { Page, Plug } from './webBridge';

export const SCREENS = ['menu', 'bus', 'agenda', 'homework', 'reveil', 'lien', 'notifs', 'cle'] as const;
export type ScreenId = (typeof SCREENS)[number];
let open: ((id: ScreenId) => void) | undefined;
export function onOpen(f: (id: ScreenId) => void) { open = f; return () => { if (open === f) open = undefined; }; }

const SENT = 'pixel_cartes_sent_';                      // + bus, ecole: sent once; from then on, « nothing » means « erased »
const readable = <T>(read: () => T): T | null => { try { return read(); } catch { return null; } };

export async function appData(today = isoDay()) {
  const [route, diary, plan] = await Promise.all([BUS_KEY, DIARY_KEY, CALENDAR_KEY].map(k => SecureStore.getItemAsync(k)));
  const bus = readable(() => decodeBus(route));
  const ecole = diary === null ? null : readable(() => {
    const { lessons, homework } = decodeDiary(diary), cal = decodeCalendar(plan, today);
    if (!lessons.length && !homework.length) return null;    // opened once, never filled in
    const off = cal.zone ? [...cal.breaks, ...SCHOOL_BREAKS[cal.zone], ...PUBLIC_HOLIDAYS] : cal.breaks;
    const from = shift(today, -7);                       // past holidays are of no use to the page
    const vacances = off.filter(p => p.end >= from).map(p => [p.start, p.end])
      .sort((a, b) => a[0].localeCompare(b[0])).slice(0, 60);
    return { lessons, homework, semaine: weekFor(cal, today) ?? null, vacances };
  });
  return { bus, ecole };
}

const pages = new Set<Page>();                          // the WebViews with a loaded page
/* the page may have moved elsewhere since it loaded (a link, a redirect): the script checks where it runs */
const guard = (page: Page) => page.kind === 'phone' ? "location.protocol==='file:'" : `location.origin===${JSON.stringify(page.origin ?? '')}`;
const turns = new WeakMap<Page, number>();              // only the newest read is sent
async function send(page: Page) {
  const turn = (turns.get(page) ?? 0) + 1;
  turns.set(page, turn);
  try {
    const mine = await appData(), data: Partial<typeof mine> = {};
    for (const k of ['bus', 'ecole'] as const) {
      if (mine[k]) await SecureStore.setItemAsync(SENT + k, '1');
      else if (!(await SecureStore.getItemAsync(SENT + k))) continue;       // this phone never had any: leave the Pi's alone
      Object.assign(data, { [k]: mine[k] });
    }
    if (!Object.keys(data).length || turns.get(page) !== turn) return;
    page.inject(`if(${guard(page)}&&window.PixelApp&&PixelApp.agenda)PixelApp.agenda(${JSON.stringify(data)});`);
  } catch { /* the store did not answer: nothing is sent, next time */ }
}
const sendAll = () => { for (const page of pages) send(page); };

let writes: Promise<unknown> = Promise.resolve();       // one tick at a time: none lost
export function tickHomework(cle: string, fait: boolean) {
  const next = writes.then(async () => {
    const { lessons, homework } = decodeDiary(await SecureStore.getItemAsync(DIARY_KEY));
    let changed = false;
    const list = homework.map(h => {
      if (`${h.date}|${h.subject}|${h.task}` !== cle || !!h.done === fait) return h;
      changed = true;
      const { done: _, ...rest } = h;
      return fait ? { ...rest, done: true } : rest;
    });
    if (!changed) return;
    await SecureStore.setItemAsync(DIARY_KEY, JSON.stringify({ lessons, homework: list }));
    saved();
  }).catch(() => {});                                    // an unreadable diary is left as it is
  writes = next;
  return next;
}

let stop: (() => void) | undefined;
function watch() {
  if (stop) return;
  const sub = AppState.addEventListener('change', state => { if (state === 'active') sendAll(); });
  const off = onSaved(sendAll);
  stop = () => { sub.remove(); off(); stop = undefined; };
}
function leave(page: Page) {
  pages.delete(page);
  turns.set(page, (turns.get(page) ?? 0) + 1);
  if (!pages.size) stop?.();
}

export const cartesPlug: Plug = {
  start: leave, gone: leave,
  ready(page) { pages.add(page); watch(); send(page); },
  message(m, page) {
    if (m.pi === true && pages.has(page)) send(page);
    if (typeof m.ouvre === 'string' && (SCREENS as readonly string[]).includes(m.ouvre)) open?.(m.ouvre as ScreenId);
    const d = m.devoir as { cle?: unknown; fait?: unknown } | null | undefined;
    if (d && typeof d.cle === 'string' && typeof d.fait === 'boolean') tickHomework(d.cle, d.fait);
  },
};
