# Pixel (édition rétro) — v1

Un petit PC beige des années 90… qui est en réalité un Raspberry Pi 4.

- **Le moniteur cathodique** contient l'écran tactile **7"** Freenove à carte bleue (800 × 480, DSI) et, **juste derrière lui, le Pi 4**, vissé sur les 4 entretoises en laiton de l'écran. Il a de grandes grilles perforées, comme un vrai tube : le Pi respire par là.
- **La tour** (le boîtier de bureau) ne contient plus de carte. Le **câble d'alimentation y entre en bas, à l'arrière**, puis monte par le pied jusqu'au Pi. Une **mini enceinte USB** se pose dedans, contre les fentes du côté droit. Sa façade a des lecteurs, des boutons et des voyants **gravés** : du décor pour la v1.
- **Le clavier beige** contient le Stream Deck MK.2 : on sort son module de sa coque noire et on le met dans un clavier rétro imprimé. C'est réversible.

**Aucune soudure, aucun fil à dénuder.** Il n'y a que quatre fils, sur le GPIO du Pi : le 5 V de l'écran (deux fils Dupont depuis sa prise blanche) et le bouton d'allumage du moniteur (deux fils, rallongés avec des Wago). Un seul câble sort de Pixel : l'alimentation USB-C du Pi, en bas à l'arrière de la tour.

## Comment tout est relié

| Quoi | Par où ça passe |
| --- | --- |
| **Le Stream Deck** | un câble USB : prise coudée au dos du module, tunnel sous le clavier, trou en bas à gauche de la façade de la tour, puis il **monte par le pied** dans le moniteur, jusqu'à un port USB du Pi |
| **L'alimentation** | le câble entre par l'**encoche en bas à l'arrière de la tour** (sous le « ventilateur » gravé), un collier de serrage le tient sur le fond, puis il monte par le pied jusqu'à la prise USB-C du Pi |
| **L'enceinte** | posée dans la tour, son câble USB monte par le pied jusqu'au Pi ; le reste du câble s'enroule dans la tour |
| **L'écran** | sa nappe courte et ses 2 fils (5 V, masse) vont au Pi, vissé dans son dos : ils font quelques centimètres |
| **Le bouton d'allumage** | 2 fils, du bas du moniteur aux broches du Pi, juste au-dessus |
| **Le micro** | un mini micro USB, directement sur un port USB du Pi, dans le moniteur |

Le trou du pied (20 × 11 mm) laisse donc monter 3 câbles ronds. Leurs prises y passent une par une.

![Dans la tour](preview-tower.png)

![Pixel rétro](preview.png)

L'écran affiche l'appli Pixel, avec ses trois thèmes (Rétro, Moderne, Manga) et ses menus pour Hue, Claude, Codex, la météo, l'agenda et le minuteur. Elle est dans [`pixel-app/`](../pixel-app/).

![Dedans](preview-inside.png)

> **Le moniteur est fait pour ton écran : la version à carte bleue.** Vitre de **164,5 × 98,5 mm**, 10 mm d'épaisseur avec la carte, mesurée sur le vrai écran (et vérifiée avec le cadre de test). Le moniteur fait 184 mm de large. Le boîtier garde ses 210 mm.

## Pièces à imprimer

Elles sont toutes dans `stl/`, déjà posées dans le bon sens, **sans supports**. Tout en PLA beige ou ivoire. Le socle du clavier, le fond et le pied peuvent être d'un beige un peu plus foncé.

