# MANIFEST — projet Kami (veille emploi de Joanna Albert)

## 2 janvier 2027 — Astra (Codex, GPT-6) — Le Roi, la fontaine et la veille

- `genesis-roi.ts`, `genesis-poursuite.test.ts` et `genesis-jardins.css` corrigent le trajet et la présentation du défi.
- `Glissade.tsx`, `genesis-fleur-glace.ts`, `genesis-fleur-glace.test.ts`, `genesis-monde.ts` et `genesis-quartier.ts` relient la victoire à la fontaine.
- `client/public/veille/veille.php`, `controle_liens.php`, `tests/suspension_jobvfx.php` et `.github/workflows/suspension-jobvfx.yml` gèrent la suspension et son contrôle indépendant.

## 31 décembre 2026 — Astra — Visite des studios

| Fichier | Intervention |
|---|---|
| client/src/renaissance/Genesis.tsx | Plan, commandes tactiles, entrée et retour de la Chambre, libellé de lecture privée. |
| client/src/renaissance/genesis-monde.ts | Arrêt du trajet à la demande, priorité de X à proximité, manette et réutilisation du moteur de rendu. |
| client/src/renaissance/genesis-atlas.ts | Préservation des escales existantes et façade supplémentaire si nécessaire. |
| client/src/renaissance/genesis-rivages.ts | Vitrail et enseigne de l’atelier. |
| client/src/renaissance/AtelierStudio.tsx | Visite, choix de l’offre, commandes, historique des gestes, repli en cas d’indisponibilité 3D. |
| client/src/renaissance/atelier-scene.ts | Décor 3D original, œuvres animées et ressources libérées à la sortie. |
| client/src/renaissance/atelier-studio.css | Présentation et adaptation au format. |
| client/src/renaissance/atelier-studios.ts | Correspondances employeur et dédoublonnage des offres. |
| client/src/renaissance/atelier-studios.test.ts | Quatre cas de contrôle des correspondances et des escales. |
| docs/JOURNAL.md, docs/CARNET_DU_PROPRIETAIRE.md, MANIFEST.md | Suivi et vérifications. |

## 31 décembre 2026 — Astra — Chambre, Nexus et salons

| Fichier | Intervention |
|---|---|
| ../.github/workflows/publier.yml | Construction sans secret, lot borné et restauration automatique du frontal. |
| MANIFEST.md | Inventaire de la passe. |
| client/public/audio/jardins-aube.mp3 | Ambiance originale des jardins, 24 s, mono, 80 kbit/s. |
| client/src/App.tsx | Transmet le suivi local des offres aux deux salons. |
| client/src/components/HistoriqueOffres.tsx | Recherche par identifiant, source, pays et texte avec bilan des variations. |
| client/src/components/KamiBaladeuse.tsx | Suspend la voix du compagnon en Nexus. |
| client/src/components/NexusCanvas.tsx | Défilement des signes et des libellés selon la charge. |
| client/src/components/Offre.tsx | Affiche le statut à revérifier sur les cartes. |
| client/src/components/historique.css | Adapte le panneau de recherche et les résultats aux petits écrans. |
| client/src/frequence-nexus.ts | Compteur entier, synchronisation des onglets et vitesse du décor. |
| client/src/historique.test.tsx | Couvre les trois sources secondaires, la lecture du bilan et la recherche. |
| client/src/historique.ts | Sépare les actives des archives par ID avant dédoublonnage des lots de secours. |
| client/src/lecture.css | Sépare les cibles tactiles de retour et d’ouverture de la fiche regroupée. |
| client/src/main.tsx | Écoute des contrôleurs dès l’accueil. |
| client/src/nexus.ts | Remise à zéro du compteur et de la lumière. |
| client/src/renaissance/AccesChambre.test.tsx | Vérifie la continuité du même élément pendant le chargement. |
| client/src/renaissance/AccesChambre.tsx | Garde le sceau jusqu’au premier rendu ou au plan. Retour et nouvel essai volontaires. |
| client/src/renaissance/Arene.tsx | Recherche, choix, conservation et résultat du Face à face. |
| client/src/renaissance/CadranChambre.tsx | Instruments solaires et onde de la radio. |
| client/src/renaissance/DialogueLocal.tsx | Prise en compte de l’interaction avec Dark Kami dans le fil local. |
| client/src/renaissance/DialoguePlanetes.tsx | Conseils des deux planètes, raccourcis et retour vers la Chambre. |
| client/src/renaissance/Genesis.tsx | Radio immédiate, lecture privée, équipement et commandes directes. |
| client/src/renaissance/Glissade.tsx | Accord du Roi et fin de la revanche après victoire. |
| client/src/renaissance/NexusReacteurHz.test.tsx | Tests des très grands nombres, de la pluie, du maintien et de la remise à zéro. |
| client/src/renaissance/NexusReacteurHz.tsx | Maintien, pas variables, multiplication et retour au repos. |
| client/src/renaissance/Orbite.tsx | Conserve les messages à l’écran sans les prononcer. |
| client/src/renaissance/Palais.tsx | Sceau intégré à l’entrée et liaison avec le passage. |
| client/src/renaissance/VeilleDePoche.tsx | Nom accessible du bouton de score fondé sur son libellé visible. |
| client/src/renaissance/arene.css | Lisibilité du comparateur et des choix tactiles. |
| client/src/renaissance/cadran-chambre.css | Ceinture tactile et station de radio en portrait et paysage. |
| client/src/renaissance/dialogue-planetes.css | Présentation des recommandations et des actions des deux salons. |
| client/src/renaissance/entree-emeraude.test.ts | Vérifie le délai et la sortie en cas d’erreur. |
| client/src/renaissance/entree-emeraude.ts | Libère la galerie quand le chargement signale une erreur. |
| client/src/renaissance/galerie-emeraude.ts | Perspective de la galerie et lumière du seuil. |
| client/src/renaissance/genesis-chateau.ts | Vantaux incrustés, vitrail, bannières et marquages plans. |
| client/src/renaissance/genesis-cour.test.ts | Contrôles du soleil, des UV et de l’arrivée en Glace. |
| client/src/renaissance/genesis-decor.ts | Éclairage astronomique, lumière centrée, façades et cour. |
| client/src/renaissance/genesis-equipement.ts | État de session et persistance des accessoires. |
| client/src/renaissance/genesis-interaction.test.ts | Proximité, priorité, voiture arrêtée, nuage, Z et propulsion. |
| client/src/renaissance/genesis-interaction.ts | Détection du studio et de la dernière annonce, restauration du Boost Z. |
| client/src/renaissance/genesis-jardins.css | Sépare le plan du style des boutons et retire l’ancienne animation d’attente. |
| client/src/renaissance/genesis-joanna.ts | Appui, genoux et réception du saut de portière. |
| client/src/renaissance/genesis-manette.test.ts | Triangle, Rond, Options et boost maintenu. |
| client/src/renaissance/genesis-manette.ts | Affectations standard et fronts d’appui. |
| client/src/renaissance/genesis-matieres.ts | Textures originales de pierre, glace et eau avec relief et rugosité. |
| client/src/renaissance/genesis-mesure.ts | Chronométrage séparé de la préparation du premier rendu. |
| client/src/renaissance/genesis-monde.ts | Poursuite sur les deux niveaux, changement de saison et repères. |
| client/src/renaissance/genesis-musique.css | Commande de lecture compacte. |
| client/src/renaissance/genesis-musique.test.ts | Contrôles des ambiances par dimension, du vent et du silence. |
| client/src/renaissance/genesis-musique.ts | Boucle des oiseaux, souffle du vol et déclic de verre. |
| client/src/renaissance/genesis-pavage.ts | Veines, grain et rugosité du sol de jade. |
| client/src/renaissance/genesis-planetes.ts | Roue forgée, huit orbes, index et dégagement de la cavalière. |
| client/src/renaissance/genesis-poursuite.test.ts | Raccords de chaussée, marquages et façades des bâtiments. |
| client/src/renaissance/genesis-qualite.test.ts | Résolution réduite sur écrans de faible densité. |
| client/src/renaissance/genesis-qualite.ts | Rapport de pixels et adaptation de la résolution. |
| client/src/renaissance/genesis-quartier.ts | Trois plans de montagnes aux arêtes et à la neige irrégulières. |
| client/src/renaissance/genesis-relief.ts | Tests du trajet long, du dénivelé, des obstacles et de la décision. |
| client/src/renaissance/genesis-rivages.ts | Mer ancrée au monde et enseignes visibles de face. |
| client/src/renaissance/genesis-roi.test.ts | Contournement, victoire, tour fermé, fréquences et drapeau. |
| client/src/renaissance/genesis-roi.ts | Chemin local, gabarit et invitation conditionnelle. |
| client/src/renaissance/genesis-roue.test.ts | Encombrement et regroupement en deux maillages. |
| client/src/renaissance/genesis-saisons.ts | Placement du décor en préservant la position de Joanna, givre sur l’igloo. |
| client/src/renaissance/genesis-slalom.ts | Trajectoires, raccourcis, chutes et arrivée. |
| client/src/renaissance/genesis-sortie.test.ts | Marche arrière, vide, obstacle et réception. |
| client/src/renaissance/genesis-sortie.ts | Choix du côté libre et trajectoire de sortie. |
| client/src/renaissance/genesis.css | Rend aux destinations leur hauteur et dégage le plan. Retire l’ancien écran d’attente. |
| client/src/renaissance/guide.test.ts | Cas de recherche par studio, de comparaison et de protection du profil. |
| client/src/renaissance/guide.ts | Comparaisons, raisons du score, entreprise réelle et métiers voisins. |
| client/src/renaissance/joanna-v13.ts | Chargement tactile de la variante avec secours sur le fichier original. |
| client/src/renaissance/nexus-reacteur.css | Commandes de Fusion lisibles sur petits écrans. |
| client/src/renaissance/nexus/Selection.tsx | Sélection d’un compagnon sans voix. |
| client/src/renaissance/nexus/voixNexus.ts | Durée de lecture des répliques, sans requête audio. |
| client/src/renaissance/seuil-emeraude.css | Dessin aux couleurs du château, petits écrans et préférence de mouvement réduit. |
| client/src/renaissance/soleil-annemasse.ts | Coordonnées du soleil et phases du jour à Annemasse. |
| client/src/renaissance/visite.ts | Rubans de la maquette liés à la charge. |
| client/src/scores.test.ts | Test de restitution du contrôle et d’annulation du repli. |
| client/src/scores.ts | Calcul coopératif en cas d’absence du Worker. |
| client/src/utils/sound.ts | Effets sans coupure pilotée par la visibilité. |
| client/src/utils/voix-kami.test.ts | Régression sur la visibilité et la lecture. |
| client/src/utils/voix-kami.ts | Poursuite de la voix au changement d’onglet. |
| client/src/v2/fiche/FicheOffre.tsx | Affiche le statut de fraîcheur de la fiche. |
| client/src/v2/vivant/NexusPremierPlan.tsx | Évite les projections devant la commande de charge. |
| client/src/veille.ts | Valide les données du bilan et les motifs sans exclure une fiche lisible. |
| docs/CARNET_DU_PROPRIETAIRE.md | Décisions du 31 décembre. |
| docs/JOURNAL.md | Résultats et vérifications à poursuivre. |
| package-lock.json | Référence directe à Sharp 0.34.5 déjà verrouillé. |
| package.json | Étape de compilation et déclaration directe de Sharp. |
| scripts/preparer-joanna-mobile.mjs | Production et contrôle du GLB tactile hors navigateur. |
| shared/offres.ts | Normalisation limitée aux filtres réellement utilisés. |
| shared/renaissance/dialogue-planetes.ts | Routage des questions explicites vers le guide local. |
| tests/publication_statique.py | Rejeu du transfert et des échecs sans réseau. |

## 18 décembre 2026 — Salons Paris

| Chemin | Intervention |
|---|---|
| client/public/planete/paris.php | Proxy privé sans outil, rôles fixes et limitation par visiteur. |
| client/src/renaissance/DialoguePlanetes.tsx | Activation de Paris dans un fil neuf. |
| client/src/renaissance/liaison-planetes.ts | Appel même origine. |
| client/src/renaissance/liaison-planetes.test.ts | Isolation des tours et repli 429. |

