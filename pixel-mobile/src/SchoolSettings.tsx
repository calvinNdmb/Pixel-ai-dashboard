import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { LAYER, useBack } from './back';
import { ScreenHeader } from './ScreenHeader';
import { decodeCalendar, holidayFor, mondayOf, type SchoolCalendar, weekFor } from './schoolCalendar';
import { SCHOOL_BREAKS, type SchoolBreak, ZONE_CITIES } from './schoolHolidays';
import { dateInput, formatDate, parseDate, shift, shortDate, validDate } from './timetable';
import { C, control, inputFrame, panel, pixelText, primary } from './theme';

function Choice({ label, press, selected, main, description }: {
  label: string; press(): void; selected?: boolean; main?: boolean; description?: string;
}) {
  return (
    <Pressable onPress={press} accessibilityRole={selected === undefined ? 'button' : 'radio'}
      accessibilityLabel={description ?? label} accessibilityState={selected === undefined ? {} : { checked: selected }}
      style={({ pressed }) => [s.option, (main || selected) && s.selected, pressed && s.dim]}>
      <Text style={[s.label, (main || selected) && s.ink]}>{label}</Text>
    </Pressable>
  );
}

function BreakEditor({ item, cancel, apply }: {
  item?: SchoolBreak; cancel(): void; apply(range?: SchoolBreak): void;
}) {
  const [label, setLabel] = useState(item?.label ?? '');
  const [from, setFrom] = useState(item ? formatDate(item.start) : '');
  const [to, setTo] = useState(item ? formatDate(item.end) : '');
  const start = parseDate(from), end = to ? parseDate(to) : start;
  const valid = validDate(start) && validDate(end) && start <= end;
  const [tried, setTried] = useState(false);
  const confirm = () => valid ? apply({ start, end, label: label.trim() || 'Pas de cours' }) : setTried(true);
  return (
    <View style={s.fill}>
      <ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
        <ScreenHeader onBack={cancel} title="Dates sans cours" />
        <TextInput value={label} onChangeText={setLabel} maxLength={40} style={s.input} accessibilityLabel="Nom de la période"
          placeholder="Nom facultatif, par exemple Vacances" placeholderTextColor={C.soft} disableFullscreenUI />
        <View style={s.row}>
          <View style={s.field}>
            <Text style={s.title}>Premier jour sans cours</Text>
            <TextInput value={from} onChangeText={t => setFrom(dateInput(t))} style={s.input} maxLength={10}
              accessibilityLabel="Premier jour sans cours" placeholder="JJ/MM/AAAA" placeholderTextColor={C.soft}
              keyboardType="number-pad" disableFullscreenUI selectTextOnFocus />
          </View>
          <View style={s.field}>
            <Text style={s.title}>Dernier jour inclus</Text>
            <TextInput value={to} onChangeText={t => setTo(dateInput(t))} style={s.input} maxLength={10}
              accessibilityLabel="Dernier jour inclus" placeholder="Vide pour un seul jour" placeholderTextColor={C.soft}
              keyboardType="number-pad" disableFullscreenUI selectTextOnFocus />
          </View>
        </View>
        {tried && !valid ? <Text style={s.warning}>Vérifie les dates et leur ordre.</Text> : null}
        <View style={s.row}>
          {item ? <Choice label="Retirer" press={() => apply()} /> : null}
          <Choice label="Valider les dates" press={confirm} main />
        </View>
      </ScrollView>
    </View>
  );
}

