# L’Observatoire des marées

Depuis la Liaison Nexus du château, « Entrer dans l’Observatoire des marées » ouvre le pupitre de Joanna. Le bouton Précédent du navigateur ramène au château. Pour jouer hors ligne, exporter depuis `source/` avec `node scripts/exporter-genesis-v.mjs`, puis ouvrir `dist-recette/Reveil_du_Nexus.html`. Le fichier contient le dessin, le moteur et les commandes.

## Une scène complète

Joanna incline le lancer et règle l’impulsion. Planète Kami lit l’issue de cette prévision. Dark Kami compare réellement 29 angles et 20 impulsions. Parmi les passages possibles, il privilégie le réglage le plus proche du geste en cours. Joanna décide de l’adopter ou de lancer sa propre trajectoire. Le réglage initial (+2°, 195) sort de la carte. La suggestion (+6°, 190) franchit la porte en 3,4 secondes de temps simulé. Joanna peut rappeler la graine en cours de vol. Le mode mouvement réduit donne le résultat immédiatement.

Les deux corps sont dessinés en calques de papier, avec leurs anneaux, expressions et pivots lumineux. La ligne discontinue donne la prévision. Le trait plein suit le vol. Le moteur intègre deux attractions adoucies avec Euler semi-implicite au pas de 1/60, dans un plan de 880 × 366. Le rendu s’arrête au repos et en arrière-plan. Sur petit écran la résolution du dessin est plafonnée. Une annonce texte décrit l’issue sans dépendre de la couleur ou du canvas.

## Événements et mémoire

| Dans le jeu | Contrat utilisé |
| --- | --- |
| Demande d’avis, calcul de Dark, adoption, départ, arrivée ou rappel | Type fermé, numéro d’ordre, horodatage, auteur et témoins dérivés du type, angle, impulsion, issue pour l’arrivée. |
| Carnet de Joanna | Les 64 derniers événements. L’export JSON v1 tient dans 32 Kio. Le carnet est temporaire au départ. |
| Souvenir de chaque Kami | Filtre par témoin. Planète ne se souvient pas du conseil privé de Dark et réciproquement. Les deux voient les vols. |
| Transfert | « Exporter » et « Importer ». Un carnet ouvert exige confirmation avant remplacement. Un fichier invalide laisse les événements en place. La case de conservation concerne ce seul navigateur. |

Les répliques sont écrites et sélectionnées localement selon l’issue calculée. Le calcul, le choix de Joanna et le résultat sont enregistrés séparément. Pas de voix ou d’inférence distante dans cette scène. Avec le modèle suivant, ces faits restent lisibles indépendamment du fournisseur.

## Passage possible au Nexus entier

| Chantier | Premier morceau livrable | Vérification |
| --- | --- | --- |
| Genesis Zero et Living Spectrum | Faire de la table un objet dans une seule salle 3D avec avatar choisi par Joanna. Le décor papier reprend les deux couleurs de la carte et réagit aux mêmes événements. Prévoir une entrée 2D directe. | Parcours complet au clavier et au toucher. Les réglages, l’échec et le succès doivent être identiques entre les deux vues. |
| Rivalité, langage non verbal et Living RPG | Une téléportation rare de Dark coûte une ressource du jeu. Il garde un instant le regard sur Joanna si elle interrompt la dispute. Pendant un défi, suspendre action et répliques à son intervention. | Tester interruption pendant la préparation, le mouvement et le retour. Le résultat dépend du geste de Joanna. |
| Living Voice | Un arbitre de parole reçoit la demande de tour, la priorité d’interruption, puis le signal de fin de l’énoncé. Sous-titres issus du même texte. | Une interruption coupe l’ancien son avant la prochaine voix. Deux personnages ont des voix et des historiques distincts. |
| Personnalité et modèles multiples | Identité, règles, faits observés et décisions de Joanna restent dans le Nexus. Un routeur futur reçoit une tâche, langues, outils autorisés et budget. Il filtre les modèles éligibles, puis les classe selon réussite mesurée, latence et coût daté. Au budget zéro, sélectionner le moteur local. | Simuler panne ou remplacement du fournisseur. Rejouer les faits et vérifier voix, caractère, consentements et souvenirs. Un modèle suggère, le moteur valide l’action. |
| Atelier de compétences et forge | Décrire chaque outil par ses entrées, sorties, permissions, version et limite de temps. Premier outil réutilisable proposé, la sonde de trajectoires. La forge future produit un objet JSON qui respecte un schéma borné. | Un mini-jeu isolé reçoit une copie du monde et un canal de messages validés. Le scénario ignore tout accès aux comptes, offres, secrets ou commandes externes. |
| Chronologie et sauvegarde de l’univers | Relier les événements par identifiant de scène, d’opération et de parent. Réaliser des instantanés versionnés, exportables par Joanna, avec migrations testées. Le graphe affichera demande, exécution, annulation et résultat à partir de ces faits. | Restaurer un instantané dans un nouvel univers puis rejouer une branche. Détecter les archives tronquées. L’import local actuel préserve seulement le carnet de cette scène. |

## Recette

`node scripts/recette-genesis-v.mjs` vérifie le calcul, les limites et les témoins. Après export, `node scripts/recette-genesis-v.mjs --navigateur` vérifie le fichier autonome sous Chromium, au tactile et au clavier. Les captures sont écrites dans `dist-recette/genesis-v/`. La PR utilise également le contrôle habituel du château.
