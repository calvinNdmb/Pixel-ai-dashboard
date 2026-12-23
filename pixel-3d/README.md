# Pixel en 3D

Pixel, la mascotte de l'appli, en volume et en dessin animé. Sa forme au repos est celle de son dessin, au pixel près. Dès qu'il joue une animation, il devient élastique : ses mains se changent en gants à doigts, son torse gonfle, ses yeux jaillissent. À la fin, il reprend exactement sa forme.

Quand personne ne joue avec lui pendant cinq minutes, il se faufile dans un vieil écran vert et y vit en pixel art. L'ordinateur ne calcule alors presque plus rien.

![Pixel et quelques animations](preview.png)

## L'ouvrir

Ouvre `index.html` dans un navigateur, ou lance un petit serveur dans ce dossier :

```sh
python3 -m http.server 8000      # puis http://localhost:8000
```

Rien ne vient d'Internet : three.js et la police sont dans le dossier.

L'adresse accepte des options, par exemple `index.html?seul=1&veille=60` :

| Option | Effet |
| --- | --- |
| `veille=60` | au bout de combien de secondes sans personne il entre dans l'écran (300 si on ne dit rien, `0` : jamais) |
| `eco=1` | 30 images par seconde au lieu de 60. C'est automatique sur un Raspberry Pi, et sur toute machine qui n'arrive pas à suivre. `eco=0` l'interdit |
| `seul=1` | lui seul, sans titre ni boutons : pour un écran toujours allumé |
| `humeur=dodo` | son humeur au départ : `content`, `surpris`, `fier`, `amoureux`, `dodo`, `clin` |
| `decor=appli` | le décor sombre |
| `mesure=1` | affiche ce qu'il coûte : images par seconde, temps de calcul, mémoire |

## Ajouter une animation

Une animation est une liste de **moments**, dans un des fichiers du dossier [`animations`](animations) (gestes, émotions, gags, attente, moments, doigt, vieil écran). Son bouton apparaît tout seul, dans l’onglet que dit `groupe` : `gestes`, `emotions`, `gags`, `moments` (« Magie »), `attente`, `doigt` ou `ecran`. Son nom (`youpi`) ne doit pas déjà servir.

```js
youpi: { nom: 'Youpi', groupe: 'gestes', temps: [
  [0,    'tasse', 'yeux:serres'],                                       // il prend son élan : toujours dans l'autre sens d'abord
  [0.25, '~sec', 'etire', 'visage:joie', 'mains:ciel+ouverte', { jolt: [0, 60] }],   // le geste, vif
  [0.5,  '~normal', 'droit', { mains: { turn: [0, 0.4, 3] } }, 'fx:confettis'],      // il tient la pose, les mains s'agitent
  [1.8,  null]] },                                                      // tout revient au repos
```

Chaque moment dit **où aller**, jamais comment : des ressorts font le mouvement, donc il dépasse, rebondit et se pose tout seul. Un moment ne change que ce qu'il nomme, le reste continue. Le dernier moment est toujours `[durée, null]`.

Sur la page, tout est joué à 80 % de la vitesse écrite : une seconde écrite en dure 1,25. C'est `TEMPO`, en haut de [`pixel.js`](pixel.js) : plus petit, il est plus calme ; à 1, il joue exactement ce qui est écrit. Les planches montrent les instants tels qu'ils sont écrits.

Pour la voir, image par image, sur une planche (il faut Node, puis `npm install playwright` et `npx playwright install chromium`) :

```sh
node outils/planche.js youpi                      # 12 images, dans planche-youpi.png
node outils/planche.js youpi --temps 0.2,0.3,1    # ces instants-là
node outils/planche.js youpi --ecran              # la même, dans le vieil écran
node outils/verifie.js youpi                      # erreurs, retour au repos : en 3D (ressort moyen, mou, vif, mouvement réduit) et dans l’écran
node outils/vocabulaire.js                        # redessine les images des mots, plus bas
```

`planche.js` a d'autres options (gros plan, silhouette, pose fixe) : elles sont en tête du fichier.

### Ce qu'on met dans un moment

