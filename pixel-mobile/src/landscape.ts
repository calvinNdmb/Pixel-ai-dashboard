/* One Android layout for the packaged page and for a Pi already installed at home.
   The Pi can still serve the earlier web UI, so keep this adapter with the APK.
   On Android before-content injection can arrive late. Install again at load, idempotently. */
import { companionStyles } from './companionStyles';
import { timerStyles } from './timerStyles';
import { exerciseStyles } from './exerciseStyles';

// PIXEL_APP: this app opens its own screens for the page ({ouvre}, since 1.6); without it the page asks for the menu.
export const landscapeBoot = 'window.PIXEL_COMPANION=true;window.PIXEL_LANDSCAPE=true;window.PIXEL_APP=2;';

export const landscapeReady = landscapeBoot + String.raw`
(() => {
  const pocket = window.PixelPoche;
  if (!pocket || !window.ReactNativeWebView || window.PixelLandscape || document.body.classList.contains('kiosk')) return;
  window.PixelCompanion?.start();
  const body = document.body;
  body.classList.add('landscape');
  const css = document.createElement('style');
  css.textContent = [
    ${JSON.stringify(timerStyles)}, ${JSON.stringify(companionStyles)}, ${JSON.stringify(exerciseStyles)},
    'body.landscape.poche .screen::after{opacity:.22}',
    'body.landscape.poche .screen #crt{inset:0!important;width:100%!important;height:100%!important}',
    'body.landscape :is(.poche-hud,.poche-go,.comp-head,.comp-tip,.nour-go,#nour){display:none!important}',
    'body.landscape:not(.poche) :is(.modes,.kb,.cmd,.cast,.mfoot){display:none!important}',
    'body.landscape:not(.poche) #exos{position:fixed;inset:0;z-index:25;margin:auto;overflow:auto;overscroll-behavior:contain;border-radius:0}',
    '#pxPhoneMenu{position:fixed;top:max(8px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right),var(--px-safe-right,0px));z-index:20;',
    'display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;min-width:88px;padding:0 12px;',
    'font:24px/1 VT323,monospace;cursor:pointer;touch-action:manipulation;user-select:none;',
    'color:#37b26c;background:#231432;border:2px solid #5a3d7e;border-radius:16px}',
    '#pxPhoneMenu::before{content:"";width:7px;height:7px;border-radius:1px;background:currentColor;box-shadow:9px 0 currentColor,0 9px currentColor,9px 9px currentColor;margin:0 10px 9px 0}',
    '#pxPhoneMenu:active{transform:scale(.97)}',
    'body:not(.poche) #pxPhoneMenu{display:none!important}'
  ].join('');
  document.head.append(css);
  const menu = document.createElement('button');
  menu.id = 'pxPhoneMenu';
  menu.type = 'button';
  menu.textContent = 'Menu';
  menu.setAttribute('aria-haspopup', 'dialog');
  menu.onclick = () => window.ReactNativeWebView.postMessage(JSON.stringify({ menu: true }));
  body.append(menu);

  // A Pi installed before the full-width renderer still draws into a 5:3 bitmap.
  // Leave the theme layers full bleed and counter the CSS stretch for its contents.
  if (typeof Screens !== 'undefined' && !Screens.edgeToEdge && Screens.addon) {
    const seen = new WeakSet();
    const kit = Screens.addon({ name: 'phone-layout', state: adaptTheme });
    const { X, W, H } = kit;
    let sx = 1, sy = 1;
    function resize() {
      const ratio = (innerWidth / innerHeight) / (W / H);
      sx = Math.min(1, 1 / ratio);
      sy = Math.min(1, ratio);
    }
    function adaptTheme() {
      const theme = kit.T;
      if (!theme || seen.has(theme)) return;
      seen.add(theme);
      const { bg, fg } = theme;
      theme.bg = function(dt) {
        bg.call(this, dt);
        if (!pocket.on) return;
        X.translate(W * (1 - sx) / 2, H * (1 - sy) / 2);
        X.scale(sx, sy);
      };
      if (fg) theme.fg = function(dt) {
        if (pocket.on) X.setTransform(X.canvas.width / W, 0, 0, X.canvas.height / H, 0, 0);
        fg.call(this, dt);
      };
    }
    const original = Screens.toCanvas;
    Screens.toCanvas = event => {
      const p = original(event);
      return pocket.on ? { x: W / 2 + (p.x - W / 2) / sx, y: H / 2 + (p.y - H / 2) / sy } : p;
    };
    resize();
    addEventListener('resize', resize);
    adaptTheme();
  }

  // Older Pi versions draw the plate directly on canvas. Disable only this WebView's controls.
  const food = window.PixelNourrir;
  if (food) {
    food.close?.();
    food.over = () => {};
    food.swipe = () => false;
    const foods = window.PixelFoods;
    if (foods && typeof foods.set === 'function') {
      const set = foods.set;
      foods.set = () => set({ on: false });
      foods.set();
    }
  }
  const panels = '#exos,.car-sheet,.hab-sheet,#souv,#amis,#reveil,#compTimer';
  const visible = () => [...document.querySelectorAll(panels)].some(el => !el.hidden && el.getClientRects().length);
  function face() {
    if (!pocket.on && !visible()) pocket.enter('fixe');
  }
  function open(id) {
    if (id === 'nourrir' || !window.PixelPanel || visible()) return;
    if (pocket.on) {
      // Legacy Pi pages use their exit handler to suspend automatic re-entry on focus changes.
      const legacyExit = document.querySelector('.poche-x');
      if (legacyExit) legacyExit.click();
      else pocket.leave();
    }
    try {
      if (id === 'photo' && !window.PixelExos?.photo) {
        window.PixelPanel('exos');
        document.getElementById('exPhotoGo')?.click();
      } else window.PixelPanel(id);
      if (id === 'photo' || id === 'exos') document.getElementById('exos')?.scrollTo(0, 0);
    } finally { face(); }
  }
  // Android's numeric keyboard often omits all four operators. The source
  // editor is recreated after a camera read and can come from an older Pi.
  const exercises = document.getElementById('exos');
  function addOperators() {
    const field = exercises?.querySelector('.ex-model #exExpression');
    if (!field || field.dataset.pixelKeys) return;
    field.dataset.pixelKeys = '1';
    field.inputMode = 'numeric';
    field.enterKeyHint = 'done';
    const keys = document.createElement('div');
    keys.className = 'ex-operators';
    for (const [symbol, label] of [['+', 'Plus'], ['−', 'Moins'], ['×', 'Fois'], ['÷', 'Divisé par']]) {
      const key = document.createElement('button');
      key.type = 'button';
      key.textContent = symbol;
      key.setAttribute('aria-label', label);
      key.onpointerdown = event => event.preventDefault();
      key.onclick = () => {
        if (field.disabled || field.readOnly) return;
        field.focus({ preventScroll: true });
        const op = field.value.search(/[+−–—×÷xX*·⋅/:-]/);
        const first = op < 0 ? field.selectionStart : op;
        const last = op < 0 ? field.selectionEnd : op + 1;
        if (field.maxLength >= 0 && field.value.length - (last - first) >= field.maxLength) return;
        field.setRangeText(symbol, first, last, 'end');
        field.dispatchEvent(new Event('input', { bubbles: true }));
      };
      keys.append(key);
    }
    field.after(keys);
    // Keep the button stationary until the click has started the series.
    const launch = field.parentElement.querySelector('#exStartSeries');
    launch?.addEventListener('pointerdown', e => { if (document.activeElement === field) e.preventDefault(); });
  }
  if (exercises) {
    addOperators();
    new MutationObserver(addOperators).observe(exercises, { subtree: true, childList: true });
  }
  // Keep the focused control in view when the keyboard switches layouts.
  let scrollFrame;
  function revealField() {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      const field = document.activeElement;
      if (field?.matches('input:not([type=range]), textarea') && field.closest(panels)) {
        const rect = field.getBoundingClientRect();
        if (rect.bottom > innerHeight || rect.top < 0) field.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    });
  }
  addEventListener('resize', revealField);
  document.addEventListener('focusin', revealField);
  window.PixelLandscape = { open };
  // Closing a panel with its own button or Android back restores the full face.
  new MutationObserver(changes => {
    if (!pocket.on && changes.some(change => change.target.matches(panels))) face();
  }).observe(body, { subtree: true, attributeFilter: ['hidden'] });
  if (!window.PixelCompanion && !window.PixelExos?.photo && window.PixelCours?.openExercises) {
    // Older Pi pages offer the exercise picker but do not advertise the photo shortcut.
    window.ReactNativeWebView.postMessage(JSON.stringify({ legacyPhoto: true }));
  }
  face();
  dispatchEvent(new Event('resize'));  // late injection may have changed the canvas bounds
})();
`;
