# Les écrans de « Cartes 3D »

« Cartes 3D » (`layouts/cartes-3d.html`) est la version choisie. Ses six premiers écrans sont dans le fichier. Les huit autres (Jeux, Parler, Lumières, Minuteur, Météo, Réglages, Nuit, Réveil) sont dans `layouts/cartes-3d/`, Nuit et Réveil dans le même fichier. Ce guide dit comment en écrire un.

Pour qui : un enfant de 12 ans, en 2026. Écran tactile, trois formats : `pi` 800×480 (le vrai Pixel), `couche` 891×411, `debout` 411×891 (le téléphone).

Ce que l'utilisateur a dit, et qui passe avant tout le reste : il aime les cartes et les animations, mais c'était « super chargé visuellement » ; il y avait « trop de texte et parfois pas assez » ; il veut du moderne « dans le style de Pixel ».

## Les règles du style

1. **Un écran, une couleur.** Le fond est `var(--c)`, son ton plus foncé `var(--cf)`. Pas de dégradé, d'ombre portée, de contour ni de verre dépoli. La seule ombre est celle de Pixel au sol.
2. **L'ivoire se touche.** Tout ce qu'on touche est ivoire `var(--cl)` avec la classe `touche`, et rien d'autre n'est ivoire. L'action principale peut être en encre `var(--encre)` avec le texte en `var(--c)`.
3. **Une seule encre**, `var(--encre)`, pour tous les textes et tous les dessins. Pas d'emoji, pas d'autre couleur.
   **Les couleurs viennent du thème** (`layouts/cartes-3d/themes.js`, choisi dans Réglages) : jamais de couleur écrite en dur dans un écran, toujours `--c`, `--cf`, `--cl`, `--encre`, `--vif` (un petit signe allumé sans texte), `--nuit` et `--surnuit`. Un thème sombre inverse les rôles : l'encre y est claire. Une touche garde son liseré : `box-shadow:var(--lisere)`. Vérifie avec `THEME=retro` et `THEME=neon` devant `node tools/ecran.js`, et `node tools/contrastes.js` après avoir touché aux couleurs.
4. **Une seule chose énorme par écran** (Rubik 900, de 100 à 220 px) : un chiffre ou Pixel. Le reste est petit et rare. Tailles : `var(--g)` en gras pour les mots importants, `var(--p)` pour le reste. Jamais sous 17 px sur `pi`, 14 px ailleurs.
5. **Six choses touchables au plus**, « Retour » non compris, d'au moins 56 px de haut.
6. **Presque pas de texte.** Des mots, pas des phrases. Aucun titre d'écran (la carte l'a déjà dit), aucun mode d'emploi. Français, tutoiement, sans jargon, accents et `’` corrects.
7. **Pixel dit les choses avec son corps.** Une bulle (`T.dire`) seulement si son geste ne suffit pas.
8. **Du pixel par petites touches** : lui, ses cubes, et les dessins faits de carrés (`T.dessin`). Le reste est net et rond (rayons de 22 à 28 px).
9. **Ça répond tout de suite** : quelque chose bouge moins de 100 ms après le doigt, avec un rebond (`var(--ressort)`). Une seule chose bouge à la fois.
10. Avant de finir, demande-toi ce que tu peux encore enlever.

## Ce qu'on n'anime pas

