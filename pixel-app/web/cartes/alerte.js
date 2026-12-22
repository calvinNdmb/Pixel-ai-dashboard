/* ---------- alerte : le bus prend tout l'écran ---------- */
const alerte = $('#alerte'), PREVENIR = 10;      // dix minutes avant : le temps de mettre son manteau
let prevenu = '', encoreA = 0, supprimeDit = '';      // le départ déjà annoncé ; « Dans 5 min » : à combien de minutes on le redit
function ecrireAlerte() { const B = C.bus; if (!B) return; $('.qui').textContent = `${B.ligne ? 'Bus ' + B.ligne : 'Bus'} · ${B.heure}`; $('.quand13 b').textContent = B.dans; }
/** Chaque minute : est-ce le moment de partir ? Une seule fois par bus, jamais pendant que le réveil sonne. */
function guetterBus() {
  const X = C.busSupprime; if (X && X.cle !== supprimeDit && etat === 'accueil' && table.classList.contains('on') && !enVol && !window.Ancien?.ouvert) { supprimeDit = X.cle; cacherMatin(); bulleTable(`Bus de ${X.heure} supprimé`, 8000); visages.table.joue('surpris'); }
  const B = C.bus; if (alerte.classList.contains('on')) { if (!B || !B.dans) { stop(); alerte.classList.remove('on'); Kit.ici('accueil'); } else ecrireAlerte(); return; }
  if (!B || B.dans < 1 || B.dans > PREVENIR || $('#reveil').classList.contains('on') || window.Ancien?.ouvert) return;
  if (prevenu !== B.cle) { prevenu = B.cle; encoreA = 0; } else if (!encoreA || B.dans > encoreA) return; encoreA = 0; vols++; enVol = false; $$('.vol').forEach(v => v.remove()); Kit.aller('alerte');
}
function montrerAlerte() {
  ecrireAlerte();
  alerte.classList.add('on'); Kit.ici('alerte'); visages.alerte.joue('notification'); const encore = () => { visages.alerte.joue('notification'); apres(6000, encore); }; apres(6000, encore);
  [...alerte.children].forEach((el, i) => anime(el, [{ opacity: 0, translate: '0 50px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: i * 45, easing: 'cubic-bezier(.34,1.4,.64,1)', fill: 'backwards' }));
}
function sonner() { if (Kit.calme) return montrerAlerte(); cacherMatin(); taire('table'); envoler(lireGeo(bus), COUL('bus'), $('.face', bus), bus, montrerAlerte); }
$$('.choix', alerte).forEach(b => b.onclick = () => {
  if (enVol) return; stop(); const va = b.classList.contains('go'); if (!va) encoreA = Math.max(1, (C.bus?.dans || 6) - 5);
  const fin = () => { alerte.classList.remove('on'); Kit.ici('accueil'); visages.table.joue(va ? 'succes' : 'salut'); };
  if (Kit.calme || !C.bus) return fin();
  replier(COUL('bus'), () => { fin(); }, () => bus);
  if (va) apres(700, () => bulleTable(C.phrases.juste, 2000));
});
