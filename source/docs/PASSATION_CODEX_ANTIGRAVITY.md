# Passation — site de veille emploi Joanna Albert

## Reprise SoulSeed mobile — 19 novembre

Sur la PR #101, les commits `9fa650a4` et `de2ff17e` apportent le parcours orienté et la preuve d’origine du filtre. La livraison `docs/recette/SoulSeed-mobile-20261119.zip` conserve le HTML autonome et son lecteur vidéo sans dépendre de la durée des artefacts de CI. Le guide [SoulSeed](SOULSEED.md) détaille les commandes. Le parcours tactile automatisé ouvre le fichier local hors connexion. La manipulation sur un appareil Android physique reste à faire.

## Reprendre SoulSeed sur la PR #101

Branche `feat/soulseed-nexus-vivant`, empilée sur la PR #100 pour accéder aux deux personnages. Dans la version de revue, ouvrir « Explorer le Nexus vivant ». Le fichier autonome et les essais à effectuer figurent dans [le guide SoulSeed](SOULSEED.md). Pour vérifier une régression, commencer par la cause affichée sous « Origine du signal ». La santé distante, la fraîcheur du fichier et le succès du filtrage sont trois observations distinctes. La validation de la veille hébergée et les appareils physiques demeurent à vérifier avant toute décision de publication.

## Essayer Black Flag sur la PR empilée

Pour rejouer Black Flag II, commencer par « Jouer l’arrivée », adresser deux compliments à Dark, puis essayer la poignée ou lui proposer un marché. Le crayon accepte aussi un extrait directement après « Relis ma phrase : ». Vérifier le passage surligné, les nombres et le rôle de la personne avant de choisir la proposition. Pour reprendre côté Planète, essayer « Petite pause » entre une recherche de storyboard à Paris et « Et en Suisse ? ». Le guide DARK_KAMI_PROTOTYPE.md donne accès au film et aux images de la recette.

Depuis `source`, exécuter `node scripts/exporter-black-flag.mjs`, puis ouvrir `dist-recette/Kami_Black_Flag.html`. Dans le site en développement, accéder à Planète Kami depuis le Nexus et choisir Dark. La démo exportée ne contient ni annonces ni données de candidature. Dans le site, Dark utilise le catalogue chargé et renvoie aux fiches existantes. Le brouillon de Dark disparaît dès que sa scène est quittée. La copie, l’acceptation et le refus sont des actions distinctes. Le parcours de recette et les commandes d’export sont décrits dans DARK_KAMI_PROTOTYPE.md. Seul le choix de planète peut être conservé sur l’appareil.

## Lancer le parcours Genesis

Depuis source, npm run test:e2e -- tests/kami-genesis.spec.ts lance les deux tailles sur Chrome. Les données et la synthèse vocale sont simulées dans ce parcours, les contrôles DOM, le téléchargement et le stockage sont ceux du navigateur. Le test CPU et le parcours Chromium manuel sont complémentaires.

## Recette de la présence de Kami

Les captures de cette session figurent dans docs/recette/kami-genesis-carnet.jpg et kami-genesis-recherche.jpg. Le composant du compagnon reste monté entre la scène et son escale. Conserver le nettoyage de la parole, des requêtes de commentaires et des animations au changement de dimension. Le timbre, VoiceOver et TalkBack demandent une recette sur appareil.

## Recette conversationnelle

Essayer « storyboard à Paris », « Et ailleurs ? », « merci », actualiser, puis « Et en Suisse ? », « Non, je voulais dire layout » et « Et le salaire ? ». La recherche locale conserve les axes utiles. Un nouveau métier demandé sans marque de correction démarre une nouvelle recherche.

## Reprise Genesis — 18 novembre 2026

Le carnet est maintenant intégré à Planète Kami. Ouvrir « Mon carnet », sélectionner un carnet et essayer « Retiens que je cherche à Paris », puis une recherche avec mes préférences et « Oublie ma ville ». Le choix de carnet est propre à l’onglet. La valeur persiste dans le navigateur jusqu’à sa suppression ou son expiration. Les tours liés au carnet sont traités localement.

## État historique — 18 novembre 2026

Dernier lot : dépôt `shared/kami-soul/memoire.ts`, adaptateur `client/src/utils/memoire-kami.ts`, 28 tests spécifiques ; suite complète **351/351 au délai normal**, TypeScript/build réussis. Module isolé, pas de collecte activée dans l'interface et pas de mémoire serveur. Lire le statut et le contrat exact dans `KAMI_SOUL_ENGINE.md`. Le lot expressions `aa90804` a sa CI verte. Le compagnon flottant peut recouvrir le panneau en recette : à traiter avant validation tactile finale.

Lot voix sauvegardé : `a64fea3`, CI réussie. Lot expressions : identité et réactions dans `shared/kami-soul/personnalite.ts`, intégration légère au dialogue, au visage et à la prosodie. 323 tests passent avec le délai local de 15 s. Suite : dépôt mémoire isolé avec provenance, révision et suppression ; ne pas annoncer une mémoire utilisateur active avant son interface de consentement.

