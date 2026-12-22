/* Asks PRIM (Île-de-France Mobilités) for the next buses, with the free key you typed in « Mon bus ».
   - the key is kept in the phone's secure storage (expo-secure-store) and goes nowhere but to prim.iledefrance-mobilites.fr:
     neither the page nor the Pi sees it. The site learns the stop looked for, the stop and the line; never where you are;
   - a new account may ask 1,000 times a day: the page's bus is asked for only while one is due (busDirect.ts, waiting). */
import * as SecureStore from 'expo-secure-store';
import { type Departure, type LiveStop, type Place, readChoices, readDepartures, readPlaces } from './busDirect';

const KEY = 'prim_api_key', API = 'https://prim.iledefrance-mobilites.fr/marketplace', TIMEOUT_MS = 12000;
export const looksLikePrimKey = (k: string) => /^[\w-]{20,128}$/.test(k.trim());
export const readPrimKey = () => SecureStore.getItemAsync(KEY).catch(() => null);
export const savePrimKey = (k: string) => SecureStore.setItemAsync(KEY, k.trim());
export const forgetPrimKey = () => SecureStore.deleteItemAsync(KEY);

export type PrimProblem = 'no_key' | 'key' | 'quota' | 'network' | 'blocked' | 'unknown' | 'format';
export class PrimError extends Error {
  constructor(readonly problem: PrimProblem, readonly status = 0) { super(problem); }
}
export function primMessage(e: unknown): string {
  const { problem, status } = e instanceof PrimError ? e : new PrimError('format');
  return problem === 'no_key' ? 'Ajoute d’abord ta clé.'
    : problem === 'key' ? 'Clé refusée. Vérifie-la, ou génères-en une nouvelle.'
    : problem === 'quota' ? 'Trop de demandes aujourd’hui. Ça revient demain.'
    : problem === 'network' ? 'Pas de réponse. Vérifie ta connexion.'
    : problem === 'blocked' ? `Île-de-France Mobilités bloque la demande (${status}).`
    : problem === 'unknown' ? 'Rien trouvé à cet arrêt.'
    : `Réponse inattendue (${status || '?'}).`;
}

async function ask(path: string, key: string | null): Promise<unknown> {
  if (!key) throw new PrimError('no_key');
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  let status: number, body: string;
  try {
    const res = await fetch(API + path, { headers: { apikey: key, Accept: 'application/json' }, signal: stop.signal, cache: 'no-store' });
    status = res.status; body = await res.text();
  } catch { throw new PrimError('network'); }
  finally { clearTimeout(timer); }
  if (/^\s*</.test(body)) throw new PrimError(status === 401 ? 'key' : 'blocked', status);     // a web page: not the API speaking
  if (status === 401 || status === 403) throw new PrimError('key', status);
  if (status === 429) throw new PrimError('quota', status);
  if (status === 400 || status === 404) throw new PrimError('unknown', status);
  if (status < 200 || status > 299) throw new PrimError('format', status);
  try { return JSON.parse(body); } catch { throw new PrimError('format', status); }
}
const list = (word: string, count: number) => `/v2/navitia/places?q=${encodeURIComponent(word)}&type%5B%5D=stop_area&count=${count}`;

/* Refused, or no network: thrown. Any other answer means that the key was let in. */
export async function checkPrimKey(key: string): Promise<void> {
  try { await ask(list('mairie', 1), key.trim()); }
  catch (e) { if (!(e instanceof PrimError) || ['key', 'network', 'blocked'].includes(e.problem)) throw e; }
}
export async function findStops(word: string): Promise<Place[]> {
  return readPlaces(await ask(list(word.trim(), 12), await readPrimKey()));
}
export async function findLines(place: Place, line = ''): Promise<LiveStop[]> {
  return readChoices(await ask(`/v2/navitia/stop_areas/${encodeURIComponent(place.id)}/stop_schedules?items_per_schedule=1&count=100`, await readPrimKey()), line);
}
/* PRIM refuses some pairs of a stop and a line (« Le couple MonitoringRef/LineRef n'existe pas ») though the bus stops there.
   The stop alone is asked for then, and from then on: readDepartures keeps the buses of the line. */
const alone = new Set<string>();
export async function nextDepartures(at: LiveStop): Promise<Departure[]> {
  const key = await readPrimKey(), pair = at.stop + at.line;
  const stop = '/stop-monitoring?MonitoringRef=' + encodeURIComponent(at.stop), both = stop + '&LineRef=' + encodeURIComponent(at.line);
  let answer: unknown;
  try { answer = await ask(alone.has(pair) ? stop : both, key); }
  catch (e) {
    if (alone.has(pair) || !(e instanceof PrimError) || e.problem !== 'unknown') throw e;
    answer = await ask(stop, key);
    alone.add(pair);
  }
  const buses = readDepartures(answer, at.line);
  if (!buses) throw new PrimError('format', 200);
  return buses;
}
