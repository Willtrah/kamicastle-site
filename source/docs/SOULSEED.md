# SoulSeed — Le Nexus vivant

Dans le tableau de bord de la branche SoulSeed, ouvrir **Explorer le Nexus vivant** ou suivre `#soulseed`. Dans l’hologramme, le lien donne accès à la même carte. La fusion et les palettes règlent le décor artistique.

## Essayer sur téléphone

Le [paquet de la version du 19 novembre](recette/SoulSeed-mobile-20261119.zip) contient **SoulSeed_Mobile.html**. Télécharger le ZIP, extraire le HTML, puis ouvrir ce fichier dans un navigateur. Le réseau peut être coupé. La capture portrait de 13 secondes possède un lecteur natif dans le même fichier, sous la carte. Le [MP4 séparé](recette/soulseed-parcours-mobile.mp4) et la [capture du trajet](recette/soulseed-parcours-mobile.jpg) accompagnent cette version.

Au démarrage, toucher **Tracer le chemin** avec Portail et Dark Kami. **Suivante** expose la source du choix d’interlocuteur. **Voir la carte** montre cette liaison en pointillés dorés. **Revenir aux étapes** ramène le clavier ou l’écran tactile aux commandes. Choisir ensuite Glace comme départ et relancer pour observer **Incertitude**. Les références des deux extrémités et le verdict sont conservés avec l’opération de lecture du registre. La navigation entre étapes consulte la structure versionnée. La circulation des événements possède son propre signal.

Dans le site intégré, une preuve de filtrage dispose de **Voir la lecture d’origine** si l’observation est encore retenue. Cette action retrouve le fichier ou le bulletin dont provient le tableau effectivement filtré. Une relecture de diagnostic, même plus récente, ne remplace pas cette référence. Les imports seuls et les lectures sorties du journal ont un affichage distinct.

## Trois gestes pour explorer

1. Dans le tableau de bord, saisir un terme dans la recherche, relever le nombre de fiches puis ouvrir la carte. **Dernier signal** retrouve la relation Catalogue → Recherche, la source des fiches et les étapes du filtre. Seul le compteur entre dans le journal.
2. Choisir **Dark Kami** puis ouvrir **Choix de Dark Kami** dans le carnet. La relation remonte au sélecteur d’interlocuteur dans `App.tsx`. **Rejoindre Dark Kami** ouvre sa scène dans le site. Se déplacer d’un astre à son voisin, filtrer les familles ou utiliser **Rapprocher** fonctionne aussi dans le fichier autonome.
3. En mode réel, ouvrir **Vérifier un fragment de relation**. `{"de":"nexus","vers":"dark"}` confirme une relation du registre. `{"de":"glace","vers":"dark"}` rend « Aucune preuve disponible ». Une accolade isolée `{` provoque « Format invalide ». **Démonstration** propose un second journal où avancer, transmettre puis résoudre ou faire échouer une lecture fictive. Revenir au mode réel retrouve les observations de l’onglet.

## Lire la carte

| Élément | Ce qu’il représente |
| --- | --- |
| Astre et emblème | Un composant, un outil métier, une dimension ou un personnage du registre versionné. Une définition manquante reste visible depuis la relation qui la référence. |
| Filament | Une relation orientée déclarée dans `client/src/soulseed/registre.ts`. Les chemins index et fragment relient tous deux le cœur au registre. |
| Impulsion et couleur | La dernière phase observée sur ce chemin. L’intitulé du signal et son origine sont disponibles au clavier et en mouvement réduit. |
| Encoches près du cœur | Jusqu’à 16 phases du journal courant. Les courbes de relief et les orbites extérieures sont artistiques. Le cœur ne bat que sur observation ou commande fictive identifiable. |
| Carnet, état, « À examiner » | Le rôle, la provenance et les voisins du composant. Un échec récent y reste inspectable quand une autre opération réussit. |

Les états sont repos, éveil, circulation, résolution, incertitude et rupture. Une résolution donne une impulsion de 2,2 s. Une observation vieille de cinq minutes passe à l’incertitude. La date de publication du catalogue ou du bulletin est examinée séparément. Après 24 h, avec une date future ou une publication non datée, sa fraîcheur est inconnue. Une consultation du fichier peut donc réussir alors que sa fraîcheur reste incertaine.

## Périmètre des preuves

- **Site intégré.** Montage, dimension appliquée, changement d’interlocuteur, lecture et validation des deux fichiers, réponse à la lecture habituelle de la veille PHP, et total affiché par le filtre. La requête de veille existante fournit la preuve. Son état concerne la dernière réponse reçue dans cet onglet.
- **Autonome.** Le registre, le vérificateur de fragments, le graphe, les deux modes et le journal fonctionnent hors ligne. L’export référence le catalogue et les personnages du site. Les offres, carnets et scènes restent dans l’application intégrée.
- **Mode démonstration.** Les états fictifs disposent d’une instance de cœur en mémoire, remise à zéro à la sortie. État réel, cause fictive et commandes de décor ont chacun une origine explicite.

## Continuité et dépendances

Chaque opération a un identifiant aléatoire, des phases horodatées et au plus une fin. Son lien désigne la source de code et les deux extrémités. Un nouvel essai référence la première rupture. La relecture manuelle du fichier catalogue dispose d’un seul essai supplémentaire sur erreur réseau ou réponse HTTP 5xx. Une annulation, une erreur de format ou un HTTP 4xx terminent la tentative.

L’historique est en mémoire par défaut. **Retrouver le journal après actualisation** autorise `sessionStorage` sur cet onglet. La limite est de 48 traces pendant 30 minutes. À la reprise, les champs et transitions sont validés, une opération ouverte devient interrompue, et l’interface identifie les observations restaurées. Une copie illisible est écartée. **Effacer le journal local** vide l’historique. Décocher la reprise supprime sa copie. Un refus du navigateur laisse un avis visible. La persistance du graphe de relations relève du code versionné dans Git.

Les détails admis sont des compteurs, une date de publication, une catégorie de catalogue, des identifiants techniques d’opération et les deux identifiants du registre pour une demande de chemin. Le journal ne recueille aucune saisie, annonce, URL personnelle, conversation, identité de profil ou extrait de CV. Il ne dispose d’aucun transport réseau. Les carnets des personnages sont indépendants.

Pour inscrire un composant, ajouter sa fiche dans `DEFINITIONS`, déclarer son lien avec sa source dans `LIENS` et instrumenter l’opération dans le composant qui connaît le résultat. Les emplacements de la carte et les voisins sont recalculés à partir du registre.

## Ouvrir et vérifier

Depuis `source`, `node scripts/exporter-soulseed.mjs` produit `dist-recette/SoulSeed.html`. Ouvrir ce fichier localement. Les contrôles ciblés sont `npm run check`, `npx vitest run client/src/soulseed client/src/veille.test.ts` et, après l’export, `npm run test:e2e -- tests/soulseed.spec.ts`.

La recette Chromium a retrouvé les 18 fiches du filtre « storyboard » sur le fichier disponible pendant la session. Le service PHP du site de recette a répondu en erreur. Le filtre est resté utilisable et sa preuve a identifié `data/offres.json`. L’artefact **SoulSeed** du workflow de PR contient le fichier autonome. La recette couvre Chrome desktop et un petit écran tactile émulé. Android et iOS physiques restent à essayer.

[Carte de la recherche](recette/soulseed-recherche.jpg) · [Origine du filtre](recette/soulseed-origine.jpg) · [Rupture en mode réel](recette/soulseed-rupture.jpg) · [Capture vidéo des deux modes](recette/soulseed-en-action.mp4)
