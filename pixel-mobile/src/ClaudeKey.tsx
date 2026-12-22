/* The phone's own API key. Only the last four characters of a saved key are kept for display. */
import { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { LAYER, useBack } from './back';
import { forgetKey, looksLikeKey, readKey, saveKey } from './claude';
import { ScreenHeader } from './ScreenHeader';
import { C, control, inputFrame, NARROW, panel, pixelText, primary } from './theme';

export function ClaudeKey({ onClose, onSaved }: { onClose(): void; onSaved?(): void }) {
  const [suffix, setSuffix] = useState<string | null>();
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const [short, setShort] = useState(false);
  const typing = focused && short;
  const stack = useWindowDimensions().width < NARROW && !typing;
  const pending = useRef(false);
  const close = () => { if (!pending.current) onClose(); };
  useBack(LAYER.notifs, close);
  useEffect(() => { readKey().then(key => setSuffix(key?.slice(-4) ?? null)); }, []);

  const good = looksLikeKey(typed);
  const ready = good && suffix !== undefined && !busy;
  const update = async (value: string | null) => {
    if (pending.current || (value !== null && !ready)) return;
    pending.current = true;
    setBusy(true);
    setError('');
    Keyboard.dismiss();
    try {
      if (value !== null) {
        await saveKey(value);
        setSuffix(value.trim().slice(-4));
        onSaved?.();
      } else {
        await forgetKey();
        if (await readKey()) throw new Error('Key still present');
        setSuffix(null);
      }
      setTyped('');
    } catch {
      setError(value === null ? 'Impossible de supprimer la clé.' : 'Impossible d’enregistrer la clé sur ce téléphone.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const save = () => update(typed);
  const forget = () => Alert.alert('Supprimer la clé ?', 'Les photos d’agenda et les activités Claude sans Pi nécessiteront une nouvelle clé.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: () => update(null) },
  ]);
  const warning = error || (typed.trim() && !good ? 'Collez la clé complète commençant par sk-ant-.' : '');

  return (
    <ScrollView style={s.fill} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" bounces={false}
      onLayout={e => setShort(e.nativeEvent.layout.height < 210)}>
      {!typing ? <ScreenHeader title="Clé Claude" onBack={close} /> : null}
      <View style={[s.body, typing && s.tight]}>
        <View style={s.content}>
          <View style={[s.card, typing && s.tight]}>
            {!typing ? <View style={s.heading}>
              <Text accessibilityLiveRegion="polite" style={[s.label, suffix ? s.saved : null]}>
                {suffix === undefined ? 'Vérification…' : suffix ? `Clé enregistrée · •••• ${suffix}` : 'Clé API Anthropic'}
              </Text>
              {suffix ? <Pressable style={s.remove} disabled={busy} onPress={forget} accessibilityRole="button" accessibilityLabel="Supprimer la clé">
                <Text style={s.removeText}>Supprimer</Text>
              </Pressable> : null}
            </View> : null}
            <View style={[s.row, stack && s.stack]}>
              <TextInput style={[s.input, stack && s.stacked, focused && s.focus]} value={typed} onChangeText={value => { setTyped(value); setError(''); }}
                placeholder={suffix ? 'Nouvelle clé sk-ant-…' : 'Collez votre clé sk-ant-…'} placeholderTextColor={C.soft}
                onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} editable={!busy && suffix !== undefined}
                autoCapitalize="none" autoCorrect={false} autoComplete="off" importantForAutofill="no" secureTextEntry
                accessibilityLabel="Clé API Anthropic" disableFullscreenUI returnKeyType="done" onSubmitEditing={save} />
              <Pressable style={({ pressed }) => [s.save, (!ready || pressed) && s.dim]} disabled={!ready}
                onPress={save} accessibilityRole="button" accessibilityState={{ disabled: !ready }}>
                <Text style={s.action}>{suffix ? 'Remplacer' : 'Enregistrer'}</Text>
              </Pressable>
            </View>
            {warning ? <Text style={s.warning} accessibilityLiveRegion="polite">{warning}</Text> : null}
          </View>
          {!typing ? <>
            <Text style={s.note}>Pixel utilise cette clé pour les photos d’agenda et les exercices sans Pi. La saisie manuelle reste gratuite.</Text>
            <Text style={s.note} selectable>
              <Text style={s.warning}>Anthropic facture les photos et les quiz. </Text>
              Fixez une limite de dépenses sur <Text style={s.address}>console.anthropic.com</Text>.
            </Text>
          </> : null}
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  page: { flexGrow: 1 },
  body: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  content: { width: '100%', maxWidth: 710, gap: 8 },
  card: { ...panel, paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  tight: { paddingVertical: 2 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 32 },
  label: { ...pixelText, color: C.plastic, fontSize: 24, flexShrink: 1 },
  saved: { color: C.green },
  remove: { ...control, minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' },
  removeText: { ...pixelText, color: C.amber, fontSize: 22 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  stack: { flexDirection: 'column' },
  stacked: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  input: { ...inputFrame, ...pixelText, flex: 1, minHeight: 48, color: C.plastic, fontSize: 22, paddingHorizontal: 10, paddingVertical: 6 },
  focus: { borderColor: C.green },
  save: { ...primary, minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14 },
  action: { ...pixelText, fontSize: 23, color: C.desk },
  dim: { opacity: 0.55 },
  note: { ...pixelText, color: C.soft, fontSize: 19, lineHeight: 20 },
  warning: { ...pixelText, color: C.amber, fontSize: 19, lineHeight: 20 },
  address: { ...pixelText, color: C.blue },
});
