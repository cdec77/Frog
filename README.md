# PiX Frogger v17 • GitHub Pages

Jeu statique en HTML, CSS et JavaScript. Aucun serveur de jeu à installer, aucune compilation.

## Publication
1. Décompresser le correctif sur la v16 existante en remplaçant les fichiers de même nom. Garder les ressources existantes et index.html à la racine du dépôt.
2. Dans Settings → Pages, sélectionner Deploy from a branch, main, puis / (root) et Save.
3. Ouvrir l’URL HTTPS affichée par GitHub Pages. Conserver la barre oblique finale. Pour une mise à jour, fermer tous les onglets et rouvrir le jeu.
4. Sur iPad, utiliser Safari → Partager → Sur l’écran d’accueil. Sur Android, utiliser le menu d’installation de Chrome.

## Jouer contre l’ordinateur

- Sur PC et Mac, choisir le nombre de personnes puis le nombre d’adversaires ordinateur. Pour jouer seul contre trois ordinateurs, sélectionner 1 et 3. Le total est limité à quatre. Avec un joueur et zéro adversaire, la partie reste en solo.
- En ligne, l’hôte peut ajouter de zéro à cinq ordinateurs, dans la limite de six participants en tout. Ils réservent des places dans le salon. Réduire leur nombre pour accueillir un invité supplémentaire. Le navigateur de l’hôte dirige les adversaires et transmet leurs positions.
- Les ordinateurs reçoivent une couleur libre, trois vies et les mêmes objectifs que les joueurs. Ils sont identifiés par Ordi et un numéro. Seuls les humains figurent au tableau final et au Top 50. Une victoire de l’ordinateur ne crée pas de record.

## Course en ligne • 2 à 6 joueurs
Avant de lancer la partie, l’hôte choisit de 2 à 10 manches gagnantes et de 2 à 10 traversées par manche. Par défaut, il faut gagner 2 manches de 3 traversées. Les invités voient les réglages. Chaque arrivée compte, même après un accident. Le premier à atteindre la distance gagne la manche. Les compteurs de traversées repartent à zéro après chaque manche. Le drapeau indique les manches remportées. Un décompte de trois secondes sépare les manches.

Le Top 50 en ligne distingue les formats. Il affiche les passages complets de toutes les manches, les manches gagnées et le temps de jeu total hors décomptes. Les anciens résultats comptaient seulement les passages des manches gagnées. Tous les participants doivent utiliser la v17.

Choisir En ligne, saisir son pseudo et créer un salon. Partager le lien ou le code à six caractères. Les invités ouvrent le même jeu, entrent leur nom et rejoignent le salon. Une fois les joueurs réunis, le créateur lance le départ. Choisir une couleur dans le salon. Une couleur occupée est indisponible. Si la couleur demandée est prise, le jeu attribue la première libre. L’étoile indique sa propre grenouille. La victoire d’un humain est enregistrée dans le Top 50 de chaque appareil.

Le navigateur de l’hôte calcule les obstacles et les collisions. Garder la fenêtre active pendant la course. Quitter une course en cours interrompt la partie pour tous. Après chaque manche, le nom du vainqueur s’affiche avant le décompte. Après la partie, choisir « Retour au salon » dans le tableau des résultats. L’hôte peut modifier les réglages et sélectionner « Rejouer dans ce salon » avec le même code. Le départ de l’hôte ferme le salon. Les salons sont temporaires. Partager le code uniquement avec les participants.

Le mode en ligne utilise PeerJS 1.5.5 (licence jointe), son service public de signalisation et la configuration réseau WebRTC par défaut. Ces services externes peuvent recevoir des données de connexion. Une panne ou un filtrage réseau peut bloquer les salons. Le mode local reste utilisable hors ligne après chargement complet. Aucun score n’est publié sur GitHub.

## Commandes
Sur Android, iPhone et iPad, jouer en solo ou rejoindre un salon en ligne. Une seule personne joue par appareil. Choisir une couleur puis utiliser les trois boutons pour sauter à gauche, en avant ou à droite. En ligne ou avec une seule personne sur l’appareil, toucher le terrain pour avancer ou balayer horizontalement pour se déplacer sur le côté.

En multijoueur local, les touches sont fixes et dépendent du numéro de joueur, quelle que soit sa couleur.

| Joueur | Avancer | Gauche | Droite |
| --- | --- | --- | --- |
| J1 | ↑ | ← | → |
| J2 | Z | Q | D |
| J3 | O | K | M |
| J4 | H | V | N |

