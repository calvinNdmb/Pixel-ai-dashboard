/* Pixel's own Wi-Fi (pixel-app, pixel/borne.py), « Pixel-XXXX »: he makes it when he is on no network, and this phone gives
   him the house's. Its name and password come from the QR code on his screen, or from his NFC tag. */
export type Borne = { ssid: string; key: string; base?: string };   // base: his address at home, when the tag gave it

const SSID = 'Pixel-[A-Z0-9]{4}', KEY = '[a-z0-9]{10}';
const QR = new RegExp(`^WIFI:T:WPA;S:(${SSID});P:(${KEY});;$`);
const TAG = new RegExp(`^(https?://[^/\\s?#]+)/nfc\\?w=(${SSID})&p=(${KEY})$`);

/** His address at home, when nothing better is known. */
export const A_LA_MAISON = 'http://pixel.local:8080';
/** His page once this phone is on his Wi-Fi: always the same address there, with the port he uses at home. */
export const chezLui = (base = A_LA_MAISON) => `http://10.42.0.1${/:\d+$/.exec(base)?.[0] ?? ''}/nfc`;

/** The QR code on his screen, or null. */
export function lireQr(data: string): Borne | null {
  const m = QR.exec(data.trim()); return m ? { ssid: m[1], key: m[2] } : null;
}
/** His NFC tag: his address at home, and his own Wi-Fi; null for another address (an older tag has only the first). */
export function lireTag(url: string): Required<Borne> | null {
  const m = TAG.exec(url.trim()); return m ? { base: m[1], ssid: m[2], key: m[3] } : null;
}
/** http://pixel.local:8080/?t=code -> its address and its code. */
export function piDe(url: string | null | undefined): { base: string; token: string } | null {
  const m = /^(https?:\/\/[^/\s?#]+)\/?\?t=([\w-]+)$/.exec((url ?? '').trim()); return m ? { base: m[1], token: m[2] } : null;
}

async function demander(url: string, ms: number, headers?: Record<string, string>): Promise<Response | null> {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { signal: ctl.signal, cache: 'no-store', headers }); } catch { return null; } finally { clearTimeout(t); }
}
/** Is Pixel there, at this address? His own page says so, not just any device that answers. */
export async function estLa(base: string, ms = 4000): Promise<boolean> {
  const r = await demander(base + '/nfc', ms);
  try { return !!r?.ok && (await r.text()).includes('PIXEL_NFC'); } catch { return false; }
}
/** What to write on his tag, asked to him; 'vieux': his software is older than that; null: he does not answer. */
export async function tagDuPi(pi: { base: string; token: string }): Promise<string | 'vieux' | null> {
  const r = await demander(pi.base + '/api/nfc/tag', 6000, { 'X-Pixel-Token': pi.token });
  if (!r) return null; if (!r.ok) return 'vieux';
  try { const url = (await r.json()).url; return typeof url === 'string' && lireTag(url) ? url : 'vieux'; } catch { return 'vieux'; }
}
