# Plan partagé — Kami
Mis à jour le 9 novembre 2026 par Codex. Référence des intentions : [CARNET_PROJET.md](CARNET_PROJET.md).
M01 : codex/tableau-mobile (PR nº86). Missions atelier : codex/atelier-professionnel. Preuves M01 : essai-mobile-dashboard-20261109. Rien dans ce plan ne prouve une mise en ligne.

## Rythme des vérifications — décision du propriétaire
Pendant les missions, avancer avec quelques contrôles ciblés pertinents (en général 1 à 5 scénarios, selon le changement). Éviter de relancer systématiquement toute la suite ou de multiplier les captures. Regrouper les changements cohérents.
Réserver la suite complète, les contrôles multi-écrans et la recette générale à la fin, avant livraison/publication. Ne pas désactiver les contrôles automatiques de CI pour réduire le compteur ; ne pas les redéclencher sans nécessité.
Consigner chaque contrôle reporté dans le plan avec son périmètre et son état. Un contrôle non exécuté ne doit jamais être annoncé comme réussi. Garder les contrôles immédiats nécessaires pour un changement sensible (données, accès, envois, paiements).
Cette décision remplace l'exigence historique de lancer types, tests complets et build avant chaque commit. Elle ne supprime pas la validation finale.

## Reprise obligatoire par chaque IA
1. Lire ce plan, le carnet, CLAUDE.md, source/AGENTS.md et la dernière entrée de source/docs/JOURNAL.md.
2. Vérifier main, la branche, les commits récents, git status et les travaux des autres agents. Un seul écrivain ; ne pas écraser un travail existant.
3. Choisir un identifiant ci-dessous ; préciser agent, date, périmètre et état. Mettre à jour ce plan à la fin, même en cas de blocage.
4. Distinguer : à faire / cadré / implémenté / vérifié / publié. Joindre des preuves ; une CI verte ne remplace pas une recette réelle.
5. Branches et PR uniquement, jamais de push direct sur main. Préserver les réglages et les données. Ne pas acheter ou abonner sans autorisation spécifique.

## Ordre de travail et critères de fin
| ID | Mission | État au 9 novembre | Livrable et critère de fin |
|---|---|---|---|
| M00 | Conserver les demandes et préparer la passation | Fait pour cette session | Carnet versionné, présent plan et journal ; à entretenir à chaque session |
| M01 | Tableau de bord en haut sur MOBILE | Implémenté ; contrôles publics réussis, non publié | Spécification dans source/docs/ATELIER_PRO_CADRAGE.md ; statistiques visibles immédiatement après en-tête compact à 390×844 et accès direct recherche ; captures 320/360/390/430, aucun recouvrement par dock/navigation |
| M02 | Inventorier l'atelier actuel | Réinventaire du code courant fait ; usage à tester | Inventaire sourcé dans le cadrage ; recette sur appareil tactile et exports à compléter |
| M03 | Définir l'assistance professionnelle | Architecture détaillée, implémentation coaching restante | Parcours image + consigne + proposition + étapes + comparaison ; validation par cas réels avec l'artiste |
| M04 | Enquête sur les outils de production actuels | Comparatif sourcé terminé, sélection à confirmer selon studio | Comparatif daté, sources officielles et témoignages de production, versions/licences/formats/coûts ; usages Ankama vérifiés séparément, jamais supposés |
| M05 | Étude infrastructure et investissements | Scénarios et prix documentés ; pilote et devis restants | Trois scénarios : navigateur, poste cloud GPU, poste physique distant ; devis datés, coût mensuel, stockage, latence/stylet/mobile, sécurité et limites |
| M06 | Prototype privé de coaching IA | Premier parcours implémenté et testé avec service simulé, non publié | Import volontaire image/référence, analyse, étapes et proposition ; suppression, quotas, coût visible ; aucun fichier professionnel envoyé sans autorisation |
| M07 | Moderniser dessin et animation | Premier lot implémenté sur branche : PSD, timing, projets ; recette finale restante | Choix justifié entre évolution interne et outils connectés ; formats professionnels, calques/timeline/références selon besoin ; import/export réellement testés |
| M08 | Achever la finition visuelle du site entier | Première passe ancienne, recette à reprendre | Toutes routes et thèmes, clavier, mouvement réduit, petits écrans ; inspecter captures/recette.json et images sur branche, corriger puis refaire captures sur commit final |
| M09 | Vérification et livraison | À faire | Types, tests, build, parcours privé simulé et public, PR propre sans captures/dist de CI inutiles ; déploiement et contrôle du site servi si publication autorisée |