En ligne, chaque joueur utilise les flèches ← ↑ → sur son clavier. Sur mobile, les commandes tactiles restent disponibles. En solo sur ordinateur, la touche pour avancer reste personnalisable.

Échap permet de suspendre et reprendre le jeu local. Le menu ♫ règle la musique et les effets séparément. La musique démarre à zéro, les effets à 55 %. Les réglages déjà mémorisés restent prioritaires.

## Défilement et vies
Dès le premier saut, le terrain défile et suit le joueur de tête. Sortir par le bas, la gauche ou la droite, heurter un véhicule ou tomber à l’eau coûte une des trois vies. Après un choc, la grenouille reste à sa position, clignote et bénéficie de une seconde de protection à compter de l’impact. Profiter de ce délai pour avancer. Les cœurs en haut à droite sont regroupés par touche. Sans cœur, le joueur est éliminé.

Chaque passage comprend trois zones continues séparées par une bande de gazon. La route compte 3 à 6 voies, dont une pour les motos et les side-cars. La zone d’eau compte 2 à 4 voies de bateaux et de rondins. Les nénuphars occupent 1 ou 2 voies. Le jeu tire un nouvel ordre des trois zones à chaque manche, différent du précédent.

Le pêcheur en marinière et casquette bleu marine surveille la première voie de bateaux ou de rondins. Attendre sur le gazon que la canne se lève et que le signal PASSE apparaisse, puis viser une plateforme. La durée de chaque phase varie au hasard. Si la ligne retombe sur une grenouille, elle perd une vie, sauf si elle est protégée. Les formes et les dimensions des bateaux et rondins changent également.

Les bateaux et les rondins vont en sens opposés. Les nénuphars grandissent, portent la grenouille pendant 3 secondes puis se rétractent. Attendre l’anneau lumineux avant de sauter et repartir avant sa disparition. Les phases de transition ne portent pas la grenouille.

La grenouille tire automatiquement la langue en attrapant un bonus. Un cœur et une mouche dorée au maximum sont placés par passage. Sur la route et les plateformes, attraper une mouche dorée protège pendant deux secondes. Un cœur ajoute une vie, même au-delà de trois. Le numéro de passage apparaît sur la bande verte.

## Scores
- Solo : enchaîner les traversées sans accident. Chaque arrivée accélère le trafic. Le tableau donne le nombre de passages complets, avec et sans accident. Plusieurs chocs sur le même trajet comptent pour un seul passage avec accident. Un trajet inachevé est exclu. La meilleure série sans accident détermine le rang, puis le temps de cette série départage les égalités. Un tiret signale une donnée indisponible pour les anciennes parties.
- Local : atteindre 10 traversées avant les autres. Chaque joueur conserve ses points après un accident. La course se termine dès que le dernier humain est éliminé.
- En ligne : les trois vies reviennent au début de chaque manche. L’élimination du dernier humain met immédiatement fin à la partie entière.

La grenouille du vainqueur fait un dab au centre de l’écran avec son nom après chaque victoire de manche ou de partie. À la fin de la partie, le tableau des résultats et le Top 50 apparaissent automatiquement. La PWA nettoie ses anciens caches et reconstruit sa copie hors ligne. Les noms, scores et préférences sont conservés. Les classements sont enregistrés sur chaque appareil. Les anciennes catégories restent accessibles sur le même navigateur.

## Origine et modifications
PiX Juegos — Pablo Navarro, Hector Advila et Javier Arche. Ressources de pixfrogger-1.1-linux.tgz fourni par l’utilisateur. Le programme BennuGD compilé n’est pas inclus. Logique, règles de course, interface française, commandes et système hors ligne réécrits en JavaScript, HTML et CSS. Les vitesses et les règles de score sont propres à cette adaptation.
Graphismes extraits du FPG original. Icônes dérivées du portrait 501. WAV inchangés. Musique convertie avec ffmpeg -i originaux/1.ogg -b:a 128k assets/music.mp3.
Code web sous GPL v2 ou ultérieure, voir COPYING. Référence pour le projet historique https://manpages.ubuntu.com/manpages/trusty/man6/pixfrogger.6.html
La distribution Linux 1.1 fournie ne contient pas de notice de licence spécifique aux médias. Vérifier leurs droits de redistribution avant publication.

## Icônes
Les fichiers du dossier icons sont générés à partir du portrait original 501 (225 × 207 px). Les grandes tailles sont agrandies. Conserver le dossier icons, favicon.ico et apple-touch-icon.png au même emplacement relatif lors du déploiement. Les liens Apple sont déclarés dans index.html et les versions Android standard et adaptatives dans manifest.webmanifest.
