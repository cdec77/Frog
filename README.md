# PiX Frogger v12 • GitHub Pages

Jeu statique en HTML, CSS et JavaScript. Aucun serveur de jeu à installer, aucune compilation.

## Publication
1. Décompresser l’archive. Placer son contenu sur la branche main du dépôt choisi, avec index.html à la racine.
2. Dans Settings → Pages, sélectionner Deploy from a branch, main, puis / (root) et Save.
3. Ouvrir l’URL HTTPS affichée par GitHub Pages. Conserver la barre oblique finale. Pour une mise à jour, fermer tous les onglets et rouvrir le jeu.
4. Sur iPad, utiliser Safari → Partager → Sur l’écran d’accueil. Sur Android, utiliser le menu d’installation de Chrome.

## Jouer contre l’ordinateur

- Sur le même appareil, choisir le nombre de personnes puis le nombre d’adversaires ordinateur. Pour jouer seul contre trois ordinateurs, sélectionner 1 et 3. Le total est limité à quatre. Avec un joueur et zéro adversaire, la partie reste en solo.
- En ligne, l’hôte peut ajouter de zéro à cinq ordinateurs, dans la limite de six participants en tout. Ils réservent des places dans le salon. Réduire leur nombre pour accueillir un invité supplémentaire. Le navigateur de l’hôte dirige les adversaires et transmet leurs positions.
- Les ordinateurs reçoivent une couleur libre, trois vies et les mêmes objectifs que les joueurs. Ils sont identifiés par Ordi et un numéro. Leur résultat figure au tableau final et leur victoire peut entrer au Top 50.

## Course en ligne • 2 à 6 joueurs
Avant de lancer la partie, l’hôte choisit de 2 à 10 manches gagnantes et de 2 à 10 traversées par manche. Par défaut, il faut gagner 2 manches de 3 traversées. Les invités voient les réglages. Chaque arrivée compte, même après un accident. Le premier à atteindre la distance gagne la manche. Les compteurs de traversées repartent à zéro après chaque manche. Le drapeau indique les manches remportées. Un décompte de trois secondes sépare les manches.

Le Top 50 en ligne distingue les formats. Il affiche les traversées des manches remportées par le vainqueur et le temps de jeu total, hors décomptes. Tous les participants doivent utiliser la v12.

Choisir En ligne, saisir son pseudo et créer un salon. Partager le lien ou le code à six caractères. Les invités ouvrent le même jeu, entrent leur nom et rejoignent le salon. Une fois les joueurs réunis, le créateur lance le départ. Choisir une couleur dans le salon. Une couleur occupée est indisponible. Si la couleur demandée est prise, le jeu attribue la première libre. L’étoile indique sa propre grenouille. La victoire est enregistrée dans le Top 50 de chaque appareil.

Le navigateur de l’hôte calcule les obstacles et les collisions. Garder la fenêtre active pendant la course. Quitter une course interrompt la partie pour tous. Les salons sont temporaires. Partager le code uniquement avec les participants.

Le mode en ligne utilise PeerJS 1.5.5 (licence jointe), son service public de signalisation et la configuration réseau WebRTC par défaut. Ces services externes peuvent recevoir des données de connexion. Une panne ou un filtrage réseau peut bloquer les salons. Le mode local reste utilisable hors ligne après chargement complet. Aucun score n’est publié sur GitHub.

## Commandes
Sur mobile et tablette, choisir simplement la couleur de chaque joueur. Appuyer sur le bouton de sa couleur pour sauter. En solo ou avec une seule personne sur l’appareil, on peut aussi toucher le terrain.

Sur ordinateur, choisir une couleur et une touche dans la liste. Chaque joueur sur le même clavier doit avoir une touche distincte. En ligne, la touche est propre à chaque appareil. Une pression fait avancer d’une rangée.

Échap permet de suspendre et reprendre le jeu local. Le menu ♫ règle la musique et les effets séparément. La musique démarre à zéro, les effets à 55 %. Les réglages déjà mémorisés restent prioritaires.

## Défilement et vies
Dès le premier saut, le terrain défile et suit le joueur de tête. Sortir par le bas, heurter un véhicule ou tomber à l’eau coûte une des trois vies. Après un choc, la grenouille reste à sa position, clignote et bénéficie de deux secondes de protection à compter de l’impact. Profiter de ce délai pour avancer. Les cœurs en haut à droite sont regroupés par touche. Sans cœur, le joueur est éliminé.

Chaque parcours est tiré au sort. Sur les 3 à 6 voies, une est réservée aux motos et aux side-cars rapides. Les troncs et les bateaux portent la grenouille. Sur le ponton, le passage est possible seulement quand le pêcheur lève sa canne et que le signal vert PASSE apparaît. La durée de chaque phase varie au hasard. Si la ligne retombe sur une grenouille, elle perd une vie, sauf pendant ses deux secondes de protection. Les formes et les dimensions des bateaux et rondins changent également.

## Scores
- Solo : enchaîner les traversées sans accident. Chaque arrivée accélère le trafic. Seule la meilleure série de la partie est classée, avec le temps comme critère de départage.
- Local : atteindre 10 traversées avant les autres. Chaque joueur conserve ses points après un accident. Si tous les participants sont éliminés avant l’objectif, la course se termine sans vainqueur.
- En ligne : les trois vies reviennent au début de chaque manche. Si tous les participants sont éliminés avant l’objectif, la manche est rejouée. Le temps écoulé reste comptabilisé.

À la fin de la partie, le tableau des résultats et le Top 50 apparaissent automatiquement. La PWA nettoie ses anciens caches et reconstruit sa copie hors ligne. Les noms, scores et préférences sont conservés. Les classements sont enregistrés sur chaque appareil. Les anciennes catégories restent accessibles sur le même navigateur.

## Origine et modifications
PiX Juegos — Pablo Navarro, Hector Advila et Javier Arche. Ressources de pixfrogger-1.1-linux.tgz fourni par l’utilisateur. Le programme BennuGD compilé n’est pas inclus. Logique, règles de course, interface française, commandes et système hors ligne réécrits en JavaScript, HTML et CSS. Les vitesses et les règles de score sont propres à cette adaptation.
Graphismes extraits du FPG original. Icônes dérivées du portrait 501. WAV inchangés. Musique convertie avec ffmpeg -i originaux/1.ogg -b:a 128k assets/music.mp3.
Code web sous GPL v2 ou ultérieure, voir COPYING. Référence pour le projet historique https://manpages.ubuntu.com/manpages/trusty/man6/pixfrogger.6.html
La distribution Linux 1.1 fournie ne contient pas de notice de licence spécifique aux médias. Vérifier leurs droits de redistribution avant publication.

## Icônes
Les fichiers du dossier icons sont générés à partir du portrait original 501 (225 × 207 px). Les grandes tailles sont agrandies. Conserver le dossier icons, favicon.ico et apple-touch-icon.png au même emplacement relatif lors du déploiement. Les liens Apple sont déclarés dans index.html et les versions Android standard et adaptatives dans manifest.webmanifest.
