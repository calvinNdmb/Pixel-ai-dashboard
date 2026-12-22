/* « Bus en direct »: the free key of Île-de-France Mobilités (prim.ts), then the stop, then the line and its direction. */
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { LiveStop, Place } from './busDirect';
import type { BusSchedule } from './busTimes';
import { checkPrimKey, findLines, findStops, forgetPrimKey, looksLikePrimKey, primMessage, readPrimKey, savePrimKey } from './prim';
import { C, control, inputFrame, panel, pixelText, primary } from './theme';

function Field({ value, change, label, hint, action, ready, submit, secret }: {
  value: string; change(v: string): void; label: string; hint: string; action: string; ready: boolean; submit(): void; secret?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.row}>
      <TextInput value={value} onChangeText={change} placeholder={hint} placeholderTextColor={C.soft} accessibilityLabel={label}
        style={[s.input, focused && s.focus]} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} maxLength={160}
        autoCapitalize={secret ? 'none' : 'words'} autoCorrect={false} autoComplete="off" importantForAutofill="no" secureTextEntry={secret}
        disableFullscreenUI returnKeyType={secret ? 'done' : 'search'} onSubmitEditing={() => { if (ready) submit(); }} />
      <Pressable onPress={submit} disabled={!ready} accessibilityRole="button" accessibilityState={{ disabled: !ready }}
        style={({ pressed }) => [s.main, (!ready || pressed) && s.dim]}>
        <Text style={s.mainText}>{action}</Text>
      </Pressable>
    </View>
  );
}

function Choice({ title, note = '', busy, press }: { title: string; note?: string; busy: boolean; press(): void }) {
  return (
    <Pressable onPress={press} disabled={busy} accessibilityRole="button" style={({ pressed }) => [s.item, (pressed || busy) && s.dim]}>
      <Text style={s.title}>{title}</Text>
      {note ? <Text style={s.note}>{note}</Text> : null}
    </Pressable>
  );
}

export function BusLive({ plan, stop, choose, compact }: {
  plan: BusSchedule; stop: LiveStop | null; choose(v: LiveStop | null): void; compact: boolean;
}) {
  const [hasKey, setHasKey] = useState<boolean>();
  const [typed, setTyped] = useState('');
  const [word, setWord] = useState(plan.origin);
  const [places, setPlaces] = useState<Place[]>();
  const [lines, setLines] = useState<LiveStop[]>();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    readPrimKey().then(key => { if (alive.current) setHasKey(!!key); });
    return () => { alive.current = false; };
  }, []);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(true); setProblem('');
    try { await work(); }
    catch (e) { if (alive.current) setProblem(primMessage(e)); }
    finally { if (alive.current) setBusy(false); }
  };
  const keep = () => run(async () => {
    await checkPrimKey(typed);
    await savePrimKey(typed);
    setTyped(''); setHasKey(true);
  });
  const search = () => run(async () => {
    setLines(undefined); setPlaces(undefined);
    setPlaces(await findStops(word));
  });
  const enter = (place: Place) => run(async () => { setLines(await findLines(place, plan.line)); });
  const forget = () => Alert.alert('Supprimer la clé ?', 'Le bus en direct s’arrête. Tes horaires restent.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: () => run(async () => { await forgetPrimKey(); setHasKey(false); choose(null); }) },
  ]);

  const nothing = (lines ?? places)?.length === 0;

  if (hasKey === undefined) return <ActivityIndicator color={C.green} />;
  return (
    <View style={[s.card, compact && s.small]}>
      {!hasKey ? <>
        <Text style={s.label}>Clé Île-de-France Mobilités</Text>
        <Field value={typed} change={v => { setTyped(v); setProblem(''); }} label="Clé Île-de-France Mobilités" hint="Colle ta clé" action="Enregistrer"
          ready={looksLikePrimKey(typed) && !busy} submit={keep} secret />
        <Text style={s.note}>Elle est gratuite sur prim.iledefrance-mobilites.fr. Elle reste sur ce téléphone.</Text>
      </> : <>
        <Text style={s.label}>{lines ? 'Quel bus prends-tu ?' : 'Ton arrêt de départ'}</Text>
        {!lines ? <Field value={word} change={v => { setWord(v); setProblem(''); }} label="Arrêt de départ" hint="Arrêt et ville" action="Chercher"
          ready={word.trim().length > 1 && !busy} submit={search} /> : null}
      </>}
      {busy ? <ActivityIndicator color={C.green} /> : null}
      {problem ? <Text style={s.warning} accessibilityLiveRegion="polite">{problem}</Text> : null}
      {nothing && !busy ? <Text style={s.note}>{lines ? 'Aucune ligne trouvée à cet arrêt.' : 'Aucun arrêt trouvé. Essaie avec la ville.'}</Text> : null}
      {lines ? lines.map(l => <Choice key={l.stop + l.line + l.toward} title={l.code + ' → ' + l.toward} note={l.name} busy={busy} press={() => choose(l)} />)
        : places?.map(p => <Choice key={p.id} title={p.name} busy={busy} press={() => enter(p)} />)}
      {hasKey ? <View style={s.foot}>
        {lines ? <Pressable onPress={() => { setLines(undefined); setProblem(''); }} accessibilityRole="button" style={s.button}><Text style={s.buttonText}>Autre arrêt</Text></Pressable> : null}
        {stop ? <Pressable onPress={() => choose(null)} accessibilityRole="button" style={s.button}><Text style={s.buttonText}>Arrêter le direct</Text></Pressable> : null}
        <Pressable onPress={forget} accessibilityRole="button" style={s.button}><Text style={[s.buttonText, s.danger]}>Supprimer la clé</Text></Pressable>
      </View> : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: { ...panel, padding: 18, gap: 12 },
  small: { padding: 10, gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  label: { ...pixelText, fontSize: 26, color: C.green },
  input: { ...inputFrame, ...pixelText, flexGrow: 1, flexBasis: 200, minWidth: 0, fontSize: 24, color: C.plastic, minHeight: 52, paddingHorizontal: 12, paddingVertical: 0 },
  focus: { borderColor: C.green },
  main: { ...primary, minHeight: 52, flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  mainText: { ...pixelText, fontSize: 24, color: C.desk },
  item: { ...control, minHeight: 52, paddingHorizontal: 14, paddingVertical: 8, justifyContent: 'center', gap: 2 },
  title: { ...pixelText, fontSize: 24, color: C.plastic },
  note: { ...pixelText, fontSize: 19, lineHeight: 20, color: C.soft },
  warning: { ...pixelText, fontSize: 20, lineHeight: 21, color: C.amber },
  foot: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  button: { ...control, minHeight: 48, paddingHorizontal: 14, justifyContent: 'center' },
  buttonText: { ...pixelText, fontSize: 22, color: C.green },
  danger: { color: C.rose },
  dim: { opacity: 0.6 },
});