## Résultats conservés — M01
Correction portée sur main eee5be90, sans reprendre la refonte ancienne d’octobre.
- Tableau dans l'ordre réel avant présentation : indicateurs, veille, recherche et villes. Titre compact en premier et focus conservé.
- 283 tests / 31 fichiers réussis ; TypeScript et build réussis sur le code final.
- Captures Chromium : 320/360/390/430 × 844 et bureau 1440 × 844 ; clair, Nexus, Glace, Sakura, Studio et Bureau à 390 px. Les indicateurs finissent à environ y=287 px à 390 px en immersif, et y=303 px à 320 px.
- Aucune image manquante ni débordement horizontal sur les 11 captures. Les scripts API sont simulés indisponibles : aucun envoi ni authentification réelle.
- Le script a initialement signalé à tort le mode Bureau, qui masque volontairement la présentation. Son assertion a été adaptée ; recette finale : 11 contrôles et 11 captures, zéro erreur, zéro débordement, zéro image manquante (captures/recette.json sur la branche de preuves).
- Contrôles non réalisés : chambre ouverte/dock privé, navigateur iOS réel, zoom 200 %, Lighthouse, mode Lecture minimal (masquage historique des statistiques conservé).
- Aucun déploiement. Les anciens résultats de essai-codex-visuel ne valident pas main actuel.
- M02 reste un audit du code d’octobre : réinventorier l'atelier actuel avant M07.
Aucun agent n'est laissé EN COURS par cette session.

## Livraison M01 en attente
Fusionner la PR nº86 (checks réussis : workflow 42628943206) et contrôler le site servi ; ne pas fusionner les branches de captures ou essai-codex-visuel.
M04 et M05 ont maintenant leur première étude sourcée (voir ci-dessous). Aucun fournisseur ni équipement acheté.

## Contrôles regroupés pour M09
À exécuter une fois les changements stabilisés : suite complète, types/build, recette des parcours modifiés, mobile/bureau, dock privé, clavier/zoom et contrôle après publication. Les résultats déjà acquis restent consignés ; ne répéter que si une modification les remet en cause.

## Historique — première session atelier du 9 novembre 2026
Agent écrivain : Codex ; deux recherches indépendantes en lecture seule (outils / infrastructure), synthèse et changements de code par Codex.
- M02 réactualisé sur le code courant : table, Pose clé, Super Kami, génération Higgsfield existante et tiroirs privés. Profil existant exploité pour éviter les doublons de logiciels.
- M04 : [comparatif des outils](source/docs/ENQUETE_OUTILS_ATELIER.md), sources officielles, prix observés et limites ; pas de preuve suffisante du pipeline actuel de Wakfu.
- M05 : [infrastructure et besoins](source/docs/INFRASTRUCTURE_ATELIER.md), navigateur/cloud/PC distant, budget et pilote ; aucune station créée. Pression du stylet mobile à vérifier avant achat.
- M03/M06 : [architecture du coaching](source/docs/ARCHITECTURE_COACHING_ATELIER.md), distincte des pouvoirs de modifier le site. **Coaching multimodal et génération vidéo non implémentés.**
- M07, premier lot : Retouche PSD dans la chambre privée, Photopea chargé sur clic seulement, pas de transmission automatique d'œuvres/secrets ; liens de secours et fermeture confirmée. Éditeur externe avec publicité possible, pas de marque blanche prétendue.
- Table : temps d'exposition 1–240 images par dessin, lecture/export WebM suivant le timing ; projet JSON v2 téléchargeable/importable avec validation et confirmation ; migration v1 ; feuille d'exposition CSV. Copier/dupliquer préserve la tenue.
- Format JSON propre à Kami ; CSV = timing sans dessins. Aucun import natif vers Harmony/TVPaint promis.
- Contrôles ciblés : quatre scénarios de modèle exécutés localement et réussis (migration, aller-retour, timing et CSV, fichiers invalides). Cinquième test de composant : activation/fermeture de Photopea, réussi dans la CI de PR. Les vérifications automatiques existantes ne sont pas désactivées, pas de campagne de captures complète relancée.
- Pas de nouvelles dépendances, pas de secret configuré, pas d'achat, pas de déploiement.
Aucun agent ne reste EN COURS à la fin de cette session.

