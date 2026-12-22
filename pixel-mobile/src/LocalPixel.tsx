/* Pixel sans Pi: Pixel on the phone itself, with no Raspberry Pi and no network. The page is pixel-app's « Cartes » page
   built into one offline file at build time (npm run bundle:web: assets/pixel-local.html, see
   pixel-app/tools/build_cartes_bundle.py; the former page, assets/pixel-ancien.html, build_app_bundle.py). expo-asset copies it from the APK into the app's cache directory and the WebView
   opens it there, as a file:// page (allowFileAccess). Its localStorage is kept by the WebView between launches; the app
   also keeps his state in its own files (localStore.ts) and gives it back before the page starts, with the last snapshot
   of his Pi: window.PIXEL_LOCAL_STATE, read by pixel-app/web/local.js. The native features (plugs.ts) work here as on the
   Pi's page: Pixel de poche with the phone's senses, the screen kept on, and the phone's notifications when no Pi is linked. */
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Asset } from 'expo-asset';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { LAYER, useBack } from './back';
import { readLocal, saveState } from './localStore';
import { closeSheet } from './plugs';
import { usePoche } from './poche';
import { C, pixelText, primary, control } from './theme';
import { fromFile, parseMessage, usePlugs, webProps } from './webBridge';

// metro.config.js: a page that says how to build them when they are missing
const CARTES: number = require('../assets/pixel-local.html');   // the « Cartes » page
const ANCIEN: number = require('../assets/pixel-ancien.html');  // the former page (« L’ancien Pixel », in the menu)

export type LocalHandle = { ping(): void };
type Props = {
  ref?: Ref<LocalHandle>;
  ancien?: boolean;                                     // the former page; App.tsx gives it its own key
  under?: boolean;                                      // a banner is shown above it (Linked.tsx)
  onMenu(): void;                                       // the back button (or "Pixel sur ce téléphone ⋯" on the page): the app's menu
  onIdle?(idle: number, busy: boolean): void;           // the answer to ping(): how long nobody has touched him, a timer running here
};

/* given back to the page before it starts, and again once it has loaded (the first may come too late, on Android:
   react-native-webview's docs say so); local.js keeps the newest of what it has */
const restoreScript = (given: object) =>
  `window.PIXEL_LOCAL_STATE = ${JSON.stringify(given)}; if (window.PixelLocal) window.PixelLocal.restore(window.PIXEL_LOCAL_STATE);`;

export function LocalPixel({ ref, ancien, under, onMenu, onIdle }: Props) {
  const web = useRef<WebView<object>>(null);
  const [page, setPage] = useState<{ uri: string; boot: string } | null>(null);
  const [broken, setBroken] = useState(false);
  const [round, setRound] = useState(0);                // a new round: the page loads again (its process was killed)
  const plugs = usePlugs('phone', web, round, undefined, under);
  const poche = usePoche();
  useEffect(() => {
    let alive = true;
    (async () => {
      const [[asset], given] = await Promise.all([Asset.loadAsync(ancien ? ANCIEN : CARTES), readLocal()]);
      if (!asset.localUri) throw new Error('no local copy of the page');
      if (alive) setPage({ uri: asset.localUri, boot: restoreScript(given) });
    })().catch(() => { if (alive) setBroken(true); });
    return () => { alive = false; };
  }, [round, ancien]);
  useImperativeHandle(ref, () => ({ ping: () => plugs.page.inject('window.PixelLocal && window.PixelLocal.ping();') }), [plugs]);
  useBack(LAYER.page, () => { if (!closeSheet(plugs.page)) onMenu(); });   // an open panel closes; no history here: then the menu
  const onMessage = (e: WebViewMessageEvent) => {
    const m = page && fromFile(e.nativeEvent.url) ? parseMessage(e.nativeEvent.data) : null; if (!m) return;   // his own page only
    if (m.local_save !== undefined) saveState(m.local_save);
    if (m.menu === true) onMenu();
    if (typeof m.local_idle === 'number') onIdle?.(m.local_idle, m.busy === true);
    plugs.message(m);
  };
  if (broken) {                                         // his page could not be copied out of the app (a phone full…): try again, or the menu
    return (
      <View style={[s.fill, s.center]}>
        <Text style={s.face}>:(</Text>
        <Text style={s.text}>Pixel n’a pas pu s’installer sur ce téléphone. Libère un peu de place, puis réessaie.</Text>
        <Pressable style={s.btn} onPress={() => { setBroken(false); setRound(r => r + 1); }} accessibilityRole="button"><Text style={s.btnText}>Réessayer</Text></Pressable>
        <Pressable style={s.btnGhost} onPress={onMenu} accessibilityRole="button"><Text style={s.btnGhostText}>Menu</Text></Pressable>
        {__DEV__ ? <Text style={s.small}>Développement : npm run bundle:web, dans pixel-mobile, puis relance Metro.</Text> : null}
      </View>
    );
  }
  if (!page) return <ActivityIndicator style={s.fill} color={C.green} />;
  return (
    <WebView<object> key={round} ref={web} source={{ uri: page.uri }} style={[s.fill, poche.on && poche.bg ? { backgroundColor: poche.bg } : null]} {...webProps}
      originWhitelist={['file://*']} allowFileAccess
      injectedJavaScriptBeforeContentLoaded={page.boot + '\n' + plugs.beforeLoad + '\ntrue;'}
      onMessage={onMessage} onLoadStart={e => plugs.start(e.nativeEvent.url)}
      onLoadEnd={() => { plugs.page.inject(page.boot); plugs.ready(); }}
      onRenderProcessGone={() => setRound(r => r + 1)} />
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  center: { alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  face: { ...pixelText, color: C.green, fontSize: 52 },
  text: { ...pixelText, color: C.plastic, fontSize: 21, lineHeight: 23, textAlign: 'center' },
  small: { ...pixelText, color: C.ink, fontSize: 18, textAlign: 'center' },
  btn: { ...primary, minHeight: 48, paddingHorizontal: 22, paddingVertical: 12 },
  btnText: { ...pixelText, color: C.desk, fontSize: 21 },
  btnGhost: { ...control, minHeight: 48, paddingHorizontal: 18, paddingVertical: 9 },
  btnGhostText: { ...pixelText, color: C.plastic, fontSize: 19 },
});
