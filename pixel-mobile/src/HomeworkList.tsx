import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Homework } from './homework';
import { C, CRT, control, inputFrame, pixelText } from './theme';
import { shift } from './timetable';

type Props = {
  items: Homework[];
  today: string;
  edit(item: Homework): void;
  toggle?: (item: Homework) => void;
  review?: boolean;
};

export function HomeworkList({ items, today, edit, toggle, review = false }: Props) {
  if (!items.length) return null;
  const tomorrow = shift(today, 1);
  return (
    <View style={s.list}>
      {items.map((item, index) => {
        const subject = item.subject.trim();
        const due = !item.date ? 'Date à préciser' : item.date === today ? 'Aujourd’hui'
          : item.date === tomorrow ? 'Demain' : item.date.split('-').reverse().join('/');
        const incomplete = !subject || !item.date;
        const check = review && item.uncertain && !incomplete;
        const done = !review && !!item.done;
        return (
          <View key={index} style={[s.row, check && s.uncertain, incomplete && s.incomplete]}>
            {!review && toggle ? (
              <Pressable onPress={() => toggle(item)} accessibilityRole="checkbox" accessibilityState={{ checked: done }}
                accessibilityLabel={`${subject}, ${due}, ${item.task}`} style={({ pressed }) => [s.toggle, pressed && s.pressed]}>
                <View style={[s.box, done && s.checked]}>{done ? <Text style={s.tick}>✓</Text> : null}</View>
              </Pressable>
            ) : null}
            <Pressable onPress={() => edit(item)} accessibilityRole="button" accessibilityHint="Corriger ce devoir"
              style={({ pressed }) => [s.edit, (review || !toggle) && s.inset, pressed && s.pressed]}>
              <View style={s.details}>
                <View style={s.heading}>
                  <Text style={[s.subject, done && s.done, !subject && s.missing]}>{subject || 'Matière à préciser'}</Text>
                  {check ? <Text style={s.warning}>À vérifier</Text> : null}
                  <Text style={[s.date, !item.date && s.missing]}>{due}</Text>
                </View>
                <Text style={[s.task, done && s.done]}>{item.task}</Text>
              </View>
              <Text style={s.arrow} importantForAccessibility="no" accessibilityElementsHidden>{'>'}</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  list: { gap: 7 },
  row: { ...control, flexDirection: 'row', overflow: 'hidden' },
  uncertain: { borderColor: C.amber, borderTopColor: C.amber, borderBottomColor: '#a16b20' },
  incomplete: { borderColor: C.rose, borderTopColor: C.rose, borderBottomColor: '#9b4261' },
  toggle: { width: 56, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  box: { ...inputFrame, width: 28, height: 28, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  checked: { borderColor: C.green, borderBottomColor: CRT.top, borderTopColor: C.plastic, backgroundColor: C.green },
  tick: { ...pixelText, color: CRT.bg, fontSize: 20, lineHeight: 22 },
  edit: { flex: 1, minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, paddingRight: 12 },
  inset: { paddingLeft: 12 },
  pressed: { backgroundColor: C.raised },
  details: { flex: 1, gap: 3 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  subject: { ...pixelText, flexGrow: 1, flexBasis: 110, color: C.blue, fontSize: 23, textTransform: 'uppercase' },
  date: { ...pixelText, color: C.amber, fontSize: 20 },
  warning: { ...pixelText, color: C.amber, fontSize: 19, textTransform: 'uppercase' },
  missing: { color: C.rose },
  task: { ...pixelText, color: C.plastic, fontSize: 20, lineHeight: 21 },
  done: { color: C.ink, textDecorationLine: 'line-through' },
  arrow: { ...pixelText, color: C.green, fontSize: 26 },
});
