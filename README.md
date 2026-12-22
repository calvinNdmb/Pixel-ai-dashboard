# Pixel-ai-dashboard

**Pixel**, un compagnon de bureau avec un écran tactile, un Stream Deck MK.2 et un Raspberry Pi 4 : lumières Hue, discussions avec Claude ou Codex, visage animé (52 animations, 6 thèmes).

| Dossier | Contenu |
| --- | --- |
| [`pixel-desk/`](pixel-desk/) | **Le robot actuel**, style vieux PC beige : pièces à imprimer, liste du matériel, montage |
| [`pixel-app/`](pixel-app/) | **L'appli** sur le Raspberry Pi : écran, Stream Deck, Hue, Claude, Codex, météo, agenda. Sa nouvelle interface, [« Cartes »](pixel-app/README.md#cartes-sa-nouvelle-interface), montre Pixel en 3D. S'ouvre aussi sur téléphone et PC |
| [`pixel-mobile/`](pixel-mobile/) | **L'appli Android** affiche Pixel en plein écran, avec les modes Pixel, Clavier et Les deux. Sans Pi, Pixel vit sur le téléphone (Expo, compilation sous Linux ou dans WSL) |
| [`pixel-layouts/`](pixel-layouts/) | **Neuf idées de nouvelle interface** pour l'écran de Pixel, à essayer au doigt dans une galerie (`index.html`) : pixels modernes, tout en pixel art, ou juste un clin d'œil. La préférée, « Cartes », existe en version allégée avec Pixel en 3D, ses skins, six thèmes de couleurs (dont un rétro tout vert) et tous ses écrans, dont quatre petits jeux (`layouts/cartes-3d.html`). C'est elle qui est devenue la vraie interface, dans `pixel-app/web/cartes/` ; ici restent les maquettes |
| [`pixel-phone/`](pixel-phone/) | **Pixel Phone** : un petit moniteur beige qui fait de ton Galaxy S25 Ultra un mini Pixel. Charge sans fil (galette Qi2) et support du téléphone interchangeable |
| [`cute-kit/`](cute-kit/) | Oreilles, joues et antenne à coller (première version, pour Tiny Engineer) |
| [`stream-deck-dock/`](stream-deck-dock/) | Ancienne station pour poser le robot Tiny Engineer au-dessus d'un Stream Deck |
| [`touch-head/`](touch-head/) | Ancienne tête 2" tactile pour Tiny Engineer (CERN-OHL-S-2.0) |

## Le personnaliser : son caractère, le nourrir, des exos de maths

Pixel devient *ton* Pixel. Sur ton téléphone, sous les touches : **Caractère**, **Nourrir** et **Exos**.

- **Son caractère** : 15 caractères tout prêts (câlin, grognon, farceur, petit prof…) ou huit curseurs, son nom et le tien, ses heures calmes. Ça change vraiment ce qu'il fait. Tape `sois grognon`, `appelle-toi Bip`.
- **Le nourrir** : son ventre se vide doucement dans la journée, jamais la nuit. Donne-lui un des 24 plats dessinés en gros pixels : il a ses goûts. Tape `mange une pomme`, `tu as faim ?`. Sur l'écran du Pi, l'assiette en bas à droite ouvre son plateau.
- **Ses pièces** : les exos, les repas, les jeux, le minuteur et le cadeau du jour en rapportent. Dans **Mon Pixel**, elles achètent des skins et des habits (casquette à hélice, chapeau de sorcier, couronne…), et dans **Réglages**, des thèmes. On ne paie jamais avec du vrai argent.
- **Les exos de maths** : 15 sortes d'exercices, du CP au collège, en série, en table ou en défi chrono, avec des étoiles et des trophées. Tape `exo`, `table de 7`, puis ta réponse.
- **[Exercices similaires](pixel-app/README.md#exercices-similaires)** dans **Exos**. Photographie `38 + 27`, vérifie le calcul et lance une série d'additions avec la même retenue. Seule la lecture de la photo utilise Claude. Tu peux aussi taper le calcul, même sans clé API.
- **Les quiz sur mesure** : avec une clé API, Pixel écrit un quiz sur ce que tu veux. Tape `quiz sur les volcans`. On répond sur l'écran ou avec les touches du Stream Deck, et un budget du mois plafonne la dépense.

**Avec le Pi**, le jeu et les scores sont sur le Pi. Un cast (photo, vidéo, écran partagé) passe devant, et l'exo ouvert revient après. **Sans Pi**, l'appli Android garde tes progrès sur le téléphone. Reliée à ton Pi, elle reprend son caractère, son ventre et tes progrès. Les modèles de calcul que tu choisis de garder restent sur l'appareil où tu les as créés. Le détail est dans [`pixel-app`](pixel-app/README.md#le-personnaliser) et [`pixel-mobile`](pixel-mobile/README.md).
