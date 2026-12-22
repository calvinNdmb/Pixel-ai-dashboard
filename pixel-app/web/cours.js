/* The phone's Exos panel shares one photo picker for two different readings.
   Lessons become quizzes on the Pi. Calculations are reviewed, then used as models
   for local, checked exercises (on the Pi or in the standalone Android app). */
window.PixelCours = (() => {
const local = !!window.PIXEL_LOCAL, PAGES_MAX = local ? 1 : 6, SIDE = 1568, DAY = 86400000;
let C = null, busyCur = false, el = null, shown = '', pages = [], titre = '', msg = '', sending = false;
let editor = null, pending = '', reviewed = false;
const $el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
const send = (a, args) => { if (window.PixelExos && PixelExos.send) PixelExos.send(a, args); };
const token = () => { try { return localStorage.getItem('pixel_t'); } catch (e) { return null; } };

async function shrink(file) {                  // a photo as Pixel needs it: 1568 px at most, JPEG, upright
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) {
    const url = URL.createObjectURL(file);
    try { src = await new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = url; }); }
    finally { URL.revokeObjectURL(url); }
  }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight, k = Math.min(1, SIDE / Math.max(w, h));
  const cv = $el('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  if (src.close) src.close();
  return new Promise((ok, ko) => cv.toBlob(b => (b ? ok(b) : ko(new Error('toBlob'))), 'image/jpeg', 0.85));
}
async function add(files) {
  if (sending || !files.length) return;
  sending = true; pending = ''; msg = 'Préparation…'; render(true);
  if (editor) editor.choose([]);
  for (const f of [...files]) {
    if (pages.length >= PAGES_MAX) { msg = local ? 'Une seule page à la fois sur le téléphone.' : 'Six pages au maximum.'; break; }
    if (f.type && !f.type.startsWith('image/')) { msg = 'Choisis une image.'; continue; }
    try { const blob = await shrink(f); pages.push({ blob, url: URL.createObjectURL(blob) }); msg = ''; }
    catch (e) { msg = "Cette photo ne s'ouvre pas : prends-la à nouveau."; }
  }
  sending = false; render(true);
}
function drop(i) { pending = ''; msg = ''; const p = pages.splice(i, 1)[0]; if (p) URL.revokeObjectURL(p.url); render(true); }
function clear() { pending = ''; reviewed = false; pages.forEach(p => URL.revokeObjectURL(p.url)); pages = []; titre = ''; }

async function api(url, body, timeout = 12000) {
  const t = token(), headers = t ? { 'X-Pixel-Token': t } : {};
  if (typeof body === 'string') headers['Content-Type'] = 'application/json';
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeout);
  let result;
  try {
    const r = await fetch(url, { method: body ? 'POST' : 'GET', body, cache: 'no-store', credentials: 'same-origin', headers, signal: controller.signal });
    result = await r.json();
    if (!r.ok && result.ok) result.ok = false;
  } catch {
    throw new Error('Pixel ne répond pas. Vérifie la connexion au Pi et réessaie.');
  } finally { clearTimeout(timer); }
  if (!result.ok) {
    if (url.startsWith('/api/lectures/')) pending = '';
    throw new Error(result.error || 'Pixel ne peut pas traiter cette demande.');
  }
  return result;
}
const post = (action, data) => api('/api/exercices/' + action, JSON.stringify(data));