## Missions prévues à la session précédente
M06 : construire le dossier de travail privé et l'endpoint de coaching image + texte, sans permissions d'évolution du site ; envoi volontaire, coût/plafond, diagnostic structuré, annotations. Génération visuelle séparée après devis. Réutiliser l'architecture documentée.
M05 : pilote matériel conditionné à un terminal choisi ; ne pas s'abonner en supposant la pression stylet compatible.

## Vérifications reportées pour le lot atelier (M09)
- UI mobile et bureau de la table, saisie de durée, import valide/invalide/annulé sans perte du travail courant ; sauvegarde locale v1/v2 ; copier et dupliquer une pose tenue.
- Lecture et WebM en vrai navigateur : comparer le timing, pause, boucle, arrêt quand onglet masqué et mouvement réduit.
- Chambre ouverte, navigation entre tiroirs et perte de documents tiers ; Photopea réel, ouverture/enregistrement d'un PSD autorisé, téléchargements, plein écran et lien de secours sur mobile. Aucun essai n'a encore prouvé la compatibilité de tous les navigateurs.
- Types/build et cinq tests ajoutés : réussis (workflow 42636046649). Recette générale regroupée restante avant publication. Mesures d'accessibilité/performance et revue de confidentialité finales.

## Clôture technique du lot atelier
PR nº87 : https://github.com/Willtrah/kamicastle-site/pull/87 — base codex/tableau-mobile (PR86), non fusionnée.
Contrôles source : 4 tests du modèle + 1 test de composant réussis ; TypeScript/build et vérifications automatiques du dépôt réussis, workflow 42636046649. Un sélecteur de test utilisait une option d'une autre API ; corrigé avant clôture.
Ces résultats ne valident pas encore les parcours navigateur listés pour M09, ni un fichier studio réel, ni le stylet distant.

