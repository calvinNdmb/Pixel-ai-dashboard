import * as SecureStore from 'expo-secure-store';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LAYER, useBack } from './back';
import { C, control, inputFrame, NARROW, panel, pixelText, primary } from './theme';
import { ScreenHeader } from './ScreenHeader';

const KEY = 'pixel_parent_pin';
const PIN = /^[0-9]{4}$/;
const LIMIT = 5;
const KEYPAD = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['Effacer', '0', 'Valider']];
type Lock = { pin: string; misses: number; until: number };

// Reserved for an explicit reset from unlocked settings. Changing the code never removes it.
export async function clearParentPin(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}

async function readLock(): Promise<Lock | null> {
  const raw = await SecureStore.getItemAsync(KEY);
  if (raw === null) return null;
  const v = JSON.parse(raw);
  if (typeof v?.pin !== 'string' || !PIN.test(v.pin) ||
      !Number.isSafeInteger(v.misses) || v.misses < 0 || v.misses >= LIMIT ||
      !Number.isSafeInteger(v.until) || v.until < 0) throw new Error('Invalid parent lock');
  return v;
}

// A null result grants access. Keep the delay across closing the menu and restarting the app.
async function checkPin(pin: string, first: string | null, change = false): Promise<Lock | null> {
  const lock = await readLock();
  if (!PIN.test(pin) || (change && !lock)) throw new Error('Invalid PIN setup');
  if (lock && lock.until > Date.now()) return lock;
  if (!lock || change) {
    if (pin !== first) throw new Error('Unconfirmed PIN');
    await SecureStore.setItemAsync(KEY, JSON.stringify({ pin, misses: 0, until: 0 }));
    return null;
  }
  if (first !== null) throw new Error('PIN already configured');
  const ok = lock.pin === pin;
  if (ok && !lock.misses && !lock.until) return null;
  const misses = ok ? 0 : lock.misses + 1;
  const next = {
    pin: lock.pin,
    misses: misses % LIMIT,
    until: misses === LIMIT ? Date.now() + 30_000 : 0,
  };
  await SecureStore.setItemAsync(KEY, JSON.stringify(next));
  return ok ? null : next;
}

