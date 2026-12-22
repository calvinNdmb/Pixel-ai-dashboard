/* THEME=<prune|retro|poche|neon|ocean|bonbon> before a tool of cartes-3d: the page opens with this theme and the skin that goes with it.
   prendre(page) before page.goto. */
const nom = process.env.THEME, g = { document: { createElement: () => ({}) }, localStorage: { getItem: () => null } };
new Function('window', 'document', 'localStorage', require('fs').readFileSync(require('path').join(__dirname, '../layouts/cartes-3d/themes.js'), 'utf8'))(g, g.document, g.localStorage);
const t = nom && g.Themes.THEMES[nom]; if (nom && !t) throw new Error('Thème inconnu : ' + nom);
module.exports = { THEMES: g.Themes.THEMES, prendre: p => t ? p.addInitScript(([n, s]) => { if (sessionStorage.getItem('essai')) return; sessionStorage.setItem('essai', 1); localStorage.setItem('pixel-theme', n); localStorage.setItem('pixel-skin', s); }, [nom, t.skin]) : null };
