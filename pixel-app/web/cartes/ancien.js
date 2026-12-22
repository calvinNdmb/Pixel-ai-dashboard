/* L'ancienne interface (/ancien) dans un cadre plein écran, pour ce que les cartes ne savent pas montrer. Chargée à ce moment-là, retirée ensuite.
     Ancien.ouvrir()            l'ancienne page ;  Ancien.ouvrir('photo') : un de ses panneaux (caractere, habitudes, photo, souvenirs, album, amis : téléphone et web)
     Ancien.fermer()            comme la croix ;   Ancien.ouvert ;   Ancien.change = fn : appelée quand elle s'ouvre ou se ferme
     Ancien.seul                elle s'est ouverte toute seule ;   Ancien.touche = fn : appelée quand on la touche
   Sur le Pi elle s'ouvre et se ferme toute seule (voir raisons()). Fermée à la main, elle ne revient pas pour la même chose. Sans Pi (local) : rien. */
(() => {
  const PANNEAUX = { caractere: '.car-sheet', habitudes: '.hab-sheet', photo: '#exos', souvenirs: '#souv', album: '#souv', amis: '#amis' };      // où chacun s'ouvre (web/app.js, SHEETS)
  const ici = () => (window.Pont && Pont.ici) || (new URLSearchParams(location.search).has('kiosk') ? 'pi' : 'web');
  const etat = () => (window.Pont && Pont.S) || {};
  const maintenant = () => (window.Pont && Pont.maintenant ? Pont.maintenant() : Date.now());
  let boite = null, cadre = null, seul = false, guette = 0, horloge = 0;
  const ecartes = new Set();      // ce qu'on a fermé à la main

  /* ce qui se passe et que seule l'ancienne page montre : une clé par chose, qui change quand la chose change */
  function raisons() {
    const S = etat(), t = maintenant(), l = [], c = S.cast, a = S.airplay, m = S.amis;
    // cast : vidéo, partage d'écran, carte AirPlay ; le reste (code, texte, lien, photo) est pour carton.js, quand il est là. S.ytcast.code, lui, existe tout le temps : pas lui.
    if (c && c.id && !window.Carton?.montre(c) && (!c.until || t < c.until)) l.push('cast:' + c.id);
    if (a && a.status === 'connecte') l.push('airplay:' + (a.client || ''));
    if (m && m.code && m.montre > t && !window.Carton) l.push('amis:' + m.code.code);       // le code d'ami, seulement quand on a demandé à le montrer
    if (S.screen === 'codex') l.push('ecran:codex');      // le Stream Deck ; Claude, lui, répond dans Parler (aller.js)
    return l;
  }
  function juger() {
    if (ici() !== 'pi') return;
    const l = raisons(); for (const k of ecartes) if (!l.includes(k)) ecartes.delete(k);
    const veut = l.some(k => !ecartes.has(k));
    if (veut && !boite) { montrer(); seul = true; } else if (!veut && boite && seul) retirer();
    // une fin à l'heure dite (cast.until, amis.montre) n'envoie pas toujours un nouvel état : on regarde chaque seconde tant qu'il se passe quelque chose
    if (l.length && !horloge) horloge = setInterval(juger, 1000); else if (!l.length && horloge) { clearInterval(horloge); horloge = 0; }
  }

  /* Le cadre ne doit pas parler à l'appli Android à notre place (pi, access, mode, panels, sheet, menu) ni redire kiosk.ready. On s'en occupe dès que sa
     page existe, avant ses scripts : le reste (photo_permission…) passe à l'appli comme avant. */
  function museler(f, panneau) {
    let w; try { w = f.contentWindow; if (!w || !/^\/ancien/.test(w.location.pathname) || w.__museau) return; w.__museau = true; } catch { return; }
    /* un téléphone couché fait de l'ancienne page un « Pixel de poche », qui n'ouvre aucun panneau (poche.js, MQ.land) : quand on vient pour un panneau, elle se croit debout */
    if (panneau) { const mm = w.matchMedia.bind(w); w.matchMedia = q => mm(q === '(orientation: landscape)' ? 'not all' : q); }
    /* un doigt dans le cadre compte aussi (noir.js) */
    for (const e of ['pointerdown', 'keydown']) w.addEventListener(e, () => window.Ancien.touche?.(), true);
    const P = w.WebSocket && w.WebSocket.prototype, envoie = P && P.send;
    if (envoie) P.send = function (d) { if (typeof d === 'string' && d.includes('"kiosk.ready"')) return; return envoie.call(this, d); };
    if (!window.ReactNativeWebView) return;
    /* l'appli donne la caméra à la page du dessus (plugs.ts, cameraPlug) : le cadre la voit aussi, et apprend la réponse */
    for (const k of ['PixelPhotoPermission', 'PixelCameraGranted']) try { Object.defineProperty(w, k, { configurable: true, get: () => window[k], set: () => {} }); } catch { /* déjà posé */ }
    window.PixelCours = { cameraReady: ok => { try { cadre?.contentWindow?.PixelCours?.cameraReady?.(ok); } catch { /* refermé entre-temps */ } } };
    let vu = false;
    const stub = { postMessage(s) {
      let d = null; try { d = JSON.parse(s); } catch { /* pas du JSON : à l'appli */ }
      if (d && Object.keys(d).every(k => ['pi', 'access', 'mode', 'panels', 'sheet', 'menu'].includes(k))) {
        if (panneau && d.sheet === true) vu = true; else if (panneau && vu && d.sheet === false) setTimeout(() => { if (cadre === f) retirer(); });      // son panneau refermé : le cadre aussi
        return;
      }
      window.ReactNativeWebView.postMessage(s);
    } };
    try { Object.defineProperty(w, 'ReactNativeWebView', { configurable: true, get: () => stub, set: () => {} }); } catch { /* déjà posé, non modifiable */ }
  }

  function adresse() {
    if (ici() === 'pi') return '/ancien?kiosk=1&startup=direct';
    let t = new URLSearchParams(location.search).get('t'); try { t ||= localStorage.getItem('pixel_t'); } catch { /* page privée */ }
    return '/ancien' + (t ? '?t=' + encodeURIComponent(t) : '');
  }
  function montrer(panneau) {
    boite = document.createElement('div'); boite.id = 'ancien';
    boite.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000';
    const f = cadre = document.createElement('iframe'); f.title = 'Pixel'; f.allow = 'autoplay; camera; microphone; fullscreen; clipboard-write';
    f.style.cssText = 'position:absolute;left:var(--sg,0px);top:var(--sh,0px);width:calc(100% - var(--sg,0px) - var(--sd,0px));height:calc(100% - var(--sh,0px) - var(--sb,0px));border:0';      // pas sous la caméra (cadre.js)
    const x = document.createElement('button'); x.type = 'button'; x.className = 'ancien-croix'; x.setAttribute('aria-label', 'Fermer'); x.textContent = '✕';
    x.style.cssText = 'position:absolute;right:max(10px,var(--sd,0px));top:max(10px,var(--sh,0px));width:60px;height:60px;border:2px solid #fff8;border-radius:50%;background:#000a;color:#fff;font:700 28px/1 sans-serif;padding:0;cursor:pointer';
    x.onclick = fermer;
    f.src = adresse(); boite.append(f, x); document.body.append(boite); window.Ancien.change?.();
    const tot = setInterval(() => museler(f, panneau), 2); f.addEventListener('load', () => { museler(f, panneau); clearInterval(tot); }); setTimeout(() => clearInterval(tot), 15000);
    if (!panneau) return;
    /* PixelPanel dit oui dès que ses scripts sont là, parfois avant que le panneau existe : on attend la page entière, puis on regarde s'il est vraiment ouvert, et on redemande sinon */
    const debut = Date.now(); let demande = false; guette = setInterval(() => {
      let la = false; try {
        const w = f.contentWindow, d = f.contentDocument, feuille = d.querySelector(PANNEAUX[panneau]); la = demande && !!feuille && !feuille.hidden && feuille.getClientRects().length > 0;
        if (!la) demande = w.location.pathname.startsWith('/ancien') && d.readyState === 'complete' && !!w.PixelPanel?.(panneau);
      } catch { /* pas encore */ }
      if (la || Date.now() - debut > 12000) { clearInterval(guette); guette = 0; }
    }, 200);
  }
  function retirer() {
    clearInterval(guette); guette = 0; const la = boite; boite?.remove(); boite = cadre = null; seul = false; if (la) window.Ancien.change?.();
  }
  function ouvrir(quoi) {
    if (ici() === 'local') return false;
    const panneau = Object.hasOwn(PANNEAUX, quoi || '') ? quoi : undefined;
    if (boite) retirer();
    montrer(panneau); return true;
  }
  function fermer() {
    if (!boite) return false;
    const l = raisons(); l.forEach(k => ecartes.add(k)); retirer();
    // l'écran codex demandé : on le rend, pour qu'une nouvelle demande le rouvre
    if (ici() === 'pi' && l.some(k => k.startsWith('ecran:'))) window.Pont?.agir('screen.show', { screen: 'visage' });
    return true;
  }
  window.Ancien = { ouvrir, fermer, change: null, touche: null, get ouvert() { return !!boite; }, get seul() { return !!boite && seul; } };
  if (window.Pont && Pont.ecoute) { Pont.ecoute(['cast', 'airplay', 'amis', 'screen'], () => juger()); if (Pont.S) juger(); }
})();
