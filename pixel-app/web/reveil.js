/* Pi alarm. The Pi service schedules and plays it. A browser only shows controls;
   the offline Android page uses its own system Clock integration instead. */
window.PixelReveil = (() => {
  let send, cfg, form, bell, draftVersion, pending, timeout;
  const labels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const pad = n => String(n).padStart(2, '0');
  const list = (n, name) => '<select aria-label="' + name + '">' +
    Array.from({length: n}, (_, i) => '<option>' + pad(i) + '</option>').join('') + '</select>';
  const by = id => document.getElementById(id);
  const buttons = () => [...form.querySelectorAll('[data-day]')];
  const fields = () => [...form.querySelectorAll('select')];
  const available = () => !!cfg;

  function app(opts) {
    if (window.PIXEL_LOCAL) return;
    send = opts.send;
  }

  function build() {
    const css = document.createElement('style');
    css.textContent = `
      .px-alarm { background:var(--desk); color:var(--plastic-hi); width:min(94vw,480px);
        border:1px solid var(--ink); margin:auto; padding:16px; border-radius:20px; font:16px/1.35 var(--f-ui);
        box-sizing:border-box; max-width:96vw; max-height:96vh; overflow:auto }
      .px-alarm::backdrop {background:#080b08ba}
      .px-alarm button,.px-alarm select { font:600 16px var(--f-ui); padding:7px;
        min-height:46px; min-width:46px; border-radius:12px; background:var(--crt); border:1px solid var(--gd);
        color:var(--g); cursor:pointer; touch-action:manipulation }
      .px-alarm button:disabled {opacity:.55}
      .px-alarm select {font:28px var(--f-crt); padding:2px; min-width:52px}
      .px-alarm button[aria-pressed=true],.px-alarm .px-alarm-main { background:var(--g); color:var(--crt) }
      .px-alarm .px-alarm-line {display:flex; align-items:center; justify-content:space-between; gap:5px}
      .px-alarm .px-alarm-title {font-weight:600; font-size:19px}
      .px-alarm .px-alarm-time {display:flex;align-items:center;gap:4px}
      .px-alarm .px-alarm-days {display:flex; gap:5px; margin:5px 0 12px}
      .px-alarm .px-alarm-days button {flex:1; font-size:14px; padding:2px; max-width:90px}
      .px-alarm .px-alarm-text {margin:6px 0 10px; font-size:14px}
      .px-alarm .px-alarm-error {color:var(--amber); font-size:14px; margin-bottom:8px}
      .px-alarm .px-alarm-error:empty {display:none}
      .px-alarm .px-alarm-footer {display:grid;grid-template-columns:1fr 1fr;gap:7px}
      #pixelRing {text-align:center; width:min(96vw,600px); background:var(--crt); color:var(--g)}
      #pixelRing::backdrop {background:var(--crt)}
      #pixelRing .px-alarm-footer button {font-size:clamp(17px,3vw,24px);min-height:74px}
      #pixelRingTime {font:clamp(70px,17vw,136px)/1 var(--f-crt); margin:16px auto; letter-spacing:.03em}
      @media(max-width:350px){.px-alarm {padding:10px}.px-alarm .px-alarm-days {gap:4px}}
    `;
    document.head.append(css);
    form = document.createElement('dialog');
    form.className = 'px-alarm';
    form.id = 'reveil';
    form.hidden = true;
    form.setAttribute('aria-labelledby', 'pxAlarmLabel');
    form.innerHTML = `
      <div class="px-alarm-line"><span class="px-alarm-title" id="pxAlarmLabel">Réveil de Pixel</span>
      <button type="button" id="pxAlarmClose" aria-label="Fermer">×</button></div>
      <div id="pxAlarmNext" class="px-alarm-text" role="status"></div>
      ${['Semaine', 'Week-end'].map((name, i) => `
      <div class="px-alarm-line"><strong>${name}</strong>
        <div class="px-alarm-time">${list(24, 'Heure ' + name)} h ${list(60, 'Minutes ' + name)}</div>
      </div>
      <div class="px-alarm-days">${labels.map((day, d) => (d >= 5) === !!i ?
        '<button type="button" aria-pressed="false" data-day="' + d + '">' + day + '</button>' : '').join('')}</div>
      `).join('')}
      <div class="px-alarm-error" id="pxAlarmError" role="alert"></div>
      <div class="px-alarm-footer"><button type="button" id="pxAlarmTest">Tester le son</button>
        <button type="button" class="px-alarm-main" id="pxAlarmSave">Enregistrer</button></div>`;
    document.body.append(form);
    by('pxAlarmClose').onclick = () => panel(false);
    form.oncancel = () => panel(false);
    for (const btn of buttons()) btn.onclick = () => {
      btn.setAttribute('aria-pressed', btn.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      editing();
    };
    form.onchange = editing;
    by('pxAlarmTest').onclick = () => {
      send('reveil.test');
      by('pxAlarmNext').textContent = 'Écoute l’enceinte de Pixel.';
    };
    by('pxAlarmSave').onclick = () => {
      const t = fields().map(f => f.value);
      pending = {version: draftVersion, days: selectedDays(), times: [t[0] + ':' + t[1], t[2] + ':' + t[3]]};
      lock(true);
      by('pxAlarmNext').textContent = 'Enregistrement sur Pixel…';
      timeout = setTimeout(() => {
        lock(false);
        by('pxAlarmNext').textContent = 'Pas de confirmation. Vérifie la connexion à Pixel.';
      }, 5000);
      send('reveil.set', pending);
    };

    bell = document.createElement('dialog');
    bell.id = 'pixelRing';
    bell.className = 'px-alarm';
    bell.setAttribute('aria-label', 'Réveil de Pixel');
    bell.innerHTML = `
      <strong class="px-alarm-title">Bonjour ! On se lève ?</strong>
      <div id="pixelRingTime"></div><div class="px-alarm-error" id="pxRingIssue"></div>
      <div class="px-alarm-footer"><button type="button" id="pxSnooze">Encore 5 min</button>
      <button type="button" class="px-alarm-main" id="pxStop">Je suis debout</button></div>`;
    document.body.append(bell);
    bell.oncancel = e => e.preventDefault();   // the sound stops when the Pi acknowledges
    by('pxSnooze').onclick = () => send('reveil.snooze', {ring: cfg.ring});
    by('pxStop').onclick = () => send('reveil.stop', {ring: cfg.ring});
  }

  function selectedDays() {
    return buttons().filter(b => b.getAttribute('aria-pressed') === 'true').map(b => Number(b.dataset.day));
  }
  function editing() {
    by('pxAlarmNext').textContent = selectedDays().length ? 'Le réveil sonnera sur le Pi les jours en vert.'
      : 'Aucun jour sélectionné. Enregistrer désactivera le réveil.';
  }
  function lock(disabled) {
    if (!disabled) { clearTimeout(timeout); pending = null; }
    for (const control of [...buttons(), ...fields(), by('pxAlarmSave')]) control.disabled = disabled;
  }
  function summary() {
    return cfg.snooze ? 'Rappel à ' + cfg.next + '. Enregistrer annule le rappel.'
      : cfg.next ? 'Prochaine sonnerie sur le Pi · ' + cfg.day + ' ' + cfg.next
      : 'Choisis les jours où Pixel te réveillera.';
  }
  function panel(open) {
    if (!open) {
      if (form) { lock(false); form.close(); form.hidden = true; }
      return;
    }
    if (!cfg || cfg.ring || form.open) return;
    draftVersion = cfg.version;
    const values = cfg.times.flatMap(t => t.split(':'));
    fields().forEach((el, i) => { el.value = values[i]; });
    for (const el of buttons()) el.setAttribute('aria-pressed', String(cfg.days.includes(Number(el.dataset.day))));
    by('pxAlarmNext').textContent = summary();
    form.hidden = false;
    form.showModal();
  }

  function state(p) {
    if (window.PIXEL_LOCAL || !send) return;
    cfg = p?.reveil || null;
    window.PixelNextAlarm = cfg?.next || '';
    if (!cfg) { if (form) { panel(false); bell.close(); } return; }
    if (!form) build();
    const warning = cfg.error || (cfg.audio === 'error' ? 'Son indisponible. Vérifie l’enceinte et le lecteur audio du Pi.'
      : cfg.audio === 'demo' ? 'Démonstration sans son.' : '');
    by('pxAlarmError').textContent = warning;
    by('pxAlarmTest').disabled = cfg.audio === 'demo';
    if (cfg.ring) {
      if (!bell.open) {
        panel(false);
        by('pixelNight')?.close();
        bell.showModal();
      }
      by('pxRingIssue').textContent = warning;
      by('pixelRingTime').textContent = cfg.clock;
      return;
    }
    if (bell.open) bell.close();
    if (pending && (pending.version !== cfg.version || cfg.error)) {
      const ok = !cfg.error && JSON.stringify(cfg.times) === JSON.stringify(pending.times)
        && JSON.stringify(cfg.days) === JSON.stringify(pending.days);
      lock(false);
      if (ok) { draftVersion = cfg.version; by('pxAlarmNext').textContent = cfg.next ? summary() : 'Réveil désactivé.'; }
      else by('pxAlarmNext').textContent = 'Horaire non confirmé. Rouvre le réveil.';
    }
  }
  return {app, state, available, panel};
})();
