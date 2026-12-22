/* A phone-only timetable. Only reviewed lessons enter storage. The Pi, WebView and
   Android calendar never receive them. A photo lives only for the current import. */
import * as SecureStore from 'expo-secure-store';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import PixelNative from '../modules/pixel-native';
import { CALENDAR_KEY as CALENDAR, DIARY_KEY as KEY, saved } from './appData';
import { decodeDiary, type Homework, MAX_HOMEWORK, mergeHomework } from './homework';
import { HomeworkEditor } from './HomeworkEditor';
import { HomeworkList } from './HomeworkList';
import { AgendaCamera } from './AgendaCamera';
import { LAYER, useBack } from './back';
import { readTimetable } from './claude';
import { ClaudeKey } from './ClaudeKey';
import { LessonEditor } from './LessonEditor';
import { ParentGate } from './ParentGate';
import { ScreenHeader } from './ScreenHeader';
import { C, control, NARROW, panel, pixelText, primary } from './theme';
import { decodeCalendar, defaultCalendar, holidayFor, type SchoolCalendar, weekFor } from './schoolCalendar';
import { SchoolSettings } from './SchoolSettings';
import { compare, conflicts, dateOf, DAYS, isoDay, type Lesson, lessonsOn,
  MAX_LESSONS, mergePhoto, shift, shortDate, weekday } from './timetable';

const rotationWarning = 'Certaines alternances sont illisibles. Ajoute les cours concernés à la main.';
const cycleNeeded = (lessons: Lesson[]) => lessons.some(l => l.week === 'C') ? 3 : lessons.some(l => l.week) ? 2 : 1;
const INTRO = 'pixel_timetable_intro';
export const needsIntroduction = async () => {
  try { return !(await SecureStore.getItemAsync(INTRO)) && !(await SecureStore.getItemAsync(KEY)); }
  catch { return false; }
};

type Step = 'board' | 'source' | 'picking' | 'keyInfo' | 'gate' | 'key' | 'camera' | 'reading' | 'review' | 'error';
type Edit = { index: number; lesson: Lesson };
const reasons = {
  no_key: 'La lecture photo nécessite une clé Claude sur le téléphone.',
  auth: 'La clé Claude a été refusée. Demande à un parent de la vérifier.',
  access: 'La clé ne donne pas accès à la lecture des photos.',
  api: 'Claude ne peut pas lire la photo pour le moment.',
  photo: 'Photo invalide. Reprends une photo de la page.',
  illisible: 'Aucun cours ni devoir lisible. Vérifie les dates et la netteté de la page.',
  network: 'Connexion indisponible. Réessaie avec Internet.',
  timeout: 'La lecture a pris trop de temps. Réessaie plus tard.',
  refusal: 'La photo n’a pas pu être lue. Cadre seulement les cours ou les devoirs.',
  rate: 'Trop de demandes. Réessaie dans quelques minutes.',
  long: 'Il y a trop de texte. Photographie une seule partie de la page.',
};

function Button({ label, press, accent = false, disabled = false, description }: {
  label: string; press(): void; accent?: boolean; disabled?: boolean; description?: string;
}) {
  return (
    <Pressable onPress={press} accessibilityRole="button" disabled={disabled} accessibilityLabel={description ?? label}
      style={({ pressed }) => [s.button, accent && s.accent, (pressed || disabled) && s.dim]}>
      <Text style={[s.buttonLabel, accent && s.dark]}>{label}</Text>
    </Pressable>
  );
}

