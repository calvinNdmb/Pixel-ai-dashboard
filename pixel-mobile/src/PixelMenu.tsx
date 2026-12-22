/* The sheet follows the page currently shown. Older Pis may only offer some of its shortcuts.
   A parent session exists only while its menu is open and the app stays in the foreground. */
import { useEffect, useState } from 'react';
import { AppState, Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import PixelNative, { notifications } from '../modules/pixel-native';
import { LAYER, useBack } from './back';
import { ParentGate } from './ParentGate';
import type { PanelId } from './plugs';
import { ScreenHeader } from './ScreenHeader';
import { C, CRT, control as button, NARROW, pixelText } from './theme';

type Props = {
  initial?: 'home' | 'day';
  ancien?: boolean; onAncien?(): void;                  // Pixel on the phone: his former page, and back
  where: 'pi' | 'phone' | 'fallback';
  host: string | null;
  panels: readonly PanelId[];
  onClose(): void; onPi(): void; onPhone(): void; onLink(): void; onForget(): void; onWifi(): void;
  onNotifs(): void; onKey(): void; onAlarm(): void; onAgenda(): void; onBus(): void; onHomework(): void; onPanel(id: PanelId): void;
};
const TITLES = {
  home: 'Pixel', pixel: 'Mon Pixel', day: 'Ma journée', alarms: 'Réveils', games: 'Mes jeux',
  parents: 'Espace parents', forget: 'Oublier ce Pi ?',
};
const icons = {
  bus: require('../assets/menu/bus.png'),
  camera: require('../assets/menu/camera.png'), book: require('../assets/menu/book.png'),
  game: require('../assets/menu/game.png'), alarm: require('../assets/menu/alarm.png'),
  pixel: require('../assets/menu/pixel.png'), heart: require('../assets/menu/heart.png'),
  album: require('../assets/menu/album.png'), lock: require('../assets/menu/lock.png'),
  timer: require('../assets/menu/timer.png'), calendar: require('../assets/menu/calendar.png'),
};
const FORMER: readonly PanelId[] = ['photo', 'caractere', 'souvenirs', 'album', 'habitudes'];   // on the phone, his former page has them (plugs.ts visitFormer)
type Icon = keyof typeof icons;
type Section = keyof typeof TITLES | 'gate' | 'change';

export function PixelMenu({ initial = 'home', ancien, onAncien, where, host, panels, onClose, onPi, onPhone, onLink, onForget, onWifi, onNotifs, onKey, onAlarm, onAgenda, onBus, onHomework, onPanel }: Props) {
  const [section, setSection] = useState<Section>(initial);
  const [notif, setNotif] = useState('');
  const screen = useWindowDimensions();
  // The cutout and rounded corners can leave less room than the whole display.
  const [available, setAvailable] = useState<{ width: number; height: number }>();
  const { width, height } = available ?? screen;
  // Held upright: the photo above, then two by two, each icon over its name.
  const tall = width < NARROW && height > width;
  const compact = width < 720 || height < 352 || screen.fontScale > 1.1;
  const medium = !compact && (width < 838 || screen.fontScale > 1);
  const back = () => setSection(section === 'alarms' ? 'day' : section === 'forget' || section === 'change' ? 'parents' : 'home');
  useBack(LAYER.menu, () => section === 'home' ? onClose() : back());

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') setSection(current => {
        switch (current) {
          case 'parents': case 'gate': case 'change': case 'forget': return 'home';
          default: return current;
        }
      });
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (section !== 'parents' || !notifications) return;
    let active = true;
    notifications.getNotif().then(n => {
      if (!active) return;
      const apps = `${n.apps.length} ${n.apps.length > 1 ? 'applis' : 'appli'}`;
      setNotif(!n.on ? 'Désactivées' : !n.access ? 'Accès Android à autoriser'
        : `${apps} · ${host ? 'vers le Pi' : 'sur ce téléphone'}`);
    }, () => { if (active) setNotif('État indisponible'); });
    return () => { active = false; };
  }, [section, host]);

  if (section === 'gate' || section === 'change') {
    // A delayed SecureStore response must not reopen an area closed by the background event.
    const unlock = () => setSection(current => current === section ? 'parents' : current);
    return <View style={s.gate}><ParentGate change={section === 'change'} onClose={back} onUnlock={unlock} /></View>;
  }

  const go = (action: () => void) => () => { onClose(); action(); };
  const has = (id: PanelId) => panels.includes(id) || (!!onAncien && !ancien && FORMER.includes(id));
  const card = (action: PanelId | (() => void), label: string, icon: Icon, color: string) => {   // color: the card's own, ink on top
    if (typeof action === 'string' && !has(action)) return null;
    const run = typeof action === 'string' ? go(() => onPanel(action)) : action;
    return (
      <Pressable onPress={run} accessibilityRole="button"
        style={({ pressed }) => [s.card, compact && s.cardSmall, tall && s.half, { backgroundColor: color }, pressed && s.pressed]}>
        <View style={[s.bubble, compact && !tall && s.bubbleSmall]}>
          <Image source={icons[icon]} accessible={false} resizeMode="contain" style={compact ? s.icon : s.bigIcon} />
        </View>
        <View style={s.cardCaption}>
          <Text style={[s.name, compact && s.smallName, s.centered]}>{label}</Text>
        </View>
      </Pressable>
    );
  };
  const game = has('jeux') ? 'jeux' : has('habitudes') ? 'habitudes' : null;
  const unavailable = <Text style={s.note}>{where === 'pi' ? 'Cette activité est indisponible sur ce Pi. Tu peux passer au téléphone dans « Mon Pixel ».'
    : 'Cette activité n’est pas encore disponible. Réessaie dans un instant.'}</Text>;
  const tile = (icon: Icon, label: string, hint: string, color: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [s.tile, medium && s.tileMedium, compact && s.tileSmall, tall && s.tileTall, { backgroundColor: color }, pressed && s.pressed]}>
      <View style={[s.bubble, compact && !tall && s.bubbleSmall]}>
        <Image source={icons[icon]} accessible={false} resizeMode="contain" style={tall ? s.icon : compact ? s.iconSmall : medium ? s.iconMedium : s.icon} />
      </View>
      <View style={tall ? null : s.caption}>
        <Text style={[s.name, medium && s.mediumName, compact && s.smallName, tall && s.tallName]}>{label}</Text>
        {!compact && hint ? <Text style={[s.hint, medium && s.mediumHint]}>{hint}</Text> : null}
      </View>
    </Pressable>
  );
  return (
    <View style={s.gate} accessibilityViewIsModal>
      <View style={[s.sheet, tall && s.sheetTall]} onLayout={({ nativeEvent: { layout } }) => {
        setAvailable({ width: layout.width, height: layout.height });
      }}>
        {section === 'home' ? (
          <View style={[s.header, compact && s.headerSmall]}>
            <Text style={s.title} accessibilityRole="header">Menu</Text>
            <Pressable style={({ pressed }) => [s.close, pressed && s.pressed]} onPress={onClose} accessibilityRole="button">
              <Text style={s.closeText}>Fermer</Text>
            </Pressable>
          </View>
        ) : <ScreenHeader onBack={back} title={TITLES[section]} />}
        <ScrollView key={section} contentContainerStyle={[s.list, compact && s.listSmall]} bounces={false}>
          {section === 'home' ? <>
            <View style={[s.main, compact && s.mainSmall, tall && s.mainTall]}>
              {has('photo') ? (
                <Pressable style={({ pressed }) => [s.photo, compact && s.photoSmall, tall && s.photoTall, pressed && s.dim]}
                  onPress={go(() => onPanel('photo'))} accessibilityRole="button">
                  <Image source={icons.camera} accessible={false} resizeMode="contain" style={compact && !tall ? s.cameraSmall : s.camera} />
                  <Text style={[s.photoText, compact && !tall && s.photoTextSmall]}>Photographier un exercice</Text>
                </Pressable>
              ) : null}
              <View style={[s.activities, compact && s.tight, tall && s.two]}>
                <View style={[s.row, compact && s.tight]}>
                  {tile('book', 'Mes devoirs', 'À faire et maths', C.blue, go(onHomework))}
                  {tile('game', 'Mes jeux', 'Jouer avec Pixel', C.violet,
                    game ? go(() => onPanel(game)) : () => setSection('games'))}
                </View>
                <View style={[s.row, compact && s.tight]}>
                  {tile('alarm', 'Ma journée', 'Agenda et bus', C.amber, () => setSection('day'))}
                  {tile('pixel', 'Mon Pixel', 'Vie et souvenirs', C.green, () => setSection('pixel'))}
                </View>
              </View>
            </View>
            <View style={s.footer}>
              <Pressable style={s.link} onPress={() => setSection('gate')} accessibilityRole="button">
                <Image source={icons.lock} style={s.lock} accessible={false} />
                <Text style={s.secondary}>Espace parents</Text>
              </Pressable>
              <View style={s.source}>
                <View style={[s.led, where === 'fallback' && s.offline]} />
                <Text style={s.secondary}>
                  {where === 'pi' ? 'Sur le Pi' : where === 'fallback' ? 'Pi hors ligne' : 'Sur ce téléphone'}
                </Text>
              </View>
            </View>
          </> : null}
          {section === 'pixel' ? <>
            <View style={[s.cards, tall && s.wrap]}>
              {card('caractere', 'Son caractère', 'pixel', C.green)}
              {card('souvenirs', 'Ses souvenirs', 'heart', C.rose)}
              {card('album', 'L’album photo', 'album', C.blue)}
              {card('habitudes', 'Ses habitudes', 'timer', C.violet)}
              {!has('caractere') && !has('souvenirs') && !has('album') && !has('habitudes') && !host ? unavailable : null}
            </View>
            {host || onAncien ? <View style={[s.switches, tall && s.lines]}>
              {onAncien ? <Item label={ancien ? 'Le nouveau Pixel' : 'L’ancien Pixel'} onPress={go(onAncien)} /> : null}
              {host && where !== 'pi' ? <Item label={where === 'fallback' ? 'Réessayer sur le Pi' : 'Passer au Pi'} onPress={go(onPi)} /> : null}
              {host && where !== 'phone' ? <Item label={where === 'fallback' ? 'Rester sur ce téléphone' : 'Passer au téléphone'} onPress={go(onPhone)} /> : null}
            </View> : null}
          </> : null}
          {section === 'day' ? <View style={[s.cards, tall && s.wrap]}>
            {card(go(onAgenda), 'Mon agenda', 'calendar', C.blue)}
            {card(go(onBus), 'Mon bus', 'bus', C.green)}
            {has('reveil') ? card(() => setSection('alarms'), 'Réveils', 'alarm', C.amber)
              : card(go(onAlarm), 'Réveil du téléphone', 'alarm', C.amber)}
            {card('minuteur', 'Minuteur', 'timer', C.violet)}
          </View> : null}
          {section === 'alarms' ? <View style={[s.cards, tall && s.wrap]}>
            {card(go(onAlarm), 'Réveil du téléphone', 'alarm', C.amber)}
            {card('reveil', 'Réveil du Pi', 'pixel', C.green)}
          </View> : null}
          {section === 'games' ? unavailable : null}
          {section === 'parents' ? <>
            <Text style={s.note}>{host ? `Pi associé · ${host}` : 'Aucun Pi associé'}</Text>
            <View style={s.grid}>
              <Item label={host ? 'Changer de Pi' : 'Relier à mon Pixel'} hint="QR code ou adresse du Pi" onPress={go(onLink)} />
              <Item label="Wi-Fi de Pixel" hint="Le connecter, écrire son tag NFC" onPress={go(onWifi)} />
              <Item label="Clé Claude" hint="Pour lire les photos sans Pi" onPress={go(onKey)} />
              {notifications ? <Item label="Notifications du téléphone" hint={notif} onPress={go(onNotifs)} /> : null}
              {has('amis') ? <Item label="Les amis de Pixel" onPress={go(() => onPanel('amis'))} /> : null}
              <Item label="Changer le code parental" onPress={() => setSection('change')} />
              {host ? <Item label="Oublier ce Pi" warn onPress={() => setSection('forget')} /> : null}
            </View>
            {host ? <Text style={s.note}>Pour afficher une photo, une vidéo ou un lien sur le Pi, choisissez Partager puis Pixel dans l’application d’origine.</Text> : null}
            {PixelNative?.version ? <Text style={s.note}>Pixel pour Android · {PixelNative.version}</Text> : null}
          </> : null}
          {section === 'forget' ? <>
            <Text style={s.note}>Le téléphone sera déconnecté de {host}. Le Pixel du téléphone et ses souvenirs seront conservés.</Text>
            <View style={s.grid}>
              <Item label="Garder ce Pi" onPress={back} />
              <Item label="Confirmer l’oubli du Pi" warn onPress={go(onForget)} />
            </View>
          </> : null}
        </ScrollView>
      </View>
    </View>
  );
}

