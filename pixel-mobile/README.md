# Pixel pour Android

## Android 1.8.0

**Le Wi-Fi de Pixel se donne depuis l'appli, même quand il n'a pas de réseau.** Dans ce cas, Pixel crée son propre petit Wi-Fi et affiche un QR code. Dans l'appli : **Espace parents**, puis **Wi-Fi de Pixel**, puis **Scanner son QR code** (le scanner de **Relier à mon Pixel** le reconnaît aussi). Android demande si tu veux rejoindre « Pixel-XXXX » : accepte. L'appli montre alors les réseaux autour de Pixel : choisis le tien et tape son mot de passe. Pixel s'y connecte, et le téléphone retrouve son propre Wi-Fi.

**Avec un tag NFC, plus rien à scanner.** Quand Pixel a du réseau et que le téléphone lui est relié, **Écrire son tag NFC** (au même endroit) met sur un tag son adresse et son petit Wi-Fi. Colle-le sur Pixel : sans réseau, il suffit de poser le téléphone dessus. Il faut un tag NTAG213 ou plus grand, et le Pi à jour (`git pull`, puis `sh deploy/install.sh`).

Il faut Android 10 ou plus. Sur un téléphone plus ancien, scanne le QR code avec l'appareil photo, puis ouvre `http://10.42.0.1:8080/nfc`. L'appli ne demande pas ta position : elle ne voit pas les Wi-Fi autour du téléphone, seulement celui de Pixel.

Corrigé aussi : au tout premier scan, l'écran de liaison se fermait quand Android demandait l'accès à la caméra.

## Android 1.7.1

Sur l’accueil, le bouton « Mes cartes » disparaît : touche directement les cartes dans la main de Pixel, elles sont plus grandes. Celle du dessus s’ouvre, une autre passe devant avec toutes les cartes étalées.

## Android 1.7.0

**Mon bus** peut suivre les bus en direct en Île-de-France. Avec une clé gratuite d’Île-de-France Mobilités, l’appli montre les prochains passages à ton arrêt. Sur l’accueil, la carte Bus et son alerte suivent l’heure réelle : elles attendent un bus en retard, et Pixel prévient quand un bus est supprimé. Sans réseau ou sans clé, tes horaires tapés à la main restent.

## Android 1.6.1

L’interface s’adapte à l’écran de ton téléphone : rien n’est coupé en bas, et la couleur va jusqu’aux bords, sous la caméra aussi. L’appli suit le téléphone, debout ou couché, même quand la rotation d’Android est bloquée. Les menus et les écrans de l’appli tiennent debout eux aussi. **Appuie longtemps sur Pixel** pour le passer en 2D, et encore une fois pour revenir en 3D : le téléphone s’en souvient.

Avec un Pi relié, mets aussi le Pi à jour : c’est lui qui envoie sa page.

## Android 1.6.0

Pixel a une nouvelle interface, « Cartes », sur le Pi comme sur le téléphone, et le menu de l’appli prend ses couleurs. La page reçoit de l’appli ton trajet de bus et ton agenda (cours, devoirs, semaine A/B/C, vacances) : elle seule, et avec un Pi relié elle les garde sur ton Pi. Un devoir coché sur la page l’est aussi dans ton agenda. Sans Pi, **Photographier un exercice**, son caractère, ses habitudes, ses souvenirs et l’album s’ouvrent sur la page d’avant, et la nouvelle revient quand tu fermes. **Menu → Mon Pixel → L’ancien Pixel** montre toute l’interface d’avant ; **Le nouveau Pixel** y revient, et l’appli rouvre toujours sur la nouvelle.

Un Pi pas encore mis à jour marche toujours avec cette appli : il montre son ancienne page. Et si deux téléphones sont reliés au même Pi, celui qui n’a pas d’agenda n’efface pas celui de l’autre.

## Android 1.5.2

Le style rétro de Pixel continue dans les exercices, les jeux, les écrans de **Ma journée**, les réglages, les souvenirs et les menus des parents. Les fenêtres du système, comme le clavier et le sélecteur de photos, gardent l’apparence de ton téléphone.

Dans **Mon bus**, les champs passent côte à côte quand le clavier laisse peu de place. Dans **Photographier un exercice**, tu peux taper les nombres au clavier et utiliser les touches **+**, **−**, **×** et **÷**. Touche un autre signe pour corriger l’opération sans retaper les nombres. Le bouton **Lancer 5 exercices** devient actif quand le calcul est valide.

### Ton agenda et tes devoirs

Au premier lancement, choisis **Choisir une photo**, **Prendre une photo** ou **Plus tard**. Tu peux aussi saisir un cours ou un devoir à la main. Pour retrouver ton agenda, va dans **Menu → Ma journée → Mon agenda**. Si tu as déjà des cours ou des devoirs, touche **Photo** pour ajouter une page.

1. Cadre ton emploi du temps ou la page de tes devoirs avec les dates. Tu peux aussi choisir une image ou une capture d’écran avec le sélecteur Android. Masque les noms, l’établissement et les visages.
2. Vérifie l’aperçu. **Envoyer à Claude** transmet l’image entière à Anthropic, qui facture la lecture. Il faut Internet et une clé API Claude sur ce téléphone, même avec un Pi associé. L’enregistrement de la clé passe par le code parental. La saisie à la main fonctionne hors ligne.
3. Vérifie les lignes en couleur. Touche une ligne pour corriger ou retirer un cours ou un devoir. Complète les matières et les échéances manquantes. Si Pixel ne peut pas lire une alternance, il le signale et te laisse ajouter ce cours à la main.
4. Appuie sur **Enregistrer**. Une nouvelle photo met à jour les créneaux de même début pour le même jour et la même semaine. Pour remplacer des journées entières, coche l’option correspondante. Corrige les chevauchements avant de valider.