## Deux planètes en conversation · 17 décembre 2026

| Chemin | Intervention |
|---|---|
| `client/src/main.tsx` | Ouverture des deux salons et maintien du parcours E5 séparé. |
| `client/src/App.tsx` | Routage des boutons de discussion du Nexus. |
| `client/src/components/PlaneteKami.tsx` | Accès depuis la scène rose sans modifier la recherche. |
| `client/src/renaissance/DarkKamiScene.tsx` | Accès à la discussion libre depuis la scène indigo. |
| `client/src/renaissance/DialogueLocal.tsx` | Correction du gestionnaire d’erreur TypeScript du worker E5. |
| `client/src/renaissance/DialoguePlanetes.tsx` | Un fil éphémère par salon, silence, état du moteur et effacement. |
| `client/src/renaissance/KamiEnOrbite.tsx` | Portrait rose issu de la scène 3D du Nexus. |
| `client/src/renaissance/dialogue-planetes.css` | Présentation des salons et disposition mobile. |
| `client/src/renaissance/liaison-planetes.ts` | Connexion contrôlée au PC local. |
| `shared/renaissance/dialogue-planetes.ts` | Protection, continuité, limites du contexte et validation des répliques. |
| `shared/renaissance/dialogue-planetes.test.ts` | Essais sur les deux personnalités avec des messages fictifs. |
| `scripts/maison-planetes.mjs` | Serveur local sur la boucle IPv4, ressources autorisées, requêtes bornées. |
| `scripts/maison-planetes.test.mjs` | Contrôles des origines et du protocole. |
| `scripts/modele-planetes.mjs` | Personnalités et paramètres de génération. |
| `scripts/lancer-planetes.mjs` | Lancement volontaire et préchauffage local. |
| `Planetes.cmd` | Point d’entrée Windows, modes standard et rapide. |
| `docs/MAISON_PLANETES.md` | Accès, installation, fonctionnement et limites. |
| `docs/JOURNAL.md` | Mesures locales et vérifications du 17 décembre. |

## L’archipel vivant · 16 décembre 2026

| Chemin | Intervention |
| --- | --- |
| `client/index.html`, `client/src/main.tsx` | Préchargement du ciel et retrait de l’ancien compteur |
| `client/src/App.tsx` | Routes des dimensions, choix des planètes, exceptions du Bureau et accès privés |
| `client/src/components/SuiteOffres.tsx` | Affichage progressif du catalogue complet |
| `client/src/components/{Hologramme999,KamiBaladeuse,NexusCanvas}.tsx` | Effets bornés, suppression des fréquences fictives |
| `client/src/nexus.ts`, `client/src/nexus.test.ts`, `client/src/components/KamiBaladeuse.test.tsx` | Décor du Nexus et invariants |
| `client/src/renaissance/{architecture,visite}.ts` | Volumes propres aux mondes, sceaux, gardiens et projection des légendes |
| `client/src/renaissance/{Boussole,Palais,Passerelle}.tsx`, `passerelle.css` | Scènes, portes, papier en volume et traversées |
| `client/src/renaissance/{TroneChateauVivant,DarkKamiScene,RechercheKamiBarre,OrbitwellGlassDeck,neon-refonte.test}.tsx` | Accès au Nexus et fin du laboratoire |
| `client/src/renaissance/nexus/{Selection,Portraits}.tsx`, `selection.css`, `naissance.ts` | Face à face 3D et état local de Super Kami |
| `client/src/renaissance/nexus/{plasma,plasma.test}.ts`, `Reacteur.tsx`, `reacteur.css` | Simulation adaptative, mesures, effets et tests |
| `client/src/renaissance/nexus/{repliques,moteurJoute,voixJoute,bancJoute,joute.test}.ts`, `Joute.tsx`, `joute.css` | Dialogue, score, lecture locale et banc de variété |
| `client/src/renaissance/{NexusReacteurHz.tsx,nexus-reacteur.css}` | Retrait de l’ancien réacteur |
| `client/src/renaissance/{Pupitre,Arene,aura,VeilleDePoche}.tsx`, `arene.css`, `aura.css`, `manches.ts`, `manches.test.ts` | Duel et marque persistante, lien vers la dernière offre couronnée |
| `client/src/components/Offre.tsx`, `client/src/v2/fiche/FicheOffre.tsx` | Aura des offres dans les listes |
| `client/src/v2/bureau/{Bureau.tsx,crepuscule.css}` | Quatre indicateurs, verre et variantes |
| `client/src/studio/{Assistante,Chambre,SuperKamiAvatar,Courrier,CandidaturesGroupe}.tsx`, `client/src/components/Lettre.tsx` | Présence de Kami avant et après naissance |
| `client/src/studio/{Courrier,CandidaturesGroupe}.test.tsx` | Noms affichés avant fusion |
| `tests/chateau-mobile.spec.ts`, `scripts/mesurer-archipel.mjs` | Parcours en navigateur et mesure de la pression |
| `docs/{JOURNAL,ARCHIPEL_VIVANT,FACE_A_FACE,PREUVES_PLASMA,JOUTE}.md` | Recette, arbitrages et données de contrôle |

## L’archipel des mondes habités · 14 décembre 2026

| Fichier ou groupe | Intervention |
| --- | --- |
| `client/public/media/{aurores,sakura-ciel}.webp` | Paysages des dimensions Glace et Sakura |
| `client/src/App.tsx`, `client/src/renaissance/{firmament.css,VeilleDePoche.tsx}` | Accueil, navigation vers la sélection et lecture différée des archives |
| `client/src/renaissance/{Palais.tsx,visite.ts,architecture.ts}` | Déploiement, parallaxe, découpes du livre, maisons, galerie et montage progressif |
| `client/src/components/Igloo.tsx` | Dôme, forêt enneigée et lanternes du tunnel |
| `client/src/studio/TableLumineuse.tsx`, `client/src/renaissance/{CielPrive.tsx,ciel-prive.css}` | Médaillon local, aperçu et retrait |
| `client/src/renaissance/DarkKamiScene.tsx`, `shared/renaissance/{cerveau-kami,impro,observatoire.test}.ts` | Récit proposé par Joanna, corrections en cours de dialogue, essais |
| `tests/chateau-mobile.spec.ts`, [guide](docs/PALAIS.md), [journal](docs/JOURNAL.md) | Recette du dessin et des portes, fonctionnement du seuil public |

## Le seuil des mondes · 14 décembre 2026

| Fichier ou groupe | Intervention |
| --- | --- |
| `client/public/media/{ciel,nexus,salles,seuil}.webp` | Quatre décors originaux, encodés en WebP |
| `client/src/main.tsx`, `App.tsx`, `renaissance/firmament.css` | Ciel, lisibilité, salles, mouvements et petits écrans |
| `client/src/renaissance/{Palais.tsx,architecture.ts,visite.ts,dimensions.ts,VeilleDePoche.tsx}` | Livre 3D, architecture, passage, son et commandes |
| `client/src/components/Igloo.tsx`, `client/src/studio/Chambre.tsx` | Maçonnerie opaque et entrée de la Chambre |
| `client/src/renaissance/{DarkKamiScene,TroneChateauVivant}.tsx`, `client/src/utils/voix-kami.ts`, `shared/renaissance/cerveau-kami.ts` | Observatoire, conversation et voix sur appareil |
| `shared/renaissance/observatoire.test.ts`, `client/src/utils/voix-kami.test.ts`, `tests/chateau-mobile.spec.ts` | Choix narratifs, voix locale, lecture MP3 et livre |
| `scripts/seuil.mjs`, `scripts/seuil.css`, [guide](docs/PALAIS.md), [journal](docs/JOURNAL.md) | Intégration séparée du seuil et vérifications |

## Palais des dimensions · 14 décembre 2026

| Fichier ou groupe | Intervention |
| --- | --- |
| [Guide du palais](docs/PALAIS.md), [journal](docs/JOURNAL.md), [carnet](docs/CARNET_DU_PROPRIETAIRE.md) | Sources, parcours, limites et mesures de la refonte |
| `client/public/media/vallee.webp` et `secret.webp` | Ciel du château et observatoire intérieur |
| `client/src/renaissance/Palais.tsx`, `palais.css`, `architecture.ts`, `visite.ts`, `dimensions.ts` | Géométrie, portes, caméra, fusions et repli illustré |
| `client/src/App.tsx`, `Boussole.tsx`, `PortailDimensions.tsx`, `TroneChateauVivant.tsx` | Navigation, contrôle du Nexus et passage de la discussion à la scène |
| `client/src/renaissance/Pupitre.tsx`, `pupitre.css`, `VeilleDePoche.tsx` | Veille mobile, comparaison, apparence des autres écrans |
| `DarkKamiScene.tsx`, `eclipse.css`, `RechercheKamiBarre.tsx`, `shared/renaissance/cerveau-kami.ts` | Visage, dialogue, sélection en plusieurs tours et prises studio |
| `client/src/components/Igloo.tsx`, `igloo.css`, `SanctuaireKami.tsx` | Aurore, qualité et lots d’offres, fleur du meilleur score |
| `client/src/studio/TableLumineuse.tsx` et `aller-retour.ts` | Réglette, lecture et export WebM |
| `tests/chateau-mobile.spec.ts`, `incarnation-planetes.test.tsx`, `neon-refonte.test.tsx`, `RaccourcisDimensions.test.tsx`, `TiroirAmbiance.test.tsx`, `aller-retour.test.ts` | Recette 3D, dialogue, périmètre du Nexus et cycle de dessin |

## L’Observatoire de poche · 14 décembre 2026

| Fichier | Intervention |
| --- | --- |
| `client/src/App.tsx` | Navigation au pouce, retour au château, scènes chargées à la demande, filtrage et préparation des scores |
| `client/src/renaissance/TroneChateauVivant.tsx` | Cinq portes séparées, vidéo à la demande, planètes et joute en dialogue natif |
| `client/src/renaissance/trone-chateau-vivant.css` | Composition téléphone et bureau, thèmes, cibles tactiles et mouvement réduit |
| `client/src/renaissance/Boussole.tsx` | Pictogrammes, menu des dix scènes et des six dimensions |
| `client/src/renaissance/VeilleDePoche.tsx` | Recherche, compteurs, tri des offres à l’affiche, balayage et favoris |
| `client/src/components/IglooApercu.tsx`, `client/src/components/igloo-apercu.css` | Aperçu léger issu de la PR 139, vue 3D à la demande |
| `client/src/scores.ts`, `client/src/scores.worker.ts` | Calcul local hors du fil principal et cache par contenu |
| `client/public/media/kami-ciel-960.webp`, `client/public/media/kami-ciel-1800.webp` | Nouvelle illustration du château de papier à deux résolutions |
| `client/src/scores.test.ts`, `tests/chateau-mobile.spec.ts` | Cache, repli sans Worker et parcours sur téléphone et ordinateur |
| `docs/JOURNAL.md` | Mesures et limites de la recette du 14 décembre |

## Dark Kami garde un œil ouvert · 13 décembre 2026

| Fichier | Intervention |
| --- | --- |
| `docs/VOIX_DARK_KAMI.md` | Sources du personnage, direction de jeu, écoute, attribution et reproduction |
| `shared/renaissance/repliques-dark.json` | Texte affiché, prononciations, pauses et intentions des 54 prises |
| `shared/renaissance/repliques-dark.ts` | Correspondance entre une réplique entière et son fichier |
| `shared/renaissance/cerveau-kami.ts` | Réponses contextualisées, notamment la fausse sieste avec une offre encore présente |
| `scripts/voix_dark.py` | Génération française locale, contrôle des modèles et traitement en mono |
| `scripts/forge_voix_neurales_dark.py` | La forge historique conserve la vidéo et Planète Kami sans remplacer Dark |
| `client/public/audio/dark-voix/*.mp3` | 34 fichiers remplacés et 20 nouveaux. Chaque nom correspond à une clé du JSON |
| `client/src/utils/voix-kami.ts` | Lecture exacte, débit, arrêt, choix d’une voix locale et indication d’extrait |
| `client/src/utils/voix-kami.test.ts` | Correspondance, lecture, interruption, débit et repli |
| `client/src/renaissance/DarkKamiScene.tsx` | Réglages, écoute de trois prises et synchronisation des bulles |
| `client/src/renaissance/TroneChateauVivant.tsx` | Accueil et parole du Trône |
| `client/src/renaissance/dark-kami.css` | Taille des commandes et retour à la ligne dans le panneau de voix |
| `client/src/renaissance/incarnation-planetes.test.tsx` | Dialogue, clin d’œil et états de recherche |
| `client/src/App.tsx` | Une seule scène Dark sur téléphone et respect du choix de lecture |
| `docs/JOURNAL.md` | Mesures et limites de la validation |