async function readOnPi() {
  // A lost connection after the upload must not cost a second reading. Retry the status request.
  if (!pending) {
    const fd = new FormData();
    if (!editor && titre.trim()) fd.append('titre', titre.trim());
    pages.forEach((p, i) => fd.append('page', p.blob, `page${i + 1}.jpg`));
    const reply = await api(editor ? '/api/exercices/photo' : '/api/cours', fd, 60000);
    pending = reply.id;
  }
  msg = editor ? 'Pixel repère les calculs…' : 'Pixel lit ton cours…'; render(true);
  const end = Date.now() + 180000;
  while (Date.now() < end) {
    const result = await api('/api/lectures/' + encodeURIComponent(pending));
    if (result.etat === 'lecture') { await new Promise(resolve => setTimeout(resolve, 900)); continue; }
    pending = '';
    if (result.etat === 'pret') return result;
    throw new Error(result.error || 'La photo est illisible. Essaie de te rapprocher.');
  }
  throw new Error('La lecture prend du temps. Vérifie son état dans un instant.');
}
async function readOnPhone() {
  const blob = pages[0].blob;
  if (blob.size > 4 * 1024 * 1024) throw new Error('Cette photo est trop lourde. Prends-la de plus près.');
  const jpeg = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error('Impossible de lire la photo.'));
    reader.readAsDataURL(blob);
  });
  return PixelLocal.lirePhoto([jpeg]);
}
async function upload() {
  if (!pages.length || sending) return;
  sending = true; msg = local ? 'Lecture des calculs…' : 'Envoi à Pixel…'; render(true);
  try {
    const result = await (local ? readOnPhone() : readOnPi());
    if (editor) {
      if (!result.exercices?.length) throw new Error('Aucun calcul lisible. Essaie une autre photo ou saisis le calcul.');
      editor.choose(result.exercices); reviewed = true; msg = '';
    } else { clear(); msg = 'Cours prêt. Tu peux lancer le quiz.'; }
  } catch (e) { msg = e.message; }
  finally { sending = false; render(true); }
}
function cameraReady(ok) {
  msg = ok ? 'Appareil photo autorisé. Touche à nouveau le bouton photo.' : 'Autorise l’appareil photo dans les réglages ou choisis une image dans la galerie.';
  render(true);
}
function openExercises() {
  if (sending || editor) return;
  editor = PixelSimilaires({ post, started() {
    clear(); msg = '';
    document.getElementById('exos')?.scrollIntoView({ block: 'start' });
  } });
  msg = ''; pending = ''; render(true);
  if (window.PIXEL_LANDSCAPE) document.getElementById('exos').scrollTop = 0;
  else el.scrollIntoView({ block: 'start' });
}
function closeExercises() {
  if (!editor || sending) return;
  editor = null; clear(); msg = ''; render(true);
}
async function texte(id, pre, b) {              // what Pixel read: to check it
  if (!pre.hidden) { pre.hidden = true; b.textContent = 'Voir le texte'; return; }
  b.textContent = '…';
  try {
    const j = await api('/api/cours/' + encodeURIComponent(id));
    pre.textContent = j.cours.texte;
  } catch (e) { pre.textContent = e.message; }
  pre.hidden = false; b.textContent = 'Cacher le texte';
}
const left = c => Math.max(1, Math.round((c.fin - Date.now()) / DAY));