function LessonRow({ lesson, edit, review = false, warning = false }: {
  lesson: Lesson; edit(): void; review?: boolean; warning?: boolean;
}) {
  const when = lesson.date ? shortDate(lesson.date) + '/' + lesson.date.slice(2, 4) : DAYS[lesson.day - 1] + (lesson.week ? ' · ' + lesson.week : '');
  const stack = useWindowDimensions().width < NARROW;      // the subject on its own line
  const hour = <Text style={s.hour}>{lesson.start}{lesson.end ? ' – ' + lesson.end : ''}</Text>;
  const subject = <Text style={[s.subject, stack && s.whole, warning && s.gold]}>{lesson.subject}</Text>;
  const repeat = <Text style={s.muted}>{review ? when : lesson.date ? 'Ce jour' : lesson.week ? 'Semaine ' + lesson.week : 'Chaque semaine'}</Text>;
  return (
    <Pressable onPress={edit} accessibilityRole="button" accessibilityHint="Modifier le cours"
      style={({ pressed }) => [s.lesson, warning && s.alert, pressed && s.dim]}>
      {stack ? <View style={s.grow}>{subject}<View style={s.under}>{hour}{repeat}</View></View> : <>{hour}{subject}{repeat}</>}
      <Text style={s.arrow}>›</Text>
    </Pressable>
  );
}

function Week({ selected, select, today, calendar }: { calendar: SchoolCalendar; selected: string; select(value: string): void; today: string }) {
  const monday = shift(selected, 1 - weekday(dateOf(selected)));
  const short = useWindowDimensions().width < NARROW;      // 22, not 22/12: the whole date is written below
  return (
    <View style={s.week}>
      <Button label="‹" description="Semaine précédente" press={() => select(shift(selected, -7))} />
      {DAYS.map((day, i) => {
        const date = shift(monday, i), active = selected === date, holiday = holidayFor(calendar, date);
        return (
          <Pressable key={day} onPress={() => select(date)} accessibilityRole="button" accessibilityState={{ selected: active }}
            accessibilityLabel={day + ' ' + shortDate(date) + (holiday ? ' · ' + holiday.label : '')}
            style={({ pressed }) => [s.day, date === today && s.today, active && s.accent, pressed && s.dim]}>
            <Text style={[s.date, !!holiday && s.gold, active && s.dark]}>{day.slice(0, 3)}</Text>
            <Text style={[s.date, active && s.dark]}>{short ? date.slice(8) : shortDate(date)}</Text>
          </Pressable>
        );
      })}
      <Button label="›" description="Semaine suivante" press={() => select(shift(selected, 7))} />
    </View>
  );
}

