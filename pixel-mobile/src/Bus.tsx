import * as SecureStore from 'expo-secure-store';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Image, Keyboard, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { BUS_KEY, LIVE_KEY, saved } from './appData';
import { LAYER, useBack } from './back';
import { clock, decodeStop, type Departure, type LiveStop } from './busDirect';
import { BusLive } from './BusLive';
import { type BusSchedule, decodeBus, mapsTransitUrl, nextBus, parseBusTimes, ROUTE_LIMIT, SCHOOL_DAYS, TIME_LIMIT, withoutTimes } from './busTimes';
import { askAgain } from './cartesPlug';
import { nextDepartures, primMessage } from './prim';
import { ScreenHeader } from './ScreenHeader';
import { C, control, inputFrame, panel, pixelText, primary } from './theme';
import { DAYS } from './timetable';

const BUS = require('../assets/menu/bus.png');
type Layout = { compact: boolean; short: boolean; minimal: boolean; stack: boolean };


function Action({ label, press, main, remove }: { label: string; press(): void; main?: boolean; remove?: boolean }) {
  return (
    <Pressable onPress={press} accessibilityRole="button"
      style={({ pressed }) => [s.button, main && s.primary, pressed && s.dim]}>
      <Text style={[s.buttonText, main && s.ink, remove && s.danger]}>{label}</Text>
    </Pressable>
  );
}

type Save = (plan: BusSchedule | null) => void;

function RouteEditor({ plan, save, layout }: { plan: BusSchedule | null; save: Save; layout: Layout }) {
  const { compact, short, stack } = layout;
  const [focus, setFocus] = useState('');
  const [origin, setOrigin] = useState(plan?.origin ?? '');
  const [destination, setDestination] = useState(plan?.destination ?? '');
  const arrival = useRef<ComponentRef<typeof TextInput>>(null);
  const submit = () => {
    if (!mapsTransitUrl(origin, destination)) return Alert.alert('Choisis deux arrêts différents', 'Indique ton départ et ton arrivée.');
    Keyboard.dismiss();
    const next = withoutTimes(origin, destination);
    if (!plan?.times.length) return save(next);
    const keep = () => save({ ...plan, origin: next.origin, destination: next.destination });
    if (plan.origin === next.origin && plan.destination === next.destination) return keep();
    Alert.alert('Garder les horaires du matin ?', 'Ton trajet a changé. Vérifie que les heures sont toujours les bonnes.', [
      { text: 'Annuler', style: 'cancel' }, { text: 'Retirer les horaires', onPress: () => save(next) },
      { text: 'Les garder', onPress: keep },
    ]);
  };
  const remove = () => Alert.alert('Supprimer ce trajet ?', 'Le trajet et ses horaires seront effacés de ce téléphone.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: () => save(null) },
  ]);
  return (
    <View style={[s.editor, compact && s.tight]}>
      {!short && !stack ? (
        <View style={[s.poster, compact && s.posterSmall]}>
          <Text style={[s.caption, compact && s.label]}>MON TRAJET</Text>
          <Image source={BUS} accessible={false} resizeMode="contain" style={compact ? s.artSmall : s.art} />
          <View style={s.track}><View style={s.stop} /><View style={s.rail} /><View style={[s.stop, s.end]} /></View>
          <Text style={[s.note, s.centerText]}>Un arrêt et sa ville suffisent.</Text>
        </View>
      ) : null}
      <View style={[s.form, compact && s.formSmall, short && s.bare]}>
        <View style={[s.fields, compact && s.tight, short && s.inline]}>
          <View style={[s.field, short && s.flex]}>
            <View style={s.fieldName}><View style={s.stop} /><Text style={s.label}>Départ</Text></View>
            <TextInput value={origin} onChangeText={setOrigin} maxLength={ROUTE_LIMIT} disableFullscreenUI
              autoCorrect={false} autoCapitalize="words" placeholder="Arrêt et ville" accessibilityLabel="Départ, arrêt et ville"
              returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => arrival.current?.focus()}
              onFocus={() => setFocus('origin')} onBlur={() => setFocus('')}
              placeholderTextColor={C.soft} selectionColor={C.green} style={[s.input, compact && s.inputSmall, focus === 'origin' && s.focus]} />
          </View>
          <View style={[s.field, short && s.flex]}>
            <View style={s.fieldName}><View style={[s.stop, s.end]} /><Text style={s.label}>Arrivée</Text></View>
            <TextInput ref={arrival} value={destination} onChangeText={setDestination} maxLength={ROUTE_LIMIT} disableFullscreenUI
              autoCorrect={false} autoCapitalize="words" placeholder="Arrêt et ville" accessibilityLabel="Arrivée, arrêt et ville"
              returnKeyType="done" onSubmitEditing={submit} onFocus={() => setFocus('destination')} onBlur={() => setFocus('')}
              placeholderTextColor={C.soft} selectionColor={C.green} style={[s.input, compact && s.inputSmall, focus === 'destination' && s.focus]} />
          </View>
        </View>
        <View style={s.row}>
          {plan && !layout.minimal ? <Action label="Supprimer" remove press={remove} /> : null}
          <Action label="Enregistrer le trajet" main press={submit} />
        </View>
      </View>
    </View>
  );
}