function render(force) {
  if (!el) return;
  const lessonsOpen = !!el.querySelector('.ex-lessons[open]');
  const on = (!!C || !!editor) && !busyCur;
  const body = document.getElementById('exBody');
  if (body) body.hidden = !!editor && !busyCur;
  if (window.PIXEL_LANDSCAPE) {
    const title = document.querySelector('#exos .ex-head h2');
    const name = editor && !busyCur ? 'Créer des exercices' : 'Maths';
    if (title && title.textContent !== name) title.textContent = name;
  }
  const shortcut = document.getElementById('exPhotoGo');
  if (shortcut) shortcut.disabled = sending;
  if (el.hidden !== !on) el.hidden = !on;
  if (!on) { shown = ''; return; }
  const key = JSON.stringify([editor ? null : C?.liste, C?.lecture, C?.possible, C?.pourquoi]);
  if (!force && key === shown) return;
  shown = key;
  const out = [], canRead = local ? !!window.ReactNativeWebView : !!C?.possible;
  if (editor) {
    const head = $el('div', 'ex-model-head'), back = $el('button', null, 'Retour');
    back.type = 'button'; back.disabled = sending;
    back.onclick = () => { closeExercises(); document.getElementById('exPhotoGo')?.focus(); };
    const title = !window.PIXEL_LANDSCAPE ? 'Exercices similaires' : pages.length ? 'Ta photo' : 'Avec une photo';
    head.append($el('h3', null, title), back); out.push(head);
    if (!reviewed && !pages.length) out.push($el('p', 'ex-note', 'Cadre juste le calcul, sans ton nom ni ton visage.'));
  } else {
    out.push($el('p', 'ex-note', `Prends ton cours en photo. Pixel te pose des questions dessus pendant ${C.jours || 7} jours.`));
  }
  if (!canRead && !reviewed) out.push($el('p', 'ex-why', local ? 'Ouvre l’appli Android pour lire une photo.' : C?.pourquoi));
  if (C?.lecture && !sending) out.push($el('p', 'ex-lit', 'Pixel lit déjà des photos. Attends un instant.'));
  if (pages.length) {
    const shots = $el('div', 'ex-shots');
    pages.forEach((p, i) => {
      const f = $el('figure'), im = $el('img'), x = $el('button', 'ex-shot-x', '×');
      im.src = p.url; im.alt = `Page ${i + 1}`; x.type = 'button'; x.setAttribute('aria-label', `Enlever la page ${i + 1}`);
      x.onclick = () => drop(i); x.disabled = sending;
      const zoom = $el('button', 'ex-preview');
      zoom.type = 'button'; zoom.append(im); zoom.setAttribute('aria-expanded', 'false');
      zoom.setAttribute('aria-label', `Agrandir ou réduire la page ${i + 1}`);
      zoom.onclick = () => zoom.setAttribute('aria-expanded', String(f.classList.toggle('expanded')));
      f.append(zoom);
      // On the phone there is only one image and “Annuler” already removes it.
      if (!reviewed && !(window.PIXEL_LANDSCAPE && local)) f.append(x);
      shots.append(f);
    });
    out.push(shots);
  }
  if (reviewed) {
    const reset = $el('button', 'ex-reset', 'Changer de photo'); reset.type = 'button';
    reset.onclick = () => { clear(); editor.choose([]); msg = ''; render(true); };
    out.push(reset);
  } else {
    const cam = $el('input'), gal = $el('input');
    cam.type = gal.type = 'file'; cam.accept = gal.accept = 'image/*'; cam.setAttribute('capture', 'environment'); gal.multiple = !local;
    cam.hidden = gal.hidden = true;
    cam.onchange = () => add(cam.files); gal.onchange = () => add(gal.files);
    const big = $el('div', 'ex-big'), can = canRead && !C?.lecture && !sending && pages.length < PAGES_MAX;
    const bCam = $el('button', pages.length ? null : 'main', pages.length ? 'Une autre page' : 'Prendre en photo');
    const bGal = $el('button', null, local ? 'Choisir une photo' : 'Choisir des photos');
    if (window.PIXEL_LANDSCAPE && editor) { bCam.className += ' ex-camera'; bGal.className = 'ex-gallery'; }
    bCam.type = bGal.type = 'button'; bCam.disabled = bGal.disabled = !can;
    bCam.onclick = () => {
      if (window.PixelPhotoPermission && !window.PixelCameraGranted && window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ photo_permission: true }));
      } else cam.click();
    };
    bGal.onclick = () => gal.click();
    big.append(bCam, bGal);
    if (pages.length < PAGES_MAX) out.push(cam, gal, big);
    if (pages.length) {
      if (!editor) {
        const name = $el('input', 'ex-titre'); name.type = 'text'; name.maxLength = 60; name.placeholder = 'Titre (si tu veux)'; name.value = titre;
        name.setAttribute('aria-label', 'Titre du cours'); name.oninput = () => { titre = name.value; }; name.disabled = sending || !!pending;
        out.push(name);
      }
      out.push($el('p', 'ex-note', local ? (window.PIXEL_LANDSCAPE ? 'La photo sera envoyée à Claude pour lire le calcul.' : 'La photo sera envoyée à Claude avec la clé du téléphone.') :
        'Le Pi envoie les photos à Claude pour la lecture. Il ne les enregistre pas sur disque.'));
      const act = $el('div', 'ex-big'), go = $el('button', 'main', pending ? 'Vérifier la lecture' : local ? 'Lire la photo' : 'Envoyer à Pixel');
      const no = $el('button', null, 'Annuler');
      go.type = no.type = 'button'; go.disabled = sending || (!pending && (!canRead || !!C?.lecture)); no.disabled = sending;
      go.onclick = upload; no.onclick = () => { clear(); msg = ''; render(true); };
      act.append(go, no); out.push(act);
    }
  }
  const m = $el('p', 'ex-msg', msg); m.setAttribute('aria-live', 'polite'); out.push(m);
  if (editor && !sending) out.push(editor.root);
  if (!editor && C.liste.length) {
    const ul = $el('ul', 'ex-cours-liste');
    for (const c of C.liste) {
      const li = $el('li'), meta = [c.matiere, c.niveau, `encore ${left(c)} j`, `${c.pages} page${c.pages > 1 ? 's' : ''}`].filter(Boolean).join(' · ');
      const pre = $el('pre', 'ex-texte'); pre.hidden = true;
      const chips = $el('div', 'ex-chips'), q = $el('button', 'main', 'Quiz'), v = $el('button', null, 'Voir le texte'), del = $el('button', null, 'Oublier');
      q.type = v.type = del.type = 'button';
      // The WebSocket may announce a lesson before the upload poll has finished.
      // Wait until its final render so the preview stays open when requested.
      q.disabled = v.disabled = del.disabled = sending || !!C.lecture;
      q.addEventListener('click', () => { send('cours.quiz', { id: c.id }); msg = `Pixel prépare un quiz sur « ${c.titre} »…`; render(true); });
      v.addEventListener('click', () => texte(c.id, pre, v));
      del.addEventListener('click', () => { if (confirm(`Oublier le cours « ${c.titre} » ?`)) send('cours.supprime', { id: c.id }); });
      chips.append(q, v, del);
      li.append($el('b', 'ex-cours-titre', c.titre), $el('span', 'ex-meta', meta));
      if (c.resume) li.append($el('p', 'ex-resume', c.resume));
      li.append(chips, pre); ul.append(li);
    }
    out.push(ul);
  }
  if (editor && window.PIXEL_LANDSCAPE) {
    // Keep a single source of truth for the picker, permissions and retries.
    // Once a photo is chosen, the right side is reserved for its next step.
    const source = $el('div', 'ex-source');
    let split = out.length;
    if (pages.length && !reviewed) split = out.findIndex(node => node.classList.contains('ex-shots')) + 1;
    else if (!sending) split = out.indexOf(editor.root);
    source.append(...out.slice(0, split));
    if (pages.length && !reviewed) {
      const read = $el('div', 'ex-read');
      read.append(...out.slice(split).filter(node => node !== editor.root));
      el.replaceChildren(source, read);
    } else el.replaceChildren(source, ...out.slice(split));
  } else if (editor) el.replaceChildren(...out);
  else {
    const lessons = $el('details', 'ex-lessons');
    lessons.open = lessonsOpen || !!pages.length || sending || !!msg;
    lessons.append($el('summary', null, 'Mes cours' + (C.liste.length ? ' (' + C.liste.length + ')' : '')), ...out);
    el.replaceChildren(lessons);
  }
}

function mount(tries = 0) {                      // exos.js puts #exCours in its panel when the page is ready
  el = document.getElementById('exCours');
  if (!el) { if (tries < 50) setTimeout(() => mount(tries + 1), 200); return; }
  render(true);
}
if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mount()); else setTimeout(mount); }

return {
  state(p) {                                     // exos.js, at each snapshot
    C = p && p.cours && Array.isArray(p.cours.liste) ? p.cours : null;
    const busy = !!(p && p.exos && p.exos.cur);
    if (busy && !busyCur) msg = '';                  // the quiz asked for came: its word is done
    busyCur = busy;
    render(false);
  },
  cameraReady, openExercises, closeExercises,
  get pages() { return pages.length; },
};
})();
