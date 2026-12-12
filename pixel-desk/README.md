# Pixel (édition rétro) — v1

Un petit PC beige des années 90… qui est en réalité un Raspberry Pi 4.

- **Le moniteur cathodique** contient l'écran tactile **7"** Freenove à carte bleue (800 × 480, DSI) et, **juste derrière lui, le Pi 4**, sur les 4 entretoises en laiton de l'écran. Il a de grandes grilles perforées, comme un vrai tube : le Pi respire par là.
- **La tour** (le boîtier de bureau) ne contient plus de carte. Le **câble d'alimentation y entre en bas, à l'arrière**, puis monte par le pied jusqu'au Pi. Une **mini enceinte USB** se pose dedans, contre les fentes du côté droit. Sa façade a des lecteurs, des boutons et des voyants **gravés** : du décor pour la v1.
- **Le clavier beige** contient le Stream Deck MK.2 : on sort son module de sa coque noire et on le met dans un clavier rétro imprimé. C'est réversible.

**Aucune soudure, aucun fil à dénuder, et rien à visser dans le boîtier :** tout s'emboîte, se clipse ou se verrouille avec une petite goupille imprimée. Il n'y a que quatre fils, sur le GPIO du Pi : le 5 V de l'écran (deux fils Dupont depuis sa prise blanche) et le bouton d'allumage du moniteur (deux fils, rallongés avec des Wago). Un seul câble sort de Pixel : l'alimentation USB-C du Pi, en bas à l'arrière de la tour.

## Sans vis : ce qui tient quoi

| Assemblage | Comment ça tient | Pour le défaire |
| --- | --- | --- |
| **L'arrière du moniteur sur son cadre** | comme un couvercle de piles : **2 crochets** en bas (on présente l'arrière penché, il s'accroche, on le rabat), puis **2 goupilles** enfoncées par le dessus du cadre | fais levier sous la tête des 2 goupilles, bascule, décroche |
| **Le moniteur, le pied et la tour** | **un conduit imprimé** les traverse tous les trois (les câbles montent dedans). Sa collerette est posée dans le moniteur ; une **fourche** plate se glisse dans ses 2 rainures, sous le dessus de la tour | tire la fourche |
| **Le dessus du clavier sur son socle** | 4 pattes dans 4 logements, et **4 goupilles** par les côtés du clavier | fais levier sous les 4 têtes |
| **Le clavier contre la tour** | **2 rails** au dos du clavier, dans 2 encoches du bas de la façade : la tour descend dessus. Le fond de la tour, une fois fermé, passe sous leurs têtes | ouvre le fond, soulève la tour |
| **Le fond de la tour** | une **baïonnette** : il entre 7 mm en arrière, puis glisse vers l'avant sur des rebords à 45° de la tour (un le long de la façade, 3 de chaque côté). Un **bras à ressort** du fond clique alors devant un taquet de la paroi gauche | écarte le bras avec un tournevis plat, fais reculer le fond |

Les goupilles sont toutes les mêmes (`PixelPin.stl`) : il y en a **6** dans Pixel. On les enfonce avec le pouce jusqu'au clic ; leur tête arrive juste sous la surface. Elles ne travaillent qu'en travers, comme un verrou : elles ne peuvent pas « lâcher » en tirant dessus.

![Ce qui tient quoi](preview-noscrew.png)

Il reste 4 vis dans tout Pixel, et elles ne sont pas dans le boîtier : ce sont les petites vis livrées avec l'écran, qui tiennent le Pi sur les entretoises de l'écran.

## Comment tout est relié

| Quoi | Par où ça passe |
| --- | --- |
| **Le Stream Deck** | un câble USB : prise coudée au dos du module, tunnel sous le clavier, encoche en bas à gauche de la façade de la tour, puis il **monte par le pied** dans le moniteur, jusqu'à un port USB du Pi |
| **L'alimentation** | le câble entre par l'**encoche en bas à l'arrière de la tour** (sous le « ventilateur » gravé), un collier de serrage le tient sur le fond, puis il monte par le pied jusqu'à la prise USB-C du Pi |
| **L'enceinte** | posée dans la tour, son câble USB monte par le pied jusqu'au Pi ; le reste du câble s'enroule dans la tour |
| **L'écran** | sa nappe courte et ses 2 fils (5 V, masse) vont au Pi, fixé dans son dos : ils font quelques centimètres |
| **Le bouton d'allumage** | 2 fils, du bas du moniteur aux broches du Pi, juste au-dessus |
| **Le micro** | un mini micro USB, directement sur un port USB du Pi, dans le moniteur |

