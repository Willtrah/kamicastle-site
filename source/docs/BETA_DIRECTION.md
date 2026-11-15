# BÊTA « Château de papier » — direction artistique et technique

11 novembre 2026 · Claude Fable 5.2. Document de référence de la BÊTA : toute personne ou IA qui y travaille le lit avant d'écrire. Il complète `DIRECTION_ARTISTIQUE.md` (qui reste la loi de l'Original) et prime sur lui **dans la BÊTA seulement**, comme l'autorise `MISSION_BETA.md`.

## Le parti

**Tout est une feuille posée sur une table lumineuse.** Le site devient le poste d'une animatrice la nuit : autour, l'atelier sombre ; au centre, le disque lumineux d'une table d'animation ; dessus, des feuilles perforées. Le château de Kami est un pop-up de papier découpé qui se déplie sur ce disque. Chaque porte du château ouvre une fonction du site.

Ce parti vient du métier de Joanna (cut-out, pantins articulés, feuille d'exposition, 24 images, lumière de projection) et de ce que le site possède déjà : des décors en papier découpé et le pantin de Kami du jeu Pose clé. On ne plaque pas un style : on pousse jusqu'au bout celui qui est déjà là.

Trois niveaux de présence, au choix de l'utilisatrice :
1. **L'entrée** : le château se déplie (2 à 3 secondes, passable d'un geste, jamais rejoué de force).
2. **L'exploration** : on tourne autour du château, le pantin de Kami marche vers la porte choisie, la porte s'ouvre sur la lumière de la table.
3. **Le travail** : une feuille claire, calme, nette. Dès qu'une feuille de travail est ouverte, la scène 3D cesse d'être rendue.

Règle d'or : **l'accueil donne les actions du jour tout de suite**, même sur téléphone, même sans 3D. Le château se charge autour, jamais devant.

## Les motifs, et à quoi ils servent

| Motif | Origine dans le métier | Usage dans l'interface |
| --- | --- | --- |
| Perforations (un rond, deux rectangles) | Feuille d'animation tenue par la réglette à tenons | En tête de chaque feuille ; la barre de navigation est la réglette où s'accrochent les rubriques |
| Feuille d'exposition | Grille image par image du plan | Listes d'offres en lignes numérotées, colonnes fines, chiffres tabulaires |
| Charte de timing | Trait gradué que l'animatrice dessine sur une pose clé | Explication du score : chaque critère est un intervalle, acquis à l'encre, manquant au crayon rouge pointillé. Toujours doublée d'un texte |
| Crayon bleu | Trait de construction | Aides, explications, repères |
| Crayon rouge | Correction du superviseur | « À vérifier », erreurs, alertes |
| Pelure d'oignon | Voir la pose précédente par transparence | Transitions de feuille en trois poses fantômes à 12 images par seconde |
| Pivots | Articulations du pantin | Points d'articulation visibles, curseur image par image |
| Lumière | Table lumineuse, projecteur de mapping | Halo sous les feuilles ; cône de projection sur le Mur |
| Glyphes | Référence du propriétaire (réel du sablier en lettres) : on reprend la technique, pas l'objet | Dimension Nexus : tout le monde visible est fait de caractères. Le château s'y construit pièce par pièce en glyphes, ses portes s'ouvrent en pluie de lettres, le pantin de Kami y marche en glyphes. Le sablier n'est pas copié |

Un motif sans usage est retiré.

## Couleurs

Feuilles claires pour lire et travailler, atelier sombre autour.