Seulement `transform` (et `translate`, `scale`, `rotate`) et `opacity` : le vrai Pixel est un Raspberry Pi. Jamais la taille, la position (`top`, `left`), la couleur du fond, un filtre ou un flou à chaque image. Pas plus de 20 petits éléments qui bougent en même temps. `T.calme` (l'utilisateur a demandé moins de mouvement) : l'état final arrive sans animation, et rien ne boucle.

Les animations de Pixel suivent la règle de son moteur : un visage tient au moins 0,6 s et arrive avec le premier mouvement, un seul grand visage par animation (`enormes`, `jaillis`, `cri`, `gouffre`), un tremblement à moins de 6 fois par seconde. Pour parler, une bouche qui s'ouvre et se ferme (`bouche: { down: [2, 0.9, 3] }`), pas des bouches qui se remplacent. `node tools/visages.js` dit celles qui ne la suivent pas. Les animations du moteur sont jouées à son rythme calme ; les nôtres à leur vitesse exacte, pour rester calées sur la page.

## Un écran, un fichier

```js
(window.Ecrans ||= {}).meteo = T => {
  const { $, $$, C } = T;                 // $ et $$ cherchent dans la section de l'écran
  let v = null;
  return {
    html: `<div class="grandface"></div>…`,   // posé après « Retour », qui existe déjà ; une « .bulle » est ajoutée à la fin
    css: `#meteo .truc{…} html[data-format=couche] #meteo .truc{…} html[data-format=debout] #meteo .truc{…}`,
    entrer() { v ||= T.pixel($('.grandface'), { ombre: '#1f4a66' }); v.joue('salut'); },   // à chaque ouverture : tout revient au début
    sortir() { },          // avant de fermer : coupe ce que T.apres et T.chaque ne coupent pas
    retour() { return false; },   // facultatif : true si « Retour » a servi à l'intérieur de l'écran
    format() { },          // facultatif : le format vient de changer
    info: () => '2 allumées',    // le mot en bas de sa carte dans le menu, 12 caractères au plus
  };
};
```

Tout le CSS commence par `#<id>`, pour ne rien changer ailleurs. N'écris dans aucun autre fichier que le tien.

| Outil | Ce qu'il fait |
| --- | --- |
| `T.C` | la journée inventée (`kit/contenu.js`) : `C.meteo`, `C.lumieres`, `C.minuteur`, `C.parler`… N'invente pas d'autres données |
| `T.fmt()` | `pi`, `couche` ou `debout` |
| `T.dessin(lignes, taille, encre)` | un dessin en pixels : des lignes de même longueur, `#` pour un carré plein (16×16 en général). Rend un élément |
| `T.icone(nom, taille)` | une icône du kit : `coeur etoile eclair coche croix piece reveil minuteur musique lumieres…` |
| `T.apres(ms, fn)`, `T.chaque(ms, fn)` | plus tard, à intervalles ; coupés tout seuls quand on quitte l'écran. `T.stop()` les coupe tous |
| `T.anime(el, images, options)` | `el.animate`, sauf si `T.calme` (rend alors `null`) |
| `T.dire(texte, ms)`, `T.taire()` | la bulle de Pixel. Place-la dans ton CSS (`#meteo .bulle{left:…;top:…;translate:-50% 0;background:var(--encre);color:var(--ivoire)}`) |
| `T.infos()` | relit les mots des cartes |
| `T.prevenir(texte)` | Pixel le dit s'il est à l'accueil ou dans le menu ; `false` sinon |
| `T.moment` | l'heure qu'il est : `nom` (`lever matin apres soir nuit`), `heure`, `tranche` (pour la météo), `changer(nom)` |
| `T.reveil` | `heure`, `actif`, `encore` (il a demandé 5 min de plus). `T.enMin('6:40')` et `T.enHeure(400)` passent de l'un à l'autre |
| `T.paupieres(fn)` | l'écran se ferme et se rouvre comme des yeux ; `fn` change d'écran au milieu |
| `T.gagner(n)`, `T.lot(n)`, `T.sous(n, taille)` | des pièces de plus dans la bourse ; le carton « +n » et le nouveau total ; un nombre de pièces avec son dessin |
| `T.boutique(boite, v)`, `T.fermerBoutique()` | vend ce qu'il y a dans une boîte qui contient `.bourse`, `.achat` et des tuiles ; en partant, Pixel rend ce qu'il essayait |
| `T.son` | `son.note(hz, { force, quand, duree, volume })`, `son.volume` |
| `T.pixel(el, { ombre, force, humeur })` | un endroit où Pixel peut être : une boîte positionnée, plus haute que large (4 : 5). Il n'y a qu'un Pixel : il va là où on l'appelle |

Classes déjà prêtes : `grandface` (Pixel en grand, à gauche ou en haut, comme dans Mon Pixel), `touche`, `entre` (arrivée en cascade, avec `--i`), `tour` (se retourne), `pips`, `fete` et `lot` (la fin des exos), `bulle`. Lis dans `cartes-3d.html` leur CSS et l'écran « mon Pixel » en entier : c'est le modèle. « Retour » est en haut à gauche (32, 28) sur 144×56, en bas à gauche (bottom 24) sur `debout` : ne mets rien dessous.

