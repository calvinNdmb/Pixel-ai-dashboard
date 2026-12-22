/* A Pi is linked: his page (App.tsx PixelPage), as before. When the Pi does not answer (the page does not load, or not in
   time, or with an HTTP error, or it is not Pixel's page at all, or it says it lost the Pi for a while, the phone offline…),
   Pixel goes on living on the phone (LocalPixel.tsx), with a small banner, never a dead end. Meanwhile the app quietly asks
   the Pi again, less and less often (5 s, 10 s… then every 2 minutes; never while the app is in the background), and when
   Pixel's own server answers:
   - nobody is using the phone's Pixel (untouched for a minute, no timer running there): back to the Pi by itself, so that a
     phone left on its stand finds the real Pixel again;
   - otherwise one tap on the banner ("Revenir"): a cuddle, a command being typed or a timer is never cut short.
   While the Pi's page is shown, the app reads its last snapshot (plugs.ts piSeed) so that the phone's Pixel looks like him. */
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LocalPixel, type LocalHandle } from './LocalPixel';
import { usePoche } from './poche';
import { C, pixelText, primary } from './theme';
import type { PageMessage } from './webBridge';

const LOAD_MS = 15000, QUIET_MS = 15000, LOST_MS = 10000, IDLE_MS = 60000, FIRST_MS = 5000, MAX_MS = 120000, BACK_MS = 20000;
export type Why = 'down' | 'refus';
export type PiLink = {
  onLoaded(): void;                                      // the page loaded
  onDown(why: Why): void;                                // it did not load (an HTTP error too), or the Pi refuses this phone
  onMessage(m: PageMessage): void;                       // its messages (from the Pi's own address only): {pi}, {mode}, {access}
  onMenu(): void;
};
type Timer = { current: ReturnType<typeof setTimeout> | undefined };
const stop = (...ts: Timer[]) => { for (const t of ts) { clearTimeout(t.current); t.current = undefined; } };
export type LinkedHandle = { retry(): void };       // the menu's "Mon Pixel (Pi)" while the phone's Pixel stands in: try him now
type Props = {
  url: string; Page: ComponentType<{ url: string; link: PiLink }>;
  ref?: Ref<LinkedHandle>;
  hold?: boolean;                                        // the app's menu or settings are open: no going back to the Pi by itself
  ancien?: boolean;                                      // the phone's Pixel standing in: his former page (App.tsx)
  onMenu(): void; onRelink(): void; onWhere?(where: 'pi' | 'phone'): void;
};

/* does Pixel answer? His WebSocket address asked without the upgrade: his server (aiohttp) says 400, or 403 with his own words
   if it refuses this phone. Anything else answering there (an error, a captive portal, another device) is not Pixel. */
async function probe(url: string): Promise<'up' | Why> {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(url.replace(/\/?\?t=/, '/ws?t='), { signal: ctl.signal, cache: 'no-store' });
    if (r.status === 400 || r.status === 426) return 'up';
    if (r.status === 403 && /pixel/i.test((await r.text()).slice(0, 500))) return 'refus';
    return 'down';
  } catch { return 'down'; } finally { clearTimeout(t); }
}