| Fichier | Taille (mm) | Sens d'impression | Filament |
| --- | --- | --- | --- |
| `ScreenFitTest.stl` | 174 × 108 × 6 | cadre de test de la vitre (carte bleue), à plat | 23 g |
| `ScreenMountTest.stl` | 172 × 106 × 12 | **à imprimer en premier** : test de l'écran, face avant sur le plateau, environ 45 min (voir plus bas) | 27 g |
| `ScreenPostTest.stl` | Ø 16 × 10 | **en premier aussi** : un bout de poteau avec sa coupelle, debout, 10 min | 1 g |
| `ScreenSandwichFront.stl` + `ScreenSandwichBack.stl` | 192 × 106 × 28 et × 19 | **le test complet** : l'écran serré entre la fenêtre et les 4 poteaux, avec le Pi derrière. 2 impressions, environ 2 h (voir plus bas). Il remplace `ScreenMountTest` et `ScreenPostTest` si tu veux tout vérifier d'un coup | 76 g |
| `StreamDeckFitTest.stl` | 112 × 75 × 11 | test des touches du Stream Deck, à plat, environ 35 min. **Avant le clavier** (voir plus bas) | 19 g |
| `PixelMonitorFront.stl` | 186 × 138 × 26 | face avant sur le plateau (avec le trou du bouton d'allumage) | 91 g |
| `PixelMonitorBack.stl` | 182 × 134 × 111 | dos sur le plateau, avec ses 4 poteaux | 271 g |
| `PixelStand.stl` | Ø 72 × 10 | à l'envers | 16 g |
| `PixelCase.stl` | 210 × 160 × 64 | la tour, à l'envers (dessus sur le plateau) | 238 g |
| `PixelCaseBottom.stl` | 205 × 155 × 14 | le fond de la tour, à plat (avec le muret de l'enceinte) | 97 g |
| `PixelKeyboardTop.stl` | 136 × 96 × 8 | dessus du clavier, à l'envers. **À imprimer tôt** (voir plus bas) | 23 g |
| `PixelKeyboardBase.stl` | 136 × 94 × 34 | socle du clavier, à plat | 102 g |
| `PixelStreamDeckTray.stl` | 136 × 94 × 21 | *option* : plateau pour un Stream Deck resté entier, à la place des deux pièces du clavier | 72 g |

- **Imprimante :** tout tient sur une Bambu Lab P2S (256 × 256 × 256 mm), une grosse pièce par plateau. La plus haute est l'arrière du moniteur : 111 mm.
- **Réglages :** buse 0,4 mm, couches de 0,2 mm, 3 parois, 15 % de remplissage. Supports désactivés.
- **Filament :** environ **980 g** de beige avec toutes les pièces de test, le test sandwich compris (estimation : 3 parois de 0,42 mm sur toute la surface, 15 % de remplissage dedans). Une bobine de 1 kg est trop juste : prévois-en une deuxième, ou imprime les tests dans une autre couleur.
- **Surplombs :** il ne reste que des petits ponts (fentes d'aération, tunnels de câbles). Le plus long fait 14 mm : ça s'imprime sans support.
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

Pour vérifier **avant d'imprimer le moniteur** que l'écran sera bien tenu, pas seulement qu'il entre. Deux pièces qui le prennent en sandwich, exactement comme le moniteur : devant, la vraie fenêtre et son logement ; derrière, les **4 vrais poteaux à coupelle** qui appuient sur les 4 bagues en laiton. Le dos est un cadre ouvert : le Pi reste vissé au dos de l'écran, avec tout branché.

![Le test sandwich](preview-sandwich.png)

| Fichier | Taille (mm) | Impression |
| --- | --- | --- |
| `ScreenSandwichFront.stl` | 191 × 106 × 28 | face avant sur le plateau, sans support, environ 1 h 10 (41 g) |
| `ScreenSandwichBack.stl` | 192 × 106 × 19 | à plat, poteaux vers le haut, sans support, environ 55 min (35 g) |

Il te faut 4 vis M2,5 × 8 (ou × 10).

1. Visse le Pi sur les 4 entretoises de l'écran et branche tout : nappe, 2 fils de l'écran, les 3 adaptateurs coudés (voir le montage, étape 3).
2. Pose l'écran dans `ScreenSandwichFront`, vitre vers le fond, dans le bon sens (« TEST ECRAN » en bas).
3. Pose `ScreenSandwichBack` sur les 4 colonnes, « HAUT » en haut et lisible de derrière. Les 4 coupelles doivent coiffer les 4 bagues en laiton. Visse les 4 vis, sans forcer.
4. **Secoue, retourne, penche :** l'écran ne doit ni bouger ni cliqueter. Appuie sur la vitre : elle ne doit pas s'enfoncer.
5. **Regarde par la tranche :** la vitre touche le bord de la fenêtre tout autour, et rien d'autre que les 4 coupelles ne touche la carte bleue.
6. **Le Pi :** il passe dans l'ouverture du dos avec son radiateur. Branche et débranche l'alimentation, le Stream Deck et l'enceinte : les 2 prises USB tournées vers le bas sortent par l'encoche du bas.
7. **Allume :** l'image remplit la fenêtre, sans bord noir.

Le bord extérieur du test est à 1 mm près là où sera la paroi du moniteur, sur les côtés : si une prise dépasse du test, elle touchera le moniteur.

Si ça ne va pas :
- **l'écran bouge une fois vissé :** les poteaux sont trop courts. Mets les pastilles de feutre de 1 mm dans les coupelles, ou monte `SCR_SQUEEZE` (0,3) de 0,2 mm ;
- **le dos ne descend pas jusqu'aux colonnes, ou la vitre force :** les poteaux sont trop longs. Vérifie l'épaisseur vitre + carte (`SCR_T`, 10) et la hauteur des bagues (`SCR_NUT_H`, 3) ;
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
| Vis **M2,5 × 5** (ou celles livrées avec l'écran) | 4 | le Pi sur les 4 entretoises en laiton de l'écran |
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
| Mousse adhésive double face | un morceau | *option* : sous l'enceinte, si elle vibre |
| Mousse adhésive de 0,5 mm | une bande de 2,5 mm de large | sur le rebord qui porte le module, pour le serrer |
| [Pastilles adhésives en feutre ou caoutchouc, **1 mm**, Ø 5 mm environ](https://www.amazon.fr/s?k=pastilles+feutre+adh%C3%A9sives+1mm) | 4 | *option* : une au fond de chaque coupelle, seulement si l'écran a du jeu une fois le moniteur fermé |

Les liens sont des recherches Amazon.fr. Comme outil : un petit tournevis cruciforme.

### Vis (M2,5, vissées directement dans le plastique)

| Vis | Qté | Usage |
| --- | --- | --- |
| M2,5 × 8 | 4 | l'arrière du moniteur sur le cadre : 2 par le dessus, 2 par le dessous |
| M2,5 × 8 | 4 | le fond sur la tour |
| M2,5 × 8 | 4 | le pied sur la tour (vissées depuis l'intérieur) |
| M2,5 × 10 | 4 | le moniteur sur le pied (vissées depuis l'intérieur du pied) |
| M2,5 × 10 | 4 | le dessus du clavier sur son socle (vissées par en dessous, au fond des puits) |
| M2,5 × 12 | 2 | le clavier contre la tour (vissées depuis l'intérieur) |

## Montage, sans soudure

1. **L'écran dans le cadre :**
   1. Pose l'avant du moniteur face contre une serviette.
   2. **Le bouton d'allumage :** passe-le par le trou en bas à droite, de face, et serre son écrou à l'intérieur, dans le creux derrière le trou.
   3. Pose l'écran dans son logement, vitre vers le fond, **dans le bon sens** : vu de face, le bord noir le plus large de la vitre en bas, et le moyen à droite (la fenêtre est posée sur l'image, elle ne va que dans ce sens). Il y a la place des prises des deux côtés. Si l'image est à l'envers, tourne-la dans le système (voir « À savoir »), sans retourner l'écran.
2. **Les fils de l'écran :**
   1. Branche la nappe DSI de 300 mm sur la prise de la carte bleue, contacts dans le bon sens.
   2. Branche le fil **rouge** sur le **5V** de la prise blanche et le fil **noir** sur le **GND**.
   3. Laisse l'interrupteur « Backlight » sur marche.
   4. **Le bouton :** mets un Wago sur chacun de ses 2 fils, et une rallonge Dupont de 20 cm dans chaque Wago (le bouton n'a pas de sens : n'importe quel fil sur n'importe quelle broche).
3. **Le Pi derrière l'écran :**
   1. Pose le Pi sur les 4 entretoises en laiton de la carte bleue, composants vers toi : la carte microSD du côté de la prise de la nappe, les ports USB de l'autre côté, la prise USB-C vers le haut de l'écran. Visse-le (4 × M2,5 × 5).
   2. Branche la nappe sur la prise **DISPLAY** du Pi.
   3. Branche le fil rouge sur la **broche 4 (5 V)** du Pi et le fil noir sur la **broche 6 (GND)**. Sur le connecteur du Pi, ce sont la 2e et la 3e broche de la rangée du bord, en partant du coin le plus proche de la carte microSD.
   4. Branche les 2 rallonges du bouton sur la **broche 5 (GPIO 3)** et la **broche 9 (GND)** : la 3e et la 5e de la rangée intérieure, depuis le même coin.
   5. Mets l'adaptateur USB-C coudé sur la prise d'alimentation du Pi, et les 2 adaptateurs USB-A coudés sur les 2 ports USB noirs, tournés vers le bas. Branche le micro sur un port USB bleu.
   6. Sur la carte microSD, ajoute cette ligne à la fin de `/boot/firmware/config.txt` :
      ```
      dtoverlay=gpio-shutdown,gpio_pin=3   # le bouton éteint Pixel ; un 2e appui le rallume
      ```
4. **Les 3 câbles, de la tour vers le moniteur.** La tour est ouverte, sans son fond ; le pied et l'arrière du moniteur ne sont pas encore vissés. Fais monter, une prise après l'autre, par le trou du dessus de la tour, puis celui du pied, puis celui du fond de l'arrière du moniteur :
   1. la prise USB-C de l'**alimentation** ;
   2. la prise USB-A du câble du **Stream Deck** (son bout coudé reste dans la tour : il ira dans le clavier) ;
   3. la prise USB-A de l'**enceinte**.
5. **Fermer le moniteur :**
   1. Branche l'alimentation dans l'adaptateur USB-C du Pi, le Stream Deck et l'enceinte dans les 2 adaptateurs USB-A. Laisse les Wago du bouton au fond du moniteur.
   2. **Ferme l'arrière :** accroche-le au cadre par ses deux languettes du haut, puis rabats-le vers le bas, en tirant doucement le mou des câbles vers la tour. Les 4 poteaux viennent appuyer sur les 4 bagues en laiton de l'écran.
   3. Visse l'arrière sur le cadre : 2 vis M2,5 × 8 par le dessus, 2 par le dessous (elles vont dans 4 pattes du cadre).
   4. Secoue doucement : l'écran ne doit pas bouger. S'il a du jeu, colle une pastille de feutre de 1 mm au fond de chaque coupelle.
6. **Le pied, puis la tour :**
   1. Visse le pied sous le moniteur avec 4 × M2,5 × 10, depuis l'intérieur du pied. Ces vis tiennent aussi l'arrière du moniteur.
   2. Pose le tout sur la tour et visse le pied avec 4 × M2,5 × 8, depuis l'intérieur de la tour.
7. **Sortir le module du Stream Deck :** débranche-le. Soulève un coin de sa face avant jusqu'au clic, puis l'autre coin (c'est la méthode d'Elgato pour changer la face). Retire la face, retourne la coque : le module tombe tout seul. Range la coque et la face d'origine, pour pouvoir le remonter.
8. **Le clavier :**
   1. Branche le câble coudé sur la prise au dos du module et fais-le passer par le tunnel du socle.
   2. Colle la bande de mousse sur le rebord, puis pose le module, touches vers le haut et prise vers l'arrière gauche.
   3. Pose le dessus et visse-le par en dessous (4 × M2,5 × 10).
9. **Contre la tour :** fais passer le bout coudé du câble du Stream Deck par le trou en bas à gauche de la façade, de l'intérieur vers le clavier (étape 8). Visse le clavier contre la tour avec 2 × M2,5 × 12, depuis l'intérieur.
10. **Dans la tour :**
    1. Pose l'enceinte sur le fond, **debout sur son grand côté, ses haut-parleurs vers la paroi de droite**, entre le muret et les deux butées. Enroule son câble en trop à côté.
    2. Passe le collier de serrage dans les 2 fentes du fond, près de l'arrière.
11. **Fermer :** retourne la tour sur son fond en couchant le **câble d'alimentation dans l'encoche**, en bas de la paroi arrière. Serre le collier autour du câble, visse le fond (4 × M2,5 × 8) et colle les patins.

*Option sans ouvrir le Stream Deck :* imprime `PixelStreamDeckTray.stl` à la place des deux pièces du clavier. Pose le Stream Deck entier dedans, sans son pied, et branche-le avec le même câble coudé.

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

- **Collisions :** aucune entre les pièces. Aucune non plus avec les éléments réels :
  - l'écran, posé dans un sens ou dans l'autre : vitre, carte bleue, bagues en laiton, prise et pli de la nappe DSI, prise blanche avec sa fiche et ses fils, interrupteur « Backlight », entretoises du Pi ;
  - le Pi 4 derrière l'écran (ports, radiateur de 25 mm, carte microSD) avec tout ce qui s'y branche : le Stream Deck et l'enceinte sur leurs adaptateurs USB coudés, le micro, l'alimentation sur son adaptateur USB-C coudé, les 4 fils Dupont. Il ne touche ni le cadre, ni l'arrière du moniteur et ses 4 poteaux, ni l'écran ;
  - la mini enceinte USB dans la tour, les 3 câbles dans le trou du pied ;
  - le module du Stream Deck, ses 15 touches, sa prise USB-C et la prise coudée ; le plateau en option avec un Stream Deck entier ;
  - en v2 : les boutons, les supports de LED, le ruban LED et la barre translucide.
- **L'écran :** logement de 168 × 102 mm (2 mm de plus que la première version, trop juste au test), avec 8 nervures qui laissent 1,45 mm autour de la vitre mesurée. 12 mm libres derrière la carte, sauf aux 4 coins. Pas de vis dans l'écran, pas de ruban, pas de faux Pi. La vitre est 1 mm plus haut qu'avant (25 mm au-dessus du bas du moniteur), pour garder la place du bouton d'allumage.
- **Les 4 poteaux :** une coupelle de 5,6 mm sur chaque bague (0,3 mm de jeu tout autour), qui l'enfonce de 0,3 mm. Le bord de la coupelle reste à 1,2 mm de la carte. Ils évitent la nappe, la prise blanche et ses fils, l'interrupteur et les entretoises, l'écran dans un sens ou dans l'autre. Ils sont nervurés et soudés aux parois de l'arrière (libres sur 2 mm seulement), et s'impriment sans support.
- **L'arrière tient :** 4 vis dans 4 pattes du cadre. Le jeu des trous (0,15 mm) est plus petit que le serrage (0,3 mm) : les poteaux ne peuvent pas reculer.
- **La fenêtre :** 152,5 × 84,5 mm, posée sur l'image. L'image (154,5 × 86,5) est décalée sur la vitre (2 mm vers la gauche et 2 mm vers le haut, vu de face) : la fenêtre la suit et en cache 1 mm sur chaque bord, pour que le bord noir ne se voie jamais. (La première version, centrée et plus grande, montrait jusqu'à 5 mm de noir à droite et en bas.) L'écran ne se monte donc que dans un sens. Le rebord tient la vitre tout autour : au moins 4 mm sur les côtés, 5 mm en haut et en bas (les poteaux la plaquent dessus). Près de la fenêtre, il garde 1,3 mm d'épaisseur droite (pas d'arête coupante).
- **Le bouton d'allumage :** trou de 12,2 mm en bas à droite du cadre, caché par la tête. Devant, 2,4 mm de cadre pour l'écrou ; derrière, un creux de 19 mm. Le bouton et ses fils ne touchent ni la carte de l'écran, ni ses prises, ni les poteaux, ni le pied. Ses fils font environ 15 cm de chemin jusqu'au Pi, juste au-dessus : les 15 cm d'origine + 20 cm de rallonge suffisent.
- **Les tests de l'écran :** même logement, mêmes nervures, même fenêtre que le vrai cadre ; bord 0,4 mm plus haut que la carte ; 21 g, environ 40 min. Et la même coupelle que les poteaux (1 g).
- **Le test du Stream Deck :** mêmes 15 fenêtres que le vrai dessus (0,375 mm de jeu autour de chaque touche), même jeu de 0,25 mm autour du module que le socle, bord à la hauteur du rebord. Moins de 25 g, moins d'une heure.
- **Le trou du pied** (20 × 11 mm) laisse monter les 3 câbles côte à côte (alimentation, Stream Deck, enceinte), à travers la tour, le pied et le moniteur. Leurs prises y passent une par une : USB-A 16,5 × 8,5 mm, USB-C 12,5 × 7 mm.
- **Les longueurs :** le câble du Stream Deck fait environ 26 cm de chemin (+ 4 cm) : prends-le de 50 cm, 30 cm ne suffisent plus. Environ 45 cm du câble d'alimentation sont dans Pixel : il en reste 1 m dehors. Le câble de l'enceinte (1,17 m) arrive largement au Pi. La nappe de l'écran fait 5 cm de chemin, ses 2 fils aussi.
- **La place des prises :** 38 mm entre les ports USB du Pi et la paroi du moniteur, 32 mm au-dessus de sa prise USB-C. Une prise droite et son câble en demandent environ 40 : d'où les 3 adaptateurs coudés. Avec eux, il reste 14 mm jusqu'à la paroi et 21 mm sous le dessus.
- **L'entrée du câble d'alimentation :** une encoche de 6 × 9 mm en bas de la paroi arrière de la tour, sous le « ventilateur » gravé, ouverte vers le bas : le câble s'y couche avant de visser le fond, quelle que soit sa prise. Un collier le tient 16 mm plus loin, dans 2 fentes du fond. L'ancienne ouverture USB-C de la paroi arrière n'existe plus.
- **L'enceinte :** 84 × 43 × 32 mm, debout sur le fond de la tour, entre un muret et 2 butées (1 mm de jeu), sa face contre les fentes du côté droit (14 fentes devant elle).
- **L'impression :** chaque pièce tient sur la P2S. Chaque fichier est un seul objet fermé, propre. Aucun surplomb n'a besoin de support. Aucune paroi ni aucun fond ne fait moins de 1,2 mm. Les seules exceptions : de fines arêtes au bord de parties épaisses (entre deux gravures, ou là où deux formes se rejoignent), sans importance, et la barre translucide de la v2, fine exprès.
- **Stabilité :** Pixel pèse environ 1,4 kg. Il faut pousser d'environ **7,1 N** vers l'arrière, en haut de l'image, pour le faire basculer. Un toucher normal fait environ 1 N.
- Rien n'a encore été imprimé.

## À savoir

- **Si l'écran ne s'allume pas :** vérifie les 2 fils (rouge sur 5V et broche 4, noir sur GND et broche 6), la nappe (contacts dans le bon sens aux deux bouts) et l'interrupteur « Backlight ».
- **Ressortir l'écran, ou changer la carte microSD :** dévisse les 4 vis de l'arrière du moniteur et ouvre-le. L'écran sort avec le Pi vissé dans son dos ; la carte microSD est sur le bord gauche du Pi, vu de derrière à droite.
- **Si l'écran a du jeu** même avec les pastilles : augmente `SCR_SQUEEZE` (0,3) de 0,2 mm et réimprime l'arrière.
- **Si l'image est à l'envers** (l'écran, lui, doit rester dans le bon sens : bord noir le plus large en bas) : tourne-la de 180° dans le système, par exemple dans les réglages d'écran du bureau, ou avec `video=DSI-1:800x480@60,rotate=180` dans `/boot/firmware/cmdline.txt`.
- **Éteindre :** appuie sur le bouton d'allumage du moniteur : Pixel s'éteint proprement. Un 2e appui le rallume (tant que l'alimentation est branchée).
- **Le courant :** l'alimentation de 3 A suffit pour le Pi, l'écran et le Stream Deck.
- **La chaleur :** le Pi est dans le moniteur, derrière l'écran. Il respire par les grandes grilles des côtés et du dessus. Garde un radiateur dessus (25 mm de haut au plus).
- **Le micro** est dans le moniteur, lui aussi : il entend par les grilles. S'il t'entend mal, mets-le au bout d'une petite rallonge USB, contre une grille.
- **Le réseau :** la prise Ethernet du Pi n'est plus accessible, Pixel passe par le Wi-Fi.
- **Si tu avais déjà imprimé des pièces :** seuls `PixelCase.stl` et `PixelCaseBottom.stl` ont changé. Le moniteur, le pied, le clavier et les pièces de test sont exactement les mêmes.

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

Toutes les cotes sont en haut de `generate.py` : l'écran, les poteaux, le boîtier, `V2_PANEL`… Le moniteur se recalcule à partir de la taille de l'écran.

```bash
pip install trimesh manifold3d shapely mapbox_earcut numpy scipy matplotlib pillow
python3 generate.py            # refait les STL dans stl/ (et efface les anciens)
python3 tools/verify.py        # toutes les vérifications, v1 et v2 (environ 25 s)
python3 tools/render.py        # refait les images du README (environ 30 s)
```

Dans `tools/` :
- `verify.py` : collisions, écran (dans le moniteur et dans le test), nappe, tests, impression, filament, stabilité ;
- `mocks.py` : les pièces achetées, en volumes simples (écran, Pi, Stream Deck…) ;
- `checks.py` : les tests d'impression (surplombs, parois fines, maillage) ;
- `render.py` et `scenelib.py` : les images ; `ui/` : les captures de l'appli affichées sur l'écran.