## Faire jouer Pixel

`v.joue(id)` rend la durée en secondes. `v.humeur('dodo')` : l'humeur où il revient après chaque animation (`content dodo fier surpris amoureux clin`, ou les tiennes). `v.repos()`, `v.bouche()` (où est sa bouche).

Prêtes : `salut succes fier confus surpris idee amoureux rire` et `k-lire k-parle k-oh k-presque k-oui k-faim`, plus toutes celles du moteur : `coucou saute tourne danse secoue atchoum heure pouce idee bravo compte fierte fourire amour frousse chagrin baille gene choc ballon vertige…`. Pas celles d'`animations/ecran.js`, comme `jongle`, `groove`, `toc` ou `sieste` : elles ouvrent le vieil écran vert.

Écris les tiennes, courtes (1 à 3 s) : `T.animations({ 'meteo-froid': { nom: 'Froid', temps: [ … ] } })`, appelé une fois en haut du fichier, le nom commençant par celui de ton écran. La langue est décrite dans `pixel-3d/README.md` de la branche du Pixel 3D : `git show origin/claude/brave-goodall-5twaxl:pixel-3d/README.md`. Prends modèle sur `courtes()` dans `kit/pixel3d.js` et sur `kit/pixel-3d/animations/`. Les mots permis sont dans `kit/pixel-3d/poses.js`, les effets dans `effets.js`. Une pose doit se lire sans texte ; ses mains restent hors de sa silhouette ou bien devant son visage.

## Contrôler

```sh
node tools/ecran.js meteo vue:debut:1500 "tap:.moment:nth-child(3)" vue:pluie:900      # les 3 formats d'un coup, défauts mesurés ; tous les pas sont décrits en tête du fichier
node tools/anim.js meteo-froid --fond "#9AD7FF"                                       # une animation image par image
node tools/passages.js 1    # et 2, et 3 : ouvrir, revenir, aller vite ; les heures, le réveil, la boutique
```

Regarde **chaque** planche avec Read, dans les trois formats. Au moins deux tours de corrections. Zéro erreur, zéro défaut mesuré (sauf expliqué). Vérifie aussi : ouvrir deux fois de suite, « Retour » au milieu d'une animation, toucher très vite.

---

## Jeux (vert)

`jeux.js` est écrit : le choix, la fin de partie, et ce qu'un jeu reçoit (en tête du fichier). Un jeu dure de 20 secondes à une minute, se comprend sans explication, et se joue au doigt. Son `dessin` (16×16) va sur sa tuile.

- **Cache-cache** (`jeux-cache.js`) : c'est un jeu de cartes. Trois grandes cartes ivoire, dos visible (un « ? » en pixels ou rien). Pixel se montre, plonge derrière l'une (elle bouge un peu), puis les cartes changent de place sous tes yeux, d'abord lentement. On touche une carte : elle se retourne ; il est là et bondit, ou bien elle est vide et il se montre ailleurs. Trois manches, de plus en plus rapides et avec plus d'échanges. On doit pouvoir le suivre des yeux.
- **Chifoumi** (`jeux-chifoumi.js`) : Pixel en grand, trois touches ivoire (poing, feuille, ciseaux, en pixels). On touche, il secoue le poing trois fois, puis montre sa main : `poing`, `ecartee` ou `deux`, énorme et bien visible à côté de lui. Il joue vraiment au hasard. Le signe choisi reste, les deux autres s'effacent ; on voit tout de suite qui gagne : la main perdante s'écrase, Pixel fête ou boude gentiment. Le premier à 2.
- **Étoiles** (`jeux-etoiles.js`) : 25 secondes. Des étoiles ivoire tombent ; on les touche, elles éclatent en carrés, le compte énorme au fond grandit. De temps en temps une étoile en encre vaut 3. Pixel, en bas, les suit des yeux et sautille aux belles séries. Le temps se voit sans chiffre (une barre qui se vide en `scaleX`). Pas plus de 7 étoiles à la fois ; la zone à toucher fait 88 px au moins.
- **Simon** (`jeux-simon.js`) : quatre grandes touches ivoire, un dessin chacune (cœur, étoile, lune, note). Pixel montre la suite : la touche s'enfonce et passe en encre, et il la regarde ou la montre du doigt. Puis c'est à toi (les touches rebondissent une fois). Une de plus à chaque tour, jusqu'à 7. Un raté termine la partie, gentiment.