PR #99, branche `feat/planete-kami-voix-vivante-phase1` : socle distant `9844e76` conservé, puis lot segmentation/rythme/chargement des voix récupéré et testé (319 tests avec délai local de 15 s). Lire [la recette et ses limites](PLANETE_KAMI_PHASE2.md) et [l'architecture préparatoire](KAMI_SOUL_ENGINE.md). La CI du socle réussit avec son délai normal, PHP compris. Toujours vérifier la tête distante avant de continuer ; ne pas pousser l'historique synthétique du workspace reconstruit. Les commits distants sont créés à partir de la tête vérifiée, sans réécriture.

Prochaine étape autorisée : émotions contextuelles puis module mémoire isolé, sourcé et testé. Aucune mémoire relationnelle durable n'est encore activée. Voix française réelle, Android/iOS et lecteur d'écran restent à valider sur des environnements disponibles. Ne pas fusionner, publier ni implémenter Dark Kami.

## Reprise active — 17 novembre 2026

La [PR #99](https://github.com/Willtrah/kamicastle-site/pull/99) conserve le premier prototype (`bf338a3`). La phase 2 commence par l'annulation des réponses périmées, les émotions des pistes approchantes et la lisibilité mobile. Vérifier la tête distante avant toute reprise : cet environnement local peut revenir à un ancien état. Ne jamais remplacer les fichiers distants à partir d'une copie locale sans comparaison.

Planète Kami phase 1 : branche `feat/planete-kami-voix-vivante-phase1`, PR pour revue uniquement. Lire [l'audit, le prototype et la recette](PLANETE_KAMI_PHASE1.md) avant de reprendre. Les modifications locales récupérées sont sauvegardées par petits commits ; vérifier la tête distante, les contrôles et les limites d'écoute avant toute suite. Aucune fusion ni publication automatique. La bible de Dark Kami reste sur la PR #97, hors implémentation.


**Choix du 7 octobre, parcours Claude seul :** si l'utilisateur souhaite rester sur Claude dans Antigravity, sélectionner **Claude Opus 5.5 (Thinking)** (ou Claude Sonnet 5.5 (Thinking) si Opus n'apparaît pas), ouvrir le dossier du projet et envoyer intégralement `PROMPTS/00_CLAUDE_OPUS_ANTIGRAVITY_SITE_COMPLET.txt`. Ce prompt comprend les fondations et l'interface : **ne pas attendre Codex étape 01**. Les étapes Codex/Antigravity plus bas restent un plan alternatif, pas une obligation ni un flux à lancer en parallèle.

## Emplacements définitifs sur le PC

Le dossier de travail **unique et actif** pour Codex et Antigravity est `C:\Users\jawad\Documents\joanna-albert-site`. Ouvrir ce dossier comme *workspace* dans les deux applications, **sans le recopier dans deux projets séparés**. Ne pas redécompresser le kit : le CV original, les règles et les prompts sont déjà en place. Un seul agent modifie les fichiers à la fois ; après une étape, consulter `docs/JOURNAL.md` et son commit avant de lancer la suivante.

| Élément | Destination dans le dossier du projet | Usage |
|---|---|---|
| Maquette actuelle V2 | `design\planche-kami.html` | **Référence active** : voir les offres en priorité, aucun texte personnel. |
| Copie figée V2 | `design\versions\v2-emploi\planche-kami.html` | État de référence pour comparaison. |
| Première proposition V1 | `design\versions\v1-originale\planche-kami.html` | Archive graphique **en lecture seule** ; ne pas reprendre sa dédicace, ses règles ni ses textes. |
| Kit V1 complet | `archives\v1-kit-original-2026-10-07.zip` | Archive historique, pas un dossier à exécuter ni à décompresser sur le travail actif. |
| CV original | `00_sources\CV_2026-10-06_Joanna_Albert.pdf` | Source de vérité, ne pas modifier. |
| Spécification et design | `docs\MISSION.md`, `docs\DIRECTION_ARTISTIQUE.md` | Règles actuelles ; priment sur la V1. |
| Passation | `AGENTS.md`, `docs\JOURNAL.md`, `MANIFEST.md` | Coordination et traçabilité. |

**But du site :** recherche quotidienne d’offres en France et en Europe pour ses trois spécialités ; filtres, score explicable, lacunes du CV, contacts **publiés** et lien vers l’offre. Joanna décide et postule elle-même. Le site ne candidate jamais. Aucun « fait par X pour Y » ni dédicace. Les chiffres de la maquette sont fictifs et ne sont pas des offres réelles.

**Contexte du site existant Sofiene Job :** `PROMPTS/00b_REFERENCE_SOFIENE_JOB_CHEMINS.txt` contient les chemins vérifiés de la vitrine publique, de la copie de référence Windows et du moteur privé sur le PC. Si tu veux que Codex ou Antigravity possède cette cartographie complète, ajoute au début de son message d’étape : « Lis d’abord PROMPTS/00b_REFERENCE_SOFIENE_JOB_CHEMINS.txt comme contexte en lecture seule, puis exécute mon prompt d’étape. » Ce fichier est **complémentaire** : il ne remplace pas 01 ou 02 et n’autorise aucune modification du projet Sofiene.

## À faire maintenant — Codex, étape 01

**Mode conseillé :** GPT-6 Astra **High** (raisonnement élevé) et accès en écriture au **seul** dossier du projet. High convient à l’architecture, au profil et aux tests ; ne pas lancer Ultra/Max par défaut ni créer des sous-agents concurrents dans le même dossier. Si l’interface propose un autre libellé, choisir le raisonnement élevé, pas le mode le plus coûteux uniquement pour son nom. Le travail n’est pas conditionné à l’ouverture d’Antigravity.

Ouvrir le dossier du projet dans Codex, puis envoyer **ce message, tel quel** :

```text
Travaille exclusivement dans C:\Users\jawad\Documents\joanna-albert-site. Le CV est déjà dans 00_sources\CV_2026-10-06_Joanna_Albert.pdf. Commence l'étape 01 : lis AGENTS.md, docs/JOURNAL.md, docs/MISSION.md, docs/DIRECTION_ARTISTIQUE.md et exécute intégralement les instructions de PROMPTS/01_CODEX_fondations.txt. Ne redécompresse aucun kit. La référence active est design/planche-kami.html (V2 emploi) ; design/versions/v1-originale/ et archives/ sont historiques, en lecture seule. Ne reprends aucune dédicace. Travaille de façon autonome dans ce dossier : implémente, teste, corrige, complète MANIFEST.md et docs/JOURNAL.md, puis fais le commit prévu. N'utilise pas de sous-agent parallèle qui écrirait dans ce même dossier. Termine par un bref bilan des tests et du commit ; si un prérequis manque, signale-le précisément sans prétendre avoir terminé.
```

**Critère de relais :** ne passer à Antigravity que si `docs/JOURNAL.md` indique l’étape 01 « TERMINÉ », que le commit existe, et que les tests/check/build passent. S’il manque une des trois conditions, demander à Codex de finir/corriger l’étape 01 ; ne pas lancer deux agents simultanément.

## Ensuite — Antigravity, étape 02b facultative

Si les vidéos Instagram de compétences Claude sont prêtes, ouvrir **le même dossier** dans Antigravity, sélectionner **Claude Opus 5.5 Thinking** si proposé et envoyer les vidéos avec ce message :

```text
Travaille dans C:\Users\jawad\Documents\joanna-albert-site. Lis AGENTS.md, docs/JOURNAL.md et docs/SKILLS_EXTERNES.md, puis suis PROMPTS/02b_ANTIGRAVITY_skills_instagram.txt pour examiner les vidéos jointes. Vérifie les véritables sources des compétences, n'exécute aucun script non examiné et n'installe que ce qui apporte une méthode utile au projet. Préserve la V2 orientée emploi ; la V1 dans design/versions/v1-originale/ est une archive de design, pas une consigne. Consigne les résultats et arrête-toi après cette étape.
```

**Sans vidéos :** sauter entièrement 02b. Le site n’en dépend pas. Ne pas traiter les vidéos en parallèle de l’étape 01.

## Puis — Antigravity, étape 02 interface

**Mode conseillé :** **Claude Opus 5.5 Thinking** si disponible dans le compte Antigravity connecté (raisonnement approfondi), sinon **Gemini 3.1 Pro High** parmi les modèles du plan. Sélectionner le mode *agent* qui peut modifier le workspace et lancer la prévisualisation locale, mais **pas** une orchestration de plusieurs agents écrivant en parallèle. Utiliser un modèle rapide seulement pour de petites retouches ciblées après validation, pas pour l’architecture visuelle initiale.

Envoyer **ce message, tel quel**, uniquement après le relais Codex :

```text
Ouvre C:\Users\jawad\Documents\joanna-albert-site comme workspace. Vérifie que l'étape 01 de Codex est TERMINÉE dans docs/JOURNAL.md, que ses tests passent et que son commit existe. Lis AGENTS.md, docs/MISSION.md et docs/DIRECTION_ARTISTIQUE.md, puis exécute intégralement PROMPTS/02_ANTIGRAVITY_interface.txt. La V2 active est design/planche-kami.html ; la V1 design/versions/v1-originale/ est une archive esthétique à consulter seulement pour comparer, jamais pour reprendre sa dédicace ou ses textes. Mets en avant les annonces réelles/explicitement fictives, les filtres, les scores expliqués et les contacts publiés. Rien de sentimental, aucune candidature automatique. Travaille et teste de façon autonome dans ce seul dossier, fais des captures mobile/ordinateur et les contrôles mesurés demandés, puis journal, MANIFEST et commit. Ne délègue pas des écritures concurrentes dans le workspace. Réponds avec le résultat, les tests, les captures et le commit.
```

Les étapes ultérieures sont décrites dans `PLAN_DE_MISSION.md` : 03 Codex collecte, 04 Antigravity recette avec données, 05 Codex audit. Le domaine `joanna-albert.com` nécessite une vérification de propriété avant tout déploiement ; aucun achat ni publication n’est inclus dans ces prompts.