function HoursEditor({ plan, save, layout }: { plan: BusSchedule; save: Save; layout: Layout }) {
  const { compact, short, stack } = layout;
  const [focus, setFocus] = useState('');
  const departures = useRef<ComponentRef<typeof TextInput>>(null);
  const [line, setLine] = useState(plan.line);
  const [hours, setHours] = useState(plan.times.join('  '));
  const [days, setDays] = useState(plan.days.length ? plan.days : SCHOOL_DAYS);
  const submit = () => {
    const times = parseBusTimes(hours);
    if (!times) return Alert.alert('Vérifie les heures', 'Sépare les départs par un espace, par exemple 7h15 7h40. Tu peux noter jusqu’à ' + TIME_LIMIT + ' horaires.');
    if (!days.length) return Alert.alert('Choisis au moins un jour');
    Keyboard.dismiss();
    save({ ...plan, line: line.trim(), times, days: [...days].sort() });
  };
  const remove = () => Alert.alert('Supprimer les horaires ?', 'Ton trajet restera enregistré.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: () => save(withoutTimes(plan.origin, plan.destination)) },
  ]);

  return (
    <View style={[s.form, compact && s.formSmall, short && s.bare]}>
      <View style={[s.row, stack && !short && s.stack]}>
        <View style={[s.field, (!stack || short) && s.flex]}>
          <Text style={s.label}>Ligne (facultatif)</Text>
          <TextInput value={line} onChangeText={setLine} maxLength={ROUTE_LIMIT} disableFullscreenUI
            autoCorrect={false} placeholder="Numéro ou nom" accessibilityLabel="Ligne (facultatif)"
            returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => departures.current?.focus()}
            onFocus={() => setFocus('line')} onBlur={() => setFocus('')}
            placeholderTextColor={C.soft} selectionColor={C.green} style={[s.input, compact && s.inputSmall, focus === 'line' && s.focus]} />
        </View>
        <View style={[s.field, (!stack || short) && s.flex]}>
          <Text style={s.label}>Horaires prévus</Text>
          <TextInput ref={departures} value={hours} onChangeText={setHours} maxLength={TIME_LIMIT * 8} disableFullscreenUI
            autoCorrect={false} autoCapitalize="none" placeholder="Ex. 7h15  7h40" accessibilityLabel="Heures de départ séparées par un espace"
            returnKeyType="done" onFocus={() => setFocus('hours')} onBlur={() => setFocus('')}
            placeholderTextColor={C.soft} selectionColor={C.green} style={[s.input, compact && s.inputSmall, focus === 'hours' && s.focus]} />
        </View>
      </View>
      {!layout.minimal ? <View style={s.fields}>
        {!compact ? <Text style={s.label}>Jours de passage</Text> : null}
        <View style={s.days}>
          {DAYS.map((day, i) => {
            const value = i + 1, checked = days.includes(value);
            return (
              <Pressable key={day} accessibilityRole="checkbox" accessibilityLabel={day} accessibilityState={{ checked }}
                style={({ pressed }) => [s.day, checked && s.selected, pressed && s.dim]}
                onPress={() => setDays(old => checked ? old.filter(d => d !== value) : [...old, value])}>
                <Text style={[s.label, checked && s.ink]}>{day.slice(0, 3)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View> : null}
      <View style={s.row}>
        {plan.times.length && !layout.minimal ? <Action label="Supprimer" remove press={remove} /> : null}
        <Action label="Enregistrer" main press={submit} />
      </View>
    </View>
  );
}

async function openMaps(plan: BusSchedule) {
  const url = mapsTransitUrl(plan.origin, plan.destination);
  if (!url) return;
  try { await Linking.openURL(url); }
  catch { Alert.alert('Ouverture impossible', 'Vérifie que Google Maps ou un navigateur est disponible.'); }
}

/* the next real buses at the chosen stop, asked for again every 45 seconds while this screen is open */
function Live({ stop, open, compact }: { stop: LiveStop; open(): void; compact: boolean }) {
  const [buses, setBuses] = useState<Departure[]>();
  const [problem, setProblem] = useState('');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let alive = true, busy = false, asked = 0;
    const tick = async () => {
      if (!alive || AppState.currentState !== 'active') return;
      setNow(Date.now());
      if (busy || Date.now() - asked < 45000) return;
      busy = true; asked = Date.now();
      try { const found = await nextDepartures(stop); if (alive) { setBuses(found); setProblem(''); } }
      catch (e) { if (alive) { setBuses(undefined); setProblem(primMessage(e)); } }
      finally { busy = false; if (alive) setNow(Date.now()); }
    };
    tick();
    const timer = setInterval(tick, 5000);
    return () => { alive = false; clearInterval(timer); };
  }, [stop]);
  const next = buses?.filter(b => b.at > now - 30000).slice(0, 3);
  return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityHint="Changer d’arrêt ou de ligne"
      style={({ pressed }) => [s.card, s.vertical, compact && s.small, pressed && s.dim]}>
      <View style={[s.row, s.center, s.wrap]}>
        <Text style={[s.label, s.shrink]}>En direct · {stop.code}</Text><Text style={s.change}>Modifier</Text>
      </View>
      <Text style={s.muted}>{stop.name ? stop.name + ' → ' : ''}{stop.toward}</Text>
      {problem ? <Text style={s.warning} accessibilityLiveRegion="polite">{problem}</Text>
        : !next ? <ActivityIndicator color={C.green} />
        : !next.length ? <Text style={s.note}>Pas de bus annoncé pour l’instant.</Text>
        : <View style={s.times}>
          {next.map((b, i) => {
            const left = Math.max(0, Math.floor((b.at - now) / 60000));
            return (
              <Text key={b.at + '|' + i} style={[s.chip, !i && !b.cancelled && s.active, b.cancelled && s.gone]}>
                {b.cancelled ? clock(b.aimed ?? b.at) + ' supprimé' : b.here || !left ? 'Maintenant' : left < 60 ? left + ' min' : clock(b.at)}
              </Text>
            );
          })}
        </View>}
    </Pressable>
  );
}

