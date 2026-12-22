/* node tools/contrastes.js: for each theme of cartes-3d, every colour that is written on another one. Below 4.5 it is a fault (WCAG AA). */
const g = { document: { createElement: () => ({}) }, localStorage: { getItem: () => null } };
new Function('window', 'document', 'localStorage', require('fs').readFileSync(require('path').join(__dirname, '../layouts/cartes-3d/themes.js'), 'utf8'))(g, g.document, g.localStorage);
const { THEMES, ecran } = g.Themes, lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const r = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
let ko = 0;
for (const [n, t] of Object.entries(THEMES)) {
  const l = [['clair/table', t.clair, t.table], ['clair/t2', t.clair, t.t2], ['clair/t3', t.clair, t.t3], ['surnuit/nuit', t.surnuit || t.clair, t.nuit], ['accueil touche', ecran('', t).encre, ecran('', t).ivoire]];
  for (const e of [...Object.keys(t.ecrans), 'nuit', 'reveil']) { const k = ecran(e, t); l.push([e + ' fond', k.encre, k.c], [e + ' ton', k.encre, k.cf], [e + ' touche', k.encre, k.ivoire]); }
  /* in the evening everything at home is under a veil of the colour of the night (t.soir) */
  const soir = h => g.Themes.mele(h, t.nuit, t.soir || .34); l.push(['soir', soir(t.clair), soir(t.table)], ['soir touche', soir(ecran('', t).encre), soir(ecran('', t).ivoire)], ['soir bulle', soir(t.clair), soir(t.t3)]);
  const v = l.map(([m, a, b]) => [m, r(a, b)]).sort((a, b) => a[1] - b[1]), bas = v.filter(x => x[1] < 4.5); ko += bas.length;
  console.log(n.padEnd(7), 'le plus bas :', v[0][0], v[0][1].toFixed(1), bas.length ? '  TROP BAS : ' + bas.map(x => x[0] + ' ' + x[1].toFixed(1)).join(', ') : '');
}
process.exit(ko ? 1 : 0);
