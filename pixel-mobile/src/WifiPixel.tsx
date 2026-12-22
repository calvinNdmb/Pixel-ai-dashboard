/* Pixel's Wi-Fi, given from the phone. On no network, he makes his own (pixel-app, pixel/borne.py) and shows it as a QR code:
   this screen reads the code (or gets it from his NFC tag, App.tsx), puts the app on that network (PixelWifi.kt), and shows
   his page, where the house's network is chosen. He leaves for it, his own network goes, and the phone waits for him at home.
   It also writes his NFC tag: his address and his own network, asked to him. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { WebView } from 'react-native-webview';
import PixelNative from '../modules/pixel-native';
import { askingCamera } from './asking';
import { LAYER, useBack } from './back';
import { A_LA_MAISON, chezLui, estLa, lireQr, piDe, tagDuPi, type Borne } from './borne';
import { ScreenHeader } from './ScreenHeader';
import { C, control, panel, pixelText, primary } from './theme';
import { parseMessage, sameOrigin, webProps } from './webBridge';

type Step = 'accueil' | 'scan' | 'joint' | 'page' | 'attend' | 'gagne' | 'perdu' | 'tag' | 'ecrit';
const WAIT_MS = 75000, EVERY_MS = 3000;                  // he tries for a while, and the phone finds its own Wi-Fi again
const JOIN = {
  rate: 'Pas trouvé. Vérifie que son écran montre le QR code et que le Wi-Fi du téléphone est allumé, puis réessaie.',
  vieux: 'Il faut Android 10 ou plus. Scanne le QR code avec l’appareil photo du téléphone, puis ouvre 10.42.0.1:8080/nfc dans le navigateur.',
};
const TAG = {
  ok: 'Colle le tag sur Pixel : la prochaine fois qu’il n’a pas de Wi-Fi, il suffira de le toucher.',
  absent: 'Ce téléphone n’a pas de NFC.',
  eteint: 'Allume le NFC dans les réglages du téléphone, puis réessaie.',
  protege: 'Ce tag est verrouillé. Prends-en un autre.',
  petit: 'Ce tag est trop petit. Prends un NTAG213 ou plus grand.',
  autre: 'Ce tag n’est pas du bon type. Prends un NTAG213, 215 ou 216.',
  rate: 'Le tag a bougé. Réessaie en le gardant contre le dos du téléphone.',
  annule: '',
};
const fr = (t: string) => t.replace(/« /g, '«\u00a0').replace(/ ([»?!:])/g, '\u00a0$1');     // a sign never starts a line alone

export function WifiPixel({ url, start, direct, onLink, onReady, onClose }: {
  url: string | null;                                    // the linked Pi's address, if any
  start?: Borne; direct?: boolean;                       // his network, already read; direct: go on it at once
  onLink(): void; onReady(): void; onClose(): void;       // onReady: he has the Wi-Fi, and this phone is linked
}) {
  const [borne, setBorne] = useState<Borne | null>(start ?? null);
  const [step, setStep] = useState<Step>(start && direct ? 'joint' : 'accueil');
  const [said, setSaid] = useState(''), [home, setHome] = useState(''), [written, setWritten] = useState(false);
  const [nfc, setNfc] = useState(false), [perm, ask] = useCameraPermissions();
  const turn = useRef(0), read = useRef(false), pi = piDe(url), base = start?.base ?? pi?.base ?? A_LA_MAISON;
  const denied = perm && !perm.granted && !perm.canAskAgain;

  /* each step ends the one before: an answer that comes late changes nothing */
  const go = useCallback((next: Step, why = '') => { turn.current++; setSaid(why); setStep(next); }, []);
  const leave = () => { PixelNative?.leaveWifi().catch(() => {}); };
  const back = () => {
    if (step === 'accueil' || step === 'gagne') return onClose();
    if (step === 'tag') PixelNative?.stopTag().catch(() => {});
    leave(); go('accueil');
  };
  useBack(LAYER.notifs, back);
  useEffect(() => { PixelNative?.canWriteTag().then(setNfc, () => {}); }, []);
  useEffect(() => () => { leave(); PixelNative?.stopTag().catch(() => {}); }, []);

  useEffect(() => {
    if (step !== 'joint' || !borne) return;
    const mine = turn.current;
    (PixelNative?.joinWifi(borne.ssid, borne.key) ?? Promise.resolve('vieux' as const)).catch(() => 'rate' as const).then(r => {
      if (mine !== turn.current) return;
      if (r === 'ok') go('page'); else go('accueil', JOIN[r]);
    });
  }, [step, borne, go]);
  useEffect(() => {                                      // he left for the house's Wi-Fi: is he there?
    if (step !== 'attend') return;
    const mine = turn.current, end = Date.now() + WAIT_MS; let t: ReturnType<typeof setTimeout>;
    const look = async () => {
      const there = await estLa(base);
      if (mine !== turn.current) return;
      if (there) go('gagne'); else if (Date.now() > end) go('perdu'); else t = setTimeout(look, EVERY_MS);
    };
    t = setTimeout(look, EVERY_MS);
    return () => clearTimeout(t);
  }, [step, base, go]);

  const scan = async () => { if (perm?.granted || (await askingCamera(ask)).granted) { read.current = false; go('scan'); } };
  const write = async () => {
    if (!pi) return;
    setWritten(false); go('tag'); const mine = turn.current, to = await tagDuPi(pi);
    if (mine !== turn.current) return;
    if (!to || to === 'vieux') return go('ecrit', to ? 'Ton Pixel n’est pas à jour : mets d’abord le Pi à jour.' : 'Pixel ne répond pas. Il doit être allumé, sur le même Wi-Fi que ce téléphone.');
    setSaid('Pose le tag contre le dos du téléphone.');
    const r = await PixelNative?.writeTag(to).catch(() => 'rate' as const) ?? 'absent';
    if (mine === turn.current) { setWritten(r === 'ok'); go('ecrit', TAG[r]); }
  };

  if (step === 'scan') return (
    <View style={s.fill}>
      <CameraView style={s.fill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={r => {
        const found = lireQr(r.data); if (!found || read.current) return;
        read.current = true; setBorne(found); go('joint');
      }} />
      <View style={s.over}>
        <Text style={s.overText}>Vise le QR code sur l’écran de Pixel.</Text>
        <Btn label="Annuler" onPress={back} />
      </View>
    </View>
  );
  if (step === 'page') return (
    <View style={s.fill}>
      <ScreenHeader title="Wi-Fi de Pixel" onBack={back} />
      <WebView<object> style={s.fill} source={{ uri: chezLui(start?.base) }} originWhitelist={['http://*']} {...webProps}
        onError={() => { leave(); go('accueil', JOIN.rate); }}
        onMessage={e => {
          const m = sameOrigin(e.nativeEvent.url, chezLui(start?.base)) ? parseMessage(e.nativeEvent.data) : null;
          if (typeof m?.wifi_parti !== 'string') return;
          leave(); setHome(m.wifi_parti); go('attend');
        }} />
    </View>
  );
  const wait = step === 'joint' || step === 'attend' || step === 'tag';
  const title = step === 'joint' ? 'Je rejoins Pixel…' : step === 'attend' ? `Pixel rejoint « ${home} »…` : step === 'gagne' ? 'Pixel a le Wi-Fi !'
    : step === 'perdu' ? 'Regarde l’écran de Pixel' : step === 'tag' ? 'Écrire le tag NFC' : step === 'ecrit' ? (written ? 'Le tag est prêt !' : 'Le tag n’est pas écrit') : 'Pixel n’a pas de Wi-Fi ?';
  const text = said || (step === 'joint' ? `Android va te demander si tu veux rejoindre « ${borne?.ssid} » : accepte.`
    : step === 'attend' ? 'Ça prend moins d’une minute. S’il montre de nouveau le QR code, le mot de passe n’était pas le bon : réessaie.'
    : step === 'gagne' ? (url ? 'Tout est prêt.' : 'Il ne reste plus qu’à relier ce téléphone.')
    : step === 'perdu' ? 'S’il montre de nouveau le QR code, le mot de passe n’était pas le bon : réessaie. Sinon, il est connecté, et c’est ce téléphone qui est sur un autre Wi-Fi.'
    : step === 'tag' ? 'Je demande son adresse à Pixel…'
    : denied ? 'Autorise la caméra dans les réglages du téléphone pour scanner son QR code.'
    : borne ? 'Il ne répond pas à la maison. Donne-lui ton Wi-Fi.' : 'Sans réseau, il montre tout seul un QR code. Sinon : Réglages, Wi-Fi, « Avec l’appli ».');
  return (
    <ScrollView style={s.fill} contentContainerStyle={s.page} bounces={false}>
      <ScreenHeader title="Wi-Fi de Pixel" onBack={back} />
      <View style={s.body}>
        <View style={s.card}>
          {wait ? <ActivityIndicator color={C.green} size="large" /> : null}
          <Text style={s.title} accessibilityRole="header">{fr(title)}</Text>
          <Text style={s.text} accessibilityLiveRegion="polite">{fr(text)}</Text>
          {step === 'accueil' && borne ? <Btn main label="Donner le Wi-Fi à Pixel" onPress={() => go('joint')} /> : null}
          {step === 'accueil' ? <Btn main={!borne} label="Scanner son QR code" onPress={scan} /> : null}
          {step === 'accueil' && nfc && pi ? <Btn label="Écrire son tag NFC" onPress={write} /> : null}
          {step === 'perdu' || step === 'attend' ? <Btn main={step === 'perdu'} label="Réessayer" onPress={() => go('joint')} /> : null}
          {step === 'gagne' ? <Btn main label={url ? 'Terminé' : 'Relier ce téléphone'} onPress={url ? onReady : onLink} /> : null}
          {step === 'ecrit' ? <Btn main label={written ? 'Terminé' : 'Réessayer'} onPress={written ? onClose : write} /> : null}
          {wait ? <Btn label="Annuler" onPress={back} /> : null}
        </View>
      </View>
    </ScrollView>
  );
}

function Btn({ label, main, onPress }: { label: string; main?: boolean; onPress(): void }) {
  return (
    <Pressable style={({ pressed }) => [s.btn, main && s.main, pressed && s.dim]} onPress={onPress} accessibilityRole="button">
      <Text style={[s.btnText, main && s.mainText]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  page: { flexGrow: 1 },
  body: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  card: { ...panel, width: '100%', maxWidth: 520, padding: 18, gap: 14 },
  title: { ...pixelText, color: C.plastic, fontSize: 32, lineHeight: 34 },
  text: { ...pixelText, color: C.soft, fontSize: 23, lineHeight: 26 },
  btn: { ...control, backgroundColor: C.raised, borderColor: C.raised, minHeight: 56, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  btnText: { ...pixelText, color: C.plastic, fontSize: 24, textAlign: 'center' },
  main: { ...primary },
  mainText: { color: C.desk },
  dim: { opacity: 0.6 },
  over: { ...panel, position: 'absolute', left: 16, right: 16, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 18, paddingRight: 8, paddingVertical: 8 },
  overText: { ...pixelText, flex: 1, color: C.plastic, fontSize: 22, lineHeight: 24 },
});
