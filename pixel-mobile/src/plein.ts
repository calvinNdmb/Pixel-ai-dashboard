/* A page that draws up to the edges of the screen, under the camera and the round corners too: the « Cartes » page. It gets
   what they take (window.Cadre.bords, webBridge.ts) and keeps its buttons out of there itself (pixel-app web/cartes/cadre.js).
   The phone's own page is built with the app: known. The Pi's page says it ({plein:true}); an older one says nothing and
   stays inside the safe area. */
import { useSyncExternalStore } from 'react';
import type { Page, Plug } from './webBridge';

let owner: Page | null = null;                          // the Pi's page that said it
const subs = new Set<() => void>();
function set(p: Page | null) { if (p === owner) return; owner = p; for (const f of subs) f(); }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const usePiPlein = () => useSyncExternalStore(subscribe, () => owner !== null);

const off = (page: Page) => { if (owner === page) set(null); };
export const pleinPlug: Plug = {
  start: off, gone: off,
  message(m, page) { if (page.kind === 'pi' && typeof m.plein === 'boolean') { if (m.plein) set(page); else off(page); } },
};
