# Passation à Opus 5.5 — BÊTA « Château de papier »

12 novembre 2026 · écrit par Claude Fable 5.2 en fin de quota. À lire en entier, avec `BETA_DIRECTION.md` (la loi de la BÊTA) et `MISSION_BETA.md`.

## 1. L'œuvre en une phrase

**Le site est le poste d'une animatrice la nuit : tout est une feuille posée sur une table lumineuse, et le château de Kami est un livre animé de papier qui se déplie dessus.** Chaque porte du château ouvre une rubrique. On lit et on travaille sur du papier clair ; le spectacle vit autour, jamais devant.

Trois niveaux de présence, toujours au choix de l'utilisatrice :
1. **L'entrée** : le château se déplie, 2 à 3 secondes, passable, jouée une fois.
2. **L'exploration** : on tourne autour, le pantin de Kami marche vers la porte choisie, la porte s'ouvre sur la lumière.
3. **Le travail** : feuille claire, nette, calme. La scène s'arrête de tourner.

Ce qui fait l'œuvre, et qu'il ne faut pas perdre : chaque motif vient du métier de Joanna et **sert à quelque chose**. Perforations = alignement des feuilles. Feuille d'exposition = listes d'offres. Charte de timing = explication du score. Crayon bleu = aide, crayon rouge = à vérifier. Pelure d'oignon = transitions. Pivots = pantin. Lumière = table et projection. Tout mouvement est « sur deux » (12 images par seconde, sans interpolation) : c'est du cut-out, pas du motion design lisse. Un motif sans usage se retire.

## 2. État réel au moment de la passation

Dépôt `C:\Users\SaidiFamily\Desktop\kamicastle-site`, branche `claude/beta-fable`, poussée jusqu'à `21a93c4`. Vérifie d'abord `git status` : il y a du travail non enregistré.

- **Fait, sur le disque, NON enregistré dans Git** (étape « coque et feuilles », par un agent Opus, captures relues en partie seulement) : `beta/AccueilChateau.tsx`, `beta/feuilles.css`, `beta/accueil-chateau.css`, `beta/bascule.css`, `beta/habillage.ts`, `beta/version.tsx`, `beta/chateau3d/types.ts`, retouches de `App.tsx`, `main.tsx`, `studio/Atelier.tsx`, `studio/Chambre.tsx` ; `BancTitre.tsx` et `banc-titre.css` supprimés. L'accueil BÊTA montre la feuille du jour, les six portes en boutons et le château en dessin SVG. Captures : dossier `scratchpad\captures` de la session (peut avoir disparu).
- **Coupé en route** : la scène 3D (`beta/chateau3d/`). Le dossier peut contenir des fichiers à moitié écrits. Lance `npx tsc --noEmit` avant tout ; si ça casse, répare ou remets le composant provisoire qui appelle `onIndisponible()`.
- **Pas fait** : relecture adverse, suite de tests complète, entrée de journal, PR.
- **Higgsfield** : une douzaine de vidéos et deux images générées depuis l'onglet Chat (château : dépliage, tour à 360°, vue de dessus, six portes, nuit vivante, entrée ; ciels en boucle nuit, glace, sakura, nexus ; pantin). Liste et liens dans `ACTIFS_HIGGSFIELD.md` (fichier remis au propriétaire) et dans la conversation partagée. **Personne ne les a encore regardées.** L'illimité ne marche pas depuis Claude Code, seulement depuis Chat, Cowork ou ChatGPT, et finit le 13 novembre vers 13 h. Ne jamais entamer les 10 crédits.
- **Blender** : branché, testé (rendu Cycles processeur), jamais utilisé pour la BÊTA. Sans interface sur ce PC.

Première action : faire passer `tsc`, lancer les tests ciblés de `beta/`, regarder l'accueil BÊTA et l'Original, puis **enregistrer et pousser** ce qui tient debout.

## 3. Ordre de travail conseillé