## Parler (bleu ciel)

Pixel est au centre de tout. En encre, le grand bouton rond du micro (dessin en pixels). À côté, trois idées ivoire, prises dans `C.parler` (la suite tourne à chaque fois). Toucher une idée ou le micro (il prend alors l'idée suivante, car la maquette n'écoute pas vraiment) :

1. **Il écoute** : la main à l'oreille, penché vers nous. Les idées s'en vont. Les mots arrivent un par un, en énorme, à la place. Cinq barres en encre bougent autour du micro comme une voix.
2. **Il réfléchit** une petite seconde (main au menton).
3. **Il répond avec son corps**, et la réponse remplace la question, en énorme : poisson (joues gonflées, mains en nageoires sur les côtés), blague (la question, un silence, la chute, fou rire), pluie (il s'abrite sous ses mains), calcul (il compte sur ses doigts, puis 56), amour, dodo (il s'endort vraiment quelques secondes).
4. Les idées reviennent. Toucher n'importe où pendant qu'il parle passe à la suite.

## Lumières (orange)

La lumière de l'écran est celle de la maison. Quatre grandes tuiles, une par pièce (`C.lumieres`) : le nom et une ampoule. Toucher allume ou éteint. **Glisser le doigt vers le haut ou le bas** règle : l'ivoire monte ou descend dans la tuile (un plein en `scaleY` ou `translateY`, le reste en `var(--cf)`), et le pourcentage s'affiche en grand dans la tuile tant que le doigt est dessus. Une cinquième touche : « Tout éteindre », qui devient « Tout allumer ».

Derrière, un voile prune (`#2B1038`, opacité selon la moyenne des pièces allumées, jamais au-dessus de .86) assombrit l'écran : tout allumé, orange vif ; tout éteint, c'est la nuit. Alors Pixel bâille puis s'endort (`humeur('dodo')`), et quelques étoiles en carrés apparaissent. On rallume : il se réveille en sursaut. Le voile est sous les tuiles et sous Pixel. Les textes restent lisibles dans tous les cas : aucun texte directement sur le fond.

`info()` : « 2 allumées », « 1 allumée » ou « Éteintes », toujours à jour. L'état reste quand on quitte et revient.

## Minuteur (corail)

Le temps est un niveau, et Pixel flotte dessus. Le bas de l'écran est rempli de `var(--cf)` avec un bord en marches de pixels qui ondule doucement (en `transform`) ; Pixel est posé à la surface et bouge avec elle. Plus il y a de minutes, plus c'est haut.

