/* La liaison avec Pixel. Sur le Pi, au téléphone relié et dans un navigateur : son serveur (pixel-app/server.py), par un WebSocket.
   Dans l'appli Android sans Pi : PixelLocal (web/local.js), dans la page, derrière une prise de la même forme.
     Pont.S                       le dernier état reçu, jamais null (VIDE remplit ce qui manque)
     Pont.agir(action, args)      demande quelque chose à Pixel ; false s'il n'est pas là
     Pont.ecoute(cles, fn)        fn(S, avant) quand une de ces clés a vraiment changé ; rend de quoi arrêter
   Le serveur envoie tout son état au moins une fois par seconde (la charge du Pi change tout le temps) : seules les clés
   que quelqu'un écoute sont comparées, et rien ne se redessine pour rien. */
window.Pont = (() => {
  'use strict';
  const qs = new URLSearchParams(location.search), range = { lit(k) { try { return localStorage.getItem(k); } catch { return null; } }, ecrit(k, v) { try { localStorage.setItem(k, v); } catch { /* page privée */ } } };
  const local = !!(window.PIXEL_LOCAL && window.PixelLocal), kiosque = qs.has('kiosk'), ici = local ? 'local' : kiosque ? 'pi' : window.ReactNativeWebView ? 'telephone' : 'web';
  let code = qs.get('t') || range.lit('pixel_t');
  if (qs.get('t')) { range.ecrit('pixel_t', code); const u = new URLSearchParams(qs); u.delete('t'); history.replaceState(null, '', location.pathname + (u.size ? '?' + u : '')); }
  if (code && !kiosque && !local) document.cookie = `pixel_t=${encodeURIComponent(code)}; path=/; max-age=31536000; samesite=strict`;      // les images envoyées au Pi (/cast/…) et l'ancienne page le portent aussi

  const VIDE = {
    screen: 'visage', mood: { name: 'neutre', until: 0 }, view: { theme: 'retro' }, anim: null, scene: null, toast: null, weather: null, cast: null,
    lights: { status: '', rooms: [], scenes: [] }, chat: { phase: 'idle', status: '', messages: [] }, agenda: { status: '', events: [] },
    timer: { mode: 'TRAVAIL', total: 1500, left: 1500, running: false, ends_at: 0, done: 0 }, sys: { bright: 1, hw_bright: false }, settings: {},
    boutique: { pieces: 0, possede: [], porte: {}, total: 0, cadeau: false, gain: null }, nourrir: { on: true, ventre: 60, faim: 0, gouts: { aime: [], deteste: [], prefere: '' } },
    exos: { cur: null, last: null, ev: null, niveau: 2, reglages: {}, stats: { justes_jour: 0, objectif: 5, serie: 0 }, kinds: [] },
    reveil: { times: ['07:00', '09:00'], days: [], last: '', snooze: 0, ring: 0, version: 0, next: '', clock: '', day: '', error: '', audio: '' },
    wifi: { ok: false, nets: [], ssid: '', signal: 0 }, voix: { ok: false, why: '', on: false, partial: '', level: 0, last: null }, habitudes: { horaires: { reveil: 450, coucher: 1260 } },
    cartes: { theme: null, skin: null, habit: null, acquis: [], son: 60, jeux: { gagne: 0, max: 30 }, bus: null, ecole: null, maj: 0 },
    maj: { ok: false, etat: '', version: '', date: 0, n: 0, nouv: [], msg: '', afaire: '' },
  };
  let version = '';      // celle du serveur quand la page s'est ouverte
  let S = { ...VIDE }, prise = null, attente = 500, enLigne = false, ouvert = false, decalage = 0, retour = 0, garde = 0;
  const oreilles = new Set(), textes = {}, app = m => {
    if (m.ouvre && ici === 'telephone' && !window.PIXEL_APP) m = { menu: true };      // une appli d'avant la 1.6 ne sait pas ouvrir un de ses écrans : son menu
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m));
  };
  let naitre; const pret = new Promise(ok => { naitre = ok; });

  function recu(p, copie) {
    const neuve = !copie && p.maj?.version; if (neuve) { if (version && neuve !== version) return location.reload(); version = neuve; }      // Pixel s'est mis à jour (pixel/maj.py) : ses fichiers ont changé
    const avant = S; S = { ...VIDE, ...p }; if (p.server_now && !copie) decalage = p.server_now - Date.now();
    const change = new Set(); for (const k in textes) { const t = JSON.stringify(S[k]); if (t !== textes[k]) { textes[k] = t; change.add(k); } }
    if (change.size) for (const o of [...oreilles]) if (o.cles.some(k => change.has(k))) { try { o.fn(S, avant); } catch (e) { console.error('Pont : ' + e.message, e); } }
    naitre();
  }
  /** L'appli Android relit cette copie : sans le Pi, le Pixel du téléphone ressemble au vrai (src/plugs.ts, piSeed). Le carnet d'humeur reste sur le Pi. */
  function garder(vite) {
    if (kiosque || local || !S.server_now || (!vite && Date.now() - garde < 20000)) return; garde = Date.now();
    range.ecrit('pixel_snap', JSON.stringify({ ...S, chat: { ...S.chat, messages: [] }, codex: S.codex && { ...S.codex, lines: [] }, humeur: undefined, reveil: undefined, kept_at: garde }));
  }
  const ADRESSE = '/ws' + (code ? '?t=' + encodeURIComponent(code) : '');
  function brancher() {
    prise = local ? window.PixelLocal.socket() : new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${ADRESSE}`);
    prise.onopen = () => { ouvert = enLigne = true; attente = 500; if (!local) app({ pi: true }); liaison(); };
    prise.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'state') { recu(m.data); garder(); } };
    prise.onclose = () => {
      const avant = enLigne; enLigne = false; if (!local) app({ pi: false }); if (avant) { garder(true); liaison(); } if (!ouvert) refuse();
      clearTimeout(retour); retour = setTimeout(brancher, attente = Math.min(attente * 2, 8000));
    };
  }
  /** Jamais relié : pas le bon code (403), ou pas de Pi du tout. En attendant, Pixel se réveille avec sa dernière copie. */
  function refuse() {
    if (kiosque) return; if (!S.server_now) { try { const g = JSON.parse(range.lit('pixel_snap')); if (g && g.boutique) recu(g, true); } catch { /* rien de gardé */ } }
    fetch(ADRESSE, { cache: 'no-store' }).then(r => { if (!ouvert && r.status === 403) { app({ access: false }); P.refus = true; liaison(); naitre(); } }, () => {});
  }
  const suivis = new Set(), liaison = () => suivis.forEach(f => f(enLigne));
  addEventListener('online', () => { if (prise && prise.readyState === 3) { clearTimeout(retour); attente = 500; brancher(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) garder(true); });

  const P = {
    ici, pret, app, refus: false, get S() { return S; }, get enLigne() { return enLigne; }, get code() { return code; },
    /** Quand on a parlé ou écrit à Pixel sur cet écran (performance.now()) : ce qu'il lance juste après est pour ici (aller.js). */
    demande: -1e9,
    agir(action, args = {}) { if (!prise || prise.readyState !== 1) return false; if (action === 'cmd' || action === 'voix.start') P.demande = performance.now(); prise.send(JSON.stringify({ action, args })); return true; },
    ecoute(cles, fn) { const o = { cles: [].concat(cles), fn }; for (const k of o.cles) if (!(k in textes)) textes[k] = JSON.stringify(S[k]); oreilles.add(o); return () => oreilles.delete(o); },
    /** L'heure du serveur, en ms : les fins de minuteur sont écrites avec elle. */
    maintenant: () => Date.now() + decalage,
    /** fn(enLigne) quand la liaison tombe ou revient. */
    liaison(fn) { suivis.add(fn); },
    demarrer() { brancher(); setTimeout(naitre, 2500); },
  };
  return P;
})();