1. **Sauver** : état compilable, commit, push. Ouvrir la PR en brouillon vers `main`, sans fusionner (la fusion publie ; elle attend l'accord du propriétaire).
2. **Regarder les vidéos Higgsfield** une par une (ffmpeg, planches de 12 images). Noter : fidélité au papier découpé, raccord des boucles, artefacts, texte parasite.
3. **Le château, pièce maîtresse**. Deux voies, à choisir après avoir vu les vidéos :
   - *Voie vidéo* (la plus rapide vers un résultat beau) : le dépliage et le tour à 360° deviennent des **suites d'images** (WebP, 60 à 90 images, 960 px) dessinées dans un `<canvas>` ; le glisser horizontal fait défiler le tour, l'entrée joue le dépliage. Les portes sont des zones cliquables calées sur les images. Les ciels en boucle passent derrière en `<video muted loop playsinline>` avec image fixe de secours.
   - *Voie 3D* (la plus vivante) : scène three.js construite par le code, plaques `ExtrudeGeometry` sur trois plans, matériaux sans éclairage, portes articulées. Spécification complète dans le script `kami-beta-construction` (dossier `workflows\scripts` de la session) et dans `BETA_DIRECTION.md`. Le tour à 360° sert de référence de formes, pour le code ou pour Blender.
   - Dans les deux cas : la réglette HTML des six portes reste la commande accessible ; le dessin SVG reste le repli.
4. **Le pantin de Kami** : il existe déjà en pièces (`public/media/pose-cle/*.webp`) avec son squelette (`studio/pose-cle/rig.ts`). Le faire marcher vers la porte choisie, sur deux, 8 poses. C'est la signature : ne pas le remplacer par un personnage généré.
5. **Les feuilles** : pousser l'habillage sur toutes les pages. La fiche d'offre doit devenir la plus belle page : score expliqué en charte de timing, « à vérifier » au crayon rouge.
6. **Nexus en glyphes** : le château rendu en caractères (nuage de points échantillonné sur les surfaces, atlas de glyphes sur canvas, caractère choisi selon l'éclairage de la normale), d'après le réel du sablier. Le sablier de séance de l'atelier existe (`beta/SablierNexus.tsx`).
7. **Relecture adverse, recette complète, journal, manifest, plan.**

## 4. Règles qui ne se discutent pas

- L'Original intact : sans `?version=beta`, même DOM, mêmes styles, même poids. Code et CSS de la BÊTA chargés à la demande.
- Parité : aucune fonction ne disparaît (recherche, filtres, villes, tri, fiche et score, statuts, postuler, salaires, contacts, profil, ajouter, sources, atelier, chambre, dimensions, pause, son, scènes).
- Retour à la version originale visible partout, en un clic, sans perdre route ni filtres.
- Jamais de push sur `main`. Aucune dépense. Rien envoyé au nom de Joanna. Aucune adresse, compétence ou chiffre inventé. Aucune dédicace ni ton affectif.
- Français, tutoiement, casse de phrase, typographie française, pas d'émoji en icône, cibles de 44 px, mouvement réduit respecté.
- Les médias générés sont des créations d'interface, consignées dans `BETA_MEDIAS.md` (à écrire), jamais attribuées à l'artiste.
- Ne jamais annoncer fait, testé ou publié ce qui ne l'est pas.

## 5. Outils sur ce PC

- Node 22 : `%LOCALAPPDATA%\Programs\node22\node-v22.23.4-win-x64` (à mettre en tête du PATH).
- Serveur de recette, API de production neutralisées : depuis `source`, `node node_modules/vite/bin/vite.js --config vite.recette.config.ts` (port 5174). BÊTA : `http://127.0.0.1:5174/?version=beta`.
- Captures plein format : Playwright du dépôt avec le Chrome du PC (`channel: 'chrome'`, sans interface). Le volet navigateur de l'application est trop étroit pour juger un design.
- GitHub : `%LOCALAPPDATA%\Programs\gh\bin\gh.exe`, connecté au compte du propriétaire.
- Blender 5.3 portable : `%LOCALAPPDATA%\Programs\BlenderPortable\blender-5.3.0-windows-x64\blender.exe`, toujours avec `-b`, Cycles sur processeur.
- ffmpeg dans le PATH.
- PC modeste (2 cœurs, 8 Go) : un seul outil lourd à la fois ; la suite Vitest complète prend environ deux minutes.
- Quota : sur le forfait Pro, une grosse conversation coûte très cher à chaque message. Travailler dans une conversation neuve, par étapes courtes, en enregistrant souvent.

## 6. Références et inspirations

- Dans le dépôt : `docs/BETA_DIRECTION.md`, `docs/DIRECTION_ARTISTIQUE.md`, `docs/MATRICE_PARITE_BETA.md`, `docs/PASSATION_FABLE_NEXUS_BLENDER_2026-11-11.md`, `docs/BIBLIOTHEQUE_SKILLS.md`, les fonds `public/media/v2/*.webp` (la famille papier découpé d'origine).
- Réel du sablier en lettres : `Armes du site ultime\Reels\64480625398_DfW-F-foqaB.mp4` (@louis_rlee). Principe : points échantillonnés sur un volume, un caractère par point selon la lumière, construction pièce par pièce. Son script n'a pas été récupéré : le code est à écrire ici.
- Vidéo de l'ami : `Armes du site ultime\La spéciale.mp4` (mondes 3D avec portes). La barre à dépasser : des portes qui donnent envie d'entrer.
- Sélection de Codex (`selection-reels-passation-fable.md`) : vue éclatée « Anatomy », revue de design en deux passes puis preuves Playwright, règles de geste d'Emil Kowalski, contre-épreuve anti-gabarit.
- Le métier : table d'animation à disque et réglette à tenons, feuille d'exposition, charte de timing, pantin à attaches parisiennes, théâtre de papier, livre animé, vidéo mapping.
- Le goût de Kami (profil public) : couleurs franches, personnages expressifs, médiéval et châteaux, fleurs, étoiles. S'en inspirer pour l'ambiance, ne reproduire aucune de ses images.

## 7. Le critère final

Devant chaque écran, trois questions. Est-ce qu'on le reconnaîtrait sans le logo ? Est-ce que Joanna trouve son action en moins de trois secondes, au téléphone ? Est-ce que ce qui bouge explique quelque chose ? Si une réponse est non, on recommence.