## Chambre · Raccourci personnel — 8 décembre 2026
- `client/src/studio/Chambre.tsx` : contrôle visible uniquement dans la chambre ouverte, sans modifier la porte.
- `client/src/studio/RaccourciPersonnel.tsx` et `RaccourciPersonnel.test.tsx` : destination HTTPS saisie et conservée sur l’appareil, ouverture en nouvel onglet et retrait. Aucun lien personnel dans Git.

## Opération Renaissance Souveraine · Acte IV « Dark Kami, Cerveau Zéro-Pavé, Fluidité Redmi Note 11 & Prisme de Neon » — 7 décembre 2026
| Fichier | Intervention |
| --- | --- |
| shared/renaissance/cerveau-kami.ts | Moteur conversationnel local non répétitif Planète Kami & Dark Kami (salaires réels, ADN studios sourcés, coaching Harmony 24 ips, canon Dark Kami & Crayon CV) |
| client/src/renaissance/DarkKamiScene.tsx, dark-kami.css | Scène autonome Dark Kami obsidienne (`DK 🟢 / PK 🔴`, Chakra, Porte Interdite, Rose Intégral, Valise gag, Crayon CV, Contrechamp d’Ombre, Auto Defense 3 voies) |
| client/src/renaissance/PrismeNeonSignature.tsx, prisme-neon.css | Signature de Neon : Calque Lumineux (I19) sur exigences réelles, Chrono 24 ips & mémo Harmony, Radar Carrière Live cliquable |
| client/src/studio/Assistante.tsx | Suppression des captures regex parasites (`\bdit\b`, `\bpostul\w*\b`), branchement `cerveau-kami.ts` et bascule `Super Kami ↔ Dark Kami` |
| client/src/components/PlaneteKami.tsx, client/src/renaissance/RechercheKamiBarre.tsx, recherche-kami.css | Dialogue local non répétitif (`cerveau-kami.ts`), sélecteur `PK / DK` et accès direct Dark Kami |
| client/src/v2/decor/DecorPeint.tsx, decor-peint.css, client/src/v2/ambiance/PortailDimensions.tsx, portail-dimensions.css, RaccourcisDimensions.tsx, raccourcis-dimensions.css | Extension à 6 dimensions (`dark` · Dark Kami sans image 404, 6 raccourcis tenant sur 390 px sans débordement) |
| client/src/renaissance/AtelierLumiereCanvas.tsx, client/src/v2/vivant/CouchesVivantes.tsx, client/src/renaissance/neon-refonte.css | Mode 6 Éclipse WebGL/2D + optimisation Redmi Note 11 (`sobriete.ts`, contournement WebGL FBM et `backdrop-filter` sur `fluide`/`sobre`, `content-visibility: auto`) |
| client/src/App.tsx | Intégration 6e dimension Dark Kami, `DarkKamiScene` (desktop & tiroir mobile 1 tap), `PrismeNeonSignature` et passe de continuité |
| client/src/renaissance/neon-refonte.test.tsx, TiroirAmbiance.test.tsx, RaccourcisDimensions.test.tsx | Tests Acte IV (`cerveau-kami`, `DarkKamiScene`, `PrismeNeonSignature`, `DecorPeint` dark, 6 dimensions) — 41 fichiers, 334 tests réussis |
| docs/captures/neon-refonte/*.png, docs/JOURNAL.md | Nouvelles captures vérifiées (Dark Kami desktop/mobile, Prisme Calque & Chrono, Demander à Kami) et journal Acte IV |

## Opération Renaissance Souveraine · Actes I, II & III « Souveraineté 8K » (Neon · Doctrine EGO) — 7 décembre 2026
| Fichier | Intervention |
| --- | --- |
| client/src/main.tsx | Chargement de `neon-refonte.css` en fin de cascade CSS (après `sobriete.css`) pour une priorité nette du système 8K 5 dimensions |
| client/src/renaissance/AtelierLumiereCanvas.tsx | Double moteur WebGL GLSL (6 ambiances : Nuit Ambre, Glace Cristal, Sakura, Nexus Quantique, Bureau, Papier Washi) + surcouche astrolabe 2D + balayage prisme + repli 2D complet |
| client/src/renaissance/PortailChateauNeon.tsx, portail-chateau.css | Portail Château de papier 360° (héritage BÊTA 34+72 vues WebP, 5 portes interactives, réglette, tilt 3D pointeur, vignettage optique fondu dans le ciel WebGL) |
| client/src/renaissance/RailLiquideIndicateur.tsx | Indicateur de navigation liquide coulissant (`res_002`) et filtre optique SVG `#kami-verre-optique` (`res_104`) |
| client/src/renaissance/SablierNexus.tsx, sablier-nexus.css | Sablier de séance 3D ASCII temps réel pliable dans l’Atelier (héritage BÊTA / `DfW-F-foqaB`) |
| client/public/media/beta/chateau-nuit/{deplie,orbite}/*.webp | Séquences WebP officielles du Château pop-up sur table lumineuse (34 dépliage + 72 orbite) |
| shared/renaissance/revoir-si.ts, revoir-si.test.ts | Moteur « Revoir si… » (4 questions pré-remplies, empreinte FNV-1a, passages verbatim datés, stockage isolé `kami-revoir-si-v1`) |
| client/src/renaissance/RevoirSiPanneau.tsx, revoir-si.css | Panneau de décision en suspens sur cartes et `#offre/<id>` sans alerte ni reformulation |
| client/src/renaissance/RechercheKamiBarre.tsx, recherche-kami.css | Recherche contextuelle multi-tours « Demander à Kami » branchée sur `shared/dialogue-planete.ts` |
| client/src/renaissance/neon-refonte.css | Système chromatique 8K sur les 5 dimensions + Papier Washi, verre optique translucide, Pellicule 35 mm darkroom, Table lumineuse darkroom, rail liquide, foil Pose Clé & capsule mobile 390 px |
| client/src/renaissance/neon-refonte.test.tsx | Tests UI Vitest / Testing Library (`RechercheKamiBarre`, `RevoirSiPanneau`, `PortailChateauNeon`) |
| client/src/studio/TableLumineuse.tsx, Atelier.tsx | Surface montée en mémoire (`hidden` + `inert`), pause hors champ, retour direct `← Offres` / `← Fiche en cours`, `Sablier 3D` et aperçu réversible `Alléger l’atelier` |
| client/src/v2/fiche/FicheOffre.tsx, client/src/App.tsx | Intégration Ciel WebGL 5 dimensions, Château 360° (+ vignette miniature mobile), Rail liquide, Foil Pose Clé, `Revoir si…`, `Demander à Kami`, bandeau de continuité `Offres ↔ Atelier` |
| docs/captures/neon-refonte/*.png | 13 captures Playwright vérifiées (`390×844` sombre/clair/château/atelier/continuité + `1440×900` Nuit/Glace/Sakura/Nexus/Pellicule/Offres) |
| docs/JOURNAL.md | Passation complète Actes I–III, attributions, preuves chiffrées et publication |

## Bouton Postuler améthyste-rose — 15 novembre 2026
| Fichier | Intervention |
| --- | --- |
| client/src/components/bouton-postuler.css | Aura rose/violet sans arc-en-ciel ni rotation, hover discret et sobriété conservée |
| docs/JOURNAL.md | Passation et intention du nouveau traitement du bouton |

## Villes françaises cliquables — 15 novembre 2026
| Fichier | Intervention |
| --- | --- |
| shared/offres.ts, shared/offres.test.ts | Extraction fiable des noms de ville, regroupement et tests de compteurs réels |
| client/src/App.tsx | Routes des offres d'une ville et insertion du panneau au-dessus des filtres |
| client/src/components/VillesFrance.tsx | Liste cliquable des villes et lien pour les localisations manquantes |
| client/src/components/villes-france.css | Panneau cosmique responsive, deux colonnes mobiles, trois PC |
| client/src/components/VillesFrance.test.tsx | Tests des liens, chiffres, sélections et déploiement des villes |
| docs/JOURNAL.md | Journal de passation et garde-fous |

## Case France cliquable — 15 novembre 2026
| Fichier | Intervention |
| --- | --- |
| client/src/App.tsx | Cinquième carte France ; nouvelle route `#offres/france`, filtrage réel, retour aux offres complètes |
| client/src/index.css | Plaque indépendante cliquable et lisible sur téléphone et ordinateur |
| client/src/v2/bureau/IndicateursBureau.tsx, client/src/v2/bureau/bureau.css | Quatrième indicateur Bureau cliquable, grille 2×2 |
| client/src/v2/bureau/IndicateursBureau.test.tsx | Test de l'accès à la liste française |
| docs/JOURNAL.md | Déroulé et limites de la correction |

## Compteur des offres en France — 15 novembre 2026
| Fichier | Intervention |
| --- | --- |
| shared/offres.ts, shared/offres.test.ts | Fonction et tests de détection des offres en France, y compris outre-mer |
| client/src/App.tsx | Sous-total France sous « Opportunités », cohérent avec les offres filtrées |
| client/src/index.css | Sous-total compact, conservant les quatre cases des statistiques |
| client/src/v2/bureau/IndicateursBureau.tsx, client/src/v2/bureau/bureau.css | Même sous-total dans la dimension Bureau, visible sur mobile |
| docs/JOURNAL.md | Journal de modification et limites |

## Accueil mobile — 15 novembre 2026
| Fichier | Intervention |
| --- | --- |
| client/src/v2/ambiance/premier-ecran.css | Réordonner les statistiques avant la liste sur mobile en Immersion, Studio, Lecture et Bureau, sans modifier le rendu PC |
| docs/JOURNAL.md | Causes, correctif et limites de la vérification mobile |

## Correctif Original — 15 novembre 2026
| Fichier | Intervention |
| --- | --- |
| client/src/main.tsx, App.tsx | Toujours entrer en Nuit étoilée ; report du chargement de l'igloo sur appareils limités |
| client/src/components/Igloo.tsx | Matériau de glace et rendu GPU adaptés aux téléphones |
| client/src/components/FondCinema.tsx, v2/vivant/CouchesVivantes.tsx | Poster à la place de la vidéo sur appareil limité, givre décoratif conservé |
| client/src/components/CosmosCanvas.tsx | Rafraîchissement moins coûteux du ciel en Glace sur appareil limité |
| docs/JOURNAL.md | Traçabilité et limites de la recette |

Chaque agent ajoute ou met à jour une ligne pour tout fichier qu’il crée ou modifie de façon importante.

## JOA-012 — RELAIS 1 — 17 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| client/src/constellation/Constellation.tsx | Compteurs 24 i/s, indices frames, sémantique/focus du dialogue | validé, cf9b776 |
| client/src/constellation/constellation.css | Réglette séquentielle, ouverture feuille/voile et mouvement réduit | validé, cf9b776 |
| scripts/recette-motion-studio.mjs | 4 scénarios, compteurs, frames, focus, absence de boucle et 8 captures | réussi |
| docs/JOURNAL.md | Résultats et transmission Astra | à jour |

| Chemin | Rôle | Auteur | Statut |
|---|---|---|---|
| AGENTS.md | Règles communes ; priorité à la recherche d’emploi, aucune dédicace | Manus | corrigé (7 oct.) |
| PLAN_DE_MISSION.md | Ordre des étapes, modèles et réglages ; nom de travail, sans signature personnelle | Manus | corrigé (7 oct.) |
| MANIFEST.md | Inventaire des fichiers | Manus | à jour |
| docs/MISSION.md | Spécification fonctionnelle (demande de Joanna, menus, barème) | Manus | validé |
| docs/SOURCES.md | Sources d’offres autorisées et mode d’accès | Manus | validé |
| docs/DIRECTION_ARTISTIQUE.md | Identité visuelle « Kami » au service des offres, sans tonalité personnelle ; barre de qualité | Manus | corrigé (7 oct.), nom modifiable |
| docs/PASSATION_CODEX_ANTIGRAVITY.md | Chemins, modes conseillés et messages exacts pour les étapes 01, 02b, 02 | Manus | prêt (7 oct.) |
| docs/SKILLS_EXTERNES.md | Registre et règles de sécurité des compétences externes | Manus | à jour |
| docs/NOTES_RECHERCHE.md | Faits vérifiés : emplacements des skills, permissions, domaine | Manus | à jour |
| docs/JOURNAL.md | Journal de passation entre agents | tous | vivant |
| profil/joanna_profil.yaml | Profil de Joanna, pré-rempli depuis le CV, avec des « A_REMPLIR » | Manus | à vérifier par Codex (étape 01) |
| 00_sources/CV_2026-10-06_Joanna_Albert.pdf | CV d’origine, 2 pages | Joanna | ne pas modifier |
| design/planche-kami.html | Planche interactive (signature à 12 i/s, accès direct aux offres, démo fictive, Salle noire) | Manus | corrigé (7 oct.) |
| design/captures/planche/*.png | Captures de la planche, mobile et ordinateur, deux thèmes | Manus | actualisées (7 oct.) |
| design/versions/LISEZ-MOI.md | Distinction V1 historique / V2 active | Manus | prêt (7 oct.) |
| design/versions/v1-originale/planche-kami.html et captures/ | Première maquette conservée intacte pour inspiration graphique | Manus | archivé en lecture seule |
| design/versions/v2-emploi/planche-kami.html et captures/ | Copie figée de la V2 emploi, référence active | Manus | prêt (7 oct.) |
| archives/v1-kit-original-2026-10-07.zip | Kit complet initial, historique, ne pas décompresser sur le travail actif | Manus | archivé en lecture seule |
| .agents/skills/kami-direction-artistique/SKILL.md | Compétence de projet, prioritaire | Manus | active |
| .agents/skills/frontend-design/ | Compétence officielle Anthropic (Apache-2.0) | Anthropic | active |
| PROMPTS/00b_REFERENCE_SOFIENE_JOB_CHEMINS.txt | Carte des emplacements Sofiene Job : source Manus, vitrine publique, copie Windows et moteur local privé | Manus | contexte complémentaire en lecture seule (7 oct.) |
| PROMPTS/00_CLAUDE_OPUS_ANTIGRAVITY_SITE_COMPLET.txt | Parcours autonome Claude seul : fondations, interface, tests et préparation de la collecte | Manus | parcours actif demandé (7 oct.) |
| PROMPTS/01_CODEX_fondations.txt | Étape 01 | Manus | prêt |
| PROMPTS/02_ANTIGRAVITY_interface.txt | Étape 02 : interface prioritairement orientée offres, sans signature personnelle | Manus | corrigé (7 oct.) |
| PROMPTS/02b_ANTIGRAVITY_skills_instagram.txt | Examen des compétences vues sur Instagram (facultatif) | Manus | prêt |
| PROMPTS/03_CODEX_collecteur.txt | Étape 03 | Manus | prêt |
| PROMPTS/04_ANTIGRAVITY_recette.txt | Étape 04 | Manus | prêt |
| PROMPTS/05_CODEX_audit_automatisation.txt | Étape 05 | Manus | prêt |
| reference/sofiene-job/ | Copie en lecture seule du site Sofiene Job | Manus | ne pas modifier |
| .env.example, .gitignore | Modèle de secrets, exclusions Git | Manus | prêt |

## Reprise Codex — phase 1 — 7 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| docs/AUDIT_REPRISE.md | Audit des fichiers reçus, provenance CV, limites et sauvegarde locale | terminé |
| docs/JOURNAL.md | Conservation phase 0, passation explicite et phase 1 vérifiée | à jour |
| .gitignore | Exclusion tmp/ pour sauvegarde et rendus intermédiaires | terminé |
| package.json, package-lock.json | Pile Claude conservée, installation existante vérifiée | repris |
| tsconfig.json, vite.config.ts, vitest.config.ts, yaml-plugin.ts | Configurations strictes et plugin YAML conservés | repris |
| shared/types.ts, shared/profil.ts, shared/profil-joanna.ts, shared/yaml.d.ts | Types de Claude, validation HTTP(S), durée non attestée nullable | vérifié |
| profil/joanna_profil.yaml | Retrait des préférences, séniorités et durées inventées ; CV inchangé | vérifié sur 2 pages |
| collector/scoring/{score,extraire,normaliser,vocabulaire,index}.ts | Moteur Claude conservé ; langues, contrat, télétravail et inconnues corrigés | testé |
| collector/scoring/score.test.ts, shared/offres.test.ts | 24 tests de calcul, provenance, sécurité et doublons | réussi |
| shared/exemples.ts | 12 fixtures fixes marquées EXEMPLE, sans contacts réels | terminé |
| shared/offres.ts | Identité, fusion multi-source et filtres purs | testé |
| client/index.html, client/src/{main,App}.tsx, client/src/index.css | Point d'entrée React et rendu provisoire fonctionnel | phase 1 |
| client/src/assets/fonts/* | Deux WOFF2 et licences de Claude, hébergés localement | conservé |

## Reprise Codex — phase 2 — 7 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| docs/DESIGN_PLAN.md | Parcours V2, écarts justifiés, système graphique et test du miroir | terminé |
| docs/RECETTE.md | Mesures, contrastes, limites et commandes reproductibles | vérifié |
| client/src/App.tsx | Navigation, filtres, détails, contacts, profil, ajout manuel, sources et états d'erreur | fonctionnel |
| client/src/index.css | Papier/Salle noire, responsive, calques, panneaux, score et accessibilité | recette réussie |
| client/src/main.tsx | Écran d'erreur visible en cas de données incompatibles | terminé |
| client/src/components/Kami.tsx | Signature SVG légère à 12 i/s, journalière, interrompable et reduced-motion | testé |
| client/src/components/Offre.tsx | Panneaux, provenance EXEMPLE, score cerclé et barre 24 cases | vérifié visuellement |
| client/src/state.ts, client/src/state.test.ts | Stockage validé ; erreurs/quota sans confirmation fictive | 3 tests réussis |
| shared/import-manuel.ts | Analyse du texte collé sans requête au lien ni contact inventé | testé |
| shared/types.ts, shared/offres.test.ts | Dates ISO calendaires et lien contact HTTP(S) | testé |
| collector/scoring/score.ts | Inconnues contrat et mobilité rendues explicitement | corrigé |
| client/public/data/{offres,sources_status}.json | Données réelles vides, états explicites ; aucun exemple déguisé | préparé |
| tests/parcours.spec.ts, playwright.config.ts | 5 scénarios × ordinateur/mobile, un seul worker | 10/10 |
| scripts/recette-visuelle.mjs | Captures, Axe, débordements, cibles et réseau externe | réussi |
| scripts/lighthouse.mjs | Audit du build avec profils Chrome locaux isolés | 4 audits réussis |
| design/captures/application/*.png, mesures.json | 32 captures et 28 contrôles DOM/Axe | généré et inspecté |
| design/captures/application/lighthouse/* | 4 rapports HTML/JSON et résumé mesuré | généré |
| package.json, package-lock.json, vitest.config.ts | Outils locaux QA ; Vitest corrigé ; aucune installation globale | audit 0 vulnérabilité |
| .gitignore | Exclusion des traces temporaires Playwright | terminé |
| docs/JOURNAL.md | Phase 2 et barre de qualité réelle | à jour |

## Reprise Codex — phase 3 — 7 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| collector/connectors/types.ts | Interface commune des sources et contexte de lecture | terminé |
| collector/connectors/http.ts | Lecture API avec hôtes fermés, délai, timeout, redirection refusée ; seul POST OAuth FT | testé sans réseau |
| collector/connectors/normaliser-offre.ts | HTML public vers texte, provenance et contacts effectivement présents | testé |
| collector/connectors/api.ts | FT v2 et Adzuna France, clés exclusivement en mémoire lors d'une future connexion | préparé, pas connecté |
| collector/connectors/studios.ts | GET publics Lever global/EU et Greenhouse, aucune méthode de candidature | préparé sur fixtures |
| collector/connectors/connectors.test.ts | 10 tests : absence de clés, normalisation, protocole, erreurs et conservation | réussi |
| collector/studios.yaml | Liste de flux officiels vérifiés, vide par défaut | à configurer |
| collector/sources.ts | États honnêtes des 8 sources, aucun succès fictif | terminé |
| collector/collecter.ts | Qualification, fraîcheur connue, déduplication, date initiale stable et conservation en échec | testé |
| collector/run.ts | Diagnostic local sans réseau, écriture optionnelle avec verrou et sauvegarde | dry-run et write-status testés |
| client/public/data/sources_status.json | État préparé en mode hors ligne, dates de vérification nulles | 0 source réelle connectée |
| README.md | Démarrage local et vérifications | livré |
| docs/COLLECTE.md | Limites, références officielles, commandes exactes et critères d'arrêt | livré |
| docs/JOURNAL.md | Clôture, preuves, tests et prérequis restants | à jour |
| MANIFEST.md | Inventaire de toutes les interventions importantes | à jour |

CV, références, archives et maquettes conservés. Sauvegardes de reprise et états sous tmp/reprise-claude/ et collector/.cache/backups/ (ignorées par Git). Aucun fichier de secret créé ou modifié.

## Publication privée — 7 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| .openai/hosting.json | Identité du site Sites et répertoire statique `dist` | configuré, accès privé |
| docs/JOURNAL.md | Traçabilité de la publication distante demandée | à jour |

## Interface V3 « Immersion » — 14 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| client/src/App.tsx | Banc-titre, tableau du jour, calques Harmony, offre vedette, feuille d’exposition, notes de marge, générique | recette réussie |
| client/src/main.tsx | Thème appliqué avant le premier rendu | mesuré |
| client/src/index.css | Système graphique V3 : grain papier, plans d’ombre, panneaux, calques, Salle noire, mouvement réduit | recette réussie |
| client/src/components/Kami.tsx | Signature en pièces découpées, attaches, réglette 24 images, pose liée aux données, version statique | 10/10 E2E |
| client/src/components/Offre.tsx | Panneau de layout, onglet de calque, score cerclé, variante vedette | vérifié visuellement |
| design/captures/application/*.png, mesures.json | 32 captures et 28 contrôles DOM/Axe, Chrome Windows | régénéré et inspecté |
| design/captures/application/lighthouse/* | 4 rapports HTML/JSON et résumé | régénéré |
| docs/RECETTE.md | Mesures V3, coût de rendu V2 → V3, contrastes, historique V2 | à jour |
| docs/DESIGN_PLAN.md | Parcours, système graphique, mouvement, arbitrages et test du miroir V3 | à jour |
| docs/JOURNAL.md | Phase 4 | à jour |

Sauvegarde des fichiers V2 remplacés : `tmp/sauvegarde-v2-avant-v3-20261014/` (ignorée par Git). CV, références, archives et maquettes non modifiés.

## Seconde entrée « Constellation » — 16 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| client/constellation.html | Seconde entrée Vite autonome, noindex, racine React séparée | construit |
| client/src/constellation/Constellation.tsx | Expérience astrale de Manus, isolée de Kami V3 | intégré comme maquette |
| client/src/constellation/Ciel.ts | Ciel WebGL 1 natif léger, mouvement réduit, repli et nettoyage | TypeScript réussi |
| client/src/constellation/donnees.ts | 12 exemples passés dans le moteur de score et regroupés par spécialité | build réussi |
| client/src/constellation/constellation.css | Direction astrale, 3D CSS, responsive et mouvement réduit | à recetter visuellement |
| client/src/constellation/assets/*.webp | Nébuleuses paysage et portrait issues du snapshot Manus | local, privé |
| client/src/assets/fonts/instrument-serif* et licence | Deux fontes locales et licence conservée | intégré |
| vite.config.ts | Deux entrées Rollup : Kami V3 et Constellation | build réussi |
| docs/HERITAGE_CONSTELLATION_MANUS_20261016.md | Note de pause et limites héritées, conservée pour reprise | documenté |
| docs/JOURNAL.md | JOA-008, preuves, limites et provenance | à jour |

Sources Kami V3 inchangées. Aucun contenu, slogan, produit ou asset de JAUNE importé.

## Recette Constellation — JOA-009 — 16 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| scripts/recette-constellation.mjs | Recette Chrome reproductible : deux formats, Axe, cibles, mouvement réduit, clavier et absence de WebGL | 5 scénarios réussis |
| docs/JOURNAL.md | Résultats, mesures, limites et emplacement des preuves | à jour |

Les captures et `mesures.json` sont conservés dans l’espace partagé `SITE_JOANNA/06_CONTROLES/JOA_009_CONSTELLATION/`. Aucun fichier de l’entrée Kami V3 modifié.

## JOA-012 — RELAIS 2 — 17 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| client/src/constellation/Constellation.tsx | Contrôleur passif de lumière, deux calques décoratifs, rôle du compteur | 7a42f20 / 1707c07 |
| client/src/constellation/constellation.css | Halo composite, reflet de contour, arrêt/reduced/coarse, will-change borné | validé |
| vite.config.ts | Nettoyage de deux citations de commentaires Zod, build sans warning | validé |
| scripts/recette-eclairage-studio.mjs | Mesures/captures, cache, arrêt, préférences, axe comparé et benchmark | 4 scénarios réussis |
| docs/JOURNAL.md | Résultats mesurés, limites et reprise Opus | transmis |

Preuves partagées : `SITE_JOANNA/06_CONTROLES/JOA_012_RELAIS_2/`. Les sources V3, le score, les données et les dépendances n’ont pas changé.

## JOA-014 — Glace sur verre — 18 octobre 2026
| Fichier | Intervention |
|---|---|
| client/src/components/FrostDendrites.tsx | Croissance à six générations ; atlas prismatique, nœuds, dépôt et flash ; réduit/visibilité |
| client/src/components/FrostCursorWake.tsx | Cristaux convexes facettés, brume à trois lobes, pool et arrêt au repos |
| client/src/utils/sound.ts | Échos, chorus, survol discret, exports historiques préservés |
| client/src/App.tsx | Hover délégué ; son hors state updater, timer de 1900 ms annulable |
| client/src/index.css | Trois contextes preserve-3d aplatis pour backdrop-filter |
| client/src/components/CosmosCanvas.tsx | Correction NaN des particules et arrêt réduit/visibilité ; scène conservée |
| scripts/recette-glace.mjs | Recette instrumentée de croissance, dépôt, éclats, audio et mode réduit |
| docs/RECETTE_GLACE_JOA014.md | Résultats, choix techniques, limites, références et reprise |
| docs/JOURNAL.md | Passation et état des contrôles |

Le snapshot b5ea47c conserve l'état public hérité. Aucun changement aux dépendances, au scoring ou au collecteur dans JOA-014. Preuves partagées : SITE_JOANNA/06_CONTROLES/JOA_014_GLACE.

## Claude (claude.ai) — 23 octobre 2026
| Fichier | Intervention | État |
|---|---|---|
| client/public/veille/veille.php | Veille v1.3 : studios en direct, flux à distance, priorité France/outre-mer/Belgique, lecteur d'alertes e-mail ; LinkedIn, Indeed, Glassdoor jamais visités | en ligne |
| shared/offres.ts, shared/offres.test.ts | Villes prioritaires (+ Avignon, Valence, Rennes) ; rang des lieux (outre-mer = France) | testé |
| client/src/App.tsx | Plus d'exemples ; tri « Plus récentes » ; pellicule ; bouton « Igloo des offres » | en ligne |
| client/src/constellation/donnees.ts, Constellation.tsx | Plus d'exemples de repli | en ligne |
| client/src/components/Pellicule.tsx, pellicule.css | Pellicule « Les dernières trouvailles » | en ligne |
| client/src/components/Igloo.tsx, igloo.css | L'igloo des offres : cartes d'offres prises dans la glace, lévitation en manège, filet de sécurité | en ligne |
| package.json, package-lock.json | three 0.170.0, @types/three 0.170.0 | installé par la CI |
| (dépôt) .github/workflows/publier.yml, essai.yml | Publication automatique ; essai sans publication | actifs |
| docs/JOURNAL.md | Entrée du 23 octobre | à jour |
| client/src/components/PlaneteKami.tsx, planete-kami.css | Planète Kami : scène kawaii du mode Nexus, manège d'îles portant les vraies offres | en ligne |
| client/src/utils/sound.ts | Son « bulle » de la Planète Kami | en ligne |
| client/src/App.tsx | Le mode Nexus ouvre la Planète Kami ; en sortir ramène la planète orbitale | en ligne |
| (dépôt) .github/workflows/essai.yml | Essai aussi sur les branches `essai-*` | actif |
| shared/dialogue-planete.ts, shared/dialogue-planete.test.ts | Parler à la planète : compréhension d'une demande et classement des vraies offres, 17 tests | testé |
| client/src/components/PlaneteKami.tsx, planete-kami.css | Conversation avec la planète : champ, idées, bulle, micro, voix, résultats sur le manège, critères ✓/✗ | en ligne |
| shared/themes-planete.ts | Thèmes de la planète : mots qu'on peut taper et indices pondérés lus dans les annonces (18 thèmes) | testé |
| shared/dialogue-planete.ts, shared/dialogue-planete.test.ts | Raisonnement local : fautes et pluriels, thèmes, petites phrases, offres à distance dites franchement ; 25 tests | testé |
| client/public/planete/api.php | Raisonnement avancé : Claude côté serveur, clé Anthropic hors du site, quotas, repli sur le moteur local | en ligne |
| client/src/components/planete-avancee.ts | Envoi de la question, du fil, des annonces résumées et du profil sans coordonnées | en ligne |
| client/src/components/PlaneteKami.tsx, planete-kami.css | Réponses du mode avancé (raison sur la carte, étiquette « Raisonnement avancé »), idées Fantasy et Jeunesse | en ligne |
| client/src/studio/Chambre.tsx, Studio.tsx, api.ts | Chambre, tiroir « La clé » : poser, vérifier ou retirer la clé Anthropic, effort de réflexion, coût du jour | en ligne |

## Claude (claude.ai) — 24 octobre 2026 (nuit, suite)
| Fichier | Intervention | État |
|---|---|---|
| client/src/constellation/Constellation.tsx, constellation.css | Kami Studio : table lumineuse, pile de feuilles, fiche « Feuille d'exposition » / « Préparer ma candidature », export tableur | testé |
| client/src/nexus.ts | État partagé du Nexus (allumé, intensité), synchronisé entre pages et onglets | testé |
| client/src/components/Hologramme999.tsx, planete.css | L'hologramme pilote le vrai Nexus : interrupteur, intensité, cubes des vraies offres, console « Aller vers » | testé |
| client/src/components/NexusCanvas.tsx | Fond plein écran : les vrais studios en orbite | testé |
| client/src/App.tsx | Nexus partagé ; boutons de scène sans émoji ; lien « Ouvrir Kami Studio » | testé |
| client/src/components/PlaneteKami.tsx, planete-kami.css, planete-avancee.ts | Historique de session, « Nouvelle discussion », commentaires à chaque tour (local et Claude) | testé |
| shared/commentaires-planete.ts | Commentaires de la planète sur l'annonce de devant, sans invention | testé |
| shared/texte-fr.ts | Casse de phrase des titres, « à / en / au / aux », pourcentages, typographie française (`typo`) | testé |
| shared/dialogue-planete.ts | `typo` repris de `texte-fr.ts` | testé |
| collector/scoring/score.ts | Point fort « Spécialité cut-out 2D » (le 2D garde ses capitales) | testé |
| shared/assistant-chambre.ts, assistant-chambre.test.ts | Assistante de la chambre : compréhension locale, avant / après, patch et annulation, vérification des opérations ; 11 tests | testé |
| client/src/studio/Assistante.tsx, assistante.css | Tiroir « Assistante » : conversation, carte de changement, dictée, petite planète | testé |
| client/src/studio/Chambre.tsx, Studio.tsx, api.ts | Tiroir « Assistante » ouvert en premier ; appel `planete/api.php?a=chambre` avec la clé de la chambre | testé |
| client/public/planete/api.php | Actions `commenter` et `chambre` (consignes, schémas stricts, opérations vérifiées) | testé en local |
| client/src/index.css | Chiffres du jour en casse de phrase | testé |
| (dépôt) CLAUDE.md, .github/workflows/claude.yml, idees-kami.yml, verifier-pr.yml, .github/scripts/idees_vers_issues.py | Claude Code sur GitHub (« @claude »), idées de la chambre en issues, vérification des pull requests | à activer |
| (dépôt) cpanel/commande.sh | Plus de lignes de masque recopiées dans la sortie du dépôt | actif |
| docs/JOURNAL.md | Entrée du 24 octobre (nuit, suite) | à jour |

## Claude (claude.ai) — 24 octobre 2026 (journée)
| Fichier | Intervention | État |
|---|---|---|
| client/public/planete/api.php | Opus 5.5 (îles sur Haiku 5.5), 60 questions par jour, espace de travail Anthropic, guide du site, recherche web, heure de Paris ; Kami : personnage unique, mémoire, jeton GitHub, évolutions (déclencher, suivre, annuler) ; souvenirs de la planète seulement sur demande | testé en local |
| client/public/chambre/api.php | Palette sur mesure (`palette_perso`) et teinte du Nexus dans le contenu du site | testé en local |
| shared/palette-perso.ts, palette-perso.test.ts | Palette sur mesure : couleurs valides, contraste garanti, variables CSS ; 3 tests | testé |
| shared/assistant-chambre.ts, assistant-chambre.test.ts | Opérations « teinte du Nexus » et « palette sur mesure » ; 2 tests | testé |
| client/src/nexus.ts, palette.ts | Teinte du Nexus (rouge par défaut, bleu d'origine) et encres des canvas ; palette sur mesure appliquée à la page | testé |
| client/src/index.css, finition.css, components/modes.css, components/planete.css | Jetons `--nx-*` et `--holo-*` (rouge ou bleu), Glace inchangée | testé |
| client/src/components/NexusCanvas.tsx, Hologramme999.tsx | Couleurs du fond et de l'hologramme tirées de la teinte du Nexus | testé |
| client/src/nexus.ts, nexus.test.ts, components/Hologramme999.tsx | Teinte du Nexus au choix du visiteur (« Rouge braise » / « Bleu d’origine », gardée dans le navigateur ; sinon réglage de la chambre) | testé |
| client/src/components/BoutonTeinte.tsx, bouton-teinte.css | Bouton-pastille « Nexus rouge » / « Nexus bleu » (barre du haut, en-tête de Kami Studio, hologramme), même enregistrement que ci-dessus | testé (`teinteSuivante`) |
| client/src/components/planete-kami.css, PlaneteKami.tsx, planete.css, modes.css, studio/studio.css | Lisibilité en Nexus rouge : étiquettes du manège nettes, bulles et légende sur fonds presque pleins, textes de l'hologramme à 4,5:1 | relu |
| client/src/components/PlaneteKami.tsx, planete-avancee.ts | Voix plus vive ; la planète confie les demandes sur le site à Kami (« Le faire avec Kami ») | testé |
| client/src/studio/Pouvoirs.tsx | Évolutions (proposition, suivi, annulation), réglage du jeton GitHub, mémoire de Kami | testé |
| client/src/studio/Chambre.tsx, Assistante.tsx, Studio.tsx, api.ts, studio.css, assistante.css | Bouton et panneau « Kami » sur toutes les pages, tiroir « Kami », éditeur de palette, teintes du Nexus, bandeau qui tient sur téléphone | testé |
| client/src/App.tsx, constellation/Constellation.tsx | Teinte du Nexus et palette sur mesure appliquées partout | testé |
| client/public/veille/veille.php, motifs.json | v1.4 : ArtStation, EURES, Himalayas, Jobicy, Remote OK, nouveaux studios, « horsmetier » ; logiciels 3D tolérés sous un intitulé 2D ou motion design ; lieux « XX - Ville, Pays » | testé |
| docs/SOURCES.md | Sources de la veille du serveur | à jour |
| docs/JOURNAL.md | Entrée du 24 octobre (journée) | à jour |
| (dépôt) .github/workflows/kami-evolution.yml, .github/scripts/kami_evolution.py, .github/kami/consignes-evolution.md | Évolutions du code par Claude Code en deux machines (travail sans droits, contrôle et publication sans rien exécuter), annulation | à activer (jeton GitHub) |
| (dépôt) .github/workflows/publier.yml | Construire sans secret, mettre en ligne depuis une machine neuve | actif |
| (dépôt) CLAUDE.md, .gitignore | Règle des évolutions de Kami ; caches Python ignorés | à jour |
| (dépôt) sondes/sonder_api.py, sondes/sonder_pertinence.php | Sondes des sources d'annonces et de la pertinence | outil |
| client/src/components/FondPrairie.tsx, index.css, App.tsx | Décor « Prairie » en SVG (soir et jour), réglage `theme.fond` | testé |
| client/src/studio/Chambre.tsx, api.ts, shared/assistant-chambre.ts, chambre/api.php, planete/api.php | « Le décor » dans L'ambiance ; Kami pose ou retire la prairie | testé |
| docs/FICHE_TECHNIQUE.md | Fiche de réalisation du style (outils, emplacements, jetons, recettes) pour Kami et Claude Code | à jour |
| shared/decors.ts, client/src/decors.tsx | Registre ouvert des décors (theme.fond) | testé |

## Immersion — 25 octobre 2026
| Fichiers | Usage | État |
|---|---|---|
| client/src/components/FondCinema.tsx, fond-cinema.css, client/public/media/kami-* | Deux scènes vidéo originales et repli statique | testé |
| client/src/components/SignatureKami.tsx, signature-kami.css, GlypheAtelier.tsx | Signature et univers dessinés en SVG | testé |
| client/src/components/useMatiereCarte.ts, Offre.tsx, Kami.tsx | Mouvement fini et clavier, arrêt réduit/masqué | testé |
| client/src/immersion.css, App.tsx, main.tsx | Composition et safe areas du dock mobile | testé |
| client/src/components/planete-kami.css | Encre explicite du champ public, cascade corrigée | testé |
| client/src/decors.tsx, shared/decors.ts, assistant-chambre.ts | Jardin, ancien cosmos, priorité des noms | testé |
| client/src/components/immersion.test.tsx, shared/assistant-chambre.test.ts | Régressions vidéo/mouvement/décors | 107 tests verts au total |
| vite.config.ts | Chunk Three de l'igloo différé | build sans avertissement |
| docs/IMMERSION_LIVRAISON_20261025.md, docs/JOURNAL.md, docs/FICHE_TECHNIQUE.md | Passation et validation | à jour |

## Livraison progressive — 26 octobre 2026
| Fichiers | Usage | État |
|---|---|---|
| client/src/utils/voix-kami.ts, sound.ts, components/KamiBaladeuse.tsx | Canal vocal unique, interruption et silence immédiat | lot 1, testé |
| client/src/utils/voix-kami.test.ts | Six régressions audio et inventaire réel MP3 | 114 tests au total |
| client/src/utils/voix-kami.ts (arreterVoixKamiSi), App.tsx, components/SanctuaireKami.tsx | La présentation de Sakura se tait quand on quitte la dimension ou la scène | 29 oct. 2026, testé |
- client/src/components/PresentationSite.tsx : préférence persistante des trois présentations, lecture par défaut.
- client/src/lecture.css : styles sobres des présentations Essentiel et Studio.
- client/src/ordre-publication.ts : tri publication prioritaire, découverte en repli ; test adjacent.
- client/public/veille/historique.php : fusion persistante sans purge et séparation des archives.
- client/public/data/historique_initial.json : récupération des anciennes fiches, explicitement non reconfirmées, sans anciennes coordonnées.
- tests/historique.php : conservation, collecte vide, réapparition, dédoublonnage ; exécuté par CI.
- client/src/veille.test.ts : séparation entre historique et catalogue courant, compatibilité API antérieure.
- client/public/veille/veille.php : réception du robot des comptes (`?a=importer`, 27 oct. 2026) et source `source_comptes()`.
- client/public/planete/api.php : action `robot_jeton` et état du robot dans `etat_comptes()` (27 oct. 2026).
- client/src/studio/Comptes.tsx : section « Le robot de ton ordinateur » (jeton montré une fois, envois par site, 27 oct. 2026).
- client/src/components/FrostDendrites.tsx : fenêtre de lecture une fois la glace posée, givre sur les bords seulement (27 oct. 2026).
- client/src/utils/cadence-toile.ts : cadence commune des toiles (30 i/s, pause hors écran ou onglet caché), 27 oct. 2026.
- client/public/veille/reprise.php : reprise des anciennes fiches si leur page confirme le poste ; tests/audit_reprise.php et .github/workflows/auditer-archives.yml : audit sur GitHub ; docs/ANNONCES_ECARTEES.md : fiches sans annonce écartées (28 oct. 2026).
- client/public/veille/veille.php, client/public/planete/api.php, client/src/studio/Comptes.tsx, client/src/studio/api.ts : source Careerjet (clé unique, 14 recherches), champ dans la chambre (28 oct. 2026).
- tests/careerjet.php : contrôle hors ligne de la lecture Careerjet (28 oct. 2026).
- client/public/veille/veille.php, planete/api.php, studio/Comptes.tsx, studio/api.ts, tests/jooble.php : source Jooble (28 oct. 2026).
- client/public/veille/veille.php, planete/api.php, studio/Comptes.tsx, studio/api.ts, tests/reed.php : source Reed.co.uk (28 oct. 2026).
- client/public/veille/veille.php, tests/sources_libres.php : sources Arbeitnow, Remotive, Bundesagentur, JobTech (28 oct. 2026).
- client/public/veille/veille.php, tests/studios_animation.php : studios d'animation, Recruitee, jobs.ch, flux du métier (28 oct. 2026).
- client/public/veille/veille.php, tests/sources_libres_2.php : Working Nomads, The Muse, Jobindex, Coroflot (28 oct. 2026).
- client/public/veille/veille.php, tests/pages_studios.php : sites des studios (flux carrières, fiches JobPosting), Lighthouse Studios (28 oct. 2026).
- client/public/veille/veille.php : 25 studios de plus, lecture Personio (28 oct. 2026).
- client/public/veille/veille.php, tests/orientation.php, .github/workflows/tester-veille.yml : orientation des recherches, diagnostic des écartées (28 oct. 2026).
- client/src/v2/decor/DecorPeint.tsx, decor-peint.css, MotKami.tsx, mot-kami.css, DecorPeint.test.tsx : lot L4 V2, plateau peint isolé (28 oct. 2026).
- client/public/media/v2/{nuit,nexus,glace,sakura}.webp et -avant.webp : plaques GenTube et plans avant découpés (originaux et prompts : SITE_JOANNA/05_ASSETS/GENTUBE_V2_CLAUDE_20261028) (28 oct. 2026).
- client/src/v2/decor/polices/dela-gothic-one-latin.woff + OFL.txt : Dela Gothic One réduite au latin (19 Ko), licence OFL 1.1 (28 oct. 2026).
- client/src/App.tsx : raccordement du décor peint V2 (28 oct. 2026).
- client/src/v2/decor/raccord-lecture.css : zones de lecture opaques au-dessus du décor peint (29 oct. 2026).
- client/src/v2/ambiance/TiroirAmbiance.tsx, tiroir-ambiance.css, premier-ecran.css, TiroirAmbiance.test.tsx : lot L1 V2 (29 oct. 2026).
- client/src/v2/fiche/FicheOffre.tsx, fiche.css, typographie.css, FicheOffre.test.tsx : lot L2/L3 V2 (29 oct. 2026).
- client/src/v2/bureau/IndicateursBureau.tsx, bureau.css, IndicateursBureau.test.tsx ; client/public/media/v2/bureau.webp : ambiance Bureau V2 (29 oct. 2026).
- client/public/.htaccess, client/public/assets/.htaccess : en-têtes de cache (HTML revérifié, assets immuables) (29 oct. 2026).
- client/public/.htaccess, client/public/assets/.htaccess : en-têtes de cache (HTML revalidé, fichiers construits immuables) (29 oct. 2026).
- client/src/studio/PoseCle.tsx, PoseCle.test.tsx, studio/pose-cle/rig.ts, rig.test.ts, partie.ts, pose-cle.css ; client/public/media/pose-cle/*.webp : jeu Pose clé (remplace Pantin24.tsx, supprimé) (29 oct. 2026).
- client/src/v2/vivant/CouchesVivantes.tsx, verre-vivant.css : couches vivantes des dimensions remontées et verre dépoli des zones de lecture (29 oct. 2026).
- client/src/v2/ambiance/PortailDimensions.tsx, portail-dimensions.css : portail des dimensions (29 oct. 2026).
| client/src/v2/ambiance/RaccourcisDimensions.tsx, raccourcis-dimensions.css, RaccourcisDimensions.test.tsx | Raccourcis de dimensions en un clic dans la barre du haut (un bouton isolé par dimension, sans menu) | 29 oct. 2026 |
| client/src/v2/vivant/CouchesVivantes.tsx, CouchesVivantes.test.tsx, verre-vivant.css | Deux étages : fond vivant sous les fiches, premier plan aux niveaux d'avant la V2 (gel, cristaux, portail) ; verre plus clair ; vitres givrées ; pastille de pause au téléphone | 29 oct. 2026 |
| client/src/v2/vivant/EtoilesPremierPlan.tsx, NexusPremierPlan.tsx | Étoile filante au clic et gerbe de signes du Nexus, au premier plan, sans clic intercepté | 29 oct. 2026 |
| client/src/components/EdenSakuraCanvas.tsx (premierPlan), CosmosCanvas.tsx (clicAuPremierPlan), App.tsx | Koï, pétales proches et lucioles au premier plan ; craquements sur les fiches V2 | 29 oct. 2026 |
| client/src/utils/consultees.ts, consultees.test.tsx | Offres vues récemment (navigateur) : briques ambrées et étagère « Vues récemment » de l'igloo | PR |
| client/public/veille/veille.php, tests/diffuseurs.php | Diffuseurs Moonbug Entertainment, Rebellion, Outfit7 (ATS) et SYBO (Teamtailor) | 30 oct. 2026 |

- client/src/components/Candidature.tsx et candidature.css : actions dans la fiche et envoi privé relu par Joanna.
- client/public/chambre/candidature.php : validation, MIME PDF, antidoublons et transport local ; appelé après authentification.
- App.tsx, Lettre.tsx, FicheOffre.tsx et fiche.css : accès et visibilité de la lettre.

- client/src/studio/Courrier.tsx, courrier.css, Chambre.tsx : tiroir de courrier privé avec connexion et révocation.
- client/public/chambre/api.php, boite.php : IMAP lecture seule après authentification, secret chiffré hors du Web, tentatives limitées.
- client/src/studio/SuperKamiAvatar.tsx, super-kami.css : identité visuelle Super Kami (lunettes, anneaux dorés, expressions) et séquence d'évolution à l'ouverture de la chambre (2 nov. 2026).
- client/public/chambre/boite-assistante.php, tests/boite_assistante.php, scripts/test-superkami-courrier.php : bilan IMAP quotidien (Europe/Paris, notices techniques distinguées) et questions consenties sur sélection (1 à 8 emails) via Anthropic en lecture seule (2 nov. 2026).
- client/src/studio/Courrier.tsx, Courrier.test.tsx, courrier.css : bilan quotidien automatique sans ressaisie du mot de passe et discussion sourcée sur les emails sélectionnés (2 nov. 2026).
- client/src/studio/CandidaturesGroupe.tsx, CandidaturesGroupe.test.tsx, candidatures-groupe.css, Chambre.tsx, Assistante.tsx, assistante.css, App.tsx, shared/assistant-chambre.ts : tiroir « Mes candidatures » (préparation, revue, CV PDF facultatif et envoi groupé confirmé par Joanna) et missions Super Kami (2 nov. 2026).
- client/src/components/KamiBaladeuse.tsx, kami-baladeuse.css, PlaneteKami.tsx, studio/SuperKamiAvatar.tsx, super-kami.css, utils/voix-kami.ts, App.tsx : Planète Kami vivante sur toutes les dimensions immersives (balade organique PC/mobile, traînée d'étoiles, glisser-déposer, suivi du regard, chatouilles avec cœurs/voix neurale et mode Super Kami) (2 nov. 2026).
- client/src/components/KamiBaladeuse.test.tsx : régressions pause/motion/visibilité, clavier, compte exact, clé privée et fusion Nexus (2 nov. 2026).
- Super Kami compagnon (02/11/2026) : Chambre.tsx, Assistante.tsx, assistante.css, studio.css, shared/compagnon.ts et tests — accueil conversationnel et bilan privé factuel.
- Atelier des lettres : Lettre.tsx, lettre.css, Lettre.test.tsx, shared/lettres.ts, lettres-brouillons.ts et tests — consignes, dictée, proposition relue, exclusion sans invention.
- Rédaction serveur : chambre/lettre-assistante.php, tests/lettre_assistante.php, profil-lettres-plugin.ts, vite.config.ts, chambre/api.php — endpoint privé et profil YAML validé au build.
- Candidatures persistantes : CandidaturesGroupe.tsx, candidatures-groupe.css, tests associés, chambre/candidatures-file.php, candidatures-cron.php, candidature.php, Candidature.tsx — lot complet confirmé, cadence, reprise et anti-doublons. Tests PHP candidature.php et candidatures_file.php.
- docs/PASSATION_SUPER_KAMI_COMPAGNON.md — état exact, publication, cron, limites et démonstration réelle restant à filmer.
| client/public/chambre/candidatures-file.php, lettre-assistante.php, client/src/components/Lettre.tsx | Brouillon périmé hors sélection, diagnostic borné de la rédaction IA, budget et délais de rédaction | 3 nov. 2026 |
| client/src/utils/sobriete.ts, client/src/sobriete.css, utils/cadence-toile.ts, CosmosCanvas, EdenSakuraCanvas, NexusCanvas, PlaneteKami, SanctuaireKami, Hologramme999, Kami, KamiBaladeuse, Igloo, Planete, Observatoire, Frost*, EtoilesPremierPlan, NexusPremierPlan, main.tsx | Sobriété graphique : niveaux riche / fluide / sobre, moins de pixels et d'images sur téléphone, décor figé pendant le défilement, fiches sans flou sur téléphone, mesure réelle de la fluidité. |
| shared/salaires.ts, shared/salaires.test.ts, client/src/components/Salaires.tsx, Salaires.test.tsx, salaires.css, App.tsx, components/Offre.tsx, v2/fiche/FicheOffre.tsx, immersion.css, collector/scoring/vocabulaire.ts | Salaires publiés : détection sans invention, page #salaires (classement du plus élevé au moins élevé, salaires non indiqués), tri « Salaire », salaire sur les fiches et le détail ; poseurs du bâtiment en faux amis ; tri lisible en Lecture sombre. | 4 nov. 2026 |
| shared/salaires.ts, shared/reperes-salaires.ts, shared/salaires.test.ts, shared/offres.ts, shared/types.ts, client/src/components/Salaires.tsx, Salaires.test.tsx, salaires.css, App.tsx, components/Offre.tsx, v2/fiche/FicheOffre.tsx et test, client/public/veille/veille.php, tests/salaires.php, .github/workflows/verifier-pr.yml, tester-veille.yml | Salaires v2 : champ salaire capté source par source (API, fiches JSON-LD, phrases du texte complet), jamais d'estimation ; repères officiels sourcés (convention de l'animation avenant n° 21, vidéo IDCC 3252, SMIC, stage) et constats du marché ; page #salaires avec chiffres clés, filtres de lieu, annonces passées, échelle commune et écart au minimum ; « Les salaires du moment » sur l'accueil, filtre « Salaire », tri en deux parties avec rang en tête de fiche. | 5 nov. 2026 |
| client/public/veille/motifs.json, veille.php, tests/orientation.php, collector/scoring/vocabulaire.ts, score.test.ts | Layout de circuits intégrés écarté de la veille (intitulé ou texte technique) et des faux amis du score. | 5 nov. 2026 |
| client/public/veille/veille.php, client/public/planete/api.php, client/src/studio/Comptes.tsx, studio/api.ts, tests/google_jobs.php, .github/workflows/verifier-pr.yml | Google Jobs par DataForSEO et SerpApi (payants, plafond mensuel), LinkedIn/Indeed/Glassdoor jamais visités, clés posées dans la chambre. | 5 nov. 2026 |
| client/src/components/BoutonPostuler.tsx (+ bouton-postuler.css, test), FicheOffre.tsx, Offre.tsx, salaires.css, shared/salaires.ts | Bouton « Postuler » avec aura et possibilités immédiates (lettre confirmée, lien officiel, contact publié, copier, garder) ; n'envoie rien lui-même. Signe £ lisible, salaires invraisemblables écartés. | 6 nov. 2026 |
| client/src/components/KamiBaladeuse.tsx, kami-baladeuse.css | Interface vocale de Kami : micro en verre et halo irisé, onde de 24 traits et texte entendu en direct pendant la dictée. | 6 nov. 2026 |
| client/src/components/voix/VoixIrisee.tsx, voix-irisee.css | Kit vocal irisé commun aux discussions avec Kami (planète, chambre). | 7 nov. 2026 |
| client/src/studio/CandidaturesGroupe.tsx, chambre/candidatures-file.php, chambre/candidatures-cron.php, App.tsx | « Postuler partout » : un appui, une confirmation, démo sans envoi, consentement global tracé. | 7 nov. 2026 |
| client/public/veille/veille.php (adresses publiées), tests/adresses_publiees.php, studio/CandidaturesGroupe.tsx (rafale) | Plus d’adresses de candidature publiées trouvées ; rafale guidée des formulaires. | 7 nov. 2026 |

## 3 décembre 2026 — Renaissance II, contrat et reprise du Fil de carrière

| Fichier | Intervention |
| --- | --- |
| shared/renaissance/brief.ts | Schéma strict v1, provenance, étapes stables, copie figée et retour à l’offre |
| shared/renaissance/session.ts | Validation de la session et transitions pures de progression |
| shared/renaissance/brief-fictif.json | Exercice fictif des trois poses, sur la Table lumineuse |
| client/src/renaissance/session-store.ts | Stockage versionné par session, recherche, révision, association et récupération après erreur |
| shared/renaissance/brief.test.ts | Validation, confidentialité et immutabilité du brief |
| client/src/renaissance/session-store.test.ts | Cycle de vie, révisions, erreurs de stockage et conservation du projet |
| tests/fil-carriere.spec.ts | Rechargement réel et conflit entre onglets sous Chromium |
| docs/FIL_CARRIERE.md | Signatures importables, exemple pour la fiche et conduite à tenir en cas d’erreur |
| docs/JOURNAL.md | Base de départ, passe à Antigravity, contrôles et limites |
| shared/renaissance/studio-sources.ts, shared/studios-adn.ts (+ test), shared/renaissance/brief-offre.ts (+ test), client/src/renaissance/fil-client.ts | Écho studio sourcé par alias entreprise uniquement, distinction source publique vs hypothèse pédagogique, raccord exclusif sur `session-store.ts` (PR #126 / `264c4c89`) |
| client/src/renaissance/EchoStudioPanneau.tsx (+ css), BriefDock.tsx (+ css, test), FicheOffre.tsx (+ fiche.css, test), studio/Atelier.tsx, App.tsx | Raccord KAMI ORIGINAL fiche → Atelier (Table lumineuse / Pose clé) avec reprise après rechargement, dessin intact, retour fiche ou `#offres` |

- client/public/planete/paris.php et client/src/renaissance/liaison-planetes{,.test}.ts — réponse courte Gemma, origine et diagnostic.

- client/src/renaissance/DialoguePlanetes.tsx — Paris par défaut à chaque nouveau fil sur le domaine du château.

## Archipel · 18 décembre 2026

- client/public/media/beta/chateau-nuit/face-hd.webp — Papier original en HD.
- client/public/media/beta/chateau-nuit/pliage-hd.mp4 — Papier original en HD.
- client/public/media/beta/chateau-nuit/seuil-hd.mp4 — Papier original en HD.
- client/public/planete/paris.php — Personnalité du salon.
- client/public/veille/prospecteur.php — Pistes publiques à valider.
- client/src/App.tsx — Navigation et présentation du château.
- client/src/main.tsx — Navigation et présentation du château.
- client/src/prospecteur/Prospecteur.tsx — Pistes publiques à valider.
- client/src/prospecteur/prospecteur.css — Pistes publiques à valider.
- client/src/renaissance/Arcade.tsx — Jeux de Dark Kami.
- client/src/renaissance/DialoguePlanetes.tsx — Salon des planètes.
- client/src/renaissance/Genesis.tsx — Chambre d’Émeraude en 3D.
- client/src/renaissance/genesis-musique.ts — Musique médiévale originale WebAudio de la Chambre, bouton son persistant.
- client/src/renaissance/genesis-musique.test.ts — Tests volume discret et choix son mémorisé.
- client/src/renaissance/NexusReacteurHz.tsx — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/Palais.tsx — Navigation et présentation du château, Traversée de la Grande Arche vers la Chambre d’Émeraude.
- client/src/renaissance/entree-emeraude.ts — Projection cover de la grande arche, cible viewport et décision d’animation d’entrée Chambre d’Émeraude.
- client/src/renaissance/entree-emeraude.test.ts — Tests entrée directe mouvement réduit, pause et modificateur.
- client/src/renaissance/TroneChateauVivant.tsx — Navigation et présentation du château.
- client/src/renaissance/ancien-papier.ts — Navigation et présentation du château.
- client/src/renaissance/arcade.css — Jeux de Dark Kami.
- client/src/renaissance/dialogue-planetes.css — Salon des planètes.
- client/src/renaissance/genesis-decor.ts — Chambre d’Émeraude en 3D.
- client/src/renaissance/genesis-formes.ts — Chambre d’Émeraude en 3D.
- client/src/renaissance/genesis-joanna.ts — Chambre d’Émeraude en 3D.
- client/src/renaissance/genesis-monde.ts — Chambre d’Émeraude en 3D.
- client/src/renaissance/genesis-planetes.ts — Dark Kami et Planète Kami dans la Chambre, interaction explicite seulement.
- client/src/renaissance/genesis-planetes.test.ts — Test des deux planètes Genesis.
- client/public/data/bibliotheque.json — 402 mini-livres sourcés du catalogue reels/skills, chargés à la demande par la bibliothèque Genesis.
- client/src/renaissance/genesis-bibliotheque.test.ts — Test du catalogue bibliothèque sourcé.
- client/src/renaissance/genesis.css — Chambre d’Émeraude en 3D.
- client/src/renaissance/genesis-exploration.ts — Quartier Genesis : bâtiments fonctionnels, anneaux de boost cumulatifs, quête des trois éclats et progression locale.
- client/src/renaissance/genesis-exploration.test.ts — Tests bâtiments, traversée centrale des anneaux, boost/décroissance et progression.
- client/src/renaissance/genesis-concepts.ts — Grands livres concepts de la bibliothèque Genesis, vitrine Joanna reliée aux skills sources des 402 mini-livres.
- client/src/renaissance/genesis-concepts.test.ts — Tests vitrine concepts et liaison aux skills sources.
- client/src/renaissance/genesis-quartier.ts — Géométrie fusionnée du quartier, nuage magique visible, anneaux aériens, éclats et corbeau messager en montgolfière.
- client/src/renaissance/genesis-interaction.ts — Interaction explicite planètes, retour exact après chat, dernière trouvaille réelle et trajectoire du messager.
- client/src/renaissance/genesis-interaction.test.ts — Régressions contact libre, retour position, trouvaille Ninja/catalogue et messager non bloquant.
- client/src/renaissance/genesis-voiture.ts — Voiture facultative de Joanna : conduite arcade tactile/clavier/souris, arrêt devant le building de la nouvelle annonce réelle, interaction explicite seulement à l’arrêt.
- client/src/renaissance/genesis-voiture.test.ts — Régressions départ à pied, accélération/frein/marche arrière, direction en roulant, destination annonce et arrêt requis.
- client/src/renaissance/genesis-pouvoirs-z.ts — Map immense Genesis, vol warrior Z, ki/boost, tours destructibles, étoiles et réaction de Planète Kami.
- client/src/renaissance/genesis-pouvoirs-z.test.ts — Régressions surface ×22, seuil de destruction, traversée, ki et alerte après trois destructions.
- client/src/renaissance/guide.test.ts — Lecture locale des rubriques et offres.
- client/src/renaissance/guide.ts — Lecture locale des rubriques et offres.
- client/src/renaissance/nexus-reacteur.css — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/Joute.tsx — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/Portraits.tsx — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/Reacteur.tsx — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/Selection.tsx — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/compagnon.ts — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/joute.css — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/plasma.test.ts — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/plasma.ts — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/prises.json — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/scenarioMetier.ts — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/nexus/selection.css — Joute, compagnon, réacteur et fusion manuelle.
- client/src/renaissance/passerelle.css — Navigation et présentation du château.
- client/src/renaissance/visite.ts — Navigation et présentation du château.
- collector/prospecteur/fiches.ts — Pistes publiques à valider.
- collector/prospecteur/lot.ts — Pistes publiques à valider.
- collector/prospecteur/prospecteur.test.ts — Pistes publiques à valider.
- collector/prospecteur/run.ts — Pistes publiques à valider.
- collector/prospecteur/semantique.ts — Pistes publiques à valider.
- collector/prospecteur/sources.ts — Pistes publiques à valider.
- shared/renaissance/dialogue-planetes.ts — Salon des planètes.
- client/public/audio/nexus/*.mp3 — 16 prises pour les trois ouvertures et les répliques de la joute.
- ../.github/workflows/prospecteur.yml — collecte quotidienne et dépôt privé vérifié.

- `client/src/renaissance/genesis-qualite.ts` : netteté adaptative Genesis ; `genesis-joanna.test.ts` et `genesis-qualite.test.ts` : régressions avatar/qualité.

## 20 décembre 2026 · La mer de Jade

Genesis ouvre l’île vers une ceinture de studios classés par pays. Le plan propose le voyage en Z, le transport de la voiture et un retour. L’ouverture des offres reste explicite. Ajout de 38 références dont 9 communes, 431 fiches et 11 livres. Contrôle du statut de veille et transfert de repères anonymes depuis la boîte privée via HTTPS. Vérification du téléphone physique réservée à Nova5.

## 20 décembre 2026 · La lumière de Jade

Quatre silhouettes de studios à géométries partagées, enseignes à proximité, vitrages, quais et routes texturés. Au loin, modèles simplifiés et étages en instances. Ciel animé et relief, traînées Z et onde de choc désactivables avec la réduction de mouvement. Dérapage à grande vitesse et test de recentrage. Correction du contact vertical au centre d’un obstacle. La réplique « Au secours ! Mes jolies tours ! » utilise la voix Éloïse de Kami et suit le son de la Chambre.

## 20 décembre 2026 · Survol et impacts

Sur le même trajet en Z, une traversée de la tour de l’aube à hauteur de croisière échappait au test sphérique. Le calcul suit maintenant le segment de vol dans le volume vertical de la tour, avec une marge spécifique si la voiture est portée. Contrôle du piqué, du survol et de la sortie de voiture. Un échec de porte publique avant transfert sur la publication 50610062148 a motivé une trace du statut et de la présence du marqueur, sans en-tête brut. Seules les erreurs réseau, 429 et 5xx sont réessayées. Les deux routes doivent toujours refuser l’accès anonyme avec le marqueur de KAMI.

## 20 décembre 2026 · La vue cinéma

Depuis le Plan, la vue cinéma suspend le trajet et conserve le cadrage d’origine. Orbite sur demande, glissement, pincement, zoom et photo JPEG à partir du même canevas. Reprendre ou Échap rétablit la caméra. Le fichier est enregistré par le navigateur sans transfert. L’alerte de la quatrième tour et la bannière du messager ne sont plus superposées.

## 20 décembre 2026 · Les quatre jardins

Dans la Chambre, Jade, Sakura, Glace et Nexus partagent la position et la caméra. Le dernier jardin reste dans l’onglet. L’île se parcourt à pied jusqu’au bord où le vol Z prend le relais. À distance, la voiture rejoint un emplacement dégagé près du personnage. Les arbres portent des lanternes et réagissent au toucher. Le dôme de glace rassemble les offres de studios du classement. Toucher un pingouin propose une course originale sur 542 mètres. Deux défis du Nexus ouvrent l’arcade. Les décors de saison sont libérés au changement.

Onze reliures illustrées regroupent les chapitres et renvoient à la réserve de 431 sources. On feuillette au toucher, avec les flèches ou avec les boutons, puis on repose son livre. Le visage, les mèches et les bijoux de la protagoniste sont modélisés dans le navigateur sans photographie embarquée.

## 20 décembre 2026 · Le portrait et les jardins verticaux

Le portrait écarte les panneaux et les noms de studios du visage. En vue verticale, le cadrage d’accueil de Sakura et Glace prend du recul pour rendre visibles le cerisier et l’igloo. Le premier geste rend la caméra au visiteur. Une vue restaurée après une discussion garde ses paramètres.

## 20 décembre 2026 · Les cimes de Pico

Genesis démarre à pied. Au Plan ou près d’une planète, choisir de voler sur elle place Joanna debout sur la sphère. Les deux conservent leurs aptitudes. Les matières de la place, les ombres, la silhouette du coupé, le visage et les articulations sont calculés localement. Aucune photo embarquée.

Dans Glace, toucher Pico devant l’igloo ou choisir Parler à Pico. Les chevrons dorés signalent quatre pistes basses. Un écart hors piste peut permettre une réception sur le raccourci. Sinon on reprend près du rival. Les anneaux déjà validés ne se cumulent pas au retour. Sakura propose une cueillette chronométrée et Jade une mémoire de séquences lumineuses. La salle du Nexus réunit cinq défis. Leurs médailles sont enregistrées dans le navigateur et consultables dans Profil.

### Index des idées · 21 décembre
- `../.github/scripts/idees_vers_issues.py` — lectures bornées et arrêt si réponse indéterminée.
- `../.github/scripts/test_idees_vers_issues.py` — vérification locale sans identifiant ni serveur.

### Chambre · décembre · Joanna V1.3
- `client/public/audio/etoiles/carina.mp3` — Son des étoiles.
- `client/public/audio/etoiles/credits.html` — Son des étoiles.
- `client/public/audio/etoiles/m82.mp3` — Son des étoiles.
- `client/public/audio/etoiles/mesures.json` — Son des étoiles.
- `client/public/audio/etoiles/orion.mp3` — Son des étoiles.
- `client/public/audio/etoiles/rho.mp3` — Son des étoiles.
- `client/public/data/bibliotheque.json` — Exploration et interface de la Chambre.
- `client/public/joanna-v13.glb` — Modèle fourni, articulation et monture amovible.
- `client/public/matieres/01-maille-BaseColor.webp` — Exploration et interface de la Chambre.
- `client/public/matieres/01-maille-NormalGL.webp` — Exploration et interface de la Chambre.
- `client/public/matieres/01-maille-ORM.webp` — Exploration et interface de la Chambre.
- `client/public/matieres/02-denim-BaseColor.webp` — Exploration et interface de la Chambre.
- `client/public/matieres/02-denim-NormalGL.webp` — Exploration et interface de la Chambre.
- `client/public/matieres/02-denim-ORM.webp` — Exploration et interface de la Chambre.
- `client/public/matieres/03-cuir-BaseColor.webp` — Exploration et interface de la Chambre.
- `client/public/matieres/03-cuir-NormalGL.webp` — Exploration et interface de la Chambre.
- `client/public/matieres/03-cuir-ORM.webp` — Exploration et interface de la Chambre.
- `client/public/veille/prospecteur.php` — Veille et rapport de mission.
- `client/src/App.tsx` — Exploration et interface de la Chambre.
- `client/src/components/VeilleLigne.tsx` — Veille et rapport de mission.
- `client/src/prospecteur/MissionNinja.tsx` — Veille et rapport de mission.
- `client/src/prospecteur/Prospecteur.tsx` — Veille et rapport de mission.
- `client/src/prospecteur/mission.css` — Veille et rapport de mission.
- `client/src/prospecteur/mission.test.tsx` — Veille et rapport de mission.
- `client/src/prospecteur/mission.ts` — Veille et rapport de mission.
- `client/src/renaissance/Arcade.tsx` — Retrait des anciens jeux.
- `client/src/renaissance/CassePlanetesJeu.tsx` — Retrait des anciens jeux.
- `client/src/renaissance/DarkKamiScene.tsx` — Exploration et interface de la Chambre.
- `client/src/renaissance/Defis.tsx` — Retrait des anciens jeux.
- `client/src/renaissance/DialoguePlanetes.tsx` — Exploration et interface de la Chambre.
- `client/src/renaissance/Genesis.tsx` — Exploration et interface de la Chambre.
- `client/src/renaissance/Glissade.tsx` — Exploration et interface de la Chambre.
- `client/src/renaissance/Orbite.tsx` — Exploration et interface de la Chambre.
- `client/src/renaissance/Palais.tsx` — Exploration et interface de la Chambre.
- `client/src/renaissance/arcade.css` — Retrait des anciens jeux.
- `client/src/renaissance/dark-kami.css` — Exploration et interface de la Chambre.
- `client/src/renaissance/defis.css` — Retrait des anciens jeux.
- `client/src/renaissance/entree-emeraude.test.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/entree-emeraude.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/galerie-emeraude.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-atlas.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-bibliotheque.test.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-chateau.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-concepts.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-coupe.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-decor.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-exploration.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-formes.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-impact.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-interaction.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-jardins.css` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-joanna.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-lots.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-mesure.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-monde.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-musique.css` — Son des étoiles.
- `client/src/renaissance/genesis-musique.test.ts` — Son des étoiles.
- `client/src/renaissance/genesis-musique.ts` — Son des étoiles.
- `client/src/renaissance/genesis-planetes.test.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-planetes.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-quartier.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-rivages.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-royal.test.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-saisons.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-slalom.test.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-slalom.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-visage.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/genesis-voiture.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/guide.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/joanna-v13.ts` — Modèle fourni, articulation et monture amovible.
- `client/src/renaissance/medailles.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/neon-refonte.test.tsx` — Exploration et interface de la Chambre.
- `client/src/renaissance/nexus/Joute.tsx` — Retrait des anciens jeux.
- `client/src/renaissance/nexus/Selection.tsx` — Exploration et interface de la Chambre.
- `client/src/renaissance/nexus/bancJoute.ts` — Retrait des anciens jeux.
- `client/src/renaissance/nexus/joute.css` — Retrait des anciens jeux.
- `client/src/renaissance/nexus/joute.test.ts` — Retrait des anciens jeux.
- `client/src/renaissance/nexus/moteurJoute.ts` — Retrait des anciens jeux.
- `client/src/renaissance/nexus/naissance.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/nexus/selection.css` — Exploration et interface de la Chambre.
- `client/src/renaissance/nexus/voixNexus.ts` — Exploration et interface de la Chambre.
- `client/src/renaissance/palais.css` — Exploration et interface de la Chambre.
- `client/src/renaissance/portrait-cc0.json` — Exploration et interface de la Chambre.
- `client/src/renaissance/visite.ts` — Exploration et interface de la Chambre.
- `client/src/studio/essai-exposition.test.tsx` — Exploration et interface de la Chambre.
- `client/src/useVeille.ts` — Veille et rapport de mission.
- `client/src/veille.ts` — Exploration et interface de la Chambre.
- `collector/prospecteur/fiches.ts` — Veille et rapport de mission.
- `collector/prospecteur/lot.ts` — Veille et rapport de mission.
- `collector/prospecteur/prospecteur.test.ts` — Veille et rapport de mission.
- `collector/prospecteur/run.ts` — Veille et rapport de mission.
- `collector/prospecteur/sources.ts` — Veille et rapport de mission.
- `collector/prospecteur/tableau.ts` — Veille et rapport de mission.

## Orbites et réparations des districts

Dans client/src/renaissance, joanna-v13.ts ajuste les lunettes. Genesis.tsx ouvre le Nexus et précise l’état de la carrosserie. Orbite.tsx transporte Joanna entre les deux planètes et sélectionne les annonces des lapins. genesis-atlas.ts et genesis-atlas.test.ts couvrent la collision orientée. genesis-monde.ts distingue les impacts, genesis-relief.ts sépare les fenêtres et genesis-rivages.ts anime la réparation.