export function Linked({ ref, url, Page, hold, ancien, onMenu, onRelink, onWhere }: Props) {
  const [on, setOn] = useState<'pi' | 'phone'>('pi');
  const [why, setWhy] = useState<Why | null>(null);
  const [back, setBack] = useState(false);              // the Pi answers again
  const [hidden, setHidden] = useState(false);          // the banner closed (until something changes)
  const [round, setRound] = useState(0);                // each visit to the Pi: a new page
  const poche = usePoche();                             // Pixel de poche: the whole screen is his, no banner
  const insets = useSafeAreaInsets(), banner = !hidden && !poche.on;
  const local = useRef<LocalHandle>(null), fails = useRef(0), upSince = useRef(0), backRef = useRef(false), holdRef = useRef(false);
  useEffect(() => { backRef.current = back; }, [back]);
  useEffect(() => { holdRef.current = !!hold; }, [hold]);
  useEffect(() => { onWhere?.(on); }, [on, onWhere]);
  const down = useCallback((w: Why) => {
    if (w === 'down' && upSince.current && Date.now() - upSince.current > MAX_MS) fails.current = 0;   // he had been up a good while
    fails.current++; upSince.current = 0;
    setWhy(w); setBack(false); setHidden(false); setOn('phone');
  }, []);
  const goPi = useCallback(() => { setOn('pi'); setWhy(null); setBack(false); setRound(r => r + 1); }, []);
  useImperativeHandle(ref, () => ({ retry: goPi }), [goPi]);

  /* the Pi's page: loaded in time, Pixel's own page, and the Pi it talks to still there */
  const loadT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), lostT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const quietT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), heard = useRef(false);
  useEffect(() => {
    if (on !== 'pi') return;
    heard.current = false;
    loadT.current = setTimeout(() => down('down'), LOAD_MS);
    return () => stop(loadT, lostT, quietT);
  }, [on, round, down]);
  const link = useMemo<PiLink>(() => ({
    onLoaded() {                                         // loaded, but a page that never speaks like Pixel's (an error page…): the phone's Pixel
      stop(loadT);
      if (!heard.current && !quietT.current) quietT.current = setTimeout(() => { quietT.current = undefined; down('down'); }, QUIET_MS);
    },
    onDown: down,
    onMessage(m) {
      if (m.pi === true || typeof m.mode === 'string') { heard.current = true; stop(quietT); }   // Pixel's page (an older Pi's page never says {pi}: its {mode} will do)
      if (m.pi === true) { stop(lostT, loadT); if (!upSince.current) upSince.current = Date.now(); }
      if (m.pi === false && !lostT.current) lostT.current = setTimeout(() => { lostT.current = undefined; down('down'); }, LOST_MS);   // app.js retries meanwhile
      if (m.access === false) down('refus');
    },
    onMenu,
  }), [down, onMenu]);

  /* the phone's Pixel: ask the Pi again, less and less often; never in the background */
  useEffect(() => {
    if (on !== 'phone' || why === 'refus') return;
    let alive = true, delay = Math.min(MAX_MS, FIRST_MS * 2 ** Math.min(5, fails.current - 1)), t: ReturnType<typeof setTimeout> | undefined;
    const next = (ms: number) => { clearTimeout(t); t = setTimeout(tick, ms); };
    async function tick() {
      if (!alive || AppState.currentState !== 'active') return;          // back in the foreground: the AppState listener asks again
      const r = await probe(url);
      if (!alive) return;
      if (r === 'up') { if (!backRef.current) setHidden(false); setBack(true); local.current?.ping(); next(BACK_MS); return; }   // the answer: onIdle; a closed banner stays closed
      setBack(false); if (r === 'refus') { setWhy('refus'); return; }
      next(delay); delay = Math.min(MAX_MS, delay * 2);
    }
    next(delay);
    const sub = AppState.addEventListener('change', st => { if (st === 'active') { delay = FIRST_MS; next(800); } else clearTimeout(t); });
    return () => { alive = false; clearTimeout(t); sub.remove(); };
  }, [on, why, url]);
  const onIdle = useCallback((idle: number, busy: boolean) => { if (backRef.current && !holdRef.current && idle >= IDLE_MS && !busy) goPi(); }, [goPi]);

  if (on === 'pi') return <Page key={round} url={url} link={link} />;
  const text = back ? 'Ton Pixel (Pi) répond à nouveau' : why === 'refus' ? 'Pi non reconnu. Pixel reste sur ce téléphone.'
    : 'Pi hors ligne. Pixel reste sur ce téléphone.';
  return (
    <View style={s.fill}>
      {banner ? (
        // the page below goes up to the edges (plein.ts), the banner keeps clear of the camera; the former page is already inside the safe area (App.tsx)
        <View style={[s.banner, !ancien && { paddingTop: insets.top + 2, paddingLeft: insets.left + 14, paddingRight: insets.right + 14 }]} accessibilityRole="alert">
          <Text style={s.text} numberOfLines={2}>{text}</Text>
          {back ? <Btn label="Revenir" onPress={goPi} /> : why === 'refus' ? <Btn label="Relier" onPress={onRelink} /> : null}
          <Pressable onPress={() => setHidden(true)} style={s.dismiss} accessibilityRole="button" accessibilityLabel="Cacher ce message"><Text style={s.hide}>Masquer</Text></Pressable>
        </View>
      ) : null}
      <LocalPixel key={ancien ? 'ancien' : 'cartes'} ref={local} ancien={ancien} under={banner} onMenu={onMenu} onIdle={onIdle} />
    </View>
  );
}

function Btn({ label, onPress }: { label: string; onPress(): void }) {
  return <Pressable style={s.btn} onPress={onPress} accessibilityRole="button"><Text style={s.btnText}>{label}</Text></Pressable>;
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 2, backgroundColor: C.bar, borderBottomWidth: 1, borderColor: C.ink },
  text: { ...pixelText, flex: 1, color: C.plastic, fontSize: 18, lineHeight: 20 },
  btn: { ...primary, paddingHorizontal: 14, minHeight: 48, justifyContent: 'center' },
  btnText: { ...pixelText, color: C.desk, fontSize: 18 },
  dismiss: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  hide: { ...pixelText, color: C.soft, fontSize: 19 },
});
