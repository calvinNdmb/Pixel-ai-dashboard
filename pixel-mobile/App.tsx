/* Pixel follows the phone, upright or on its side. The top right shortcut, clock and Android back open the native menu.
   Pixel lives locally unless a parent links a Pi. Both WebViews use the same plugs (src/plugs.ts).
   Older Pis may still serve their own full control panel. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ScreenOrientation from 'expo-screen-orientation';
import { NavigationBar } from 'expo-navigation-bar';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import PixelNative from './modules/pixel-native';
import { askingCamera, isAsking } from './src/asking';
import { LAYER, useBack } from './src/back';
import { estLa, lireQr, lireTag, type Borne } from './src/borne';
import { Linked, type LinkedHandle, type PiLink } from './src/Linked';
import { LocalPixel } from './src/LocalPixel';
import { forgetPi, readHome, saveHome, takeLink, type Home } from './src/localStore';
import { Bus } from './src/Bus';
import { Agenda, needsIntroduction } from './src/Agenda';
import { ClaudeKey } from './src/ClaudeKey';
import { Notifs } from './src/Notifs';
import { ParentGate } from './src/ParentGate';
import { ScreenHeader } from './src/ScreenHeader';
import { Reveil } from './src/Reveil';
import { WifiPixel } from './src/WifiPixel';
import { PixelMenu } from './src/PixelMenu';
import { onOpen, type ScreenId } from './src/cartesPlug';
import { closeSheet, openPanel, showOnPhone, usePanels, visitFormer, type PanelId } from './src/plugs';
import { usePiPlein } from './src/plein';
import { usePoche } from './src/poche';
import { C, control, inputFrame, NARROW, panel as frame, pixelText, primary } from './src/theme';
import { useKeyboardLimit } from './src/keyboard';
import { parseMessage, sameOrigin, usePlugs, webProps } from './src/webBridge';

const KEY = 'pixel_url';                                       // what Pixel's QR code holds: http://pixel.local:8080/?t=<code>
const LINK_URL = /^pixel:\/\/relier\?at=(\d{1,15})$/;           // the share card's « Relier à mon Pixel » (ShareActivity.kt LINK_URL), and when
const NFC_URL = /^(https?:\/\/[^/\s?#]+)\/nfc(?:\?t=([\w-]+))?$/;   // Pixel's NFC tag (pixel-app server.py /nfc): his address, maybe his access code
const NFC_OFF = 'pixel_nfc_off';                               // the tag of a Pi you asked to forget: an old launch must not link it again
const LINK_MS = 120000;                                        // a link older than that is an old intent given again
const isPixelUrl = (u: string) => /^https?:\/\/[^/\s?]+\/?\?t=[\w-]+$/.test(u.trim());
const hostOf = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/?\?.*$/, '');
const mirror = (u: string | null) => { PixelNative?.setPixel(u).catch(() => {}); };   // for the share screen and the notifications
type Panel = 'none' | 'menu' | 'dayMenu' | 'bus' | 'homework' | 'agendaIntro' | 'agenda' | 'notifs' | 'cle' | 'reveil' | 'wifi' | 'linkGate' | 'notifsGate' | 'cleGate';

export default function App() {
  const keyboardLimit = useKeyboardLimit();
  const [url, setUrl] = useState<string | null | undefined>(undefined);   // undefined: reading it, null: no Pi linked
  const [home, setHome] = useState<Home>('pi');                          // linked: Pixel on the Pi, or on the phone (the menu's choice)
  const [setup, setSetup] = useState(false), [panel, setPanel] = useState<Panel>('none'), [seen, setSeen] = useState<'pi' | 'phone'>('phone');
  const [linkDraft, setLinkDraft] = useState<string>();
  const [fromPage, setFromPage] = useState(false);                       // a screen the page opened closes back to the page
  const [ancien, setAncien] = useState(false);                           // Pixel on the phone: his former page (the menu), until the app starts again
  const [borne, setBorne] = useState<{ n: number; borne?: Borne; direct?: boolean }>({ n: 0 });   // Pixel's own Wi-Fi, from his tag or his QR code (WifiPixel.tsx)
  const openWifi = useCallback((b?: Borne, direct = false) => { setBorne(o => ({ n: o.n + 1, borne: b, direct })); setSetup(false); setPanel('wifi'); }, []);
  const requestLink = useCallback((draft?: string) => {
    setLinkDraft(draft); setPanel('linkGate');
  }, []);
  useEffect(() => onOpen((id: ScreenId) => {                             // {ouvre} from the page (cartesPlug.ts); the parents' screens keep their code
    setFromPage(id !== 'menu');
    if (id === 'lien') requestLink();
    else setPanel(current => current !== 'none' && current !== 'agendaIntro' ? current
      : id === 'notifs' ? 'notifsGate' : id === 'cle' ? 'cleGate' : id);
  }), [requestLink]);
  const poche = usePoche();                                              // Pixel de poche: no system bars, the edges in his theme's colour
  const panels = usePanels();                                            // Caractère, Photo, Exos: the page shown has them (plugs.ts)
  const linked = useRef<LinkedHandle>(null);                             // "Mon Pixel (Pi)" while the phone's Pixel stands in: try him now
  useEffect(() => {
    // Every direction, as the phone is held, also when Android's own rotation is off: on its stand he lies on his side.
    const turn = () => ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.ALL).catch(() => {});
    turn();
    const sub = AppState.addEventListener('change', state => { if (state === 'active') turn(); });      // including on return from Camera
    return () => sub.remove();
  }, []);
  useEffect(() => {
    Promise.all([SecureStore.getItemAsync(KEY).catch(() => null), readHome(), needsIntroduction()]).then(([u, h, intro]) => {
      setHome(h); setUrl(u); mirror(u);
      if (intro) setPanel(current => current === 'none' ? 'agendaIntro' : current);
    });
  }, []);
  const save = useCallback(async (u: string) => {
    await SecureStore.setItemAsync(KEY, u.trim()); mirror(u.trim()); await saveHome('pi'); setHome('pi'); setUrl(u.trim()); setSetup(false);
  }, []);
  useEffect(() => {                                                      // opened from the share card, with no Pi linked: the link screen
    let alive = true;
    const ask = async (u?: string | null, fresh = false) => {            // each link once, and only a fresh one
      const his = lireTag(u ?? '');
      if (his) {                                                         // his tag, with his own Wi-Fi: only when he does not answer at home
        if (!(await estLa(his.base)) && alive) openWifi(his, fresh);     // the launch that brought it may be given again: it asks first
        return;
      }
      const tag = NFC_URL.exec(u ?? '');
      if (tag) {                                                         // the phone touched Pixel's tag: the app is open; let a parent confirm the proposed link
        if (!tag[2] || (await SecureStore.getItemAsync(KEY).catch(() => null))) return;
        if (!fresh && (await SecureStore.getItemAsync(NFC_OFF).catch(() => null)) === u) return;   // the launch that brought it may be given again
        if (alive) requestLink(`${tag[1]}/?t=${tag[2]}`);
        return;
      }
      const at = Number(LINK_URL.exec(u ?? '')?.[1]);
      if (!at || Math.abs(Date.now() - at) > LINK_MS || !(await takeLink(at)) || !alive) return;
      requestLink();
    };
    Linking.getInitialURL().then(ask, () => {});
    const sub = Linking.addEventListener('url', e => ask(e.url, true));
    return () => { alive = false; sub.remove(); };
  }, [requestLink, openWifi]);
  const forget = useCallback(async () => {
    const u = await SecureStore.getItemAsync(KEY).catch(() => null), m = /^(https?:\/\/[^/\s?#]+)\/?\?t=([\w-]+)$/.exec(u ?? '');
    if (m) await SecureStore.setItemAsync(NFC_OFF, `${m[1]}/nfc?t=${m[2]}`).catch(() => {});
    await SecureStore.deleteItemAsync(KEY); mirror(null); forgetPi(); setHome('pi'); setUrl(null);
  }, []);
  // Don't leave a key editor or unlocked pairing page on screen after switching apps.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'background' || isAsking()) return;
      setSetup(false);
      setLinkDraft(undefined);
      setPanel(current => ['cle', 'notifs', 'linkGate', 'cleGate', 'notifsGate'].includes(current) ? 'none' : current);
    });
    return () => sub.remove();
  }, []);
  const goHome = useCallback((h: Home) => { setHome(h); saveHome(h); }, []);
  const openMenu = useCallback(() => { setFromPage(false); setPanel('menu'); }, []);
  const closePanel = useCallback(() => setPanel('none'), []);
  const localTest = useCallback((title: boolean) => {                   // no Pi: the settings close, and the phone's Pixel gets a test
    setPanel('none');
    setTimeout(() => showOnPhone({ app: 'Pixel pour Android', ...(title ? { title: 'Notification de test' } : {}) }), 600);
  }, []);
  const piUrl = url && home === 'pi' ? url : null;                       // linked, and Pixel lives on the Pi
  const where = useCallback((w: 'pi' | 'phone') => { setSeen(w); if (w === 'pi') setAncien(false); }, []);
  const onPhone = !piUrl || seen === 'phone';                            // the page shown is the phone's own Pixel
  const piPlein = usePiPlein(), plein = !setup && (onPhone ? !ancien : piPlein);   // it draws up to the edges, under the camera (plein.ts)
  const showPanel = (id: PanelId) => {                                   // Photo, Caractère… without the Pi: his former page, for the time of the panel
    if (panels.includes(id) || !onPhone || ancien) return openPanel(id);
    visitFormer(id, () => setAncien(false)); setAncien(true);
  };
  return (
    <SafeAreaProvider>
      <StatusBar hidden />
      <NavigationBar hidden />
      <View style={[s.fill, { maxHeight: keyboardLimit }]}>
        {/* The page paints behind a cutout. Its touch controls keep their own safe margins. */}
        <SafeAreaView edges={plein ? [] : poche.on && !setup ? ['top', 'bottom'] : undefined}
          style={[s.fill, poche.on && poche.bg ? { backgroundColor: poche.bg } : null]}>
          {url === undefined ? <ActivityIndicator style={s.fill} color={C.green} />
            : setup ? <Setup compact={keyboardLimit !== undefined} initial={linkDraft} onDone={save} onBorne={b => openWifi(b, true)} onCancel={() => { setSetup(false); openMenu(); }} />
            : piUrl ? <Linked ref={linked} url={piUrl} Page={PixelPage} hold={panel !== 'none'} ancien={ancien} onMenu={openMenu} onRelink={() => requestLink()} onWhere={where} />
            : <LocalPixel key={ancien ? 'ancien' : 'cartes'} ancien={ancien} onMenu={openMenu} />}
        </SafeAreaView>
        {panel !== 'none' && !setup && url !== undefined ? (
          <SafeAreaView style={s.cover}>
            <View style={s.fill}>
              {(panel === 'menu' || panel === 'dayMenu') ? (
                <PixelMenu initial={panel === 'dayMenu' ? 'day' : 'home'} where={piUrl ? (seen === 'phone' ? 'fallback' : 'pi') : 'phone'} host={url ? hostOf(url) : null} onClose={closePanel}
                  onPi={() => (home === 'pi' ? linked.current?.retry() : goHome('pi'))} onPhone={() => goHome('phone')} onLink={() => { setLinkDraft(undefined); setSetup(true); }} onAgenda={() => setPanel('agenda')}
                  onBus={() => setPanel('bus')} onHomework={() => setPanel('homework')} onAlarm={() => setPanel('reveil')} onForget={forget} onWifi={() => openWifi()}
                  onNotifs={() => setPanel('notifs')} onKey={() => setPanel('cle')} panels={panels} onPanel={showPanel}
                  ancien={ancien} onAncien={onPhone ? () => { visitFormer(null); setAncien(a => !a); } : undefined} />
              ) : null}
              {panel === 'linkGate' ? <View style={s.cover}><ParentGate onClose={closePanel} onUnlock={() => { closePanel(); setSetup(true); }} /></View> : null}
              {panel === 'notifsGate' || panel === 'cleGate' ? <View style={s.cover}><ParentGate key={panel} onClose={closePanel}
                onUnlock={() => setPanel(current => current === 'notifsGate' ? 'notifs' : current === 'cleGate' ? 'cle' : current)} /></View> : null}
              {panel === 'bus' ? <View style={s.cover}><Bus onClose={() => setPanel(fromPage ? 'none' : 'dayMenu')} /></View> : null}
              {(panel === 'agenda' || panel === 'agendaIntro' || panel === 'homework') ? (
                <View style={s.cover}>
                  <Agenda initial={panel === 'agendaIntro'} homeworkOnly={panel === 'homework'}
                    onMaths={panels.includes('exos') ? () => { closePanel(); openPanel('exos'); } : undefined}
                    onClose={() => setPanel(panel === 'agendaIntro' || fromPage ? 'none' : panel === 'homework' ? 'menu' : 'dayMenu')} />
                </View>
              ) : null}
              {panel === 'reveil' ? <View style={s.cover}><Reveil onClose={() => setPanel(fromPage ? 'none' : 'dayMenu')} /></View> : null}
              {panel === 'notifs' ? <View style={s.cover}><Notifs linked={!!url} onClose={closePanel} onLocalTest={localTest} /></View> : null}
              {panel === 'wifi' ? <View style={s.cover}><WifiPixel key={borne.n} url={url} start={borne.borne} direct={borne.direct} onClose={closePanel}
                onLink={() => requestLink()} onReady={() => { closePanel(); if (home === 'pi') linked.current?.retry(); }} /></View> : null}
              {panel === 'cle' ? <View style={s.cover}><ClaudeKey onClose={fromPage ? closePanel : openMenu} /></View> : null}
            </View>
          </SafeAreaView>
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

/* linking the Pi (the menu's "Relier à mon Pixel"): scan Pixel's QR code, or type his address */
function Setup({ initial, onDone, onBorne, onCancel, compact }: { compact: boolean; initial?: string; onDone: (u: string) => void; onBorne: (b: Borne) => void; onCancel: () => void }) {
  const [perm, ask] = useCameraPermissions();
  const [scan, setScan] = useState(false);
  const [typed, setTyped] = useState(initial ?? 'http://pixel.local:8080/?t=');
  const [focused, setFocused] = useState(false);
  const stack = useWindowDimensions().width < NARROW;
  const done = useRef(false);
  const valid = isPixelUrl(typed);
  const denied = perm && !perm.granted && !perm.canAskAgain;
  const submit = () => { if (valid) onDone(typed); };
  useBack(LAYER.setup, () => { if (scan) setScan(false); else onCancel(); });
  if (scan && perm?.granted) {
    return (
      <View style={s.fill}>
        <CameraView style={s.fill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={r => {
            const b = lireQr(r.data); if (done.current || !(b || isPixelUrl(r.data))) return;
            done.current = true; if (b) onBorne(b); else onDone(r.data);       // b: he has no network yet, and shows his own
          }} />
        <View style={s.scanHint}>
          <Text style={s.scanText}>Visez le QR code affiché par Pixel.</Text>
          <Pressable style={s.cancelScan} onPress={() => setScan(false)} accessibilityRole="button">
            <Text style={s.altText}>Annuler</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return (
    <View style={s.fill}>
      <ScrollView contentContainerStyle={s.setupPage} keyboardShouldPersistTaps="handled" bounces={false}>
        {!compact && <ScreenHeader title="Relier le téléphone au Pi" onBack={onCancel} />}
        <View style={s.setupBody}>
          <View style={[s.columns, stack && s.stack]}>
            <View style={[s.card, stack && s.stacked, compact && s.hidden]}>
              <Text style={s.heading} accessibilityRole="header">Avec le QR code</Text>
              <Text style={[s.hint, denied && s.warning]} accessibilityLiveRegion="polite">
                {denied ? 'Autorisez la caméra dans les réglages du téléphone ou saisissez l’adresse du Pi.'
                  : 'Sur le Pi, glissez vers la gauche sur le visage de Pixel pour afficher le QR code.'}
              </Text>
              <Pressable style={({ pressed }) => [s.btn, pressed && s.dim]} accessibilityRole="button"
                onPress={async () => { if (perm?.granted || (await askingCamera(ask)).granted) setScan(true); }}>
                <Text style={s.btnText}>Scanner le QR code</Text>
              </Pressable>
            </View>
            <View style={[s.card, stack && s.stacked, compact && s.typing]}>
              {!compact && <Text style={s.heading} accessibilityRole="header">Avec l’adresse du Pi</Text>}
              {!compact && <Text style={s.hint}>Ajoutez le code après ?t=</Text>}
              <TextInput style={[s.input, compact && s.grow, focused && s.focus]} value={typed} onChangeText={setTyped}
                accessibilityLabel="Adresse complète du Pi avec le code" autoCapitalize="none" autoCorrect={false}
                autoComplete="off" importantForAutofill="no" keyboardType="url" disableFullscreenUI
                onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} returnKeyType="go" onSubmitEditing={submit} />
              <Pressable style={({ pressed }) => [s.btn, s.alt, (!valid || pressed) && s.dim]} disabled={!valid}
                accessibilityRole="button" accessibilityState={{ disabled: !valid }} onPress={submit}>
                <Text style={s.altText}>Relier au Pi</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/* the Pi's page, full screen; when it does not answer, Linked.tsx shows the phone's own Pixel instead (never a dead end) */
function PixelPage({ url, link }: { url: string; link: PiLink }) {
  const web = useRef<WebView<object>>(null), canGoBack = useRef(false);   // <object>: its default <undefined> types every prop as never
  const [round, setRound] = useState(0);                          // a new round: the page loads again (its process was gone)
  const plugs = usePlugs('pi', web, round, url);                     // the native features (src/plugs.ts), the same on both pages
  const poche = usePoche();
  useBack(LAYER.page, () => {
    if (closeSheet(plugs.page)) return;                           // a panel open on it (Caractère, Photo, Exos): it closes
    if (!canGoBack.current) link.onMenu();                        // on Pixel's page: the app's menu
    else web.current?.goBack();
  });
  const onMessage = (e: WebViewMessageEvent) => {                 // the page says which mode is on, the Pixel de poche, whether the Pi answers, or that it has no access
    const m = sameOrigin(e.nativeEvent.url, url) ? parseMessage(e.nativeEvent.data) : null; if (!m) return;   // the Pi's own page only
    if (m.menu === true) link.onMenu();
    link.onMessage(m); plugs.message(m);
  };
  return (
    <WebView<object> key={round} ref={web} source={{ uri: url }} style={[s.web, poche.on && poche.bg ? { backgroundColor: poche.bg } : null]}
      originWhitelist={['*']} {...webProps}
      injectedJavaScriptBeforeContentLoaded={plugs.beforeLoad ? plugs.beforeLoad + '\ntrue;' : undefined}
      onMessage={onMessage} onNavigationStateChange={n => { canGoBack.current = n.canGoBack; }}
      onLoadStart={e => plugs.start(e.nativeEvent.url)}
      onLoad={() => { link.onLoaded(); plugs.ready(); }}
      onError={() => link.onDown('down')}
      onHttpError={e => { const c = e.nativeEvent.statusCode; if (c >= 400) link.onDown(c === 403 ? 'refus' : 'down'); }}   // 403: Pixel only answers the devices at home
      onRenderProcessGone={() => setRound(r => r + 1)} />
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  web: { flex: 1, backgroundColor: C.desk },
  setupPage: { flexGrow: 1 },
  setupBody: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  columns: { flexDirection: 'row', width: '100%', maxWidth: 760, gap: 14 },
  stack: { flexDirection: 'column' },
  card: { ...frame, flex: 1, padding: 12, gap: 8 },
  stacked: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  typing: { flexDirection: 'row', alignItems: 'center', padding: 6 },
  hidden: { display: 'none' },
  heading: { ...pixelText, color: C.blue, fontSize: 25 },
  hint: { ...pixelText, flexGrow: 1, color: C.soft, fontSize: 20, lineHeight: 21 },
  warning: { color: C.amber },
  input: { ...pixelText, ...inputFrame, minHeight: 48, color: C.plastic, fontSize: 21, paddingHorizontal: 10, paddingVertical: 6 },
  grow: { flex: 1 },
  focus: { borderColor: C.green },
  btn: { ...primary, minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
  btnText: { ...pixelText, color: C.desk, fontSize: 22, textAlign: 'center' },
  alt: { ...control },
  altText: { ...pixelText, color: C.green, fontSize: 22, textAlign: 'center' },
  dim: { opacity: 0.52 },
  scanHint: { position: 'absolute', left: 16, right: 16, bottom: 14, flexDirection: 'row', alignItems: 'center',
    ...frame, gap: 12, paddingLeft: 18, paddingRight: 8, paddingVertical: 8 },
  scanText: { ...pixelText, flex: 1, color: C.plastic, fontSize: 20, lineHeight: 22 },
  cancelScan: { ...control, minHeight: 48, paddingHorizontal: 18, justifyContent: 'center' },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: C.desk },
});
