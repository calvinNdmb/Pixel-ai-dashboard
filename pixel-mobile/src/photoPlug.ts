/* Only the bundled page may use the phone's Claude key. The Pi has its own photo route.
   LocalPixel checks the file origin before dispatching messages to the plugs. */
import { readExercises, type PhotoAnswer } from './claude';
import type { Page, Plug } from './webBridge';

const pending = new WeakMap<Page, { id: number; stop: AbortController }>();
function cancel(page: Page) {
  pending.get(page)?.stop.abort();
  pending.delete(page);
}

// The page sends a single resized canvas JPEG. Read its dimensions directly in
// base64 to avoid allocating a second copy of the image on the phone.
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const MAX_BYTES = 4 * 1024 * 1024;
function validPhoto(data: unknown): data is string {
  if (typeof data !== 'string' || !data.startsWith('/9j/') || data.length % 4) return false;
  const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
  const n = data.length / 4 * 3 - padding;
  if (n < 16 || n > MAX_BYTES || /[^A-Za-z0-9+/]/.test(data.slice(0, data.length - padding))) return false;
  const byte = (i: number) => {
    const j = Math.floor(i * 4 / 3), shift = 4 - 2 * (i % 3);
    return ((BASE64.indexOf(data[j]) << 6 | BASE64.indexOf(data[j + 1])) >> shift) & 255;
  };
  if (byte(n - 2) !== 0xff || byte(n - 1) !== 0xd9) return false;
  const word = (i: number) => byte(i) * 256 + byte(i + 1);
  for (let i = 2; i + 10 < n && byte(i) === 0xff;) {
    const marker = byte(i + 1), size = word(i + 2);
    if (size < 2 || i + 2 + size > n - 2 || marker === 0xda) return false;
    if (marker === 0xc0 || marker === 0xc2) {
      const h = word(i + 5), w = word(i + 7);
      return size >= 11 && Math.min(h, w) >= 300 && Math.max(h, w) <= 1568;
    }
    i += 2 + size;
  }
  return false;
}

export const photoPlug: Plug = {
  start: cancel,
  gone: cancel,
  message(m, page) {
    if (page.kind !== 'phone' || !m.exercices_photo || typeof m.exercices_photo !== 'object') return;
    const { id, pages } = m.exercices_photo as Record<string, unknown>;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) return;
    const reply = (r: PhotoAnswer) => page.inject(`window.PixelLocal&&PixelLocal.photoDone&&PixelLocal.photoDone(${id},${JSON.stringify(r)});`);
    const active = pending.get(page);
    if (active) {
      if (active.id !== id) reply({ error: 'busy' });
      return;
    }
    if (!Array.isArray(pages) || pages.length !== 1 || !validPhoto(pages[0])) return reply({ error: 'photo' });
    const stop = new AbortController();
    pending.set(page, { id, stop });
    readExercises(pages[0], stop).catch(() => ({ error: 'api' as const })).then(answer => {
      if (pending.get(page)?.stop !== stop) return;    // the old request ended after the page was replaced
      pending.delete(page);
      reply(answer);
    });
  },
};