function Item({ label, hint, onPress, warn }: { label: string; hint?: string; onPress(): void; warn?: boolean }) {
  const alone = useWindowDimensions().width < NARROW;      // one to a line
  return (
    <Pressable style={({ pressed }) => [s.item, alone && s.alone, pressed && s.pressed]} onPress={onPress} accessibilityRole="button">
      <View style={s.caption}>
        <Text style={[s.label, warn && s.warn]}>{label}</Text>
        {hint ? <Text style={s.note}>{hint}</Text> : null}
      </View>
      <Text style={[s.chevron, warn && s.warn]} importantForAccessibility="no" accessibilityElementsHidden>›</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  gate: { ...StyleSheet.absoluteFill, backgroundColor: C.desk },
  sheet: { flex: 1, width: '100%', maxHeight: 560, alignSelf: 'center', marginVertical: 'auto' },
  sheetTall: { maxHeight: 820 },
  mainTall: { flexDirection: 'column', gap: 10 },
  photoTall: { width: '100%', flex: 1, minHeight: 170, gap: 14 },
  two: { flex: 1.5, gap: 10 },
  tileTall: { flexDirection: 'column', justifyContent: 'center', gap: 12, minHeight: 124 },
  tallName: { fontSize: 27, textAlign: 'center' },
  wrap: { flexWrap: 'wrap', alignContent: 'flex-start' },
  half: { flexGrow: 1, flexShrink: 1, flexBasis: '45%', minHeight: 180, gap: 14 },
  lines: { flexWrap: 'wrap' },
  alone: { flexBasis: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingHorizontal: 22, height: 64 },
  headerSmall: { height: 58, paddingHorizontal: 12, gap: 12 },
  title: { ...pixelText, fontSize: 41, color: C.plastic },
  close: { ...button, justifyContent: 'center', minHeight: 56, paddingHorizontal: 18 },
  closeText: { ...pixelText, color: C.plastic, fontSize: 25 },
  list: { flexGrow: 1, paddingHorizontal: 22, paddingVertical: 8, gap: 10 },
  listSmall: { paddingHorizontal: 12, paddingVertical: 4, gap: 4 },
  main: { flex: 1, flexDirection: 'row', gap: 12, minHeight: 188 },
  mainSmall: { gap: 8, minHeight: 166 },
  cards: { flex: 1, flexDirection: 'row', gap: 10, paddingVertical: 6 },
  card: { ...button, borderWidth: 0, borderRadius: 24, flex: 1, minHeight: 155, alignItems: 'center', justifyContent: 'center', gap: 22,
    padding: 12 },
  cardSmall: { minHeight: 124, gap: 8, padding: 6 },
  bigIcon: { width: 80, height: 76 },
  cardCaption: { justifyContent: 'center', minHeight: 44 },
  centered: { textAlign: 'center' },
  switches: { flexDirection: 'row', gap: 10 },
  activities: { flex: 1, gap: 12 },
  row: { flex: 1, flexDirection: 'row', gap: 12 },
  tile: { ...button, borderWidth: 0, borderRadius: 24, flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  tileMedium: { gap: 10, padding: 10 },
  mediumName: { fontSize: 26 },
  mediumHint: { fontSize: 18 },
  iconMedium: { width: 43, height: 42 },
  tileSmall: { gap: 8, padding: 8 },
  tight: { gap: 8, minHeight: 0 },
  icon: { width: 50, height: 48 },
  iconSmall: { width: 34, height: 34 },
  caption: { flex: 1, gap: 4 },
  name: { ...pixelText, fontSize: 30, color: CRT.bg },
  bubble: { backgroundColor: CRT.bg, borderRadius: 18, padding: 8, alignItems: 'center', justifyContent: 'center' },
  bubbleSmall: { borderRadius: 12, padding: 4 },
  smallName: { fontSize: 22 },
  hint: { ...pixelText, fontSize: 20, color: CRT.bg },
  photo: { ...button, borderWidth: 0, borderRadius: 24, width: '33%', backgroundColor: C.coral,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, gap: 16 },
  photoSmall: { gap: 9 },
  photoText: { ...pixelText, color: CRT.bg, fontSize: 32, textAlign: 'center', maxWidth: 192 },
  photoTextSmall: { fontSize: 24, maxWidth: 138 },
  camera: { width: 153, height: 108, marginLeft: 12 },
  cameraSmall: { width: 102, height: 72, marginLeft: 8 },
  dim: { opacity: 0.8 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  link: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 9 },
  lock: { width: 15, height: 17 },
  secondary: { ...pixelText, color: CRT.text, fontSize: 21 },
  source: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 6 },
  led: { width: 10, height: 10, borderRadius: 5, backgroundColor: CRT.green },
  offline: { backgroundColor: C.amber },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  item: { ...button, flexBasis: '46%', flexGrow: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 8, paddingHorizontal: 14 },
  pressed: { opacity: 0.75, transform: [{ translateY: 2 }] },
  label: { ...pixelText, fontSize: 23, color: C.plastic },
  note: { ...pixelText, color: C.soft, fontSize: 19, lineHeight: 20 },
  chevron: { color: C.green, fontSize: 26, lineHeight: 28 },
  warn: { color: C.rose },
});
