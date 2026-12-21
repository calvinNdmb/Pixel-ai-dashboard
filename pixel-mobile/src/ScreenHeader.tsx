import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { C, control, CRT, pixelText } from './theme';

export function ScreenHeader({ title, onBack }: { title: string; onBack(): void }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 720 || fontScale > 1.15;
  return (
    <View style={[s.header, compact && s.narrow]}>
      <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Retour"
        style={({ pressed }) => [s.back, pressed && s.pressed]}>
        <View style={s.arrow} />
        <Text style={s.label}>Retour</Text>
      </Pressable>
      <Text style={[s.title, compact && s.small]} accessibilityRole="header">{title}</Text>
      <View style={s.rule} />
    </View>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 14 },
  narrow: { paddingHorizontal: 10, gap: 8 },
  back: { ...control, height: 48, paddingHorizontal: 11, flexDirection: 'row', gap: 6, alignItems: 'center' },
  label: { ...pixelText, color: C.green, fontSize: 23 },
  title: { ...pixelText, color: C.green, fontSize: 32, textTransform: 'uppercase', flexShrink: 1 },
  small: { fontSize: 26 },
  pressed: { opacity: 0.8, transform: [{ translateY: 2 }] },
  rule: { flex: 1, height: 6, borderTopWidth: 1, borderBottomWidth: 1, borderColor: CRT.line },
  arrow: { width: 10, height: 10, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: C.green, transform: [{ rotate: '45deg' }] },
});
