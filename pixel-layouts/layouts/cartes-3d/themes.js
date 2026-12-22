/* Les thèmes de Cartes 3D : les couleurs de toute l'appli. La galerie lit aussi ce fichier (pour ses pastilles) : il ne fait rien tant qu'on n'appelle pas Themes.poser.
   Un écran a toujours les mêmes rôles :
     c      son fond (et sa carte)            encre   ce qui est écrit, et ce qui est choisi
     cf     un ton de plus sur ce fond        ivoire  tout ce qui se touche
     bord   le tour de sa carte               vif     un petit signe allumé, sans texte dedans (points, étoiles)
   table : le fond de l'accueil et du menu ; clair : ce qui est écrit dessus ; t2, t3 : des touches posées dessus ; nuit, surnuit : la nuit (lumières, météo).
   aube : l'écran dont le réveil prend les couleurs (sinon, École) ; nuit2 : ce qui se touche la nuit (sinon, t2) ; soir : la force du voile de l'accueil, le soir (sinon, .34).
   lisere : un trait autour de ce qui se touche (thèmes sombres). pixels : coins carrés et lettres en pixels. skin : le Pixel qui va avec.
   galerie (fond et encre de la galerie) et pastille : pour elle seule. */
window.Themes = (() => {
  const nombre = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hexa = l => '#' + l.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
  /** a et b mélangées ; k : la part de b. */
  const mele = (a, b, k) => { const x = nombre(a), y = nombre(b); return hexa(x.map((v, i) => v + (y[i] - v) * k)); };
  /** L'ombre qui va sur un fond de cette couleur : la même teinte, foncée et plus dense. */
  const ombre = h => { const l = nombre(h), m = Math.max(...l, 1); return hexa(l.map(v => v * (.25 + .3 * v / m))); };
  const E = ['ecole', 'exo', 'pixel', 'jeux', 'parler', 'lumieres', 'minuteur', 'meteo', 'bus', 'reglages'];
  const ecrans = l => Object.fromEntries(E.map((id, i) => [id, l[i]])), deux = l => ecrans(l.map(([c, cf]) => ({ c, cf })));

  /* néon : le même noir partout, une seule couleur allumée par écran */
  const NOIR = '#0B0616', neon = h => ({ c: mele(NOIR, h, .06), cf: mele(NOIR, h, .28), ivoire: mele(NOIR, h, .15), encre: h, bord: h, vif: mele(NOIR, h, .7), lisere: mele(NOIR, h, .55) });
  const allume = (c, ivoire, encre) => ({ c, cf: mele(c, encre, .16), ivoire, encre, bord: ivoire, vif: ivoire, lisere: null });      // dans un thème sombre, un écran en pleine lumière

  const THEMES = {
    prune: { nom: 'Prune', pastille: '#FF8FC7', skin: 'violet', galerie: ['#6a35e0', '#fff7e6'], table: '#2B1038', t2: '#43204F', t3: '#5A2F69', clair: '#FFF6E6', ivoire: '#FFF6E6', encre: '#22092D', nuit: '#2B1038',
      ecrans: deux([['#FFCB2B', '#FFCB2B'], ['#17C3B2', '#11A797'], ['#FF8FC7', '#F070AF'], ['#8EDB4B', '#74C531'], ['#6CC6FF', '#47AEF0'], ['#FF8A3D', '#F5741F'], ['#FF6B6B', '#EE4F54'], ['#9AD7FF', '#74C0F0'], ['#FF8A3D', '#F5741F'], ['#BBA6FF', '#9F86F5']]) },
    /* les quatre verts de son vieil écran, ceux du moteur (pixel-3d/ecran.js) */
    retro: { nom: 'Rétro vert', pastille: '#78FF8C', skin: 'retro', aube: 'lumieres', pixels: true, mono: true, galerie: ['#020A05', '#78ff8c'], table: '#020A05', t2: '#0A3E1A', t3: '#0A3E1A', clair: '#78FF8C', ivoire: '#0A3E1A', encre: '#78FF8C', nuit: '#010603', bord: '#22963E', vif: '#22963E', lisere: '#22963E',
      encres: ['#020A05', '#0A3E1A', '#22963E', '#78FF8C'], encresVives: ['#020A05', '#0A3E1A', '#0F6B2B', '#DCFFE1'], plat: { o: '#22963E', a: '#22963E', p: '#78FF8C', d: '#22963E', l: '#78FF8C', k: '#020A05' },
      ecrans: ecrans([...Array(5).fill({ c: '#04190A', cf: '#126B2C' }), allume('#46D463', '#B9FFC4', '#020A05'), ...Array(2).fill({ c: '#04190A', cf: '#126B2C' }), allume('#78FF8C', '#C9FFD2', '#020A05'), { c: '#04190A', cf: '#126B2C' }]) },
    /* une console de poche : quatre verts pâles */
    poche: { nom: 'Console', pastille: '#E0F8D0', skin: 'retro', pixels: true, mono: true, galerie: ['#88C070', '#081820'], table: '#346856', t2: '#28503F', t3: '#28503F', clair: '#E0F8D0', ivoire: '#E0F8D0', encre: '#081820', nuit: '#12302C', soir: .2, surnuit: '#E0F8D0',
      encres: ['#081820', '#346856', '#5E9A66', '#E0F8D0'], plat: { o: '#081820', a: '#88C070', p: '#346856', d: '#346856', l: '#E0F8D0', k: '#081820' },
      ecrans: ecrans([['#88C070'], ['#A6D48C'], ['#88C070'], ['#A6D48C'], ['#88C070'], ['#BCE39F'], ['#88C070'], ['#A6D48C'], null, ['#88C070']].map(l => l ? { c: l[0], cf: mele(l[0], '#346856', .3) } : { c: '#081820', cf: '#346856', encre: '#E0F8D0', ivoire: '#346856', bord: '#E0F8D0' })) },
    neon: { nom: 'Néon', pastille: '#FF5CC8', skin: 'nuit', aube: 'lumieres', galerie: ['#0B0616', '#ff5cc8'], table: NOIR, t2: '#251B3E', t3: '#251B3E', clair: '#F4EEFF', ivoire: '#251B3E', encre: '#F4EEFF', nuit: '#05030B', lisere: '#4B3A75',
      ecrans: { ecole: neon('#FFE14D'), exo: neon('#2BFFD5'), pixel: neon('#FF5CC8'), jeux: neon('#9DFF3C'), parler: neon('#4DC3FF'), lumieres: allume('#FF9A3D', '#FFE6C9', '#1C0A12'), minuteur: neon('#FF6673'), meteo: neon('#8FD0FF'), bus: allume('#FF4FA3', '#FFD3E8', '#1C0414'), reglages: neon('#B79BFF') } },
    ocean: { nom: 'Océan', pastille: '#7FE3DC', skin: 'mangue', aube: 'lumieres', galerie: ['#0b5f8f', '#f1fbff'], table: '#08304F', t2: '#124468', t3: '#1A5580', clair: '#F1FBFF', ivoire: '#F1FBFF', encre: '#04203A', nuit: '#051C33',
      ecrans: deux([['#7FE3DC', '#58CFC7'], ['#37C2C9', '#24A8B0'], ['#8DB6FF', '#6E9DF2'], ['#5FE0A8', '#42C88D'], ['#5CC4FF', '#3AAAEB'], ['#FFC46B', '#F5AE49'], ['#FF9A85', '#F27F68'], ['#A9E2FF', '#82CDF2'], ['#FFC46B', '#F5AE49'], ['#C3B8FF', '#A596F2']]) },
    bonbon: { nom: 'Bonbon', pastille: '#FFA3D3', skin: 'rose', galerie: ['#ffb3da', '#4a1038'], table: '#FFDDEE', t2: '#FFFFFF', t3: '#FFFFFF', clair: '#4A1038', ivoire: '#FFFFFF', encre: '#4A1038', nuit: '#4B2A73', nuit2: '#6A4596', surnuit: '#FFFFFF',
      ecrans: deux([['#FFDF7E', '#FFDF7E'], ['#93E6CC', '#6FD3B4'], ['#FFA3D3', '#F784BF'], ['#BDEB85', '#A2D965'], ['#A6D5FF', '#82BFF5'], ['#FFB585', '#F79C64'], ['#FF9A9F', '#F47D85'], ['#BEE4FF', '#99CEF5'], ['#C9A6FF', '#B189F2'], ['#8FDCEB', '#6BC5D8']]) },
  };

  let actuel = 'prune'; try { const g = localStorage.getItem('pixel-theme'); if (THEMES[g]) actuel = g; } catch { /* page privée */ }
  const feuille = document.createElement('style');
  /** Les couleurs d'un écran, toutes remplies. La nuit a celles de la nuit ; le réveil, celles de l'écran le plus ensoleillé (aube). */
  const ecran = (id, t = THEMES[actuel]) => { const e = t.ecrans[id === 'reveil' ? t.aube || 'ecole' : id] || (id === 'nuit' ? { c: t.nuit, cf: t.nuit2 || t.t2, encre: t.surnuit || t.clair, ivoire: t.nuit2 || t.t2, bord: t.t2, vif: t.surnuit || t.clair } : {}), d = { ...t, ...e }; return { c: d.c || t.table, cf: d.cf || t.t2, encre: d.encre, ivoire: d.ivoire, bord: d.bord || d.ivoire, vif: d.vif || d.ivoire, lisere: d.lisere }; };
  function ecrire() {
    const t = THEMES[actuel], trait = l => l ? `inset 0 0 0 3px ${l}` : 'inset 0 0 0 0 #0000';
    const roles = r => `--encre:${r.encre};--ivoire:${r.ivoire};--cl:${r.ivoire};--vif:${r.vif};--bord:${r.bord};--lisere:${trait(r.lisere)}`;
    feuille.textContent = `:root{--prune:${t.table};--prune2:${t.t2};--prune3:${t.t3};--clair:${t.clair};--nuit:${t.nuit};--surnuit:${t.surnuit || t.clair};--soir:${t.soir || .34};${roles(ecran('', t))};--police:${t.pixels ? "'Jersey 10'," : ''}Rubik,system-ui,sans-serif}`
      + [...E, 'nuit', 'reveil'].map(id => { const r = ecran(id, t); return `${id === 'bus' ? '#alerte' : '#' + id},[data-coul=${id}]{--c:${r.c};--cf:${r.cf};${roles(r)}}`; }).join('');
    const h = document.documentElement; h.dataset.theme = actuel; h.toggleAttribute('data-pixels', !!t.pixels); h.toggleAttribute('data-mono', !!t.mono);
  }
  return {
    THEMES, mele, ombre, ecran,
    /** Les encres de Pixel à plat, selon l'écran où il est : sur un écran allumé, ce qui brille en lui doit être plus clair que le fond. */
    encres(id) { const t = THEMES[actuel]; return t.encresVives && (id === 'bus' || id === 'lumieres' || id === 'reveil') ? t.encresVives : t.encres; },
    get actuel() { return actuel; }, get theme() { return THEMES[actuel]; },
    /** Prend un thème (ou garde l'actuel) et l'écrit dans la page. */
    poser(nom) { if (THEMES[nom]) { actuel = nom; try { localStorage.setItem('pixel-theme', nom); } catch { /* page privée */ } } if (!feuille.isConnected) document.head.append(feuille); ecrire(); },
  };
})();