// Only the already unlocked parent menu may request a change.
export function ParentGate({ onClose, onUnlock, change = false }: { onClose(): void; onUnlock(): void; change?: boolean }) {
  const [lock, setLock] = useState<Lock | null | undefined>();
  const [first, setFirst] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const stack = useWindowDimensions().width < NARROW;
  const active = useRef(false);
  const pending = useRef(false);
  const close = () => { if (!pending.current) onClose(); };
  useBack(LAYER.notifs, close);

  useEffect(() => {
    active.current = true;
    let cancelled = false;
    if (!error) readLock().then(v => { if (!cancelled) setLock(v); }, () => { if (!cancelled) setError(true); });
    return () => { cancelled = true; active.current = false; };
  }, [error]);

  const wait = Math.max(0, Math.ceil(((lock?.until ?? 0) - now) / 1000));
  const blocked = wait > 0;
  useEffect(() => {
    if (!blocked) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [blocked]);

  const creating = lock === null || change;
  const ready = PIN.test(typed) && !busy && !wait && !error && lock !== undefined;
  const submit = async () => {
    if (!ready || pending.current) return;
    setTyped('');
    setMessage('');
    if (creating && !first) { setFirst(typed); return; }
    if (first && first !== typed) {
      setFirst(null);
      setMessage('Les codes diffèrent. Recommencez.');
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      const refused = await checkPin(typed, first, change);
      if (!active.current) return;
      if (!refused) { onUnlock(); return; }
      setLock(refused);
      setNow(Date.now);
      setMessage('Code incorrect.');
    } catch {
      setFirst(null);
      setLock(undefined);
      setError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const title = !creating ? 'Code parental' : first ? 'Confirmez' : change ? 'Nouveau code' : 'Créez un code';
  const hint = !creating ? 'Saisissez les 4 chiffres de votre code.' : first ? 'Saisissez à nouveau les 4 chiffres.'
    : change ? 'Votre ancien code reste actif jusqu’à la confirmation.' : 'Choisissez 4 chiffres pour protéger les réglages.';
  const press = (key: string) => {
    if (busy || pending.current || blocked) return;
    if (key === 'Valider') return submit();
    setMessage('');
    setTyped(value => key === 'Effacer' ? value.slice(0, -1) : (value + key).slice(0, 4));
  };
  return (
    <View style={s.fill}>
      <ScreenHeader title="Espace parents" onBack={close} />
      <ScrollView contentContainerStyle={s.body} bounces={false}>
        {error ? <View style={s.error}>
          <Text style={s.warn} accessibilityRole="alert">Stockage sécurisé indisponible. Les réglages restent verrouillés.</Text>
          <Pressable style={s.retry} onPress={() => setError(false)} accessibilityRole="button">
            <Text style={s.action}>Réessayer</Text>
          </Pressable>
        </View> : lock === undefined ? <Text style={s.hint}>Vérification…</Text> : (
          <View style={[s.columns, stack && s.stack]}>
            <View style={[s.prompt, stack && s.stacked]}>
              <View style={s.heading}>
                <Image source={require('../assets/menu/lock.png')} resizeMode="contain" accessible={false} style={s.lock} />
                <View style={s.caption}>
                  <Text style={s.title} accessibilityRole="header">{title}</Text>
                  {creating ? <Text style={s.step}>{first ? 'Étape 2 sur 2' : 'Étape 1 sur 2'}</Text> : null}
                </View>
              </View>
              {!blocked && !message ? <Text style={s.hint}>{hint}</Text> : null}
              <View style={s.digits} accessible accessibilityLabel={`${typed.length} sur 4 chiffres saisis`} accessibilityLiveRegion="polite">
                {[0, 1, 2, 3].map(i => (
                  <View key={i} style={[s.slot, i === typed.length && !blocked && !busy && s.current]}>
                    <View style={[s.dot, i < typed.length && s.filled]} />
                  </View>
                ))}
              </View>
              {blocked || message ? <Text style={s.warn} accessibilityLiveRegion="polite">
                {blocked ? `Trop d’essais. Réessayez dans ${wait} s.` : message}
              </Text> : null}
            </View>
            {/* A local keypad leaves the full prompt visible even in a short landscape window. */}
            <View style={[s.keypad, stack && s.stacked]}>
              {KEYPAD.map(row => (
                <View key={row[0]} style={s.row}>
                  {row.map(key => {
                    const enter = key === 'Valider', erase = key === 'Effacer';
                    const disabled = busy || blocked || (enter ? !ready : erase ? !typed : typed.length === 4);
                    return (
                      <Pressable key={key} accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }}
                        accessibilityLabel={erase ? 'Effacer le dernier chiffre' : key} onPress={() => press(key)}
                        style={({ pressed }) => [s.key, stack && s.tall, enter && s.confirm, (pressed || disabled) && s.dim]}>
                        <Text style={enter ? s.action : erase ? s.erase : s.number}>{key}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  body: { flexGrow: 1, paddingHorizontal: 14, paddingVertical: 6, alignItems: 'center', justifyContent: 'center' },
  columns: { flexDirection: 'row', width: '100%', maxWidth: 750, alignItems: 'center', gap: 14 },
  stack: { flexDirection: 'column', maxWidth: 420 },
  stacked: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', width: '100%' },
  tall: { minHeight: 64 },
  prompt: { ...panel, flex: 1, gap: 10, padding: 12, justifyContent: 'center', alignSelf: 'stretch' },
  heading: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  lock: { width: 30, height: 33 },
  caption: { flex: 1 },
  title: { ...pixelText, color: C.green, fontSize: 26, textTransform: 'uppercase' },
  step: { ...pixelText, color: C.blue, fontSize: 19 },
  hint: { ...pixelText, color: C.soft, fontSize: 20, lineHeight: 21 },
  digits: { flexDirection: 'row', gap: 8, maxWidth: 234 },
  slot: { ...inputFrame, flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' },
  current: { borderColor: C.green },
  dot: { width: 10, height: 3, backgroundColor: C.ink },
  filled: { width: 12, height: 12, backgroundColor: C.green },
  keypad: { flex: 1.15, gap: 6 },
  row: { flexDirection: 'row', gap: 6 },
  key: { ...control, flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  number: { ...pixelText, color: C.plastic, fontSize: 28 },
  confirm: { ...primary },
  action: { ...pixelText, fontSize: 22, color: C.desk },
  erase: { ...pixelText, fontSize: 22, color: C.amber },
  dim: { opacity: 0.52 },
  warn: { ...pixelText, color: C.amber, fontSize: 20, lineHeight: 21 },
  error: { ...panel, padding: 16, gap: 16, alignItems: 'center' },
  retry: { ...primary, minHeight: 48, justifyContent: 'center', paddingHorizontal: 24 },
});
