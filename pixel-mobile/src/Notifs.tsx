/* The phone's notifications for Pixel (off by default): Android's permission, the apps to follow, the title or not, a test.
   The listener itself is native (modules/pixel-native, NotificationRelay). A Pi linked: it sends them to him, also with the
   app closed. No Pi: they stay on the phone, and only the phone's own Pixel sees them, while the app is open (plugs.ts).
   Linking a Pi switches them off: sending them out to him is a choice of its own (PixelNativeModule setPixel). */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, FlatList, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { notifications as PixelNative, type NotifSettings, type PhoneApp } from '../modules/pixel-native';
import { LAYER, useBack } from './back';
import { ScreenHeader } from './ScreenHeader';
import { C, control, inputFrame, NARROW, panel, pixelText, primary } from './theme';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

type Props = { linked: boolean; onClose(): void; onLocalTest(title: boolean): void };   // linked: a Pi; onLocalTest: no Pi, a test on the phone's Pixel

export function Notifs({ linked, onClose, onLocalTest }: Props) {
  const [st, setSt] = useState<NotifSettings | null>(null);
  const [apps, setApps] = useState<PhoneApp[] | null>(null);
  const [find, setFind] = useState('');
  const [short, setShort] = useState(false);
  const [focused, setFocused] = useState(false);
  const typing = short && focused;
  const stack = useWindowDimensions().width < NARROW;
  const [test, setTest] = useState<{ busy?: boolean; ok?: boolean; message?: string }>({});
  const refresh = useCallback(() => { PixelNative?.getNotif().then(setSt, () => {}); }, []);
  useEffect(() => {
    if (!PixelNative) return;
    PixelNative.getNotif().then(n => {
      setSt(n);
      const picked = new Set(n.apps.map(a => a.pkg));
      PixelNative?.listApps().then(list => setApps([...list.filter(a => picked.has(a.pkg)), ...list.filter(a => !picked.has(a.pkg))]), () => setApps([]));
    }, () => {});
    const sub = AppState.addEventListener('change', a => { if (a === 'active') refresh(); });   // back from Android's settings
    return () => sub.remove();
  }, [refresh]);
  useBack(LAYER.notifs, onClose);
  const shown = useMemo(() => (apps || []).filter(a => !find.trim() || norm(a.label).includes(norm(find.trim()))), [apps, find]);

  if (!PixelNative) {
    return (
      <View style={s.fill}>
        <ScreenHeader title="Notifications" onBack={onClose} />
        <View style={s.empty}><Text style={s.note}>Cette version de Pixel ne lit pas les notifications.</Text></View>
      </View>
    );
  }
  const N = PixelNative;
  const picked = new Map((st?.apps || []).map(a => [a.pkg, a.label]));
  const setOn = (on: boolean) => {
    if (!st) return;
    setSt({ ...st, on }); N.setNotifOn(on).catch(() => {});
    if (on && !st.access) N.openNotifAccess().catch(() => {});
  };
  const setTitle = (title: boolean) => { if (st) { setSt({ ...st, title }); N.setNotifTitle(title).catch(() => {}); } };
  const toggle = (a: PhoneApp) => {
    if (!st) return;
    const next = new Map(picked);
    if (next.has(a.pkg)) next.delete(a.pkg); else next.set(a.pkg, a.label);
    setSt({ ...st, apps: [...next].map(([pkg, label]) => ({ pkg, label })) });
    N.setNotifApps(Object.fromEntries(next)).catch(() => {});
  };
  const sendTest = () => {
    if (!linked) { onLocalTest(!!st?.title); return; }           // the settings close, and the phone's Pixel gets it
    setTest({ busy: true });
    N.sendTest().then(r => setTest(r), () => setTest({ ok: false, message: 'Ça n’a pas marché.' }));
  };

  return (
    <View style={s.fill} onLayout={e => setShort(e.nativeEvent.layout.height < 210)}>
      {!typing ? <ScreenHeader title="Notifications" onBack={onClose} /> : null}
      <View style={[s.columns, stack && s.stack, typing && s.tight]}>
        {!typing ? (
          <ScrollView style={s.settings} contentContainerStyle={s.list} keyboardShouldPersistTaps="handled">
            <Line label={linked ? 'Envoyer au Pi' : 'Afficher sur Pixel'} value={!!st?.on} onChange={setOn}
              sub={linked ? 'Si vous activez cette option, le Pi reçoit les alertes choisies, même quand l’appli est fermée.'
                : 'Si vous activez cette option, Pixel réagit quand l’appli est ouverte. Rien ne quitte le téléphone.'} />
            <Line label={linked ? 'Envoyer le titre' : 'Afficher le titre'} value={!!st?.title} onChange={setTitle}
              sub="Le titre peut révéler le nom de l’expéditeur. Sans titre, seul le nom de l’appli apparaît." />
            {st && !st.access ? (
              <View style={s.notice}>
                <Text style={s.warning}>Android doit autoriser la lecture des notifications.</Text>
                <Pressable style={({ pressed }) => [s.open, pressed && s.dim]}
                  onPress={() => N.openNotifAccess().catch(() => {})} accessibilityRole="button">
                  <Text style={s.cta}>Réglages Android</Text>
                </Pressable>
                <Text style={s.note}>Si Android restreint cet accès, laissez les notifications désactivées. Les exercices et le partage restent disponibles.</Text>
              </View>
            ) : st ? <Text style={s.ok}>Accès Android autorisé</Text> : null}
            <Pressable style={({ pressed }) => [s.test, (test.busy || pressed) && s.dim]} disabled={test.busy}
              onPress={sendTest} accessibilityRole="button">
              <Text style={s.label}>{test.busy ? 'Envoi…' : linked ? 'Tester sur le Pi' : 'Essayer sur Pixel'}</Text>
            </Pressable>
            {test.message ? <Text style={test.ok ? s.ok : s.warning} accessibilityLiveRegion="polite">{test.message}</Text> : null}
            <Text style={s.note}>Pixel ignore le texte des messages, les applis non cochées, les alertes silencieuses ou permanentes et les mises à jour. Une alerte maximum par appli toutes les 20 secondes.</Text>
            {!linked ? <Text style={s.note}>Relier un Pi désactive cette option. Vous pourrez ensuite choisir de lui envoyer les alertes.</Text> : null}
          </ScrollView>
        ) : null}
        <View style={[s.apps, typing && s.tight]}>
          {!typing ? <Text style={s.section} accessibilityRole="header">Applis cochées ({picked.size})</Text> : null}
          <View style={s.search}>
            <TextInput style={[s.input, focused && s.focus]} value={find} onChangeText={setFind}
              onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} autoCorrect={false} autoCapitalize="none"
              disableFullscreenUI returnKeyType="done" onSubmitEditing={Keyboard.dismiss}
              placeholder="Chercher une appli" placeholderTextColor={C.ink} accessibilityLabel="Chercher une appli" />
            {typing ? <Pressable style={s.finish} onPress={Keyboard.dismiss} accessibilityRole="button">
              <Text style={s.cta}>OK</Text>
            </Pressable> : null}
          </View>
          <FlatList style={s.grow} data={shown} keyExtractor={app => app.pkg} keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={s.note}>{apps === null ? 'Lecture des applis…' : 'Aucune appli trouvée.'}</Text>}
            renderItem={({ item }) => {
              const on = picked.has(item.pkg);
              return (
                <Pressable style={({ pressed }) => [s.row, pressed && s.dim]} onPress={() => toggle(item)}
                  accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                  <View style={s.check}>{on ? <View style={s.mark} /> : null}</View>
                  <Text style={[s.appName, on && s.selected]} numberOfLines={2}>{item.label}</Text>
                </Pressable>
              );
            }} />
        </View>
      </View>
    </View>
  );
}

