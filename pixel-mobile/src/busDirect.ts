/* The bus in real time, Île-de-France only: what PRIM (Île-de-France Mobilités) answers, read here and nowhere else.
   Nothing below asks the network (prim.ts does), and a field that is missing is never guessed:
   - the stop is found with their route planner (Navitia: places, then stop_schedules). A « stop point » is one pole on
     one side of the street, so it also says which way the bus goes;
   - the next buses come from stop-monitoring (SIRI Lite). */
import type { BusSchedule } from './busTimes';

export type Place = { id: string; name: string };
/* stop and line: the names stop-monitoring knows; code: the number on the bus; name: the stop; toward: where it goes */
export type LiveStop = { stop: string; line: string; code: string; name: string; toward: string };
export type Departure = { at: number; aimed: number | null; toward: string; cancelled: boolean; here: boolean };
/* for the page: at « vu », the typed times of « date » really are… (null: this bus is cancelled) */
export type Direct = { date: string; vu: number; heures: Record<string, string | null> };

const MIN = 60000;
type Bag = Record<string, unknown>;
const bag = (v: unknown): Bag => (v && typeof v === 'object' && !Array.isArray(v) ? v as Bag : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown, max = 96) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const label = (v: unknown): string => text(Array.isArray(v) ? bag(v[0]).value : bag(v).value ?? v);
const time = (v: unknown) => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null; };
const pad = (n: number) => String(n).padStart(2, '0');
const day = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const clock = (ms: number) => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };

export function readPlaces(json: unknown): Place[] {
  return list(bag(json).places).map(bag).filter(p => /^stop_area:IDFM:\d+$/.test(text(p.id)))
    .map(p => ({ id: text(p.id), name: text(p.name) })).filter(p => p.name);
}

/* every line and direction of a stop; the line typed in the journey comes first */
export function readChoices(json: unknown, line = ''): LiveStop[] {
  const found = new Map<string, LiveStop>();
  for (const raw of list(bag(json).stop_schedules)) {
    const s = bag(raw), point = bag(s.stop_point), route = bag(s.route), info = bag(s.display_informations), of = bag(route.line);
    const stop = /^stop_point:IDFM:(monomodalStopPlace:)?(\d+)$/.exec(text(point.id));
    const linked = list(s.links).map(bag).find(l => l.type === 'line');
    const id = /^line:IDFM:(C\d+)$/.exec(text(of.id) || text(linked?.id));
    const code = text(info.code, 24) || text(of.code, 24) || text(info.label, 24);
    const toward = text(info.direction) || text(bag(route.direction).name);
    if (!stop || !id || !code || !toward) continue;
    const item = { stop: stop[1] ? `STIF:StopArea:SP:${stop[2]}:` : `STIF:StopPoint:Q:${stop[2]}:`, line: `STIF:Line::${id[1]}:`, code, name: text(point.name), toward };
    found.set([item.stop, item.line, toward].join('|'), item);
  }
  const mine = line.toLowerCase().replace(/^(bus|ligne)\s+/, ''), first = (c: LiveStop) => (mine && c.code.toLowerCase() === mine ? 0 : 1);
  return [...found.values()].sort((a, b) => first(a) - first(b) || a.code.localeCompare(b.code, 'fr', { numeric: true }) || a.toward.localeCompare(b.toward, 'fr'));
}

export function decodeStop(raw: string | null): LiveStop | null {
  if (raw === null) return null;
  try {
    const v = bag(JSON.parse(raw)), s = { stop: text(v.stop), line: text(v.line), code: text(v.code, 24), name: text(v.name), toward: text(v.toward) };
    return /^STIF:Stop(Point:Q|Area:SP):\d+:$/.test(s.stop) && /^STIF:Line::C\d+:$/.test(s.line) && s.code ? s : null;
  } catch { return null; }
}

/* the next buses, or null when this is not an answer of stop-monitoring. No bus soon is an empty list. */
export function readDepartures(json: unknown, line: string): Departure[] | null {
  const delivery = bag(list(bag(bag(bag(json).Siri).ServiceDelivery).StopMonitoringDelivery)[0]);
  if (!Object.keys(delivery).length || String(delivery.Status) === 'false') return null;
  const found: Departure[] = [];
  for (const raw of list(delivery.MonitoredStopVisit)) {
    const trip = bag(bag(raw).MonitoredVehicleJourney), call = bag(trip.MonitoredCall), ref = label(trip.LineRef);
    if (ref && ref !== line) continue;                    // the same pole serves other lines
    const aimed = time(call.AimedDepartureTime) ?? time(call.AimedArrivalTime);
    const at = time(call.ExpectedDepartureTime) ?? time(call.ExpectedArrivalTime) ?? aimed;
    if (at === null) continue;
    found.push({ at, aimed, toward: label(trip.DestinationName) || label(call.DestinationDisplay), here: call.VehicleAtStop === true,
      cancelled: [call.DepartureStatus, call.ArrivalStatus].some(s => /^cancell?ed$/i.test(text(s))) });
  }
  return found.sort((a, b) => a.at - b.at);
}

const today = (plan: BusSchedule, now: Date) => (!plan.days.includes(now.getDay() || 7) ? [] : plan.times.map(t => {
  const [h, m] = t.split(':').map(Number);
  return { t, at: new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m).getTime() };
}));

/* Is it worth asking? A bus of today that comes within the hour, or that may still be late. In minutes until then. */
export function waiting(plan: BusSchedule, now: Date): number | null {
  const soon = today(plan, now).map(p => (p.at - now.getTime()) / MIN).filter(m => m > -20 && m <= 60);
  return soon.length ? soon[0] : null;
}

/* Which real bus is « the 7:25 »? The nearest one, up to 4 min early or 20 min late, that is not nearer to another typed
   time. When the timetable's own hour is given, it decides. A typed time without its bus is left out: the page keeps it as typed. */
export function pair(plan: BusSchedule, buses: Departure[], now: Date): Direct {
  const typed = today(plan, now), date = day(now), heures: Direct['heures'] = {};
  const gap = (b: Departure, at: number) => Math.abs((b.aimed ?? b.at) - at);
  for (const { t, at } of typed) {
    const bus = buses.filter(b => (b.aimed !== null ? gap(b, at) <= 6 * MIN : b.at - at >= -4 * MIN && b.at - at <= 20 * MIN)
      && typed.every(o => gap(b, at) <= gap(b, o.at))).sort((a, b) => gap(a, at) - gap(b, at))[0];
    if (bus?.cancelled) heures[t] = null;
    else if (bus && day(new Date(bus.at)) === date) heures[t] = clock(bus.at);
  }
  return { date, vu: now.getTime(), heures };
}
