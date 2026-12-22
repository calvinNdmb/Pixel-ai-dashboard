/* page.js: the page around him. The buttons are made from the lists of animations.js: a new animation gets its button by itself. The address can carry
   options (README.md): ?veille=60  ?eco=1  ?humeur=dodo  ?decor=appli  ?seul=1  ?mesure=1 */
(() => {
'use strict';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], body = document.body, options = new URLSearchParams(location.search);
const number = (name) => { const v = options.get(name); return v === null || v === '' || !Number.isFinite(+v) ? undefined : +v; };
const fail = (text) => { const p = $('#panne'); p.textContent = text; p.hidden = false; };
if (!window.THREE) { fail('La 3D n’a pas pu se charger. Vérifie la connexion, puis recharge la page.'); return; }
const { ANIMATIONS, HUMEURS } = window.P3;

/* ---------- the buttons ---------- */
const button = (group, id, text, data, value) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = text; b.dataset[data] = value; $(group).append(b); return b; };
for (const name in HUMEURS) button('#g-humeur', 'h-' + name, HUMEURS[name].nom, 'humeur', name).setAttribute('aria-pressed', String(name === 'content'));
const PLACES = { gestes: '#g-geste', emotions: '#g-emotions', gags: '#g-gags', ecran: '#g-ecran' };
for (const name in ANIMATIONS) if (PLACES[ANIMATIONS[name].groupe]) button(PLACES[ANIMATIONS[name].groupe], 'a-' + name, ANIMATIONS[name].nom, 'geste', name);

/* ---------- him ---------- */
const HELP = { '3d': 'Touche-le · fais-le tourner au doigt', '2d': 'Touche-le pour qu’il sorte' }, DOOR = { '3d': ANIMATIONS.entre.nom, '2d': ANIMATIONS.sort.nom };      // the button of the old screen: he goes in, or comes out
let pixel;
try {
  pixel = new window.P3.Pixel($('#scene'), {
    ecran: $('#ecran'), veille: number('veille'), eco: options.has('eco') ? options.get('eco') !== '0' : undefined,
    onplay: (name) => $$('[data-geste]').forEach((b) => b.classList.toggle('joue', b.dataset.geste === name)),
    onworld: (world) => { body.classList.toggle('dedans', world === '2d'); $('#aide').textContent = HELP[world]; $('#a-entre').textContent = DOOR[world]; $('h1').textContent = 'PIXEL EN ' + world.toUpperCase(); },
  });
} catch (e) { fail('Pixel n’a pas pu démarrer sur cet appareil : ' + e.message); throw e; }
window.pixel = pixel;
if (pixel.only2d) { $('#aide').textContent = 'Pas de 3D sur cet appareil : il vit dans l’écran'; $('#a-entre').hidden = true; }

/* ---------- what the buttons do ---------- */
const choose = (data, value) => $$(`[data-${data}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[data] === value)));
const mood = (name) => { if (!HUMEURS[name]) return; pixel.mood(name); choose('humeur', name); };
const decor = (name) => { if (!$(`[data-decor="${CSS.escape(name)}"]`)) return; body.classList.toggle('appli', name === 'appli'); pixel.decor(name); choose('decor', name); };
const on = (data, act) => $$(`[data-${data}]`).forEach((b) => b.addEventListener('click', () => act(b.dataset[data])));
on('humeur', mood); on('geste', (name) => pixel.play(name)); on('decor', decor);
on('bordures', (name) => { pixel.borders(name); choose('bordures', name); });
on('ressort', (name) => { pixel.feel(name); choose('ressort', name); pixel.hop(); });

const tabs = $$('[role="tab"]');
const open = (tab) => { for (const t of tabs) { const me = t === tab; t.setAttribute('aria-selected', String(me)); t.tabIndex = me ? 0 : -1; $('#' + t.getAttribute('aria-controls')).classList.toggle('actif', me); } };
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => open(tab));
  tab.addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], to = step ? (i + step + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1; if (to < 0) return; e.preventDefault(); open(tabs[to]); tabs[to].focus(); });
});

/* ---------- the options of the address ---------- */
if (options.get('seul') && options.get('seul') !== '0') body.classList.add('seul');
if (options.get('decor')) decor(options.get('decor')); if (options.get('humeur')) mood(options.get('humeur'));
if (options.get('mesure') && options.get('mesure') !== '0') {        // what he costs the computer, once a second
  const p = $('#mesure'); p.hidden = false; const size = (v) => v.toFixed(1).replace('.', ',');
  setInterval(() => { const { images, ms } = pixel.stats, m = performance.memory; p.textContent = `${pixel.world ? 'écran 2D' : '3D'}${pixel.eco ? ' éco' : ''}\n${images} images/s\n${size(ms)} ms de calcul par image${m ? '\n' + Math.round(m.usedJSHeapSize / 1048576) + ' Mo' : ''}`; }, 1000);
}
})();