Le conduit du pied (20 × 11 mm à l'intérieur) laisse donc monter 3 câbles ronds. Leurs prises y passent une par une.

![Dans la tour](preview-tower.png)

![Pixel rétro](preview.png)

L'écran affiche l'appli Pixel, avec ses trois thèmes (Rétro, Moderne, Manga) et ses menus pour Hue, Claude, Codex, la météo, l'agenda et le minuteur. Elle est dans [`pixel-app/`](../pixel-app/).

![Dedans](preview-inside.png)

> **Le moniteur est fait pour ton écran : la version à carte bleue.** Vitre de **164,5 × 98,5 mm**, 10 mm d'épaisseur avec la carte, mesurée sur le vrai écran (et vérifiée avec le cadre de test). Le moniteur fait 186 mm de large. Le boîtier garde ses 210 mm.

## Pièces à imprimer

Elles sont toutes dans `stl/`, déjà posées dans le bon sens, **sans supports**. Tout en PLA beige ou ivoire. Le socle du clavier, le fond et le pied peuvent être d'un beige un peu plus foncé.

| Fichier | Taille (mm) | Sens d'impression | Filament |
| --- | --- | --- | --- |
| `ScreenFitTest.stl` | 174 × 108 × 6 | cadre de test de la vitre (carte bleue), à plat | 23 g |
| `ScreenMountTest.stl` | 172 × 106 × 12 | **à imprimer en premier** : test de l'écran, face avant sur le plateau, environ 45 min (voir plus bas) | 27 g |
| `ScreenPostTest.stl` | Ø 16 × 10 | **en premier aussi** : un bout de poteau avec sa coupelle, debout, 10 min | 1 g |
| `ScreenSandwichFront.stl` + `ScreenSandwichBack.stl` | 172 × 131 × 14 et × 27 | **le test complet** : l'écran serré entre la fenêtre et les 4 poteaux, avec le Pi derrière, fermé comme le vrai moniteur (2 crochets, 2 goupilles). 2 impressions, environ 2 h 20 (voir plus bas). Il remplace `ScreenMountTest` et `ScreenPostTest` si tu veux tout vérifier d'un coup | 88 g |
| `PixelPin.stl` | 9 × 11 × 3 | **la goupille**, à plat. **Imprimes-en 8** d'un coup (dans Bambu Studio : clic droit, « Cloner ») : 2 pour le test sandwich, que tu reprendras pour le moniteur, 4 pour le clavier, 2 d'avance. 10 min | moins de 1 g |
| `StreamDeckFitTest.stl` | 112 × 75 × 11 | test des touches du Stream Deck, à plat, environ 35 min. **Avant le clavier** (voir plus bas) | 19 g |
| `PixelMonitorFront.stl` | 186 × 138 × 17 | face avant sur le plateau (avec le trou du bouton d'allumage) | 91 g |
| `PixelMonitorBack.stl` | 182 × 134 × 114 | dos sur le plateau, avec ses 4 poteaux et ses 4 languettes | 271 g |
| `PixelStand.stl` | Ø 72 × 10 | le pied, à l'envers | 16 g |
| `PixelStandTube.stl` | 27 × 33 × 25 | le conduit du pied, couché sur le côté | 8 g |
| `PixelStandClip.stl` | 42 × 24 × 3 | sa fourche, à plat | 2 g |
| `PixelCase.stl` | 210 × 160 × 64 | la tour, à l'envers (dessus sur le plateau) | 232 g |
| `PixelCaseBottom.stl` | 205 × 148 × 14 | le fond de la tour, à plat (avec le muret de l'enceinte et son bras à ressort) | 91 g |
| `PixelKeyboardTop.stl` | 136 × 96 × 12 | dessus du clavier, à l'envers. **À imprimer tôt** (voir plus bas) | 23 g |
| `PixelKeyboardBase.stl` | 136 × 100 × 34 | socle du clavier, à plat | 104 g |
| `PixelStreamDeckTray.stl` | 136 × 100 × 21 | *option* : plateau pour un Stream Deck resté entier, à la place des deux pièces du clavier | 74 g |

- **Imprimante :** tout tient sur une Bambu Lab P2S (256 × 256 × 256 mm), une grosse pièce par plateau. La plus haute est l'arrière du moniteur : 114 mm.
- **Réglages :** buse 0,4 mm, couches de 0,2 mm, 3 parois, 15 % de remplissage. Supports désactivés.
- **Filament :** environ **1 kg** de beige avec toutes les pièces de test, le test sandwich compris (estimation : 3 parois de 0,42 mm sur toute la surface, 15 % de remplissage dedans). Une bobine de 1 kg est trop juste : prévois-en une deuxième, ou imprime les tests dans une autre couleur.
- **Les petites pièces qui clipsent** (goupilles, fourche, fond de la tour) s'impriment à plat : leurs parties souples plient dans le sens solide du plastique. Garde le sens des fichiers.
- **Surplombs :** il ne reste que des ponts entre deux appuis (fentes d'aération, tunnels de câbles, trous des goupilles) et des pentes à 45°. Le plus long pont fait 24 mm : c'est le bord du trou du conduit, dans le fond de l'arrière du moniteur. Il a 0,6 mm de marge en son milieu, pour qu'un pont un peu affaissé ne serre pas le conduit. Les autres font 14 mm au plus. Tout s'imprime sans support.
- **Détails gravés :** les lecteurs CD et disquette, le bouton d'allumage, le Turbo, les voyants, les boutons du moniteur et les badges « PIXEL ». Tu peux colorier les voyants au feutre si tu veux.

### D'abord : le cadre de test de l'écran

1. Imprime `ScreenFitTest.stl` (174 × 108 × 6 mm, logement de 168 × 102). Pose l'écran dedans, la vitre vers le fond. Il doit entrer sans forcer. (Le logement de 166 × 100 de la première version était trop juste dans le test de montage : il a pris 2 mm dans les deux sens.)
2. Allume l'écran (voir le montage, étape 2) : la fenêtre doit montrer l'image sans aucun bord noir (elle en cache 1 mm sur chaque bord).
3. Si ça ne va pas, suis la liste « Ce qui reste à mesurer » plus bas.

### Avant le moniteur : le test de l'écran

Ton écran, c'est la version à **carte bleue** : vitre de 164,5 × 98,5 mm, 10 mm d'épaisseur avec la carte. **Pas de vis dans l'écran, pas de ruban, pas de clip :** la vitre se pose sur le rebord de la fenêtre, et quand tu fermes le moniteur, **4 poteaux de l'arrière appuient sur les 4 bagues en laiton** des coins de la carte. Chaque poteau finit par une petite coupelle qui coiffe sa bague : elle la centre, et elle ne touche pas la carte. L'écran ne peut plus tomber vers l'arrière. Le logement (168 × 102) a 8 petites nervures qui guident la vitre ; les coupelles des poteaux la centrent.

![Les 4 poteaux](preview-posts.png)

Deux petites pièces de test, avant les grosses :
- `ScreenMountTest.stl` : la zone de l'écran du vrai cadre, coupée court. La même fenêtre, le même logement avec ses nervures, et un bord aussi profond que vitre + carte (+ 0,4 mm). Le dos reste ouvert. Face avant sur le plateau, sans support, environ 45 min (27 g). « TEST ECRAN » est gravé en bas : tiens-le dans ce sens.
- `ScreenPostTest.stl` : un bout de poteau avec la vraie coupelle (1 g, 10 min).

1. Imprime les deux.
2. **La vitre :** pose l'écran dans `ScreenMountTest`, vitre vers le fond. Il doit entrer sans forcer et ne presque pas bouger (les nervures).
3. **L'épaisseur :** le dos de la carte bleue doit arriver **juste sous le bord** (0,4 mm). Pose une règle sur le bord : elle ne doit pas toucher la carte.
4. **La coupelle :** pose `ScreenPostTest` sur une bague en laiton. Elle doit la coiffer sans forcer, avec un tout petit jeu, et ne pas toucher la carte bleue.
5. **L'image :** branche l'écran (nappe et 2 fils, voir le montage, étape 2) et allume. Mets l'écran **dans le bon sens** : vu de face, le bord noir le plus large de la vitre (8 mm) est **en bas**, et celui de 7 mm **à droite**. La fenêtre est posée sur l'image : on ne doit voir **aucun bord noir**, et il ne manque qu'1 mm d'image sur chaque bord.
6. **Les prises :** la nappe, la prise blanche avec ses fils et l'interrupteur ne doivent toucher nulle part (le dos est ouvert).

Si ça ne va pas, change la cote en haut de `generate.py`, puis relance `python3 generate.py` et `python3 tools/verify.py`. Les tests et le vrai moniteur suivent ensemble :
- **la vitre n'entre pas, ou elle flotte :** `SCR_W`, `SCR_H` (164,5 et 98,5), le jeu `SCR_CLR` (0,75), ou la hauteur des nervures `SCR_RIB` (0,3 : elles laissent 0,45 mm) ;
- **la carte dépasse du bord, ou reste loin dedans :** l'épaisseur vitre + carte → `SCR_T` (10). Les poteaux suivent ;
- **la coupelle n'entre pas sur la bague, ou flotte :** le diamètre de la bague → `SCR_NUT_D` (5), ou celui de la coupelle → `SCR_CUP_D` (5,6) ;
- **la coupelle touche la carte :** la hauteur de la bague → `SCR_NUT_H` (3) ;
- **un peu de noir se voit encore, ou trop d'image est cachée, d'un côté :** mesure le bord noir autour de l'image, vu de face, écran allumé → `SCR_BORDER` (3 à gauche, 7 à droite, 4 en haut, 8 en bas). La fenêtre suit, posée sur l'image et `WIN_OVER` (1 mm) plus petite de chaque côté : monte-le à 1,5 si du noir se voit partout ;
- **l'écran n'entre pas, ou bouge trop :** `SCR_CLR` (1,75 mm autour de la vitre mesurée : logement de 168 × 102) ;
- **une prise ou l'interrupteur touche :** leur place vue de face → `SCR_DSI`, `SCR_PWR`, `SCR_SWITCH`.

### Le test sandwich : l'écran serré, avec le Pi derrière

Pour vérifier **avant d'imprimer le moniteur** que l'écran sera bien tenu, pas seulement qu'il entre, et que **la fermeture sans vis marche**. Deux pièces qui le prennent en sandwich, exactement comme le moniteur : devant, la vraie fenêtre et son logement ; derrière, les **4 vrais poteaux à coupelle** qui appuient sur les 4 bagues en laiton. Elles se ferment comme le moniteur : **2 crochets en bas, 2 goupilles en haut**, aux mêmes cotes. Le dos est un cadre ouvert : le Pi reste au dos de l'écran, avec tout branché.

![Le test sandwich](preview-sandwich.png)

| Fichier | Taille (mm) | Impression |
| --- | --- | --- |
| `ScreenSandwichFront.stl` | 172 × 131 × 14 | face avant sur le plateau, sans support, environ 1 h (41 g) |
| `ScreenSandwichBack.stl` | 172 × 131 × 27 | à plat, poteaux vers le haut, sans support, environ 1 h 20 (47 g) |
| `PixelPin.stl` | 9 × 11 × 3 | à plat, 2 exemplaires (imprimes-en 8 d'un coup : elles serviront toutes) |

Aucune vis, aucun outil pour le fermer.

1. Fixe le Pi sur les 4 entretoises de l'écran et branche tout : nappe, 2 fils de l'écran, les 3 adaptateurs coudés (voir le montage, étape 3).
2. Pose `ScreenSandwichFront` face contre la table et l'écran dedans, vitre vers le fond, dans le bon sens (« TEST ECRAN » en bas).
3. **Accroche le dos :** tiens `ScreenSandwichBack` penché, « HAUT » en haut et lisible de derrière : son côté bas touche le devant, son côté haut est levé de 4 à 6 cm. Descends ses **2 crochets** dans les 2 fentes du bas, puis **rabats** le haut : les 2 languettes du haut entrent dans les 2 blocs du haut, et les 4 coupelles coiffent les 4 bagues en laiton.
4. **Les 2 goupilles :** enfonce-en une dans chaque trou du dessus, avec le pouce, les 2 pointes en avant, **jusqu'au clic**. Sa tête arrive juste sous la surface.
5. **Essaie d'ouvrir sans les goupilles, puis avec :** avec, rien ne doit bouger, ni en tirant, ni en tordant. Pour rouvrir, glisse un petit tournevis plat dans le creux à côté d'une tête, fais levier, puis bascule le dos et décroche-le.
6. **Secoue, retourne, penche :** l'écran ne doit ni bouger ni cliqueter. Appuie sur la vitre : elle ne doit pas s'enfoncer.
7. **Regarde par la tranche :** la vitre touche le bord de la fenêtre tout autour, et rien d'autre que les 4 coupelles ne touche la carte bleue.
8. **Le Pi :** il passe dans l'ouverture du dos avec son radiateur. Branche et débranche l'alimentation, le Stream Deck et l'enceinte : les 2 prises USB tournées vers le bas sortent par l'encoche du bas.
9. **Allume :** l'image remplit la fenêtre, sans bord noir.

Le bord extérieur du test est à 1 mm près là où sera la paroi du moniteur, sur les côtés : si une prise dépasse du test, elle touchera le moniteur.

Si ça ne va pas :
- **une goupille n'entre pas :** vérifie son sens (les 2 pointes en avant, à plat dans la fente). Si elle force vraiment, élargis les trous : `PIN_CLR_W` (0,2) ou `PIN_CLR_T` (0,3), de 0,1 mm ;
- **une goupille entre sans clic, ou ressort toute seule :** monte la hauteur de ses bosses, `PIN_BUMP` (0,4), de 0,1 mm, et réimprime seulement les goupilles ;
- **les goupilles sont en place mais le dos bouge d'avant en arrière :** monte `PIN_DRAW` (0,1) de 0,1 mm : les goupilles tirent alors plus fort le dos contre le devant ;
- **le dos ne s'accroche pas, ou le crochet force :** regarde les 2 dents sous les languettes du bas : pas de fil d'impression qui traîne. Le jeu des languettes, c'est `TONGUE_CLR` (0,2) ;
- **l'écran bouge une fois fermé :** les poteaux sont trop courts. Mets les pastilles de feutre de 1 mm dans les coupelles, ou monte `SCR_SQUEEZE` (0,3) de 0,2 mm ;
- **le dos ne se rabat pas jusqu'au bout, ou la vitre force :** les poteaux sont trop longs. Vérifie l'épaisseur vitre + carte (`SCR_T`, 10) et la hauteur des bagues (`SCR_NUT_H`, 3) ;
- **une coupelle tombe à côté de sa bague :** mesure la place des 4 trous des coins (`SCR_HOLE_IN`, 6 mm du bord de la vitre) ;
- **le Pi n'est pas en face de l'ouverture, ou un poteau le touche :** mesure la place de ses entretoises (`SCR_PI_POSTS`) ;
- **le reste** (vitre, bord noir, prises) : comme pour le test de l'écran, juste au-dessus.

Le moniteur suit ces cotes : relance `python3 generate.py` et `python3 tools/verify.py`.

### Avant le clavier : le test du Stream Deck

`StreamDeckFitTest.stl`, c'est le vrai dessus du clavier, coupé autour des touches. Mêmes 15 fenêtres, même pas, mêmes découpes. Dessous, un bord de 9,3 mm : c'est le logement du module dans le socle, avec le même jeu. Ça s'imprime à plat, sans support, en 35 min environ (19 g).

![Le test du Stream Deck](preview-sdtest.png)

1. Imprime `StreamDeckFitTest.stl`. Le texte « SD TEST » est côté haut du module (là où il y a le plus de marge au-dessus des touches).
2. Pose le module à plat, touches vers le haut. Pose le test dessus et appuie doucement.
3. Les 15 touches doivent passer sans frotter et dépasser d'environ 1 mm. Appuie sur chaque touche : elle doit cliquer et remonter toute seule.
4. Le module doit entrer dans le bord sans forcer, sans jouer de plus d'un demi-millimètre. Retourne le tout : le dos du module doit arriver juste sous le bord (0,3 mm, la place de la mousse).

Si ça frotte, change les cotes en haut de `generate.py`, puis relance `python3 generate.py` et `python3 tools/verify.py`. Le test, le dessus et le socle suivent ensemble :
- **une touche frotte d'un côté, toutes les touches du même côté :** la grille est décalée. Change `MOD_KEY_X` (gauche-droite) ou `MOD_KEY_Y` (haut-bas) ;
- **ça frotte de plus en plus vers un bout :** c'est le pas. Change le `19.26` de `MOD_KEY_X` (ou l'écart de `MOD_KEY_Y`) ;
- **toutes les touches frottent un peu :** agrandis les fenêtres avec `KEY_CUT` (17), ou arrondis plus leurs coins avec `KEY_R` (3,5) ;
- **le module n'entre pas, ou il flotte :** mesure-le → `MOD_W`, `MOD_H` (107 et 70). Le jeu tout autour, c'est `MOD_CLR` (0,25) ;
- **le dos du module dépasse du bord, ou reste loin dedans :** son épaisseur → `MOD_T` (9). La profondeur du logement suit (`MOD_DEPTH`).

### Tôt : le dessus du clavier

Les cotes du module du Stream Deck viennent du plan publié par le projet [Stream Deck Module](https://github.com/stagehacks/Stream-Deck-Module) : 107 × 70 × 9 mm, touches espacées de 19,26 mm, découpes de 17 mm.
1. Quand le test du Stream Deck passe, imprime `PixelKeyboardTop.stl` (environ 25 g) et pose-le sur le module.
2. Les 15 touches doivent passer sans frotter et dépasser d'environ 1 mm.

## Matériel (v1)

| Pièce | Qté | Note |
| --- | --- | --- |
| Raspberry Pi 4 (4 Go ou plus) | 1 | tu l'as |
| Stream Deck MK.2 | 1 | tu l'as. On en sort le module ; garde la coque et la face avant d'origine |
| Écran tactile **Freenove 7"** 800 × 480, DSI, version à **carte bleue** | 1 | tu l'as. Vitre 164,5 × 98,5 mm |
| Nappe DSI courte (celle livrée avec l'écran, 10 cm ou moins) | 1 | le Pi est juste derrière l'écran : plus besoin de la nappe de 300 mm |
| **2 fils Dupont**, un rouge et un noir, 10 à 20 cm | 2 | le 5 V et la masse de l'écran : de la prise blanche de l'écran aux broches 4 et 6 du Pi, à 5 cm de là. Ceux que tu as vont bien |
| Les 4 petites vis livrées avec l'écran (M2,5 × 5) | 4 | le Pi sur les 4 entretoises en laiton de l'écran. Ce sont les seules vis de tout Pixel |
| **Bouton poussoir métal 12 mm**, momentané, IP65, **précâblé** (fils de 15 cm) | 1 | le bouton d'allumage, en bas à droite du moniteur. Tu l'as. Trou de 12,2 mm, écrou à l'intérieur |
| [Fils Dupont **femelle-mâle**, 20 cm](https://www.amazon.fr/s?k=c%C3%A2bles+dupont+femelle+m%C3%A2le+20cm) | 2 | rallonges pour le bouton : le bout femelle sur le Pi, le bout mâle dans le Wago (ou femelle-femelle avec un bout coupé et dénudé) |
| [Connecteurs à levier **Wago 221**, 2 entrées](https://www.amazon.fr/s?k=wago+221+2+entr%C3%A9es) | 2 | relient les fils du bouton aux rallonges, sans soudure |
| **Câble USB-C coudé à 90° → USB-A**, **50 cm** | 1 | pour le Stream Deck : la prise est au dos du module. La tête coudée doit faire 8 mm d'épaisseur maximum. 30 cm ne suffisent plus : il monte jusqu'au Pi, dans le moniteur |
| Alimentation officielle Raspberry Pi 4, USB-C 5,1 V 3 A | 1 | le seul câble. Environ 45 cm sont dans Pixel : il en reste 1 m dehors |
| [**Adaptateur USB-C coudé à 90°**, mâle-femelle, 3 A](https://www.amazon.fr/s?k=adaptateur+USB-C+coud%C3%A9+90+m%C3%A2le+femelle) | 1 | sur la prise USB-C du Pi : au-dessus d'elle, il n'y a que 32 mm, trop peu pour une prise droite et son câble |
| [**Adaptateurs USB-A coudés à 90°**, mâle-femelle](https://www.amazon.fr/s?k=adaptateur+USB+A+coud%C3%A9+90+m%C3%A2le+femelle) (gauche ou droite) | 2 | sur les ports USB du Pi, pour le Stream Deck et l'enceinte : il n'y a que 38 mm entre les ports et la paroi du moniteur. Tourne-les vers le bas |
| [**Mini enceinte stéréo USB**, 84 × 43 × 32 mm](https://www.kiwi-electronics.com/en/usb-speaker-2x2w-4-ohm-10753) | 1 | le son et le courant par sa seule prise USB, 2 × 2 W. Vendue pour le Pi (« Mini External USB Stereo Speaker » : Adafruit 3369, The Pi Hut, Kiwi Electronics) |
| [Colliers de serrage](https://www.amazon.fr/s?k=colliers+de+serrage+2.5+mm+100+mm), 2,5 × 100 mm | 1 | tient le câble d'alimentation sur le fond de la tour |
| Radiateur passif pour Pi 4 (25 mm de haut maximum) | 1 | |
| Mini micro USB (24 mm de long au plus) | 1 | |
| Carte microSD (32 Go ou plus) | 1 | |
| Patins caoutchouc Ø 10 mm | 8 | 4 sous la tour, 4 sous le clavier |
| Mousse adhésive double face | un morceau | sous l'enceinte : elle reste en place quand tu fermes le fond, et elle ne vibre pas |
| Mousse adhésive de 0,5 mm | une bande de 2,5 mm de large | sur le rebord qui porte le module, pour le serrer |
| [Pastilles adhésives en feutre ou caoutchouc, **1 mm**, Ø 5 mm environ](https://www.amazon.fr/s?k=pastilles+feutre+adh%C3%A9sives+1mm) | 4 | *option* : une au fond de chaque coupelle, seulement si l'écran a du jeu une fois le moniteur fermé |

Les liens sont des recherches Amazon.fr.

**Outils :** un petit tournevis cruciforme pour les 4 vis du Pi sur l'écran. Pour le boîtier, rien : tout se monte à la main. Garde un **petit tournevis plat** (lame de 2,5 à 3 mm) pour le jour où tu voudras rouvrir : il sert de levier sous les têtes des goupilles et pour le bras à ressort du fond.

## Montage, sans soudure et sans vis

Tout le boîtier se monte à la main. Les seules vis sont les 4 petites vis de l'écran, pour le Pi (étape 3).

1. **L'écran dans le cadre :**
   1. Pose l'avant du moniteur face contre une serviette.
   2. **Le bouton d'allumage :** passe-le par le trou en bas à droite, de face, et serre son écrou à l'intérieur, dans le creux derrière le trou.
   3. Pose l'écran dans son logement, vitre vers le fond, **dans le bon sens** : vu de face, le bord noir le plus large de la vitre en bas, et le moyen à droite (la fenêtre est posée sur l'image, elle ne va que dans ce sens). Il y a la place des prises des deux côtés. Si l'image est à l'envers, tourne-la dans le système (voir « À savoir »), sans retourner l'écran.
2. **Les fils de l'écran :**
   1. Branche la nappe DSI courte sur la prise de la carte bleue, contacts dans le bon sens.
   2. Branche le fil **rouge** sur le **5V** de la prise blanche et le fil **noir** sur le **GND**.
   3. Laisse l'interrupteur « Backlight » sur marche.
   4. **Le bouton :** mets un Wago sur chacun de ses 2 fils, et une rallonge Dupont de 20 cm dans chaque Wago (le bouton n'a pas de sens : n'importe quel fil sur n'importe quelle broche).
3. **Le Pi derrière l'écran :**
   1. Pose le Pi sur les 4 entretoises en laiton de la carte bleue, composants vers toi : la carte microSD du côté de la prise de la nappe, les ports USB de l'autre côté, la prise USB-C vers le haut de l'écran. Fixe-le avec les 4 petites vis livrées avec l'écran.
   2. Branche la nappe sur la prise **DISPLAY** du Pi.
   3. Branche le fil rouge sur la **broche 4 (5 V)** du Pi et le fil noir sur la **broche 6 (GND)**. Sur le connecteur du Pi, ce sont la 2e et la 3e broche de la rangée du bord, en partant du coin le plus proche de la carte microSD.
   4. Branche les 2 rallonges du bouton sur la **broche 5 (GPIO 3)** et la **broche 9 (GND)** : la 3e et la 5e de la rangée intérieure, depuis le même coin.
   5. Mets l'adaptateur USB-C coudé sur la prise d'alimentation du Pi, et les 2 adaptateurs USB-A coudés sur les 2 ports USB noirs, tournés vers le bas. Branche le micro sur un port USB bleu.
   6. Sur la carte microSD, ajoute cette ligne à la fin de `/boot/firmware/config.txt` :
      ```
      dtoverlay=gpio-shutdown,gpio_pin=3   # le bouton éteint Pixel ; un 2e appui le rallume
      ```
4. **Le conduit du pied et les 3 câbles :**
   1. Glisse le conduit (`PixelStandTube`) dans le trou du fond de l'arrière du moniteur, **par l'intérieur** : sa collerette se pose sur le fond, le conduit dépasse dessous.
   2. La tour est ouverte, sans son fond. Fais monter les 3 prises, une après l'autre, par le trou du dessus de la tour (depuis l'intérieur de la tour), puis à travers le pied (`PixelStand`), puis dans le conduit, jusque dans l'arrière du moniteur :
      - la prise USB-C de l'**alimentation** ;
      - la prise USB-A du câble du **Stream Deck** (son bout coudé reste dans la tour : il ira dans le clavier) ;
      - la prise USB-A de l'**enceinte**.
5. **Fermer le moniteur** (le cadre est toujours face contre la serviette, l'écran dedans) :
   1. Branche l'alimentation dans l'adaptateur USB-C du Pi, le Stream Deck et l'enceinte dans les 2 adaptateurs USB-A. Laisse les Wago du bouton au fond du moniteur.
   2. **Accroche l'arrière :** tiens-le penché : son côté bas touche le cadre, son côté haut est levé de 4 à 6 cm. Descends ses **2 crochets** dans les 2 fentes du bas du cadre, puis **rabats** le haut, en tirant doucement le mou des câbles vers la tour. Les 2 languettes du haut entrent dans le cadre, et les 4 poteaux viennent appuyer sur les 4 bagues en laiton de l'écran.
   3. **Les 2 goupilles :** enfonce-en une dans chaque trou du dessus du cadre, avec le pouce, les 2 pointes en avant, **jusqu'au clic**. Leur tête arrive juste sous la surface.
   4. Secoue doucement : l'écran ne doit pas bouger. S'il a du jeu, colle une pastille de feutre de 1 mm au fond de chaque coupelle.
6. **Le pied, puis la tour :**
   1. Redresse le moniteur. Enfile le pied sur le conduit, puis le conduit dans le trou du dessus de la tour.
   2. Couche le tout sur le dos, sur la serviette, en tenant le moniteur contre la tour (cale-le avec un linge plié : son dos est 2 cm plus haut que celui de la tour). L'ouverture de la tour est face à toi.
   3. **La fourche :** par cette ouverture, glisse la fourche (`PixelStandClip`) à plat sous le dessus de la tour, ses 2 branches dans les 2 rainures du conduit, **de la gauche vers la droite** (la gauche de Pixel vu de face), jusqu'au clic. Le moniteur, le pied et la tour ne font plus qu'un.
7. **Sortir le module du Stream Deck :** débranche-le. Soulève un coin de sa face avant jusqu'au clic, puis l'autre coin (c'est la méthode d'Elgato pour changer la face). Retire la face, retourne la coque : le module tombe tout seul. Range la coque et la face d'origine, pour pouvoir le remonter.
8. **Le clavier :**
   1. Fais passer le bout coudé du câble du Stream Deck (il pend dans la tour) par le tunnel au dos du socle du clavier, et branche-le sur la prise au dos du module.
   2. Colle la bande de mousse sur le rebord, puis pose le module, touches vers le haut et prise vers l'arrière gauche.
   3. Pose le dessus : ses 4 pattes entrent dans 4 logements du socle. Enfonce **4 goupilles** dans les 4 trous des côtés du clavier (2 par côté), jusqu'au clic.
9. **Le clavier sur la tour** (Pixel est toujours couché sur le dos) : présente le clavier devant la façade, par le dessous de la tour, et glisse ses **2 rails** dans les 2 encoches du bas de la façade, jusqu'au fond. Le câble du Stream Deck se couche dans la 3e encoche, en bas à gauche.
10. **Le fond de la tour :**
    1. Colle l'enceinte sur le fond avec un morceau de mousse double face, **debout sur son grand côté, ses haut-parleurs vers le bord droit**, entre le muret et les deux butées. Enroule son câble en trop à côté.
    2. Passe le collier de serrage dans les 2 fentes du fond, près de l'arrière, et serre-le autour du câble d'alimentation.
    3. **Ferme :** présente le fond dans l'ouverture de la tour, **contre la paroi arrière** (7 mm en arrière de sa place : ses encoches laissent passer les rebords de la tour), le câble d'alimentation dans l'encoche du bas de la paroi arrière. Pousse-le au fond, puis **fais-le glisser vers l'avant** jusqu'au clic : son bras à ressort passe devant le taquet de la paroi gauche. Le fond est verrouillé, et le clavier aussi (le fond est passé sous ses rails).
    4. Redresse Pixel et colle les patins.

*Sans mousse sous l'enceinte :* fais l'étape 10 debout. Pose le fond sur la table avec l'enceinte dessus, pose la tour par-dessus (le fond contre sa paroi arrière), puis pousse la tour vers l'arrière jusqu'au clic.

*Option sans ouvrir le Stream Deck :* imprime `PixelStreamDeckTray.stl` à la place des deux pièces du clavier. Pose le Stream Deck entier dedans, sans son pied, et branche-le avec le même câble coudé. Il a les 2 mêmes rails que le clavier.

### Rouvrir

- **Le moniteur** (changer la carte microSD, ressortir l'écran) : couche Pixel sur le dos. Glisse le petit tournevis plat dans le creux à côté de la tête de chacune des 2 goupilles du dessus du cadre, et fais levier : elles sortent. Lève le haut du cadre de 4 à 6 cm, puis décroche-le des 2 crochets du bas. L'écran reste posé sur les 4 poteaux, le Pi dans son dos ; la carte microSD est sur le bord du Pi, du côté de la prise de la nappe.
- **La tour :** couche Pixel sur le dos. Sous la tour, le long du bord gauche, à 4 cm derrière la façade, il y a le bras à ressort du fond : une lamelle de 3 cm entre deux fentes, avec un bec au bout, contre la paroi. Glisse le tournevis plat **entre la paroi et le bras**, pousse le bout du bras vers l'intérieur, et fais reculer le fond de 7 mm : il sort.
- **Le moniteur de son pied :** ouvre la tour et tire la fourche vers la gauche.
- **Le clavier :** fais levier sous les 4 têtes de goupilles de ses côtés ; le dessus se soulève. Pour le séparer de la tour, ouvre le fond, puis soulève la tour.

## Ce qui reste à mesurer

La vitre (164,5 × 98,5), l'épaisseur (10 mm) et le bord noir du haut et des côtés (5 et 8 mm) sont mesurés sur ton écran. Il reste quelques cotes marquées `[measure]` en haut de `generate.py`, estimées sur ta photo du dos de l'écran. Le test de l'écran (plus haut) les vérifie presque toutes. Pour les mesures, pose l'écran vitre contre une serviette ; « vue de face », c'est comme si tu regardais l'image (donc gauche et droite inversées par rapport au dos).

1. **Le bord noir** est mesuré (3 à gauche, 7 à droite, 4 en haut, 8 en bas, `SCR_BORDER`) : plus rien à faire.
2. **Les bagues en laiton** des coins : leur diamètre → `SCR_NUT_D` (5) et leur hauteur au-dessus de la carte bleue → `SCR_NUT_H` (3). Les poteaux appuient dessus : c'est la cote la plus importante. `ScreenPostTest` la vérifie.
3. **Le serrage :** les poteaux enfoncent la bague de 0,3 mm (`SCR_SQUEEZE`). Si l'écran force trop, baisse-le ; s'il a du jeu, mets les pastilles de feutre (`TAKEUP_T`, 1 mm).
4. **Les prises :** la place de la prise de la nappe (`SCR_DSI`), de la prise blanche avec sa fiche (`SCR_PWR`) et de l'interrupteur « Backlight » (`SCR_SWITCH`), vue de face, depuis le centre de la vitre. Elles ne changent pas les pièces : tout le dos de la carte reste libre sur 12 mm (`SCR_BACK_FREE`), sauf aux 4 coins des poteaux. Elles servent aux vérifications (qui testent l'écran dans les deux sens).
5. **Les entretoises du Pi** sur la carte bleue (`SCR_PI_POSTS` : leur place, et 6 mm de haut supposés). Le Pi se visse dessus : s'il n'est pas à cet endroit sur ton écran, corrige ces cotes et relance les vérifications, qui placent le Pi et ses prises à partir d'elles.

Ensuite, dans le dossier `pixel-desk` :

```bash
python3 generate.py          # refait tous les STL
python3 tools/verify.py      # doit finir par « ALL CHECKS PASSED »
```

Si une vérification échoue, la ligne dit ce qui touche quoi. Le moniteur suit tout seul la taille de la vitre.

## Vérifications faites sur ordinateur

`python3 tools/verify.py` vérifie la v1 et la v2 (version 2 = `V2_PANEL = True`). Tout passe :

- **Sans vis :** plus aucun trou de vis dans le modèle. Pour chaque assemblage, le programme déplace la pièce de 1 mm dans les 6 directions et vérifie qu'elle bute à chaque fois : l'arrière du moniteur sur le cadre (2 crochets, 2 goupilles), le dessus du clavier (4 goupilles), le clavier et le plateau en option sur la tour (2 rails, et le fond dessous), le fond dans la tour (rebords, taquet), le moniteur, le pied et la tour sur le conduit (collerette, fourche). Il vérifie aussi que chaque pièce peut être mise en place : l'arrière du moniteur tourne librement sur ses crochets de fermé jusqu'à 40°, se retire tout droit dès 12°, et reste accroché en dessous ; chaque goupille entre sans rien toucher, bute sur sa tête et reste clipsée ; la fourche se glisse autour du conduit et des câbles ; la tour descend sur les rails du clavier, sur le fond et à côté de l'enceinte ; le fond glisse sur ses rebords.
- **Ce qui plie pour clipser reste loin de la casse :** les 2 pointes d'une goupille plient de 0,3 mm (1 % d'allongement ; le PLA cède vers 2 %), il faut environ 17 N pour l'enfoncer ; les branches de la fourche plient de 0,35 mm (0,4 %), environ 21 N pour la glisser ; le bras du fond de 1,5 mm (0,7 %). Une fois en place, plus rien n'est sous tension.
- **Collisions :** aucune entre les pièces (goupilles, conduit et fourche compris). Aucune non plus avec les éléments réels :
  - l'écran, posé dans un sens ou dans l'autre : vitre, carte bleue, bagues en laiton, prise et pli de la nappe DSI, prise blanche avec sa fiche et ses fils, interrupteur « Backlight », entretoises du Pi ;
  - le Pi 4 derrière l'écran (ports, radiateur de 25 mm, carte microSD) avec tout ce qui s'y branche : le Stream Deck et l'enceinte sur leurs adaptateurs USB coudés, le micro, l'alimentation sur son adaptateur USB-C coudé, les 4 fils Dupont. Il ne touche ni le cadre, ni l'arrière du moniteur et ses 4 poteaux, ni l'écran ;
  - la mini enceinte USB dans la tour, les 3 câbles dans le conduit du pied ;
  - le module du Stream Deck, ses 15 touches, sa prise USB-C et la prise coudée ; le plateau en option avec un Stream Deck entier ;
  - en v2 : les boutons, les supports de LED, le ruban LED et la barre translucide.
- **L'écran :** logement de 168 × 102 mm (2 mm de plus que la première version, trop juste au test), avec 8 nervures qui laissent 1,45 mm autour de la vitre mesurée. 12 mm libres derrière la carte, sauf aux 4 coins. Pas de vis dans l'écran, pas de ruban, pas de faux Pi. La vitre est 1 mm plus haut qu'avant (25 mm au-dessus du bas du moniteur), pour garder la place du bouton d'allumage.
- **Les 4 poteaux :** une coupelle de 5,6 mm sur chaque bague (0,3 mm de jeu tout autour), qui l'enfonce de 0,3 mm. Le bord de la coupelle reste à 1,2 mm de la carte. Ils évitent la nappe, la prise blanche et ses fils, l'interrupteur et les entretoises, l'écran dans un sens ou dans l'autre. Ils sont nervurés et soudés aux parois de l'arrière (libres sur 2 mm seulement), et s'impriment sans support.
- **L'arrière tient :** 2 crochets dans le bas du cadre et 2 goupilles dans son haut. Goupilles en place, l'arrière peut reculer de 0,2 mm en haut et de 0,17 mm en bas au plus : moins que le serrage (0,3 mm), donc les poteaux touchent toujours leurs bagues. Les trous des languettes sont décalés de 0,1 mm : la goupille tire l'arrière contre le cadre.
- **La fenêtre :** 152,5 × 84,5 mm, posée sur l'image. L'image (154,5 × 86,5) est décalée sur la vitre (2 mm vers la gauche et 2 mm vers le haut, vu de face) : la fenêtre la suit et en cache 1 mm sur chaque bord, pour que le bord noir ne se voie jamais. (La première version, centrée et plus grande, montrait jusqu'à 5 mm de noir à droite et en bas.) L'écran ne se monte donc que dans un sens. Le rebord tient la vitre tout autour : au moins 4 mm sur les côtés, 5 mm en haut et en bas (les poteaux la plaquent dessus). Près de la fenêtre, il garde 1,3 mm d'épaisseur droite (pas d'arête coupante).
- **Le bouton d'allumage :** trou de 12,2 mm en bas à droite du cadre, caché par la tête. Devant, 2,4 mm de cadre pour l'écrou ; derrière, un creux de 19 mm. Le bouton et ses fils ne touchent ni la carte de l'écran, ni ses prises, ni les poteaux, ni le pied. Ses fils font environ 15 cm de chemin jusqu'au Pi, juste au-dessus : les 15 cm d'origine + 20 cm de rallonge suffisent.
- **Les tests de l'écran :** même logement, mêmes nervures, même fenêtre que le vrai cadre ; bord 0,4 mm plus haut que la carte ; 27 g, environ 45 min. Et la même coupelle que les poteaux (1 g).
- **Le test sandwich :** son assemblage est celui du moniteur : même plan de joint à 2 mm derrière la carte, mêmes languettes, mêmes crochets et mêmes goupilles aux mêmes hauteurs. Il se ferme et se verrouille comme lui (88 g, environ 2 h 20).
- **Le test du Stream Deck :** mêmes 15 fenêtres que le vrai dessus (0,375 mm de jeu autour de chaque touche), même jeu de 0,25 mm autour du module que le socle, bord à la hauteur du rebord. Moins de 25 g, moins d'une heure.
- **Le conduit du pied** (20 × 11 mm à l'intérieur, 27 mm de long) laisse monter les 3 câbles côte à côte (alimentation, Stream Deck, enceinte), à travers la tour, le pied et le moniteur. Leurs prises y passent une par une : USB-A 16,5 × 8,5 mm, USB-C 12,5 × 7 mm. Sa paroi fait 3 mm devant et derrière (1,5 mm au fond des rainures) et 2,4 mm sur les côtés ; le fond du moniteur fait 5 mm d'épaisseur sous sa collerette. Le moniteur garde 0,25 mm de jeu vertical sur la tour.
- **Les longueurs :** le câble du Stream Deck fait environ 26 cm de chemin (+ 4 cm) : prends-le de 50 cm, 30 cm ne suffisent plus. Environ 45 cm du câble d'alimentation sont dans Pixel : il en reste 1 m dehors. Le câble de l'enceinte (1,17 m) arrive largement au Pi. La nappe de l'écran fait 5 cm de chemin, ses 2 fils aussi.
- **La place des prises :** 38 mm entre les ports USB du Pi et la paroi du moniteur, 32 mm au-dessus de sa prise USB-C. Une prise droite et son câble en demandent environ 40 : d'où les 3 adaptateurs coudés. Avec eux, il reste 14 mm jusqu'à la paroi et 21 mm sous le dessus.
- **L'entrée du câble d'alimentation :** une encoche de 6 × 9 mm en bas de la paroi arrière de la tour, sous le « ventilateur » gravé, ouverte vers le bas : le câble s'y couche quand on ferme le fond, quelle que soit sa prise. Un collier le tient 16 mm plus loin, dans 2 fentes du fond. L'ancienne ouverture USB-C de la paroi arrière n'existe plus.
- **L'enceinte :** 84 × 43 × 32 mm, debout sur le fond de la tour, entre un muret et 2 butées (1 mm de jeu), sa face à 2 mm des fentes du côté droit (14 fentes devant elle) : les rebords de la tour passent à côté d'elle quand on ferme.
- **Le fond de la tour :** 205 × 148 mm. Il reste une fente de 7 mm entre son bord arrière et la paroi arrière, sous la tour (c'est la course de la baïonnette). Ses 4 patins sont sur du plein, loin du bras à ressort. Quand on soulève Pixel par la tour, le clavier descend de 0,7 mm au plus avant de reposer sur le fond.
- **L'impression :** chaque pièce tient sur la P2S. Chaque fichier est un seul objet fermé, propre. Aucun surplomb n'a besoin de support : les crochets, les seuils, les rebords et le dessous des rails sont à 45°. Le contrôle des surplombs est plus sévère qu'avant : il mesure chaque pont entre les bords qui le portent vraiment (25 mm au plus ; le plus long fait 24,3 mm) et chaque petit rebord en porte-à-faux (2,5 mm au plus). Aucune paroi ni aucun fond ne fait moins de 1,2 mm. Les seules exceptions : de fines arêtes au bord de parties épaisses (entre deux gravures, là où deux formes se rejoignent, le bout en biseau des rebords), sans importance, et la barre translucide de la v2, fine exprès.
- **Stabilité :** Pixel pèse environ 1,4 kg. Il faut pousser d'environ **7,2 N** vers l'arrière, en haut de l'image, pour le faire basculer. Un toucher normal fait environ 1 N.
- **Rien n'a encore été imprimé.** Les goupilles, les crochets, la fourche et le verrou du fond sont vérifiés sur le modèle, pas en vrai : leur clic dépend de ton imprimante. C'est pour ça que le test sandwich reprend l'assemblage du moniteur : imprime-le d'abord, avec ses goupilles.

## À savoir

- **Si l'écran ne s'allume pas :** vérifie les 2 fils (rouge sur 5V et broche 4, noir sur GND et broche 6), la nappe (contacts dans le bon sens aux deux bouts) et l'interrupteur « Backlight ».
- **Ressortir l'écran, ou changer la carte microSD :** ouvre le moniteur (voir « Rouvrir ») : 2 goupilles à retirer sur le dessus du cadre. L'écran sort avec le Pi dans son dos.
- **Si l'écran a du jeu** même avec les pastilles : augmente `SCR_SQUEEZE` (0,3) de 0,2 mm et réimprime l'arrière.
- **Si l'image est à l'envers** (l'écran, lui, doit rester dans le bon sens : bord noir le plus large en bas) : tourne-la de 180° dans le système, par exemple dans les réglages d'écran du bureau, ou avec `video=DSI-1:800x480@60,rotate=180` dans `/boot/firmware/cmdline.txt`.
- **Éteindre :** appuie sur le bouton d'allumage du moniteur : Pixel s'éteint proprement. Un 2e appui le rallume (tant que l'alimentation est branchée).
- **Le courant :** l'alimentation de 3 A suffit pour le Pi, l'écran et le Stream Deck.
- **La chaleur :** le Pi est dans le moniteur, derrière l'écran. Il respire par les grandes grilles des côtés et du dessus. Garde un radiateur dessus (25 mm de haut au plus).
- **Le micro** est dans le moniteur, lui aussi : il entend par les grilles. S'il t'entend mal, mets-le au bout d'une petite rallonge USB, contre une grille.
- **Le réseau :** la prise Ethernet du Pi n'est plus accessible, Pixel passe par le Wi-Fi.
- **Si une goupille casse ou se perd :** c'est 10 minutes d'impression. Garde les 2 d'avance dans la tour.
- **Si tu avais déjà imprimé des pièces :** avec le passage au « sans vis », toutes les grandes pièces ont changé (moniteur, pied, tour, fond, clavier, test sandwich). Seuls les 4 petits tests sont exactement les mêmes : `ScreenFitTest`, `ScreenMountTest`, `ScreenPostTest` et `StreamDeckFitTest`.

## Pour la v2

Plus tard, les vrais boutons et les vrais voyants (le bouton d'allumage, lui, est déjà sur le moniteur en v1 ; celui de la façade reste gravé). Mets `V2_PANEL = True` en haut de `generate.py` et relance `python3 generate.py` : la façade a alors de vrais trous, le dessus du clavier a 3 fenêtres et une barre translucide (`PixelKeyboardLeds.stl`), et son socle a la place du ruban LED.

![La v2](preview-v2.png)

| Pièce | Qté | Note |
| --- | --- | --- |
| [Bouton poussoir métal **12 mm**, momentané, **avec fils**](https://www.amazon.fr/s?k=bouton+poussoir+12mm+momentan%C3%A9+pr%C3%A9c%C3%A2bl%C3%A9) | 1 | le bouton « Turbo ». **Fils déjà montés** |
| [LED 3 mm précâblées 5 V](https://www.amazon.fr/s?k=LED+3mm+pr%C3%A9c%C3%A2bl%C3%A9es+5V), 1 verte et 1 orange | 2 | voyants « marche » et « activité » |
| [Supports chromés pour LED 3 mm](https://www.amazon.fr/s?k=support+LED+3mm+chrome) | 2 | trou de 5 mm dans la façade |
| [LED RVB **adressable** ronde 5 mm](https://www.amazon.fr/s?k=LED+adressable+5mm+PL9823) (PL9823 ou WS2812 « F5 ») | 1 | voyant de notification. **4 pattes**, 5 V |
| [Support chromé pour LED 5 mm](https://www.amazon.fr/s?k=support+LED+5mm+chrome) | 1 | trou de 8 mm dans la façade |
| [Ruban LED **WS2812B, 144 LED/m**, 5 V](https://www.amazon.fr/s?k=ruban+WS2812B+144+LED+5V) | 3 LED | les 3 voyants du clavier. Coupe les **3 premières LED du rouleau** : elles gardent le **connecteur d'origine** |
| [Câble JST SM 3 broches](https://www.amazon.fr/s?k=connecteur+JST+SM+3+broches+c%C3%A2ble+ruban+LED) | 1 | se branche sur le connecteur du ruban |
| [**Bornier à vis pour GPIO**, avec nappe 40 broches](https://www.amazon.fr/s?k=bornier+%C3%A0+vis+GPIO+raspberry+pi+nappe+40) | 1 | tous les fils s'y vissent, sans soudure. Les 2 fils de l'écran vont alors sur ses vis 5V et GND |
| [Connecteurs à levier (type Wago 221)](https://www.amazon.fr/s?k=wago+221+connecteur+levier) | 1 petit lot | pour relier deux fils sans soudure |
| [Fils Dupont femelle-femelle](https://www.amazon.fr/s?k=c%C3%A2bles+dupont+femelle+femelle) | 1 lot | pour les pattes de la LED RVB |
| Pince à dénuder | 1 | pour visser les fils dans le bornier |

Les branchements prévus (numéros des broches du Pi, 1 à 40) :

| Pièce | Fil | Broche |
| --- | --- | --- |
| Écran (prise blanche) | 5 V / masse | 4 / 6 |
| Bouton d'allumage (moniteur, déjà en v1) | contact / masse | 5 (GPIO 3) / 9 |
| Bouton Turbo | contact / masse | 13 (GPIO 27) / 25 |
| Voyant vert « marche » | + / − | 15 (GPIO 22) / 30 |
| Voyant orange « activité » | + / − | 16 (GPIO 23) / 34 |
| LED RVB de la façade, puis les 3 du clavier (en chaîne) | données / 5 V / masse | 19 (GPIO 10) / 2 / 39 |

![Brancher le ruban LED sans soudure](branchement-ruban-led.png)

À ajouter alors dans `/boot/firmware/config.txt` (en plus de la ligne du bouton d'allumage) :

```
gpio=22=op,dh                        # le voyant vert s'allume dès le démarrage
dtparam=spi=on                       # les LED RVB
```

## Modifier / vérifier

Toutes les cotes sont en haut de `generate.py` : l'écran, les poteaux, le boîtier, les goupilles et les emboîtements (bloc « no screws »), `V2_PANEL`… Le moniteur se recalcule à partir de la taille de l'écran.

```bash
pip install trimesh manifold3d shapely mapbox_earcut numpy scipy matplotlib pillow
python3 generate.py            # refait les STL dans stl/ (et efface les anciens)
python3 tools/verify.py        # toutes les vérifications, v1 et v2 (environ 1 min 20)
python3 tools/render.py        # refait les images du README (environ 40 s)
```

Dans `tools/` :
- `verify.py` : collisions, assemblages sans vis (ce qui bloque chaque pièce, et comment elle se met en place), écran (dans le moniteur et dans les tests), câbles, impression, filament, stabilité ;
- `mocks.py` : les pièces achetées, en volumes simples (écran, Pi, Stream Deck…) ;
- `checks.py` : les tests d'impression (surplombs, parois fines, maillage) ;
- `render.py` et `scenelib.py` : les images ; `ui/` : les captures de l'appli affichées sur l'écran.
