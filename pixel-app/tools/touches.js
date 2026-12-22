// Les dessins et les couleurs des cartes, pour les touches du Stream Deck : web/cartes -> pixel/touches.json (lu par pixel/touches.py).
//   node tools/touches.js              réécrit le fichier, après un changement de thème ou d'icône
//   node tools/touches.js --verifie    dit seulement s'il est à jour (tests/test_touches.py)
const fs = require('fs'), path = require('path'), vm = require('vm');
const CARTES = path.join(__dirname, '..', 'web', 'cartes'), SORTIE = path.join(__dirname, '..', 'pixel', 'touches.json');
const lire = f => fs.readFileSync(path.join(CARTES, f), 'utf8');

/* les fichiers de la page, dans une fausse page : ils n'y posent que des données */
const element = () => ({ style: {}, dataset: {}, toggleAttribute() {}, setAttribute() {}, append() {}, prepend() {} });
const page = { document: { documentElement: element(), head: element(), createElement: element }, localStorage: { getItem: () => null, setItem() {} } };
page.window = page; vm.createContext(page);
for (const f of ['ecrans/themes.js', 'kit/icones.js', 'kit/contenu.js']) vm.runInContext(lire(f), page);
const { Themes, PixelIcones, Contenu } = page;

/* une icône : une ligne de texte par rangée ; « # » l'encre, « + » le second ton du sac (coeur.js, icone) */
function icone(id, nom) {
  const { pal, art } = PixelIcones[nom], large = Object.keys(pal).length > 2;
  const signe = c => c === '.' ? ' ' : id === 'ecole' ? ({ b: '+', c: '+', w: ' ' }[c] || '#') : large && 'wk'.includes(c) ? ' ' : '#';
  return art.map(l => [...l].map(signe).join(''));
}
const tableau = (source, nom) => vm.runInNewContext(source.match(new RegExp(`\\b${nom} = (\\[[^\\]]+\\])`))[1]);
const grille = (f, nom) => tableau(lire(f), nom).map(l => l.replace(/\./g, ' '));

/* Pixel : son contour (kit/pixel3d.js, silhouette), échantillonné sur 48 pixels */
function silhouette(n = 48) {
  const src = lire('kit/pixel3d.js'), corps = src.slice(src.indexOf('window.Kit.silhouette')), a = .26;
  const carre = (x, y, w, h) => [x, -y, x + w, -y, x + w, -y - h, x, -y - h];
  const traits = [...['C', 'G', 'D'].map(nom => tableau(corps, nom)), carre(a - 6.1, -6.2, 2.6, 5), carre(a + 3.5, -6.2, 2.6, 5), carre(a - 2.6, -1.6, 1.3, 1.3), carre(a - 1.3, -.3, 2.6, 1.3), carre(a + 1.3, -1.6, 1.3, 1.3)];
  const dans = (p, x, y) => {
    let d = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) d = !d;
    return d;
  };
  const plein = (x, y) => traits.filter(p => dans(p, x, y)).length % 2 === 1;
  return Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => plein(-17 + (i + .5) * 34 / n, 16.9 - (j + .5) * 34 / n) ? '#' : ' ').join(''));
}
const MAISON = [
  '                ',
  '       ##       ',
  '      ####      ',
  '     ######  ## ',
  '    ######## ## ',
  '   ############ ',
  '  ############  ',
  ' ############## ',
  '################',
  '  ############  ',
  '  ####    ####  ',
  '  ####    ####  ',
  '  ####    ####  ',
  '  ####    ####  ',
  '  ####    ####  ',
  '                ',
];
const portes = Contenu.portes.map(p => [p.id, p.id === 'pixel' ? silhouette() : icone(p.id, p.icone)]);
const icones = { accueil: MAISON, ...Object.fromEntries(portes), reglages: grille('cartes.js', 'ROUE'), veille: grille('ecrans/reglages.js', 'LUNE') };

/* [fond, encre, ce qui se touche] de chaque carte ; action : les touches du bas */
function couleurs(t) {
  const e = id => { const r = Themes.ecran(id, t); return [r.c, r.encre, r.ivoire]; };
  return { accueil: [t.ivoire, t.encre, t.ivoire], ...Object.fromEntries([...portes.map(p => p[0]), 'reglages'].map(id => [id, e(id)])), veille: e('nuit'), action: [t.t2, t.clair, t.t2] };
}
const themes = Object.fromEntries(Object.entries(Themes.THEMES).map(([nom, t]) => [nom, { pixels: !!t.pixels, ...couleurs(t) }]));

const lignes = (o, f) => '{\n' + Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${f(v)}`).join(',\n') + '\n }';
const texte = `{\n "themes": ${lignes(themes, v => JSON.stringify(v))},\n "icones": ${lignes(icones, v => '[\n   ' + v.map(l => JSON.stringify(l)).join(',\n   ') + ']')}\n}\n`;
JSON.parse(texte);
if (process.argv.includes('--verifie')) {
  const ok = fs.existsSync(SORTIE) && fs.readFileSync(SORTIE, 'utf8') === texte;
  console.log(ok ? 'à jour' : 'pixel/touches.json n’est plus à jour : node tools/touches.js');
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(SORTIE, texte);
console.log(`pixel/touches.json : ${Object.keys(themes).length} thèmes, ${Object.keys(icones).length} dessins, ${texte.length} octets`);
