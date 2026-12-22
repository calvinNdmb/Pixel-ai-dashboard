/* ---------- au repos, sur le Pi : personne ne touche l'écran, et Pixel vit sa vie, sans une carte ----------
   Le jour, il rentre dans son vieil écran (le monde plat du moteur 3D) et s'y occupe tout seul.
   Le soir, il est dehors, devant la lune, avec le vrai temps qu'il fait ; l'heure du coucher passée, Nuit prend le même paysage (ecrans/nuit.js).
   Toucher ne fait que le réveiller : il est au milieu, et le bouton du haut, à droite, étale ses cartes.
   Ailleurs que sur le Pi, Repos vaut null : l'accueil garde ses cartes dans les mains de Pixel. */
window.Repos = Pont.ici !== 'pi' ? null : (() => {
  const JOUR = 45e3, SOIR = 30e3, REVE = 20e3;      // sans personne : avant de rentrer dans l'écran, avant de s'assoupir ; entre deux rêves
  const E = (html, dans, ou = 'append') => { const b = document.createElement('div'); b.innerHTML = html; const e = b.firstElementChild; dans[ou](e); return e; };

  const style = document.createElement('style'); style.textContent = `
.pile{position:absolute;right:16px;top:10px;width:100px;height:96px;z-index:5;transition:transform .4s var(--ressort),opacity .25s}
.pile i{position:absolute;left:28px;top:16px;width:46px;height:64px;box-sizing:border-box;border:4px solid var(--bord);border-radius:11px;background:var(--c);display:grid;place-items:center;transform-origin:50% 120%;transition:transform .2s var(--ressort)}
.pile i:nth-child(1){transform:rotate(-20deg)}.pile i:nth-child(2){transform:rotate(18deg)}.pile i:nth-child(3){transform:rotate(-1deg)}
.pile:active i:nth-child(1){transform:rotate(-34deg)}.pile:active i:nth-child(2){transform:rotate(32deg)}.pile:active i:nth-child(3){transform:translateY(-5px)}
#table:not([data-centre]) .pile,#table[data-etat=menu] .pile{opacity:0;visibility:hidden;transform:scale(.6)}
#table[data-repos] .pile{opacity:0;transform:translateY(-14px)}
/* au repos, ses cartes sont dans le bouton : elles en sortent, et y rentrent */
#table[data-centre][data-etat=accueil] .main .carte{opacity:0;visibility:hidden;pointer-events:none;transition:transform .5s var(--sortie),opacity .3s .1s,visibility 0s .5s}
.garde{position:absolute;inset:var(--partout);z-index:480;width:auto;height:auto;touch-action:none}

/* dehors */
.dehors{position:absolute;inset:var(--partout);overflow:hidden;opacity:0;pointer-events:none;transition:opacity .6s}
.dehors canvas{position:absolute;image-rendering:pixelated}.dehors .sol{inset:0;width:100%;height:100%}
.dehors .nuages canvas{left:0;animation:nuage-passe var(--d) steps(220) infinite;animation-delay:var(--r)}
@keyframes nuage-passe{from{transform:translateX(-290px)}to{transform:translateX(810px)}}
.dehors .etoiles i{position:absolute;width:5px;height:5px;background:var(--ciel-encre);animation:etoile-brille 3.6s steps(4) infinite alternate;animation-delay:calc(var(--i)*-.7s)}
@keyframes etoile-brille{from{opacity:.95}to{opacity:.15}}
.dehors .filante{position:absolute;left:640px;top:24px;width:70px;height:5px;background:linear-gradient(90deg,var(--ciel-encre),#0000);opacity:0;rotate:-24deg}
.dehors .tombe{position:absolute;inset:-480px 0 0;display:none;opacity:.6;background-size:160px 240px}
.dehors[data-tombe=pluie] .tombe{display:block;animation:tombe .9s steps(16) infinite}
.dehors[data-tombe=neige] .tombe{display:block;opacity:.9;animation:tombe 9s steps(96) infinite}
@keyframes tombe{to{transform:translateY(480px)}}
.dehors .nuages{opacity:var(--nuages,.14)}.dehors:not([data-clair]) .etoiles{display:none}
#table[data-centre][data-scene=dehors][data-etat=accueil]>.dehors{opacity:1}
#table[data-centre][data-scene=dehors][data-etat=accueil]::after{opacity:0}
#table[data-centre][data-scene=dehors] :is(.haut,.matin span){color:var(--ciel-encre)}
#table[data-centre][data-scene=dehors] .haut{top:18px;flex-direction:column;align-items:flex-start;gap:4px}
#table[data-centre][data-scene=dehors] .heure{font-size:96px;line-height:96px;height:96px;letter-spacing:-3px}
#table[data-centre][data-scene=dehors] .matin{top:188px}
/* Nuit, tant qu'il dort : le même paysage, un ton plus bas, et l'heure du réveil à la place du temps qu'il fait */
html[data-format=pi] #nuit[data-vue=dort]>.dehors{opacity:1}
html[data-format=pi] #nuit[data-vue=dort]{color:var(--ciel-encre)}
html[data-format=pi] #nuit[data-vue=dort] .grandface{left:210px;top:4px;width:380px;height:475px}
html[data-format=pi] #nuit[data-vue=dort] .heure2{left:32px;top:18px;width:auto;text-align:left;font-size:96px;line-height:96px;font-weight:700;letter-spacing:-3px}
html[data-format=pi] #nuit[data-vue=dort] .alarme{left:32px;top:118px;width:auto;height:64px}
html[data-format=pi] #nuit[data-vue=dort] .alarme .sonne{width:auto;font-size:34px;gap:10px;color:inherit}
html[data-format=pi] #nuit[data-vue=dort] :is(.moins,.plus,.etoiles2){display:none}
html[data-format=pi] #nuit[data-vue=dort] .noirceur{opacity:.3}

/* son vieil écran */
.vieil{position:absolute;inset:var(--partout);z-index:450;overflow:hidden;background:#020A05;color:#78FF8C;font-family:"Jersey 10";visibility:hidden}
.vieil.on{visibility:visible}
.vieil canvas{position:absolute;image-rendering:pixelated}.vieil .faux{left:50%;top:6px;width:372px;height:465px;translate:-50% 0;opacity:0!important}
.vieil::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,#0000 0 4px,#00000038 4px 6px),radial-gradient(ellipse at center,#0000 62%,#000000a0)}
.vieil :is(b,span){position:absolute;left:calc(var(--cg) + 24px);background:#020A05;font-weight:400;white-space:nowrap}
.vieil b{top:calc(var(--ch) + 18px);padding:0 16px;font-size:112px;line-height:92px;height:96px}
.vieil span{top:calc(var(--ch) + 114px);padding:0 16px 6px;font-size:42px;line-height:44px}.vieil span:empty{display:none}`;
  document.head.append(style);

  /* ---------- le bouton de ses cartes : trois petites cartes, la plus utile devant ---------- */
  const bouton = E('<button class="pile" aria-label="Ses cartes"><i></i><i></i><i></i></button>', table); let pileVue = '';
  bouton.onclick = () => { if (etat === 'accueil' && !enVol) ouvrirMenu(); };
  function pile() {
    const h = utile(), s = [h, Themes.actuel].join(); if (s === pileVue) return; pileVue = s;
    [mod(h - 1), mod(h + 1), h].forEach((k, i) => { bouton.children[i].dataset.coul = P[k].id; }); bouton.children[2].replaceChildren(iconeDe(P[h].id, P[h].icone, 32));
  }

  /* ---------- le paysage : 160 x 96 gros pixels, peints une fois par temps qu'il fait. La lune est derrière lui : il ne se perd plus dans le noir ---------- */
  const TONS = {
    nuit: { ciel: ['#120823', '#1B0E36', '#281650', '#38206B'], astre: '#FFF1CF', cratere: '#F2DDB0', halo: '#4A2F80', monts: '#24184F', loin: '#1D2B52', pres: '#142042', herbe: '#29406F', maison: '#33204F', toit: '#1C1036', vitre: '#FFCB2B', tronc: '#150D2B', feuille: '#1A2C55' },
    couchant: { ciel: ['#3A1C5C', '#6E2C6B', '#B9476A', '#F0805A'], astre: '#FFD98A', halo: '#F5A565', monts: '#7A3566', loin: '#4B3A63', pres: '#2F3557', herbe: '#51577F', maison: '#5B2B52', toit: '#33183F', vitre: '#FFE08A', tronc: '#2A1836', feuille: '#3B3F66' },
    gris: { ciel: ['#28324C', '#364463', '#48597A', '#5C7090'], astre: '#7C90AE', halo: '#6A7E9D', monts: '#3C4C68', loin: '#33505A', pres: '#25404A', herbe: '#466A6C', maison: '#4A3350', toit: '#2C1F3A', vitre: '#FFE08A', tronc: '#22202F', feuille: '#2B4A50' },
  };
  const NEIGE = { loin: '#7F8FB5', pres: '#AEBDD9', herbe: '#D5DFF0', toit: '#D5DFF0', feuille: '#93A5C8' };
  const MONO = { ciel: [0, 0, 0, 0], astre: 3, cratere: 2, halo: 1, monts: 1, loin: 0, pres: 1, herbe: 2, maison: 0, toit: 2, vitre: 3, tronc: 0, feuille: 2 };      // thèmes à quatre encres
  function couleurs(ton, tombe) {
    const t = Themes.theme, e = t.mono && t.encres; if (e) return Object.fromEntries(Object.entries(MONO).map(([k, v]) => [k, Array.isArray(v) ? v.map(i => e[i]) : e[v]]));
    return { ...TONS[ton], ...(ton === 'nuit' && tombe ? { astre: '#5B3F99', cratere: null } : {}), ...(tombe === 'neige' ? NEIGE : {}) };      // sous la pluie, il reste une lueur derrière lui
  }
  const toile = (l, h, fn) => { const c = document.createElement('canvas'); c.width = l; c.height = h; fn(c.getContext('2d')); return c; };
  const goutte = toile(160, 240, g => { g.fillStyle = '#E4F2FF'; for (let i = 0; i < 26; i++) g.fillRect((i * 61 + (i % 3) * 7) % 157, (i * 97) % 226, 3, 10 + i % 3 * 5); }).toDataURL();
  const flocon = toile(160, 240, g => { g.fillStyle = '#FFFFFF'; for (let i = 0; i < 24; i++) g.fillRect((i * 67 + (i % 4) * 11) % 154, (i * 89) % 232, 4 + i % 2 * 2, 4 + i % 2 * 2); }).toDataURL();
  function fond(dans) {
    const e = E(`<div class="dehors" aria-hidden="true"><canvas class="sol" width="160" height="96"></canvas><div class="etoiles">${[[318, 22], [350, 96], [226, 222], [42, 226], [600, 26], [668, 150], [736, 196], [770, 118], [622, 262], [560, 12], [770, 268]].map(([x, y], i) => `<i style="left:${x}px;top:${y}px;--i:${i}"></i>`).join('')}</div><i class="filante"></i><div class="nuages"></div><div class="tombe"></div></div>`, dans, 'prepend');
    for (const [w, y, d, r] of [[230, 14, 110, -12], [170, 96, 150, -98], [280, 190, 190, -48], [150, 40, 130, -92]]) {
      const c = toile(46, 14, g => { g.fillStyle = '#fff'; for (const [x, t, l, h] of [[0, 9, 46, 4], [3, 7, 38, 6], [8, 4, 14, 8], [20, 1, 13, 9], [23, 0, 7, 3]]) g.fillRect(x, t, l, h); });
      c.style.cssText = `top:${y}px;width:${w}px;height:${w * 14 / 46}px;--d:${d}s;--r:${r}s`; $('.nuages', e).append(c);
    }
    e.vu = ''; return e;
  }
  function peindre(e, ton) {
    const k = C.meteo?.ciel || 'nuit', tombe = k === 'pluie' || k === 'orage' ? 'pluie' : k === 'neige' ? 'neige' : '', couvert = !!tombe || k === 'nuage', t = ton === 'couchant' && couvert ? 'gris' : ton, s = [t, tombe, couvert, Themes.actuel].join(); if (s === e.vu) return; e.vu = s;
    const T = couleurs(t, tombe), g = $('.sol', e).getContext('2d'), r = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, rond = (c, X, Y, R) => { for (let y = -R; y <= R; y++) { const w = Math.round(Math.sqrt(R * R + R * .8 - y * y)); r(c, X - w, Y + y, w * 2, 1); } };
    T.ciel.forEach((c, i) => { const y = [0, 22, 42, 58][i]; r(c, 0, y, 160, 96 - y); if (i) for (let x = 0; x < 160; x += 2) r(c, x, y - 1, 1, 1); });
    rond(T.halo, 90, 35, 36); rond(T.astre, 90, 35, 29); if (t === 'nuit' && T.cratere) { rond(T.cratere, 72, 25, 3); rond(T.cratere, 109, 45, 5); rond(T.cratere, 104, 17, 3); }
    const colline = (c, base, fn) => { for (let x = 0; x < 160; x++) { const y = Math.round(base + fn(x)); r(c, x, y, 1, 96 - y); } };
    colline(T.monts, 60, x => -Math.abs(((x + 14) % 58) - 29) * .62 + 6); colline(T.loin, 66, x => Math.sin(x / 19 + 1) * 5);
    r(T.maison, 25, 57, 15, 12); for (let i = 0; i < 6; i++) r(T.toit, 22 + i * 1.6 | 0, 56 - i, 21 - (i * 1.6 | 0) * 2, 1); r(T.toit, 36, 48, 3, 5); r(T.vitre, 28, 60, 4, 4); r(T.vitre, 34, 60, 3, 4);
    for (const [x, y] of [[8, 63], [136, 60], [147, 64]]) { r(T.tronc, x + 2, y + 5, 2, 7); r(T.feuille, x, y - 3, 6, 8); r(T.feuille, x + 1, y - 5, 4, 2); r(T.feuille, x - 1, y - 1, 8, 4); }
    const sol = x => -Math.cos((x - 80) / 34) * 3; colline(T.herbe, 74, sol); colline(T.pres, 76, sol);      // il se tient en haut de la colline
    for (let i = 0; i < 26; i++) { const x = (i * 47 + 5) % 158, y = 81 + (i * 29) % 13; r(T.herbe, x, y, 1, 2); r(T.herbe, x + 1, y + 1, 1, 1); }
    e.toggleAttribute('data-clair', t === 'nuit' && !couvert); e.dataset.tombe = tombe; $('.tombe', e).style.backgroundImage = tombe ? `url(${tombe === 'neige' ? flocon : goutte})` : '';
    e.style.setProperty('--nuages', t === 'nuit' ? couvert ? .26 : .12 : couvert ? .34 : .4);
  }
  let encreVue = ''; const encre = () => { const c = Themes.theme.mono ? Themes.theme.clair : '#FFF6E6'; if (c !== encreVue) html.style.setProperty('--ciel-encre', encreVue = c); };
  const ciel = fond(table), nuit = fond($('#nuit'));
  const couche = () => { const d = new Date(); return Donnees.nuitNoire(d.getHours() + d.getMinutes() / 60); };

  /* ---------- son vieil écran : un second Pixel, plat dès sa naissance, sur toute la vitre. Il choisit lui-même à quoi il joue ---------- */
  const tube = E('<div class="vieil" aria-hidden="true"><canvas class="ecr"></canvas><canvas class="faux"></canvas><b></b><span></span></div>', table); let vieux = null;
  function naitre() {
    if (vieux || !window.P3?.Pixel) return !!vieux; const faux = $('.faux', tube); faux.getContext = () => null;      // pas de 3D pour celui-ci : il est tout de suite dans l'écran
    const dit = console.error; console.error = () => {}; try { vieux = new window.P3.Pixel(faux, { ecran: $('.ecr', tube), veille: 0 }); } finally { console.error = dit; }
    const taille = vieux.ecran.size.bind(vieux.ecran), image = vieux.frame.bind(vieux);
    vieux.ecran.size = (w, h, x, y, vue, e) => { const W = tube.offsetWidth, H = tube.offsetHeight; if (W && H) taille(W, H, W / 2, H / 2 - 2, vue, e); };
    vieux.frame = now => { if (scene !== 'vieil' || document.hidden || !table.classList.contains('on')) { vieux.last = now; return; } image(now); }; return true;
  }
  /* il s'allume et s'éteint comme une vieille télé */
  const LIGNE = { transform: 'scaleY(.008)', filter: 'brightness(3)' }, allumer = (oui, puis) => { if (Kit.calme) return puis?.(); const a = tube.animate(oui ? [LIGNE, { transform: 'none', filter: 'none' }] : [{ transform: 'none', filter: 'none' }, { ...LIGNE, offset: .7 }, { transform: 'scale(0,.008)', filter: 'brightness(3)' }], { duration: oui ? 300 : 260, easing: 'cubic-bezier(.3,0,.2,1)' }); if (puis) a.onfinish = puis; };
  function ecrireTube() {
    const t = Pont.S.timer, B = C.bus, m = t?.running ? Math.max(1, Math.ceil((t.ends_at - Pont.maintenant()) / 60000)) : 0, x = m ? `Minuteur ${m} min` : B ? `${B.ligne ? 'Bus ' + B.ligne : 'Bus'} dans ${B.dans} min` : C.meteo ? C.meteo.temp + '°' : '';
    const [b, s] = [$('b', tube), $('span', tube)]; if (b.textContent !== C.heure) b.textContent = C.heure; if (s.textContent !== x) s.textContent = x;
  }

  /* ---------- quand il se repose, et ce qui le réveille ---------- */
  let scene = '', vu = performance.now(), reve = 0;      // scene : '' (réveillé), 'vieil' ou 'dehors'
  const voulue = () => moment === 'soir' ? 'dehors' : 'vieil', humeurIci = () => moment !== 'soir' ? null : scene ? 'nuit-dort' : 'fatigue';
  const libre = () => { const S = Pont.S; return auCentre() && table.classList.contains('on') && etat === 'accueil' && !enVol && !document.hidden && !alerte.classList.contains('on') && !window.Ancien?.ouvert && $('#carton')?.classList.contains('non') !== false && !S.voix?.on && (S.chat?.phase || 'idle') === 'idle' && !S.reveil?.ring; };
  function poser() {
    if (voulue() === 'vieil' && !naitre()) return; scene = voulue(); taire('table'); cacherMatin(); table.dataset.repos = scene; reve = performance.now();
    E('<button class="garde" aria-label="Réveiller Pixel"></button>', table).onpointerdown = e => { e.preventDefault(); e.stopPropagation(); toucher(); };
    if (scene === 'dehors') { visages.table.humeur(humeurIci()); visages.table.repos(); return; }
    ecrireTube(); tube.classList.add('on'); vieux.stop(); vieux.resize(); vieux.boredAt = vieux.time + 2; allumer(true); visages.table.part(350);
  }
  /** Il revient au milieu. joue : ce qu'il fait en revenant ; null : un autre écran l'attend déjà. */
  function lever(joue) {
    vu = performance.now(); if (!scene) return; const avant = scene; scene = ''; delete table.dataset.repos; $('.garde', table)?.remove(); visages.table.humeur(humeurIci());
    if (avant === 'vieil') allumer(false, () => { if (scene !== 'vieil') tube.classList.remove('on'); }); if (joue) visages.table.joue(joue); else if (joue !== null && !troisD.hote) visages.table.repos();
  }
  /** Ce toucher-là réveille, et rien d'autre : le temps que le doigt se lève, il ne presse rien dessous. */
  function bloquer() {
    const b = document.createElement('div'); b.style.cssText = 'position:fixed;inset:0;z-index:2147482000;touch-action:none'; document.body.append(b);
    const oter = () => { clearTimeout(n); setTimeout(() => b.remove(), 300); }, n = setTimeout(oter, 1500); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, oter, { once: true, capture: true });
  }
  function toucher() { bloquer(); lever(scene === 'vieil' ? 'salut' : 'surpris'); }
  /** Le décor suit l'heure et le temps qu'il fait. */
  function decor() {
    const s = moment === 'soir' ? 'dehors' : ''; if (table.dataset.scene !== s) table.dataset.scene = s; encre(); pile();
    if (moment === 'soir') peindre(ciel, couche() ? 'nuit' : 'couchant'); if ($('#nuit').classList.contains('on')) peindre(nuit, 'nuit');
  }
  function tour() {
    const now = performance.now(); decor(); if (!libre()) { lever(); vu = now; return; }
    if (scene && scene !== voulue()) { lever(); return poser(); }
    if (!scene) { if (now - vu > (moment === 'soir' ? SOIR : JOUR)) poser(); return; }
    if (scene === 'vieil') { ecrireTube(); if (!vieux.clip && vieux.boredAt > vieux.time + 4) vieux.boredAt = vieux.time + 4; return; }
    if (now - reve < REVE || Kit.calme) return; reve = now; visages.table.joue('nuit-oeil'); if (ciel.hasAttribute('data-clair')) $('.filante', ciel).animate([{ opacity: 0, transform: 'translateX(120px)' }, { opacity: 1, offset: .2 }, { opacity: 0, transform: 'translateX(-420px)' }], { duration: 1100, easing: 'steps(22)' });
  }
  troisD.humeurs({ fatigue: { nom: 'A sommeil', yeux: 'rect', bouche: 'smile', joues: .8, vie: .6, eh: .42, ew: 1.15, tenue: [{ bow: .06, nod: .1, curl: -.4 }] } });
  addEventListener('pointerdown', () => { vu = performance.now(); }, true); addEventListener('keydown', () => { lever('salut'); }, true);
  setInterval(tour, 1000);

  return {
    lever, decor, bloquer, humeur: humeurIci, get scene() { return scene; }, get vieux() { return vieux; },
    seul: false,      // il s'est couché tout seul (cartes.js, dormir) : dans Nuit, le toucher ramène à l'accueil, pas au réglage du réveil
    /** Avance le temps : les essais n'attendent pas. */
    vite(ms = 60e3) { vu -= ms; tour(); },
  };
})();