| Jeton | Valeur | Rôle |
| --- | --- | --- |
| `--b-nuit` | `#0E0B16` | Fond de l'atelier |
| `--b-nuit-2` | `#171226` | Surfaces sombres, barre |
| `--b-papier` | `#FBF4E6` | Feuille |
| `--b-papier-2` | `#F3E9D4` | Feuille en retrait, lignes alternées |
| `--b-calque` | `rgba(251,244,230,.74)` | Papier calque, panneaux flottants |
| `--b-encre` | `#1B1626` | Texte sur papier (contraste supérieur à 14:1) |
| `--b-graphite` | `#5B5568` | Texte secondaire sur papier (supérieur à 6:1) |
| `--b-halo` | `#FFE9A8` | Lumière de la table |
| `--b-rouge` | `#C92A37` | Action principale, crayon rouge (blanc dessus : supérieur à 5:1) |
| `--b-bleu` | `#2F6FB5` | Crayon bleu, liens, construction |
| `--b-bleu-nuit` | `#23406B` | Aplats, short du pantin |
| `--b-or` | `#F2B84B` | Sélection, étoiles, score fort (jamais comme couleur de texte sur papier) |
| `--b-vert` | `#1F7A68` | Fait, « postulé », correspondance |
| `--b-kraft` | `#B8926A` | Carton, bottes, sacoche |

Le pantin garde ses couleurs : cheveux noirs, ruban et haut rouges, short bleu, collant rayé, bottes brunes.

## Typographie

Polices déjà présentes dans le dépôt, aucune nouvelle. Titres : Bricolage Grotesque, largeur resserrée, casse de phrase. Texte : Atkinson Hyperlegible Next, 16 px minimum sur téléphone. Annotations rares, comme écrites en marge : Instrument Serif italique. Chiffres tabulaires dans les feuilles d'exposition. Glyphes du Nexus : police à chasse fixe du système, dessinée dans un atlas au moment de l'exécution.

## Les portes du château

Répartition confirmée par le propriétaire le 12 novembre (voir « Décisions du 12 novembre » plus bas). Chaque porte est aussi un vrai bouton HTML, atteignable au clavier, listé dans la réglette.

| Porte | Pièce du pop-up | Ouvre |
| --- | --- | --- |
| La vigie | Tour de guet à lanterne | La veille : aujourd'hui, offres, salaires, contacts |
| L'atelier | Aile à grande verrière éclairée | Table lumineuse, jeu Pose clé, mon travail, retouche |
| Le mur | Grande façade et petit projecteur | Les œuvres, en projection |
| L'observatoire | Coupole et planète | Planète Kami, compagnon, scènes |
| La chambre | Tourelle à serrure | Ma chambre (privée) |
| Le pont-levis | Porte principale | Retour à la version originale |

## Décisions du 12 novembre (questions 1, 4 et 5 du carnet d'inspiration)

- **Les portes** : la répartition du tableau ci-dessus est retenue telle quelle (vigie → veille, atelier → table lumineuse, Pose clé et Mon travail, mur → œuvres, observatoire → Planète Kami et scènes, chambre → Ma chambre, pont-levis → version originale). Les couleurs et emplacements relevés sur `bf4b1123` (carnet, partie 2.1) restent à apparier à ces six rubriques.
- **L'entrée** : le dépliage `89b601b9`. La feuille qui se relève en château est la signature du site ; la descente du ciel `5ae8a80e` n'est pas retenue pour l'entrée.
- **Le pantin** : ce n'est pas une œuvre de Joanna. `studio/pose-cle/rig.ts` le déclare personnage original du site. Il peut être animé et modifié librement.

## Un château par dimension, et la fusion (décision du propriétaire, 12 novembre)

- Chaque dimension a sa propre architecture : château de conte (Nuit), palais de cristal (Glace), temple sous les cerisiers (Sakura), forteresse faite de lettres (Nexus), atelier calme (Bureau).
- Les six portes gardent toujours la même place et la même couleur : on change de château sans perdre son chemin.
- Changer de dimension est une transformation visible : le château se défait pièce par pièce et se rebâtit dans sa nouvelle forme.
- La fusion : l'utilisatrice peut fusionner deux dimensions. Les deux châteaux se défont, leurs pièces tournent l'une autour de l'autre, puis se rassemblent en un château hybride (dix fusions possibles). Ciel et lumière se mélangent. Un geste sépare la fusion. Signe visuel : deux anneaux de laiton en papier découpé, comme les attaches du pantin ; aucun objet repris d'une œuvre existante.