function Board({ plan, stop, edit, hours, direct, compact, stack }: {
  plan: BusSchedule; stop: LiveStop | null; edit(): void; hours(): void; direct(): void; compact: boolean; stack: boolean;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      const current = new Date();
      setNow(current);
      timer = setTimeout(refresh, 60000 - current.getTime() % 60000 + 50);
    };
    refresh();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
      else clearTimeout(timer);
    });
    return () => { clearTimeout(timer); sub.remove(); };
  }, []);
  const next = nextBus(plan, now);
  const days = plan.days.length === 7 ? 'Tous les jours'
    : plan.days.join() === SCHOOL_DAYS.join() ? 'Du lundi au vendredi'
    : plan.days.map(d => DAYS[d - 1].slice(0, 3)).join(' · ');
  return (
    <View style={[s.board, compact && s.tight]}>
      <View style={[s.row, s.center]}>
        <Image source={BUS} accessible={false} resizeMode="contain" style={compact ? s.busSmall : s.bus} />
        <Text style={[s.route, compact && s.label]} accessibilityRole="header">{plan.origin} → {plan.destination}</Text>
        <Action label="Modifier" press={edit} />
      </View>
      {stop ? <Live key={stop.stop + stop.line} stop={stop} open={direct} compact={compact} /> : null}
      {next ? <View style={[s.row, s.grow, compact && s.tight, stack && s.stack]}>
        <View style={[s.card, compact && s.small, stack && s.vertical]} accessibilityLiveRegion="polite">
          <Text style={s.label}>{plan.line ? 'Prochain · ' + plan.line : 'Prochain départ'}</Text>
          <View style={[s.row, s.center, s.wrap]}>
            <Text style={[s.clock, compact && s.smallClock]}>{next.time}</Text>
            <Text style={s.countdown}>{next.countdown}</Text>
          </View>
          <Text style={s.muted}>{next.label}</Text>
        </View>
        <Pressable onPress={hours} accessibilityRole="button" accessibilityHint="Modifier les horaires saisis"
          style={({ pressed }) => [s.card, compact && s.small, stack && s.vertical, pressed && s.dim]}>
          <View style={[s.row, s.center, s.wrap]}>
            <Text style={s.label}>Horaires prévus</Text><Text style={s.change}>Modifier</Text>
          </View>
          <Text style={s.muted}>{days}</Text>
          <View style={s.times}>
            {plan.times.map(time => (
              <Text key={time} style={[s.chip, time === next.time && s.active]}>{time}</Text>
            ))}
          </View>
          <Text style={s.muted}>Saisis à la main · hors ligne</Text>
        </Pressable>
      </View> : (
        <Pressable onPress={hours} accessibilityRole="button"
          style={({ pressed }) => [s.empty, compact && s.small, pressed && s.dim]}>
          <Text style={s.plus}>+</Text>
          <View style={s.flex}>
            <Text style={s.caption}>Ajouter les horaires du matin</Text>
            <Text style={s.note}>Retrouve tes prochains départs même sans Internet.</Text>
          </View>
        </Pressable>
      )}
      {!stop ? <View style={s.row}><Action label="Bus en direct (Île-de-France)" press={direct} /></View> : null}
      <View style={[s.row, s.center, stack && s.stack]}>
        <Text style={[s.muted, !stack && s.notice]}>Google reçoit les arrêts à l’ouverture de Maps.</Text>
        <View style={[s.row, stack ? s.wide : s.notice]}><Action label="Voir dans Google Maps" main press={() => openMaps(plan)} /></View>
      </View>
    </View>
  );
}

