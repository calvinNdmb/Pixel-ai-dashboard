/* The small Android home. The clock and empty space are a large menu target.
   The canvas stays interactive for Pixel's gestures, games and reactions. */
window.PixelCompanion = (() => {
  let api, active = false, tip, hideTip, alarm, clock, timer, state, skew = 0;
  const pad = n => String(n).padStart(2, '0');
  const pocket = () => document.body.classList.contains('poche');
  const write = (target, value) => { if (target.textContent !== value) target.textContent = value; };
  function refresh(snapshot) {
    if (snapshot) { state = snapshot.timer; skew = (snapshot.server_now || Date.now()) - Date.now(); }
    if (!active) return;
    const d = new Date();
    write(clock, pad(d.getHours()) + ':' + pad(d.getMinutes()));
    const next = window.PixelNextAlarm;
    const valid = typeof next === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(next);
    alarm.style.visibility = valid ? 'visible' : 'hidden';
    write(alarm.lastElementChild, valid ? next : '');
    if (timer.open && state) {
      const remaining = Math.max(0, Math.ceil(state.running ? (state.ends_at - Date.now() - skew) / 1000 : state.left));
      write(timer.querySelector('output'), pad(Math.floor(remaining / 60)) + ':' + pad(remaining % 60));
      write(timer.querySelector('.toggle'), state.running ? 'Pause' : remaining ? 'Démarrer' : 'Recommencer');
    }
  }
  function hint() {
    if (!active || pocket()) return;
    tip.classList.add('visible');
    clearTimeout(hideTip);
    hideTip = setTimeout(() => tip.classList.remove('visible'), 6000);
  }
  function closeTimer() { if (timer) { timer.close(); timer.hidden = true; } }
  function buildTimer() {
    timer = document.createElement('dialog');
    timer.id = 'compTimer';
    timer.hidden = true;
    timer.setAttribute('aria-label', 'Minuteur');
    timer.innerHTML = '<h2>Minuteur</h2><output aria-live="off"></output>' +
      '<button class="toggle"></button><div><button>+ 5 min</button><button>Réinitialiser</button></div><button>Fermer</button>';
    const [toggle, add, reset, close] = timer.querySelectorAll('button');
    toggle.onclick = () => api.send('timer.toggle');
    add.onclick = () => api.send('timer.add', { minutes: 5 });
    reset.onclick = () => api.send('timer.reset');
    close.onclick = closeTimer;
    timer.oncancel = closeTimer;
    document.body.append(timer);
  }
  function start() {
    if (!api || active) return;
    active = true;
    window.PIXEL_COMPANION = true;
    document.body.classList.add('companion');
    const monitor = document.querySelector('.monitor');
    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'comp-head';
    head.innerHTML = '<time></time><span class="comp-alarm"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0M12 2V1"/></svg><span></span></span>';
    head.setAttribute('aria-label', 'Ouvrir le menu de Pixel');
    clock = head.firstElementChild;
    alarm = head.lastElementChild;
    alarm.setAttribute('aria-label', 'Prochain réveil');
    tip = document.createElement('span');
    tip.className = 'comp-tip';
    tip.textContent = 'Touche l’heure pour ouvrir le menu';
    monitor.prepend(head);
    monitor.append(tip);
    monitor.addEventListener('click', e => {
      if (!pocket() && !e.target.closest('.recess')) api.menu();
    });
    buildTimer();
    function orient() {
      window.PixelPortraitClock = !pocket();
      if (pocket() && timer.open) closeTimer();
    }
    new MutationObserver(orient).observe(document.body, { attributeFilter: ['class'] });
    orient();
    api.activate();
    if (document.querySelector('#exos:not([hidden])')) window.PixelExos?.panel(false);
    refresh();
    hint();
    setInterval(() => { if (!document.hidden) refresh(); }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  }
  return {
    init(options) { api = options; }, menu() { api.menu(); }, start, get active() { return active; }, hint, refresh, closeTimer,
    timer() { timer.hidden = false; timer.showModal(); refresh(); },
  };
})();