function Line({ label, sub, value, onChange }: { label: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable style={({ pressed }) => [s.line, pressed && s.dim]} onPress={() => onChange(!value)}
      accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={s.lineTitle}>
        <Text style={s.label}>{label}</Text>
        <View style={[s.status, value && s.on]}>
          <Text style={[s.state, value && s.active]}>{value ? 'OUI' : 'NON'}</Text>
        </View>
      </View>
      <Text style={s.note}>{sub}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  grow: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  columns: { flex: 1, flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingVertical: 8, maxWidth: 960, width: '100%', alignSelf: 'center' },
  stack: { flexDirection: 'column' },
  settings: { flex: 1.1 },
  list: { gap: 9, paddingBottom: 8 },
  line: { ...control, padding: 10, gap: 4 },
  lineTitle: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'space-between' },
  label: { ...pixelText, color: C.plastic, fontSize: 23, flexShrink: 1 },
  note: { ...pixelText, color: C.soft, fontSize: 18, lineHeight: 19 },
  status: { ...inputFrame, minWidth: 46, minHeight: 28, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: C.green },
  state: { ...pixelText, color: C.soft, fontSize: 20 },
  active: { color: C.desk },
  notice: { ...panel, gap: 8, padding: 10 },
  warning: { ...pixelText, color: C.amber, fontSize: 19 },
  ok: { ...pixelText, color: C.green, fontSize: 19 },
  open: { ...primary, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  test: { ...control, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  cta: { ...pixelText, color: C.desk, fontSize: 22 },
  apps: { ...panel, flex: 1, padding: 10, gap: 6 },
  section: { ...pixelText, color: C.green, fontSize: 22, textTransform: 'uppercase' },
  search: { flexDirection: 'row', gap: 8 },
  input: { ...inputFrame, ...pixelText, flex: 1, minHeight: 48, paddingVertical: 6, paddingHorizontal: 8, color: C.plastic, fontSize: 21 },
  focus: { borderColor: C.green },
  finish: { ...primary, minHeight: 48, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  tight: { paddingVertical: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 4 },
  appName: { ...pixelText, flex: 1, color: C.plastic, fontSize: 22 },
  check: { ...inputFrame, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 12, height: 12, backgroundColor: C.green },
  selected: { color: C.green },
  dim: { opacity: 0.6 },
});