| Écriture | Sens |
| --- | --- |
| `'inspire'` | un mot de tout le corps |
| `'yeux:jaillis'`, `'oeilg:fermes'`, `'oeild:…'` | ses yeux, ou un seul (g : à gauche de l'image) |
| `'bouche:cri'` | sa bouche |
| `'visage:joie'` | les yeux et la bouche d'un coup |
| `'mains:hanches+poing'`, `'g:…'`, `'d:…'` | où vont ses mains et ce que font ses doigts |
| `'fx:sueur:1.4'` | un effet, et ses réglages après chaque `:` |
| `{ fx: (P) => … }` | un effet écrit sur place. `P` est le personnage |
| `'~sec'` | comment sont les ressorts de son corps et de ses mains à partir de maintenant |
| `{ chest: 1, bow: -0.2 }` | des nombres |
| `{ x: [0, 0.7, 4.5] }` | un nombre qui tremble : `[milieu, amplitude, fois par seconde, décalage]`. Il part toujours du milieu |
| `{ yeux: { pop: 3 }, d: { turn: 0.5 } }` | des nombres d'un œil, de la bouche, d'une main |
| `'yeux:repos'`, `'mains:repos'` | cette partie seule revient au repos |
| `{ elan: 0.12, … }` | juste avant ce moment, il part un peu dans l'autre sens |
| `null` | tout revient au repos |

**`souple: 1`**, à côté du nom de l'animation, évite que ses mouvements glissent : ses mains prennent de l'élan, passent par un arc et laissent traîner leurs doigts ; son corps accompagne ses mains ; sa tête suit ses yeux. À mettre dans toute nouvelle animation. Le reste s'écrit à la main : se baisser avant de monter (`squash: -0.1`, puis `0.06`, puis `0`), les yeux un dixième de seconde avant la tête, une main après l'autre plutôt que les deux ensemble.

### Les mots

Ils sont dans [`poses.js`](poses.js) ; en ajouter un, c'est ajouter une ligne. Un mot mal écrit est signalé tout de suite, avec la liste de ceux qui existent.

**Le corps** : `droit` (remet son corps droit ; il ne touche pas à `x`, `y`, `yaw`, `size`, `pied`, `pend`, `lobeg`…, `meche`) · `inspire` · `expire` · `bombe` (torse en avant) · `tasse` (prêt à bondir) · `etire` · `recule` · `avance` · `penche` · `affaisse` (triste) · `crepe` (aplati par terre) · `face` (tourné vers nous) · `profil` · `dos`

![Les mots du corps](images/corps.jpg)

**Les yeux, la bouche, le visage entier**

![Les visages](images/visages.jpg)

**Les mains** : un endroit et des doigts, avec un `+`. `moufle` à la place des doigts garde la petite main en pixels.

![Les mains](images/mains.jpg)

**Les ressorts** : `~normal` · `~sec` (très vif, presque sans rebond : les surprises) · `~vif` · `~mou` · `~elastique` (rebondit longtemps) · `~lourd` (lent, sans rebond : l'effort) · `~clac` (quasi immédiat)

Ils agissent sur son corps et sur ses mains ; ses yeux, sa bouche et la caméra ont leur propre ressort. Avec `~normal`, une main dépasse son but d'un quart du chemin : pour un long trajet, vise d'abord 80 % du chemin, puis l'arrivée 0,3 s plus tard. Pour changer de côté, elle doit faire le tour : un point hors de sa silhouette, ou `front: -7` (derrière lui).

### Les nombres

Tous valent 0 au repos, sauf indication. Les angles sont en radians (0,5 ≈ 30°), les longueurs en unités : Pixel fait 31 unités de haut, le sol est à 7 unités sous lui.

| Nombre | Effet | Jusqu'où |
| --- | --- | --- |
| `x`, `y` | il se déplace (droite, haut) | `y: -7` : il touche le sol |
| `squash` | étiré (+) ou écrasé (−), son volume ne change pas | −0,6 à 0,6 |
| `wide`, `size` (1) | plus large ; plus grand ou plus petit | 0,5 ; 0,3 à 1,3 |
| `pied` | 1 : il s'écrase depuis le bas, et non depuis le milieu | 0 ou 1 |
| `yaw` | il se tourne. Au repos il est un peu de côté : `0.436` le met face à nous, `-1.135` et `2.007` exactement de profil | −1,2 à 3,4 |
| `pitch`, `roll` | il bascule vers nous ; il roule sur le côté. `'face', { pitch: -1.42, y: -20.4 }` : couché par terre. La tête en bas : `roule: 1` avec `roll: -Math.PI`, puis `roll: 0` pour revenir | ±0,6 |
| `lean`, `bow`, `twist` | il se penche à droite, en avant, se tord | ±0,5 |
| `tip`, `nod` | le haut de sa tête : à droite, en avant | ±0,5 |
| `sway`, `swish`, `flare` | sa jupe : à droite, en avant, ouverte (+) ou fermée (−) | ±0,5 |
| `lobeg`, `lobec`, `lobed` | un pan de sa jupe : plus long (+) ou relevé (−) | ±4 |
| `curl`, `meche`, `prop` | sa mèche : relevée (+), plus longue (1 : le double), qui tourne comme une hélice | ±1 ; 1,5 |
| `tirex`, `tirey` | le bout de sa mèche, tiré | ±8 |
| `chest`, `belly` | son torse, son ventre : gonflé (1 : très gros) ou creusé (−). Le torse le plus fier : `chest: 2, belly: -3, round: 0.5`. S'il tord sa bouche, remonte-la : `bouche: { y: 1.3 }` | −1 à 2 |
| `cheeks`, `round`, `waist` | les joues gonflées ; tout rond comme un ballon ; la taille serrée | 1 ; 1,2 ; 0,8 |
| `head`, `neck`, `long`, `pend` | grosse tête ; le cou s'allonge ; le tronc s'allonge vers le haut ; vers le bas | 0,6 ; 8 ; 8 ; 5 |
| `jaw` | sa mâchoire tombe | 0,8 |
| `bosse`, `bossex`, `bossey` (−4) | une bosse, et où elle est | 1 |
| `jelly`, `glitch` | il tremblote comme de la gelée ; il bugue par tranches | 0,8 ; 1 (13 à l'entrée dans l'écran) |
| `flood` avec `teinte: 'rouge'` | une couleur monte en lui (1 : jusqu'en haut) : `rouge`, `rose`, `bleu`, `or`, `pale`, `lime`, `nuit` | 0 à 1 |
| `flow` (1) | la chute de ses cubes : 0 ils restent suspendus, négatif ils remontent en lui (−4 pour les cacher quand son corps est caché). Remets-le à 2 une seconde avant la fin | −8 à 4 |
| `course` | ses cubes tournent sous lui comme des jambes qui courent | 0 à 1 |
| `lookX`, `lookY` | où il regarde : à droite (+), en bas (+). C'est discret : tourne aussi son corps | ±1,6 |
| `rougir` | ses joues rosissent. `cheek: 0` (au repos : 1) les efface | 0 à 1 |
| `open` (1) | paupières. Il cligne tout seul, sauf quand l'animation se sert de ses yeux | n'y touche pas : `yeux:fermes` |
| `zoom` (1), `shake`, `camx`, `camy` | la caméra. `shake` : un choc, 0,2 à 0,6, jamais plus d'un quart de seconde | 0,8 à 1,3 |
| `ombre` (1) | son ombre au sol | 0 à 1,5 |

**Un œil** (`yeux`, `oeilg`, `oeild`) : `w`, `h` (taille ; en pixels il fait 1,85 sur 3,66), `pop` (jaillit, 6 : très loin), `ang` (+ fâché, − triste), `squint` (plissé), `dx`, `dy` (déplacé ; `dx` va vers l'extérieur, donc en sens contraire pour chaque œil), `bx`, `by` (l'œil sorti se tord), `roll`, `sign` (`coeur`, `etoile`, `croix`, `spirale`), `colour` (`rose`, `or`, `rouge`, `bleu`, `eteint`), `garde` (1 : il garde sa taille quand tout le corps s'écrase).

**La bouche** : `w` (demi-largeur, 1,45), `up`, `down` (ouverture), `smile` (+ sourire, − moue ; 0,55), `n` (2 rond, 6 carré ; 2,4), `teeth` (1 : en haut, 2 : les deux rangées), `tongue` (plus de 1,4 : elle pend), `wag` (elle se balance), `wave` (elle tremble), `x`, `y`.

**Une main** (`mains`, `g`, `d`) :

| Écriture | Sens |
| --- | --- |
| `at: [écart, hauteur, devant]` | par rapport à son axe. Elle suit tous ses mouvements, un dixième de seconde plus tard |
| `de: [écart, hauteur, devant]` | à partir de sa place au repos |
| `la: [x, y, devant]` | à un endroit fixe de l'image, même s'il bouge ou s'en va. Pour les deux mains, écris `bords(x, y, { … })` : chacune de son côté |
| `vers`, `palm` | où pointent les doigts, où regarde la paume : `haut`, `bas`, `dehors`, `dedans`, `avant`, `arriere`, ou trois nombres dans l’ordre dehors, haut, avant, pour une direction entre deux : `[1, 0.5, 0.2]` (un premier nombre négatif : vers le dedans) |
| `doigts: 'poing'` | les doigts, avec leur nom. Ce qui est écrit à côté (`len`, `curl`, `ang`) l'emporte |
| `turn` | elle pivote : `[0, 0.5, 2.4]` fait coucou |
| `size` (1) | grosse main : 1,4 pour un pouce qui compte. Un pouce levé demande `vers: 'dehors'` |
| `out`, `up`, `front`, `curl`, `len`, `ang` | un seul de ces nombres (un tremblement, un doigt) |

**Ce qui arrive une seule fois** : `jolt: [vx, vy]` (une secousse, 30 à 100) · `air: 1` (il saute : à l'atterrissage il s'aplatit) · `tour: 1` (un tour sur lui-même, −1 dans l'autre sens) · `roule: 1` (une roulade) · `pousse: { chest: 4 }` (un coup dans un ressort) · `coupe: { x: -30 }` (il y est aussitôt, sans trajet ; s'il doit y rester, écris aussi `x: -30` ; `mains: 1` : ses mains aussi) · `minois: ['fier', 1.9]` (le visage en pixels d'une humeur, pendant ce temps) · `signale: 'attrape:d'` (la page est prévenue, voir plus bas)

**Ce qui dure sans ressort** : `pas: 1` (il marche) · `allure: 6.5` (vitesse de `x`) · `raide: 1` (il ne respire plus, ne cligne plus ; sa jupe suit quand même s'il se déplace) · `gel: 1` (tout s'arrête net) · `corps: 0` (on ne voit que son visage et ses mains) · `tient: 'd'` (cette main tient le bout de sa mèche) · `ecrit: 'HA'`, `encre: 'rose'` (ce qui est gravé sur les cubes qui tombent, et leur couleur : `lime`, `eau`, `vapeur`, `rose`, `or`, `feu`, `menthe`, `nuit`, `fer`, `peau` (la couleur de son corps), les mêmes que pour les effets)

### Les effets

Ils sont dans [`effets.js`](effets.js), avec leurs réglages ; un effet qui ne sert qu'à une animation reste dans son fichier (`P3.effets({ … })`). Tout est fait de cubes, il n'y a rien d'autre : ni fumée, ni bulle. Pas plus de 60 cubes à la fois, et pas devant ses yeux quand il faut lire son visage : ils ont la même couleur (`dit` et `crache` : vers le côté).

Les bords de l'image sont dans `P.frameBox` (`x0`, `x1`, `y0`, `y1`), ceux du vieil écran dans `P.ecran` (`left`, `right`, `low`, `high`) : ils changent avec la taille de la page, donc demande-les plutôt que de les écrire. Un nombre calculé se donne dans un `fx` : `{ fx: (P) => { P.pose.x = P.ecran.right + 20; } }`.

![Les effets](images/effets.jpg)

`eclats` · `confettis` · `poussiere` · `sueur` · `goutte` · `larmes` · `vapeur` (par les côtés) · `cheminee` (par le haut) · `etoiles` · `coeurs` · `zzz` · `notes` · `mot:BRAVO` · `heure` · `medaille` · `signe:!` · `pluie` · `poids` · `derape` · `crache` · `chute` · `aspire` · `poc` · `contour` · `anneau` · `etincelles` · `jet` · `dit:HA` · `bordures` · `lache`

## Les règles de la maison

1. **Une idée par animation**, et elle se comprend sans texte. Vérifie la silhouette (`--ombre`) sur la pose principale.
2. **Annoncer, faire, tenir.** Il part d'abord dans l'autre sens, le geste est vif (moins de 0,15 s), puis la pose extrême se tient au moins une demi-seconde.
3. **Un visage à la fois.** Une expression tient au moins 0,6 s, et il n'y en a guère plus d'une par seconde. Une seule grande par animation (`enormes`, `jaillis`, `cri`, `gouffre`), au moment fort ; le reste se joue avec des visages simples. Un tremblement reste petit, et à moins de 6 fois par seconde.
4. **Tout ne bouge pas en même temps.** Le regard d'abord, puis le corps, puis les mains.
5. **Il se vide et se remplit.** Quand il inspire, ses cubes remontent en lui (`flow: -6`) ; quand il souffle, des cubes sortent de sa bouche (`fx:crache`).
6. **Ses gants restent hors de sa silhouette**, sauf devant son visage : vert sur vert, on ne les voit pas.
7. **De face, « en avant » ne se voit pas.** Tourne-le (`yaw: -0.75`) ou fais-le regarder ailleurs.
8. **4 à 6,5 secondes écrites**, une seule pose extrême, et tout revient au repos exact.
9. **Jamais de clignotement** ni d'éclair plein écran, rien qui fasse mal ou qui se moque : des enfants le regardent.
10. **Le cadre** va de x −18 à 20 et de y −26 à 23. Le sol est à −22,6, le bas de sa jupe à −15,6, le haut de sa tête à 15,7. Ses mains au repos sont en (−13 ; −5,5) et (13 ; −6).

## Le vieil écran

C'est le même personnage : les mêmes ressorts, les mêmes animations, les mêmes mots. [`ecran.js`](ecran.js) traduit chaque nombre en pixels entiers, en quatre verts. Une animation écrite pour la 3D marche donc aussi dans l'écran.

Là, il n'y a qu'une douzaine d'images par seconde : une pose doit durer au moins 0,15 s pour être vue, et après un grand tour il faut attendre 0,25 s avant de changer de ressort. Une main vue par la tranche n'y est qu'une barre : montre-la de face ou de dos, une seule à la fois devant lui, droite (en haut, en bas ou de côté).

Le passage est dans `animations.js` : `entre` (il galère, puis il passe) et `sort`. Le nombre `ecran` dit jusqu'où il est entré, `brouille` à quel point l'image bugue, et `monde: '2d'` ou `'3d'` où il vit désormais.

Une animation avec `monde: 'ecran'` ne se joue que dedans. Avec `souvent: 2`, il la fait de lui-même de temps en temps ; plus le nombre est grand, plus elle revient.

## Passer de la 3D au dessin, sans l'écran autour

Trois animations ([`animations/passages.js`](animations/passages.js)) changent Pixel de monde d'un coup, là où il est : `aplati` (3D vers dessin), `regonfle` (dessin vers 3D) et `eclate` (dans les deux sens). Demandée depuis le mauvais côté, l'animation le fait d'abord revenir.

- `{ bascule: '2d' }`, `'3d'` ou `'autre'`, dans un moment : l'instant exact où il change. La page est prévenue à cet instant par `onworld('2d' ou '3d')`.
- `passe: '2d'`, `'3d'` ou `'autre'`, à côté de `nom` : le monde où elle l'emmène.

## Ce que le doigt peut lui faire

Touché, il sursaute ; tiré de côté, il tourne. Et sept gestes, dans [`gestes.js`](gestes.js), ont chacun leur animation du même nom dans [`animations/doigt.js`](animations/doigt.js). Tant que le doigt tient, l'histoire attend ; au lâcher, elle continue. Jouée par un bouton, un doigt invisible fait la démonstration.

| Nom | Le geste |
| --- | --- |
| `meche` | tirer le bout de sa mèche |
| `vole` | toucher un cube qui tombe : on le tient, il le réclame |
| `neige` | le secouer de gauche à droite, quatre changements de sens en une seconde et demie |
| `lance` | le tirer loin vers le bas ou vers le haut (un cinquième de l'image), puis lâcher. Un petit tirage l'incline seulement |
| `etirement` | deux doigts qui s'écartent, ou se rapprochent |
| `suspendu` | poser le doigt à côté de lui sans bouger, 0,3 seconde |
| `frontiere` | glisser depuis le bord du bas s'il est en 3D, du haut s'il est dessiné : la ligne entre les deux mondes suit le doigt. Au lâcher, le côté le plus grand gagne |

- Pour en interdire : `new P3.Pixel(canvas, { gestes: { lance: false } })`, ou `gestes: false` pour tous. Pendant qu'il vit : `pixel.gestes.lance = false`.
- `pixel.grab` n'est pas vide tant qu'un doigt (vrai ou invisible) le tient : une page qui a son propre appui long doit alors s'en abstenir. `pixel.drag` existe tant qu'un doigt est posé, et `pixel.drag.moved` devient vrai dès que ce n'est plus un simple toucher.
- Pour un geste de plus : une entrée dans `gestes.js` (où il commence, comment on le reconnaît, ce qu'il fait à ses ressorts), et une animation avec `geste: 'son nom', attend: 0.5` (l'instant où l'histoire attend le doigt).

## Ce qu'une page peut lui demander, et apprendre de lui

| Écriture | Effet |
| --- | --- |
| `pixel.play('tirelire', { pieces: 6 })` | six pièces, de 1 à 20 (4 si on ne dit rien) |
| `pixel.play('noir', { eteint: true })` | il fait noir dès la première image : pour une page qui s'allume |
| `pixel.play('etoile', { etoile: false })` | la page dessine elle-même l'étoile filante ; lui l'attrape et la relance |
| `onworld('2d' ou '3d')` | l'instant exact où il change de monde |
| `onplay(nom ou null)` | une animation commence, ou finit |
| `onmoment(mot, x, y)` | un instant d'une animation, et l'endroit sur son canvas, en pixels de la page : `attrape` (1,5 s) et `relance` (4,4 s) pour `etoile`, `piece` à chaque pièce avalée pour `tirelire` |

`play` renvoie la durée de l'animation, en secondes écrites. Une animation qui dépend de ce qu'on demande donne une fonction à `temps` : `temps: ({ pieces = 4 } = {}) => [ … ]`. Pour prévenir la page : `{ signale: 'attrape:d' }` (`:g`, `:d` : où est cette main ; sans rien : où est sa bouche).

## Sur un Raspberry Pi allumé jour et nuit

- La lumière est calculée une seule fois, puis gardée dans une image.
- Une image n'est dessinée que si elle sert : 30 par seconde pendant une animation, une dizaine dans le vieil écran, aucune si la page est cachée.
- Presque rien n'est créé puis jeté à chaque image, et rien n'est gardé : la mémoire ne monte pas avec les jours.
- Si la puce graphique redémarre, il attend dans le vieil écran et revient quand elle est prête. Sans 3D du tout, il y vit.

Pour l'afficher en plein écran :

```sh
chromium --kiosk --noerrdialogs "http://localhost:8000/?seul=1"
```

`?mesure=1` montre ce qu'il coûte vraiment sur ta machine.

## Les fichiers

| Fichier | Contenu |
| --- | --- |
| `animations/` | **ce qu'il sait faire**, un fichier par groupe |
| `animations.js` | son entrée dans l'écran, sa sortie, ses humeurs, et ce qui sert à toutes les animations |
| `poses.js` | les mots : corps, yeux, bouche, doigts, places des mains, ressorts |
| `effets.js` | les effets en cubes |
| `langage.js` | lit une animation et la vérifie |
| `pixel.js` | le personnage : ses ressorts, son horloge, ses deux mondes |
| `gestes.js` | ce que le doigt peut lui faire (à charger juste après `pixel.js`, qui en a besoin) |
| `corps.js` | sa forme, et tout ce qui la plie ou la gonfle |
| `mains.js` · `visage.js` · `cubes.js` | ses mains, son visage en pixels, ses cubes gravés |
| `ecran.js` | le même, dessiné dans le vieil écran |
| `solide.js` · `lumiere.js` | les volumes à bordures vivantes ; la lumière |
| `index.html` · `style.css` · `page.js` | la page et ses boutons |
| `outils/` | voir une animation image par image, tout vérifier |
| `three.min.js` · `VT323-Regular.ttf` | three.js r160 (licence MIT) ; la police VT323 (licence OFL) |

Dans une autre page, il suffit de deux canvas l'un sur l'autre et de `new P3.Pixel(canvas, { ecran: canvas2 })`, puis `pixel.play('fierte')` ou `pixel.mood('dodo')`.
