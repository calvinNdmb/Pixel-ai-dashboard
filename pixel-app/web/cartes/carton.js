/* ---------- un carton : ce qu'on envoie à Pixel, ou qu'il doit montrer en grand (sur le Pi) ----------
   Le code pour relier un téléphone, un texte, une photo ou un GIF, un lien, le code TV de YouTube (S.cast) ; son code d'ami (S.amis) ; et le code à scanner
   de son propre Wi-Fi quand il n'a pas de réseau (S.wifi.borne, pixel/borne.py). Les vidéos, le partage d'écran et AirPlay restent à l'ancienne page (ancien.js).
     Carton.wifi()         le code à scanner de son Wi-Fi (Réglages)
     Carton.envoi          il montre quelque chose qu'on vient d'envoyer ou de demander (noir.js : l'écran se rallume), pas le code du Wi-Fi
     Carton.montre(cast)   ce cast-là est pour lui ;   Carton.ouvert ;   Carton.fermer()   comme son bouton
   Il s'ouvre et se referme tout seul. Fermé à la main, il ne revient pas pour la même chose. */
window.Carton = Pont.ici !== 'pi' ? null : (() => {
  const GENRES = ['code', 'text', 'image', 'gif', 'link', 'ytcode'];
  const montre = c => !!c && GENRES.includes(c.kind) && !(c.kind === 'link' && c.embed);
  const s = document.createElement('section'); s.id = 'carton'; s.className = 'non'; s.setAttribute('role', 'dialog');
  s.innerHTML = '<div class="photo"></div><div class="dit"></div><div class="grandface"></div><button class="fin"></button>'; $('#alerte').after(s);
  const v = troisD.poser($('.grandface', s), { ombre: () => Themes.ombre(COUL(s.dataset.coul || 'reglages')) });
  let cle = '', la = null, avant = null, horloge = 0, fin = 0, sorti = '';      // sorti : le code du Wi-Fi fermé à la main ; il attend qu'on le redemande, ou la prochaine panne
  const ecartes = new Set();

  const el = (nom, classe, texte) => { const e = document.createElement(nom); e.className = classe; if (texte != null) e.textContent = texte; return e; };
  /** Des petites cartes, une par chiffre ou par mot, données l'une après l'autre. */
  const donne = (mots, classe) => { const r = el('div', 'donne ' + classe); mots.forEach((m, i) => { const b = el('b', '', m); b.style.setProperty('--i', i); r.append(b); }); return r; };
  const qr = lignes => { const q = el('div', 'qr'), d = dessin(lignes.map(l => String(l).replace(/1/g, '#').replace(/0/g, '.')), 100, 'currentColor'); d.style.width = d.style.height = '100%'; q.append(d); q.setAttribute('role', 'img'); q.setAttribute('aria-label', 'Code à scanner'); return q; };

  /** Ce qu'il y a à montrer maintenant, ou null. coul : l'écran dont il prend les couleurs. */
  function quoi() {
    const S = Pont.S, t = Pont.maintenant(), c = S.cast, m = S.amis, w = S.wifi || {}, b = w.borne, j = w.job;
    if (montre(c) && (!c.until || t < c.until)) {
      const x = { cle: 'cast:' + c.id, genre: c.kind, bouton: 'Fermer', stop: () => Pont.agir('cast.stop') };
      if (c.kind === 'code') return { ...x, coul: 'reglages', anim: 'notification', bouton: 'Refuser', dit: () => [el('p', 'titre', 'Relier un téléphone'), donne([...String(c.code)], 'chiffres'), el('p', 'aide', 'Tape ce code sur ton téléphone.')] };
      if (c.kind === 'ytcode') { const n = S.ytcast?.code; return { ...x, cle: x.cle + n, coul: 'minuteur', dit: () => [el('p', 'titre', 'Code TV YouTube'), n ? donne(String(n).split(/[\s-]+/), 'groupes') : el('p', 'mot', 'Je prépare le code…'), el('p', 'aide', 'Dans YouTube : Paramètres, puis Regarder sur la télé.')] }; }
      if (c.kind === 'text') return { ...x, coul: 'parler', anim: 'notification', dit: () => [el('p', 'mot', String(c.text || '').replace(/ ([!?:;»])/g, ' $1').replace(/« /g, '« '))] };
      if (c.kind === 'link') return { ...x, coul: 'meteo', anim: 'notification', dit: () => [...(c.qr?.length ? [qr(c.qr)] : []), el('p', 'titre', c.title || c.url), el('p', 'aide', c.qr?.length ? 'Scanne-le pour l’ouvrir sur ton téléphone.' : c.url)] };
      return { ...x, coul: 'nuit', photo: c };
    }
    if (m?.code && m.montre > t) return { cle: 'amis:' + m.code.code, genre: 'amis', coul: 'pixel', anim: 'salut', bouton: 'Fermer', stop: () => Pont.agir('amis.montre', { on: false }),
      dit: () => [el('p', 'titre', 'Mon code d’ami'), donne(m.code.mots, 'groupes'), donne([m.code.nombre], 'groupes'), el('p', 'aide', 'Ton copain le tape sur son Pixel.')] };
    /* son propre Wi-Fi : le code à scanner, puis ce que donne le réseau choisi sur le téléphone */
    if (!b && la?.genre === 'wifi' && j && j.id !== la.job) {
      if (j.state !== 'ok') { if (j.state !== 'connecting') fin ||= t + 15000; if (!fin || t < fin) return { cle: 'relie:' + j.id, genre: 'wifi', coul: 'reglages', anim: 'reglages-cherche', job: la.job, dit: () => [el('p', 'mot', `Je rejoins « ${j.ssid} »…`)] }; }      // raté : son Wi-Fi revient dans un instant
      else { fin ||= t + 4000; if (t < fin) return { cle: 'ok:' + j.id, genre: 'wifi', coul: 'jeux', anim: 'succes', bouton: 'Super', job: la.job, dit: () => [el('p', 'mot', `Connecté à « ${j.ssid} » !`)] }; }
    }
    if (w.online) sorti = ''; if (b && sorti !== b.ssid && !(b.auto && $('#nuit').classList.contains('on'))) {
      const rate = la?.genre === 'wifi' && j && j.id !== la.job && !['ok', 'connecting'].includes(j.state);
      return { cle: 'wifi:' + (rate ? j.id : b.ssid), genre: 'wifi', coul: 'reglages', anim: rate ? 'confus' : 'notification', bouton: b.auto ? 'Plus tard' : 'Fermer', job: rate ? j.id : la?.genre === 'wifi' ? la.job : j?.id,
        stop: () => { sorti = b.ssid; if (!b.auto) Pont.agir('borne.fermer'); },
        dit: () => [qr(b.qr), el('p', 'titre', rate ? (j.code === 'password' ? 'Mot de passe refusé' : 'Ça n’a pas marché') : b.auto ? 'Je n’ai pas de Wi-Fi' : 'Donne-moi ton Wi-Fi'), el('p', 'aide', rate ? 'Réessaie sur ton téléphone.' : 'Scanne-moi avec l’appli Pixel.')] };
    }
    return null;
  }

  /** Le plus grand qui tient. */
  function ajuster() {
    const g = $('.groupes', s), p = $('.dit .mot', s); if (g) { let t = 60; const serre = () => [g, ...g.children].some(e => e.scrollWidth > e.clientWidth); $$('.groupes', s).forEach(e => { e.style.fontSize = ''; }); do g.style.fontSize = t + 'px'; while (serre() && (t -= 2) > 24); }
    if (!p) return; let t = 116; const d = p.parentElement; do p.style.fontSize = t + 'px'; while ((d.scrollHeight > d.clientHeight || p.scrollWidth > p.clientWidth) && (t -= 4) > 22);
  }
  function photo(c) {
    const i = new Image(); i.alt = c.title || ''; i.referrerPolicy = 'no-referrer'; i.onerror = () => { if (la?.photo === c) Pont.agir('cast.end', { id: c.id, error: 'image' }); }; i.src = c.src; $('.photo', s).replaceChildren(i);
  }
  function ouvrir(x) {
    const neuf = !la; if (neuf) avant = troisD.hote; la = x; cle = x.cle; fin = 0;
    s.dataset.coul = x.coul; s.dataset.genre = x.photo ? 'photo' : x.genre; $('.photo', s).replaceChildren(); $('.dit', s).replaceChildren(...(x.dit ? x.dit() : []));
    const b = $('.fin', s); b.hidden = !x.bouton; b.textContent = x.photo ? '✕' : x.bouton || ''; b.setAttribute('aria-label', x.bouton || '');
    s.classList.remove('non'); if (x.photo) photo(x.photo); ajuster(); v.joue(x.anim || null);      // une photo : sa boîte est cachée, il n'est plus dessiné
    if (neuf) anime(s, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  function retirer() {
    la = null; cle = ''; fin = 0; s.classList.add('non'); $('.photo', s).replaceChildren(); $('.dit', s).replaceChildren();
    if (troisD.hote === v) { if (avant && avant !== v) avant.repos(); else v.part(0); } avant = null;
  }
  function juger() {
    const x = quoi(); for (const k of ecartes) if (!x || k !== x.cle) ecartes.delete(k);
    if (x && !ecartes.has(x.cle)) { if (x.cle !== cle) ouvrir(x); } else if (la) retirer();
    if (la && !horloge) horloge = setInterval(juger, 1000); else if (!la && horloge) { clearInterval(horloge); horloge = 0; }      // une fin à l'heure dite n'envoie pas toujours un nouvel état
  }
  function fermer() { if (!la) return false; const x = la; ecartes.add(x.cle); x.stop?.(); retirer(); juger(); return true; }

  $('.fin', s).onclick = fermer; $('.photo', s).onclick = fermer;
  Pont.ecoute(['cast', 'amis', 'wifi', 'ytcast'], juger);
  Pont.ecoute(['reveil'], S => { if (S.reveil.ring) fermer(); });
  Pont.ecoute(['cartes'], (S, a) => { if (a.server_now && S.cartes.ouvre?.id !== a.cartes?.ouvre?.id) fermer(); });      // une touche de son clavier
  document.fonts?.ready.then(ajuster); Kit.surFormat(ajuster);
  /** Réglages, « Avec l’appli » : son Wi-Fi s'ouvre, et son code avec. */
  const wifi = () => { sorti = ''; juger(); return Pont.agir('borne.ouvrir'); };
  return { montre, fermer, wifi, get envoi() { return !!la && la.genre !== 'wifi'; }, get ouvert() { return !!la; } };
})();
