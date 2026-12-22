import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LAYER, useBack } from './back';
import { ScreenHeader } from './ScreenHeader';
import { C, CRT, control, NARROW, panel, pixelText, primary } from './theme';

const MAX_BYTES = 4 * 1024 * 1024;
type Props = { image?: string; onChangePhoto?: () => void; onCancel(): void; onRead(jpeg: string): void };

function CameraButton({ label, press, disabled = false, secondary = false }: {
  label: string; press(): void; disabled?: boolean; secondary?: boolean;
}) {
  return (
    <Pressable onPress={press} accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }}
      style={({ pressed }) => [secondary ? control : primary, s.button, disabled && s.dim, pressed && s.pressed]}>
      <Text style={[s.label, secondary && s.light]}>{label}</Text>
    </Pressable>
  );
}

export function AgendaCamera({ image, onChangePhoto, onCancel, onRead }: Props) {
  const [permission, ask, refresh] = useCameraPermissions({ get: !onChangePhoto });
  const camera = useRef<CameraView>(null);
  const stack = useWindowDimensions().width < NARROW;
  const active = useRef(true), pending = useRef(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState('');
  const [jpeg, setJpeg] = useState(image ?? '');
  const [previewed, setPreviewed] = useState(false);
  const cancel = () => {
    if (!active.current) return;
    active.current = false;
    onCancel();
  };
  useBack(LAYER.setup, cancel);
  useEffect(() => {
    active.current = true;
    const sub = AppState.addEventListener('change', state => {
      if (!onChangePhoto && state === 'active') refresh().catch(() => setError('Impossible de vérifier l’accès à l’appareil photo.'));
    });
    return () => { active.current = false; sub.remove(); };
  }, [refresh, onChangePhoto]);

  const capture = async () => {
    if (!camera.current || !ready || pending.current || !active.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      // Expo rotates the shot before compression. Discard its temporary file even if the screen closed meanwhile.
      const photo = await camera.current.takePictureAsync({ quality: 0.84, imageType: 'jpg', base64: true, exif: false });
      if (photo.uri.startsWith('file://')) new File(photo.uri).delete();
      if (!active.current) return;
      const data = photo.base64?.replace(/^data:image\/jpe?g;base64,/, '');
      if (!data?.startsWith('/9j/') || data.length % 4) throw new Error('JPEG');
      const bytes = data.length / 4 * 3 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
      if (bytes > MAX_BYTES) return setError('Photo trop lourde (4 Mio maximum). Rapproche-toi de la grille et réessaie.');
      setJpeg(data);
      setReady(false);
    } catch {
      if (active.current) setError('Impossible de préparer la photo. Réessaie.');
    } finally {
      pending.current = false;
      if (active.current) setBusy(false);
    }
  };

  const retry = () => {
    setFailed(false);
    setError('');
    setPreviewed(false);
    setJpeg('');
    setReady(false);
  };
  const send = () => {
    if (!jpeg || !previewed || !active.current) return;
    active.current = false;
    onRead(jpeg);
  };
  const authorize = async () => {
    setError('');
    try {
      if (permission?.canAskAgain) await ask();
      else await Linking.openSettings();
    } catch {
      setError('Autorise l’appareil photo dans les réglages du téléphone.');
    }
  };

  return (
    <View style={s.screen}>
      <ScreenHeader title={jpeg ? 'Vérifie la photo' : 'Mon agenda'} onBack={cancel} />
      {!jpeg && !permission?.granted ? (
        <ScrollView contentContainerStyle={s.access}>
          {!permission ? <ActivityIndicator color={C.green} /> : <>
            <Image source={require('../assets/menu/camera.png')} accessible={false} resizeMode="contain" style={s.camera} />
            <Text style={s.title}>Accès à l’appareil photo</Text>
            <Text style={s.text}>{permission.canAskAgain ? 'Tu pourras vérifier la photo de ton agenda avant de l’envoyer à Claude.' : 'Accès refusé. Autorise Pixel à utiliser l’appareil photo dans les réglages.'}</Text>
            {error ? <Text style={s.warning} accessibilityRole="alert">{error}</Text> : null}
            <CameraButton label={permission.canAskAgain ? 'Autoriser l’appareil photo' : 'Ouvrir les réglages'} press={authorize} />
          </>}
        </ScrollView>
      ) : (
        <View style={[s.row, stack && s.stack]}>
          <View style={s.frame}>
            {jpeg ? (
              <Image style={s.fill} source={{ uri: `data:image/jpeg;base64,${jpeg}` }} resizeMode="contain"
                accessibilityLabel="Aperçu de l’agenda" onLoad={() => setPreviewed(true)}
                onError={() => { setPreviewed(false); setError('Aperçu indisponible. Reprends la photo.'); }} />
            ) : failed ? <Text style={s.text}>Appareil photo indisponible</Text> : (
              <CameraView ref={camera} style={s.fill} facing="back" mode="picture" pictureSize="1920x1080" ratio="16:9"
                onCameraReady={() => setReady(true)} onMountError={() => { setReady(false); setFailed(true); }} />
            )}
            {busy ? <ActivityIndicator style={StyleSheet.absoluteFill} color={C.green} size="large" /> : null}
          </View>
          <ScrollView style={[s.side, stack && s.under]} contentContainerStyle={s.actions}>
            {error ? <Text style={s.warning} accessibilityRole="alert">{error}</Text> : null}
            {jpeg ? <>
              <Text style={s.text}>Photo lisible, sans nom, école ni visage ?</Text>
              <CameraButton label={onChangePhoto ? "Changer la photo" : "Reprendre la photo"} press={onChangePhoto ?? retry} secondary />
              <Text style={s.warning}>Claude recevra la photo entière. Frais d’API Anthropic.</Text>
              <CameraButton label="Envoyer à Claude" press={send} disabled={!previewed} />
            </> : <>
              <View style={s.heading}>
                <Image source={require('../assets/menu/camera.png')} accessible={false} resizeMode="contain" style={s.icon} />
                <Text style={s.title}>Cadre ton agenda</Text>
              </View>
              <Text style={s.text}>Montre les dates, les devoirs ou les cours. Cache les noms, l’école et les visages.</Text>
              {failed ? <CameraButton label="Réessayer" press={retry} /> :
                <CameraButton label={busy ? 'Capture…' : 'Prendre la photo'} press={capture} disabled={!ready || busy} />}
            </>}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: CRT.bg },
  fill: { width: '100%', height: '100%' },
  access: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 8, gap: 8 },
  camera: { width: 76, height: 52 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  icon: { width: 40, height: 30 },
  row: { flex: 1, flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingBottom: 10 },
  frame: { ...panel, flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000', overflow: 'hidden' },
  side: { flexGrow: 0, width: '38%', minWidth: 228, maxWidth: 310 },
  stack: { flexDirection: 'column' },
  under: { width: '100%', maxWidth: '100%', maxHeight: '45%' },
  actions: { flexGrow: 1, justifyContent: 'center', gap: 9, paddingVertical: 4 },
  title: { ...pixelText, color: C.blue, fontSize: 24, textTransform: 'uppercase', flexShrink: 1 },
  text: { ...pixelText, color: CRT.text, fontSize: 20, lineHeight: 21 },
  warning: { ...pixelText, color: C.amber, fontSize: 19, lineHeight: 20 },
  button: { minHeight: 48, paddingVertical: 5, paddingHorizontal: 10, justifyContent: 'center', alignItems: 'center' },
  label: { ...pixelText, color: CRT.bg, fontSize: 23, textAlign: 'center', textTransform: 'uppercase' },
  light: { color: C.green },
  dim: { opacity: 0.55 },
  pressed: { opacity: 0.75, transform: [{ translateY: 2 }] },
});
