import { type ComponentRef, useRef, useState } from 'react';
import { Alert, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { LAYER, useBack } from './back';
import { type Homework, normalizeHomework } from './homework';
import { ScreenHeader } from './ScreenHeader';
import { C, CRT, control, inputFrame, panel, pixelText, primary } from './theme';
import { dateInput, formatDate, parseDate, validDate } from './timetable';

type Props = {
  item: Homework;
  onSave(value: Homework): void;
  onDelete?: () => void;
  onCancel(): void;
  draft?: boolean;
};

export function HomeworkEditor({ item, onSave, onDelete, onCancel, draft }: Props) {
  useBack(LAYER.setup, onCancel);
  const { width, height } = useWindowDimensions();
  const compact = width < 790 || height < 350;
  const stacked = width < 510;
  const dateField = useRef<ComponentRef<typeof TextInput>>(null);
  const taskField = useRef<ComponentRef<typeof TextInput>>(null);
  const [viewportHeight, setViewportHeight] = useState(height);
  const [focus, setFocus] = useState('');
  const [subject, setSubject] = useState(item.subject);
  const [date, setDate] = useState(formatDate(item.date));
  const [task, setTask] = useState(item.task);
  const [tried, setTried] = useState(false);

  const iso = parseDate(date);
  const problem = !subject.trim() ? 'Indique la matière.'
    : !date ? 'Indique la date pour laquelle tu dois faire ce devoir.'
    : !validDate(iso) ? 'Vérifie la date, par exemple 24/09/2026.'
    : !task.trim() ? 'Écris ce que tu dois faire.' : '';
  const value = problem ? null : normalizeHomework({
    subject: subject.trim(), date: iso, task: task.trim(), done: item.done,
  });

  const save = () => {
    Keyboard.dismiss();
    setTried(true);
    if (value) onSave(value);
  };
  const remove = () => {
    Keyboard.dismiss();
    Alert.alert('Supprimer ce devoir ?', draft ? 'Il sera retiré du brouillon.' : 'Il sera retiré de ton agenda.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: onDelete },
    ]);
  };

  return (
    <ScrollView style={s.fill} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"
      onLayout={event => setViewportHeight(event.nativeEvent.layout.height)}>
      <ScreenHeader title={!onDelete ? 'Ajouter un devoir' : item.uncertain ? 'Vérifier le devoir' : 'Modifier le devoir'} onBack={onCancel} />
      <View style={[s.pad, compact && s.compactPad]}>
        <View style={[s.body, compact && s.tight]}>
          <View style={[s.row, compact && s.tight, stacked && s.stack]}>
            <View style={[s.card, compact && s.compactCard, !stacked && s.left]}>
              <View style={s.field}>
                <Text style={s.label}>Matière</Text>
                <TextInput value={subject} onChangeText={setSubject} maxLength={42} style={[s.input, focus === 'subject' && s.focus]}
                  onFocus={() => setFocus('subject')} onBlur={() => setFocus('')} accessibilityLabel="Matière"
                  placeholder="Maths, français…" placeholderTextColor={C.soft} disableFullscreenUI returnKeyType="next"
                  submitBehavior="submit" onSubmitEditing={() => dateField.current?.focus()} />
              </View>
              <View style={s.field}>
                <Text style={s.label}>À rendre le</Text>
                <TextInput ref={dateField} value={date} onChangeText={v => setDate(dateInput(v))} style={[s.input, s.date, focus === 'date' && s.focus]}
                  onFocus={() => setFocus('date')} onBlur={() => setFocus('')}
                  placeholder="JJ/MM/AAAA" placeholderTextColor={C.soft} keyboardType="number-pad" maxLength={10}
                  accessibilityLabel="À rendre le, jour mois année" returnKeyType="next" disableFullscreenUI selectTextOnFocus
                  submitBehavior="submit" onSubmitEditing={() => taskField.current?.focus()} />
              </View>
            </View>
            <View style={[s.card, compact && s.compactCard, !stacked && s.right]}>
              <View style={s.legend}>
                <Image source={require('../assets/menu/book.png')} style={s.icon} accessible={false} resizeMode="contain" />
                <Text style={s.label}>Consigne</Text>
                <Text style={s.count}>{task.length} / 240</Text>
              </View>
              <TextInput ref={taskField} value={task} onChangeText={setTask} maxLength={240} multiline
                onFocus={() => setFocus('task')} onBlur={() => setFocus('')}
                style={[s.input, s.task, compact && s.compactTask, { maxHeight: Math.max(48, viewportHeight - 8) }, focus === 'task' && s.focus]}
                accessibilityLabel="Consigne"
                placeholder="Lire le chapitre 3 et répondre aux questions 1 et 2." placeholderTextColor={C.soft}
                disableFullscreenUI textAlignVertical="top" />
            </View>
          </View>
          {tried && !value ? <Text style={s.error} accessibilityRole="alert">
            {problem || 'Vérifie la matière et la consigne.'}
          </Text> : null}
          <View style={s.actions}>
            {onDelete ? <Pressable onPress={remove} style={({ pressed }) => [s.delete, pressed && s.pressed]} accessibilityRole="button">
              <Text style={s.remove}>Supprimer</Text>
            </Pressable> : null}
            <Pressable onPress={save} style={({ pressed }) => [s.save, pressed && s.pressed]} accessibilityRole="button">
              <Text style={s.saveText}>{onDelete ? 'Valider le devoir' : 'Ajouter le devoir'}</Text>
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
  right: { flexGrow: 4, flexBasis: 0, justifyContent: 'center' },
  field: { gap: 3 },
  label: { ...pixelText, color: C.blue, fontSize: 20, lineHeight: 20, textTransform: 'uppercase' },
  input: { ...inputFrame, ...pixelText, color: C.plastic, minHeight: 48, minWidth: 0, paddingVertical: 5, paddingHorizontal: 9, fontSize: 23 },
  focus: { borderColor: CRT.green, borderTopColor: CRT.green, borderBottomColor: CRT.green },
  date: { color: C.amber, textAlign: 'center', fontSize: 25 },
  legend: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  icon: { width: 24, height: 22 },
  count: { ...pixelText, color: CRT.text, fontSize: 18, marginLeft: 'auto' },
  task: { height: 128, flexGrow: 1, paddingVertical: 6, lineHeight: 23 },
  compactTask: { height: 108 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 10 },
  delete: { ...control, minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, marginRight: 'auto' },
  remove: { ...pixelText, color: C.rose, fontSize: 22 },
  save: { ...primary, minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', flexShrink: 1 },
  saveText: { ...pixelText, color: CRT.bg, fontSize: 24, textTransform: 'uppercase', textAlign: 'center' },
  pressed: { opacity: 0.75, transform: [{ translateY: 2 }] },
  error: { ...pixelText, color: C.amber, fontSize: 20 },
});
