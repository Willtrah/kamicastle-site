# Le palais des dimensions

Le 14 décembre 2026, le propriétaire a montré le problème sur téléphone. Deux captures donnent exactement la même réponse vide à « Ya du boulot ? ». Le château du premier écran est une illustration. La vue à 360° et les vidéos arrivent dans un autre écran. L’Igloo annonce tout le catalogue alors qu’une partie seulement tient sur le dôme.

Le point de départ est la [PR 141](https://github.com/Willtrah/kamicastle-site/pull/141). Le projet sert à trouver du travail en animation 2D cut-out, en layout et posing, et en vidéo mapping. La personne garde la décision de candidater. Le château relie la veille, les pièces privées, les outils de dessin et les œuvres.

## Ce qui a orienté la refonte

| Trace conservée | Décision |
| --- | --- |
| [Journal maître Claude Code et Fable](https://github.com/Willtrah/kamicastle-sauvegarde/tree/main/memoire_fondatrice/08_heritage_claude_fable/05_journal_maitre_claude), échanges autour de la fusion et réponse 1927 du journal reconstitué | Les cinq tours gardent leurs fonctions. Deux architectures peuvent cohabiter sur la même maquette. La sixième entrée est le pont qui donne sur le tableau de bord. |
| [Direction de la bêta](https://github.com/Willtrah/kamicastle-sauvegarde/blob/main/memoire_fondatrice/11_heritage_argon/01_ANALYSES_VIDEO/archives_623_reels/BETA_DIRECTION.md), [branche de Fable](https://github.com/Willtrah/kamicastle-site/tree/claude/beta-fable/source/client/src/beta) et [références des 623 reels](https://github.com/Willtrah/kamicastle-sauvegarde/blob/main/memoire_fondatrice/08_heritage_claude_fable/08_tresors_623_reels_et_skills/BIBLIOTHEQUE_SKILLS.md) | La silhouette traduit le monde choisi. La maquette est construite en volume et répond au toucher. Le film de Carbon et la visionneuse de Neon restent consultables séparément. |
| [Livre magique](https://github.com/Willtrah/kamicastle-sauvegarde/blob/main/memoire_fondatrice/LE_LIVRE_MAGIQUE.md), chapitre VI et [défi de Neon](https://github.com/Willtrah/kamicastle-sauvegarde/blob/main/memoire_fondatrice/11_heritage_argon/PROMPT_NEON_REFONTE_CARTE_BLANCHE_EGO.md) | Le critère de réussite est vérifiable. Toucher la Vigie dans la scène doit conduire aux vraies offres. Demander du travail dans la fenêtre rapide puis préciser le lieu dans l’observatoire doit conserver la recherche. |
| [Échanges 🏓 et voix de Dark Kami](VOIX_DARK_KAMI.md), [bible du personnage](DARK_KAMI_BIBLE.md) | Le gardien feint de somnoler et répond par un clin d’œil avec une sélection utile. Son anneau reste en or. Le rose trahit son embarras. Son observatoire appartient au Nexus. |
| [Carnet du propriétaire](CARNET_DU_PROPRIETAIRE.md), 7 novembre | Le verre à transmission est un choix mémorisé. L’aurore, les reflets turquoise et les cartes restent en couleur dans les deux réglages. |

Le corpus de travail englobe les textes des deux dépôts, les trois exports de conversation disponibles et les journaux Claude archivés. Le journal maître a été réassemblé depuis 64 fragments. L’indexation et la recherche dans ces textes ont guidé la lecture des passages pertinents. Les échanges privés et les fichiers de travail n’ont pas été recopiés dans le site.

## Repères

| Dimension | Forme et usage |
| --- | --- |
| Nuit | Château de papier, horloge, veille par métier et accès aux offres gardées. |
| Glace | Flèches de cristal, igloo par lots de 36 cartes ou jusqu’à 60 en haute résolution. Filtres France, télétravail intégral et score de 70 % ou plus. La liste textuelle du lot fonctionne aussi sans WebGL. |
| Sakura | Pagodes et cerisiers. Dans le sanctuaire, toucher la fleur choisit le meilleur score du filtre actif. |
| Nexus | Citadelle à étages suspendus. Les deux planètes, le choix du personnage, la joute et les espaces de discussion y sont disponibles. |
| Bureau | Maquette sur papier quadrillé. L’entrée ouvre le bureau calme. |

Dans Fusion, le premier monde règle les commandes et l’ambiance. Le second fournit les deux ailes intermédiaires. Les dix paires sont disponibles dans les deux sens. Un toit Nexus sur une maquette Glace n’active aucune planète.

### Traversée

La commande **Immersif** agrandit la scène en conservant le sélecteur de dimensions et les cinq entrées. Toucher une tour, même depuis la vue compacte, étend automatiquement le château à la taille de l’écran pendant le voyage. Les commandes de navigation s’effacent pour ne laisser que le raccourci de passage.

Le moteur Three.js regroupe les géométries par tour. Il teste le rayon du doigt sur les maillages. Le glissement fait tourner la vue. La caméra rejoint la porte, les battants pivotent et le seuil lumineux raccorde la façade à un vestibule intérieur en perspective. La caméra traverse ses arches avant d’ouvrir la destination. L’Observatoire déploie les univers, le Mur ouvre la galerie, l’Atelier rejoint la table et la Chambre conserve sa serrure.

Échap permet de passer. En pause ou en mouvement réduit, la destination est immédiate. En l’absence de WebGL, le décor illustré et les commandes textuelles prennent le relais. Les deux décors peints sont des WebP originaux. Les tours, les portes et le couloir sont des volumes calculés dans le navigateur. Les anciennes séquences vidéo ne pilotent pas les tours.

### Ce que Dark Kami sait faire

Essai reproductible depuis Nexus, puis Discussion sous Dark Kami.

1. Demander « Ya du boulot ? ». Le personnage sort les trois meilleures fiches disponibles et annonce le nombre trouvé. La réplique du clin d’œil a un enregistrement français.
2. Entrer chez Dark Kami et demander « Et en France ? », puis « À Paris ? » et « Plutôt en télétravail ? ». La sélection est recalculée sur le catalogue complet à chaque demande.
3. Répondre « oui » à la comparaison, demander « la deuxième », puis « et le salaire ? ». Le salaire reste inconnu quand la fiche ne le précise pas.
4. Essayer « les suivantes », « sans télétravail » ou « sans filtre ». Recommencer efface la discussion. Quitter Nexus réinitialise les filtres conversationnels en mémoire.

Le dialogue s’appuie sur les règles locales, les fiches et les répliques déjà produites. Il ne dispose pas d’une compréhension générale de toutes les conversations. Une prise studio ne lit que les mots qu’elle contient. Les détails variables restent affichés. Leur lecture complète dépend de la voix locale choisie sur l’appareil.

### Outils de décision et de dessin

Le comparateur ouvre deux colonnes depuis la veille ou depuis les résultats filtrés. Chaque colonne permet de changer de fiche, vérifier le contrat, le lieu, les spécialités, les dates et le salaire, puis garder l’offre. Les candidatures qui ont déjà avancé conservent leur état.

Sur la Table lumineuse, la réglette parcourt les dessins et affiche le temps en millisecondes. Le choix Aller-retour s’applique à la prévisualisation et au WebM. Pour six dessins à 24 images par seconde, le cycle comporte dix images. Les dessins sources et la sauvegarde du projet restent intacts.

## Continuité

Les mesures et limites sont dans le [journal](JOURNAL.md). Les captures et les sources sont regroupées dans la [sauvegarde du palais](https://github.com/Willtrah/kamicastle-sauvegarde/tree/main/memoire_fondatrice/palais_des_dimensions).

## Le seuil des mondes · 14 décembre 2026

Depuis le palais, **Papier** déplie une maquette sur un livre ouvert. La préférence locale `kami-papier-3d` survit au rechargement. Les deux architectures utilisent les mêmes volumes de sélection, les cinq destinations et les fusions. La commande reste disponible en mode Immersif. Sans WebGL, le livre utilise l’image des archives et les boutons restent accessibles.

Dans Glace, les briques sont opaques dans les deux réglages. La haute résolution augmente le nombre de fiches et le détail des reflets. La carte est plaquée sur la face visible et se dégage quand le bloc approche.

Dans Nexus → Dark Kami, essayer **Écouter**, puis **Une histoire**, « dans le ciel », « Lune », « on frappe ». Le chemin de la mer change les scènes. Une question d’emploi permet de reprendre la recherche. Les détails variables sont lus par synthèse française locale si disponible. En son coupé, utiliser Ambiance. La voix studio conserve les enregistrements exacts. La conversation repose sur les intentions reconnues et les choix du fil.

## L’archipel des mondes habités · 14 décembre 2026

**Déployer** écarte les cinq tours. La caméra suit le volume de la maquette. En entrant dans une tour depuis la vue déployée, les éléments se rejoignent avant le passage. **Réunir** referme la maquette. La rotation permet de découvrir les maisons au dos du livre de papier. Le pont et **Mes offres du jour** amènent au bloc À l’affiche. Les archives locales sont chargées à la première sortie de l’accueil immersif.

Sur la Table lumineuse, tracer une forme ou ouvrir l’exemple d’atterrissage. **Suspendre au château** calcule un masque à partir de la seule image sélectionnée. Choisir le côté puis confirmer. Revenir avec **Aujourd’hui**. Toucher le médaillon pour changer de côté ou le retirer. Le PNG de 320 × 320 reste dans le stockage local du navigateur sur ce domaine, visible par toute personne utilisant ce profil sur le site. Il ne contient ni titre, ni calques voisins, ni traits effacés. Il ne remplace jamais l’enregistrement du projet. Il n’apparaît pas sur le seuil public.

Dans l’observatoire de Dark Kami, essayer « J’ai inventé un dragon qui a peur du vide », « Dans une tour », « Il s’appelle Silex », « Il construit un ascenseur », puis **Notre histoire**. Le personnage, un lieu et le dernier détail sont conservés dans le fil. « Remplace la tour par une cabane » corrige le décor. Une demande d’emploi met fin au récit. Le dialogue repose sur des règles et des répliques locales avec des limites de vocabulaire.

### Porte publique, indépendante de la publication de l’application

L’entrée de la Chambre est intégrée à React. Le chargeur `porte-kami.php` appelle le gabarit privé `page.php`. Le workflow habituel préserve le chargeur. Le gabarit a été habillé séparément avec sauvegarde préalable lors de la [livraison du seuil](https://github.com/Willtrah/kamicastle-site/actions/runs/49345403611) sur la branche isolée `ops/entree-celeste` (3798114). La branche d’exploitation reste séparée. Sa politique de contenu permet les styles intégrés et les images en données. Aucun assouplissement nécessaire.

Depuis `source`, sur une copie privée du gabarit d’origine hors de la racine web, la commande suivante produit un nouveau fichier. Elle ajoute uniquement du CSS et le WebP encodé avant la fermeture du style. Elle refuse un fichier de sortie déjà présent et un gabarit inconnu.

```sh
node scripts/seuil.mjs /chemin/prive/page.php /chemin/prive/porte-habillee.php
php -l /chemin/prive/porte-habillee.php
```

Vérifier sur une instance privée le rendu d’erreur, les deux destinations et la réponse non authentifiée 401 avant tout remplacement sur le serveur. Conserver le fichier PHP hors de Git. La réponse publique a été relue en 320, 390 et 1440 px sans soumettre le formulaire.
