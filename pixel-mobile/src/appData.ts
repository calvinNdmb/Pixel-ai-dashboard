/* Where the app keeps the bus and the diary (SecureStore), and who wants to know when one of them was just saved
   (cartesPlug.ts hands them to the page). */
export const BUS_KEY = 'pixel_bus_v1';
export const LIVE_KEY = 'pixel_bus_live_v1';           // the stop asked for in real time (busDirect.ts, LiveStop)
export const DIARY_KEY = 'pixel_timetable_v1';
export const CALENDAR_KEY = 'pixel_school_calendar_v1';

const listeners = new Set<() => void>();
export const onSaved = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const saved = () => { for (const f of listeners) f(); };
