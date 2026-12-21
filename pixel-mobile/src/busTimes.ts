// One regular journey, expressed in the phone's local time. Monday = 1, Sunday = 7.
export type BusSchedule = { origin: string; destination: string; line: string; days: number[]; times: string[] };
export const ROUTE_LIMIT = 96;
export const TIME_LIMIT = 24;
export const SCHOOL_DAYS = [1, 2, 3, 4, 5];
const pad = (n: number) => String(n).padStart(2, '0');

export function parseBusTimes(input: string): string[] | null {
  const values = input.trim().replace(/\s*[:hH]\s*/g, ':').split(/[\s,;]+/);
  const times = new Set<string>();
  for (const value of values) {
    const match = /^([01]?\d|2[0-3]):?([0-5]\d)$/.exec(value);
    if (!match) return null;
    times.add(pad(Number(match[1])) + ':' + match[2]);
  }
  return times.size <= TIME_LIMIT ? [...times].sort() : null;
}

// Use only the two user-entered stops. Neither GPS, the saved hours nor the
// optional line are shared. 96 UTF-16 units per stop fits Maps' 2,048 URL limit.
export function mapsTransitUrl(origin: string, destination: string): string | null {
  const from = origin.trim(), to = destination.trim();
  if (!from || !to || from.length > ROUTE_LIMIT || to.length > ROUTE_LIMIT || from.toLowerCase() === to.toLowerCase()) return null;
  try {
    return 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(from)
      + '&destination=' + encodeURIComponent(to) + '&travelmode=transit';
  } catch { return null; }
}

export function withoutTimes(origin: string, destination: string): BusSchedule {
  return { origin: origin.trim(), destination: destination.trim(), line: '', days: [], times: [] };
}

// A bad record is distinct from a missing one. Never replace it with sample times.
export function decodeBus(raw: string | null): BusSchedule | null {
  if (raw === null) return null;
  const item: unknown = JSON.parse(raw);
  if (!item || typeof item !== 'object') throw new Error('Trajet illisible');
  const { origin, destination, line, days, times } = item as Record<string, unknown>;
  if (typeof origin !== 'string' || typeof destination !== 'string' || !mapsTransitUrl(origin, destination) ||
      typeof line !== 'string' || line.length > ROUTE_LIMIT ||
      !Array.isArray(days) || days.length > 7 || !days.every(d => Number.isInteger(d) && d >= 1 && d <= 7) ||
      !Array.isArray(times) || times.length > TIME_LIMIT || !!days.length !== !!times.length ||
      !times.every(t => typeof t === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))) {
    throw new Error('Trajet illisible');
  }
  return { origin: origin.trim(), destination: destination.trim(), line: line.trim(),
    days: [...new Set(days)].sort(), times: [...new Set(times)].sort() };
}

export function nextBus(plan: BusSchedule, now: Date) {
  // Retain a bus during its scheduled minute. Rebuild each calendar day instead
  // of adding 24 hours, since clocks may change between now and Monday.
  // If the only weekly slot falls in the skipped hour, try the following week.
  for (let offset = 0; offset <= 14; offset++) {
    for (const time of plan.times) {
      const [h, m] = time.split(':').map(Number);
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m);
      if (!plan.days.includes(at.getDay() || 7) || at.getHours() !== h || at.getMinutes() !== m) continue;
      const minutes = Math.ceil((at.getTime() - now.getTime()) / 60000);
      if (minutes < 0) continue;
      const date = at.toLocaleDateString('fr-FR', { weekday: 'long', month: 'short', day: 'numeric' });
      const when = offset === 0 ? 'Aujourd’hui' : offset === 1 ? 'Demain' : '';
      const label = when ? when + ' · ' + date : date[0].toUpperCase() + date.slice(1);
      const countdown = offset > 1 ? 'Dans ' + offset + ' jours' : minutes === 0 ? 'Maintenant' : minutes < 60 ? 'Dans ' + minutes + ' min'
        : 'Dans ' + Math.floor(minutes / 60) + ' h ' + pad(minutes % 60);
      return { time, at, offset, minutes: Math.max(0, minutes), label, countdown };
    }
  }
  return null;
}