type Props = { initial: boolean; homeworkOnly?: boolean; onClose(): void; onMaths?: () => void };
export function Agenda({ initial, homeworkOnly, onClose, onMaths }: Props) {
  const stack = useWindowDimensions().width < NARROW;
  const [work, setWork] = useState<Homework[]>([]);
  const [draftWork, setDraftWork] = useState<Homework[]>([]);
  const [editingWork, setEditingWork] = useState<Homework>();
  const [photo, setPhoto] = useState<string>();
  const [gallery, setGallery] = useState(false);
  const picking = useRef(false);
  const [lessons, setLessons] = useState<Lesson[]>();
  const [today, setToday] = useState(() => isoDay());
  const [date, setDate] = useState(today);
  const [calendar, setCalendar] = useState(() => defaultCalendar(today));
  const [configured, setConfigured] = useState(false);
  const [settings, setSettings] = useState(false);
  const [ambiguous, setAmbiguous] = useState(false);
  const [step, setStep] = useState<Step>('board');
  const [edit, setEdit] = useState<Edit>();
  const [draft, setDraft] = useState<Lesson[]>([]);
  const [replace, setReplace] = useState(false);
  const [skipped, setSkipped] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const request = useRef<AbortController | null>(null);
  const writing = useRef(false);

  useEffect(() => {
    let alive = true;
    Promise.all([SecureStore.getItemAsync(KEY), SecureStore.getItemAsync(CALENDAR)]).then(([value, raw]) => {
      if (!alive) return;
      const diary = decodeDiary(value);
      const plan = decodeCalendar(raw, isoDay());
      setCalendar(plan);
      setConfigured(!!raw);
      setWork(diary.homework);
      setLessons(diary.lessons);
    }).catch(() => { if (alive) setError('Impossible d’ouvrir ton agenda. Ferme Pixel et réessaie.'); });
    if (initial) SecureStore.setItemAsync(INTRO, '1').catch(() => {});
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background') setStep(current => current === 'gate' || current === 'key' ? 'keyInfo' : current);
    });
    return () => { alive = false; sub.remove(); request.current?.abort(); request.current = null; };
  }, [initial]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = isoDay();
      if (today !== now) {
        setToday(now);
        setDate(current => current === today ? now : current);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [today]);

  const board = () => {
    request.current?.abort();
    request.current = null;
    setStep('board'); setEdit(undefined); setDraft([]); setError('');
    setPhoto(undefined); setDraftWork([]); setEditingWork(undefined);
  };
  const back = () => {
    if (writing.current || picking.current) return;
    if (editingWork) { setEditingWork(undefined); return; }
    if (edit) { setEdit(undefined); return; }
    if (step === 'board') onClose();
    else if (step === 'review') Alert.alert('Abandonner la lecture ?', 'Ton agenda ne changera pas.', [
      { text: 'Continuer', style: 'cancel' }, { text: 'Abandonner', onPress: board },
    ]);
    else board();
  };
  useBack(LAYER.menu, back);

  const camera = () => { setPhoto(undefined); setGallery(false); setStep('camera'); };
  const pick = async () => {
    if (picking.current) return;
    picking.current = true;
    setStep('picking');
    try {
      const jpeg = await PixelNative?.pickAgendaPhoto();
      if (jpeg === undefined) throw new Error('No picker');
      if (!jpeg) { setStep(photo ? 'camera' : step); return; }
      setGallery(true); setPhoto(jpeg); setStep('camera');
    } catch {
      setError('Impossible d’ouvrir cette image. Choisis une autre photo ou une capture d’écran.');
      setStep('error');
    } finally { picking.current = false; }
  };
  const read = async (jpeg: string) => {
    if (request.current) return;
    const stop = new AbortController();
    request.current = stop;
    setStep('reading');
    const result = await readTimetable(jpeg, stop, isoDay()).catch(() => ({ error: 'network' as const }));
    if (request.current !== stop) return;
    request.current = null;
    if (result.error === 'no_key') {
      // Return to the preview after parental setup. No automatic upload.
      setPhoto(jpeg); setStep('keyInfo'); return;
    }
    setPhoto(undefined);
    const tasks = 'homework' in result ? result.homework ?? [] : [];
    const courses = 'lessons' in result ? result.lessons ?? [] : [];
    const unclear = 'ambiguousWeeks' in result && !!result.ambiguousWeeks;
    setAmbiguous(unclear);
    if (!courses.length && !tasks.length) {
      setError(unclear ? rotationWarning : reasons[result.error ?? 'illisible']); setStep('error'); return;
    }
    setDraftWork(mergeHomework([], tasks));
    setDraft(courses.sort(compare)); setReplace(false); setSkipped('skipped' in result ? result.skipped ?? 0 : 0);
    setStep('review');
  };
  const saveSettings = async (value: SchoolCalendar) => {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    try {
      await SecureStore.setItemAsync(CALENDAR, JSON.stringify(value));
      saved();
      setCalendar(value); setConfigured(true); setSettings(false);
    } catch { Alert.alert('Enregistrement impossible', 'Réessaie avant de quitter cet écran.'); }
    finally { writing.current = false; setSaving(false); }
  };
  const save = async (next: Lesson[], focus?: Lesson, homework = work, due = '') => {
    if (writing.current) return;
    if (homework.length > MAX_HOMEWORK) return Alert.alert('Agenda plein', 'Supprime quelques anciens devoirs.');
    if (next.length > MAX_LESSONS) return Alert.alert('Agenda plein', 'Supprime quelques anciens cours avant d’en ajouter.');
    if (conflicts(next) >= 0) return Alert.alert('Deux cours en même temps', 'Corrige les horaires qui se chevauchent.');
    const clean = next.map(l => ({ date: l.date, day: l.day, start: l.start, end: l.end, subject: l.subject, ...(l.week ? { week: l.week } : {}) })).sort(compare);
    writing.current = true;
    setSaving(true);
    try {
      await SecureStore.setItemAsync(KEY, JSON.stringify({ lessons: clean, homework }));
      saved();
      setWork(homework); setLessons(clean);
      if (due) setDate(due);
      else if (focus) {
        let target = focus.date || shift(date, focus.day - weekday(dateOf(date)));
        // A newly saved rotation may not run this week. Show its next occurrence.
        if (!focus.date) {
          for (let i = 0; i < 53; i++) {
            if ((!focus.week || weekFor(calendar, target) === focus.week) && !holidayFor(calendar, target)) break;
            target = shift(target, 7);
          }
        }
        setDate(target);
      }
      if (homeworkOnly && step === 'review' && draft.length && !draftWork.length) {
        Alert.alert('Cours enregistrés', 'Retrouve-les dans Ma journée → Mon agenda.');
      }
      board();
    } catch { Alert.alert('Enregistrement impossible', 'Réessaie avant de quitter cet écran.'); }
    finally { writing.current = false; setSaving(false); }
  };

  if (!lessons) return <View style={s.center}>{error ? <>
    <Text style={s.muted}>{error}</Text><Button label="Fermer" press={onClose} />
  </> : <ActivityIndicator color={C.green} />}</View>;
  if (saving) return <View style={s.center}><ActivityIndicator color={C.green} /><Text style={s.muted}>Enregistrement…</Text></View>;
  if (settings) return <SchoolSettings calendar={calendar} date={date} minCycle={cycleNeeded(lessons)}
    onClose={() => setSettings(false)} onSave={saveSettings} />;
  const openSettings = () => setSettings(true);
  const addWork = () => setEditingWork({ subject: '', date: homeworkOnly ? shift(today, 1) : date, task: '' });
  const toggle = (item: Homework) => save(lessons, undefined, work.map(w => w === item ? { ...w, done: !w.done } : w));
  if (editingWork) {
    const review = step === 'review', list = review ? draftWork : work;
    const apply = (value?: Homework) => {
      const next = mergeHomework(list.filter(w => w !== editingWork), value ? [value] : []);
      if (!review) return save(lessons, undefined, next, value?.date);
      setDraftWork(next); setEditingWork(undefined);
    };
    return <HomeworkEditor item={editingWork} draft={review} onSave={apply} onCancel={() => setEditingWork(undefined)}
      onDelete={list.includes(editingWork) ? () => apply() : undefined} />;
  }
  if (edit) {
    const apply = (lesson?: Lesson) => {
      const list = (step === 'review' ? draft : lessons).filter((_, i) => i !== edit.index);
      if (lesson) list.push(lesson);
      if (step !== 'review') return save(list, lesson);
      setDraft(list.sort(compare)); setEdit(undefined);
    };
    return <LessonEditor cycle={calendar.cycle} draft={step === 'review'} lesson={edit.lesson} onCancel={() => setEdit(undefined)} onSave={apply}
      onDelete={edit.index < 0 ? undefined : () => apply()} />;
  }
  if (step === 'gate') return <ParentGate onClose={() => setStep('keyInfo')}
    onUnlock={() => setStep(current => current === 'gate' ? 'key' : current)} />;
  if (step === 'key') return <ClaudeKey onClose={board} onSaved={() => setStep(current => current === 'key' ? 'camera' : current)} />;
  if (step === 'picking') return <View style={s.center}><ActivityIndicator color={C.green} /><Text style={s.muted}>Ouverture de la photo…</Text></View>;
  if (step === 'camera') return <AgendaCamera image={photo} onChangePhoto={gallery ? pick : undefined} onCancel={board} onRead={read} />;
  if (step === 'reading') return (
    <View style={s.center}>
      <ActivityIndicator color={C.green} /><Text style={s.heading}>Lecture de l’agenda…</Text>
      <Text style={s.muted}>Tu pourras vérifier les cours et les devoirs avant de les enregistrer.</Text>
      <Button label="Annuler" press={board} />
    </View>
  );
  if (step === 'keyInfo' || step === 'error') return (
    <View style={s.fill}>
      <ScreenHeader onBack={board} title={step === 'keyInfo' ? 'Activer la photo' : 'Lecture impossible'} />
      <ScrollView contentContainerStyle={s.center}>
        <Text style={[s.muted, s.explanation]}>{step === 'keyInfo'
          ? 'Pour lire ton agenda, un parent doit enregistrer une clé Claude sur ce téléphone. Anthropic facture les lectures. Tu peux aussi saisir tes cours et tes devoirs gratuitement.'
          : error}</Text>
        <View style={s.actions}>
          <Button label={step === 'keyInfo' ? 'Espace parents' : 'Réessayer'} accent
            press={step === 'keyInfo' ? () => setStep('gate') : () => setStep('source')} />
          <Button label="Retour à l’agenda" press={board} />
        </View>
      </ScrollView>
    </View>
  );
  const add = () => setEdit({ index: -1, lesson: {
    day: weekday(dateOf(date)), date: calendar.cycle > 1 && !holidayFor(calendar, date) ? '' : date,
    start: '', end: '', subject: '',
  } });
  if (step === 'review') {
    const merged = mergePhoto(lessons, draft, replace);
    const conflict = conflicts(merged.lessons);
    const clash = merged.lessons[conflict];
    const canReplace = mergePhoto(lessons, draft, true).replaced > 0;
    const uncertain = draft.some(l => l.uncertain) || draftWork.some(h => h.uncertain);
    const needCycle = cycleNeeded(draft) > calendar.cycle;
    const incomplete = draftWork.some(h => !h.subject || !h.date);
    const count = draft.length + draftWork.length;
    const commit = () => {
      const checked = draftWork.map(({ task, date, subject }) => ({ task, date, subject }));
      return save(merged.lessons, draft[0], mergeHomework(work, checked), checked[0]?.date);
    };
    return (
      <View style={s.fill}>
        <View style={[s.toolbar, stack && s.wrap]}>
          <View style={stack ? s.line1 : s.fill}><ScreenHeader title="Vérifie la lecture" onBack={back} /></View>
          <Button label={`Enregistrer (${count})`} accent disabled={!count || incomplete || needCycle || conflict >= 0} press={commit} />
        </View>
        <ScrollView contentContainerStyle={s.list}>
          <Text style={s.muted}>Touche une ligne pour la corriger avant d’enregistrer.</Text>
          {ambiguous ? <Text style={s.gold}>{rotationWarning}</Text> : null}
          {needCycle ? <>
            <Text style={s.gold}>Choisis le rythme des cours et indique un lundi de semaine A.</Text>
            <Button label="Semaines et vacances" press={openSettings} />
          </> : null}
          {incomplete ? <Text style={s.gold}>Complète les dates et les matières manquantes.</Text> : null}
          {uncertain || skipped ? <Text style={s.gold}>{uncertain ? 'Vérifie les lignes en jaune. ' : ''}
            {skipped ? 'Des lignes invalides ou en double ont été écartées.' : ''}</Text> : null}
          {draftWork.length ? <>
            <Text style={s.dayName}>Devoirs à rendre</Text>
            <HomeworkList items={draftWork} today={today} edit={setEditingWork} review />
          </> : null}
          {draft.length ? <Text style={s.dayName}>Cours · sans date ni lettre, le cours revient chaque semaine</Text> : null}
          {canReplace ? <>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: replace }} onPress={() => setReplace(!replace)} style={s.option}>
              <Text style={s.buttonLabel}>{replace ? '☑' : '☐'} Remplacer les journées lues en entier</Text>
            </Pressable>
            <Text style={s.muted}>{merged.replaced} cours remplacé{merged.replaced === 1 ? '' : 's'}. Les autres seront conservés.</Text>
          </> : null}
          {clash ? <Text style={s.gold}>Chevauchement avec {clash.subject} à {clash.start}. Corrige les horaires.</Text> : null}
          {draft.map((lesson, index) => <LessonRow lesson={lesson} key={index} review warning={lesson.uncertain}
            edit={() => setEdit({ lesson, index })} />)}
          <View style={s.actions}>
            <Button label="+ Devoir" press={addWork} /><Button label="+ Cours" press={add} />
          </View>
        </ScrollView>
      </View>
    );
  }
  const empty = homeworkOnly ? !work.length : !lessons.length && !work.length && !configured;
  if (step === 'source' || empty) return (
    <ScrollView style={s.fill} contentContainerStyle={[s.intro, stack && s.introStack]}>
      <View style={[s.introText, stack && s.stacked]}>
        <Image source={homeworkOnly ? require('../assets/menu/book.png') : require('../assets/menu/calendar.png')} accessible={false} style={s.icon} resizeMode="contain" />
        <Text style={s.heading} accessibilityRole="header">{homeworkOnly ? 'Mes devoirs' : 'Ton agenda'}</Text>
        <Text style={s.muted}>{homeworkOnly ? 'Montre la page de tes devoirs avec les dates.' : 'Choisis une photo de ton emploi du temps ou de tes devoirs.'} Masque les noms et les visages.</Text>
        {!homeworkOnly && step === 'board' ? <Button label="Semaines et vacances" press={openSettings} /> : null}
      </View>
      <View style={[s.choices, stack && s.stacked]}>
        <Button label="Choisir une photo" press={pick} accent />
        <Button label="Prendre une photo" press={camera} />
        {step !== 'source' ? <View style={s.actions}>
          <Button label="+ Devoir" press={addWork} />
          {homeworkOnly ? onMaths && <Button label="Maths" press={onMaths} /> : <Button label="+ Cours" press={add} />}
        </View> : null}
        <Button label={initial && step !== 'source' ? 'Plus tard' : 'Retour'} press={step === 'source' ? board : onClose} />
      </View>
    </ScrollView>
  );
  if (homeworkOnly) {
    const due = work.filter(h => !h.done), finished = work.filter(h => h.done);
    return (
      <View style={s.fill}>
        <View style={[s.toolbar, stack && s.wrap]}>
          <View style={stack ? s.line1 : s.fill}><ScreenHeader title="Mes devoirs" onBack={back} /></View>
          {onMaths ? <Button label="Maths" press={onMaths} /> : null}
          <Button label="+ Devoir" press={addWork} />
          <Button label="Photo" press={() => setStep('source')} accent />
        </View>
        <ScrollView contentContainerStyle={s.list}>
          {due.length ? <Text style={s.dayName}>À faire ({due.length})</Text> :
            <Text style={s.muted}>Tout est fait !</Text>}
          <HomeworkList items={due} today={today} edit={setEditingWork} toggle={toggle} />
          {finished.length ? <Text style={s.dayName}>Terminés</Text> : null}
          <HomeworkList items={finished} today={today} edit={setEditingWork} toggle={toggle} />
        </ScrollView>
      </View>
    );
  }
  const due = work.filter(item => item.date === date);
  const holiday = holidayFor(calendar, date);
  const week = weekFor(calendar, date);
  const visible = lessonsOn(lessons, date, week, !!holiday);
  return (
    <View style={s.fill}>
      <View style={[s.toolbar, stack && s.wrap]}>
        <View style={stack ? s.line1 : s.fill}><ScreenHeader title="Mon agenda" onBack={back} /></View>
        <Button label="+ Devoir" press={addWork} /><Button label="+ Cours" press={add} />
        <Button label="Photo" description="Mettre à jour par photo" press={() => setStep('source')} accent />
      </View>
      <Week calendar={calendar} selected={date} select={setDate} today={today} />
      <ScrollView key={date} contentContainerStyle={s.list}>
        <View style={s.line}>
          <View style={s.grow}>
            <Text style={s.dayName}>{date === today ? 'Aujourd’hui' : DAYS[weekday(dateOf(date)) - 1]} · {shortDate(date)}/{date.slice(0, 4)}</Text>
            {holiday ? <Text style={s.gold}>{holiday.label}</Text> : week ? <Text style={s.weekLabel}>Semaine {week}</Text> : null}
          </View>
          <Button label="Semaines et vacances" press={openSettings} />
          {date !== today ? <Button label="Aujourd’hui" press={() => setDate(today)} /> : null}
        </View>
        {due.length ? <>
          <Text style={s.dayName}>Devoirs</Text>
          <HomeworkList items={due} today={today} edit={setEditingWork} toggle={toggle} />
          <Text style={s.dayName}>Cours</Text>
        </> : null}
        {visible.length ? visible.map(lesson => <LessonRow lesson={lesson} key={lesson.start}
          edit={() => setEdit({ lesson, index: lessons.indexOf(lesson) })} />) : <Text style={s.muted}>Aucun cours ce jour.</Text>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.desk },
  center: { flexGrow: 1, backgroundColor: C.desk, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 18 },
  introStack: { flexDirection: 'column', justifyContent: 'center' },
  stacked: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', width: '100%' },
  intro: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 20, padding: 16,
    width: '100%', maxWidth: 920, alignSelf: 'center' },
  introText: { flex: 1, gap: 9 },
  icon: { width: 66, height: 56 },
  choices: { ...panel, flex: 1, padding: 12, gap: 8 },
  heading: { ...pixelText, color: C.green, fontSize: 33, textTransform: 'uppercase' },
  dayName: { ...pixelText, color: C.plastic, fontSize: 22 },
  muted: { ...pixelText, color: C.soft, fontSize: 19, lineHeight: 20 },
  explanation: { maxWidth: 520, textAlign: 'center', fontSize: 21, lineHeight: 23 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  button: { ...control, minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 9, paddingVertical: 5 },
  buttonLabel: { ...pixelText, color: C.plastic, fontSize: 21, textAlign: 'center' },
  accent: primary,
  dark: { color: C.desk },
  dim: { opacity: 0.55 },
  toolbar: { flexDirection: 'row', gap: 6, paddingRight: 12, alignItems: 'center' },
  wrap: { flexWrap: 'wrap', justifyContent: 'flex-end' },
  line1: { width: '100%' },
  week: { flexDirection: 'row', gap: 5, paddingVertical: 5, paddingHorizontal: 12 },
  day: { ...control, flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  today: { borderColor: C.green },
  date: { ...pixelText, color: C.plastic, fontSize: 18, lineHeight: 20 },
  list: { paddingHorizontal: 12, paddingVertical: 8, gap: 7, width: '100%', maxWidth: 1000, alignSelf: 'center' },
  grow: { flex: 1 },
  whole: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  under: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  weekLabel: { ...pixelText, color: C.green, fontSize: 20 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 7, minHeight: 32 },
  lesson: { ...panel, minHeight: 54, flexDirection: 'row', gap: 12, paddingHorizontal: 12,
    paddingVertical: 7, alignItems: 'center' },
  hour: { ...pixelText, fontSize: 22, color: C.blue, minWidth: 118 },
  subject: { ...pixelText, flex: 1, fontSize: 23, color: C.plastic },
  arrow: { fontSize: 24, color: C.green },
  alert: { borderColor: C.amber },
  gold: { ...pixelText, color: C.amber, fontSize: 19 },
  option: { ...control, minHeight: 48, justifyContent: 'center', alignItems: 'flex-start', paddingHorizontal: 14 },
});
