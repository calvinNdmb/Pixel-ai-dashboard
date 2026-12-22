import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import PixelNative from '../modules/pixel-native';
import { LAYER, useBack } from './back';
import { ScreenHeader } from './ScreenHeader';
import { C, control, inputFrame, panel, pixelText, primary } from './theme';

// java.util.Calendar uses 1 for Sunday. A single alarm has no days.
const DAYS = [
  [2, 'Lundi'], [3, 'Mardi'], [4, 'Mercredi'], [5, 'Jeudi'],
  [6, 'Vendredi'], [7, 'Samedi'], [1, 'Dimanche'],
] as const;
const pad = (n: number) => String(n).padStart(2, '0');
const time = (d: Date) => pad(d.getHours()) + ':' + pad(d.getMinutes());

async function readAlarm(): Promise<Date | null | undefined> {
  if (!PixelNative?.nextAlarmAt) return undefined;
  try {
    const ms = await PixelNative.nextAlarmAt();
    if (!ms || ms <= Date.now()) return null;
    const alarm = new Date(ms);
    return Number.isFinite(alarm.getTime()) ? alarm : undefined;
  } catch {
    return undefined;
  }
}

// The face gets the next time reported by Android, never the draft or another app's alarm details.
export async function getNextAlarm(): Promise<string> {
  const next = await readAlarm();
  return next ? time(next) : '';
}

function recurrence(days: number[]) {
  if (!days.length) return 'Une seule fois';
  if (days.length === 7) return 'Tous les jours';
  if (days.length === 5 && days.every(day => day >= 2 && day <= 6)) return 'Du lundi au vendredi';
  if (days.length === 2 && days.includes(1) && days.includes(7)) return 'Chaque week-end';
  return DAYS.filter(([day]) => days.includes(day)).map(([, name]) => name).join(', ');
}

