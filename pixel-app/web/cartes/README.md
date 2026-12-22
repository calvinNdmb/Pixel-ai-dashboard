# « Cartes », l'interface de Pixel

La page que Pixel sert à l'adresse `/` : l'écran du Pi (`/?kiosk=1`), le téléphone relié, un navigateur et, réunie en un seul fichier, l'appli Android sans Pi. Elle vient de la maquette [`cartes-3d.html`](../../../pixel-layouts/layouts/cartes-3d.html), avec les vraies données. L'ancienne interface reste à `/ancien`. Pour la remettre sur `/` : `interface = "ancienne"` dans `[ui]` de `config.toml`.

Il n'y a rien à compiler. Ce sont des scripts classiques, chargés dans l'ordre d'`index.html` : ce qu'un fichier déclare en haut est visible des suivants.

| Fichier | Rôle |
| --- | --- |
| `cadre.js` | L'image tient entière sur tout écran : il choisit la mise en page la plus proche (Pi, couché, debout), l'ajuste à la largeur, la centre, et laisse la caméra libre. La couleur, elle, va jusqu'aux bords |
| `pont.js` | La liaison avec le serveur : `Pont.S` (l'état), `Pont.agir(action, args)`, `Pont.ecoute(clés, fn)`, `Pont.ici` (`pi`, `telephone`, `local`, `web`), `Pont.app(message)` vers l'appli Android |
| `donnees.js` | Met l'état du serveur dans la forme que les écrans lisent (`Contenu`). Ce qui n'existe pas reste vide : aucune donnée inventée |
| `coeur.js`, `cartes.js` | Les moments de la journée, les pièces, le son ; l'accueil, le menu, la carte qui s'envole, et la boîte à outils `T` donnée à chaque écran |
| `ecole.js`, `exo.js`, `monpixel.js`, `couleurs.js`, `alerte.js` | École, Exos, Mon Pixel (repas, skins, habits), les thèmes, l'alerte du bus |
| `ecrans/` | Jeux (quatre), Parler, Lumières, Minuteur, Météo, Réglages, Nuit et Réveil : un fichier par écran. `themes.js` : les couleurs des six thèmes |
| `repos.js` | Sur le Pi, personne ne touche l'écran : le jour, Pixel rentre dans son vieil écran et s'y occupe seul (un second Pixel, plat, qui coûte bien moins que la 3D) ; le soir, il est dehors, devant la lune, avec le vrai temps qu'il fait. Un toucher le réveille, au milieu, et le bouton du haut étale ses cartes |
| `noir.js` | Sur le Pi : la nuit, après 10 minutes sans personne, la lumière de l'écran s'éteint pour de vrai. « Écran noir » coupe la même |
| `aller.js` | Passer d'un écran à l'autre, ce que dit Pixel, le Stream Deck, l'appli Android, le démarrage |
| `ancien.js` | L'ancienne page dans un cadre, pour ce que les cartes ne montrent pas (vidéo envoyée, partage d'écran, Codex, ses souvenirs…). Sur le Pi, il s'ouvre et se ferme tout seul |
| `carton.js` | Sur le Pi, ce qui prend tout l'écran un moment : le code pour relier un téléphone, un texte, une photo, un lien, son code d'ami, et le code à scanner de son propre Wi-Fi |
| `allure.js` | Allège le dessin de Pixel quand le Pi peine. `?allure=1` affiche ce qu'il mesure |
| `local-cartes.js` | Sans Pi : les actions `cartes.*` et les pièces, dans la page |
| `kit/pixel3d.js` | Pixel dans la page : ses skins, ses gestes, et l'appui long qui le passe en 2D ou en 3D (l'écran s'en souvient) |
| `kit/pixel-3d/` | Le moteur de Pixel en 3D. C'est une copie, à ne pas modifier : voir `SOURCE.md` |

Côté serveur : [`pixel/cartes.py`](../../pixel/cartes.py) garde le thème, le skin, les achats, le bus et l'agenda que le téléphone envoie (`cartes.json`). Les pièces sont dans `boutique.json`.

Son clavier, le Stream Deck : [`pixel/touches.py`](../../pixel/touches.py) donne une touche à chaque carte. La page dit au serveur quelle carte est ouverte (`cartes.ecran`) et ouvre celle qu'une touche demande (`cartes.ouvrir`), les deux dans `aller.js`. Après un changement de couleur ou d'icône : `node tools/touches.js`.

## Ajouter un écran

Écris `ecrans/nom.js` : `(window.Ecrans ||= {}).nom = T => ({ html, css, entrer(), sortir(), info() })`, charge-le dans `index.html`, donne-lui des couleurs dans `themes.js` et une carte dans `C.portes` (`kit/contenu.js`). `ecrans/minuteur.js` est un bon exemple. Trois tailles à soigner : 800 × 480 (Pi), 891 × 411 et 411 × 891 (téléphone). `cadre.js` les ajuste au vrai écran : un fond qui doit aller jusqu'au bord prend `inset:var(--partout)`, et une place lue avec `getBoundingClientRect()` se compte depuis `Cadre.x` et `Cadre.y`. Tout ce qui se touche fait au moins 48 pixels, et seuls `transform` et `opacity` s'animent.

## Essayer et vérifier

```bash
cd pixel-app
python3 server.py --demo            # puis http://localhost:8080/?kiosk=1
python3 tests/test_cartes.py        # le serveur
node tests/test_cartes_accueil.js   # l'accueil, à toutes les heures de la journée
node tests/test_cartes_ecrans.js    # chaque écran, touché pour de vrai, dans les trois tailles
node tests/test_cartes_cadre.js     # neuf vrais écrans, la caméra, la rotation, le clavier, Pixel en 2D
node tests/test_cartes_moments.js   # le week-end, la nuit jusqu'à son lever, la voix qui ouvre un exo ou un jeu, l'écran laissé allumé
node tests/test_cartes_repos.js     # Pixel au repos : son vieil écran, dehors, et ce qui le réveille
node tests/test_cartes_noir.js      # la nuit, l'écran éteint pour de vrai, et ce qui le rallume
node tests/test_cartes_loin.js      # le navigateur d'un téléphone, le Pi éteint puis rallumé
node tests/test_cartes_local.js     # le fichier hors ligne de l'appli
node tests/test_cartes_ancien.js    # l'ancienne page dans son cadre
node tests/test_cartes_carton.js    # les cartons, et la page du téléphone sur le Wi-Fi de Pixel
node tools/mesure_cartes.js         # la vitesse, processeur ralenti quatre fois
```