type Props = {
  calendar: SchoolCalendar; date: string; minCycle: number; onClose(): void; onSave(value: SchoolCalendar): void;
};
export function SchoolSettings({ calendar, date, minCycle, onClose, onSave }: Props) {
  const [plan, setPlan] = useState(calendar);
  const [editing, setEditing] = useState<number>();
  const { width, fontScale } = useWindowDimensions();
  const stack = width < 530 || fontScale > 1.3;
  const close = () => editing === undefined ? onClose() : setEditing(undefined);
  useBack(LAYER.setup, close);
  if (editing !== undefined) return <BreakEditor item={plan.breaks[editing]} cancel={close} apply={range => {
    const breaks = plan.breaks.filter((_, i) => i !== editing);
    if (range) breaks.push(range);
    setPlan({ ...plan, breaks: breaks.sort((a, b) => a.start.localeCompare(b.start)) });
    setEditing(undefined);
  }} />;
  const save = () => {
    if (plan.cycle < minCycle) return Alert.alert('Vérifie les semaines', 'Des cours utilisent encore la semaine ' +
      (minCycle === 3 ? 'C' : 'A ou B') + '. Modifie ces cours avant de raccourcir le cycle.');
    try { onSave(decodeCalendar(JSON.stringify(plan), date)); }
    catch { Alert.alert('Vérifie tes dates', 'Vérifie le lundi de référence et les dates sans cours.'); }
  };
  const monday = mondayOf(date);
  const letter = weekFor(plan, date);
  const here = holidayFor(plan, date);
  const next = plan.zone ? SCHOOL_BREAKS[plan.zone].find(b => b.end >= date) : undefined;
  const move = (offset: number) => {
    const anchor = shift(plan.anchor, offset);
    if (anchor.startsWith('20')) setPlan({ ...plan, anchor });
  };
  return (
    <View style={s.fill}>
      <View style={s.header}>
        <View style={s.fill}><ScreenHeader title="Semaines et vacances" onBack={onClose} /></View>
        <View><Choice label="Enregistrer" press={save} main /></View>
      </View>
      <ScrollView contentContainerStyle={[s.columns, stack && s.stack]}>
        <View style={[s.card, !stack && s.grow]}>
          <Text style={s.title}>Rythme des cours</Text>
          <View style={s.row} accessibilityRole="radiogroup">
            {([1, 2, 3] as const).map(n => <Choice key={n} label={['Fixe', 'A / B', 'A / B / C'][n - 1]}
              selected={plan.cycle === n} press={() => setPlan({ ...plan, cycle: n, anchor: plan.cycle === 1 ? monday : plan.anchor })} />)}
          </View>
          {plan.cycle === 1 ? <Text style={s.note}>Les mêmes cours reviennent chaque semaine.</Text> : <>
            <Text style={s.note}>Choisis un lundi de semaine A.</Text>
            <View style={s.row}>
              <Choice label="‹" description="Lundi précédent" press={() => move(-7)} />
              <Text style={s.anchor}>{formatDate(plan.anchor)}</Text>
              <Choice label="›" description="Lundi suivant" press={() => move(7)} />
            </View>
            <Text style={s.preview}>Du {shortDate(monday)} au {shortDate(shift(monday, 6))} · Semaine {letter}</Text>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: plan.pause }}
              onPress={() => setPlan({ ...plan, pause: !plan.pause })} style={s.check}>
              <Text style={[s.label, plan.pause && s.preview]}>{plan.pause ? '☑' : '☐'} Suspendre le cycle en vacances</Text>
            </Pressable>
            <Text style={s.note}>{plan.pause ? 'Les semaines sans cours du lundi au vendredi ne comptent pas.' : 'La lettre change chaque lundi, même en vacances.'}</Text>
          </>}
          {plan.cycle < minCycle ? <Text style={s.warning}>Certains cours demandent un cycle de {minCycle} semaines.</Text> : null}
        </View>
        <View style={[s.card, !stack && s.grow]}>
          <Text style={s.title}>Vacances scolaires · France</Text>
          <View style={s.row} accessibilityRole="radiogroup">
            {(['', 'A', 'B', 'C'] as const).map(z => <Choice key={z} label={z || 'Sans'} description={z ? 'Zone ' + z : 'Sans zone'}
              selected={plan.zone === z} press={() => setPlan({ ...plan, zone: z })} />)}
          </View>
          {plan.zone ? <>
            <Text style={s.note}>{ZONE_CITIES[plan.zone]}</Text>
            {next ? <Text style={s.preview}>{next.label} · {formatDate(next.start)} – {formatDate(next.end)}</Text> : null}
            <Text style={s.note}>Vacances et jours fériés nationaux de septembre 2025 à juin 2028.</Text>
          </> : <Text style={s.note}>Choisis ta zone ou ajoute les dates de ton école.</Text>}
          {here && here !== next ? <Text style={s.preview}>{shortDate(date)} · {here.label}</Text> : null}
          <View><Choice label="+ Dates sans cours" press={() => plan.breaks.length < 60 ? setEditing(-1) : Alert.alert('Limite de 60 périodes')} /></View>
          {plan.breaks.map((b, i) => <View key={i}>
            <Choice label={b.label + ' · ' + formatDate(b.start) + (b.end === b.start ? '' : ' – ' + formatDate(b.end))}
              press={() => setEditing(i)} />
          </View>)}
          <Text style={s.note}>Les devoirs et les cours ajoutés pour une date précise restent visibles.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  grow: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 12, paddingTop: 6, maxWidth: 960, width: '100%', alignSelf: 'center' },
  stack: { flexDirection: 'column', alignItems: 'stretch' },
  card: { ...panel, padding: 10, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { ...pixelText, color: C.blue, fontSize: 22 },
  option: { ...control, flexGrow: 1, minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center', padding: 4 },
  selected: primary,
  dim: { opacity: 0.6 },
  ink: { color: C.desk },
  label: { ...pixelText, color: C.plastic, textAlign: 'center', fontSize: 21 },
  note: { ...pixelText, color: C.soft, lineHeight: 19, fontSize: 18 },
  preview: { ...pixelText, color: C.green, fontSize: 19 },
  anchor: { ...pixelText, textAlign: 'center', fontSize: 23, color: C.amber },
  check: { ...control, justifyContent: 'center', minHeight: 48, padding: 5 },
  warning: { ...pixelText, color: C.amber, fontSize: 19 },
  form: { width: '100%', maxWidth: 700, alignSelf: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 10 },
  field: { flex: 1, gap: 6 },
  input: { ...inputFrame, ...pixelText, paddingHorizontal: 10, color: C.plastic, minHeight: 48, fontSize: 21 },
});
