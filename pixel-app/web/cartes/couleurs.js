/* ---------- un autre thème ---------- */
/* ce que la feuille de style ne change pas : les images des icônes, les encres de Pixel, l'écran ouvert */
function recolorer() {
  cartes.forEach((c, i) => $('.dessin', c).replaceChildren(iconeDe(P[i].id, P[i].icone, 96))); $('.devant img', bus).replaceWith(iconeDe('bus', 'bus', 64));
  encrer(); const la = $('.ecran.on:not(#alerte)')?.id;
  if (la === 'ecole') ecole(); else if (la === 'pixel') etaler(vue); else modules[la]?.theme?.();
  ecritHaut = ''; ecrireHaut();
}
/** de : la tuile touchée ; sans elle, tout change d'un coup. Le skin de Pixel suit : on peut le rechanger ensuite.
    Un doigt sur un thème à lui le dit à Pixel, une fois l'écran couvert ; un essai et un changement venu de Pixel restent ici. */
function changerTheme(nom, de) {
  const t = Themes.THEMES[nom]; if (!t || nom === Themes.actuel) return; const la = $('.ecran.on:not(#alerte)')?.id; if (de) { stop(); taire(la); }
  const choisi = de && aLui('themes', nom), peau = !de && Pont.S.cartes.theme === nom && Pont.S.cartes.skin || t.skin;
  const mettre = () => { Themes.poser(nom); recolorer(); document.fonts?.load(`40px 'Jersey 10'`); if (troisD.skin !== peau) { troisD.changer(peau); encrer(); } if (choisi) regler({ theme: nom }); };
  if (!de || Kit.calme) return mettre();
  const r = de.getBoundingClientRect(), n = document.createElement('div'), x = r.left + r.width / 2, y = r.top + r.height / 2; n.className = 'nappe'; n.style.cssText = `left:${x}px;top:${y}px;background:${Themes.ecran(la, t).c}`; if (t.pixels) n.style.borderRadius = 0;
  document.body.append(n); enVol = true; const S = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 100 * 1.05;
  n.animate([{ transform: 'scale(.2)' }, { transform: `scale(${S})` }], { duration: 420, easing: t.pixels ? 'steps(9)' : 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => {
    enVol = false; mettre(); n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).onfinish = () => n.remove(); presser('themes'); achat();
  };
}
