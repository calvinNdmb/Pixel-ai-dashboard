# Brief : « Cartes », en beaucoup plus calme

Parmi neuf layouts, l'utilisateur a choisi **Cartes** (`layouts/cartes.html`) : « au niveau animation et layout, mon préféré est cartes. Mais c'est super chargé visuellement. » Donc : **on garde le geste et les animations, on enlève presque tout le reste.** Trois designers font chacun une version calme, très différente des deux autres. Tu en fais une.

Lis d'abord `BRIEF.md` (règles communes : fichier, 3 formats, 6 écrans, texte, animations, kit, contrôle ; tout reste vrai sauf ce qui est dit ici), puis `layouts/cartes.html` en entier. Pars d'une copie : `cp layouts/cartes.html layouts/<ton-id>.html`, garde son moteur (éventail, glisser, carte qui se retourne et devient l'écran, ressorts), et refais le dessin.

## Ce qui charge l'original, et qui disparaît

- Trois contours par carte (crème, encre, ombre). → **Aucun contour. Aucune ombre, ou une seule, nette et discrète, sous la carte qu'on tient.**
- Un décor dessiné dans chaque carte (route, nuages, fenêtre, étoiles…). → **Une seule grande icône du kit, posée sur le vide.**
- Cinq ou six couleurs vives à la fois. → **Deux couleurs et une encre par écran** (les icônes et les plats gardent les leurs).
- Tout en graisse 900. → **Un seul élément très gros et gras par écran ; tout le reste en 500 ou 700, en deux tailles au plus.**
- Une bulle, un petit visage encadré et des pièces sur chaque écran. → **Pixel ne parle que si on le touche, si on réussit ou si le bus arrive ; sa bulle s'en va seule après 3 s.** Les pièces et le niveau se voient en touchant Pixel. Les +10 pièces s'envolent, sans compteur affiché.
- Rayons de soleil, reflet arc-en-ciel, tampon, éclairs, monstre, tapis rond, cartes penchées au repos. → **Supprimés.** Une carte n'est penchée que dans l'éventail ou sous le doigt.

## Ce qu'on voit au repos (le maximum, pas un exemple)

1. **accueil** : l'heure, Pixel, la prochaine chose (Bus, 13 min), l'entrée vers les cartes avec son mot. Rien d'autre : ni la date, ni Maths, ni bulle (ils viennent en touchant l'heure ou le bus).
2. **menu** : la carte du milieu (icône, nom, une seule info) et ses voisines (icône et nom, rien de plus). « Retour ».
3. **ecole** : les 2 devoirs à faire et le prochain cours. Les autres cours viennent d'un geste (« 6 cours » qui se déploie), le devoir fait est réduit à une coche et son nom, ou rangé.
4. **exo** : la question, 4 réponses, 3 points de progression, « Retour ». La consigne en petit sous la question.
5. **pixel** : Pixel en grand, son ventre (5 crans et le mot « Ventre »), 3 plats avec leur nom ; les 3 autres en faisant glisser la rangée (on en voit dépasser un, pour qu'on comprenne).
6. **alerte** : « 13 min », « Bus 4 », « J'y vais », « Dans 5 min », et Pixel.

**Au moins la moitié de l'écran est vide**, et ce vide est composé : tout s'aligne sur 2 ou 3 lignes communes, avec 32 px de marge au moins sur `pi` (20 px sur téléphone). Ce qui se touche se reconnaît quand même au premier coup d'œil. Calme ne veut pas dire fade ni bébé : gros aplats francs, belles proportions, contraste 4,5:1.

## Les animations : on n'en perd aucune des bonnes

L'éventail qui s'ouvre, la carte qui saute au milieu, celle qui se retourne et devient l'écran, puis y retourne ; le doigt qui enfonce ; Pixel qui réagit. Comme il y a moins de choses, chaque mouvement se voit mieux : soigne-le (une seule chose importante bouge à la fois, 300 à 500 ms, un petit dépassement). Au repos, seul Pixel vit. Confettis : 12 au plus, 1 s, seulement à la fin de la série d'exos.

## Contrôle

`node tools/shots.js <ton-id>`, puis **regarde les trois planches avec Read** et pose-toi une seule question : que puis-je encore enlever ? Fais au moins deux tours. Compare avec la planche de `cartes`. Puis un parcours au doigt (voir `BRIEF.md`) sans erreur JS dans les 3 formats. Tu as environ 10 minutes. Réponds en 5 lignes au plus : ce que tu as gardé, ce que tu as enlevé, ce qui reste imparfait.