## Points relevés par la relecture indépendante
- Aucun blocage identifié dans le modèle de timing, la migration ou le transfert de projet. Le JSON v2 n'est pas lisible par l'ancien code en cas de retour arrière ; conserver une copie du projet v1 avant remplacement.
- **Point identifié puis traité dans la session suivante :** le dialogue de fermeture protège le bouton « Fermer », mais changer de rubrique/tiroir peut démonter l'iframe et perdre les documents non téléchargés. beforeunload ne couvre pas la navigation interne. La session conservée est désormais implémentée (voir état courant ci-dessous) ; conserver la vérification en navigateur dans M09. L'avertissement actuel reste visible.
- Formats confirmés : [Harmony PNG/PSD](https://docs.toonboom.com/help/harmony-25/premium/import/about-bitmap-image.html), [TVPaint import image/séquence/PSD](https://doc.tvpaint.com/docs/import-export/handling-projects-in-depth/load-an-image-animation), [TVPaint instances/exposition](https://doc.tvpaint.com/docs/animation-advanced-functions/animator-panel).

## État courant et point de reprise — poursuite du 9 novembre 2026
Écrivain : Codex ; relecture d'architecture PHP en lecture seule par un agent, sans accès payant.
- PSD : SessionPSDProvider monté au-dessus des routes ; un clic ouvre l'éditeur, « Réduire et garder ouvert » masque sans détruire l'iframe. Changer de page/tiroir conserve la même session. Fermeture explicite confirmée ; verrouiller la chambre termine la session pour confidentialité, avertissement visible.
- M06 : tiroir « Mon travail », brief, logiciel/version, cadence, contraintes, référence fixe facultative ; aperçu préparé sur l'appareil, envoi seulement après consentement et clic. Conseils structurés : observations/incertitudes, étapes, timing proposé, contrôles et limites ; export du dossier en Markdown.
- Backend dédié planete/coaching.php, route POST a=coaching : origine + clé de chambre, validation d'une référence JPEG bornée (1280 px, 300000 caractères base64), quota existant, modèle configuré. Aucune URL de référence téléchargée.
- Aucun outil de navigation web, de candidature ou de modification du site dans cette analyse. Aucun brief/image/résultat conservé automatiquement côté application serveur ; seul le compteur de coût existant est mis à jour. Le fournisseur reçoit l'envoi consenti selon ses conditions.
- Coût calculé d'après usage et tarifs déjà configurés dans le code ; quota de requêtes, PAS plafond monétaire garanti. Annuler l'attente ne garantit pas l'annulation de la facture.
- Source locale sans PHP/dépendances React ; cinq scénarios ciblés confiés à la CI existante : session PSD conservée/fermée, consentement coaching, accès/validation/quota PHP, construction privée multimodale/coût, erreurs sans journalisation du dossier.
- Aucun appel réel à une IA payante, aucun média professionnel envoyé, aucune clé changée, aucune publication.
Aucun agent laissé EN COURS en fin de session.

### Suite après ce lot
1. CI terminée : cinq scénarios ciblés, lint PHP, types/build et contrôles existants réussis (workflow 42642909895).
2. M09 : essai navigateur de session PSD et un dossier autorisé avec le modèle réellement configuré ; contrôler le timing conseillé, le coût, les erreurs et les téléchargements.
3. M06 suivant : conversation sur plusieurs échanges, annotations sur référence, dossiers privés récupérables ; génération image/vidéo séparée et chiffrée (toujours absente de ce lot).
4. M05 : pilote stylet et poste distant, sans achat automatique.

### Contrôles M09 restant pour la poursuite
- Mobile/desktop : réduire PSD, naviguer, reprendre même document ; fermeture et verrouillage, plein écran, clavier.
- JPEG depuis Android/iOS : orientation, transparence aplatie sur blanc, réduction de poids et refus d'un fichier trop gros/incorrect.
- API réelle : modèle compatible image/JSON, quotas et estimation de coût, résultat utile sur une référence autorisée ; pas de promesse de compétence parfaite.
- Annulation/lenteur/changement de page pendant analyse : messages et absence de doublons. Le dossier de coaching n'est pas autosauvegardé : il faut télécharger les conseils.

## Clôture de la poursuite — résultats enregistrés
- Commit source final dbb4863143b88c8cec85196c867df69b77bb4b49 ; CI 42642909895 réussie, incluant les deux scénarios React et les trois scénarios PHP hors réseau.
- Relecture indépendante : isolation/authentification du coaching correcte ; correction d'un retrait d'image pendant préparation et de la réduction PSD en plein écran.
- Le problème de perte de session PSD lors d'un changement de rubrique est corrigé par conservation du même iframe au-dessus des routes, et testé avec démontage du tiroir. La fermeture explicite et le verrouillage terminent volontairement la session.
- Le premier parcours de coaching sait appeler le modèle configuré avec texte + image fixe et afficher des conseils ; **aucune analyse réelle payante n'a été exécutée depuis cette session de développement**, aucun média professionnel transmis. Compatibilité/utilité sur le serveur réel encore à vérifier dans M09.
- Point de reprise : garder le lot non publié jusqu'à la recette prévue ; puis avancer sur dossiers récupérables/conversation et annotations. La génération de démonstrations visuelles/vidéo reste un lot séparé non implémenté.

## M10 · Banc-titre et passation à Fable · 10 novembre 2026

- **Implémenté localement** sur la base `cf358eee` de `codex/reprise-pc-beta`. Bascule en un clic, étude du pivot sur 24 images, veille prioritaire, raccourcis et verrouillage de la chambre. La version d’origine reste le point d’entrée par défaut. Aucune publication.
- **Vérifié** TypeScript, build Vite et parcours Chromium ciblés à 320, 390 et 1 440 px. Compte et médias privés simulés. La recette générale M09 reste à exécuter sur la suite stabilisée.
- **Cadré** matrice des fonctions et revue comparative des 24 fichiers archivés. Le lot M06 de dossiers et annotations reste candidat, isolé dans `work/archive-dev` sur ce PC. Voir [la matrice](source/docs/MATRICE_PARITE_BETA.md).
- **Transmis dans les fichiers** sélection des Reels et brief de reprise. Le propriétaire confie désormais à Fable la suite de la BÊTA et les essais Higgsfield. [Passation](source/docs/PASSATION_BETA_FABLE.md)

## Reprise Fable / Nexus / Blender — 11 novembre 2026

- **Préparé dans les fichiers, non envoyé dans Claude** : [message unique de Codex à Fable](source/docs/PASSATION_FABLE_NEXUS_BLENDER_2026-11-11.md). Le propriétaire demande une reconstruction immersive, notamment de Nexus à partir du Reel `64480625398_DfW-F-foqaB.mp4`. Proposition : signes devenant architecture, navigation et éventuellement outil de concentration ; direction à confronter aux usages, pas fonctionnalité livrée.
- **Examiné** : 40 images de ce Reel sur ses 20 secondes, trois agrandissements, légende et OCR ; audio non écouté. Code/prompt de l'auteur non récupérés, licence à vérifier si réutilisation envisagée.
- **Installé hors dépôt** : Blender officiel 5.2.4 LTS portable dans `%LOCALAPPDATA%/Programs/Blender`, archive SHA-256 vérifiée ; extension Blender Lab MCP 1.0.3 activée dans les préférences utilisateur. Aucun pilote modifié.
- **Vérifié** : le serveur MCP officiel installé avec l'extension Claude expose 26 outils ; `get_blendfile_summary_datablocks` répond `status: ok` depuis Blender sans interface. Le pont écoute sur `127.0.0.1:9876`. Aucune scène modifiée, aucun rendu/export créé. Contrôle direct du protocole, pas un appel du modèle Claude.
- **Limite matérielle** : Blender refuse l'interface graphique avec Intel HD Graphics 4400 / pilote 20.19.15.5126. Le processus sans interface reste actif ; pas de service au démarrage Windows. Lanceur de reprise dans `C:/Users/SaidiFamily/Documents/Codex/2026-11-10/notre-objectif-est-de-cr-er/outputs/demarrer-blender-mcp.ps1`.
- **À reprendre par Fable** : confirmer le modèle réellement accessible et ses MCP dans Claude Code, achever la matrice, vérifier les conditions de l'accès Higgsfield annoncé illimité, produire une première tranche BÊTA navigable puis itérer. La fenêtre Claude observée affiche Opus 5.5 / Moyen ; Fable n'a pas été confirmé par cette observation. Recette M09 complète toujours à faire après reconstruction. Aucune génération Higgsfield, dépense ou publication dans cette passe.

## M11 — Production Higgsfield de la BETA — 12 novembre 2026

- Agent : Codex, branche isolée `codex/beta-medias-20261112`, basée sur `claude/beta-fable`. Le dépôt PC contient des modifications non committées d'un autre écrivain : elles ont seulement été lues, sans aucune modification.
- Direction actualisée lue sur le PC : cinq architectures (nuit, glace, sakura, nexus, bureau) et dix fusions ; Bureau fixe. Pas de remplacement du pantin existant. L'inventaire de 29 médias précédents et la file de 45 nouveaux médias sont conservés dans [BETA_MEDIAS.md](source/docs/BETA_MEDIAS.md) et [le JSON de production](source/docs/medias/production-20261112.json).
- Réalisé : poster Nuit téléphone et boucle Nuit téléphone terminés et sauvegardés ; poster Glace téléphone lancé. Les autres entrées restent planifiées ; l'état courant fait foi dans le JSON.
- Vérifié : essai illimité actif jusqu'au 13 novembre 2026, 13 h 24 à Paris ; solde 10 crédits avant et après la vidéo. Tous les appels `use_unlim:true`, aucune dépense. Poster regardé, 1536×2752 ; vidéo regardée sur planche, 1080×1920, 24 i/s, 8,042 s, sans audio, écart première/dernière image 1,18/255. WebP dérivé du poster : 60 872 octets. Quatre productions historiques examinées sur planches et métadonnées.
- Continuité : reprise automatique horaire configurée jusqu'à l'expiration, une génération à la fois, verrou de session et mise à jour des vrais identifiants. Les fichiers existent sur le PC dans `Higgsfield/BETA_20261112/`, avec catalogue ; les IDs/liens/prompts restent accessibles sur GitHub indépendamment du chat.
- Restant : terminer la file selon le temps d'essai disponible, contrôler chaque nouveau rendu, produire les variantes web et intégrer seulement les médias retenus. Recette M09 de l'application non exécutée pour ce lot de production. Aucun déploiement ni fusion.
