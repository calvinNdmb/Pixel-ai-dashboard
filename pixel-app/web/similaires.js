/* One editable model. The Pi (or the phone's own game) determines the skill and computes
   every answer. A photo is never saved here, even when the user bookmarks a calculation. */
window.PixelSimilaires = function ({ post, started }) {
  const local = !!window.PIXEL_LOCAL, key = 'pixel.exos.modeles';
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  function button(text, fn, cls) {
    const b = make('button', cls, text);
    b.type = 'button'; b.addEventListener('click', fn); return b;
  }
  function select(id, name, options, value) {
    const label = make('label', null, name), field = make('select');
    field.id = id;
    for (const [v, text] of options) field.add(new Option(text, v));
    field.value = value; label.append(field); return label;
  }

  const root = make('section', 'ex-model'), sources = make('div', 'ex-chips ex-sources');
  const input = make('input', 'ex-titre'), description = make('p', 'ex-skill');
  const go = button('', start, 'main'), keep = button('Garder ce modèle', bookmark);
  const library = make('details', 'ex-library'), error = make('p', 'ex-why');
  let active = null, serial = 0, timer, starting = false, uncertain = false;
  let saved = [];
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data)) saved = data.filter(x => typeof x === 'string' && x.length <= 80).slice(0, 20);
  } catch { /* private browsing, or old data */ }

  input.id = 'exExpression'; input.placeholder = '38 + 27'; input.maxLength = 80;
  input.autocomplete = 'off'; input.spellcheck = false;
  input.addEventListener('input', () => { uncertain = false; check(300); });
  const manual = window.PIXEL_LANDSCAPE ? 'Ou écris ton calcul' : 'Ou tape ton calcul';
  const label = make('label', null, manual);
  label.htmlFor = input.id;
  const settings = make('div', 'ex-options');
  settings.append(
    select('exCount', 'Exercices', Array.from({ length: 10 }, (_, i) => [i + 1, i + 1]), '5'),
    select('exDifficulty', 'Difficulté', [['identique', 'Même niveau'], ['facile', 'Plus facile'], ['difficile', 'Plus difficile'], ['auto', 'Automatique']], 'identique')
  );
  const autoNote = make('p', 'ex-note', 'La première série garde le niveau du modèle. La suivante s’adapte à tes réponses et aux indices utilisés.');
  autoNote.hidden = true;
  const count = settings.querySelector('#exCount'), difficulty = settings.querySelector('#exDifficulty');
  const options = make('details', 'ex-adjust'), summary = make('summary');
  options.append(summary, settings, autoNote, keep);
  function updateOptions() {
    go.textContent = 'Lancer ' + count.value + (count.value === '1' ? ' exercice' : ' exercices');
    summary.textContent = 'Options · ' + difficulty.selectedOptions[0].textContent;
    autoNote.hidden = difficulty.value !== 'auto';
  }
  count.onchange = difficulty.onchange = updateOptions;
  updateOptions();
  error.hidden = true; error.setAttribute('role', 'alert');
  go.id = 'exStartSeries'; go.disabled = keep.disabled = true;
  description.id = 'exSkill'; description.setAttribute('aria-live', 'polite'); input.setAttribute('aria-describedby', description.id);
  sources.setAttribute('aria-label', 'Calculs repérés');
  const choices = make('p', 'ex-note', 'Choisis un calcul');
  choices.hidden = true;
  root.append(choices, sources, label, input, description, error, go, options, library);
  renderLibrary();

  function report(message = '') { error.textContent = message; error.hidden = !message; }
  function sync() {
    go.hidden = options.hidden = !input.value.trim();
    go.disabled = !active || starting;
    const kept = active && saved.includes(active.expression);
    keep.disabled = go.disabled || !!kept;
    keep.textContent = kept ? 'Modèle enregistré' : 'Garder ce modèle';
    for (const b of sources.children) b.setAttribute('aria-pressed', String(b.dataset.value === input.value));
  }
  function check(delay) {
    clearTimeout(timer);
    const id = ++serial, expression = input.value.trim();
    active = null; report(); sync();
    description.textContent = expression ? 'Vérification…' : window.PIXEL_LANDSCAPE ? 'Utilise +, −, × ou ÷. Pixel changera les nombres.' : '';
    if (!expression) return;
    timer = setTimeout(async () => {
      try {
        const profile = local ? PixelLocal.analyse(expression) : await post('analyse', { expression });
        if (id !== serial) return;
        active = profile;
        description.textContent = (uncertain ? 'Lecture incertaine, vérifie le calcul. ' : '') + profile.description;
      } catch (e) {
        if (id !== serial) return;
        description.textContent = '';
        report(e.message);
      }
      sync();
    }, delay);
  }
  function use(expression, incertain = false) {
    if (starting) return;
    input.value = expression; uncertain = incertain; check(0);
  }
  function choose(items) {
    choices.hidden = sources.hidden = items.length < 2;
    label.textContent = items.length ? 'Vérifie le calcul' : manual;
    sources.replaceChildren();
    for (const { expression, incertain } of items) {
      const b = button(expression + (incertain ? ' ?' : ''), () => use(expression, incertain));
      b.dataset.value = expression;
      sources.append(b);
    }
    if (items.length) use(items[0].expression, items[0].incertain);
    else use('');
  }
  function save(list) {
    try { localStorage.setItem(key, JSON.stringify(list)); }
    catch { report('Impossible de modifier les modèles sur ce téléphone.'); return; }
    saved = list; renderLibrary(); sync();
  }
  function bookmark() {
    if (!active || starting) return;
    if (saved.length >= 20) return report('Tu as déjà 20 modèles. Supprime un modèle pour en garder un autre.');
    save([active.expression, ...saved]);
  }
  function renderLibrary() {
    library.hidden = !saved.length;
    library.replaceChildren(make('summary', null, 'Mes modèles (' + saved.length + ')'),
      make('p', 'ex-note', 'Calculs gardés sur cet appareil, sans les photos.'));
    for (const expression of saved) {
      const row = make('div', 'ex-library-row');
      const remove = button('Retirer', () => { report(); save(saved.filter(x => x !== expression)); });
      remove.setAttribute('aria-label', 'Retirer ' + expression);
      row.append(button(expression, () => { use(expression); input.scrollIntoView({ block: 'center' }); }), remove);
      library.append(row);
    }
  }
  async function start() {
    if (!active || starting) return;
    starting = true; sync(); report();
    const data = { expression: active.expression, nombre: Number(count.value), difficulte: difficulty.value };
    try {
      if (local) PixelLocal.similaires(data);
      else await post('serie', data);
      started();
    } catch (e) { report(e.message); }
    finally { starting = false; sync(); }
  }
  check(0);
  return { root, choose };
};