export function Bus({ onClose }: { onClose(): void }) {
  const screen = useWindowDimensions();
  const [size, setSize] = useState<{ width: number; height: number }>();
  const { width, height } = size ?? screen;
  const compact = width < 720 || height < 350 || screen.fontScale > 1.1;
  const short = height < 280;
  const layout = { compact, short, minimal: height < 200, stack: width < 510 };
  const [plan, setPlan] = useState<BusSchedule | null>();
  const [stop, setStop] = useState<LiveStop | null>(null);
  const [editing, setEditing] = useState<'route' | 'hours' | 'live'>();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);

  useEffect(() => {
    let alive = true;
    Promise.all([BUS_KEY, LIVE_KEY].map(k => SecureStore.getItemAsync(k))).then(([raw, chosen]) => {
      if (alive) { setPlan(decodeBus(raw)); setStop(decodeStop(chosen)); }
    }).catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, []);

  const back = () => {
    if (writing.current) return;
    if (editing) setEditing(undefined);
    else onClose();
  };
  useBack(LAYER.notifs, back);

  const save = async (value: BusSchedule | null) => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    try {
      if (value) await SecureStore.setItemAsync(BUS_KEY, JSON.stringify(value));
      else await SecureStore.deleteItemAsync(BUS_KEY);
      if (stop && value?.origin !== plan?.origin) {        // another departure: the stop of the old one would mislead
        await SecureStore.deleteItemAsync(LIVE_KEY);
        setStop(null);
      }
      saved();
      askAgain();
      setPlan(value);
      setEditing(undefined);
    } catch { Alert.alert('Modification impossible', 'Réessaie avant de quitter cet écran.'); }
    finally { writing.current = false; setBusy(false); }
  };

  const choose = async (value: LiveStop | null) => {
    try {
      if (value) await SecureStore.setItemAsync(LIVE_KEY, JSON.stringify(value));
      else await SecureStore.deleteItemAsync(LIVE_KEY);
      setStop(value);
      setEditing(undefined);
      askAgain();
    } catch { Alert.alert('Modification impossible', 'Réessaie avant de quitter cet écran.'); }
  };

  return (
    <View style={s.page} onLayout={({ nativeEvent: { layout: box } }) => {
      // Android can resize just the parent. Keep the same input tree mounted
      // while the keyboard opens, even if the window dimensions do not change.
      if (box.height && box.width) setSize({ height: box.height, width: box.width });
    }}>
      {height >= 250 || (plan && !editing) ? <ScreenHeader title={editing === 'hours' ? 'Horaires du matin' : editing === 'live' ? 'Bus en direct' : editing ? 'Modifier le trajet' : 'Bus du matin'} onBack={back} /> : null}
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={[s.pad, compact && s.padSmall, short && s.padKeyboard]}>
        {error ? <Text style={s.muted}>Lecture impossible. Ferme cet écran et réessaie.</Text>
          : plan === undefined ? <ActivityIndicator color={C.green} />
          : <View pointerEvents={busy ? 'none' : 'auto'} style={[s.grow, busy && s.dim]}>
            {!plan || editing === 'route' ? <RouteEditor key={plan ? 'edit' : 'new'} plan={plan} save={save} layout={layout} />
              : editing === 'hours' ? <HoursEditor plan={plan} save={save} layout={layout} />
              : editing === 'live' ? <BusLive plan={plan} stop={stop} choose={choose} compact={compact} />
              : <Board plan={plan} stop={stop} direct={() => setEditing('live')} compact={compact} stack={layout.stack} edit={() => setEditing('route')} hours={() => setEditing('hours')} />}
          </View>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 1040, alignSelf: 'center', backgroundColor: C.desk },
  pad: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 12 },
  padSmall: { paddingHorizontal: 12, paddingVertical: 5 },
  padKeyboard: { paddingHorizontal: 8, paddingVertical: 3 },
  grow: { flexGrow: 1 },
  row: { flexDirection: 'row', gap: 12 },
  stack: { flexDirection: 'column' },
  flex: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  vertical: { flexGrow: 0, flexBasis: 'auto' },
  shrink: { flexShrink: 1 },
  warning: { ...pixelText, color: C.amber, fontSize: 19, lineHeight: 20 },
  gone: { color: C.rose },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  wrap: { flexWrap: 'wrap', justifyContent: 'space-between', gap: 4 },
  button: { ...control, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  primary: { ...primary, flexGrow: 1, flexShrink: 1 },
  buttonText: { ...pixelText, fontSize: 24, color: C.green, textAlign: 'center' },
  label: { ...pixelText, fontSize: 22, color: C.plastic },
  caption: { ...pixelText, fontSize: 26, color: C.green },
  muted: { ...pixelText, color: C.soft, fontSize: 18, lineHeight: 19 },
  note: { ...pixelText, color: C.soft, fontSize: 20 },
  ink: { color: C.desk },
  danger: { color: C.rose },
  dim: { opacity: 0.75 },
  editor: { flexGrow: 1, flexDirection: 'row', gap: 14 },
  poster: { ...panel, width: '28%', paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', gap: 16 },
  posterSmall: { gap: 8, paddingHorizontal: 6 },
  art: { width: 126, height: 112 },
  artSmall: { width: 90, height: 80 },
  track: { flexDirection: 'row', alignItems: 'center', width: '75%' },
  stop: { width: 11, height: 11, backgroundColor: C.green },
  rail: { flex: 1, height: 3, backgroundColor: C.edge },
  end: { backgroundColor: C.amber },
  form: { ...panel, flexGrow: 1, flexShrink: 1, minWidth: 0, padding: 18, gap: 16, justifyContent: 'space-evenly' },
  formSmall: { padding: 8, gap: 6 },
  bare: { backgroundColor: C.desk, padding: 0, borderWidth: 0, justifyContent: 'flex-start' },
  fields: { gap: 12 },
  inline: { flexDirection: 'row' },
  field: { gap: 3, minWidth: 0 },
  fieldName: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { ...inputFrame, ...pixelText, fontSize: 24, color: C.plastic, minHeight: 56, paddingHorizontal: 12, paddingVertical: 0 },
  inputSmall: { minHeight: 48 },
  focus: { borderColor: C.green, borderBottomColor: C.green, borderTopColor: C.green },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  day: { ...control, flexGrow: 1, flexBasis: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  selected: { ...primary },
  board: { flexGrow: 1, gap: 12 },
  bus: { width: 63, height: 56 },
  busSmall: { width: 48, height: 44 },
  route: { ...pixelText, flex: 1, color: C.plastic, fontSize: 26 },
  card: { ...panel, flexGrow: 1, flexBasis: 0, minWidth: 0, padding: 14, gap: 7, justifyContent: 'center' },
  schedule: { ...control, minHeight: 48 },
  small: { paddingVertical: 5, paddingHorizontal: 9, gap: 3 },
  empty: { ...control, flexDirection: 'row', alignItems: 'center', flexGrow: 1, padding: 18, gap: 14, minHeight: 64 },
  plus: { ...pixelText, fontSize: 54, width: 48, color: C.green, textAlign: 'center' },
  change: { ...pixelText, color: C.blue, fontSize: 21 },
  clock: { ...pixelText, color: C.green, fontSize: 78, lineHeight: 76 },
  smallClock: { fontSize: 58, lineHeight: 56 },
  countdown: { ...pixelText, color: C.amber, fontSize: 24 },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  chip: { ...pixelText, color: C.plastic, backgroundColor: C.desk, paddingVertical: 2, paddingHorizontal: 8, fontSize: 22 },
  active: { color: C.desk, backgroundColor: C.green },
  notice: { flex: 1 },
  wide: { alignSelf: 'stretch' },      // in a row, a main button grows in width; straight in a column it filled the screen
  tight: { gap: 6 },
});