**Menu → Mes devoirs** affiche les devoirs par date. Coche une case pour marquer un devoir comme terminé. Il reste visible à sa date dans l’agenda. Une nouvelle lecture du même devoir conserve la coche.

Les cours, les devoirs et les réglages sont conservés dans le stockage sécurisé du téléphone. Pixel supprime la capture temporaire et laisse l’original de la galerie intact. L’agenda du téléphone reste indépendant du Pi, de l’établissement et des réveils.

### Semaines et vacances

Dans **Mon agenda → Semaines et vacances**, choisis **Fixe**, **A / B** ou **A / B / C**. Pour une alternance, indique avec les flèches un lundi que tu sais en semaine A. Vérifie la lettre affichée et touche **Enregistrer**. Dans **+ Cours → Répéter**, sélectionne **Toutes** ou une lettre. Un cours saisi pour une date précise est prioritaire au même horaire.

La zone de vacances se choisit séparément. Les [vacances scolaires](https://data.education.gouv.fr/explore/dataset/fr-en-calendrier-scolaire/) des zones A, B et C et les [jours fériés nationaux](https://calendrier.api.gouv.fr/jours-feries/) de France métropolitaine hors Corse sont intégrés hors ligne pour septembre 2025 à juin 2028. Le premier samedi reste disponible pour les élèves qui ont cours. Avec **Sans**, seules tes propres dates s’appliquent.

- **+ Dates sans cours** ajoute une journée ou une période, dernier jour inclus. Pour corriger ou retirer une période, touche son nom puis enregistre.
- Pendant les congés, les cours habituels disparaissent. Les devoirs et les cours ajoutés pour une date précise restent affichés.
- Par défaut, la lettre change chaque lundi. Active **Suspendre le cycle en vacances** si ton école saute les semaines sans cours du lundi au vendredi.

### Mon bus

Dans **Menu → Ma journée → Mon bus**, indique le départ et l’arrivée. Pour chaque arrêt, le nom et la ville suffisent. Touche **Enregistrer le trajet**. Le trajet reste sur le téléphone. **Voir dans Google Maps** transmet les deux arrêts à Google à l’ouverture pour rechercher les transports en commun. Pixel n’utilise pas ta position.

Avec **Ajouter les horaires du matin**, saisis les départs habituels séparés par des espaces, par exemple `7h05 7h25 7h50`, et les jours de passage. La ligne est facultative. Pixel affiche le prochain départ et le temps restant hors ligne. Ces horaires sont manuels et ne tiennent pas compte des retards ni des vacances.

**Bus en direct (Île-de-France)** :

1. Crée un compte sur [prim.iledefrance-mobilites.fr](https://prim.iledefrance-mobilites.fr) et génère ta clé (« jeton »). Elle est gratuite.
2. Dans **Mon bus**, touche **Bus en direct**, colle la clé, cherche ton arrêt, puis choisis ta ligne et sa direction.

La clé reste dans le stockage sécurisé du téléphone. Ni la page de Pixel ni le Pi ne la reçoivent. Île-de-France Mobilités reçoit l’arrêt et la ligne, jamais ta position. L’appli demande les passages quand l’écran **Mon bus** est ouvert, ou quand Pixel est affiché et qu’un de tes bus passe dans l’heure. Une fois l’appli fermée, l’écran du Pi revient aux horaires tapés au bout de dix minutes.

### Le menu

Pixel démarre en plein écran et suit le téléphone, debout ou couché, dans les menus et les exercices aussi. Le menu principal reprend le style rétro de Pixel avec la police VT323 et ses icônes en pixels. Le décor de Pixel s’étend jusqu’aux bords de l’écran, y compris avec un ancien Pi associé. Le visage et l’horloge gardent leurs proportions. **Menu** apparaît en haut à droite du visage, à l’écart de l’encoche. L’heure et le prochain réveil restent en bas. Le bouton Retour d’Android ouvre le menu depuis le visage. Dans le menu, il revient au niveau précédent ou referme le menu.

Pour photographier un exercice, ouvre **Menu → Photographier un exercice → Prendre en photo**. Tu peux aussi choisir une photo de la galerie ou taper le calcul. La première fois, Android peut demander l’autorisation d’utiliser l’appareil photo. Les applications externes, dont la caméra, contrôlent leur propre orientation.

- **Mon Pixel** permet de retrouver les souvenirs et les photos, de régler ses habitudes, de personnaliser son caractère et de passer du téléphone au Pi. Les repas restent sur le Pixel de bureau. L’appli mobile ne montre plus l’assiette ni la croix en haut à gauche.
- **Ma journée** regroupe l’agenda, le bus, le réveil et le minuteur. Sélectionne **Réveil du téléphone**, règle l’heure et les jours, confirme la création et vérifie l’alarme dans Horloge. Sans jour sélectionné, la sonnerie est ponctuelle. L’alarme annoncée par Android peut aussi venir d’une autre appli. Le minuteur sert pendant que Pixel est ouvert.
- **Mes devoirs → Maths** ouvre les exercices, les défis et les scores. La photo d’un exercice permet de créer des calculs similaires. Vérifie la lecture avant de lancer la série. La saisie au clavier fonctionne hors ligne. Pour lire une photo sans Pi, il faut une connexion et une clé API Claude. Le service facture les lectures. Cadre uniquement l’exercice, sans nom ni visage.
- **Mes jeux** ouvre directement les jeux. Les accessoires et la boutique sont désactivés. Le bonnet apparaît du 1er au 25 décembre.

**Avant de confier l’appli à un enfant**, ouvre **Espace parents** pour choisir et confirmer un code à quatre chiffres. Ce code protège les réglages de l’appli, notamment l’association au Pi et la clé Claude du téléphone. Après cinq essais incorrects, attends 30 secondes. Le code se modifie dans cet espace. Les autorisations Android et les réglages des autres appareils restent indépendants.

Le téléphone peut fonctionner seul. Le [réveil du Pixel de bureau](../pixel-app/docs/REVEIL.md) et son nouvel accueil nécessitent aussi la mise à jour du logiciel sur le Pi. Un ancien Pi peut encore présenter son interface précédente. Les commandes et les écrans techniques décrits plus loin restent ceux du tableau de bord complet.

Le projet utilise Expo SDK 58, react-native-webview et un module Kotlin local. Avant de compiler, `npm run bundle:web` régénère la page hors ligne depuis les fichiers de pixel-app/web.

## Android 1.3.1

La version standard conserve les exercices photo, le QR code et le partage avec le Pi. Elle ne contient pas le service qui lit les notifications ni la liste des applis à surveiller. Elle ne demande plus la superposition, la biométrie ou l’accès général au stockage. Pour choisir une photo, Android donne à Pixel accès au fichier sélectionné.

## Nouveau dans la version 1.2

- **Son caractère, le nourrir, les exos de maths, sans Pi.** Le Pixel du téléphone a tout : 15 caractères et huit curseurs, son nom et le tien ; son ventre, ses goûts et les 24 plats ; les exos du CP au collège, avec leurs scores et leurs trophées. Ils sont gardés quand tu fermes l'appli.
- **Dans le menu de l'appli** (bouton retour) : **Son caractère**, **Le nourrir** et **Exos de maths** ouvrent leur panneau, sur la page de ton Pi comme sur le Pixel du téléphone, même en mode Pixel. Le bouton retour ferme d'abord le panneau ouvert.
- **Jamais coupé au milieu d'un jeu :** quand ton Pi répond de nouveau, l'appli n'y retourne que si personne n'a touché le Pixel du téléphone ni ses panneaux depuis une minute, sans minuteur ni exo en cours.
- **Son ventre suit l'heure,** même appli fermée : comme sur le Pi éteint, rien la nuit, et au pire un petit creux quand tu reviens, jamais une faim de loup.
- **Le même Pixel que ton Pi :** relié, le Pixel du téléphone reprend son caractère, son ventre, ses goûts et tes progrès en exos.
- **Le Pixel de poche a son assiette :** tourne le téléphone, touche l'assiette en bas à droite, et donne-lui à manger.
- **Sur l'écran du Pi,** un cast (photo, vidéo, YouTube, écran partagé) passe devant tout : un exo ouvert attend dessous et revient tel quel quand le cast se termine.

## Nouveau dans la version 1.1

- **Pixel sans Pi.** Au premier lancement, Pixel est là tout de suite, sans QR code ni réseau. Le Pi devient un plus : tu le relies quand tu veux, depuis le menu.
- **Jamais d'écran bloqué.** Si ton Pi ne répond pas, Pixel continue sur le téléphone, avec un petit bandeau, et revient sur ton Pi dès qu'il répond.
- **Partager sur Pixel.** Dans n'importe quelle appli, touche **Partager**, puis **Pixel** : un lien, un texte, une photo, un GIF ou une vidéo s'affiche sur l'écran de ton Pi. Un lien YouTube s'y lance.
- **Les notifications du téléphone** (désactivées au départ). Pixel réagit quand une appli que tu as cochée reçoit une notification : ses scènes de notification se jouent (« Un message ! », « Ça sonne ! »). Sans Pi, rien ne quitte le téléphone.
- **Le Pixel de poche au complet,** sur ton Pi comme sur le téléphone : il sent le téléphone (secoue-le, penche-le, sors-le de ta poche) et sait où en est la batterie.
- **Un seul menu,** avec le bouton retour : relier ton Pi, choisir où vit Pixel, les notifications, quitter.

## Pixel sur ton téléphone, sans Pi

Au premier lancement, Pixel est là tout de suite : pas de QR code, pas de réseau.

- Pixel réagit au toucher et aux mouvements du téléphone. Son visage, son horloge, ses jeux et ses exercices de calcul fonctionnent sans connexion.
- **Mon Pixel** ouvre les souvenirs et les préférences du personnage. **Mes devoirs** propose les devoirs, les maths et la photo.
- **Ce qui a besoin du Pi le dit :** les écrans Lumières, Claude, Codex et l’ancien agenda du Pi affichent « Relie Pixel à ton Pi pour ça », et leurs touches restent éteintes. Une question pour Claude, `salon 40`, `codex …` ou un partage d'écran : Pixel répond la même chose. Il n'y a aucune fausse donnée.
- **Système** montre les mesures du téléphone : batterie, réseau, écran, processeur. Sa touche **Démarrage** rejoue le démarrage de Pixel, avec les pièces du téléphone.
- **La météo :** tape `météo Lyon` (ta ville) dans la barre de commande. Pixel demande la météo à Open-Meteo, gratuit et sans compte. La ville est gardée. Sans réseau, il le dit et réessaie tout seul.
- **Ce qui est gardé quand tu fermes l'appli :** le thème, °C ou °F, l'effet CRT, la luminosité de son visage, une humeur qui dure (endormi…), le minuteur en cours, la ville, et tout ce qu'il retient de lui : son caractère, son ventre, ses goûts et ses derniers repas, tes scores, trophées et niveaux d'exos, leurs réglages. Un exo en cours, lui, ne reste pas.
- **Son ventre pendant que l'appli est fermée :** il compte le temps comme sur le Pi éteint. La nuit (de 23 h à 6 h) ne compte pas, et 6 heures au plus : il revient au pire avec un petit creux. S'il avait déjà faim, il n'a pas plus faim.
- **Les thèmes :** les six, au choix dans Réglages ou avec `thème néon`. Une fois l'appli reliée à ton Pi, le Pixel du téléphone a les mêmes thèmes que lui : ceux que ton Pi a activés.

## Le tag NFC sur Pixel

Le plus simple : dans l'appli, **Espace parents**, **Wi-Fi de Pixel**, **Écrire son tag NFC**. Le tag ouvre alors l'appli, et sert aussi à donner le Wi-Fi à Pixel quand il n'a pas de réseau. Il contient le mot de passe du petit Wi-Fi de Pixel, pas celui de la maison.

À la main, écris dessus **une adresse web** (un enregistrement « URL », avec une appli comme NFC Tools) :

- `http://pixel.local:8080/nfc` (conseillé) : le tag ouvre l'appli, ou une page de ton Pi ;
- `http://pixel.local:8080/nfc?t=TON_CODE` : l'appli se relie en plus toute seule à ton Pi si elle ne l'est pas encore (`TON_CODE` est ce qui suit `?t=` dans l'adresse du QR code de Pixel). Mais alors toute personne qui pose son téléphone sur le tag peut relier son appli à Pixel, sans voir son écran.

Quand un téléphone Android touche le tag :

- **l'appli est installée** : elle s'ouvre directement, sans passer par le navigateur ;
- **elle ne l'est pas** : le navigateur ouvre une page de ton Pi, avec **Installer l'appli Pixel** (le fichier `pixel.apk` du Pi), et **Relier ce téléphone** : Pixel affiche un code sur son écran, à taper sur la page. Avec le bon code viennent **Ouvrir Pixel**, son Wi-Fi et la clé API de Claude (voir « Un tag NFC sur Pixel » dans `pixel-app/README.md`). Une fois l'appli installée, repose le téléphone sur le tag.

À savoir : NFC allumé, écran déverrouillé, et le téléphone sur le Wi-Fi de la maison (sauf pour donner le Wi-Fi à Pixel). Si `pixel.local` ne répond pas chez toi, mets l'adresse IP du Pi à la place. Un iPhone ouvre la page dans Safari (pas d'appli iOS).

Comment c'est fait : l'appli déclare qu'elle sait ouvrir les tags dont l'adresse finit par `/nfc` (`modules/pixel-native/app.plugin.js`), et `App.tsx` lit l'adresse ; la page est servie par `pixel-app/server.py`. Le tag est écrit par `PixelTag.kt`, le Wi-Fi de Pixel rejoint par `PixelWifi.kt` (`WifiNetworkSpecifier`), et l'écran est `src/WifiPixel.tsx`.

## Exercices similaires

Ouvre **Exos → Exercices similaires** et photographie un calcul. À la première demande d'autorisation, accepte puis touche de nouveau **Prendre en photo**. La galerie reste accessible si tu refuses.

- **Avec le Pi**, choisis jusqu'à six pages puis **Envoyer à Pixel**. Le Pi transmet les photos à Claude avec sa propre clé. La série se joue sur le téléphone et sur le Pi.
- **Sans Pi**, choisis une page puis **Lire la photo**. L'appli envoie la photo réduite à Claude. Il faut une connexion Internet, une clé dans **Clé Claude** et du budget disponible sur le téléphone.
- **Sans connexion**, tape le calcul ou reprends un modèle enregistré. La création, les indices et les corrections fonctionnent sans clé et sans frais.

Vérifie le calcul, corrige-le au besoin, choisis la difficulté et le nombre d'exercices, puis touche **Lancer la série**. Pour retrouver un calcul, touche **Garder ce modèle** avant de lancer la série. Les deux modes ont chacun leur bibliothèque locale, sans synchronisation des modèles ni sauvegarde des photos dans l'appli. [Voir les opérations et les difficultés prises en charge](../pixel-app/README.md#exercices-similaires).

Pour mettre à jour le mode sans Pi et les autorisations de l'appareil photo, recompile l'APK avec la page web à jour (voir [Compiler l'APK](#compiler-lapk)). Depuis `pixel-mobile`, `node --test tests/photoPlug.test.cjs` vérifie la lecture sans Pi avec une API simulée.

## Les quiz sur mesure, sans Pi

Le Pixel du téléphone écrit des quiz sur ce que tu veux : tape `quiz sur les volcans`, `quiz de 8 questions sur la table de 7`, `interroge-moi sur les capitales`. On y répond comme aux exos de maths : 4 réponses, un indice, la correction, des étoiles.

Il faut une clé API Claude, à donner une fois à l'appli :
1. Crée une clé sur console.anthropic.com, et règle-y une limite de dépense.
2. Ouvre **Menu → Espace parents → Clé Claude du téléphone**, colle la clé et touche **Enregistrer**.

- La clé est gardée dans le coffre du téléphone (`expo-secure-store`). Elle ne part que vers `api.anthropic.com`, et la page de Pixel ne la voit jamais.
- C'est Claude Sonnet 5.5 qui écrit les questions : quelques centimes par quiz, facturés sur ton compte.
- Pixel compte la dépense du mois, d'après les prix publics : `budget` l'affiche, `budget 10` change le plafond (30 € au départ), `budget 0` l'enlève. Une fois le plafond atteint, il ne demande plus rien jusqu'au mois suivant. C'est une estimation : la vraie limite est celle de la console.
- Relié à ton Pi, c'est le Pi qui écrit les quiz, avec sa propre clé.

Le code : `src/claude.ts` (la clé, la demande à Claude), `src/ClaudeKey.tsx` (l'écran du menu), `quizPlug` dans `src/plugs.ts`, et `pixel-app/web/local.js` côté page. La consigne et le schéma des questions sont les mêmes que sur le Pi (`pixel-app/pixel/quiz.py`) : si tu changes l'un, change l'autre.

## Relier ton Pi

1. Ouvre **Menu → Espace parents → Relier à mon Pixel**.
2. Sur l'écran du Pi, glisse vers la gauche sur le visage de Pixel : il affiche un QR code. Scanne-le. Tu peux aussi taper son adresse, avec le code après `?t=`.

L'adresse et le code d'accès sont gardés dans le stockage sécurisé du téléphone. Ensuite, l'appli montre la page de ton Pi.

- **Quand ton Pi ne répond pas** (éteint, loin de la maison, téléphone hors réseau, une page d'erreur à son adresse, ou un code refusé), Pixel continue sur ton téléphone, avec un petit bandeau : « Ton Pixel (Pi) ne répond pas : Pixel vit sur ton téléphone ». Jamais d'écran bloqué. Le bandeau se ferme avec ×, et reste fermé.
- **L'appli redemande au Pi**, de moins en moins souvent : après 5 s, 10 s, 20 s… puis toutes les 2 minutes. Jamais quand l'appli est en arrière-plan, pour ta batterie. Elle vérifie que c'est bien Pixel qui répond, et pas un autre appareil à la même adresse.
- **Quand ton Pi répond à nouveau :** si personne n'a touché le Pixel du téléphone depuis une minute (ni secoué, ni penché en Pixel de poche), qu'aucun minuteur n'y tourne et que le menu est fermé, l'appli revient au Pi toute seule. Un téléphone posé sur son support retrouve ainsi le vrai Pixel. Sinon, touche **Revenir** sur le bandeau : un câlin, une partie de Pixel de poche, une commande ou un minuteur en cours ne sont jamais coupés. Pour rester sur le Pixel du téléphone, choisis **Rester sur ce téléphone** dans le menu.
- **Le même Pixel :** tant que l'appli montre ton Pi, elle garde sa dernière image de lui : son thème, ses thèmes activés, ses réglages, sa ville et ce qu'il retient de lui : son caractère, son ventre, ses goûts, tes progrès en exos. Sans le Pi, le Pixel du téléphone les reprend. Elle ne garde rien d'autre : ni ton code d'accès, ni ton agenda, ni tes lampes.
- **Pas de synchronisation vers le Pi.** Ce que tu changes sur le Pixel du téléphone reste sur le téléphone : le Pi ne le voit pas. Et si tu retrouves ton Pi entre-temps, c'est lui qui compte : la fois suivante, le Pixel du téléphone reprend ce que ton Pi montrait.

## Le menu de l’appli

Utilise **Menu** en haut à droite pour la photo, les quatre rubriques et l’espace parents. Le menu s’ouvre aussi en touchant l’heure. Le bouton Retour d’Android ferme d’abord le panneau ouvert.

- Dans **Mon Pixel**, choisis le Pi ou le téléphone. Si le Pi est hors ligne, tu peux réessayer la connexion ou rester sur le téléphone.
- Dans **Espace parents**, saisis le code pour relier ou oublier un Pi, configurer la clé Claude du téléphone ou changer le code.
- **Fermer** revient au visage de Pixel. Le menu reprend le style rétro de l’horloge et la police VT323.

## Pixel de poche

Le visage s’affiche debout ou couché. Le téléphone lui transmet les mouvements et le niveau de la batterie. Ferme un panneau pour retrouver le visage. Tu peux ouvrir les exercices sans tourner le téléphone.

## Partager sur Pixel

- **Ce qui part :** un lien (YouTube et Vimeo se lancent sur Pixel ; une autre page devient une carte avec son QR code), un texte, une photo, un GIF ou une vidéo. Si tu partages plusieurs photos, seule la première part.
- **Il faut ton Pi :** c'est son écran qui affiche ce que tu partages. Sans Pi relié, la carte le dit (« Relie Pixel à ton Pi pour afficher ça sur son écran ») et son bouton **Relier à mon Pixel** ouvre l'appli sur le QR code.
- **Les vidéos :** 40 Mo au plus, sauf si le réglage `max_mb` de la section `[cast]` de Pixel dit autre chose. Au-delà, la carte le dit avant d'envoyer quoi que ce soit : envoie plutôt le lien de la vidéo, ou une vidéo plus courte. Si tu as monté la limite de Pixel, touche **Envoyer quand même** : l'appli retient ce qu'il a pris, et la limite qu'il annonce quand il refuse un fichier.
- **Si ton Pi ne répond pas,** la carte le dit et propose **Réessayer**. S'il refuse, la carte affiche sa réponse.
- Le fichier est lu directement dans l'appli qui le partage, puis envoyé à Pixel au fur et à mesure. L'appli n'en garde aucune copie.
- L'appli ne lit que ce qu'une autre appli lui confie (une adresse `content://`) : jamais un chemin de fichier (`file://`), ni ses propres fichiers, où est gardé ton code d'accès.
- Une photo que Pixel ne sait pas lire (HEIC, AVIF…), ou une photo JPEG de plus de 4 Mo, part en JPEG de 1920 pixels au plus : l'écran de Pixel fait 800 × 480. Les GIF, WebP et PNG partent tels quels.
- Il faut un Pi qui sait recevoir des partages (`POST /api/cast`, le « cast » de Pixel OS). Sinon, la carte dit de le mettre à jour.

## Les notifications : ce que Pixel reçoit

Cette fonction concerne uniquement la variante compilée avec `PIXEL_NOTIFICATIONS=1`. Elle sert à faire réagir Pixel aux notifications des applis choisies. Dans cette variante, ouvre **Notifications du téléphone** dans le menu.

- **Rien ne se passe tant que tu ne l'as pas activé.** Android demande aussi ton accord une fois (**Accès aux notifications**) : le bouton **Autoriser dans les réglages** y mène.
- **Avec ton Pi relié,** elles partent vers lui, même quand l'appli est fermée, et ses scènes de notification se jouent sur son écran.
- **Sans Pi, rien ne quitte le téléphone.** Le Pixel du téléphone réagit seulement quand l'appli est ouverte et devant toi. Quand tu relies ensuite ton Pi, ce réglage se désactive : les envoyer à ton Pi est un choix à part, que tu fais en le réactivant.
- **Désactivé, c'est vraiment éteint.** L'appli demande alors à Android de ne plus du tout lui donner les notifications, même si l'accès reste autorisé, jusqu'à ce que tu réactives.
- **Seulement les applis que tu coches** dans la liste.
- **Par défaut, juste le nom de l'appli.** Pixel affiche « 📱 Nouveau message WhatsApp ».
- **Le titre, si tu le veux.** C'est souvent l'expéditeur : avec **Envoyer aussi le titre** (sans Pi : **Montrer aussi le titre**), Pixel affiche « 📱 WhatsApp : Maman ».
- **Jamais le texte du message.**
- **Jamais certaines notifications :**
  - les silencieuses ;
  - les permanentes (musique, GPS, téléchargements, services) ;
  - les résumés de groupe ;
  - celles que **Ne pas déranger** cache ;
  - les mises à jour d'une notification déjà envoyée.
- **Pas trop souvent.** Le téléphone en passe au plus une par appli toutes les 20 secondes, et 8 par minute en tout. Ton Pi en accepte 12 par minute.
- **Quand l'appli est fermée :** c'est Android qui fait tourner l'écouteur de notifications. Sur certains téléphones (Xiaomi, Huawei, ou en économie d'énergie), autorise l'appli à tourner en arrière-plan.
- **Le bouton Envoyer une notification de test** montre sur ton Pi une notification de « Pixel pour Android », réglée comme les vraies. Sans Pi, **Essayer sur Pixel** ferme les réglages et la montre au Pixel du téléphone.

Le partage et les notifications marchent appli fermée. L'appli recopie donc l'adresse de ton Pi et ton code d'accès dans un fichier privé, que seule elle peut lire et qui n'est jamais sauvegardé (`no_backup`). Côté Pi, c'est `pixel/telephone.py` (`POST /api/notif`) : il n'accepte que les appareils de la maison avec le code d'accès, comme la page.

## Installer sur le téléphone

1. Sur le téléphone, ouvre `http://pixel.local:8080/pixel.apk`. Dans Chrome sur Android, le lien **Appli Android** sous le clavier de Pixel y mène aussi.
2. Ouvre le fichier téléchargé. Si Play Protect bloque l’installation, conserve la protection et vérifie que tu as la version standard 1.3.1 ou plus récente. [Google explique ce blocage](https://developers.google.com/android/play-protect/warning-dev-guidance#app-blocked).
3. Lance **Pixel** : il est déjà là. Pour le relier à ton Pi, voir plus haut.

Ton Pi sert le fichier `~/.config/pixel/pixel.apk`.

## Mettre Pixel à jour

Android vérifie que la mise à jour porte la même signature que la version installée. En cas de conflit, garde ton installation et demande un APK signé avec la clé d’origine. Une désinstallation effacerait les données locales du téléphone.

## Historique des mises à jour 1.0 à 1.2

**Depuis la 1.1 :** installe le nouvel APK par-dessus, comme plus haut. Rien ne se perd : ton Pi reste relié, et le Pixel du téléphone garde ce qu'il avait. (Il faut qu'il soit signé avec la même clé que ta 1.1. Sinon, Android refuse, comme ci-dessous.)

**Depuis la 1.0 :** l'APK est signé avec une nouvelle clé depuis la 1.1. Android refuse donc de l'installer par-dessus l'ancienne appli : il dit « Application non installée », ou parle d'un conflit.

1. **Une seule fois :** désinstalle l'ancienne appli Pixel (appui long sur son icône, puis **Désinstaller**).
2. Installe le nouvel APK, comme plus haut.
3. Lance Pixel : il vit déjà sur ton téléphone. Pour retrouver ton Pi, ouvre **Menu → Espace parents → Relier à mon Pixel**, et **scanne à nouveau son QR code** : la désinstallation a effacé l'adresse et le code.

Les mises à jour suivantes s'installent par-dessus, sans rien perdre, si elles sont compilées avec la même clé.

## Compiler l'APK

La compilation standard exclut le relais de notifications. Pour les intégrations qui ont besoin de cette fonction, la variable `PIXEL_NOTIFICATIONS=1` sélectionne le code et le manifeste Android correspondants. Les scripts contrôlent les autorisations dans l’APK final avec `scripts/check-apk-permissions.sh`. Le relais peut entraîner un blocage de l’installation hors du Play Store.

Le Pixel du téléphone est la vraie page de Pixel (`pixel-app/web`), réunie en deux fichiers hors ligne : `assets/pixel-local.html` (l'interface « Cartes », `tools/build_cartes_bundle.py`) et `assets/pixel-ancien.html` (l'ancienne, `tools/build_app_bundle.py`). Ils ne sont pas dans git : on les fabrique avec Python 3, depuis le dossier `pixel-mobile`. Les deux scripts de compilation le refont avant chaque APK, pour qu'il ait toujours la page du dépôt :

```bash
npm run bundle:web
```

### Sous Linux

Depuis le dossier `pixel-mobile` :

```bash
bash scripts/build-apk-linux.sh
```

Il faut Java 17 ou plus, Node, Python 3 et un SDK Android dont les licences sont acceptées. Le SDK est dans `~/android-sdk`, ou ailleurs avec `ANDROID_HOME=...`. Le script fabrique les deux pages (`npm run bundle:web`), copie le projet dans `~/pixel-mobile-build`, installe les paquets, génère `android/` (`expo prebuild`), compile, signe, puis dépose `Pixel.apk` ici.

**La clé de signature.** Pour que les mises à jour s'installent par-dessus, signe toujours avec la même clé. Donne-la au script :

```bash
PIXEL_KEYSTORE=~/cles/pixel.jks PIXEL_KEYSTORE_PASS='…' bash scripts/build-apk-linux.sh
```

- `PIXEL_KEY_ALIAS` donne le nom de la clé dans le fichier (par défaut `pixel`).
- Sans `PIXEL_KEYSTORE`, l'APK est signé avec la clé de développement publique.
- Garde le fichier de clé et son mot de passe hors du dépôt, et fais-en une copie : sans eux, la mise à jour suivante demande de désinstaller l'appli.

### Sous Windows

La compilation C++ de React Native dépasse la limite de 260 caractères par chemin, parce que les chemins longs sont désactivés. On compile donc dans Ubuntu (WSL), avec ces deux commandes lancées depuis le dossier `pixel-mobile` :

```bash
wsl -d Ubuntu -- bash scripts/wsl-tools.sh
```

```bash
wsl -d Ubuntu -- bash scripts/build-apk-wsl.sh
```

- `wsl-tools.sh` installe Node 24 et Java 21 dans `~/pixel-tools`, et un dossier SDK Android avec la licence déjà acceptée dans Android Studio. Gradle télécharge le reste du SDK et le NDK.
- `build-apk-wsl.sh` fabrique les deux pages, copie le projet dans `~/pixel-mobile`, installe les paquets, génère `android/` (`expo prebuild`), compile, puis dépose `Pixel.apk` ici.

L'APK de WSL est signé avec la clé de développement de WSL (`~/.android/debug.keystore`).

### Le mettre sur ton Pi

```bash
ssh mopi@pixel.local 'cat > ~/.config/pixel/pixel.apk' < Pixel.apk
```

**En développement** (`npx expo start`), si tu n'as pas encore lancé `npm run bundle:web`, l'appli démarre quand même : le Pixel du téléphone affiche comment le fabriquer, et Metro le rappelle. Une compilation de l'APK, elle, s'arrête avec ce message, pour ne jamais livrer une appli sans Pixel. Si l'appli installée n'arrive pas à sortir la page de l'APK (un téléphone plein, par exemple), elle le dit, avec **Réessayer** et le menu.

## Vérifier

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

```bash
npx expo-doctor
```

Côté Pixel (dossier `pixel-app`) : `node tests/test_local.js` pour le Pixel du téléphone (ses notifications et ses sens de Pixel de poche compris), `node tests/test_poche.js` pour le Pixel de poche dans l'appli, `python3 tests/test_telephone.py` pour les notifications reçues par le Pi.

## Pour les curieux

| Fichier | Rôle |
| --- | --- |
| `App.tsx` | L'écran de départ : le Pixel du téléphone, ou la page du Pi. Le QR code, la page du Pi, le menu et les notifications par-dessus. |
| `src/LocalPixel.tsx` | Le Pixel du téléphone : la page hors ligne, son état rendu avant qu'elle démarre. |
| `src/Linked.tsx` | Pi relié : sa page, le Pixel du téléphone quand il ne répond pas, le bandeau, les nouvelles tentatives. |
| `src/PixelMenu.tsx` | Le menu de l'appli, avec les panneaux de la page affichée. |
| `src/Notifs.tsx` | L'écran des notifications du téléphone. |
| `src/webBridge.ts` | Ce que les deux vues web partagent : leurs réglages, les messages de la page, les fonctions natives branchées. |
| `src/plugs.ts` | Les fonctions natives des deux pages : l'écran allumé, Pixel de poche, les notifications pour le Pixel du téléphone, l'image du Pi, ses panneaux (Caractère, Nourrir, Exos) pour le menu. |
| `src/landscape.ts` | Le bouton Menu et la navigation de l’ancienne page, sur le téléphone et sur un Pi pas encore mis à jour. Pour tester, lance `node tests/landscape.web.cjs` avec Chromium et Playwright. |
| `src/BusLive.tsx`, `src/prim.ts`, `src/busDirect.ts` | Le bus en direct : la clé, l'arrêt et la ligne ; les demandes à Île-de-France Mobilités ; la lecture des réponses, et quel vrai bus est « celui de 7 h 25 ». |
| `src/plein.ts` | La page qui va jusqu'aux bords de l'écran : l'appli lui dit ce que prennent la caméra et les coins (`Cadre.bords`, `src/webBridge.ts`). |
| `src/poche.ts` | Pixel de poche : l'accéléromètre et la batterie pour la page, le plein écran. |
| `src/back.ts` | Le bouton retour : ce qui est au-dessus le prend. |
| `src/localStore.ts` | Ce que l'appli garde pour le Pixel du téléphone. |
| `src/theme.ts` | Les couleurs de Pixel. |
| `modules/pixel-native/` | Le module Kotlin gère le partage. Le dossier `android/src/notifications` regroupe le relais facultatif et son manifeste. |
| `metro.config.js` | Le fichier `.html` comme ressource ; la page d'attente quand il manque. |
| `scripts/` | Les compilations de l'APK (Linux, WSL). |

**Les fonctions natives se branchent une seule fois** (`src/plugs.ts`), et marchent sur les deux pages : la page de ton Pi et le Pixel du téléphone. Chacune reçoit les messages de la page affichée (`window.ReactNativeWebView.postMessage`), peut lancer un script avant les siens, ou lui en envoyer un, et sait quand la page se charge, est prête ou s'en va. Ainsi, Pixel de poche (`{poche: true}` de `web/poche.js`), l'écran allumé (`{mode: 'pixel'}`) et l'image du Pi n'ont rien à savoir de la page qui les demande. Les notifications du téléphone, sans Pi : l'écouteur natif les passe à l'appli (`onNotif`) seulement si elle les écoute, et l'appli les donne à la page (`PixelLocal.notif`, dans `pixel-app/web/local.js`), qui les affiche comme ton Pi.

**Comment la page est chargée.** `expo-asset` copie `pixel-local.html` de l'APK vers le cache de l'appli, et la vue web l'ouvre là, comme une page `file://` (`allowFileAccess`). Le guide de `react-native-webview` charge les pages locales d'Android en `file://` (`file:///android_asset/…`). Mais mettre un fichier dans `android/` demande une configuration native, alors que `android/` est regénéré à chaque `expo prebuild`. `expo-asset` fait la même chose depuis les ressources de Metro, sans rien de natif. L'autre voie, `source={{ html, baseUrl }}`, ferait passer 2,6 Mo de texte par React Native à chaque affichage. Le `localStorage` d'une page `file://` est gardé par la vue web dans les données de l'appli. Toutes les pages `file://` ont la même origine : une nouvelle version du fichier, dans un autre nom du cache, garde donc le même `localStorage`.

**Comment son état est gardé.** La page envoie son état à l'appli (`{local_save: …}`). L'appli l'écrit dans un fichier JSON du dossier documents (`expo-file-system`, `Paths.document` : « à l'abri d'une suppression par le système », dit sa doc). Ce n'est pas `SecureStore` : il chiffre de petites valeurs, et certaines versions d'iOS refusaient celles de plus de 2048 octets. Les tailles sont vérifiées : 256 Ko pour son état, 512 Ko pour l'image du Pi. De l'image du Pi, l'appli ne garde que ce que le Pixel du téléphone reprend (son apparence, deux réglages, la ville, l'état de ses fonctions) : pas l'adresse avec le code d'accès, ni le QR code, l'agenda ou les pièces. Au démarrage suivant, l'appli rend l'état à la page avant ses scripts (`injectedJavaScriptBeforeContentLoaded`, dans `window.PIXEL_LOCAL_STATE`), avec l'image du Pi. La doc de `react-native-webview` prévient que sous Android ce n'est « pas fiable à 100 % » : l'appli le redonne donc une fois la page chargée. `pixel-app/web/local.js` garde le plus récent de ce qu'il a : le `localStorage`, la copie de l'appli, l'image du Pi. « Récent » veut dire ce que tu as fait en dernier sur le téléphone, ou l'heure de l'image du Pi : la météo du jour ou le minuteur qui sonne ne rendent pas le téléphone plus récent que le Pi.

**Seulement la page attendue.** L'appli n'écoute que les messages de la page qu'elle a ouverte : la même adresse que ton Pi (ou le fichier du Pixel du téléphone). Si un lien mène la vue web ailleurs, cette page ne peut ni se faire passer pour Pixel, ni écrire l'image du Pi.

**La carte de partage, sans Pi.** Son bouton **Relier à mon Pixel** ouvre l'appli par son propre écran (une intention adressée à l'appli elle-même, `pixel://relier`, lue par `Linking` de React Native) : aucune autre appli n'est sollicitée, et l'appli ne déclare aucun schéma d'adresse. L'intention porte son heure (`?at=…`) et l'appli ne la suit qu'une fois : quand Android recrée l'appli depuis les applis récentes, il lui redonne sa première intention, et l'écran du QR code ne revient donc pas à chaque démarrage.

**Le bouton retour.** Une seule règle pour toute l'appli (`src/back.ts`) : c'est ce qui est au-dessus qui le prend, l'écran du QR code, puis les notifications, puis le menu, puis la page. Dans la page, un panneau ouvert passe avant : la page dit à l'appli s'il y en a un (`{sheet}`, `pixel-app/web/app.js`), et le bouton le ferme (`PixelSheet.close()`, `src/plugs.ts`). Une page de Pi plus ancienne ne dit rien : le bouton fait ce qu'il faisait. React Native, lui, donne le bouton au dernier arrivé : sans cette règle, une page qui change sous le menu (le Pi qui ne répond plus, ou qui revient) lui volerait le bouton.

**Les fonctions natives et le chargement.** Sous Android, `react-native-webview` 14.0.1 signale le début d'un chargement (`onLoadStart`) à chaque changement de l'historique, même dans la même page : `history.replaceState` (la page du Pi retire `?t=` de son adresse) aussi, et parfois après ses premiers messages. Les fonctions natives ne repartent donc de zéro que pour un nouveau document, ou une nouvelle vue web.
