import { type ComponentRef, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { LAYER, useBack } from './back';
import { ScreenHeader } from './ScreenHeader';
import { C, CRT, control, inputFrame, panel, pixelText, primary } from './theme';
import { DAYS, dateInput, dateOf, formatDate, parseDate, validDate, type Lesson, normalizeLesson, weekday } from './timetable';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const WEEKS = [undefined, 'A', 'B', 'C'] as const;

// Numeric keyboards don't always offer a colon or slash. Insert separators only when the next digit arrives.
function timeInput(text: string) {
  if (/^\d:[0-5]\d$/.test(text)) return '0' + text;
  const digits = text.replace(/\D/g, '').slice(0, 4);
  if (digits.length === 3 && Number(digits.slice(0, 2)) > 23) return digits[0] + ':' + digits.slice(1);
  return digits.length <= 2 ? digits : digits.slice(0, 2) + ':' + digits.slice(2);
}
const clock = (text: string) => /^\d:\d\d$/.test(text) ? '0' + text : text;

type Props = { cycle?: 1 | 2 | 3; draft?: boolean; lesson: Lesson; onSave(value: Lesson): void; onCancel(): void; onDelete?: () => void };

export function LessonEditor({ cycle = 1, draft, lesson, onSave, onCancel, onDelete }: Props) {
  useBack(LAYER.setup, onCancel);
  const { width, height, fontScale } = useWindowDimensions();
  const compact = width < 790 || height < 350;
  const stacked = width < 510;
  const firstTime = useRef<ComponentRef<typeof TextInput>>(null);
  const lastTime = useRef<ComponentRef<typeof TextInput>>(null);
  const [focus, setFocus] = useState('');
  const [subject, setSubject] = useState(lesson.subject);
  const [start, setStart] = useState(lesson.start);
  const [end, setEnd] = useState(lesson.end);
  const [once, setOnce] = useState(Boolean(lesson.date));
  const [week, setWeek] = useState(lesson.date ? undefined : lesson.week);
  const [day, setDay] = useState(lesson.date ? weekday(dateOf(lesson.date)) : lesson.day);
  const [date, setDate] = useState(formatDate(lesson.date));
  const [tried, setTried] = useState(false);

  const iso = once ? parseDate(date) : '';
  const completeDate = validDate(iso);
  const from = clock(start), to = clock(end);
  const problem = !subject.trim() ? 'Indique la matière.'
    : !TIME.test(from) || (to && !TIME.test(to)) ? 'Écris les heures avec quatre chiffres, par exemple 0830 pour 8 h 30.'
    : to && to <= from ? 'La fin doit être après le début du cours.'
    : !once && !DAYS[day - 1] ? 'Choisis le jour du cours.'
    : once && !completeDate ? 'Vérifie la date du cours, par exemple 24/09/2026.' : '';
  const value = problem ? null : normalizeLesson({
    subject: subject.trim(), start: from, end: to, date: iso, day, ...(!once && week ? { week } : {}),
  });

  const save = () => {
    Keyboard.dismiss();
    setTried(true);
    if (value) onSave(value);
  };
  const remove = () => {
    Keyboard.dismiss();
    const message = draft ? 'Il sera retiré du brouillon.' : lesson.date ? 'Il sera retiré de cette journée.'
      : lesson.week ? `Il sera retiré de toutes les semaines ${lesson.week}.` : 'Il sera retiré chaque semaine.';
    Alert.alert('Supprimer ce cours ?', message, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: onDelete },
    ]);
  };
  const chooseMode = (single: boolean) => {
    Keyboard.dismiss();
    if (!single && once && completeDate) setDay(weekday(dateOf(iso)));
    if (single) setWeek(undefined);
    setOnce(single);
  };

  // A photo can contain a week outside the current cycle. Keep it visible during review.
  const hasWeeks = cycle > 1 || Boolean(lesson.week);
  const inlineWeeks = compact && !stacked && hasWeeks && !once;
  const weeks = hasWeeks && !once ? (
    <View style={[s.weeks, inlineWeeks && s.inlineWeeks]} accessibilityRole="radiogroup" accessibilityLabel="Semaines">
      <Text style={s.label}>Semaines</Text>
      {WEEKS.slice(0, Math.max(cycle, WEEKS.indexOf(lesson.week)) + 1).map(letter => (
        <Pressable key={letter ?? 'all'} accessibilityRole="radio" accessibilityState={{ checked: week === letter }}
          accessibilityLabel={letter ? `Semaine ${letter}` : 'Toutes les semaines'}
          onPress={() => { Keyboard.dismiss(); setWeek(letter); }}
          style={({ pressed }) => [s.option, s.week, week === letter && s.selectedWeek, pressed && s.pressed]}>
          <Text style={[s.optionLabel, week === letter && s.ink]}>{letter ?? 'Toutes'}</Text>
        </Pressable>
      ))}
    </View>
  ) : null;

  return (
    <ScrollView style={s.fill} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <ScreenHeader title={!onDelete ? 'Ajouter un cours' : lesson.uncertain ? 'Vérifier le cours' : 'Modifier le cours'} onBack={onCancel} />
      <View style={[s.pad, compact && s.compactPad]}>
        <View style={[s.body, compact && s.tight]}>
          <View style={[s.row, compact && s.tight, stacked && s.stack]}>
            <View style={[s.card, compact && s.compactCard, !stacked && s.left]}>
              <View style={s.field}>
                <Text style={s.label}>Matière</Text>
                <TextInput value={subject} onChangeText={setSubject} maxLength={42} style={[s.input, focus === 'subject' && s.focus]}
                  onFocus={() => setFocus('subject')} onBlur={() => setFocus('')} accessibilityLabel="Matière"
                  placeholder="Maths, français…" placeholderTextColor={C.soft} disableFullscreenUI returnKeyType="next"
                  submitBehavior="submit" onSubmitEditing={() => firstTime.current?.focus()} />
              </View>
              <View style={s.times}>
                <View style={[s.field, s.grow]}>
                  <Text style={s.label}>Début</Text>
                  <TextInput ref={firstTime} value={start} onChangeText={v => setStart(timeInput(v))}
                    onFocus={() => setFocus('start')} onBlur={() => { setFocus(''); setStart(clock); }}
                    style={[s.input, s.time, focus === 'start' && s.focus]} maxLength={5} keyboardType="number-pad" disableFullscreenUI selectTextOnFocus
                    accessibilityLabel="Heure de début" placeholder="08:30" placeholderTextColor={C.soft} returnKeyType="next"
                    submitBehavior="submit" onSubmitEditing={() => lastTime.current?.focus()} />
                </View>
                <View style={[s.field, s.grow]}>
                  <Text style={s.label}>Fin <Text style={s.optional}>{compact ? '(option)' : '(facultative)'}</Text></Text>
                  <TextInput ref={lastTime} value={end} onChangeText={v => setEnd(timeInput(v))}
                    onFocus={() => setFocus('end')} onBlur={() => { setFocus(''); setEnd(clock); }}
                    style={[s.input, s.time, focus === 'end' && s.focus]} maxLength={5} keyboardType="number-pad" disableFullscreenUI selectTextOnFocus
                    accessibilityLabel="Heure de fin facultative" placeholder="--:--" placeholderTextColor={C.soft} returnKeyType="done" />
                </View>
              </View>
            </View>
            <View style={[s.card, compact && s.compactCard, !stacked && s.right]}>
              <View style={s.times} accessibilityRole="radiogroup">
                {[hasWeeks ? 'Répéter' : 'Chaque semaine', 'Une seule fois'].map((label, index) => {
                  const selected = once === (index === 1);
                  return (
                    <Pressable key={label} accessibilityRole="radio" accessibilityState={{ checked: selected }}
                      onPress={() => chooseMode(index === 1)} style={({ pressed }) => [s.option, s.grow, selected && s.mode, pressed && s.pressed]}>
                      <Text style={[s.optionLabel, compact && s.modeSmall, selected && s.ink]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {once ? (
                <View style={s.field}>
                  <Text style={s.label}>Date du cours</Text>
                  <TextInput value={date} onChangeText={v => setDate(dateInput(v))} style={[s.input, s.time, focus === 'date' && s.focus]}
                    onFocus={() => setFocus('date')} onBlur={() => setFocus('')}
                    placeholder="JJ/MM/AAAA" placeholderTextColor={C.soft} keyboardType="number-pad" maxLength={10}
                    accessibilityLabel="Date du cours, jour mois année" returnKeyType="done" disableFullscreenUI selectTextOnFocus />
                </View>
              ) : (
                <View style={s.days} accessibilityRole="radiogroup">
                  {DAYS.map((name, i) => (
                    <Pressable key={name} accessibilityLabel={name} accessibilityRole="radio" accessibilityState={{ checked: i + 1 === day }}
                      style={({ pressed }) => [s.option, s.day, (width < 790 || fontScale > 1.1) && s.split, i + 1 === day && s.chosen, pressed && s.pressed]}
                      onPress={() => { Keyboard.dismiss(); setDay(i + 1); }}>
                      <Text style={[s.optionLabel, i + 1 === day && s.ink]}>{name.slice(0, 3)}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {!inlineWeeks && weeks}
            </View>
          </View>
          {tried && !value ? <Text style={s.error} accessibilityRole="alert">
            {problem || 'Vérifie le nom de la matière.'}
          </Text> : null}
          <View style={[s.actions, inlineWeeks && s.compactActions]}>
            {inlineWeeks && weeks}
            {onDelete ? <Pressable onPress={remove} style={({ pressed }) => [s.delete, pressed && s.pressed]} accessibilityRole="button">
              <Text style={s.remove}>Supprimer</Text>
            </Pressable> : null}
            <Pressable onPress={save} style={({ pressed }) => [s.save, pressed && s.pressed]} accessibilityRole="button">
              <Text style={s.saveText}>{inlineWeeks ? (onDelete ? 'Valider' : 'Ajouter') : (onDelete ? 'Valider le cours' : 'Ajouter le cours')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: CRT.bg },
  page: { flexGrow: 1 },
  pad: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  compactPad: { paddingHorizontal: 12, paddingVertical: 4 },
  body: { width: '100%', maxWidth: 1000, alignSelf: 'center', gap: 14 },
  row: { flexDirection: 'row', gap: 12 },
  tight: { gap: 6 },
  stack: { flexDirection: 'column' },
  card: { ...panel, padding: 14, gap: 12, justifyContent: 'space-between' },
  compactCard: { padding: 7, gap: 6 },
  left: { flexGrow: 3, flexBasis: 0 },
  right: { flexGrow: 4, flexBasis: 0 },
  field: { gap: 3 },
  label: { ...pixelText, color: C.blue, fontSize: 20, lineHeight: 20, textTransform: 'uppercase' },
  input: { ...inputFrame, ...pixelText, color: C.plastic, minHeight: 48, minWidth: 0, paddingVertical: 5, paddingHorizontal: 9, fontSize: 23 },
  focus: { borderColor: CRT.green, borderTopColor: CRT.green, borderBottomColor: CRT.green },
  grow: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  optional: { ...pixelText, color: CRT.text, textTransform: 'none', fontSize: 18 },
  times: { flexDirection: 'row', gap: 6, alignItems: 'flex-end' },
  time: { color: C.amber, textAlign: 'center', paddingHorizontal: 2, fontSize: 25 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  weeks: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignItems: 'center' },
  inlineWeeks: { marginRight: 'auto' },
  week: { minWidth: 48, paddingHorizontal: 7, flexGrow: 1 },
  option: { ...control, justifyContent: 'center', alignItems: 'center', minHeight: 48, paddingHorizontal: 2 },
  day: { flexBasis: 48, flexGrow: 1, minWidth: 48 },
  split: { flexBasis: '21%' },
  optionLabel: { ...pixelText, fontSize: 22, color: CRT.text, textAlign: 'center' },
  modeSmall: { fontSize: 20 },
  selectedWeek: { backgroundColor: C.violet, borderColor: C.violet, borderTopColor: C.plastic, borderBottomColor: '#7249a3' },
  mode: { backgroundColor: C.blue, borderColor: C.blue, borderTopColor: C.plastic, borderBottomColor: '#327298' },
  chosen: { backgroundColor: C.amber, borderColor: C.amber, borderTopColor: C.plastic, borderBottomColor: '#a16b20' },
  ink: { color: CRT.bg },
  compactActions: { flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 10 },
  delete: { ...control, minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, marginRight: 'auto' },
  remove: { ...pixelText, color: C.rose, fontSize: 22 },
  save: { ...primary, minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', flexShrink: 1 },
  saveText: { ...pixelText, color: CRT.bg, fontSize: 24, textTransform: 'uppercase', textAlign: 'center' },
  pressed: { opacity: 0.75, transform: [{ translateY: 2 }] },
  error: { ...pixelText, color: C.amber, fontSize: 20 },
});