- **Régler** : on tire Pixel vers le haut ou le bas (de 1 à 60 minutes, par minute jusqu'à 10 puis par 5), ou les touches − et +. Le temps est la chose énorme : « 25 » et un petit « min ». Une touche en encre : « C’est parti ».
- **Ça tourne** : « 24:59 » en énorme, le niveau descend, Pixel est concentré (yeux doux, il ne gesticule pas). Deux touches : « Pause » (qui devient « Reprendre ») et « +5 min ».
- **Fini** : le niveau est à zéro, Pixel se pose par terre et sonne (`k-bus` ou la tienne), « Fini ! » en énorme, `+5 pièces`, une touche « Merci ! » qui remet à 25.
- Il continue quand on quitte l'écran (calcule avec `Date.now()`, pas en comptant les images) ; à la fin, `T.prevenir('Minuteur fini !')`, et l'écran montre « Fini ! » à l'ouverture suivante. `info()` : « 25 min » à l'arrêt, le temps restant (« 12 min ») quand il tourne, « Fini ! ».
- Pour la maquette seulement : toucher les chiffres pendant qu'il tourne saute aux 5 dernières secondes.

## Météo (bleu clair)

Pas de carte : le petit dessin et la température sont à l'accueil, à côté de l'heure. On les touche, l'écran s'ouvre sur le moment de la journée où on est, et « Retour » ramène à l'accueil.

Une seule question : je m'habille comment ? La température en énorme (« 4° »), et Pixel vit le temps qu'il fait. Dessous ou à côté, un conseil de quelques mots (`conseil`). Quatre tuiles ivoire (`C.meteo.heures`) : l'heure, un petit dessin (nuage, soleil, pluie, lune, neige), la température. Celle qu'on regarde est en encre. Une touche « 4 jours » retourne les tuiles (`tour`) et montre `C.meteo.jours`, puis devient « Aujourd’hui ».

Quand on touche une tuile, tout l'écran change : un voile par ciel posé sur le fond (opacité seulement ; soleil : aucun, nuage : léger gris bleu, pluie : plus sombre, nuit : prune profond — et alors les textes posés sur le fond passent en ivoire), et ce qui tombe : 14 traits de pluie ou 12 flocons carrés au plus, en `transform`. Un grand nuage ou un soleil en pixels, d'un ton proche du fond, peut passer derrière Pixel. Lui : nuage, il frissonne et se frotte les mains ; soleil, il s'étire, content ; pluie, il s'abrite sous ses mains et regarde en l'air ; nuit, il bâille ; neige, il attrape un flocon ou grelotte de joie.

## Réglages (lavande)

On y entre par une petite carte à part, la roue, toujours visible en haut du menu : les réglages ne sont pas une carte de plus dans la main. Six touches, pas une de plus.

- **Lumière** et **Son** : deux barres sans mot, qui se remplissent d'ivoire sous le doigt. La lumière assombrit vraiment toute l'appli (un voile noir ; sur le vrai Pixel, le rétroéclairage) et ne descend pas sous 10 %. Le son joue une note par cran. Pixel les vit : ébloui, à tâtons, « chut », les mains sur les oreilles.
- **Thème** : les six thèmes. **Wi-Fi** : trois réseaux connus, celui qui est relié est en encre. **Téléphone** : le code à scanner (`http://pixel.local:8080`), toujours foncé sur clair. **Éteindre** : « Éteindre » ou « Redémarrer », puis l'écran se ferme comme une vieille télé ; on le touche, il se rallume.
- « Retour » remonte d'un cran, puis rend la carte qu'on tenait.

## Les heures de la journée

`MOMENTS`, dans `cartes-3d.html`. La carte du dessus est celle qui sert à cette heure-là, et le menu s'ouvre sur elle : École le matin, Exos après les cours, Lumières le soir. Le bus n'est là que le matin. Toucher l'heure montre la date et une seule chose utile : le premier cours, les devoirs, ou le réveil de demain. Le soir, un voile couleur de nuit couvre l'accueil ; après 16 s sans qu'on y touche, Pixel bâille et s'endort.

Dans la maquette, l'heure est inventée. La galerie la change avec le message `{ type: 'moment', moment: 'reveil' | 'matin' | 'apres' | 'soir' | 'nuit' }`.

## Nuit et Réveil

- **Nuit** : presque noir. L'heure, celle du réveil, et Pixel qui dort. On touche : il ouvre un œil, la lumière monte, et on règle le réveil de 5 en 5 min, ou on touche la cloche pour le couper. Il se rendort après 8 s.
- **Réveil** : le jour se lève, Pixel saute puis tend la main. On lui tape dedans, et ça s'arrête. « Encore 5 min » ramène la nuit (dans la maquette, il resonne après 9 s). La musique est plus forte à chaque tour, et s'entend même si le son est coupé dans les réglages.

## La boutique

Les pièces gagnées aux exos, aux jeux et au minuteur achètent des skins, des habits (Mon Pixel) et des thèmes (Réglages). Les prix sont dans `C.boutique` ; ce qui n'y est pas est à lui depuis le début. Pas d'écran de plus, pas de fenêtre : une tuile qu'on n'a pas montre son prix à la place de son nom, on la touche et Pixel l'essaie, puis un seul bouton vient sous lui, « Acheter 60 » ou « Il manque 60 ». Si on part sans acheter, il le rend. Un thème vient avec son skin.

Les habits sont des blocs (`kit/accessoires.js`), tenus par un point de son corps : ils sautent et tournent avec lui, en 3D comme à plat, sans toucher au moteur.
