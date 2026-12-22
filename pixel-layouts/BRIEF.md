# Brief : un layout pour Pixel

Pixel est un compagnon de bureau pour un enfant de 12 ans : un vieux PC beige imprimé en 3D, avec un écran tactile de 7 pouces (Raspberry Pi 4) et la même appli sur téléphone. Aujourd'hui, son interface est un terminal vert façon années 80. L'enfant trouve le rétro cool, mais **les menus, les animations et la lisibilité sont ratés**, et il y a « trop de texte, et parfois pas assez ». On repart de zéro. Neuf designers font chacun UN layout très différent ; tu en fais un. Le but : que l'enfant dise « waouh, je veux celui-là ».

Regarde l'interface actuelle une seule fois pour savoir ce qu'on quitte : `../pixel-app/preview.png`.

## Ce que tu livres

UN fichier : `layouts/<id>.html` (HTML, CSS et JS dedans, sans bibliothèque). N'écris dans AUCUN autre fichier (surtout pas `kit/`, `tools/`, `index.html` ni le layout d'un autre), ne fais pas de git, ne publie rien. C'est un vrai prototype qu'on touche, pas une image.

En tête : `<!DOCTYPE html>`, `<html lang="fr">`, `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, `<title>`, tes polices par un seul `<link>` Google Fonts (2 familles au plus), puis en bas du body, dans cet ordre :

```html
<script src="../kit/pixel52.js"></script><script src="../kit/icones.js"></script><script src="../kit/contenu.js"></script><script src="../kit/kit.js"></script>
<script>{ /* ton code */ Kit.pret(aller); }</script>
```

## Trois écrans, un seul fichier

`html[data-format]` est posé et suivi par le kit : `pi` (800×480, touché du doigt à 50 cm), `couche` (891×411, téléphone couché), `debout` (411×891, téléphone debout). Chaque format a sa vraie mise en page, pensée pour lui : en `debout`, on tient le téléphone d'une main, donc les actions sont en bas ; en `couche`, il n'y a que 411 px de haut. Pas de défilement de la page. Une liste peut défiler dans sa zone seulement si c'est évident.

## Six écrans : `aller(ecran)`

`aller` reçoit `accueil`, `menu`, `ecole`, `exo`, `pixel` ou `alerte`, doit marcher depuis n'importe quel état et remettre l'écran au propre (l'exo repart à la question 1). Quand le doigt change d'écran, appelle `Kit.aller('ecole')`. Tout le contenu vient de `Contenu` (lis `kit/contenu.js`) ; n'invente pas d'autres données.

1. **accueil** : Pixel bien présent, l'heure, et ce qui compte à 7 h 12 un mardi : le bus à 7:25 (dans 13 min), Maths à 8:00. Le reste ne se voit qu'en touchant. On comprend en 1 seconde comment aller plus loin.
2. **menu** : le système de navigation, LE cœur de ton layout. Les 8 portes de `Contenu.portes`. `jeux`, `parler`, `lumieres`, `minuteur` et `meteo` n'ont pas d'écran : au toucher, elles réagissent joliment et Pixel dit « Bientôt ! ». Si dans ton concept l'accueil et le menu ne font qu'un, `menu` montre l'état ouvert ou déployé.
3. **ecole** : les 6 cours du jour (l'heure et la matière ; la salle au toucher) et les 3 devoirs (le mot court ; la consigne entière au toucher ; on coche, et Pixel fête ça).
4. **exo** : `Contenu.exos`, 3 questions, 4 réponses à toucher. Juste : fête, +10 pièces, question suivante. Faux : l'indice apparaît, la réponse fausse se grise, on réessaie. Progression de la série visible. À la fin, une vraie petite fête puis retour.
5. **pixel** : son niveau, ses pièces, son ventre (2 sur 5), et 6 plats à lui donner : on touche ou on glisse un plat, il le mange, son ventre se remplit, il réagit.
6. **alerte** : l'accueil, puis Pixel prévient que le bus passe dans 13 minutes : grand, impossible à rater, pas agressif, avec « J'y vais » et « Dans 5 min ».

Depuis chaque écran, on revient en UN geste évident, toujours au même endroit.

## Les règles de texte (la plainte n° 1)

- **Coup d'œil** : une icône + 1 à 3 mots + un nombre. Jamais une icône seule sans mot, jamais une phrase dans un bouton.
- **Pixel parle** : une seule phrase courte à la fois (`Contenu.phrases`), dans sa bulle.
- **Le détail** vient au toucher, là où on a touché.
- UNE chose importante par écran, 2 fois plus grande que le reste.
- Aucun texte qui explique l'interface (« touche une carte pour… »). Pas de mots anglais, pas d'emoji (utilise les icônes du kit), vouvoiement interdit, accents et apostrophes ’ corrects.
- Tailles : sur `pi`, 18 px au minimum, 22 px et plus pour ce qui se lit, 44 px et plus pour l'essentiel. Sur téléphone, 15 px au minimum, 18 px pour ce qui se lit. Contraste 4,5:1 au moins, sur chaque fond. Une police de pixels se lit mal en petit : jamais sous 22 px.
- Cibles tactiles : 56 px au moins, 12 px entre elles.

## Les animations (la plainte n° 2)

- Rien n'apparaît « d'un coup » : l'écran suivant NAÎT de ce qu'on a touché (la carte s'agrandit, la porte s'ouvre…) et y retourne. C'est la signature de ton layout ; décide-la avant de coder.
- Le doigt répond en moins de 100 ms (s'enfonce), puis un ressort : `var(--ressort)` (vif, dépasse un peu), `var(--ressort-doux)` (panneaux), `var(--sortie)`. 250 à 600 ms, décalages de 30 à 60 ms entre éléments.
- Pixel réagit à tout : il regarde ce qu'on touche, fête une bonne réponse, a faim, s'étonne.
- Au repos, l'écran vit un peu (un élément ou deux), sans fatiguer.
- C'est un Raspberry Pi 4 : anime seulement `transform` et `opacity`. Pas de `backdrop-filter`, pas de `filter: blur` ni de grosse ombre animée, 30 éléments animés au plus. Boucles JS arrêtées quand l'écran n'est pas affiché.
- `Kit.calme` vrai ou `prefers-reduced-motion` : tout est à sa place finale, sans mouvement.
- Un élément qui entre en animation a son état final dans son style normal, et son départ dans `from`.

## Le kit (lis `kit/kit.js` en entier, c'est court)

- `Kit.visage(canvas, {couleurs, cadre, arrondi, espace})` : son vrai visage, 75 animations (`joue('succes')`, `joue('ecoute', true)`, `repos()`). Ids utiles : content, salut, rire, surpris, fier, amoureux, etoiles, triste, confus, reflechit, idee, parle, succes, erreur, notification, sommeil, mange, repu, petit-creux, compte, concentre, en-feu, ding, trepigne. Il cligne des yeux et suit le doigt tout seul. Il n'a pas de fond : pose-le sur une surface à toi. Des yeux clairs sur fond foncé ou foncés sur fond clair ; adapte ses 7 couleurs à ta palette.
- `Kit.petit(canvas, {couleurs})` : petit Pixel avec un corps, qui marche, saute, dort (`fait('marche')`, `sens(-1)`, `fait('bravo', 1200)`). Déplace le canvas avec `transform`.
- `Kit.icone(nom, taille, palette)` et `<i data-icone="bus" data-taille="64"></i>`, `Kit.plat('pizza', 72)` : images en pixels, à recolorer. Icônes : ecole devoirs bus reveil minuteur maths jeux pixel lumieres meteo parler agenda musique boutique reglages parents etoile piece coeur eclair coche croix svt sport globe livre parole. Tailles : multiples de 16 (icônes), de 12 (plats), de 24 (petit Pixel). Après avoir créé du HTML par script, appelle `Kit.poserIcones(element)`.
- Tu peux dessiner tes propres pixels en plus (décor, objets) : `box-shadow`, SVG en `crispEdges`, ou un petit canvas agrandi en `image-rendering: pixelated`.

## Le niveau attendu

- Un parti pris fort, tenu partout : on doit reconnaître ton layout à une photo floue. Applique ta palette et ton idée à la lettre, en aplats francs qui vont jusqu'aux bords.
- Interdits, parce que vus partout : dégradé violet, fond bleu nuit ou noir avec néons, verre dépoli, cartes blanches toutes pareilles à coins ronds sur fond gris, bordure colorée à gauche d'une carte, petits titres en capitales espacées, crème avec une police à empattements, ombres floues grises.
- 12 ans, pas 5 : pas de comptine ni de rose bonbon partout. Pense aux jeux, aux appareils et aux applis qu'on aime à cet âge.
- Composition : vrais contrastes de taille, éléments alignés, aucun grand trou, rien de collé aux bords (16 px au moins), rien qui se chevauche sans raison.
- Vrais `<button>`, `aria-label` si besoin, focus visible.

## Contrôle

`node tools/shots.js <id>` ouvre tes 6 écrans dans les 3 formats, mesure des défauts (texte trop petit, coupé, superposé, cible trop petite, erreur JS) et fait 3 planches PNG. **Regarde les trois planches avec l'outil Read**, comme un directeur artistique exigeant : est-ce beau ? lisible à 50 cm ? équilibré ? Corrige, recommence : 2 à 4 tours. Un défaut mesuré peut être voulu (un élément en cours d'animation), mais vérifie-le. Vérifie aussi un parcours au doigt avec un petit script Playwright (dans ton dossier de travail temporaire, `require('playwright')` marche partout) : accueil → menu → école → cocher un devoir → retour ; exo faux puis juste jusqu'à la fin ; donner un plat ; alerte → « J'y vais ».

Tu as environ 15 minutes. Écris vite une première version complète, regarde-la, puis améliore. Quand c'est fini, réponds en 5 lignes au plus : ton geste de navigation, ta signature animée, ce qui reste imparfait.