export function Reveil({ onClose }: { onClose(): void }) {
  useBack(LAYER.notifs, onClose);
  const { width, height, fontScale } = useWindowDimensions();
  const compact = width < 790 || height < 360 || fontScale > 1.15;
  const stacked = width < 510;
  const minutes = useRef<ComponentRef<typeof TextInput>>(null);
  const [next, setNext] = useState<Date | null>();
  const [hh, setHh] = useState('07');
  const [mm, setMm] = useState('00');
  const [days, setDays] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const valid = /^([01]?[0-9]|2[0-3])$/.test(hh) && /^[0-5]?[0-9]$/.test(mm);
  const summary = recurrence(days);
  const repeat = summary.includes(',') ? days.length + ' jours par semaine' : summary;
  const upcoming = next ? next.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + time(next)
    : next === null ? 'Aucun réveil annoncé' : 'À vérifier dans Horloge';

  useEffect(() => {
    let request = 0;
    const refresh = async () => {
      const current = ++request;
      const alarm = await readAlarm();
      if (request === current) setNext(alarm);
    };
    refresh();
    const sub = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    const timer = setInterval(() => { if (AppState.currentState === 'active') refresh(); }, 30000);
    return () => { ++request; sub.remove(); clearInterval(timer); };
  }, []);

  const open = async (create: boolean) => {
    setBusy(true);
    setError('');
    try {
      const opened = create ? await PixelNative?.setAlarm(Number(hh), Number(mm), days) : await PixelNative?.showAlarms();
      if (!opened) setError('Je n’ai pas pu ouvrir Horloge. Vérifie ton réveil directement dans cette appli.');
    } catch {
      setError('Horloge est indisponible. Vérifie ton réveil sur le téléphone.');
    } finally { setBusy(false); }
  };
  const confirm = () => {
    if (!valid || busy) return;
    Keyboard.dismiss();
    // Some Clock apps create the alarm immediately, even when EXTRA_SKIP_UI is false.
    Alert.alert('Créer un réveil à ' + pad(Number(hh)) + ' h ' + pad(Number(mm)) + ' ?', summary + '. Vérifie les réglages dans Horloge. Le téléphone sonne même si Pixel est fermé.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Créer', onPress: () => open(true) },
    ]);
  };

  return (
    <View style={s.fill}>
      <ScreenHeader title="Réveil du téléphone" onBack={onClose} />
      <ScrollView style={s.fill} contentContainerStyle={[s.pad, compact && s.compactPad]} keyboardShouldPersistTaps="handled">
        <View style={[s.columns, compact && s.tight, stacked && s.stack]}>
          <View style={[s.card, !stacked && s.left, compact && s.compactCard]}>
            <View style={s.heading}>
              {(!compact || (width >= 560 && fontScale <= 1.05)) &&
                <Image source={require('../assets/menu/alarm.png')} accessible={false} resizeMode="contain" style={compact ? s.iconSmall : s.icon} />}
              <Text style={[s.section, compact && s.smallTitle]} accessibilityRole="header">Heure du réveil</Text>
            </View>
            <View style={s.clock}>
              <TextInput value={hh} onChangeText={setHh} onBlur={() => { if (hh.length === 1) setHh(hh.padStart(2, '0')); }}
                style={[s.digit, compact && s.compactDigit]} maxLength={2} keyboardType="number-pad" selectTextOnFocus
                disableFullscreenUI returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => minutes.current?.focus()}
                placeholder="hh" placeholderTextColor={C.soft} selectionColor={C.blue} accessibilityLabel="Heures de 0 à 23" />
              <Text style={[s.colon, compact && s.compactColon]}>:</Text>
              <TextInput ref={minutes} value={mm} onChangeText={setMm} onBlur={() => { if (mm.length === 1) setMm(mm.padStart(2, '0')); }}
                style={[s.digit, compact && s.compactDigit]} maxLength={2} keyboardType="number-pad" selectTextOnFocus
                disableFullscreenUI returnKeyType="done" placeholder="mm" placeholderTextColor={C.soft} selectionColor={C.blue}
                accessibilityLabel="Minutes de 0 à 59" />
            </View>
            {!valid ? <Text style={s.error} accessibilityRole="alert">Choisis une heure entre 00 h 00 et 23 h 59.</Text> : null}
            <View style={s.upcoming}>
              <Text style={[s.hint, compact && s.smallHint]} accessibilityLiveRegion="polite">
                {next ? 'Prochain · ' : ''}{upcoming}
              </Text>
              <Pressable onPress={() => open(false)} disabled={busy} style={({ pressed }) => [s.open, pressed && s.pressed]}
                accessibilityRole="button" accessibilityLabel="Mes réveils dans Horloge">
                <Text style={s.link}>{compact ? 'Ouvrir Horloge' : 'Mes réveils dans Horloge'}</Text>
              </Pressable>
            </View>
          </View>
          <View style={[s.card, !stacked && s.right, compact && s.compactCard]}>
            <View style={s.repeat}>
              <Text style={[s.section, compact && s.smallTitle]} accessibilityRole="header">Répéter</Text>
              <Text style={[s.hint, compact && s.smallHint]} accessibilityLiveRegion="polite">{repeat}</Text>
            </View>
            <View style={s.days}>
              {DAYS.map(([day, name]) => {
                const checked = days.includes(day);
                return (
                  <Pressable key={day} accessibilityLabel={name} accessibilityRole="checkbox" accessibilityState={{ checked }}
                    style={({ pressed }) => [s.day, (width < 790 || fontScale > 1.15) && s.splitDays, checked && s.selected, pressed && s.pressed]}
                    onPress={() => setDays(old => old.includes(day) ? old.filter(d => d !== day) : [...old, day])}>
                    <Text style={[s.label, checked && s.ink]}>{name.slice(0, 3)}</Text>
                  </Pressable>
                );
              })}
            </View>
            {!compact ? <Text style={s.hint}>Le téléphone sonne même si Pixel est fermé.</Text> : null}
            <Pressable onPress={confirm} disabled={!valid || busy} accessibilityRole="button" accessibilityState={{ disabled: !valid || busy }}
              style={({ pressed }) => [s.create, (!valid || busy) && s.disabled, pressed && s.pressed]}>
              <Text style={[s.label, s.ink]}>Créer le réveil</Text>
            </Pressable>
            {error ? <Text style={s.error} accessibilityRole="alert">{error}</Text> : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  pad: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  compactPad: { paddingHorizontal: 12, paddingVertical: 6 },
  columns: { flexDirection: 'row', width: '100%', maxWidth: 1000, alignSelf: 'center', gap: 16 },
  tight: { gap: 10 },
  stack: { flexDirection: 'column' },
  card: { ...panel, padding: 16, gap: 12, justifyContent: 'space-between' },
  left: { flexGrow: 2, flexBasis: 0 },
  right: { flexGrow: 3, flexBasis: 0 },
  compactCard: { padding: 8, gap: 7 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 45, height: 43 },
  iconSmall: { width: 36, height: 34 },
  section: { ...pixelText, color: C.green, fontSize: 26, textTransform: 'uppercase', flexShrink: 1 },
  smallTitle: { fontSize: 22 },
  clock: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  digit: { ...inputFrame, ...pixelText, textAlign: 'center', color: C.amber, fontSize: 72,
    flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0,
    minHeight: 86, maxWidth: 134, paddingVertical: 2, paddingHorizontal: 2 },
  compactDigit: { minHeight: 60, fontSize: 48 },
  colon: { ...pixelText, fontSize: 52, color: C.amber },
  compactColon: { fontSize: 36 },
  upcoming: { gap: 5 },
  hint: { ...pixelText, color: C.soft, fontSize: 20, lineHeight: 22 },
  smallHint: { fontSize: 18, lineHeight: 19 },
  open: { ...control, minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  link: { ...pixelText, fontSize: 22, color: C.blue, textAlign: 'center' },
  repeat: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'space-between' },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  day: { ...control, flexBasis: 48, flexGrow: 1, minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  splitDays: { flexBasis: '21%' },
  selected: { ...primary },
  label: { ...pixelText, fontSize: 24, color: C.plastic, textAlign: 'center' },
  ink: { color: C.desk },
  create: { ...primary, minHeight: 48, alignItems: 'center', justifyContent: 'center', padding: 7 },
  error: { ...pixelText, color: C.amber, fontSize: 19 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
});
