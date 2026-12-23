# Pixel : l'appli

L'appli qui tourne sur le Raspberry Pi 4 de Pixel. Elle affiche le visage et les menus sur l'écran de Pixel, et pilote les 15 touches du Stream Deck. La même appli s'ouvre aussi sur ton téléphone ou ton ordinateur, où tu peux taper au clavier. Elle a six thèmes : Rétro, Moderne, Manga, Néon, Croquis et LCD. Le visage de Pixel vient de ton pack de 52 animations, plus 23 ajoutées depuis, et il est vivant : il cligne des yeux, regarde autour de lui et suit ton doigt. Avec les pièces gagnées ensemble, tu lui achètes des accessoires dans sa boutique.

![Les écrans de Pixel](preview.png)

## « Cartes », sa nouvelle interface

L'écran du Pi, le téléphone et l'appli Android s'ouvrent sur **« Cartes »** : Pixel en 3D et ses cartes, une par écran. À l'accueil, il n'y a que lui, l'heure et la météo.

| Carte | Ce qu'on y fait |
| --- | --- |
| **École** | Le prochain cours, les devoirs à cocher, et le bus. Tout vient de l'agenda de l'appli Android ; sans elle, l'écran dit comment l'ajouter |
| **Exos** | Une série de 5 questions de maths, avec un indice et la correction (le même jeu et les mêmes scores que [Les exos de maths](#les-exos-de-maths)) |
| **Mon Pixel** | Le nourrir, changer son skin et ses habits, ouvrir le cadeau du jour |
| **Jeux** | Cache-cache, Chifoumi, Étoiles et Simon. Ils rapportent 30 pièces par jour au plus |
| **Parler** | Le micro sur le Pi, le clavier au téléphone, et des phrases toutes prêtes |
| **Lumières** | Toucher une pièce l'allume, glisser règle sa lumière ; les ambiances de ton pont Hue |
| **Minuteur** | Il continue quand on quitte l'écran, et se voit pareil au téléphone |

**Pour les ouvrir sur le Pi**, touche le bouton en haut à droite : toutes ses cartes s'étalent, la plus utile devant. **Sur le téléphone**, il les tient dans ses mains : la carte du dessus s'ouvre, une autre passe devant. **Retour** ramène là d'où tu viens.

La roue en haut du menu ouvre **Réglages** : lumière, son, six thèmes de couleurs, Wi-Fi, le QR code du téléphone, éteindre. Toucher la météo de l'accueil montre les prochaines heures et les 4 jours.

- **Personne ne touche l'écran du Pi ?** Les cartes s'en vont. Le jour, Pixel rentre dans son vieil écran vert et s'y occupe tout seul : il joue au Pong, jongle, se promène, fait la sieste ; à côté, l'heure, et ton bus ou le minuteur s'il y en a un. Le soir, il est dehors, devant la lune, avec le vrai temps qu'il fait chez toi : étoiles, nuages, pluie ou neige. Un toucher le réveille, au milieu, et rien d'autre.
- **Au bon moment.** La carte du dessus change avec l'heure : École le matin, Exos l'après-midi, Lumières le soir. Dix minutes avant ton bus, Pixel prend tout l'écran. Le soir, il s'endort et l'écran baisse ; le matin, on arrête le réveil en lui tapant dans la main.
- **La nuit, l'écran du Pi s'éteint pour de vrai.** À partir de 21 h, après 10 minutes sans personne, Pixel s'endort et la lumière de l'écran se coupe. Elle revient 10 minutes avant le réveil du matin (sinon à son heure de lever). Elle revient aussi quand on touche l'écran (ce toucher ne presse rien), avec une touche du Stream Deck, quand le réveil sonne, quand un autre écran s'ouvre, ou tant qu'un minuteur tourne, qu'on lui parle ou qu'une photo ou une vidéo est montrée. **Écran noir**, dans Réglages, coupe la même lumière. Rien ne change sur le téléphone.
- **Ses pièces** achètent des skins (60 à 100), des habits (40 à 300) et des thèmes (120 à 200). Les exos, les repas, les jeux, le minuteur et le cadeau du jour en rapportent. Le Pi les garde dans `boutique.json` et `cartes.json`, et tous les appareils se suivent.
- **Son clavier** (le Stream Deck) a une touche par carte, et une touche **Veille** : voir [Le Stream Deck](#le-stream-deck).
- **Une photo, une vidéo, un écran partagé ou Codex** s'affichent toujours, avec l'interface d'avant, qui se referme quand c'est fini.
- **Sur un Pi 4**, la page n'attend rien d'Internet et rien ne se compile. Seules les propriétés que la puce graphique anime bougent. Pixel se dessine moins souvent quand il est calme, et `web/cartes/allure.js` allège son dessin si le Pi peine : ajoute `&allure=1` à l'adresse pour voir ce qu'il mesure.

**L'interface d'avant** est à l'adresse `/ancien` et s'ouvre aussi avec **Réglages → L'ancien Pixel**. Pour la remettre partout, écris `interface = "ancienne"` dans la partie `[ui]` de `config.toml`, puis redémarre Pixel. C'est elle que décrivent les parties suivantes ; le serveur, lui, est le même pour les deux. Les fichiers de la nouvelle : [`web/cartes/README.md`](web/cartes/README.md).

## Ce qu'elle fait

| Écran | Contenu |
| --- | --- |
| **Visage** | Pixel joue ses 75 animations (les 52 de ton pack et 23 nouvelles) : il respire, cligne des yeux, regarde autour de lui, change d'humeur, danse ou chante quand tu le demandes. Il s'endort après 10 minutes sans rien. Sur l'écran du Pi, à droite : **Réglages**, **Agenda**, le **micro** et l'assiette pour le nourrir. |
| **Lumières** | Tes pièces Philips Hue : allumer, éteindre, régler la luminosité, lancer une scène. |
| **Claude** | Tu écris, Claude répond à l'écran. Il peut aussi agir : régler les lampes, lancer le minuteur, lire la météo et l'agenda, changer d'écran ou de thème, lancer Codex. |
| **Codex** | Lance une tâche de code et affiche son journal en direct. Une notification apparaît sur les autres écrans quand c'est fini. |
| **Météo** | Météo du jour et des 4 jours suivants (Open-Meteo, gratuit, sans compte). |
| **Minuteur** | Séances de concentration de 25 minutes et pauses café. |
| **Agenda** | Aujourd'hui et demain, depuis Google Agenda (donc aussi l'agenda Samsung relié à ton compte Google), iCloud, Outlook… ou un fichier .ics importé. Plusieurs agendas à la fois. |
| **Système** | Température, processeur, mémoire, Wi-Fi (son réseau ; touche la ligne pour en changer, voir « Le Wi-Fi ») et luminosité de l'écran. |
| **Réglages** | Un QR code pour ouvrir l'appli sur ton téléphone, l'association du pont Hue et l'état de chaque service. |
| **Veille** | Un champ d'étoiles avec Pixel qui dort. Le Stream Deck s'éteint, et n'importe quelle touche réveille Pixel. |

## Les thèmes

**Pour le moment, Pixel n'a que le thème Rétro.** Les 5 autres sont toujours là, mais rien ne les propose : ni Réglages, ni le Stream Deck, ni les commandes, ni Claude. Sur Réglages, le Stream Deck montre alors *Effet CRT* à la place des touches de thème. Pixel ne charge que la police du Rétro, ce qui allège aussi son démarrage.

Pour les retrouver, mets dans `config.toml`, partie `[ui]`, puis redémarre Pixel :

```toml
themes = ["retro", "moderne", "manga", "neon", "croquis", "lcd"]
```

Tu peux aussi n'en garder que quelques-uns, par exemple `themes = ["retro", "lcd"]`. Dans Pixel Lab, le bouton **Voir les 6 thèmes** les montre quand même.

| Thème | Style |
| --- | --- |
| **Rétro** | Écran vert de vieux PC, visage en gros pixels, lignes de balayage. Il démarre comme un vieux PC, avec un BIOS. |
| **Moderne** | Fond bleu nuit, grands yeux lumineux et arrondis qui flottent, rebondissent et clignent en douceur. Les messages de Claude sont dans des bulles. |
| **Manga** | Page de manga : grands yeux brillants avec reflets, joues rosées, trame de points. Il a aussi des effets de manga : traits de vitesse quand il est surpris, bulle au nez quand il dort, étoile quand il fait un clin d'œil. |
| **Néon** | Nuit synthwave : grille rose qui défile vers toi, montagnes, coucher de soleil rayé en veille. Le visage est fait de tubes néon qui s'allument en grésillant. |
| **Croquis** | Dessin au crayon sur une page de cahier à lignes. Les traits tremblent un peu, comme un dessin animé fait main. Surligneur jaune et stylo rouge. |
| **LCD** | Écran de console de poche : quatre tons de vert, grille de points, pixels qui font une petite ombre. Pixel y devient une petite créature avec une antenne. |

**Pour changer de thème** (quand il y en a plusieurs) :
- sur l'écran **Réglages**, touche un thème ;
- avec les touches **Thème −** et **Thème +** du Stream Deck, sur Réglages ;
- en tapant `thème néon`, `thème croquis`, `thème suivant`… ;
- en demandant à Claude « mets le thème néon ».

Le choix est gardé au redémarrage. Les touches du Stream Deck et de l'appli sur téléphone changent de couleurs et de police avec le thème.

## Les animations : les 52 du pack et 23 nouvelles

Le visage de Pixel vient de **ton pack** « Pixel OS — 3 thèmes, 52 animations » (version 2.1) : 34 expressions, activités et états, et 18 animations d'attente. Le pack est copié dans `web/pack52/`. Dans `pixel.js` et `pixel-themes.js`, les noms de deux variables ont changé (`Pixel52` et `Pixel52Themes`), pour ne pas gêner ceux de Pixel OS, et le moteur dit maintenant où est sa tête (pour ses accessoires). `animations.json` garde les animations, sans les liens vers les GIF et les sprites, qui ne sont pas copiés. Les dessins et le moteur des 52 animations sont les tiens.

**23 animations ajoutées.** Elles sont écrites dans le moteur du pack, à la suite des 52 (repère « added in Pixel OS » dans `pixel52.js` et `pixel52-themes.js`), et dessinées dans les 6 thèmes comme les autres. Le pack compte donc maintenant 75 animations, dont 21 d'attente.

| Pour | Nouvelles animations |
| --- | --- |
| Ses repas | Miam (il mâche), Beurk, Repu, Petit creux |
| Les exos | Compte sur ses doigts, Concentré, En feu ! |
| Le minuteur | Compte à rebours, Ding !, Pause café |
| La musique et les vidéos | Casque sur les oreilles, Pop-corn |
| La météo | Frissonne, Trop chaud, Coup de vent, Orage |
| Ses émotions | Jaloux, Gêné, Soulagé, Impatient |
| L'attente | Il fredonne, Un œil sur l'heure, La bulle |

Où tu les vois :
- **à table :** il mâche pour de vrai, fait « beurk » devant ce qu'il n'aime pas, souffle quand il est repu, et son ventre gargouille quand il a un creux ;
- **pendant les exos :** concentré au deuxième essai, soulagé quand tu te rattrapes, en feu après une belle série, et il compte sur ses doigts quand tu réfléchis longtemps ;
- **selon le temps :** il frissonne sous la neige, fond quand le Pi chauffe ou en plein été, sursaute à l'éclair ;
- **dans onze nouveaux moments** (`web/scenes/moments.js`) : le casque sur les oreilles, la pause café, la séance de cinéma, l'heure tourne, brrr, trop chaud, la bourrasque, un éclair ; et quand tu le touches : tout gêné, il trépigne, un peu jaloux ;
- **quand rien ne se passe :** il fredonne, jette un œil à l'heure ou regarde monter une bulle.

Elles se jouent aussi à la demande, comme les autres : `anim pause café`, `anim en feu`, la touche **Anim +**, ou Claude.

![Le catalogue de ton pack, en Rétro](web/pack52/Catalogue_Pixel.png)

Pixel les dessine dans ses 6 thèmes :
- **Rétro** reprend les pixels de ton pack, aux couleurs de l'écran vert ;
- **Moderne** et **Manga** reprennent son dessin Moderne et Manga ;
- **Néon** reprend le Moderne, avec un halo de néon ;
- **Croquis** reprend le Manga, au crayon sur la page ;
- **LCD** reprend les pixels en quatre verts, dans la tête de la petite créature.

Le visage tient dans un cadre 16:9 entre le haut de l'écran et la ligne du bas. D'une animation à l'autre, la pose glisse en douceur. En Rétro et en LCD, ce sont les pixels qui se mélangent.

![Douze animations dans les 6 thèmes](preview-pack52.png)

**Quand rien ne se passe**, Pixel enchaîne les 21 animations d'attente (les 18 du pack et 3 nouvelles), une boucle chacune. Il les tire au sort : les plus discrètes reviennent plus souvent, et jamais deux fois la même de suite. Avant de s'endormir, il pique du nez (Micro-sieste), puis il fait dodo et rêve.

**Chaque humeur a son animation :**

| Humeur | Animation |
| --- | --- |
| Neutre | les animations d'attente |
| Content, Surpris, Amoureux, Réfléchit, Triste, Confus, Fier | les animations du même nom |
| Clin d'œil | Clin d'œil |
| Endormi | Dodo et Rêve |
| Écoute | À l'écoute |
| Fâché | En colère |
| Excité | Émerveillé |
| Malade | À plat |
| Bâille | Bâillement |

**Ce qui se passe autour de lui :**
- une notification fait arriver une enveloppe ;
- Codex au travail : il tape sur son clavier ; réussi : Bravo ! ; en échec : Oups… ;
- Claude réfléchit : Réfléchit ; Claude répond : Bavarde ;
- au réveil et à la fin du démarrage : Réveil.

**Le toucher :** sous ton doigt, le visage s'écrase un peu, puis rebondit. Pour le reste, Pixel a sa personnalité : voir la partie suivante.

**Pour en jouer une :**
- tape `anim danse`, `animation fou rire`, `anim clin d'oeil`… (le nom, avec ou sans accents) ;
- ou simplement `danse`, `chante`, `coucou`, `bisou` ;
- `animations` affiche la liste ;
- sur le Stream Deck, écran Visage : la touche **Anim +** les passe en revue ;
- demande à Claude « fais-moi une petite danse ».

Elle se joue une ou deux fois, puis Pixel revient à son humeur. Ça marche dans les 6 thèmes. Sur l'écran Claude, la petite tête réfléchit, parle et écoute avec les mêmes animations.

**Un seul visage, et il est vivant.** Avant, il fallait choisir entre le visage du pack et l'ancien « visage vivant ». Les deux n'en font plus qu'un : le pack joue toutes ses animations, et le visage vivant lui donne sa vie.
- **Ses yeux :** il cligne des yeux quand il veut, parfois deux fois de suite, et non plus au même moment de chaque animation. Entre deux coups d'œil, il regarde autour de lui.
- **Ton doigt :** quand tu touches l'écran, ses yeux suivent ton doigt. Sous ton doigt, il s'écrase un peu, puis rebondit.
- **Avec les animations :** quand une animation dirige son regard (il lève les yeux, regarde de côté, suit une luciole), c'est elle qui compte. Ton doigt passe quand même avant. Quand ses yeux sont fermés, plissés de rire, en cœur ou en étoile, ils ne bougent pas.
- **Partout :** dans les 6 thèmes, en pixels comme en dessin. Le choix a disparu de Réglages et du Stream Deck. Si tu tapes `visage vivant` ou `visage pack`, Pixel rappelle qu'il n'a plus qu'un visage.

## Sa personnalité

Pixel réagit à ce que tu lui fais, s'en souvient un moment, et vit sa vie quand personne ne le regarde. Ses expressions viennent de tes 52 animations. Pixel bouge en entier sur l'écran : il nage, part se promener, se cache ou boude dans un coin. Autour de lui : des cœurs, des larmes, des bulles, une mouche… Et il parle dans une bulle. Ça marche dans les 6 thèmes. En Rétro et en LCD, tout est dessiné en gros pixels, comme son visage.

![Neuf moments de sa personnalité dans les 6 thèmes](preview-personnalite.png)

**Quand tu le touches**, ça dépend de l'endroit :

| Où | Ce qu'il fait |
| --- | --- |
| un œil | « Aïe, mon œil ! », et une petite larme |
| le haut de la tête | « Bonk ! » : il s'écrase, des étoiles tournent |
| la bouche | il rit : « Ça chatouille ! » |
| un côté | il glisse plus loin : « Hé, pousse pas ! », puis revient |
| à côté de lui | il se penche vers ton doigt : « Y a quoi, là ? » |
| ailleurs sur le visage | au hasard : coucou, youpi, pirouette, timide, bisou, « J'ai une idée… non, rien » |
| deux tapes très vite | une pirouette |

**Quand tu l'embêtes**, il s'énerve petit à petit : d'abord « Hé ho ! », « Pfff… » ; puis il esquive ton doigt (« Raté ! ») ou se met en colère, avec de la vapeur et une veine sur le front. Une dizaine de tapes de suite, et **il boude** : il part dans un coin, de dos, avec un panneau « NE PAS DÉRANGER ». Si tu insistes, il répond sans te regarder (« Pfff. », « Je boude. ») et ça dure plus longtemps. Il pardonne au bout d'une demi-minute, ou avec deux câlins : « Bon… je te pardonne. » Sa colère retombe en une minute environ.

**Les câlins** (caresse le visage d'un côté à l'autre) : des cœurs et un « Ronron… ». Ils le calment quand il est agacé. Beaucoup de câlins de suite, et il s'endort.

**Quand tu reviens** après un moment sans le toucher :
- après 20 minutes : « Ah, te revoilà ! » ;
- après 2 heures : il est triste (« Tu m'as manqué… »), puis il saute de joie ;
- le matin, après la nuit : « Bonjour ! Prêt pour la journée ? » ; le soir : « Bonsoir ! » ;
- réveillé de sa sieste : « Hein ? Je dormais pas ! » ;
- le 24 et le 25 décembre, le premier bonjour de la journée est « Joyeux Noël ! » ; le 1er janvier, « Bonne année 2027 ! ».

Il s'en souvient même si Pixel a redémarré.

**Quand personne ne le regarde**, toutes les 1 à 2 minutes et demie, il fait un des 24 moments de vie, jamais deux fois le même de suite :
- **Le poisson :** il nage en rond en faisant des bulles.
- **La balade :** il sort de l'écran d'un côté et revient de l'autre.
- **Coucou caché :** il se cache en bas, ressort les yeux, puis « Bouh ! ».
- **L'économiseur d'écran :** il rebondit sur les bords comme le vieux logo DVD, jusqu'à toucher le coin : « LE COIN !!! ».
- **La toupie :** il tourne, puis il a la tête qui tourne.
- **La mouche :** il la suit, elle se pose sur sa tête, il éternue.
- **Le hoquet, l'éternuement, il sifflote, la danse en cachette :** si tu le surprends en train de danser, il répond « Euh… t'as rien vu ! ».
- **Toc toc :** il tape à la vitre de l'écran, de l'intérieur.
- **L'ennui, la sieste, le grand étirement, la rêverie, la méditation, la joie, la gym, « Psst ! » :** des petits moments calmes.
- **Selon le moment :** sous la pluie, il a un petit nuage au-dessus de la tête. Au soleil, il bronze. À l'heure des repas, il pense à une pizza. En décembre, il regarde tomber la neige et compte les dodos avant Noël. La nuit, il ne fait que des moments calmes et bâille.

Ils ne passent pas quand quelque chose d'autre a besoin de son visage : une humeur, une animation, Claude, Codex, un bandeau, ou juste avant qu'il s'endorme.

**Autour de lui :**
- quand tu éteins toutes les lumières, il a peur du noir : « Qui a éteint ?! » ;
- quand tu les rallumes : « Ah, la lumière ! » ;
- à chaque heure pile, dans la journée, il fait le coucou de l'heure : « Coucou ! Il est 15 h. » ;
- 10 minutes avant un rendez-vous de ton agenda, une petite horloge sonne à côté de lui : « Hé ! Dans 10 min… Réunion d'équipe ! ». Peu après la fin, il demande : « Ça s'est bien passé ? » ;
- quand le Pi dépasse 70 °C, il a chaud : il transpire, et de l'air chaud monte autour de sa tête. Il le redit toutes les 15 minutes tant que le Pi ne refroidit pas ;
- quand le Wi-Fi tombe : « Hé, le Wi-Fi est parti ! ». Quand il revient : « Ouf, je capte à nouveau ! » ;
- en hiver, il met un bonnet et une écharpe, et du 20 au 26 décembre son bonnet de Père Noël (voir « Son look »).

**Pour en voir un :**
- tape `fais le poisson`, `fais la sieste`, `joue la toupie`, `fais l'économiseur d'écran`… ;
- `scènes` affiche la liste ;
- dans Pixel Lab, le panneau **Personnalité** joue chaque moment, l'embête, lui fait un câlin et simule ton retour après 30 min, 3 h ou une nuit ;
- demande à Claude « fais le poisson ! ».

Chaque écran a son propre Pixel : ton téléphone et l'écran de Pixel réagissent chacun à leur toucher. Une scène demandée par une commande ou par Claude passe sur tous les écrans.

**Sa voix :** sur l'écran du Pi, Pixel fait des bips de petit robot :
- une petite musique par scène (des bulles pour le poisson, Jingle Bells pour la neige, une alarme pour un rendez-vous) ;
- un babillage quand il parle.

Les sons sont fabriqués par la page, sans fichier. Branche un petit haut-parleur sur la prise casque du Pi. Le volume se règle dans le menu rapide (ligne SON). Ton téléphone reste muet.

**Le menu rapide :** sur l'écran du Pi, glisse vers le bas. Il contient :
- le thème (s'il y en a plusieurs), la luminosité et le son ;
- **Téléphone**, qui affiche le QR code en grand pour ouvrir l'appli ;
- **Wi-Fi**, pour choisir son réseau (voir « Le Wi-Fi ») ;
- **Poisson** ;
- **Redémarrer** et **Éteindre**, qui demandent une deuxième touche pour confirmer.

Glisse vers le haut pour le fermer.

**Installer l'appli sur ton téléphone :** sur l'écran du Pi, glisse vers la gauche sur son visage. Le QR code arrive en grand. Glisse vers la droite pour revenir.

## Les humeurs

Tous les thèmes dessinent les 15 humeurs : chaque humeur joue son animation du pack (voir plus haut), et il passe de l'une à l'autre en douceur (en Rétro et en LCD, les pixels se mélangent).

| Humeur | Quand |
| --- | --- |
| Neutre | Par défaut : il cligne des yeux (parfois deux fois), regarde autour de lui, suit ton doigt. |
| Content | Quand tu le touches, quand Codex réussit. |
| Surpris | Notification, fin du minuteur, réveil en sursaut. |
| Amoureux | Quand tu lui dis merci, ou quand tu le caresses du doigt. |
| Clin d'œil | Après une blague. |
| Endormi | Après un moment sans rien faire. |
| Réfléchit | Pendant que Claude prépare sa réponse. |
| Écoute | Pendant que tu écris à Claude. |
| Triste | Quand quelque chose rate, par exemple Claude injoignable. |
| Fâché | Quand tu le tapotes trop vite. |
| Confus | Quand il n'a pas compris. |
| Excité | Des étoiles plein les yeux : une super nouvelle. |
| Fier | Lunettes de soleil : il a réussi un truc. |
| Malade | Quand le Raspberry Pi chauffe trop (plus de 80 °C). |
| Bâille | Quand il s'ennuie, juste avant de s'endormir. |

**Le toucher :** sous ton doigt, le visage s'écrase un peu, puis rebondit quand tu le lâches. Ses yeux suivent ton doigt. Tapote-le cinq fois de suite : il se fâche. Caresse-le d'un côté à l'autre : il tombe amoureux.

Tape `humeur triste`, `humeur fier`… pour en voir une. Sur le Stream Deck, la touche **Humeur +** de l'écran Visage les passe toutes en revue.

![Les écrans dans les 6 thèmes](preview-themes-screens.png)

## Taper au clavier

Il y a trois façons d'écrire :

- **Sur ton ordinateur :** ouvre l'appli et tape directement, ça écrit dans la barre `C:\PIXEL>`. Les flèches ← et → changent d'écran.
- **Sur ton téléphone :** touche la barre `C:\PIXEL>`, le clavier du téléphone s'ouvre.
- **Sur Pixel lui-même :** touche la barre, ou la touche **Clavier** du Stream Deck. Un clavier AZERTY s'affiche sur l'écran tactile : **⇧** une fois pour une majuscule, deux fois de suite pour en taper plusieurs (**⇪**, encore **⇧** pour arrêter) ; **123** pour les chiffres, puis **#+=** pour les autres signes (`[ ] { } < > = * $ ^ _ \ | ~`…). Un clavier Bluetooth marche aussi : le Pi 4 a le Bluetooth, donc il n'ajoute pas de câble.

Ce que tu tapes est d'abord lu comme une commande. Si ce n'en est pas une, ça part à Claude.

| Tu tapes | Ça fait |
| --- | --- |
| `salon 40` | met le salon à 40 % |
| `allume bureau`, `éteins cuisine`, `chambre off` | allume ou éteint une pièce |
| `éteins tout`, `allume tout` | toutes les pièces |
| `scène film` | lance une scène Hue |
| `minuteur 10`, `pause` | lance un minuteur de 10 minutes, le met en pause |
| `codex corrige le test qui échoue` | lance une tâche Codex |
| `météo`, `agenda`, `système`… | ouvre cet écran |
| `humeur content`, `humeur triste`, `humeur fâché`… | change l'humeur du visage |
| `thème néon`, `thème croquis`, `thème lcd`, `thème rétro`… | change le style de l'écran |
| `thème suivant`, `thème précédent` | passe au thème d'après, ou d'avant |
| `anim danse`, `animation fou rire`, `danse`, `coucou`… | joue une des 75 animations |
| `animations` | affiche la liste des animations |
| `fais le poisson`, `fais la sieste`, `joue la toupie`… | un de ses moments de vie (voir « Sa personnalité ») |
| `scènes` | affiche ses moments de vie |
| `mets ton chapeau`, `enlève tout`, `yeux de chat`, `joues roses`, `look normal` | change son look (voir « Son look ») |
| `boutique`, `mes pièces`, `cadeau` | ses pièces et ses accessoires ; le cadeau du jour (voir « La boutique ») |
| `achète le monocle`, `mets les lunettes cœur` | lui achète un accessoire, le lui met (voir « La boutique ») |
| `caste À table !`, `caste https://youtu.be/…` | affiche un texte ou un lien sur l'écran (voir « Caster sur Pixel ») |
| `stop`, `stop cast` | arrête ce qui est casté |
| `code tv` | montre le code TV de l'appli YouTube (si le cast YouTube est activé) |
| `aide` | affiche la liste des commandes |
| n'importe quoi d'autre | c'est envoyé à Claude, par exemple « baisse un peu les lumières, je regarde un film » |

## Le Stream Deck

C'est le clavier de Pixel. Avec « Cartes » :

- **Rangées 1 et 2 :** l'accueil et ses neuf cartes, avec leurs dessins et leurs couleurs, dans le thème choisi. La carte ouverte a un cadre.
- **Rangée 3 :** quatre actions sur la carte ouverte (*Danse* ou *Câlin* à l'accueil, *Tout éteindre* sur Lumières, *+5 min* sur Minuteur, *Micro* sur Parler…), puis **Veille**, toujours en bas à droite.
- **En veille, il s'éteint complètement.** C'est pareil avec **Écran noir** et quand Pixel s'endort tout seul le soir. N'importe quelle touche réveille Pixel, sans rien ouvrir d'autre, et rallume l'écran s'il s'est éteint la nuit. Quand le réveil sonne, ses deux touches se rallument.

Les dessins et les couleurs viennent de `web/cartes` : après un changement de thème ou d'icône, lance `node tools/touches.js`.

Avec l'interface d'avant (`interface = "ancienne"`) :

- **Rangées 1 et 2 :** les 10 écrans.
- **Rangée 3 (en couleur) :** des actions qui changent selon l'écran. Par exemple : humeurs, *Anim +* et *Humeur +* sur Visage, scènes sur Lumières, *Pause café* sur Minuteur, *Clavier* sur Claude, *Thème −* et *Thème +* sur Réglages.
- **Dessin des touches :** aux couleurs et avec la police du thème. L'écran ouvert est mis en valeur.

## Le Wi-Fi

Pixel choisit son Wi-Fi depuis son propre écran, sans clavier branché ni passer par le bureau du Pi.

- **Pour l'ouvrir :** dans le menu rapide (glisse vers le bas), touche **Wi-Fi**. Ou, sur l'écran **Système**, touche la ligne Wi-Fi.
- **Quand il n'a plus de réseau** depuis 20 secondes, « Pas de Wi-Fi · touche ici » s'affiche en haut de son visage : touche-le.
- L'écran montre le réseau où il est, puis ceux autour de lui, les plus forts d'abord (5 par page, **<** et **>** pour les autres). Un cadenas : il faut un mot de passe. **Enregistré** : Pixel le connaît déjà.
- **Touche ton réseau.** S'il le connaît, ou si le réseau est ouvert, il s'y connecte tout de suite. Sinon, tape le mot de passe avec le clavier de l'écran (voir « Taper au clavier » : les majuscules comptent), puis **↵**. Depuis ton téléphone, c'est la barre de commande, en champ masqué.
- Pixel essaie (jusqu'à 40 secondes), puis dit s'il est connecté. Mot de passe refusé : **Retaper**. Un mot de passe refusé n'est jamais gardé : au démarrage suivant, Pixel reprend le réseau qui marchait.
- Pas pris en charge : les réseaux d'entreprise (identifiant et mot de passe) et le vieux WEP. Les réseaux cachés n'apparaissent pas.

**Avec le téléphone, même quand Pixel n'est sur aucun réseau :** il crée son propre Wi-Fi, « Pixel-XXXX », et affiche un code à scanner.

- **Il s'ouvre tout seul** après 45 secondes sans réseau (3 minutes si un réseau qu'il connaît est à portée). Ou touche **Réglages**, **Wi-Fi**, **Avec l'appli**.
- **Scanne le code avec l'appli Pixel**, ou pose le téléphone sur le tag NFC (voir « Un tag NFC sur Pixel ») : l'appli rejoint ce Wi-Fi toute seule et montre les réseaux autour de Pixel. Sans l'appli, scanne le code avec l'appareil photo, puis ouvre `http://10.42.0.1:8080/nfc`.
- **Choisis ton réseau et tape son mot de passe.** Le petit Wi-Fi se coupe, Pixel rejoint le tien, et son écran dit s'il est connecté. Mot de passe refusé : son Wi-Fi revient, réessaie.
- Le Pi n'a qu'une antenne : tant que ce Wi-Fi est ouvert, Pixel ne peut pas retrouver le tien. Si aucun téléphone ne vient, il le ferme au bout de 3 minutes, cherche pendant une minute, puis recommence. Le nom et le mot de passe de ce Wi-Fi sont faits une fois, dans `~/.config/pixel/borne.json` (lisible par toi seul). Depuis ce Wi-Fi, on ne règle que le Wi-Fi : ni la clé API, ni le code d'accès. `borne = false` dans `[wifi]` : il ne s'ouvre plus tout seul.

**Ce qu'il faut sur le Pi :** NetworkManager (Raspberry Pi OS Bookworm et après) et la règle `deploy/50-pixel-wifi.rules`, que `deploy/install.sh` copie dans `/etc/polkit-1/rules.d/`. Elle laisse le service de Pixel chercher, rejoindre et enregistrer des réseaux Wi-Fi, comme le menu Wi-Fi du bureau, ouvrir le sien, et rien d'autre de NetworkManager. **Une installation d'avant : relance `sh deploy/install.sh`**, qui ajoute ce dernier droit et `dnsmasq-base`. Sans elle, l'écran Wi-Fi dit de relancer `sh deploy/install.sh`. Le mot de passe va à NetworkManager seulement, qui le garde dans le profil du réseau (lisible par root seul), comme le menu du bureau : jamais dans le journal de Pixel, ni sur les autres écrans, ni dans ses fichiers.

## Les boutons de droite et le micro

Sur l'écran du Pi, à droite de son visage, une colonne de boutons, de haut en bas :
- **Réglages** (l'engrenage) : le menu rapide (luminosité, son, Wi-Fi, téléphone, redémarrer, éteindre) ;
- **Agenda** (le calendrier) : l'écran Agenda ;
- **Exos** (« + × − = ») : l'écran « Exos de maths », pour choisir un exo, une série, le défi chrono, une énigme ou une table (voir « Les exos de maths ») ;
- **le micro** : Pixel t'écoute ;
- **l'assiette** : le plateau des repas (voir « Nourrir Pixel »).

Ils n'apparaissent que sur son visage, quand rien d'autre n'est par-dessus (le menu rapide, un cast, un exo, une partie, une visite, le plateau) et qu'il est réveillé : touche-le d'abord s'il somnole.

**Le micro :** branche un petit micro USB sur le Pi, puis touche le bouton micro. Pixel prend sa tête « À l'écoute » et un bandeau s'ouvre en bas de son visage : ce qu'il entend, au fur et à mesure, et des barres qui bougent avec ta voix (si elles bougent, le micro t'entend). Il s'arrête tout seul quand tu te tais (1,8 s), s'il n'entend aucun mot pendant 6 s, ou au bout de 20 secondes. Pour l'arrêter toi-même : **Arrêter** (ou n'importe où sur le bandeau), ou de nouveau le bouton micro. Ce qu'il a entendu part comme une phrase tapée : une commande (« fais le poisson », « météo », « minuteur 10 »), sinon Claude, qui peut répondre, écrire, créer un quiz ou un exo (« crée un quiz sur les volcans »). Une question l'emmène sur l'écran Claude, qui a son propre bouton micro (à droite, sous « PRÊT ») pour lui reparler ; sur les autres écrans, un « MICRO » rouge en bas l'arrête.

**Vérifier le micro :** `arecord -l` doit le lister (une carte « USB PnP Sound Device », par exemple). Quelques secondes après le démarrage, le journal (`journalctl -u pixel@$USER`) dit « voix : prêt à écouter », puis, pour chaque écoute, pourquoi elle s'est arrêtée (le silence, le bouton, rien entendu, 20 s) et combien de mots il a entendus, jamais les mots eux-mêmes.

Pixel entend sur le Pi lui-même, avec Vosk et son petit modèle français (41 Mo, installé par `deploy/install.sh` dans `~/.local/share/pixel/`) : aucun son ne quitte le Pi ni n'est gardé, seuls les mots partent, comme une phrase tapée. Vosk se trompe parfois sur les mots rares ; Claude comprend en général quand même. Sans micro, sans Vosk ou sans son modèle, le bouton reste grisé et dit ce qui manque. Ses réglages sont dans `[voix]` de `config.toml` (`config.example.toml` les montre).

## Sur ton téléphone

1. Sur l'écran de Pixel, glisse vers la gauche sur son visage (ou ouvre **Réglages**), puis scanne le QR code. Il contient le code d'accès.
2. Dans le navigateur, choisis **Ajouter à l'écran d'accueil**. Pixel s'ouvre alors comme une appli.
3. Le bouton **Miroir de Pixel** :
   - allumé, ton téléphone montre et change l'écran de Pixel ;
   - éteint, tu navigues de ton côté sans changer l'écran de Pixel.
4. Sous les touches, **Caractère**, **Nourrir** et **Exos** ouvrent leurs panneaux (voir [Le personnaliser](#le-personnaliser)).

**L'appli Android** (projet Expo [`pixel-mobile`](../pixel-mobile/), version 1.2) est une vraie appli plein écran, avec les modes **Pixel**, **Clavier** et **Les deux**. En mode Pixel, l'écran du téléphone reste allumé.
- Pose l'APK dans le dossier de données de Pixel, sous le nom `~/.config/pixel/pixel.apk`. Dans Chrome sur Android, un lien **Appli Android** apparaît alors sous le clavier.
- Au premier lancement, Pixel vit déjà dans l'appli, sans le Pi (voir « Pixel sans Pi »). Pour la relier au Pi : bouton retour, **Relier à mon Pixel**, puis le QR code de Pixel. Elle s'en souvient. Quand le Pi ne répond pas, Pixel continue sur le téléphone.
- **Partager sur Pixel :** dans n'importe quelle appli, **Partager**, puis **Pixel**, envoie sur son écran un lien (une vidéo YouTube s'y lance), un texte, une photo, un GIF ou une vidéo (40 Mo au plus). Sans Pi relié, la carte de partage dit de le relier.
- **Les notifications du téléphone** (désactivées au départ) : Pixel réagit à celles des applis que tu choisis, et ses scènes de notification se jouent. Il ne reçoit que le nom de l'appli (« 📱 Nouveau message WhatsApp »), le titre seulement si tu le permets (« 📱 WhatsApp : Maman »), jamais le texte. Sans Pi, le Pixel du téléphone y réagit quand l'appli est ouverte, et rien ne quitte le téléphone. Les règles complètes sont dans le [README de l'appli](../pixel-mobile/README.md).
- **Le Pixel de poche** a tous ses sens dans l'appli, même en http, sur la page du Pi comme sur le Pixel du téléphone (voir plus bas).
- **Son caractère, le nourrir, les exos de maths** marchent aussi dans l'appli, avec ou sans Pi : sous les touches, ou dans le menu de l'appli (bouton retour : **Son caractère**, **Le nourrir**, **Exos de maths**).
- **De la 1.1 à la 1.2,** installe la nouvelle par-dessus : rien ne se perd. **De la 1.0,** désinstalle une fois l'ancienne appli : depuis la 1.1, l'appli est signée avec une nouvelle clé. Installe la nouvelle : Pixel y vit déjà. Pour retrouver ton Pi, scanne à nouveau son QR code (bouton retour, **Relier à mon Pixel**).

L'appli marche sur ton Wi-Fi, en IPv4 comme en IPv6 : un téléphone trouve souvent `pixel.local` par son adresse IPv6. Pixel ne répond qu'aux appareils de la maison, même si ta box laisse passer l'IPv6 depuis Internet. Sans le code d'accès, un autre appareil du réseau voit la page mais ne peut rien faire.

![Sur un téléphone](preview-phone.png)

## Pixel de poche

**Tourne ton téléphone en mode paysage** : l'appli devient un deuxième Pixel, comme un petit animal dans ta poche. C'est le même Pixel que sur l'écran du Pi : même thème (Rétro par défaut), mêmes 52 animations, même personnalité et toutes ses scènes. Il reçoit les mêmes nouvelles : notifications, Codex, minuteur, météo, lumières. Remets le téléphone droit et tu retrouves la télécommande. C'est le téléphone lui-même qu'il faut tourner : un écran partagé ou le clavier qui s'ouvre ne le font pas apparaître.

Sur une tablette, ou si la rotation de ton téléphone est bloquée, touche **Pixel de poche** sous l'écran de Pixel. Le bouton **×**, en haut à gauche, ramène la télécommande.

**Comme sur le Pi**, il réagit à ton doigt : les yeux, la tête, la bouche, les côtés. Tapote-le plusieurs fois de suite, il s'énerve. Caresse-le du doigt, ou **appuie longtemps** dessus : c'est un câlin.

**Et en plus, il sent le téléphone :**
- **secoue-le** : il a le tournis (« Je suis pas un cocktail ! ») ;
- **penche-le** : il glisse vers le bas et se penche pour rester droit ; très penché, « Wooo, ça glisse ! » ;
- **sors-le de ta poche**, ou reprends le téléphone posé depuis un moment : « Il faisait tout noir dans ta poche ! » ;
- **la batterie du téléphone** à 15 % puis à 5 % : « Branche-moi ! » ; branché : « Miam, de l'électricité ! » (Android seulement, l'iPhone ne donne pas sa batterie à une page) ;
- **loin de la maison** (le Pi ne répond plus) : il continue de vivre sur le téléphone et dit qu'il ne capte plus la maison ; dès que le Pi répond, il se reconnecte tout seul. Si le téléphone a fermé la page entre-temps, elle ne se rouvre sans le Pi que sur une adresse en https : le téléphone garde alors l'appli et le dernier état de Pixel. En http, il faut la rouvrir à la maison.

**Ses sens demandent une adresse en https.** Un téléphone ne donne ses mouvements (secouer, pencher), sa batterie et « l'écran reste allumé » qu'à une page sûre : en https, ou ouverte sur l'appareil lui-même. Sur l'adresse habituelle de Pixel, en http, le Pixel de poche vit quand même, réagit au doigt et aux câlins, connaît son jumeau et fait le voyage, mais il ne sent pas le téléphone ; il le dit une fois, en bas de l'écran. Dans l'appli Android, l'écran reste allumé même en http : c'est l'appli qui s'en charge. Depuis la version 1.1, l'appli lui prête aussi les sens du téléphone : l'accéléromètre et la batterie. Elle tient l'écran en paysage et cache les barres du téléphone tant qu'il est là. Dans un navigateur, pour tout avoir, ouvre Pixel par une adresse en https dont le téléphone accepte le certificat.

**Les deux Pixels se connaissent.** Caresse celui du téléphone : celui du Pi est jaloux (« Hé ! Tu caresses l'autre ?! »). Touche-le ou secoue-le : celui du Pi s'inquiète pour son jumeau. Quand tu allumes le Pixel de poche, celui du Pi lui fait coucou. Et dans l'autre sens, si on touche ou caresse le Pixel du Pi, celui de ta poche le remarque.

**Le voyage :** le bouton **Viens !**, en haut à droite, fait venir Pixel dans ton téléphone. Sur le Pi, il prend sa valise et sort de l'écran ; sur le téléphone, son jumeau lui laisse la place et il arrive. Il reste une minute, puis rentre à la maison. **Rentre !** le renvoie plus tôt, et toucher l'écran vide du Pi le rappelle aussi.

**Le téléphone :**
- l'écran reste allumé tant que Pixel est réveillé (en https, ou dans l'appli Android). S'il s'endort (10 minutes sans le toucher, comme sur le Pi), le téléphone peut se mettre en veille ;
- sur Android, la première touche le met en plein écran ; avec le bouton **Pixel de poche**, il reste en paysage. Dans l'appli, c'est elle qui s'en charge : même posé à plat, il reste en paysage, et il rend la télécommande quand tu remets le téléphone droit. Un iPhone ne permet ni l'un ni l'autre à une page : tourne-le simplement ;
- sur iPhone, la première touche demande la permission d'utiliser les mouvements (secouer, pencher) ;
- l'image est nette, à la densité de pixels du téléphone ; les côtés prennent le fond du thème ; pas de défilement ni de zoom ;
- il reste muet. Pour essayer ses bips quand même, ouvre l'appli avec `?son=1` au bout de l'adresse.

Dans Pixel Lab, le panneau **Pixel de poche** montre le téléphone en paysage, et ses boutons font comme si on secouait, penchait ou caressait l'un ou l'autre des deux Pixels.

## Caster sur Pixel

Depuis ton téléphone, montre quelque chose sur l'écran de Pixel. Ça s'affiche par-dessus l'écran ouvert, puis Pixel y revient tout seul.

- **Dans l'appli :** ouvre **Caster sur Pixel**, sous le clavier. Choisis une photo, un GIF ou une vidéo, colle un lien (YouTube, Vimeo, une page, une image) ou écris un petit mot.
- **Ce qui s'affiche :** une photo, un GIF ou un texte reste 2 minutes ; une vidéo va jusqu'au bout. Une page devient une carte avec un QR code pour l'ouvrir sur ton téléphone.
- **Pour arrêter :** touche l'écran de Pixel, le bouton **Arrêter**, ou tape `stop`.
- **Les derniers :** ils restent sous le panneau, touche-en un pour l'afficher encore.
- **Dans ses vraies couleurs :** pendant un cast, plus d'effet cathodique (ni vert, ni lignes, ni grain), quel que soit le thème ; il revient à la fin. Un petit Pixel passe la tête dans le coin et réagit.
- **Partager un écran :** celui d'un ordinateur (la page **Partager mon écran**, `pixel.local:8080/ecran`, et le code que Pixel affiche), d'un téléphone Android (ScreenStream), d'un iPhone, d'un iPad ou d'un Mac (AirPlay, avec UxPlay à installer).
- **Depuis une autre appli :** **Partager → Pixel** sur Android, si l'appli est installée depuis une adresse sécurisée. Sur iPhone, avec un Raccourci.
- **YouTube :** la vidéo joue dans le lecteur de YouTube, sans effet rétro dessus. Le téléphone devient sa télécommande : pause, ±10 s, le son, la barre de lecture. Si YouTube refuse la vidéo, Pixel dit pourquoi et montre un QR code. En option, Pixel apparaît dans le **bouton Caster de l'appli YouTube** et accepte le **code TV** (`[ytcast]`, Node.js).

Tout est expliqué dans [docs/CAST.md](docs/CAST.md), avec le partage d'écran depuis chaque appareil et les autres façons de caster sur un Raspberry Pi.

## Un tag NFC sur Pixel

Un tag NFC collé sur Pixel, avec l'adresse `http://pixel.local:8080/nfc` écrite dessus, sans code d'accès. L'appli sait l'écrire, avec en plus le Wi-Fi de Pixel (« Le Wi-Fi ») : le même tag sert alors aussi quand Pixel n'a pas de réseau. Un téléphone Android posé dessus ouvre l'appli Pixel si elle est installée ; sinon, une page de ton Pi :

- **Installer l'appli Pixel**, quand `pixel.apk` est sur le Pi ;
- **Relier ce téléphone** : Pixel affiche un code à 6 chiffres sur son écran, à taper sur la page. Il faut donc voir l'écran de Pixel : toucher le tag ne suffit plus. Ce n'est pas toi qui as demandé ? Touche **Refuser** sur son écran. Un code dure 3 minutes et laisse 5 essais ; un téléphone qui tape trop de codes faux n'en reçoit plus pendant une heure ;
- le bon code tapé, pendant 15 minutes : **Ouvrir Pixel** (le téléphone est relié, comme avec le QR code), **le Wi-Fi de Pixel** (le réseau où il est, ceux autour de lui, en changer) et **la clé API de Claude**.

**La clé API, en écriture seule :** la page dit seulement s'il y en a une ; on peut en donner une nouvelle, jamais lire l'ancienne. Pixel la vérifie auprès d'Anthropic (sans dépenser de jetons), la garde dans `~/.config/pixel/claude.env` (lisible par toi seul), puis redémarre pour l'utiliser. Elle passe avant celle de `/etc/pixel.env`. Avec une clé, Pixel utilise l'API plutôt que ton abonnement, sauf `backend = "abonnement"` dans `[claude]`.

Sur un téléphone ou un ordinateur, le lien **Réglages du Pi**, sous les touches, ouvre la même page : avec l'appli installée, le tag ouvre l'appli, passe par ce lien. Un ancien tag avec `?t=` et ton code d'accès ouvre encore Pixel, mais ses réglages demandent toujours le code de l'écran : réécris-le sans `?t=`. Le mot de passe du Wi-Fi et la clé passent du téléphone au Pi sur le Wi-Fi de la maison, comme tout ce que fait l'appli, sans chiffrement : ne règle pas Pixel depuis un Wi-Fi partagé avec des inconnus. Le détail du tag est dans [`pixel-mobile`](../pixel-mobile/README.md#le-tag-nfc-sur-pixel).

## Pixel sans Pi

**L'appli Android n'a pas besoin du Pi.** Au premier lancement, Pixel vit sur le téléphone : son visage, ses 75 animations, sa personnalité et toutes ses scènes, ses humeurs, son caractère, ses repas, sa boutique, les exos de maths, les thèmes, l'horloge, le minuteur, la veille, les réglages et Pixel de poche. Sans réseau, et sans aucune fausse donnée : les écrans Lumières, Claude, Codex et Agenda disent « Relie Pixel à ton Pi pour ça », Système montre les mesures du téléphone, et la météo est la vraie (tape `météo Lyon`, Pixel la demande à Open-Meteo). Les six thèmes sont à lui, puisqu'aucun Pi ne les choisit. Son thème, ses réglages, son humeur, le minuteur, sa ville, son caractère, son ventre et ses goûts, ses scores d'exos sont gardés quand l'appli se ferme.

**Son caractère, le nourrir et les exos, sans Pi.** Tout marche comme sur le Pi : les panneaux **Caractère**, **Nourrir** et **Exos** sous les touches (ou dans le menu de l'appli), les commandes (`sois grognon`, `mange une pomme`, `exo`, `table de 7`…), l'assiette et le plateau du Pixel de poche quand tu tournes le téléphone. Seul Claude a besoin du Pi. Quand l'appli reste fermée un moment, son ventre compte le temps comme sur le Pi quand il est éteint : rien la nuit, et au pire un petit creux au retour, jamais une faim de loup. Relié à ton Pi, le Pixel du téléphone reprend son caractère, ses goûts, son ventre et tes progrès en exos (scores, trophées, niveaux, réglages). Un exo resté ouvert sur le Pi reste sur le Pi.

Dans l'appli, ce Pixel a les mêmes fonctions natives que la page du Pi : Pixel de poche avec les sens du téléphone, l'écran qui reste allumé, et les notifications du téléphone si tu les actives (elles ne quittent pas le téléphone). Le partage depuis une autre appli, lui, a besoin de l'écran du Pi.

Reliée au Pi, l'appli montre la page du Pi, comme avant. Quand le Pi ne répond pas, Pixel continue sur le téléphone, avec un bandeau, et l'appli redemande au Pi de temps en temps. Quand il répond de nouveau, l'appli revient à sa page, mais jamais au milieu d'un jeu : seulement si personne n'a touché le Pixel du téléphone ni ses panneaux depuis une minute, et sans minuteur ni exo en cours. Le Pixel du téléphone reprend le thème, les réglages, le caractère, le ventre, les goûts et les exos du Pi. Ce que tu changes sur le téléphone sans le Pi reste sur le téléphone : rien ne remonte au Pi. Le guide complet est dans [`pixel-mobile`](../pixel-mobile/README.md).

**Comment c'est fait.** C'est la vraie page du téléphone (`web/index.html`), réunie en un seul fichier hors ligne par `tools/build_app_bundle.py`. Le faux serveur de Pixel Lab (`web/lab/demo-hub.js`, le même état et les mêmes actions que `server.py`) tourne dans la page, et `web/local.js` en fait un vrai Pixel : il retire les données de démo, dit ce qui a besoin du Pi, va chercher la météo et garde son état. `app.js` lui parle comme au Pi, par une prise qui ressemble à son WebSocket. Une action ajoutée à `demo-hub.js` marche donc aussi dans l'appli, et l'état qu'elle ajoute (`S.<clé>`) est gardé, puis repris de l'image du Pi. Une seule règle pour une nouvelle fonction : si son vrai état n'est pas `S.<clé>` mais une variable à elle, que sa fonction `publish()` recopie dans `S`, elle dit comment le reprendre, n'importe où dans `demo-hub.js` :

```js
restorable('nourrir', (v, at) => { /* reprendre ce qui est valable dans v (la forme de S.nourrir) ; at : l'heure de cette copie */ publish(); });
```

Sans cela, ce qui est repris serait écrasé au `publish()` suivant. `at` est l'heure où la copie a été faite (la sauvegarde du téléphone, ou l'image du Pi) : son ventre s'en sert pour compter le temps passé appli fermée, les exos pour savoir ce qui était « aujourd'hui ». Nourrir et les exos ont chacun le leur ; le caractère aussi, pour nettoyer ce qui revient, comme `caractere.json` sur le Pi. Une action qui a besoin du Pi s'ajoute à la liste `PI` de `local.js` (le partage d'écran, AirPlay et YouTube y sont déjà).

```bash
python3 tools/build_app_bundle.py pixel-local.html
```

L'appli le refait elle-même avant chaque APK (`npm run bundle:web`, dans `pixel-mobile`).

<!-- personnaliser -->
## Le personnaliser

Quatre façons de faire de Pixel *ton* Pixel, avec ou sans Pi. Sur ton téléphone, sous les touches : **Caractère**, **Nourrir**, **Boutique** et **Exos**, côte à côte. Dans l'appli Android, le menu (bouton retour) les ouvre aussi. Sans Pi, ils vivent sur le téléphone (voir « Pixel sans Pi ») ; le Pi relié, le téléphone reprend les siens.

- **Son caractère** : câlin, grognon, farceur, gourmand, petit prof… ou huit curseurs. Tape `sois grognon`, `plus câlin`, `appelle-toi Bip`.
- **Le nourrir** : son ventre se vide dans la journée, donne-lui un des 24 plats. Tape `mange une pomme`, `tu as faim ?`, `à table !`.
- **Les exos de maths** : il te pose des questions, du CP au collège. Tape `exo`, `table de 7`, `défi chrono`, puis ta réponse (`42`).
- **La boutique** : les exos, ses repas et le minuteur te font gagner des pièces ; achète-lui un chapeau, des lunettes, un nœud papillon… Tape `boutique`, `achète le bonnet`, `mets les lunettes`, `cadeau`.

**Les trois marchent ensemble :**

| Son caractère | Ce que ça change |
| --- | --- |
| Gourmand | Son ventre se vide plus vite, il a encore de la place quand un autre serait plein, il pense plus souvent à manger, et après un bon plat il en redemande (« Encore ! Il en reste ? »). Petit appétit : l'inverse (« Merci, ça me suffit. »). |
| Grognon (70 et plus) | Il refuse ce qu'il n'aime pas (« Non. Pas ça. ») au lieu de le manger en grimaçant. |
| Farceur | Il rote plus souvent après manger. |
| Studieux | Il te propose plus souvent « Une petite question ? » (si tu l'as permis dans **Exos**), et fait plus souvent un feu d'artifice quand tu as juste. |
| Tous | Ses scènes de repas et d'exos suivent son caractère, comme toutes les autres, celles du Pixel de poche aussi. Avec l'**humeur du jour**, son appétit bouge un peu chaque jour, comme le reste. |

À 50 partout, rien ne change : c'est le Pixel de tous les jours.

**Sur l'écran du Pi, une chose à la fois.** Du plus fort au moins fort : son démarrage, le menu rapide (il s'ouvre par-dessus tout, même par-dessus un cast), ce que tu envoies sur son écran (**Caster sur Pixel** : une photo, une vidéo, YouTube, un écran partagé), l'écran **Wi-Fi** quand tu l'ouvres, un exo ouvert, une partie (**Ses habitudes**), la visite d'un ami ou la petite maison « Chez Bip » quand il est parti (**Les amis**), l'album qui défile, la date d'anniversaire à choisir et sa question « Comment tu vas ? » (**Souvenirs**), sa proposition de jouer et sa nuit, sa question « Une petite question ? », puis l'assiette et le plateau des repas. Cet ordre est écrit une seule fois, dans `web/screens.js` (`ORDER`). Ce qui passe derrière attend et revient après : l'assiette se range pendant un exo, il ne réclame pas à manger au milieu d'un exo, et il ne te pose pas de question quand le plateau est ouvert. Pendant un cast, rien de tout ça ne s'affiche ni ne répond au doigt : l'exo ouvert attend dessous, tel quel, et revient quand le cast se termine. Le petit chapeau de la boutique, sur le bord gauche, suit la même règle : il attend derrière un cast, un exo ou le plateau des repas.

**Les commandes ne se marchent pas dessus.** Un nombre seul (`42`) va à l'exo ouvert ; sans exo, il part à Claude, comme avant. Pendant un exo, `mange une pomme`, `tu as faim ?` ou `sois grognon` marchent toujours. Tape `aide` : la liste donne une commande de chacun.

**Avec Claude :** il connaît son caractère, et il voit son ventre, tes exos du jour, tes pièces et sa garde-robe quand il lit l'état de Pixel. Il peut changer son caractère, le faire manger, lancer un exo et lui mettre un accessoire qu'il possède. Si un exo est ouvert, il sait qu'il ne doit pas donner la réponse ; il peut te donner un indice.
<!-- fin de le personnaliser -->

## Son caractère

Tu peux changer le caractère de Pixel : câlin, grognon, farceur, timide… Et ça change vraiment ce qu'il fait.

**Pour le régler**, sur ton téléphone, touche **Caractère** sous les touches. Tu y trouves :
- **15 caractères tout prêts**, chacun avec sa phrase : Pixel (équilibré), Câlin, Grognon, Farceur, Timide, Bavard, Paresseux, Pile électrique, Gourmand, Petit prof, Rêveur, Curieux, Zen, Indépendant, et **Surprise**, tiré au hasard ;
- **les réglages fins** : huit curseurs de 0 à 100. Indépendant ↔ Câlin, Patient ↔ Grognon, Taiseux ↔ Bavard, Sérieux ↔ Farceur, Calme ↔ Énergique, Blasé ↔ Curieux, Petit appétit ↔ Gourmand, Pas scolaire ↔ Studieux. À 50 partout, c'est exactement le Pixel de toujours ;
- **son nom** (Pixel au départ) et **comment il t'appelle** (rien au départ) ;
- **ses habitudes** : l'humeur du jour (ses traits bougent un peu chaque jour), s'il peut bouder, s'il parle (éteint, il ne bavarde plus, mais les rappels d'agenda, les nouvelles et ses réponses s'affichent toujours), et ses heures calmes (de 23 h à 6 h au départ ; avec **Ses habitudes**, c'est sa nuit, de son coucher à son réveil : le bouton **Son emploi du temps** y mène) ;
- **Essayer**, qui lui fait jouer une scène typique de son caractère, et **Réinitialiser** (touche deux fois), qui le remet comme au premier jour.

Le choix est gardé au redémarrage (fichier `caractere.json` dans le dossier de données). Le Pixel du Pi et le Pixel de poche ont le même caractère.

| Trait | Ce qu'il fait |
| --- | --- |
| Grognon | Il s'énerve plus vite quand tu l'embêtes, boude plus souvent et plus longtemps, ronchonne parfois à la première tape et rouspète tout seul. Patient : l'inverse. |
| Câlin | Chaque câlin compte double : il devient vite tout amoureux et te fait de gros câlins. Indépendant : il repousse parfois tes câlins (« Ça va, ça va… »). |
| Bavard | Plus de bulles, et des histoires. Taiseux : il ne dit presque rien. |
| Farceur | Plus de rires, de grimaces et de farces, comme la fausse panne « Pixel.exe ne répond pas ». Sérieux : moins de pitreries. |
| Énergique | Il vit sa vie plus souvent, bouge plus vite et saute partout. Calme : il s'étale et fait la sieste (« Trop la flemme »). |
| Curieux | Il enquête avec sa loupe et répond à tout. Blasé : il laisse passer une bonne partie des nouvelles du monde (notifications, météo, lumières, Codex). Ce que tu fais pour lui (le minuteur, son jumeau, le nourrir, un exercice…) a toujours sa réponse. |
| Gourmand, Studieux | Il rêve de gâteaux ; il fait des calculs au tableau, avec ses lunettes. |

Toutes ses scènes suivent son caractère, celles des autres paquets aussi : il choisit plus souvent celles qui lui ressemblent.

**Quand tu changes son caractère, il le montre** : une couronne pour le grognon (« Pff… c'est qui le chef ? »), une ronde de cœurs pour le câlin, des lunettes et un tableau pour le petit prof, un dé pour Surprise, une étiquette « Je m'appelle Bip » pour son nouveau nom…

**En tapant :** `sois grognon`, `caractère câlin`, `caractère surprise`, `caractère normal`, `plus câlin`, `moins bavard`, `un peu plus farceur`, `appelle-toi Bip`, `appelle-moi Max`, `oublie mon surnom`, `tais-toi`, `tu peux parler`. `caractère` (ou `caractère ?`) affiche la liste. Une phrase qui ne change rien (`tu peux parler` quand il parle déjà) ou qui ressemble à une conversation (`tu t'appelles vraiment Pixel ?`) va à Claude, comme avant.

**Avec Claude :** il connaît son caractère, son nom et ton surnom, et répond avec (grognon veut dire râleur mais gentil). Demande-lui « sois plus câlin » ou « appelle-toi Bip » : il peut le changer lui-même. Avec l'abonnement Claude, un changement de caractère ne coupe pas la conversation : Claude l'apprend au message suivant.

Dans Pixel Lab, le panneau **Caractère** fait la même chose.

## Nourrir Pixel

Pixel a un **ventre**. Il se vide doucement pendant la journée, et tu peux le nourrir : il mange sur son écran, avec ses goûts à lui. C'est un petit animal de compagnie gentil : il ne tombe jamais malade, il ne meurt jamais et il ne te fait pas de reproches. Au pire, il a un petit creux et il te le dit.

**Son ventre :**
- il se vide d'environ 6 % par heure (réglable : lente, normale, rapide), et un peu plus vite si son caractère est gourmand ;
- la nuit, son ventre dort aussi : de son coucher à son réveil (**Ses habitudes**), ou de 23 h à 6 h s'il n'a pas d'emploi du temps ;
- si le Pi a été éteint longtemps, au réveil il a au pire un petit creux, jamais une faim de loup. Pareil si l'horloge du Pi saute en avant au démarrage (il n'a pas de pile pour garder l'heure : il la reprend sur Internet) ;
- plein, il refuse gentiment ; trop rempli, il gonfle : « Je vais éclater ! ».

**Quand il a faim**, il le dit, sans insister :
- son ventre gargouille : « J'ai un petit creux… », et il pense à ce qui lui ferait plaisir ;
- très faim : « J'ai très faim… Tu me donnes un petit quelque chose ? » ;
- vers l'heure des repas (petit-déj, déjeuner, goûter, dîner) : « C'est l'heure du déjeuner ! On mange quoi ? », avec sa fourchette et son couteau.

Jamais plus d'une fois toutes les 20 minutes, jamais la nuit, et jamais quand il fait déjà autre chose. Son vieux « J'ai faim… » de midi laisse la place à ces envies, qui connaissent son ventre.

**Le menu :** 24 plats dessinés en gros pixels, aux couleurs du thème. Fruits (pomme, banane, fraise), légumes (carotte, brocoli), plats (croissant, baguette, pizza, frites, burger, sushi, pâtes, soupe, fromage), sucreries (glace, gâteau, cookie, bonbon), boissons (chocolat chaud, verre de lait), et pour robots : une pile, un octet croustillant, de l'électricité, et un cookie « accepter les cookies ».

**Ses goûts :** il a un plat préféré, cinq plats qu'il aime et trois qu'il n'aime pas. Ils restent les mêmes au redémarrage. Le bouton **Changer ses goûts** en tire d'autres.

**Ce qu'il fait :**

| Tu lui donnes | Il fait |
| --- | --- |
| son plat préféré | il saute de joie et danse : « Mon plat préféré !! » |
| un plat qu'il aime | il mâche, des cœurs plein les yeux : « Trop bon ! » |
| un plat qu'il n'aime pas | une grimace : « Beurk… bon, d'accord. » S'il est très grognon, il refuse : « Non. Pas ça. » |
| un légume | « Fort comme un robot ! », et il montre ses muscles |
| trois sucreries de suite | il file dans tous les sens, puis il s'écroule : « …je suis tout mou. » |
| une pile, de l'électricité, un octet | il se recharge en grésillant, puis « 100 % ! » |
| les cookies | « J'accepte les cookies ! » |
| quand il est plein | « Merci, mais j'ai plus faim ! » |

Le plat arrive par la droite, il ouvre la bouche, croque en trois bouchées et fait des miettes. Parfois il rote (plus souvent s'il est farceur) : « Burp ! …pardon. »

**Pour le nourrir :**
- **sur l'écran du Pi :** touche la petite assiette sur le bord droit, en bas (juste au-dessus de la ligne d'infos), ou glisse vers le haut depuis le bas de l'écran. Un plateau monte avec les 24 plats : touche-en un. Pour le ranger : glisse vers le bas, touche au-dessus, ou touche **Fermer**. Il se range tout seul après 20 secondes. Quand il dort (sa nuit, sa sieste), le plateau reste fermé : le panneau du téléphone peut toujours le nourrir. L'assiette est en dehors de son visage et de la ligne d'infos : le toucher, les caresses et l'appui long marchent comme avant, et un long titre d'agenda reste lisible en entier. Un point clignote sur l'assiette quand il a faim ;
- **sur ton téléphone :** touche **Nourrir**, sous les touches (à côté d'**Agendas**). Le panneau s'ouvre sous l'écran de Pixel : tu le vois manger ce que tu lui donnes. Il montre son ventre, le menu, ses goûts, ses derniers repas et les réglages. Touche l'écran de Pixel ou **×** pour le fermer ;
- **dans ta poche :** le Pixel de poche a la même assiette ;
- **au clavier :** `mange une pomme`, `donne-lui une pizza`, `bois un verre de lait`, `à table !` ou `nourris Pixel` (il choisit lui-même), `tu as faim ?` (il écoute son ventre et te répond). Ces phrases-là seulement : le reste part toujours à Claude ;
- **avec Claude :** « Pixel, tu veux une glace ? ».

Un repas toutes les 6 secondes au plus : le temps de mâcher.

**Au doigt, sur l'écran du Pi :** les glissés marchent maintenant au doigt, et plus seulement à la souris. Avant, le navigateur du Pi gardait le geste pour lui : glisser vers le bas pour le menu rapide ne marchait pas toujours. Le plateau de Pixel en a besoin (glisser vers le haut), et le menu rapide en profite.

**Les réglages** (sur le téléphone, dans le panneau) : **Repas activés** active ou coupe tout. Coupé, son ventre ne bouge plus, il ne réclame rien (même pas à midi) et ne mange pas. **Vitesse** : lente, normale ou rapide.

Dans Pixel Lab, le panneau **Nourrir** donne chaque plat, joue chaque réaction, règle son ventre (repu, ça va, petit creux, très faim) et ouvre le plateau du Pi.

**Ses fichiers :** `pixel/nourrir.py` (son ventre, ses goûts, ses repas, gardés dans `nourrir.json` ; un fichier abîmé ou modifié à la main ne bloque jamais le démarrage), `web/scenes/nourrir.js` (le menu, ses dessins et ses scènes), `web/nourrir.js` et `web/nourrir.css` (le plateau du Pi et le panneau du téléphone), `web/lab/nourrir-lab.js` (le panneau de Pixel Lab).

**Vérifié** (`test_nourrir.py`, `test_nourrir.js`) : son ventre se vide le jour seulement (plus vite s'il est gourmand, un caractère absent compte comme aujourd'hui), pas pendant la nuit, et peu pendant que le serveur est arrêté ou quand l'horloge saute (au pire un petit creux) ; une horloge qui recule ne bloque pas ses repas ; un `nourrir.json` plein de valeurs farfelues (une heure d'avant l'an 2000, un ventre infini, des listes à la place des plats…) ne l'empêche ni de démarrer ni de manger ; un repas toutes les 6 s au plus ; chaque réaction (préféré, aime, beurk, refus si grognon, plein, éclate, trois sucreries, légume, robot, le rot plus fréquent s'il est farceur) ; ses goûts gardés au redémarrage et retirés au sort ; les commandes sans prendre les mots des autres commandes ni de Claude ; l'outil de Claude. Dans Chromium : sur l'écran du Pi, l'assiette hors du visage et de la ligne d'infos (même avec un long titre d'agenda), le plateau au toucher et au glissé, le repas joué et le plat dessiné dans les 6 thèmes, le visage qui répond toujours aux tapes, à l'appui long et au menu rapide ; le panneau du téléphone (Pixel visible au-dessus pendant qu'il mange, cibles de 44 px au moins, pas de défilement de côté, aucun mot coupé n'importe où dans les 6 thèmes) ; le Pixel de poche ; dans Pixel Lab, chaque scène dans chaque thème, et les envies de manger : une seule toutes les 20 minutes, jamais la nuit, ni quand c'est coupé (même pas le vieux « J'ai faim… » de midi), ni par-dessus une autre scène.

Pour relancer ses tests :

```
python3 tests/test_nourrir.py        # son propre serveur de démo sur le port 8174 (NOURRIR_PY_PORT=… pour un autre)
node tests/test_nourrir.js           # port 8175 ; il faut Playwright ; --shots DOSSIER pour les captures
```

<!-- exos de maths -->
## Les exos de maths

Pixel te pose de petits exercices, du CP au collège : additions, soustractions, tables de multiplication, divisions, compléments à 10 ou à 100, doubles et moitiés, calcul mental avec les priorités, comparaisons, suites logiques (2, 4, 6, ?), petits problèmes (« Pixel a 12 piles, il en mange 5… »), heures et durées, fractions, pourcentages, carrés, et des énigmes.

**Les petits problèmes, toujours nouveaux :** avec une clé API, Claude Haiku en écrit d'avance, une douzaine à la fois pour ton niveau, et Pixel les garde en réserve (`~/.config/pixel/problemes.json`) : chaque problème n'est posé qu'une fois. Avant d'entrer dans la réserve, chacun est vérifié sur le Pi : son calcul est refait et doit donner sa réponse, un nombre entier, avec trois mauvaises réponses différentes ; sinon il est jeté. Quand la réserve d'un niveau baisse, Pixel en redemande en arrière-plan : l'exo n'attend jamais. Une douzaine coûte entre 0,1 et 0,2 centime, compté dans le budget du mois. Sans clé API, budget épuisé ou réserve vide, Pixel pose ses problèmes tout faits, comme avant. Dans `[claude]` de `config.toml` : `problemes_model` (Haiku au départ) ; `problemes = false` pour garder seulement les problèmes tout faits.

**Pour en lancer un :**
- tape `exo`, `exo de maths`, `un calcul`, `calcul mental`, `entraînement de calcul mental`, `table de 7` (ou `révisons la table de 7`), `défi chrono`, `série de 5`, `10 questions`, `une énigme`, `exo de fractions`, `exo difficile` ; les mêmes mots marchent sans Pi et dans Pixel Lab, et au micro ;
- sur l'écran du Pi, touche le bouton **Exos** à droite de son visage (le « + × − = ») : l'écran « Exos de maths » propose le calcul mental, un exo, une série de 5, le défi chrono, une énigme ou une table (de 2 à 10). **Fermer** le range ; il se range aussi tout seul après 30 secondes sans toucher ;
- sur ton téléphone, touche **Exos** sous les touches : le calcul mental, un exo, une série, le défi chrono, une énigme, une table ou un type d'exo ;
- demande à Claude « pose-moi une question de maths » (ou au micro : « crée un quiz sur les volcans ») ;
- si tu le lui permets (réglage **Il te propose des questions**, éteint au départ), Pixel te propose de temps en temps, dans la journée : « Une petite question ? ». Touche **Oui !**.

**L'exo s'affiche sur l'écran du Pi**, à la place de son grand visage : la question en gros, 4 grandes réponses, et Pixel en petit à côté, qui écoute, réfléchit avec toi et réagit. Ça marche dans les 6 thèmes.

**Pour répondre :**
- touche une des 4 réponses, sur le Pi ou dans l'appli. Un double appui ne compte qu'une fois : il ne te fait jamais perdre ton deuxième essai ;
- sur ton téléphone, le pavé de chiffres, puis **OK** (avec une touche **−** quand une réponse est négative) ;
- tape le nombre dans la barre de commande : `42`, `réponse 42`, ou `4 025` avec une espace. Seulement quand un exo est ouvert : sinon, un nombre part à Claude, comme avant. Pendant la correction, un nombre tapé reste pour l'exo : Pixel te dit d'attendre la question suivante ;
- avec un clavier branché sur le Pi : les chiffres, puis Entrée ; pour une énigme, les touches 1 à 4 ; Échap range l'exo ;
- touche Pixel : il te donne un indice.

**Les indices :** touche **Indice** autant de fois qu'il faut. Le premier est une phrase qui aide (« 7 × 4 = 28, et le double ? ») ; le suivant barre une mauvaise réponse, puis une autre : il en reste deux, la bonne et une fausse. Le bouton s'éteint quand il n'y a plus d'indice à donner. Les réponses barrées ne se touchent plus. Ça marche pour tous les exos et les quiz, sur le Pi, dans l'appli et sur le Stream Deck. Avec un indice, une bonne réponse compte, mais elle ne fait pas monter le niveau.

**Encore ?** Pendant un exo, ou juste après, `encore` ou `une autre` en lance un autre. Plus tard, ou après **Fini**, ces mots repartent à Claude, comme avant.

**Une erreur ?** Pixel t'encourage, te donne un indice et un deuxième essai. Deuxième erreur : il montre la bonne réponse et comment la trouver (« 7 × 8 = 56 : 7 × 4 = 28, et 28 × 2 = 56 »). Il ne se moque jamais. Si tu réfléchis longtemps, il te demande gentiment si tu veux un indice.

**Les modes :** un exo seul ; une série de 5, avec un bilan ; une table, ses 10 multiplications dans le désordre ; le défi chrono, le plus de bonnes réponses en 60 secondes, sans deuxième essai ; le **calcul mental**, un entraînement de 10 calculs rapides mélangés (additions, soustractions, tables, divisions, compléments, doubles et moitiés, priorités), chacun à ton niveau, avec un bilan ; `encore` le refait.

**Il s'adapte :** trois bonnes réponses de suite, du premier coup, font monter le niveau de ce type d'exo ; une erreur le fait baisser. Niveau 1 : CP, CE1 ; niveau 5 : collège. Dans le panneau **Exos**, partie **Réglages** : le niveau de départ, le niveau fixe (« S'adapte tout seul » sur Non), les types des exos au hasard, l'objectif du jour (5 exos au départ) et ses propositions.

**Ses récompenses :** il réagit à chaque réponse ; une étoile par exo fait aujourd'hui ; l'objectif du jour atteint, il danse avec une coupe (la correction reste alors un peu plus longtemps, pour qu'il fasse la fête jusqu'au bout) ; des trophées (premier exo, 5, 10 ou 20 d'affilée, 100 exos, 10 en une minute…). Tape `mes scores` pour un résumé. Tout est gardé sur le Pi, dans `~/.config/pixel/exos.json`.

**Son caractère :** plus Pixel est studieux (si son caractère est réglé), plus il propose de questions et plus il fait la fête quand tu as juste.

**Avec Nourrir :** si Pixel a aussi son assiette (**Nourrir**), elle se range pendant un exo, pour ne pas cacher les réponses.

Dans Pixel Lab, le panneau **Exos de maths** lance chaque mode et chaque type, répond juste ou faux à ta place, et lui fait proposer une question.
<!-- fin des exos de maths -->

## Les quiz sur mesure

Pixel écrit un quiz sur ce que tu veux : les capitales, la conjugaison, les volcans, une leçon. Il faut une clé API (voir **Coût**).

**Pour en lancer un :**
- tape `quiz sur les volcans`, `quiz de 8 questions sur la table de 7`, `interroge-moi sur les capitales` ;
- demande à Claude « fais-moi un quiz sur ma leçon », et colle le texte de la leçon dans ton message : il n'interroge alors que sur elle. Dis ta classe (« je suis en CM1 ») pour le bon niveau.

Pixel répond « Je prépare ton quiz… » : un modèle plus fort que celui des discussions (`exos_model`, Claude Sonnet 5.5) écrit de 1 à 10 questions (5 sans précision), en quelques secondes. Chaque question est vérifiée avant de s'afficher : 4 réponses différentes, une seule juste, des textes qui tiennent sur son écran.

Le quiz se joue ensuite comme une série d'exos : la question en gros, 4 réponses, un indice et un deuxième essai, la correction, le bilan, `encore` pour le refaire. Ses questions comptent pour l'objectif du jour, les étoiles et les trophées ; elles ne changent pas ton niveau en maths.

Sans clé API (mode démo, ou Claude avec ton abonnement), il joue un petit quiz de démo de 3 questions et le dit.

**Sans Pi, dans l'appli Android :** les mêmes commandes (`quiz sur les volcans`, `interroge-moi sur les capitales`) marchent sur le Pixel du téléphone. C'est l'appli qui demande le quiz à Claude, avec une clé API que tu lui donnes une fois : bouton retour du téléphone, puis **Clé Claude**. La clé reste dans le coffre du téléphone. Pixel compte ce que coûtent les quiz du mois : tape `budget` pour le voir, `budget 10` pour changer le plafond (30 € au départ), `budget 0` pour l'enlever. Sans clé, il te dit où la mettre. Les discussions avec Claude, elles, restent sur le Pi.

## Exercices similaires

1. Sur le téléphone relié au Pi, ouvre **Exos → Exercices similaires**.
2. Touche **Prendre en photo** ou **Choisir des photos**, puis **Envoyer à Pixel**. Tu peux aussi taper directement un calcul, même sans clé API.
3. Choisis l'un des calculs repérés. Touche la photo pour l'agrandir et vérifie les chiffres et le signe. Corrige le calcul dans le champ si nécessaire. Pixel décrit ce que tu vas travailler.
4. Choisis de 1 à 10 exercices (5 par défaut) et une difficulté, puis **Lancer la série**. Réponds sur le téléphone, l'écran du Pi ou le Stream Deck. **Nouvelle série** renouvelle les questions. **Mes scores** indique tes progrès par opération.

Avec **Même niveau**, `38 + 27` donne d'autres additions à deux chiffres avec une retenue des unités vers les dizaines. Pixel conserve aussi les emprunts des soustractions, la table de multiplication ou le diviseur d'une division exacte. Il calcule et vérifie chaque réponse, même si un résultat faux figure sur la feuille.

Le modèle doit contenir deux entiers entre 0 et 9 999 et un signe parmi +, −, × et ÷. Les soustractions doivent donner un résultat positif ou nul et les divisions tomber juste. Pour les fractions, les problèmes en toutes lettres et les équations, cette fonction ne sait pas encore créer de variantes.

En mode **Automatique**, la première série suit le modèle. La suivante est plus difficile si tout est juste du premier coup sans indice, plus facile en dessous de 60 % de réussite, et du même niveau que le modèle dans les autres cas. Une série exclut le modèle et les doublons. Si les possibilités sont limitées, une question de la série précédente peut revenir. Si nécessaire, choisis une série plus courte.

**Garder ce modèle** enregistre jusqu'à 20 calculs dans **Mes modèles**, dans le stockage local du navigateur ou de l'appli. Tu peux les retirer un par un. Les photos ne font pas partie de cette bibliothèque.

**Lecture et confidentialité** — Le téléphone réduit les images avant l'envoi. Le Pi les transmet à Claude avec sa clé API, sans les enregistrer sur disque. Un envoi peut contenir 6 pages et donner jusqu'à 60 calculs. Le budget mensuel et la limite de 12 envois par heure sont partagés avec **Mes cours**. La génération des séries et leur correction se font sur le Pi sans appel à Claude.

Le téléphone envoie les pages à `POST /api/exercices/photo` puis consulte `GET /api/lectures/{id}`. Le résultat de lecture reste disponible en mémoire pendant 10 minutes. En cas de coupure après réception de l'identifiant, **Vérifier la lecture** reprend la consultation sans renvoyer les photos. Seul le calcul choisi sert à `POST /api/exercices/analyse` puis, avec les réglages, à `POST /api/exercices/serie`. Les autres écrans voient la série de jeu. Les calculs lus ne sont pas ajoutés aux cours.

## Mes cours : un cours en photo

Prends ton cours en photo, Pixel le lit et te pose des questions dessus pendant une semaine.

1. Sur ton téléphone, ouvre **Exos** sous les touches, puis la partie **Mes cours**.
2. Touche **Prendre en photo** : l'appareil photo s'ouvre. Une page, puis **Une autre page** pour la suivante (6 au plus) ; ou **Choisir des photos** déjà prises. Une photo ratée ? Touche son **×**. Tu peux donner un titre.
3. Touche **Envoyer à Pixel**. Pixel réfléchit pendant qu'il lit (quelques secondes), puis dit « J'ai lu ton cours « Les volcans » ».
4. Pour réviser : **Quiz** à côté du cours, ou **Mon cours** dans l'écran « Exos de maths » du Pi (le dernier cours), ou tape (ou dis au micro) `quiz sur mon cours`, `interroge-moi sur ma leçon de sciences`, `révise mon cours sur les volcans`. Le quiz n'interroge que sur ce qui est dans le cours. Tu peux aussi demander à Claude de t'expliquer ton cours : il le lit.

**Voir le texte** montre ce que Pixel a lu, pour vérifier. **Oublier** l'efface tout de suite ; sinon, il l'oublie tout seul au bout de 7 jours (`[cours] jours = 7` dans `config.toml`). Les photos ne sont jamais gardées : seul le texte du cours reste sur le Pi (`~/.config/pixel/cours/cours.json`, lisible par toi seul). Pour de bonnes photos : bien à plat, de près, avec de la lumière.

Il faut une clé API : Claude Sonnet 5.5 lit les photos (`[claude] cours_model`), environ 1 centime par page, compté dans le budget du mois. Sans clé, la partie **Mes cours** dit pourquoi et rien n'est envoyé. Dans l'appli Android, l'appareil photo s'ouvre comme dans le navigateur.

## Répondre avec le Stream Deck

Dès qu'un exo ou un quiz est ouvert sur son visage, les 15 touches changent :

- **la réponse est un nombre entier** (une table, une addition…) : les chiffres de 1 à 0 sur les deux premières rangées ; en bas, ce que tu as tapé, **Effacer**, **OK**, **Indice** et **Fini** ;
- **sinon** (une énigme, un quiz, un nombre à virgule ou négatif) : les 4 réponses sur la première rangée, avec **Indice** ; en bas, **Passer** et **Fini** ;
- **après ta réponse** : **Juste !** ou **Raté…**, la bonne réponse, puis **Suivant** (dans une série) ou **Encore**, et **Fini** ;
- **à la fin d'une série** : ton score, **Encore** et **Fini**.

Les touches reprennent leur rôle habituel dès que l'exo est rangé, ou si tu ouvres un autre écran. L'écran tactile, le téléphone et le clavier répondent toujours en même temps.

<!-- son look -->
## Son look

Tu peux changer la forme de ses yeux, leur couleur, ses joues, et ce qu'il porte. Il garde son look partout : sur l'écran du Pi, sur ton téléphone, dans le Pixel de poche et sans Pi.

**Pour le changer**, sur ton téléphone, touche **Son look** sous les touches (après **Exos**). Dans l'appli Android, le menu l'ouvre aussi. En haut, Pixel en direct, dans le thème du moment. Une touche suffit : il met son nouveau look et se regarde dans un petit miroir (« Ça me va ? »).
- **Yeux :** ronds (comme avant), carrés, en amande, étoiles, cœurs, yeux de chat (la pupille fendue), lunettes rondes.
- **Couleurs :** neuf couleurs pour ses yeux et pour ses joues (bleu, turquoise, vert, jaune, orange, rouge, rose, violet, marron), celle du thème, et l'arc-en-ciel pour ses yeux (il bouge doucement).
- **Accessoires**, un par place. Sur la tête : chapeau haut-de-forme, casquette, couronne, antennes, bonnet, chapeau de fête, chapeau de sorcière, citrouille, bonnet de Père Noël, bonnet de nuit. Sur les yeux : lunettes de soleil. Sur le visage : moustache. Au cou : nœud papillon, écharpe, pyjama. Sur les oreilles : casque audio. Les accessoires achetés à **la boutique** s'y ajoutent, à leur place (voir « La boutique »). **Rien** vide une place. Et des tenues toutes prêtes : pour l'hiver, pour l'été, Halloween, Noël, la fête, très chic, le roi, musique, pour dormir.
- **Saisons :** les tenues de saison et le pyjama la nuit (voir plus bas).
- **Remettre comme avant** annule le dernier changement (huit fois de suite au plus). **Look de tous les jours** (touche deux fois) le remet comme au premier jour.

**Dans chaque thème, à sa façon :** des pixels qui brillent en Rétro, des points d'écran de console en LCD, des tubes de lumière en Néon, des crayons de couleur en Croquis, l'encre du Manga, des formes douces en Moderne. Il cligne des yeux, regarde partout et joue toutes ses humeurs ; ses yeux d'humeur passent avant (les cœurs quand il est amoureux, les étoiles quand il est excité, les lunettes noires quand il est fier). Ce qu'il porte bouge avec lui, et ne cache jamais ses yeux, sa bouche ni la ligne d'infos.

**Les couleurs en Rétro et en LCD :** Rétro devient un écran à phosphore de couleur, tes couleurs brillent comme sur un vieil écran. LCD devient une console de poche en couleur, aux couleurs un peu plus sombres. Le réglage **Écran tout vert** (en Rétro et en LCD seulement) garde les verts de l'écran : ses couleurs et ses habits deviennent des verts plus ou moins clairs.

**Les tenues de saison** viennent toutes seules (réglage **Tenues de saison**, allumé au départ) :
- en hiver (de décembre à février) : un bonnet et une écharpe ;
- en juillet et en août, ou un jour de grand soleil à 25 °C ou plus : des lunettes de soleil, de 9 h à 20 h ;
- pour Halloween (du 24 au 31 octobre) : un chapeau de sorcière ou une citrouille, un jour sur deux ;
- pour Noël (du 20 au 26 décembre) : le bonnet de Père Noël, et aussi pendant ses scènes de neige ;
- le Nouvel An (31 décembre et 1er janvier), son anniversaire et le jour de votre rencontre (quand Pixel les connaît) : un chapeau de fête.

Quand une tenue arrive, il la montre : la neige pour le bonnet, des chauves-souris à Halloween, des confettis pour la fête, le soleil pour les lunettes.

**Ce que tu choisis passe avant.** La saison habille seulement les places vides : s'il porte son chapeau haut-de-forme, il le garde à Noël, avec l'écharpe de l'hiver. Si tu lui enlèves son bonnet d'hiver (`enlève ton bonnet`), il reste sans bonnet jusqu'au lendemain. Pas de lunettes de soleil par-dessus ses lunettes.

**La nuit** (réglage **Pyjama la nuit**, allumé au départ) : quand il dort, il met son bonnet de nuit et son pyjama, et les enlève le matin. Ses lunettes de soleil et son casque restent sur la table de nuit, sa moustache reste. Avec son emploi du temps (**Ses habitudes**), il les met à l'heure de son coucher (pas pour la sieste : il la fait tout habillé) et les enlève à son réveil, sans scène à lui : c'est sa routine qui raconte (« Bientôt l'heure du dodo ! », « Bonjour ! »). Sans emploi du temps (éteint, ou l'horloge en pause du mode démo), il dort pendant ses heures calmes (son caractère : de 23 h à 6 h au départ), et le dit : « C'est l'heure du pyjama ! », puis « Debout ! ». Un chapeau mis la nuit attend le matin : « Je le mettrai demain ! ».

**En tapant :** `mets ton chapeau`, `enlève ton chapeau`, `enlève tout`, `yeux de chat`, `yeux en cœur`, `yeux bleus`, `joues roses`, `arc-en-ciel`, `mets tes lunettes`, `look normal`, `remets comme avant`, `habille-toi pour l'hiver` (ou pour l'été, Halloween, Noël, la fête, dormir). `look ?` dit comment il est. Une phrase qui ne change rien (`mets ton chapeau` quand il l'a déjà) ou une autre phrase (`j'aime ton chapeau`) part à Claude, comme avant. Ces mots marchent aussi sans Pi et dans Pixel Lab.

**Avec Claude :** il sait comment il est quand il lit l'état de Pixel, et il peut changer son look : « mets ta couronne », « fais-toi des yeux de chat verts ».

**Partout pareil :** le Pi garde son look au redémarrage (fichier `look.json` dans le dossier de données ; un fichier abîmé redonne le look de tous les jours). L'écran du Pi, ton téléphone, le Pixel de poche et son jumeau portent le même. Sans Pi, le téléphone garde le sien, en partant de celui du Pi ; relié au Pi, il reprend celui du Pi. Pour les autres pages : `window.PixelLook.get()` (son look et ce qu'il porte), `with(look, fn)` (dessiner avec un autre look) et `clean(look)`.

**Rapide :** sans look, son dessin coûte exactement pareil qu'avant. Ce qu'il porte est dessiné une fois par thème et par taille, puis recopié. Avec une tenue complète (yeux de chat arc-en-ciel, joues roses, chapeau, nœud, casque, moustache), une image coûte de 0,05 à 1,4 ms de plus sur un ordinateur, selon le thème. Pas encore mesuré sur le vrai Pi 4.

Dans Pixel Lab, le panneau **Son look** fait la même chose ; il fait aussi semblant d'être un autre jour (Halloween, Noël, le Nouvel An, l'hiver, l'été, son anniversaire) ou la nuit, et passe en revue tous les yeux et tous les accessoires.

**Ses fichiers :** `pixel/look.py` (les règles, les actions, les commandes, l'outil de Claude, `look.json`), `web/look.js` et `web/look.css` (les mêmes règles, le dessin dans les 6 thèmes, le panneau du téléphone), `web/scenes/look.js` (ses réactions), `web/lab/look-lab.js` (le panneau de Pixel Lab). Le pack de 52 animations a deux petits crochets (`pack52/pixel52.js`, `pack52/pixel52-themes.js`) : sans look, ils ne font rien.

Pour relancer ses tests :

```
python3 tests/test_look.py        # son serveur de démo sur le port 8406 (LOOK_PY_PORT=… pour un autre)
node tests/test_look.js           # port 8405 (LOOK_PORT=… pour un autre) ; il faut Playwright ; --shots DOSSIER pour les captures
```
<!-- fin de son look -->

<!-- ses habitudes -->
## Ses habitudes

Pixel a sa journée à lui : il se réveille le matin, fait la sieste si tu veux, se couche le soir. Il a ses jeux préférés, il rit de ses blagues, il a de petites peurs (jamais vraiment effrayantes) et il apprend tes phrases.

**Sa journée :**
- il se réveille à **7 h 30** et se couche à **21 h** (réglable), à l'heure du Pi. Le week-end peut avoir ses horaires (debout plus tard le samedi et le dimanche, au lit plus tard le vendredi et le samedi), et il peut faire une **sieste** (son début et sa durée) ;
- au réveil, il s'étire : « Aaaah… bien dormi ! Bonjour ! » ;
- 15 minutes avant le coucher, il bâille (« Bientôt l'heure du dodo ! »), se brosse les dents, demande sa veilleuse s'il a peur du noir, puis dit « Bonne nuit ! » et s'endort ;
- la nuit, il dort : son écran s'assombrit, avec des étoiles, la lune et des « zzz ». Touche-le : il marmonne (« Mmh… c'est la nuit… ») et se rendort ; une caresse le fait sourire en dormant. Les touches, la barre de commande et le menu rapide marchent comme d'habitude ;
- un coucher après minuit (`0 h 30`) et les changements d'heure marchent tout seuls.

**Sa nuit compte pour les autres :** ses heures calmes (son caractère) sont désormais sa nuit, de son coucher à son réveil ; son ventre dort pendant ce temps (Nourrir) ; pas d'envie de manger ni de question de maths proposée la nuit, et les notifications ne le réveillent pas. Pour les autres, une seule règle : il dort de son coucher (dès sa routine du soir, 15 minutes avant) à son réveil, et pendant sa sieste. Alors ses amis ne viennent pas et il ne part pas chez eux (une visite en cours se termine : son ami lui dit au revoir, ou il rentre de chez lui), il ne demande pas comment tu vas, il ne prend pas de photo et ne montre pas son album, le plateau des repas reste fermé ; son pyjama, lui, attend son coucher (pas la sieste). Les heures calmes que tu avais réglées dans **Caractère** deviennent son premier emploi du temps : rien n'est perdu. Si tu éteins **Il suit son emploi du temps**, il ne se couche plus jamais tout seul et les autres reprennent leur nuit d'avant (ses heures calmes, de 23 h à 6 h) ; pareil en mode démo et dans Pixel Lab, où son horloge est en pause.

**Ses mini-jeux**, sur l'écran du Pi, au doigt (de quelques secondes à une minute) :
- **Cache-cache** : il se cache derrière un bord de l'écran et passe un œil de temps en temps. Touche le bord où il est ! Trois manches ;
- **Pierre-feuille-ciseaux** : touche ta main, il montre la sienne ; le premier à 2 points gagne ;
- **Attrape-étoiles** : 30 secondes pour toucher les étoiles qui tombent (les dorées valent 3) ;
- **Simon** : il allume des cases (un cœur, une étoile, la lune, une note), tu refais la même suite, avec une case de plus à chaque tour.

Il a **deux jeux préférés** (tirés au sort au début, à changer avec ♥) : quand tu en choisis un, il saute de joie. Quand il s'ennuie, il te propose parfois de jouer (« On joue à cache-cache ? » : **Oui !** ou **Plus tard**), jamais la nuit, pas trop souvent, plus souvent s'il est énergique. Un jeu ne cache jamais un cast ni le menu rapide, et un exo ouvert pendant une partie passe devant : la partie attend, puis reprend où elle en était. Pas de partie pendant la visite d'un ami, ni quand il est parti chez lui (« Pas maintenant : Bip est là ! »), et pas de visite pendant une partie ; un coucou ou un autocollant arrivé pendant une partie attend sa fin pour se montrer, comme sa question « Comment tu vas ? ». Tous les écrans montrent la même partie, et chacun peut y jouer. À la fin : **Rejouer** ou **Fini** (sinon, elle se range toute seule). Une partie à la fois : **×** arrête celle en cours. Ses records sont gardés.

**Ce qui le fait rire** (tu choisis) : les chatouilles (tapote vite son visage, ou frotte-le), les blagues (une trentaine, pour les enfants : « Que dit une imprimante dans l'eau ? … J'ai papier ! »), les grimaces, les bruits rigolos, et gagner à un jeu. Plus il est farceur, plus il rit, parfois jusqu'au fou rire.

**Ses peurs**, chacune à cocher, jamais vraiment effrayantes :
- **l'orage** : quand la météo dit orage, un petit éclair, il sursaute et se cache en tremblant ;
- **le noir** : quand toutes les lumières s'éteignent pendant qu'il est réveillé ; au coucher, il demande sa veilleuse (une petite lune qui brille dans un coin) ;
- **les araignées** : de temps en temps, une petite araignée (de grands yeux, un sourire) descend sur son écran. Touche-la : elle remonte et s'en va ;
- **le vide** : sur le Pixel de poche, quand tu penches beaucoup le téléphone. Remets-le droit.

Quand il a peur, **caresse-le** : il est rassuré et prend du courage, un peu chaque jour. Jour après jour, sa peur diminue, jusqu'à « Même pas peur ! ».

**Ses expressions :** apprends-lui tes phrases pour un moment (bonjour, bonne nuit, quand il est content, merci, au revoir, bravo, quand il a faim) : il les dit de temps en temps à la place des siennes (une longue en deux bulles). Cinq par moment, 60 caractères au plus ; une adresse internet n'est pas une phrase. Elles restent sur le Pi et ne vont jamais à Claude.

**Pour tout régler :** sur ton téléphone, touche **Habitudes** sous les touches : son emploi du temps (et **Réveille-le** pendant sa sieste), ses jeux (♥ et **Jouer**), ce qui le fait rire, ses peurs et son courage, ses phrases (touche-en une pour qu'il la dise, **×** pour l'oublier). Dans **Caractère**, le bouton **Son emploi du temps** y mène.

**En tapant :**
- `on joue ?`, `joue avec moi`, `cache-cache`, `pierre feuille ciseaux` (ou `chifoumi`), `attrape les étoiles`, `simon`, `on rejoue` (juste après une partie), `stop` (pendant une partie) ;
- `raconte une blague`, `encore une blague`, `fais une grimace`, `fais un bruit rigolo` ;
- `dis bonjour comme ça : Salut les loulous !`, `quand tu es content, dis : Youpi !`, `pour dire bonne nuit, dis : Fais de beaux rêves`, `quand tu as faim, dis : J'ai un creux !`, `tes phrases`, `oublie ta phrase de bonjour`, `oublie tes phrases` ;
- `couche-toi à 20 h 30`, `réveil à 7 h`, `sieste à 14 h`, `pas de sieste`, `à quelle heure tu te couches ?`, `réveille-toi` (pendant sa sieste ; la nuit, il marmonne et se rendort).

Ces phrases-là seulement : le reste part à Claude, comme avant, et `joue cache-cache` reste son moment de vie « Coucou caché ».

**Avec Claude :** il sait s'il dort, connaît son emploi du temps et ses jeux préférés. Demande-lui « couche-toi à 20 h », « on fait un Simon ? » ou « raconte-moi une blague » : il peut le faire lui-même (la nuit, pas de jeu ni de blague). Il ne voit jamais les phrases que tu lui as apprises, et ne peut pas lui en apprendre : ses phrases, c'est toi (ou tes parents) qui les lui apprends, en les tapant ou dans le panneau **Habitudes**.

**Sans Pi** (Pixel sans Pi) : sa journée suit l'heure du téléphone. Il n'a peur de l'orage que si une météo est là (la ville que tu as tapée), et jamais du noir : sans Pi, pas de lampes à connaître.

**Dans Pixel Lab**, le panneau **Ses habitudes** : son horloge y est en pause (il reste réveillé, comme en mode démo ; pour ses amis, son album, ses souvenirs et son pyjama, sa nuit est alors celle de ses heures calmes) ; ses boutons font comme s'il était quelques secondes avant son réveil, sa sieste, son coucher, ses dents ou sa bonne nuit, lancent chaque jeu, chaque rire et chaque peur, et lui apprennent une phrase. Le panneau du téléphone est dessous.

**Ses fichiers :** `pixel/habitudes.py` (son emploi du temps, ses jeux, ses rires, ses peurs, ses phrases, gardés dans `habitudes.json`, lisible par toi seul ; un fichier abîmé ne bloque jamais le démarrage, et un fichier illisible est mis de côté, `habitudes.json.illisible`, jamais écrasé), `web/scenes/habitudes.js` (ses scènes, ses blagues et leurs dessins), `web/habitudes.js` et `web/habitudes.css` (les jeux sur l'écran, sa nuit, le panneau du téléphone, et les mêmes règles pour Pixel Lab et Pixel sans Pi), `web/lab/habitudes-lab.js` (le panneau de Pixel Lab).

Pour relancer ses tests :

```
python3 tests/test_habitudes.py      # sans serveur : horloges fixées, une nuit à cheval sur minuit, les changements d'heure
node tests/test_habitudes.js         # port 8420 (HABITUDES_PORT=… pour un autre) ; il faut Playwright ; --shots DOSSIER pour les captures
```
<!-- fin de ses habitudes -->

<!-- souvenirs -->
## Ses souvenirs, l'album et le carnet d'humeur

Pixel se souvient de toi. Il retient ton anniversaire et le jour de votre rencontre, garde tes records, prend des photos de ses meilleurs moments et, si tu veux, te demande chaque jour comment tu vas.

**Sur ton téléphone**, sous les touches : **Souvenirs** et **Album** ouvrent le même panneau, avec trois onglets. Dans l'appli Android, le menu (bouton retour) les ouvre aussi.

| Onglet | Ce qu'il y a |
| --- | --- |
| **Souvenirs** | ton anniversaire (le jour et le mois, jamais l'année), le jour de votre rencontre (le premier démarrage de Pixel, que tu peux changer), tes records, et vos souvenirs du plus récent au plus ancien : tu peux en ajouter un, l'épingler 📌 pour qu'il reste toujours, ou l'effacer. |
| **Carnet** | « Comment tu vas aujourd'hui ? » avec 5 têtes (Super, Bien, Bof, Triste, En colère) et, si tu veux, pourquoi (école, copains, famille, fatigue, sport, jeux, dehors, animaux) ; ta semaine et ton mois, une couleur par humeur ; ses réglages. |
| **Album** | **Prends une photo !**, toutes ses photos, chacune en grand (touche-la), ★ pour tes préférées, **Enregistrer** et **Supprimer**. |

**Ton anniversaire :** dis-le dans le panneau, ou tape `mon anniversaire c'est le 12 mars` (`je suis né le 1er mai`, `je suis née le 29 février`… marchent aussi). S'il ne le connaît pas, Pixel te le demande une fois, gentiment, quand tu es là : « C'est quand ton anniversaire ? ». Touche **Je te dis !**, puis le mois et le jour, ou **Plus tard** : il ne redemande jamais. Le jour venu, quand tu es devant lui, il fait la fête : un gâteau avec ses bougies, des confettis, des fanions et « Joyeux anniversaire, Léa ! » (avec le surnom que tu as choisi dans **Caractère**), puis il prend une photo de la fête. Né un 29 février ? Les autres années, c'est le 28 février. **Refaire la fête**, dans le panneau, la rejoue.

**Le jour de votre rencontre :** chaque mois, ce jour-là, « Ça fait 3 mois qu'on se connaît ! » (le 31 janvier devient le 28 février, puis le 31 mars). Chaque année, une vraie fête. Et à 100, 200, 300, 500 ou 1000 jours ensemble, il le remarque.

**Ses souvenirs :** ta meilleure série aux exos, ton record au défi chrono, tes trophées, son tout premier repas avec toi, la première visite d'un ami deviennent des souvenirs (et un nouveau record a sa photo, une visite aussi : la photo prise ensemble va avec le souvenir de cette visite-là). De temps en temps, quand tu es là, il en parle : « Tu te souviens de ta série de 12 bonnes réponses ? », « Plus que 5 dodos avant ton anniversaire ! ». Jamais plus d'une fois toutes les 2 heures, 3 fois par jour au plus, jamais la nuit, ni pendant une partie ou la visite d'un ami (il attend leur fin, comme pour un exo). Tape `tu te souviens ?` pour qu'il en raconte un. Il garde 200 souvenirs : les plus anciens s'en vont, jamais ceux que tu épingles.

**L'album :** tape `prends une photo` (ou touche **Prends une photo !**, ou demande-le à Claude) : il prend la pose (« Cheese ! »), flash, « Clic ! ». Il prend aussi des photos tout seul pour ses grands moments : ta fête d'anniversaire, un record, un trophée (et ceux des autres fonctions : une visite, un nouveau look…). Tape `montre l'album` : ses photos défilent sur son écran, comme des photos polaroïd, et l'album s'ouvre sur le téléphone où tu l'as tapé. 60 photos au plus : les plus anciennes s'en vont, jamais tes préférées (★, 30 au plus).
- seul l'écran du Pi prend les photos : une copie de son écran, en 800 × 480, de moins de 120 Ko ;
- jamais pendant un cast (rien de ce que tu envoies sur son écran n'est copié), seulement sur son visage, sans la ligne d'infos ni les bandeaux (ni ton agenda ni tes notifications sur les photos) ;
- jamais quand il dort (« Chut… je dors. On la prendra à mon réveil ! ») ni quand il est parti chez un ami ; pendant la visite d'un ami, si : ils posent tous les deux, puis la visite continue. `montre l'album` attend la fin d'un exo, d'une partie ou d'une visite, et pas la nuit ;
- elles restent sur le Pi, dans `~/.config/pixel/album/`, et ne s'ouvrent qu'avec le code d'accès, comme le reste.

**Le carnet d'humeur :** une fois par jour, à partir de 17 h (réglable, de 7 h à 20 h 30), dès le lendemain de votre rencontre, quand tu es devant lui, il te demande « Comment tu vas aujourd'hui ? », avec 5 grosses têtes sur son écran et dans le panneau. Il réagit avec gentillesse : il saute de joie pour une super journée ; pour une journée triste, il te fait un câlin (« Oh… je suis là. ») ; en colère, il respire avec toi. Jamais de leçon. Le lendemain, il y repense : « Hier, tu étais triste… Ça va mieux ? ». Tu peux aussi taper `je suis content`, `je suis contente`, `je suis triste`, `je suis fatigué`, `je suis en colère`… Il ne demande jamais la nuit (ni après 21 h, ni quand il dort : de son coucher à son réveil et pendant sa sieste, ou dans ses heures calmes s'il n'a pas d'emploi du temps), ni pendant une partie ou la visite d'un ami (il attend leur fin) ; **Plus tard** ou pas de réponse : il redemande une seule fois, une heure après au moins.
- **Ton carnet est privé.** Il reste sur Pixel, dans `~/.config/pixel/humeur.json` (sans Pi, sur ton téléphone) ; le téléphone relié au Pi ne le garde pas. Claude ne le voit jamais, sauf si tu allumes **Claude peut savoir comment je vais** (éteint au départ). **Effacer le carnet** efface tout.

**Sur l'écran du Pi, une chose à la fois** (l'ordre de « Le personnaliser ») : le menu rapide, puis ce que tu castes (rien de tout ça ne s'affiche ni ne répond par-dessus, et pas de photo), un exo ouvert, une partie, la visite d'un ami, puis l'album qui défile, la date d'anniversaire à choisir, sa question « Comment tu vas ? », ses propositions (un jeu, « Une petite question ? ») et sa nuit, et enfin l'assiette des repas, qui se range. Il ne propose pas d'exo pendant qu'il te pose sa question, et ne fait pas la fête par-dessus un exo, une partie ou une visite.

**Son caractère** (celui du jour, avec l'humeur du jour) s'y voit aussi : bavard, il parle plus souvent de vos souvenirs (taiseux, moins) ; câlin, il fait un énorme câlin les jours tristes (indépendant : « Je suis là, si tu as besoin. ») ; farceur, il fait une grimace pour la photo (sérieux : il se tient bien droit) ; énergique, il saute plus haut à ta fête ; grognon, il demande « Bon… et toi, ça va aujourd'hui ? ». À 50 partout, rien ne change.

**Avec Claude :** quand il lit l'état de Pixel, il connaît ton anniversaire, le jour de votre rencontre et tes records (ton humeur, seulement si tu le permets). Il peut retenir ton anniversaire, prendre une photo, et noter ton humeur si tu le lui dis et que tu l'as permis.

**Les autres fonctions** ajoutent leurs moments : `souvenirs.ajoute {type, texte, t}` (un souvenir, vérifié et limité) et, sur l'écran du Pi, `PixelAlbum.snap('ami')` (une photo). Elles lisent `souvenirs.fete` (`'anniversaire'`, `'rencontre'` ou rien) pour fêter avec lui.

**Sans Pi**, tout marche aussi sur le téléphone : ses souvenirs, le carnet, et l'album, gardé sur le téléphone (24 photos plus petites, en 640 × 384). Dans Pixel Lab, le panneau **Souvenirs** fait la fête, prend des photos (gardées dans la page), pose sa question et rejoue chaque réaction.

**Ses fichiers :** `pixel/souvenirs.py` (ses souvenirs et le carnet, gardés dans `souvenirs.json` et `humeur.json`, lisibles par toi seul ; un fichier abîmé ne bloque jamais le démarrage : une valeur d'un mauvais type est laissée de côté, un fichier illisible est mis de côté, `….json.illisible`, jamais écrasé, et l'autre fichier garde tout), `pixel/album.py` (les photos, `POST /api/album` et `GET /album/…`), `web/scenes/souvenirs.js` (ses scènes), `web/souvenirs.js` et `web/souvenirs.css` (son écran, le panneau du téléphone, les mêmes règles pour Pixel Lab et sans Pi), `web/album.js` (la prise des photos), `web/lab/souvenirs-lab.js` (le panneau de Pixel Lab).
<!-- fin des souvenirs -->

<!-- amis de Pixel -->
## Les amis de Pixel

Ton Pixel peut **rendre visite au Pixel d'un copain**, d'une maison à l'autre, comme le Pixel de poche part dans ton téléphone. Il sort de ton écran avec sa valise, arrive sur l'écran de son ami, à côté de lui, et ils jouent environ 3 minutes : bonjour, danse, « tape là », course, goûter, cache-cache, blague, bavardage, photo souvenir, et dodo côte à côte s'il est tard. Puis il rentre et te raconte : « J'ai joué avec Bip ! On a dansé, et on a fait la course ! » Le mode d'emploi complet, pour les parents aussi : [`docs/AMIS.md`](docs/AMIS.md).

**Devenir amis :** sur ton téléphone, **Amis** sous les touches ouvre **Ses amis**. **Créer mon code** donne un code d'ami : trois mots et un nombre (`lapin · soleil · tarte · 4271`), avec un QR code, valable 24 h et une seule fois. Ton copain le tape sur son Pixel (**Ajouter un ami**, ou `ajoute l'ami lapin soleil tarte 4271`) : les deux Pixels font la fête, ils sont amis. Un mot mal tapé est signalé tout de suite, avec le bon mot.

**Ensuite :** **Va le voir** (ou `va voir Bip`), **Coucou** (`dis coucou à Bip`), un des 12 **autocollants** (`envoie un cœur à Bip`), **Retirer** (les deux Pixels oublient l'amitié). Pendant qu'il est parti, ton écran montre une petite maison « Chez Bip », le temps qu'il reste et **Rappelle-le**. S'il ne trouve personne, il revient et dit pourquoi (« Bip n'a pas répondu… il doit dormir »). Tape `mes amis` pour la liste, `mon code d'ami` pour l'afficher en grand sur l'écran de Pixel. Claude peut lister ses amis, l'envoyer en visite et faire coucou (outil `pixel_friends`), jamais ajouter un ami ni écrire.

**Chez toi :** un ami entre, ton Pixel se pousse à gauche, ils jouent, chacun son nom dessous, le visiteur avec le look qu'il a choisi, habillé par la saison et la météo de chez toi, dans les couleurs de ton thème. Touche-le : il rigole. Personne ne vient quand ton Pixel dort (de son coucher à son réveil, pendant sa sieste ; sans emploi du temps, ses heures calmes), pendant un cast, un exo ou une partie, et il ne part pas en visite pendant une partie. S'il s'endort pendant une visite, son ami lui dit au revoir ; s'il est parti chez lui, il rentre. Une blague, un repas, une photo ou un nouveau look pendant une visite : il le fait, son ami le regarde, puis ils continuent. Sur l'écran du Pi, une chose à la fois : ce que tu castes, le menu rapide, un exo ouvert et une partie passent devant une visite, qui attend dessous ; sa question « Comment tu vas ? », l'album, l'assiette et les questions de maths attendent la fin de la visite.

**Les parents :** **Accepter les visites**, **Me demander avant** (« Bip veut venir jouer ! » : **Non merci** / **Oui !** sur l'écran ou le téléphone) et l'interrupteur **Amis**, qui coupe tout. Verrou sur le Pi : `enabled = false` dans `[amis]` de `config.toml`. Le journal garde les 30 dernières choses. Seuls les Pixels qui ont échangé un code se joignent ; aucun texte libre, aucune photo, aucune position, aucun prénom ne passe entre deux maisons : seulement le nom des Pixels, leur look choisi (jamais ce qu'il porte en ce moment : son pyjama dirait l'heure de son coucher), des coucous, 12 autocollants et les visites (ce qu'un ami apprend, exactement : `docs/AMIS.md`). 20 amis au plus, et tout est limité (coucous, messages par jour, une visite à la fois), aussi ce qu'un Pixel ami peut faire faire au tien : ses demandes de visite écoutées 20 fois par heure au plus, 5 minutes de repos après une visite (`repos_secondes`), un souvenir et une photo par jour et par ami. Personne ne prend la place d'un ami avec son numéro.

**Sans serveur à nous, sans rien ouvrir sur ta box :** les Pixels se parlent par un relais compatible ntfy (ntfy.sh au départ, ou le tien : `relay = "…"` dans `[amis]`). Tant que ton Pixel n'a pas d'ami, il ne le contacte même pas. Tout ce qui y passe est chiffré de bout en bout (AES-GCM ; clés tirées d'un échange X25519 et du code, étiré par scrypt puis HKDF ; le code ne voyage jamais) et signé, complété à l'une de trois tailles (le relais ne reconnaît pas un coucou d'une visite) ; un message modifié, rejoué, trop vieux ou pas pour lui est jeté. Le relais voit quand même qui parle à qui et quand (et `docs/AMIS.md` dit honnêtement la limite du code d'ami). Il faut le paquet Python `cryptography` (installé par `deploy/install.sh`). Gardé sur le Pi dans `~/.config/pixel/amis.json` (lisible par toi seul : il contient les clés).

**Sans Pi**, l'appli Android n'a pas encore d'amis (ils vivent sur le Pi). **Dans Pixel Lab**, le panneau **Les amis** a un ami de démo, **Bip**, joué par la page : fais-le venir, envoie Pixel chez lui, joue chaque scène à deux.

**Vérifié** (`test_amis.py`, `test_amis.js`, avec un faux relais, jamais ntfy.sh) : les codes (40 bits, tapés n'importe comment, une faute signalée), la boîte chiffrée (un bit changé, un autre sujet, une autre clé : refusé), aucune connexion sans ami, deux serveurs qui deviennent amis sans qu'un seul mot passe en clair dans le relais, un code utilisé une fois, les messages rejoués (même après un redémarrage), trop vieux, du futur, renvoyés à leur auteur ou pour un autre : refusés ; les limites (un flot de messages jeté avant d'être lu, les coucous, le compte du jour) ; les visites dans les deux sens, leur programme et les souvenirs ; les refus (il dort : `habitudes` ou ses heures calmes, cast, exo, visites fermées) ; « Me demander avant » (oui, non, pas de réponse) ; « Rappelle-le » ; partir en même temps ; un relais qui coupe, ne répond plus ou refuse ; le Pi d'un ami éteint ; retirer un ami (les deux oublient) ; l'interrupteur des parents ; `amis.json` (0600, cassé : mis de côté, une valeur d'un mauvais type : laissée de côté) ; les commandes et l'outil de Claude ; ce qu'un Pixel ami qui ne respecte aucune règle peut faire faire au tien (400 demandes de visite : 20 réponses ; le repos après une visite ; un souvenir et une photo par jour ; `amis.json` écrit toutes les 10 s au plus) ; une amitié avec le numéro d'un ami déjà là, refusée des deux côtés ; la carte sans ce qu'il porte ; les codes limités et scrypt un à la fois ; les tailles sur le relais ; des chiffres autres que 0-9. Dans Chromium, deux serveurs de démo : devenir amis depuis les deux téléphones (390 × 844), la visite sur l'écran de l'hôte (800 × 480) dans plusieurs thèmes, un cast et un exo par-dessus, la maison « Chez Bip » et le retour qui raconte, « Me demander avant » et « Rappelle-le » au doigt, l'ami de démo de Pixel Lab.

```
python3 tests/test_amis.py           # le faux relais sur le port 8460 (AMIS_PY_PORT=… pour un autre)
node tests/test_amis.js              # faux relais 8461, serveurs 8462 et 8463 (AMIS_RELAY_PORT, AMIS_A_PORT, AMIS_B_PORT) ; --shots DOSSIER
```
<!-- fin des amis de Pixel -->

<!-- boutique -->
## La boutique

Pixel a une **boutique**. Tu gagnes des **pièces** en faisant des choses avec lui, et tu les dépenses en accessoires qu'il porte sur son visage : oreilles de chat, auréole, lunettes cœur, monocle, cravate, fleur… C'est une garde-robe, pas un casino : rien ne s'achète avec du vrai argent, un accessoire acheté est à lui pour toujours, et on ne te reprend jamais de pièces.

![Pixel et ses accessoires dans les 6 thèmes](preview-boutique.png)

**Gagner des pièces.** Pixel commence avec 20 pièces. Ensuite :

| Ce que tu fais | Pièces |
| --- | --- |
| Un exo de maths réussi | 2 (1 au deuxième essai) |
| L'objectif d'exos du jour | 10 |
| Un repas qu'il mange | 1 (2 pour son plat préféré) |
| Un minuteur de travail terminé | 1 par tranche de 5 minutes, 10 au plus (25 minutes : 5) |
| Le cadeau du jour | 5, une fois par jour |

Quand tu en gagnes, « +2 » monte un instant en haut à gauche de son écran. Il n'y a pas de pièces à gagner en attendant : il faut faire quelque chose avec lui.

**Les 14 accessoires de la boutique :**

| Endroit | Accessoires (prix en pièces) |
| --- | --- |
| Sur la tête | Oreilles de chat (35), Oreilles d'ours (35), Antenne cœur (45), Auréole (80) |
| Sur les yeux | Lunettes rondes (20), Lunettes 3D (25), Monocle (45), Lunettes cœur (50), Masque de héros (55) |
| Au cou | Cravate (20), Médaille (50) |
| Sur le visage | Pansement (5), Fleur (10), Étoile sur la joue (15) |

Les oreilles de chat, les oreilles d'ours et l'antenne cœur sont celles du kit mignon à imprimer (`cute-kit/`). Tout le catalogue coûte 535 pièces.

**C'est « Son look » qui l'habille.** Ce que tu achètes rejoint ses accessoires de « Son look », qui sont gratuits (casquette, couronne, haut-de-forme, bonnet, lunettes de soleil, moustache, nœud papillon, écharpe…). Il porte **un seul objet par endroit**, qu'il vienne de la boutique ou de « Son look » : ses oreilles de chat prennent la place de son haut-de-forme, et l'inverse. Jamais deux chapeaux l'un sur l'autre. Les tenues de saison n'habillent que les endroits vides, et la nuit, son bonnet de nuit prend la place d'un chapeau et ses lunettes vont sur la table de nuit, comme pour ses autres accessoires. « Son look » ne met jamais un accessoire de la boutique qui n'a pas été acheté.

**Essayer, acheter, porter.** Touche un accessoire qu'il n'a pas : il l'**essaie** pendant 8 secondes, sur ton écran seulement. Touche-le encore : il est **acheté**, Pixel le met tout de suite et il est tout content (« Trop la classe ! »). S'il te manque des pièces, il l'essaie quand même, et l'appli te dit combien il en manque. Un accessoire à lui : une touche le met, une autre l'enlève. Un nouvel accessoire prend la place de ce qu'il portait au même endroit.

- **Sur ton téléphone :** le bouton **Boutique**, sous les touches, juste après **Son look**. Le panneau montre tes pièces, le cadeau du jour, les accessoires par endroit, comment gagner des pièces et tes dernières pièces gagnées. Quand il y a la place, il s'arrête sous l'écran de Pixel : tu le vois essayer. Un point sur le bouton : le cadeau du jour t'attend.
- **Sur l'écran du Pi et le Pixel de poche :** un petit chapeau sur le bord gauche, en bas, le jumeau de l'assiette des repas. Touche-le : le plateau des accessoires monte. Il se range tout seul après 20 secondes, ou quand tu touches au-dessus.
- **Au clavier :** `boutique`, `mes pièces`, `cadeau`, `achète le monocle`, `mets les lunettes cœur`, `enlève la cravate`, `enlève tout` (celui de « Son look » : tout s'enlève, ses accessoires gratuits aussi). Un accessoire doit être nommé : « mets la table » part toujours à Claude.
- **Avec Claude :** il voit tes pièces et sa garde-robe. Il peut mettre ou enlever un accessoire que Pixel possède (« mets ta cravate »). Il n'achète rien.

**Sur son visage.** Les accessoires sont dessinés dans les 6 thèmes, en gros pixels en Rétro et en LCD. Ils suivent sa tête : quand il danse, penche la tête ou part se promener, son chapeau vient avec lui. Les verres teintés laissent voir ses yeux. Pendant l'essayage, le chapeau qu'il porte s'écarte un instant.

**Sans Pi**, sa bourse et sa garde-robe vivent sur le téléphone ; le Pi relié, le téléphone reprend les siennes (voir « Pixel sans Pi »).

Dans Pixel Lab, le panneau **Boutique** essaie et achète chaque accessoire, règle ses pièces, rouvre le cadeau, joue ses quatre réactions et ouvre le plateau du Pi.

**Ses fichiers :** `pixel/boutique.py` (ses pièces et ce qu'il possède, gardés dans `boutique.json` ; ce qu'il porte est dans `look.json`, avec « Son look » ; un fichier abîmé ou modifié à la main ne bloque jamais le démarrage), `web/scenes/boutique.js` (le catalogue, les dessins et ses quatre réactions), `web/boutique.js` et `web/boutique.css` (le plateau du Pi, le panneau du téléphone, les pièces gagnées à l'écran), `web/lab/boutique-lab.js`. Pour ajouter un accessoire : une ligne `B('id', 'Nom', 'son nom', 'endroit', prix, [cadre], dessin)` dans `web/scenes/boutique.js` ; le serveur, « Son look », le labo et le panneau du téléphone le prennent tout seuls (le plateau du Pi en montre 24 au plus). Son identifiant ne doit pas être celui d'un objet de « Son look ».

**Dans l'appli Android**, la boutique est dans le menu (**La boutique**), avec ou sans Pi.

**Vérifié** (`test_boutique.py`, `test_boutique.js`) : le catalogue lu depuis le pack (14 accessoires, 4 endroits, aucun en double avec « Son look ») ; les pièces (le départ, chaque façon d'en gagner, le cadeau une fois par jour et de nouveau après minuit, jamais plus de 99 999) ; un repas refusé, une pause ou un minuteur de 3 minutes ne rapportent rien ; acheter (assez de pièces ou non), porter (un seul par endroit), enlever ; avec « Son look » : il porte ce qui est acheté, ses objets gratuits prennent la même place (jamais deux chapeaux), le pyjama de la nuit, rien de ce qui n'est pas acheté, un `boutique.json` perdu qui enlève ce qu'il ne possède plus ; les commandes, et celles qui n'en sont pas (« mets la table », « achète du pain » partent à Claude, « donne-lui une pomme » reste un repas) ; l'outil de Claude (il n'achète jamais) ; `boutique.json` gardé après un redémarrage, et dix fichiers abîmés qui ne l'empêchent pas de démarrer. Dans le navigateur : les mêmes commandes donnent la même bourse et la même tenue sur le serveur et sur son miroir du labo ; chaque accessoire a son dessin dans les 6 thèmes ; sur l'écran du Pi, le petit chapeau, le plateau, l'essayage, l'achat, la réaction de Pixel, le plateau des repas et celui de la boutique jamais ouverts ensemble ; ses accessoires dessinés à chaque image dans les 6 thèmes, et son chapeau qui suit sa tête quand il danse ; sur le téléphone, le panneau (essayer, acheter, mettre, enlever, pas assez de pièces), sans défilement horizontal et avec des boutons d'au moins 44 px dans les 6 thèmes.

Pour relancer ses tests :

```
python3 tests/test_boutique.py       # son propre serveur de démo sur le port 8176 (BOUTIQUE_PY_PORT=… pour un autre)
node tests/test_boutique.js          # port 8177 (BOUTIQUE_PORT=… pour un autre) ; il faut Playwright ; --shots DOSSIER pour les captures
```
<!-- fin de la boutique -->

## Tes agendas (Google et Samsung)

Sur ton téléphone, dans l'appli, touche **Agendas** (sous le clavier). La page te guide.

- **Google Agenda :** colle l'« adresse secrète au format iCal » de ton agenda. Tu la trouves sur un ordinateur, dans les paramètres de Google Agenda, rubrique « Intégrer l'agenda ». Les changements arrivent sur Pixel toutes les 10 minutes, ou tout de suite avec « Actualiser ».
- **Agenda Samsung :** il affiche aussi les agendas de ton compte Google. Crée tes rendez-vous dans un agenda Google (pas « Samsung » ni « Téléphone ») : ils arrivent sur Pixel tout seuls.
- **Rendez-vous seulement dans l'agenda Samsung :** si l'appli te propose de les partager ou de les exporter en fichier .ics (ou .vcs), importe ce fichier sur la même page. C'est une copie : réimporte-le pour le mettre à jour.
- **Autres agendas :** toute adresse .ics ou webcal:// marche aussi (iCloud, Outlook, Proton…).

Les adresses restent sur le Pi (fichier privé), et les écrans n'affichent que le nom de chaque agenda.

## Essayer sur ton ordinateur (mode démo)

Lampes, météo, agenda, Claude et Codex sont alors faux, mais tout s'affiche et réagit :

```bash
cd pixel-app
pip install -r requirements.txt
python server.py --demo
```

Ouvre ensuite <http://localhost:8080> pour la version téléphone, ou <http://localhost:8080/?kiosk=1> pour l'écran de Pixel.

## Tester les animations : Pixel Lab

Le labo d'essai : chaque thème, chaque humeur, les 10 écrans et tous les événements (notification, Claude, Codex, minuteur, veille, démarrage…), avec ralenti, pause et un test du vrai écran 7 pouces (couleurs, bords, toucher, images par seconde). Il est dessiné par le vrai code de Pixel, avec de fausses données. Ses panneaux **Personnalité**, **Caractère**, **Nourrir** et **Exos de maths** se suivent : tout ce qui fait son caractère au même endroit.

- **Sur ton ordinateur :** lance le mode démo ci-dessus, puis ouvre <http://localhost:8080/lab>.
- **Sur le Pi, en plein écran :** `chromium-browser --kiosk "http://localhost:8080/lab?kiosk=1"`. Appuie 1 seconde sur l'écran pour ouvrir le menu.

Tout est expliqué dans [web/lab/README.md](web/lab/README.md).

## Économie d'images

Pixel ne redessine son écran 60 fois par seconde que quand ça bouge vite : quand tu le touches (et 2,5 secondes après), quand l'écran ou le thème change, pendant un bandeau et pendant les animations rapides. Le reste du temps :

| Quoi | Images par seconde |
| --- | --- |
| Visage en Moderne, Manga, Néon, Croquis : animations d'attente | 30 |
| Visage en Rétro et LCD (ton pack y est dessiné à 20 images par seconde) | 24 |
| Météo, Claude au repos, Codex au travail, minuteur lancé | 20 à 30 |
| Veille | 15 |
| Écrans immobiles : Agenda, Réglages, Système, Lumières… (20 en Néon et Moderne, dont le décor bouge) | 10 |

Une nouvelle info du serveur s'affiche tout de suite. Mesuré dans Chromium, sur un PC : le processeur utilisé pour l'affichage baisse de 40 à 70 % selon l'écran. Sur le Pi, il chauffe moins et laisse plus de place à Claude et Codex.

Pour tout repasser à 60 images par seconde, ajoute `&fps=full` à l'adresse de l'écran (`http://localhost:8080/?kiosk=1&fps=full` dans `deploy/kiosk.sh`). Dans Pixel Lab, c'est le bouton **Économie d'images**.

## Installer sur le Raspberry Pi

Il faut Raspberry Pi OS avec le bureau (Bookworm ou plus récent), et ce dépôt copié dans ton dossier personnel.

```bash
cd ~/Pixel-ai-dashboard/pixel-app
sh deploy/install.sh
```

Le script fait 5 choses :
1. Il installe les paquets nécessaires.
2. Il crée un environnement Python, avec Vosk et son modèle français pour le micro.
3. Il autorise l'accès au Stream Deck et à la luminosité de l'écran.
4. Il lance le serveur au démarrage, et lui permet d'éteindre le Pi et de choisir son Wi-Fi.
5. Il ouvre l'écran de Pixel en plein écran à l'ouverture de session.

**Ensuite :**

1. **La clé Claude :** crée une clé sur la console Anthropic, puis écris-la dans `/etc/pixel.env` :
   ```bash
   sudo nano /etc/pixel.env       # ANTHROPIC_API_KEY=sk-ant-...
   ```
   Sans clé, Claude reste en mode démo. Tu peux aussi la donner depuis ton téléphone, sans SSH : **Réglages du Pi**, avec le code que Pixel affiche (voir « Un tag NFC sur Pixel »).

   **Ou ton abonnement Claude** (Pro ou Max), sans clé API :
   1. Sur n'importe quel ordinateur où Claude Code est installé (sur le Pi : `curl -fsSL https://claude.ai/install.sh | bash`), lance `claude setup-token`. Connecte-toi dans le navigateur. Il affiche un jeton valable un an.
   2. Écris-le dans `/etc/pixel.env` sur une ligne `CLAUDE_CODE_OAUTH_TOKEN=...`, sans espace : un jeton affiché sur plusieurs lignes se copie parfois avec des espaces.
   3. Relance `sh deploy/install.sh`. Le script ajoute le SDK Claude Agent, environ 400 Mo.

   Pixel prend l'abonnement quand il trouve ce jeton et pas de clé API. Pour choisir toi-même, mets `backend = "abonnement"` ou `backend = "api"` dans `[claude]` de `config.toml`.

   Avec l'abonnement, ses réponses comptent dans les mêmes limites que claude.ai et Claude Code. Pixel bâille quand le quota est épuisé et te dit à quelle heure il revient. Garde son code d'accès pour toi : si quelqu'un d'autre lui parle, c'est ton abonnement qui répond.
2. **Tes réglages :** ouvre `config.toml` pour indiquer ta ville et le dossier de projet de Codex. Tes agendas s'ajoutent depuis ton téléphone (voir « Tes agendas »).
3. **Codex :** installe-le (`npm i -g @openai/codex`), puis connecte-toi une fois (`codex login`). Ou mets `OPENAI_API_KEY=...` dans `/etc/pixel.env`. La commande lancée se règle dans `[codex] command` de `config.toml`. Tu peux y mettre Claude Code à la place.
4. **Hue :** sur Pixel, ouvre **Réglages**, touche **Associer Hue**, puis appuie sur le bouton du pont dans les 30 secondes.
5. Redémarre : `sudo reboot`.

### Mettre à jour un Pi déjà installé

**Depuis son écran :** **Réglages**, puis **Mises à jour**. Pixel compare sa version à la branche `main` de ce dépôt, montre les nouveautés, et **Installer** fait le reste. Il redémarre tout seul en quelques secondes, et les pages ouvertes se rechargent. Le téléphone relié peut le faire aussi.

- Il regarde aussi tout seul, toutes les 6 heures : un point sur la carte à la roue dit qu'il y a du nouveau. Il n'installe jamais rien sans qu'on touche **Installer**. Pour qu'il ne regarde plus tout seul : `auto = false` dans `[maj]` de `config.toml`.
- Il n'écrase rien de ce qui a été changé à la main sur le Pi. Si un de ces fichiers gêne, il le dit et garde sa version.
- Une version qui ne se charge pas, ou qui plante trois fois au démarrage, est annulée : celle d'avant revient, et il attend la suivante. Débranché en pleine copie, il remet tout en ordre au démarrage.
- Rarement, il reste une étape : redémarrer le Pi (il propose le bouton), ou relancer `sh deploy/install.sh`, qui demande le mot de passe.

**À la main**, et la première fois sur un Pi d'avant cette version :

```bash
cd ~/Pixel-ai-dashboard
git fetch origin main && git merge --ff-only FETCH_HEAD
sudo reboot
```

Tes réglages, tes pièces et ses souvenirs restent : ils sont dans `~/.config/pixel`, pas dans le dépôt. Le téléphone relié n'a rien à installer pour voir la nouvelle interface, elle vient du Pi. L'appli Android 1.6 ajoute la carte École (ton agenda et ton bus) et la nouvelle interface sans Pi.

## Démarrage discret et écran noir

**Le bureau du Pi se voit avant Pixel ?** C'est normal au départ : Pixel est une page que le bureau ouvre en plein écran. `sh deploy/demarrage.sh enable`, puis **Redémarrer** : l'écran reste noir jusqu'à la première image de Pixel (voir « Options sur le Pi »). Une fois Pixel affiché, la flèche de la souris ne se montre nulle part.

**Au quotidien**, fais glisser ton doigt du haut vers le bas de l'écran du Pi et touche **Écran noir**. Un toucher ou une touche du clavier réveille l'affichage sans relancer le Pi ni l'écran Freenove. Cette option couvre l'image en noir. Le rétroéclairage peut rester allumé et le Pi continue à fonctionner, y compris le son, le minuteur et les connexions. Le bouton physique conserve sa fonction d'alimentation.

**Si tu vois le logo Freenove**, compare un démarrage après avoir rebranché l'alimentation avec **Redémarrer** dans le menu, en laissant le 5 V branché. Un logo affiché par la carte de l'écran avant Linux échappe aux commandes du Pi. La [notice des modèles 5 et 7 pouces](https://docs.freenove.com/projects/fnk0078/en/latest/fnk0078/codes/tutorial/5_7_inch.html) et la [FAQ Freenove](https://docs.freenove.com/projects/fnk0078/en/latest/fnk0078/codes/tutorial/FAQS.html#how-to-adjust-backlight-brightness) décrivent le rétroéclairage sans donner de commande pour désactiver le logo. Si ta carte dispose d'un interrupteur **Backlight**, tu peux tester un démarrage avec le rétroéclairage coupé, puis le rallumer une fois Pixel prêt. Sur certaines variantes à poussoir, Freenove indique un appui long pour couper et un autre appui pour rallumer. Ne change ni les fils ni le pilote graphique pour ce test.

### Options sur le Pi

Sur Raspberry Pi OS avec bureau et ouverture de session automatique, utilise le compte qui lance Pixel. Le script se lance depuis le dossier `pixel-app` de l'installation. Il ne redémarre jamais le Pi lui-même.

| Commande | Effet au prochain lancement |
| --- | --- |
| `sh deploy/demarrage.sh check` | Affiche les réglages envisagés et le rétroéclairage détecté, sans rien modifier. |
| `sh deploy/demarrage.sh direct` | Remplace le diagnostic vert par le réveil de Pixel. Modifie seulement un réglage du compte, sans privilèges. |
| `sh deploy/demarrage.sh enable` | Active le réveil direct, réduit les messages système et tente de masquer le bureau si le pilote le permet. Le script utilise `sudo` pour les réglages système. |
| `sh deploy/demarrage.sh disable` | Désactive le masquage, restaure les fichiers sauvegardés et remet le lancement classique. |

Après `enable` ou `disable`, choisis **Redémarrer** dans le menu du Pi pour voir le résultat. Tu peux toujours rejouer le diagnostic avec **Système → Démarrage**. Pour essayer uniquement l'interface dans un navigateur, ouvre `http://localhost:8080/?kiosk=1&startup=direct` sur la machine du serveur.

### Ce qui change au démarrage

- **Firmware et Linux.** Le script sauvegarde les deux fichiers de `/boot/firmware` dans `/var/lib/pixel-quiet-boot.json`. Il ajoute [`disable_splash=1`](https://www.raspberrypi.com/documentation/computers/config_txt.html#disable_splash) à `config.txt`, retire `splash` de `cmdline.txt` et règle `quiet logo.nologo vt.global_cursor_default=0 systemd.show_status=false`. Les autres paramètres, notamment le disque racine et le bouton GPIO, sont conservés. Si tu as modifié ces fichiers entre-temps, la restauration s'arrête pour préserver tes changements.
- **Bureau.** Si un seul rétroéclairage est accessible au compte, Pixel installe le service facultatif `pixel-curtain@<utilisateur>.service`. Avant la session graphique, celui-ci tente de mettre la luminosité à zéro, puis rétablit sa valeur après la première image de Pixel ou au bout de 60 secondes. Seule la page locale peut donner ce signal. En cas d'échec du serveur, le lanceur laisse le bureau accessible. Plusieurs sorties actives, un pilote absent ou une luminosité minimale encore visible peuvent laisser apparaître le bureau. La session graphique habituelle reste en place.
- **Interface.** Le navigateur garde un fond noir jusqu'au premier dessin. Si la connexion tarde plus de 12 secondes, le message de connexion redevient visible dès que le rétroéclairage le permet. Le kiosque utilise le fichier `~/.config/pixel/startup-direct`. Le téléphone garde son interface habituelle.

En cas de souci, ouvre un terminal sur le Pi ou en SSH et lance `sh deploy/demarrage.sh disable` depuis `pixel-app`. Si la luminosité ne revient pas, vérifie aussi la position du bouton **Backlight** et le journal avec `journalctl -b -u "pixel-curtain@$USER.service"`.

## Coût

L'appli est gratuite. Les réponses de Claude sont facturées à l'usage sur ton compte API Anthropic. Dans `config.toml`, partie `[claude]` :

- `model` : le modèle des discussions. `config.example.toml` propose Claude Haiku 5.5, rapide et très peu cher ; sans cette ligne, c'est Claude Opus 5.5. L'effort est bas (`effort = "low"`), pour des réponses rapides et courtes ;
- `exos_model` : le modèle qui écrit les quiz sur mesure, Claude Sonnet 5.5 au départ ;
- `budget_eur` : le plafond du mois, en euros (par exemple `30`). Pixel compte ce que coûte chaque réponse, d'après les prix publics de chaque modèle ; à 80 %, il te prévient ; une fois le plafond atteint, il n'appelle plus Claude jusqu'au 1er du mois et le dit. Demande-lui « il reste combien de budget ? ». Le compte est gardé dans `~/.config/pixel/budget.json`.

Ce compte est une estimation faite sur le Pi (les prix sont en dollars : `usd_eur` règle le cours). Le vrai plafond, celui qui ne peut pas être dépassé, se règle dans la Console Claude : une limite de dépense sur l'espace de travail de ta clé.

Si Claude refuse une demande pour raison de sécurité, l'API réessaie toute seule avec un autre modèle (pas avec Haiku, qui n'a pas ce secours : Pixel dit alors qu'il ne peut pas répondre).

Avec ton abonnement Claude, rien n'est facturé en plus : les réponses comptent dans ton quota. Le modèle est alors Claude Sonnet 5.5 (`abonnement_model`), plus léger qu'Opus, pour que ton quota dure plus longtemps. Pixel envoie sa consigne courte et ses propres outils seulement, soit environ 400 jetons par message.

## Vérifications faites

Testé sur ordinateur, avec les tests du dossier `tests/` :
- **Le micro** (`test_voix.py`, de fausses oreilles et pas de serveur ; `--wav` y ajoute le vrai Vosk sur un enregistrement) : sa tête « À l'écoute », les mots au fur et à mesure, l'arrêt tout seul après le silence, les mots envoyés comme une phrase tapée ; une touche l'arrête (ce qu'il a entendu part quand même) ; rien entendu : il le dit, rien n'est envoyé ; la durée maximale ; sans Vosk, sans modèle, sans micro, coupé dans `config.toml` : il dit pourquoi ; un micro qui lâche en route. Dans Chromium (serveur de démo) : les boutons de droite au-dessus de l'assiette, Réglages ouvre le menu rapide, Agenda son écran, le micro écoute puis joue « fais le poisson ».
- **La page du tag NFC** (`test_nfc.py`, avec un serveur de démo, comme un téléphone) : la page sans code d'accès (sauf pour un ancien tag qui l'a), le lien de l'appli ; le code sur l'écran de Pixel (6 chiffres, le même tant qu'il est là, jamais par-dessus un cast, refusé d'une touche puis rien pendant un moment, 5 essais, plus de code pour un téléphone après 30 codes faux) ; le bon code (avec ou sans espace) : la session, le code d'accès, la carte retirée, « TÉLÉPHONE RELIÉ » ; les réglages refusés sans session ; un réseau Wi-Fi rejoint depuis la page ; la clé API (une qui n'en est pas une refusée, la bonne gardée dans `claude.env` en 0600, jamais dans une réponse, l'état, la page ni le journal, relue au démarrage) ; une page d'un autre site refusée (son Origin), du JSON seulement. Dans Chromium : la carte du code sur l'écran du Pi, la page en taille téléphone, le code tapé, le Wi-Fi et la clé (fausse puis bonne).
- **Les mises à jour** (`test_maj.py`, sans serveur ; `test_cartes_maj.js`, avec le vrai serveur et sa page) : à jour, nouveautés, pas d'Internet ; rien d'écrasé de ce qui a été fait à la main ; une version cassée ou une panne de courant : retour à celle d'avant.
- **Son propre Wi-Fi** (`test_borne.py`, sans serveur) : ouvert et fermé à la demande, ou tout seul sans réseau ; un mauvais puis un bon mot de passe ; rien de laissé derrière ; sans le droit, il le dit. Dans Chromium, `test_cartes_carton.js` : ses cartons, et la page du téléphone sur ce Wi-Fi.
- **Le Wi-Fi** (`test_wifi.py`, sans serveur, avec un faux NetworkManager) : les lignes de `nmcli` (un `:` dans le nom d'un réseau, les cadenas WPA2, WPA3, WEP, entreprise, un nom vu par plusieurs bornes, les réseaux cachés) ; le réseau où il est, avec ou sans câble, et depuis quand il n'en a plus ; un réseau ouvert, un nouveau avec son mot de passe, un mot de passe refusé (aucun profil gardé), un réseau connu, un réseau connu dont le mot de passe a changé (un mauvais : l'ancien profil reste tel quel ; le bon : il le remplace), entreprise et WEP refusés, un mot de passe trop court refusé avant `nmcli`, un réseau hors de portée, un seul à la fois ; sans la règle polkit, sans `nmcli`, un `nmcli` qui ne répond plus ; le mot de passe jamais dans l'état, le journal ni une notification. Dans Chromium (serveur de démo) : le menu rapide, la ligne de Système et « Pas de Wi-Fi » ouvrent l'écran, un mauvais puis le bon mot de passe tapés au clavier de l'écran (chiffres et signes compris), la fermeture toute seule après la connexion, la barre de commande rendue intacte ; sur le téléphone, le champ masqué et Échap.
- **Commandes et accès** (`test_pixel.py`) : lampes, scènes, minuteur, écrans, Claude et Codex en démo, refus d'un appareil sans code d'accès. Chaque thème : choix dans Réglages, touches *Thème −* et *Thème +*, commande `thème …`, choix gardé après un redémarrage (avec les 6 thèmes activés). Sans réglage `themes` : Rétro seul, les autres refusés avec un message, pas de touches de thème, pas d'outil de thème pour Claude. Chaque humeur avec `humeur …`.
- **Données réelles** (`test_real.py`) : la vraie météo d'Open-Meteo, un agenda iCal avec un événement sur la journée et un événement répété, et les 15 touches du Stream Deck dessinées dans chaque thème.
- **Agendas** (`test_agenda.py`) : un agenda Google (heure de Paris, événement répété, vacances sur plusieurs jours, soirée après minuit, événement annulé), un fichier Samsung .vcs importé puis réimporté, un rendez-vous présent dans deux agendas affiché une seule fois, les erreurs (404, page web, pas d'internet), le fichier privé, et l'adresse secrète qui n'arrive jamais sur les écrans.
- **Pixel Lab** : 140 vérifications dans Chromium, sur ordinateur, téléphone et en plein écran 800 × 480.
- **Les amis de Pixel** (`test_amis.py`, `test_amis.js`, un faux relais ntfy, jamais ntfy.sh) : le détail est à la fin de « Les amis de Pixel ».
- **Caster** (`test_cast.py`, `test_cast.js`) :
  - les photos, GIF et vidéos sont reconnus à leurs premiers octets, jamais à leur nom : PNG, JPEG, GIF, WebP, MP4 (et le .mov de l'iPhone), WebM. Le HTML déguisé en .png, le HEIC, le Matroska et un fichier vide sont refusés.
  - la limite de taille marche, même sans taille annoncée ; rien n'est gardé d'un envoi refusé ; un nom avec `../` donne un nom au hasard dans `cast/`. Seuls les 3 derniers fichiers restent.
  - les liens sont classés par leur adresse seule : le serveur n'en ouvre aucun. YouTube et Vimeo, les images, les vidéos et les pages (carte avec un QR code) sont reconnus.
  - la fin toute seule, l'arrêt, « encore », les couleurs, la fin d'une vidéo, un écran qui s'ouvre, les commandes `caste` et `stop`, et le partage Android (`/share`, puis retour à l'appli).
  - l'accès : un appareil sans code est refusé, et une page d'un autre site affichée sur le Pi aussi (un lecteur vidéo, un cadre « sandbox » qui arrive avec `Origin: null`, un autre nom qui mène au Pi) ; avec le code (`?t=`, en-tête, cookie), c'est bon.
  - chaque sorte de cast se dessine dans les 6 thèmes, sous le menu. La vidéo tourne à 60 images par seconde, avec le son sur Pixel seulement. L'écran d'avant revient à la fin.
- **YouTube** (`test_youtube.py`, `test_youtube.js`, `test_youtube_e2e.js`, `test_youtube_lab.js`) : les liens (42 cas, les mêmes pour le serveur et l'écran), la télécommande du téléphone, la fin, les erreurs (150, 153, pas d'Internet), le module de l'appli YouTube remplacé par un faux (lancé, relancé après un plantage, arrêté avec le serveur, refusé sans son code ou depuis une page), et tout cela dans Chromium avec un faux lecteur YouTube, sans Internet.
- **Partage d'écran** (`test_ecran.py`, `test_ecran.js`, `test_ecran_web.js`, `test_airplay.py`) :
  - pendant un cast, dans les 6 thèmes : pas de couche cathodique, pas de lignes, pas de teinte, l'image sur du noir ; tout revient à la fin. Dans Chromium, les couleurs d'une mire partagée arrivent telles quelles sur l'écran de Pixel ;
  - le code à usage unique (6 chiffres, 5 essais, espacés), rien n'est relayé sans lui ; trop de codes faux bloquent cet appareil seulement, jamais le code de l'appli ; seul l'écran de Pixel reçoit ; une page d'un autre site ne peut pas se connecter, ni un cadre « sandbox », ni un autre nom qui mène à Pixel (dans Chromium aussi) ; quelques connexions sans code par appareil, vite fermées, et l'écran de Pixel passe toujours ; l'offre, la réponse et les candidats ICE sont relayés sans rien d'autre ;
  - un vrai partage WebRTC entre deux pages, puis chaque façon de l'arrêter (l'ordinateur, le téléphone, l'écran de Pixel, un autre écran, un autre cast, la page fermée) ; le lanceur téléchargé, ouvert depuis le disque ; ScreenStream (un faux flux MJPEG) chargé par l'écran de Pixel, jamais par le serveur ;
  - UxPlay : ses lignes (le code, la connexion, la recopie, une vidéo YouTube, la fin), et un faux uxplay lancé (avec `-nofreeze`), relancé après un plantage ou un iPhone perdu, renvoyé quand on arrête sur Pixel.
- **Claude** (`test_claude_loop.py`) : la boucle a tourné face à un faux serveur d'API. Claude règle le salon, change de thème et d'humeur, et un thème inconnu est refusé.
- **Claude avec l'abonnement** (`test_abonnement.py`) : face à un faux SDK Claude Agent. Le test vérifie :
  - le choix entre clé API et abonnement, et le démarrage seulement au premier message ;
  - la consigne de Pixel, aucun outil de Claude Code, les outils de Pixel autorisés (une entrée fausse est refusée) ;
  - la réponse affichée une seule fois, la conversation gardée puis effacée ;
  - l'alerte de quota, le quota épuisé (« je reviens demain à 9 h 00 », sans redemander à Claude), le jeton refusé, et Claude Code qui s'arrête.

  Sur le vrai Pi, avec un vrai abonnement, le premier message a pris 8,5 s : démarrage du SDK, puis l'outil `play_scene` pour faire le poisson. Les messages suivants prennent environ 3 s. Claude Code occupe environ 200 Mo de mémoire.
- **Visage vivant** (`test_life.js`) : clignements, regards, bâillements, étirements, réactions au toucher, et chaque thème dessine chaque humeur et chaque passage d'une humeur à l'autre sans erreur.
- **Animations** (`test_pack.js`) : chaque thème dessine les 75 animations à plusieurs moments, avec les passages de l'une à l'autre. Sa vie aussi, dans les deux façons de dessiner le pack (en pixels et en dessin) : il cligne des yeux de lui-même, regarde où il veut, suit ton doigt, et ses yeux plissés de rire ne bougent pas. Les humeurs, l'attente tirée au sort, le toucher et les événements jouent les bonnes animations. `test_pixel.py` vérifie aussi `anim.play`, les commandes `anim …`, la touche *Anim +*, et qu'un ancien choix de visage (« vivant ») ne change plus rien, même après un redémarrage.
- **Personnalité** (`test_persona.js`) : les 63 scènes se dessinent dans les 6 thèmes, et Pixel finit chaque scène à sa place. Le test vérifie aussi :
  - le rappel 10 min avant un rendez-vous (une seule fois) et la question après ; le Pi trop chaud (pas en boucle) ; le Wi-Fi perdu puis retrouvé ;
  - la neige seulement en décembre, « Plus que 17 dodos avant Noël ! », le bonnet dans chaque thème, « Joyeux Noël » une fois par jour, « Bonne année » ;
  - sa voix (`son.js`, avec un faux WebAudio) : une musique pour chaque sorte de scène, un babillage quand il parle, rien à 0 % ni sur un téléphone ;
  - les endroits du visage, et la colère qui monte, la bouderie, le pardon, les câlins ;
  - les retours (20 min, 2 h, le matin, le soir, la sieste) ;
  - les moments de vie : jamais quand le visage est occupé, jamais deux fois de suite, la pluie seulement quand il pleut, le calme la nuit ;
  - les lumières, une scène demandée par le serveur, et les 60 images par seconde quand il bouge.

  `test_pixel.py` vérifie `scene.play`, les commandes `fais …` et `scènes`, et l'outil de Claude.
- **Pixel de poche** (`test_poche.js`, dans Chromium) : en paysage, sur un Pixel 7 et un iPhone 14 simulés, il s'affiche en plein écran, net et sans erreur dans les 6 thèmes ; l'écran reste allumé ; une tape le fait réagir, un appui long le câline ; secoué, penché, sa batterie, le Pi arrêté puis relancé (et la page rechargée sans le Pi), la sortie de la poche ; en portrait, la télécommande revient ; ni un écran partagé, ni le clavier, ni un aller-retour rapide ne le font apparaître. L'iPhone est imité dans Chromium (pas de plein écran, la permission des mouvements seulement sur une touche, ses axes à l'envers, `window.orientation`). Une adresse en http sans aucune imitation : il vit sans les sens du téléphone et le dit ; dans l'appli Android, il lui demande de garder l'écran allumé. L'appli 1.1, imitée : elle apprend quand il est là (`{poche: true}`, puis `false`), et ses sens à elle le font tourner, pencher, réclamer le chargeur. À côté, l'écran du Pi : le Pixel jaloux, le jumeau qui remarque, le voyage aller et retour. Et le cadre de Pixel Lab. `test_poche.py` vérifie les actions `poche.touch` et `poche.voyage` du serveur.
- **Notifications du téléphone** (`test_telephone.py`) : `POST /api/notif`, ce que l'appli Android envoie. Le Pi lui-même passe sans code, mais pas une page d'un autre site sur son écran. Un autre appareil passe avec le code d'accès, en en-tête `X-Pixel-Token` ou en `?t=`. Le test vérifie aussi :
  - les refus : pas du JSON, illisible, sans nom d'appli, trop long ;
  - les noms et les titres coupés proprement ;
  - les limites, par appli et par minute ;
  - le bandeau (« 📱 WhatsApp : Maman », « 📱 Nouveau message WhatsApp ») qui fait jouer ses scènes de notification ;
  - `telephone.last` dans l'état partagé, sans jamais le titre.
- **Pixel sans Pi** (`test_local.js`, dans Chromium) : le fichier hors ligne de l'appli, ouvert en `file://` sans aucun accès au réseau, sur un téléphone en portrait puis en paysage. Aucune erreur, aucune requête, aucun WebSocket. Il vit et réagit au doigt ; aucune fausse donnée ; les écrans du Pi le disent et leurs touches restent éteintes, les commandes aussi ; Système montre le téléphone, et son Démarrage les pièces du téléphone ; les six thèmes ; le minuteur sonne. Après un rechargement, les réglages, l'humeur et le minuteur sont toujours là, et l'état d'une nouvelle fonction aussi, même gardé dans une variable à elle. Dans l'appli (simulée) : les messages vers l'appli, son état rendu par l'appli, l'image du Pi, la plus récente qui gagne, même quand elle arrive après la météo. La météo, avec et sans réseau, une faute de frappe, une ville tapée pendant que la météo d'une autre arrive. Une notification du téléphone passée par l'appli : le même bandeau que sur le Pi, et il réagit. Son caractère, ses repas et ses exos : repris de l'image du Pi (sa forme à lui), utilisés, gardés après un redémarrage ; son ventre après deux jours appli fermée (au pire un petit creux) ; le message `{panels}` et les panneaux ouverts depuis le menu de l'appli, même en mode Pixel ; le bouton retour qui ferme d'abord le panneau du dessus (`{sheet}`) ; un panneau touché ou un exo ouvert qui retiennent l'appli sur le téléphone ; une image du Pi pas plus récente que la copie du téléphone qui ne défait rien de ce qu'il a vécu ; rien du Pi à lui seul (`telephone`) gardé sur le téléphone. Le Pixel de poche, sans bouton de voyage, avec les sens de l'appli (secoué, il a le tournis), son assiette et son plateau.
- **Caractère** (`test_caractere.py`, `test_caractere.js`) : les 15 caractères, les valeurs bornées et nettoyées (même 1e400 ou Infinity), le fichier gardé (même abîmé : le serveur démarre toujours), les commandes (et les phrases qui partent toujours à Claude, comme « parle-moi » ou « tu t'appelles vraiment Pixel »), l'outil et la consigne de Claude, la conversation gardée avec l'abonnement, les mêmes règles dans Pixel Lab, des noms de scènes qui ne prennent pas ceux des autres paquets. À 50 partout, exactement les mêmes scènes et les mêmes phrases, pour le même tirage au sort, que sans caractère dans l'état du serveur et que sans `caractere.js` du tout (et qu'avant la fonction, git 36422fd, la branche principale juste avant son arrivée : comparaison notée, qui compte avec `CARACTERE_STRICT=1`). Sur des centaines d'essais : un Pixel grognon s'énerve et boude plus (et plus longtemps), un câlin devient plus vite amoureux, un indépendant repousse les câlins, un bavard parle plus et un taiseux bien moins, un énergique vit plus souvent et plus vite, un blasé laisse passer des notifications ; mais quel que soit son caractère, ce que tu fais pour lui a toujours sa réponse, et « Il parle » éteint garde les rappels. Aussi : les heures calmes, son nom et ton surnom dans ses phrases (le même nom sur le Pi et sur les écrans, accents et signes des voyelles gardés), sa réaction à chaque changement, le panneau du téléphone (qui s'efface devant le Pixel de poche), l'écran du Pi et le panneau de Pixel Lab.
- **Exos de maths** (`test_exos.py`, `test_exos.js`) : chaque type d'exo à chaque niveau (9 000 exercices) a sa bonne réponse parmi 4 choix différents, vérifiée en refaisant le calcul ; les erreurs classiques sont dans les choix ; la même graine donne le même exo. Le jeu, sur une fausse horloge : l'indice et le deuxième essai, la correction, une série, une table, le défi chrono, les niveaux qui montent, descendent ou restent fixes, l'objectif du jour, les trophées, l'exo oublié qui se range, le fichier `exos.json`. La réponse n'arrive jamais aux écrans avant que tu aies répondu. Un double appui, un écran en retard ou la même erreur deux fois ne coûtent jamais le deuxième essai ni ne répondent à la question suivante ; sa fête n'est pas coupée ; un `exos.json` abîmé ou d'une drôle de forme n'empêche pas Pixel de démarrer, et un réglage hors limites (1e999) n'y efface ni les scores ni les trophées ; une horloge qui recule ne fige ni le défi chrono ni la correction ; une réponse, une seule bannière (l'objectif et les trophées ensemble) ; chaque correction explique. Les commandes (un nombre seul ne va à l'exo que s'il y en a un d'ouvert, et jamais à Claude pendant la correction ; `4 025` ; `encore` et `une autre` seulement pendant ou juste après un exo) et l'outil de Claude. Dans Chromium : l'écran du Pi dans les 6 thèmes (un double appui sur une réponse fausse, puis la bonne, et ses réactions), chaque réponse touchée jusqu'à son bord droit, le clavier, l'indice en touchant Pixel, son petit rappel, une série rapide où chaque réponse a sa scène, le bilan d'une série, les images par seconde, aucun moment de vie pendant un exo, sa proposition et le bouton **Oui !** ; le panneau du téléphone (réponses, double appui, pavé et sa touche **−**, le chrono arrêté quand le panneau se ferme, réglages, scores) et la barre de commande ; dans Pixel Lab, les mêmes règles.
- **Quiz, budget, Stream Deck** (`test_quiz.py`, avec une fausse API et un faux Stream Deck) : le prix d'une réponse par modèle, le plafond, l'alerte à 80 %, le nouveau mois ; un quiz nettoyé (réponses en double, textes trop longs : refusés), joué de bout en bout sans que la réponse sorte avant ; les touches du Stream Deck pour une table (chiffres, Effacer, OK), un quiz (4 réponses), le résultat et le bilan, puis les touches habituelles ; la demande à Sonnet (schéma JSON, sujet, nombre, classe, leçon), les discussions sur Haiku sans secours côté serveur, l'outil de Claude, les commandes tapées, un quiz refusé ou coupé, et aucun appel une fois le budget dépensé.
- **Ses habitudes** (`test_habitudes.py`, `test_habitudes.js`) : sur des horloges fixées, ses états (réveillé, réveil, sieste, coucher, nuit) à chaque heure, un coucher après minuit, le week-end, une sieste sautée, les horaires impossibles refusés avec leur raison, les deux changements d'heure (sa nuit dure une heure de plus ou de moins, sa journée continue), et les heures qui comptent pour son ventre ; sa routine seconde après seconde (bâillement, dents, veilleuse, bonne nuit, réveil), rien quand l'horloge saute ; les heures calmes de Caractère reprises une seule fois ; un `habitudes.json` abîmé ou farfelu ; chaque jeu de bout en bout (les coups jugés par le serveur, un double appui ou un coup en retard ignorés, la partie qui attend sous un cast ou un exo, refusée la nuit, pendant la sieste, au coucher ou sur un exo), les records, les rires, l'orage selon la météo (jamais la nuit), le courage (un peu chaque jour), les phrases nettoyées ; les commandes (et celles qui restent à Claude ou aux autres), l'outil de Claude ; son ventre qui dort pendant sa nuit à lui ; les mêmes règles dans `web/habitudes.js`. Dans Chromium : chaque jeu au doigt sur l'écran du Pi et sur le téléphone (attrape-étoiles sur les deux à la fois : une étoile touchée deux fois compte une fois), un cast et un exo qui passent devant, le menu rapide toujours là, sa proposition de jouer, chaque jeu dans les 6 thèmes ; son coucher, sa nuit (il marmonne, sourit en dormant, ne joue pas, les notifications attendent), son réveil ; ses blagues dans ses bulles, les chatouilles ; ses peurs (orage, noir, araignée, vide) et le réconfort ; ses phrases à la place des siennes ; le panneau du téléphone (cibles de 56 px, rien de plus large que l'écran, une phrase avec du HTML affichée telle quelle) ; Pixel Lab ; Pixel sans Pi à midi et à 22 h.
- **Boutique** (`test_boutique.py`, `test_boutique.js`) : voir « La boutique » : les pièces, les achats, la garde-robe, les commandes, le fichier gardé, le plateau du Pi, le panneau du téléphone, et ses accessoires dessinés dans les 6 thèmes.
- **Les trois ensemble** (`test_perso.py`, `test_perso.js`) : les commandes de chacun vont au bon endroit (un nombre seul à l'exo ouvert seulement, les repas et le caractère pendant un exo), les trois outils de Claude côte à côte, sa consigne avec son caractère, l'état de Pixel avec son ventre et les exos du jour, jamais la réponse d'un exo ouvert ; gourmand, grognon et farceur (et l'humeur du jour) changent son ventre et ses repas, studieux ses questions et sa fête ; à 50, chaque scène des trois et du Pixel de poche pèse comme avant. Dans Chromium : sur l'écran du Pi, qui passe devant qui (le menu rapide, même par-dessus un vrai cast, le cast, un exo, sa question, le plateau ; sous un cast, l'exo attend, ni le doigt ni le clavier n'y répondent, il revient tel quel, et « Tu réfléchis ? » ne compte pas le temps passé dessous), un changement de caractère pendant un exo, en Rétro, LCD et Néon ; le Pixel de poche ; les trois boutons du téléphone et leurs panneaux ; dans Pixel Lab, les trois panneaux et les mêmes commandes que le serveur (une même liste de phrases d'exos, passée au serveur et à Pixel Lab, donne partout la même chose).
- **Son look** (`test_look.py`, `test_look.js`) : le catalogue, les valeurs nettoyées (une liste à la place d'un mot, un accessoire à la mauvaise place), chaque changement et ce qu'il montre, les saisons avec une fausse horloge (Halloween, Noël, le Nouvel An, l'hiver, l'été, un jour de grand soleil, son anniversaire), ce que tu choisis qui passe avant, la nuit (ses habitudes de sommeil simulées, ou ses heures calmes), `look.json` (même abîmé, ou une bombe JSON : le serveur démarre), « Remettre comme avant », 64 phrases tapées (et celles qui partent à Claude), l'outil de Claude, les mêmes règles dans `web/look.js`, cas par cas. Dans Chromium : chaque forme d'yeux et chaque accessoire dans les 6 thèmes, sur le visage du pack et sur l'ancien visage vivant (gardé en secours, si le pack manquait), dessinés, qui suivent son visage (déplacé, qui saute, qui bouge dans le pack), jamais sur ses yeux ni sur la ligne d'infos ; les couleurs (phosphore en Rétro, console en LCD, tout vert, l'arc-en-ciel qui bouge) ; les saisons par date et le pyjama ; le panneau du téléphone à 390 × 844 (pas de défilement de côté, cibles de 56 px, l'écran du Pi qui change tout de suite), le menu de l'appli et son bouton retour, le Pixel de poche, Pixel Lab (les mêmes commandes que le Pi, pas à pas) et Pixel sans Pi.
- **Souvenirs, album et carnet** (`test_souvenirs.py`, `test_souvenirs.js`) : sur une horloge fixe, l'anniversaire (un 29 février, les années bissextiles ou pas), le prochain par-dessus le passage à la nouvelle année, les mois et les années de votre rencontre (un 31 janvier, un 29 février, de décembre à janvier), 100 jours ; les fichiers gardés au redémarrage, abîmés ou modifiés à la main (le serveur démarre toujours), le jour de votre rencontre lu sur le plus vieux fichier ; 200 souvenirs au plus (les épinglés restent) ; `souvenirs.ajoute` vérifié et limité ; ses records lus chez les exos et les repas ; quand il peut demander comment tu vas (son heure, jamais la nuit, ses heures calmes, quand il dort, deux fois par jour au plus), privé par défaut (ni la consigne, ni l'état, ni l'outil de Claude) ; les commandes et l'outil de Claude ; l'album : les octets vérifiés (JPEG, WebP fixe ; PNG, animation, image géante, faux type refusés), les limites de taille et de nombre (les ★ restent), l'accès (le code, ou la page de Pixel elle-même ; un autre appareil sans code, une page d'un autre site, un cadre « sandbox », un proxy : refusés), aucun chemin hors de l'album, un `album.json` abîmé reconstruit. Dans Chromium, avec l'écran du Pi et un téléphone : sa question quand tu es là, sur les deux, la réponse et son câlin ; la fête et sa photo (800 × 480, WebP, sans ligne d'infos ni bandeau) ; la photo prise sur le Pi qui arrive sur le téléphone, ★, la vue en grand, Enregistrer, Supprimer ; pas de photo pendant un cast ; le diaporama ; le panneau dans les 6 thèmes ; les mêmes commandes et les mêmes dates au serveur et dans Pixel Lab ; sans Pi, l'album sur le téléphone (IndexedDB), jamais dans l'état copié.
- **Les quatre ensemble** (`test_ensemble.py`, `test_ensemble.js`) : son look, ses habitudes, ses souvenirs et ses amis sur un même Pixel. Sur des horloges fixées, sans rien envoyer : pas de partie pendant la visite d'un ami (chez toi, à la porte, ou quand il est parti chez lui), pas de visite ni de départ pendant une partie ; sa question « Comment tu vas ? » et l'album attendent la fin d'une partie ou d'une visite, puis reviennent ; sa nuit, une seule règle pour tous (son coucher, sa nuit, sa sieste ; sans emploi du temps ou en mode démo, ses heures calmes) : pas de visite, pas de photo, pas de question, le pyjama (pas pour la sieste), et son emploi du temps plutôt que les anciennes heures calmes de Caractère ; « tard » d'après son coucher ; s'endormir pendant une visite la termine (au revoir, « il dort », ou il rentre) ; la photo d'une visite avec le souvenir de cette visite-là ; les mêmes règles en JavaScript. Dans Chromium : sur l'écran du Pi, l'ordre écrit une seule fois (un exo devant une partie, l'assiette sous tout), le plateau fermé quand il dort (le téléphone le nourrit toujours), le pyjama de ses heures calmes en mode démo ; dans Pixel Lab, avec son ami Bip : sa question sous une partie et sous une visite, puis de retour ; un coucou pendant une partie qui se montre après ; une blague et « prends une photo » pendant une visite, jouées jusqu'au bout, puis la visite qui reprend là où en est son heure ; la photo de la partie gagnée ; Bip refusé quand il dort ou joue, la visite finie à son coucher ; son pyjama au coucher sans scène à lui (sa routine le raconte, et son « bonjour » à lui au réveil) ; le look du visiteur habillé par la maison.
- **Affichage** (`shots.js`) : les 10 écrans, le démarrage, les 15 humeurs et douze animations s'affichent sans erreur dans les 6 thèmes, sur l'écran 800 × 480. Chaque thème tourne à 60 images par seconde dans Chromium sur ordinateur, même avec le processeur ralenti 4 fois.

Pour les relancer :

```bash
python3 tests/test_pixel.py          # lance son propre serveur de démo sur le port 8102
python3 tests/test_real.py
python3 tests/test_claude_loop.py
python3 tests/test_abonnement.py
python3 tests/test_agenda.py         # ses agendas de test sur le port 8111 (AGENDA_PORT=… pour un autre)
node tests/test_life.js
node tests/test_pack.js
node tests/test_persona.js
python3 tests/test_poche.py          # son serveur de démo sur le port 8144 (POCHE_PY_PORT=… pour un autre)
node tests/test_poche.js             # il faut Playwright ; port 8143 (POCHE_PORT=…) ; --shots DOSSIER pour les captures
python3 tests/test_cast.py           # son propre serveur de démo sur le port 8104 (CAST_PY_PORT=… pour un autre)
node tests/test_cast.js
python3 tests/test_youtube.py        # ses serveurs de démo sur les ports 8164 et 8165 (YOUTUBE_PY_PORT, YOUTUBE_PY_PORT_OFF), avec un faux module YouTube
node tests/test_youtube.js
node tests/test_youtube_e2e.js       # Playwright : un serveur de démo sur le port 8166 (YOUTUBE_E2E_PORT), un faux lecteur YouTube
node tests/test_youtube_lab.js       # Playwright : Pixel Lab sur le port 8163 (YOUTUBE_LAB_PORT)
python3 tests/test_ecran.py          # son propre serveur de démo sur le port 8152 (et https sur 8158) ; ECRAN_PY_PORT, ECRAN_HTTPS_PORT, ECRAN_TRAP_PORT
node tests/test_ecran.js
node tests/test_ecran_web.js         # Playwright : son serveur sur le port 8153, un faux ScreenStream sur 8154 ; ECRAN_WEB_PORT, ECRAN_MJPEG_PORT, ECRAN_EVIL_PORT
python3 tests/test_airplay.py
python3 tests/test_telephone.py      # un serveur de démo sur le port 8146 (TELEPHONE_PORT)
node tests/test_local.js             # Pixel sans Pi ; il faut Playwright ; --shots DOSSIER pour les captures
python3 tests/test_caractere.py      # son propre serveur de démo sur le port 8163 (CARACTERE_PY_PORT pour un autre)
node tests/test_caractere.js         # il faut Playwright ; port 8164 (CARACTERE_PORT) ; --shots DOSSIER pour les captures
python3 tests/test_nourrir.py        # son propre serveur de démo sur le port 8174 (NOURRIR_PY_PORT=… pour un autre)
node tests/test_nourrir.js           # port 8175 (NOURRIR_PORT=… pour un autre) ; --shots DOSSIER pour les captures
node tests/test_quiz.js              # les quiz sur mesure du Pixel du téléphone (sans Pi), avec une fausse appli
python3 tests/test_quiz.py           # les quiz sur mesure, le budget, Haiku, les touches du Stream Deck (une fausse API)
python3 tests/test_maj.py            # ses mises à jour (de vrais dépôts Git, dans un dossier temporaire)
node tests/test_cartes_maj.js        # la même chose sur le vrai serveur : trouver, installer, recharger la page, revenir en arrière
python3 tests/test_borne.py          # son propre Wi-Fi (un faux NetworkManager)
python3 tests/test_touches.py        # une touche par carte, la veille, les six thèmes (un faux Stream Deck ; IMAGE_TOUCHES=fichier.png pour les voir)
python3 tests/test_ecran_noir.py     # la lumière de l'écran éteinte pour de vrai, sur une fausse dalle : démarrage, réveil, touche, arrêt
node tests/test_cartes_repos.js      # Pixel au repos sur le Pi : son vieil écran, dehors, et ce qui le réveille
node tests/test_cartes_noir.js       # la nuit sur le Pi : quand l'écran s'éteint, ce qui le rallume, « Écran noir »
python3 tests/test_boutique.py       # son propre serveur de démo sur le port 8176 (BOUTIQUE_PY_PORT=… pour un autre)
node tests/test_boutique.js          # port 8177 (BOUTIQUE_PORT=… pour un autre) ; --shots DOSSIER pour les captures
python3 tests/test_problemes.py      # les problèmes écrits à l'avance par Haiku : les calculs refaits, la réserve (une fausse API)
python3 tests/test_cours.py          # « Mes cours » : l'envoi des photos, leur lecture (une fausse API), la semaine, les quiz dessus
python3 tests/test_variantes.py      # calculs, corrections, adaptation, accès aux routes et scores
python3 tests/test_quiet_boot.py     # sauvegarde et restauration sur partition de démarrage simulée
python3 tests/test_curtain.py        # pilote simulé, retour de la luminosité et délai de secours
python3 tests/test_kiosk.py          # lancement de Pixel et signal de première image, sans écran physique
node tests/test_startup.js           # Chromium, écran noir, réveil tactile et diagnostic manuel
python3 tests/test_photo_exos_web.py # de la photo à la série sur le Pi simulé (Playwright Python et Chromium)
node tests/test_variantes_local.js   # même parcours sur la page du téléphone sans Pi, avec une fausse appli
python3 tests/test_exos.py           # son serveur de démo sur le port 8181 (EXOS_PY_PORT=… pour un autre)
node tests/test_exos.js              # port 8185 (EXOS_PORT=… pour un autre) ; --shots DOSSIER pour les captures
python3 tests/test_habitudes.py      # ses habitudes, sans serveur (horloges fixées)
node tests/test_habitudes.js         # port 8420 (HABITUDES_PORT=… pour un autre) ; --shots DOSSIER pour les captures
python3 tests/test_perso.py          # les trois ensemble, sans serveur
node tests/test_perso.js             # les trois ensemble : port 8192 (PERSO_PORT=… pour un autre) ; --shots DOSSIER pour les captures
python3 tests/test_look.py           # son look : son serveur de démo sur le port 8406 (LOOK_PY_PORT=… pour un autre)
node tests/test_look.js              # son look : port 8405 (LOOK_PORT=… pour un autre) ; --shots DOSSIER pour les captures
python3 tests/test_souvenirs.py      # souvenirs, album, carnet : son serveur de démo sur le port 8442 (SOUVENIRS_PY_PORT=… pour un autre)
node tests/test_souvenirs.js         # port 8443 (SOUVENIRS_PORT=… pour un autre) ; --shots DOSSIER pour les captures
python3 tests/test_ensemble.py       # son look, ses habitudes, ses souvenirs et ses amis ensemble, sans serveur (horloges fixées, rien n'est envoyé)
node tests/test_ensemble.js          # les quatre ensemble : port 8427 (ENSEMBLE_PORT=… pour un autre) ; --shots DOSSIER pour les captures
```

`node tests/shots.js 8102 shots` prend les captures (il faut un serveur de démo sur ce port et Playwright), puis `python3 tests/sheets.py shots .` refait les images de ce guide.

Pas encore testé avec le vrai matériel :
- le Raspberry Pi ;
- le pont Hue ;
- le Stream Deck ;
- une vraie clé Claude ;
- Codex.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `server.py` | le serveur : page web, WebSocket, tâches de fond |
| `pixel/` | un module par service : `hue`, `claude` (et `abonnement` : Claude par ton abonnement), `codex`, `weather`, `agenda`, `system`, `timer`, `deck` ; plus `cast` (caster sur l'écran), `youtube` et `ytcast` (YouTube, et le bouton Caster de l'appli YouTube), `ecran` (le partage d'écran : WebRTC, ScreenStream), `airplay` (UxPlay), `poche` (le Pixel de poche), `telephone` (les notifications du téléphone, par l'appli Android), `commands` (commandes tapées), `keys` (touches), `state` (état partagé), `anims` (les 52 animations) et `scenes` (ses moments de personnalité) |
| `web/` | l'interface : `themes.js` fait vivre le visage et dessine les 6 styles (fonds, visages, icônes, démarrage), `persona.js` sa personnalité (réactions, souvenirs, moments de vie), `son.js` sa voix (bips fabriqués par la page), `screens.js` les écrans, `app.js` la connexion, les touches et le clavier, `ecran.js` l'écran partagé, `poche.js` le Pixel de poche (le téléphone en paysage, ses scènes dans `scenes/poche.js`), `local.js` Pixel sans Pi (l'appli Android sans le Pi) |
| `pixel/caractere.py`, `web/caractere.js` | son caractère : les caractères tout prêts, les traits, son nom et ton surnom ; le panneau **Caractère** du téléphone (`caractere.css`) ; ses réactions dans `scenes/caractere.js` |
| `pixel/nourrir.py`, `web/nourrir.js` | le nourrir : son ventre, ses goûts, ses repas ; l'assiette et le plateau du Pi, le panneau **Nourrir** du téléphone (`nourrir.css`) ; le menu, ses dessins et ses scènes dans `scenes/nourrir.js` |
| `pixel/boutique.py`, `web/boutique.js` | sa boutique : ses pièces, sa garde-robe, ce qu'il porte ; le petit chapeau et le plateau du Pi, le panneau **Boutique** du téléphone (`boutique.css`) ; le catalogue, les dessins des 24 accessoires et ses réactions dans `scenes/boutique.js` |
| `pixel/cartes.py`, `web/cartes/` | « Cartes », la nouvelle interface : ce qu'elle garde sur le Pi (thème, skin, achats, bus et agenda du téléphone), et sa page ([`web/cartes/README.md`](web/cartes/README.md)) |
| `web/scenes/moments.js` | onze moments pour les animations ajoutées au pack |
| `pixel/exos.py`, `web/exos.js` | les exos de maths : le générateur, le jeu et ses scores ; l'écran du Pi et le panneau **Exos** du téléphone (`exos.css`) ; ses réactions dans `scenes/exos.js` |
| `pixel/quiz.py`, `pixel/budget.py` | les quiz sur mesure, écrits par un deuxième modèle et joués par les exos ; le budget du mois avec une clé API |
| `pixel/problemes.py` | les petits problèmes des exos, écrits à l'avance par Claude Haiku et mis en réserve (`problemes.json`), chacun vérifié en refaisant son calcul |
| `pixel/cours.py`, `web/cours.js` | « Mes cours » : un cours pris en photo sur le téléphone, lu par Claude, gardé une semaine (`cours/cours.json`), et les quiz dessus |
| `pixel/variantes.py`, `web/variantes-local.js`, `web/similaires.js` | Création et vérification des calculs sur le Pi et le téléphone, choix et sauvegarde des modèles |
| `pixel/look.py`, `web/look.js` | son look : ses yeux, ses couleurs, ses accessoires, les tenues de saison et le pyjama ; le dessin dans les 6 thèmes et le panneau **Son look** du téléphone (`look.css`) ; ses réactions dans `scenes/look.js` |
| `pixel/habitudes.py`, `web/habitudes.js` | ses habitudes : son emploi du temps, ses mini-jeux, ses rires, ses peurs, ses phrases ; les jeux et sa nuit sur l'écran, le panneau **Habitudes** du téléphone (`habitudes.css`) ; ses scènes et ses blagues dans `scenes/habitudes.js` |
| `pixel/souvenirs.py`, `pixel/album.py`, `web/souvenirs.js`, `web/album.js` | ses souvenirs, le carnet d'humeur et l'album photo : le serveur, son écran, le panneau **Souvenirs** du téléphone (`souvenirs.css`) ; ses scènes dans `scenes/souvenirs.js` |
| `pixel/amis.py`, `pixel/relais.py`, `web/amis.js` | les amis de Pixel : les codes d'ami, les amitiés et les visites ; le relais ntfy et la boîte chiffrée ; l'ami en visite sur l'écran du Pi et le panneau **Ses amis** du téléphone (`amis.css`) ; les scènes à deux, les autocollants dans `scenes/amis.js` ; le labo dans `lab/amis-lab.js` |
| `pixel/maj.py` | ses mises à jour : la branche `main` par `git`, l'installation, le retour à la version d'avant |
| `pixel/wifi.py`, `web/wifi.js` | son Wi-Fi : NetworkManager par `nmcli`, l'écran **Wi-Fi** et le rappel « Pas de Wi-Fi » ; la règle polkit `deploy/50-pixel-wifi.rules` |
| `pixel/borne.py` | son propre Wi-Fi, quand il n'a pas de réseau : un téléphone le rejoint et lui donne celui de la maison ; l'adresse du tag NFC |
| `pixel/voix.py`, `web/dock.js` | le micro (Vosk, sur le Pi : les mots vont comme une phrase tapée) ; les boutons de droite de son écran (Réglages, Agenda, micro) et ce qu'il entend |
| `pixel/nfc.py`, `web/nfc.html`, `web/nfc.js` | la page du tag NFC (`/nfc`) : le code sur l'écran de Pixel, puis son Wi-Fi et la clé API de Claude (écriture seule, `claude.env`) |
| `web/reglages.html` | la page **Agendas** du téléphone |
| `web/ecran.html`, `web/ecran.js` | le partage d'écran : la page **Partager mon écran** de l'ordinateur, et ce que reçoit l'écran de Pixel |
| `web/lab/` | Pixel Lab, le labo d'essai des thèmes et des animations |
| `web/pack52/` | ton pack de 52 animations : le moteur (`pixel52.js`), le dessin Moderne et Manga (`pixel52-themes.js`), la liste (`animations.json`) et le catalogue |
| `sidecar/ytcast/` | facultatif : le petit programme Node qui met Pixel dans le bouton Caster de l'appli YouTube |
| `docs/CAST.md` | caster sur Pixel : le mode d'emploi, le partage d'écran depuis chaque appareil, et les autres façons de caster sur un Raspberry Pi |
| `docs/AMIS.md` | les amis de Pixel : devenir amis, les visites, les réglages des parents, ce qui protège les enfants, ton propre relais, et comment c'est fait |
| `tests/` | les tests et les captures d'écran |
| `tools/` | `build_lab_artifact.py` fait du labo une seule page HTML, `build_cartes_bundle.py` fait de « Cartes » le Pixel hors ligne de l'appli Android (`build_app_bundle.py` : l'ancienne page), `mesure_cartes.js` mesure la vitesse de « Cartes » |
| `deploy/` | installation sur le Pi : script, service systemd, ouverture en plein écran, règles d'accès |
| `config.example.toml` | les réglages à copier en `config.toml` |

Les polices VT323, Fredoka, Bangers, Comic Neue, Audiowide, Chakra Petch, Patrick Hand, Caveat et Pixelify Sans sont sous licence SIL Open Font License (fichiers `web/*-OFL.txt`).