## Le Nexus à deux faces (idée du propriétaire, 12 novembre)

En entrant dans le Nexus, on choisit son côté, et toute l'ambiance bascule (couleurs, sons, attitude de Kami) :
- **Nexus blanc** : lumière, oiseaux de papier blancs, origami nacré, or.
- **Nexus noir** : encre, papillons noirs aux contours violets, architecture déchirée, éclairs violets.
La frontière entre les deux est un passage en yin-yang. Le château en lettres existe des deux côtés.

## Les dimensions deviennent des gélatines

Les cinq dimensions de l'Original (nuit, glace, sakura, nexus, bureau) restent toutes, sous la forme de gélatines posées sur la lumière : même château, autre ciel, autre teinte, autre matière en suspension. Contrat de la scène : `client/src/beta/chateau3d/types.ts` (`Gelatine`).

| Gélatine | Ciel | Teinte de lumière | En suspension |
| --- | --- | --- | --- |
| Nuit (défaut) | Collines de papier indigo, lune, étoiles sur tiges | Ambre | Étoiles filantes |
| Glace | Montagnes de papier bleu, aurore | Bleu froid | Neige |
| Sakura | Vallée rose, cerisier | Rose | Pétales |
| Nexus | Vide sombre | Blanc froid | Le château et la pluie sont faits de glyphes |
| Bureau | Aucun ciel peint : l’atelier tel quel | Lumière de travail neutre | Rien : aucune particule, aucun mouvement de fond (le calme) |

Tout ce qui est en suspension s'arrête avec « Pause », en mouvement réduit, onglet caché, ou feuille de travail ouverte.

## La 3D

- three.js 0.170 est déjà une dépendance : aucune nouvelle bibliothèque.
- Modèles fabriqués par script dans Blender (sans interface sur ce PC, rendu Cycles sur processeur), exportés en `.glb` : pièces de carton plates à petite épaisseur, couleurs par sommet avec occlusion ambiante cuite, pas de texture. Matériau sans éclairage côté web : rien à calculer en temps réel.
- Nœuds nommés et pivots posés dans Blender : `porte_vigie`, `porte_atelier`, `porte_mur`, `porte_observatoire`, `porte_chambre`, `porte_pont`, chacun avec sa charnière ; pantin articulé à part.
- Rendu à la demande, densité de pixels plafonnée à 1,75, pause hors écran. Budget : moins de 1,2 Mo de modèles, moins de 150 Ko de code 3D chargé à la demande.
- Sans WebGL, ou si le contexte graphique est perdu : affiche fixe rendue dans Blender, portes cliquables par-dessus. En mouvement réduit : même affiche, pas de dépliage.
- Glyphes : nuage de points échantillonné sur le même château (positions, normales, pièce), rendu en caractères depuis un atlas. Code écrit ici, d'après le principe visible dans le réel de @louis_rlee ; son script n'a pas été récupéré.

## Les médias générés

Higgsfield sert aux ciels des gélatines et à une boucle d'accueil de secours. Chaque média retenu est consigné dans `BETA_MEDIAS.md` : prompt, modèle, réglages, date, fichier source, variantes. Ce sont des créations d'interface, jamais attribuées à l'artiste. Aucune œuvre de Joanna n'est envoyée à un service sans son accord.

## Ce qui ne change pas

- Parité : aucune fonction de l'Original ne disparaît. Les outils complexes (table lumineuse, retouche, coaching, chambre) sont repris tels quels dans une feuille, puis habillés.
- Le retour à la version originale reste visible partout, en un clic, sans perdre la route, les filtres ni un brouillon.
- Le site n'envoie rien au nom de Joanna sans sa confirmation. Aucune adresse devinée, aucune compétence inventée, aucun chiffre décoratif.
- Français, tutoiement, casse de phrase, typographie française, pas d'émoji en icône, cibles de 44 px, mouvement réduit respecté.
- Aucune dédicace ni ton affectif dans l'interface.
