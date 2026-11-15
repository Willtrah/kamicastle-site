# Plan partagé — Kami
Mis à jour le 9 novembre 2026 par Codex. Référence des intentions : [CARNET_PROJET.md](CARNET_PROJET.md).
Branche de livraison : codex/tableau-mobile. Branche de preuves : essai-mobile-dashboard-20261109. Rien dans ce plan ne prouve une mise en ligne.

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
| M02 | Inventorier l'atelier actuel | Audit du code fait, usage à tester | Inventaire sourcé dans le cadrage ; recette sur appareil tactile et exports à compléter |
| M03 | Définir l'assistance professionnelle | Première spécification faite | Parcours image + consigne + proposition + étapes + comparaison ; validation par cas réels avec l'artiste |
| M04 | Enquête sur les outils de production actuels | À faire | Comparatif daté, sources officielles et témoignages de production, versions/licences/formats/coûts ; usages Ankama vérifiés séparément, jamais supposés |
| M05 | Étude infrastructure et investissements | À faire après M04 | Trois scénarios : navigateur, poste cloud GPU, poste physique distant ; devis datés, coût mensuel, stockage, latence/stylet/mobile, sécurité et limites |
| M06 | Prototype privé de coaching IA | À faire après M03 et choix technique | Import volontaire image/référence, analyse, étapes et proposition ; suppression, quotas, coût visible ; aucun fichier professionnel envoyé sans autorisation |
| M07 | Moderniser dessin et animation | À faire après M02/M04 | Choix justifié entre évolution interne et outils connectés ; formats professionnels, calques/timeline/références selon besoin ; import/export réellement testés |
| M08 | Achever la finition visuelle du site entier | Première passe ancienne, recette à reprendre | Toutes routes et thèmes, clavier, mouvement réduit, petits écrans ; inspecter captures/recette.json et images sur branche, corriger puis refaire captures sur commit final |
| M09 | Vérification et livraison | À faire | Types, tests, build, parcours privé simulé et public, PR propre sans captures/dist de CI inutiles ; déploiement et contrôle du site servi si publication autorisée |

## Point d'arrêt exact — M01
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

## Prochaine action
Fusionner la PR nº86 (checks réussis : workflow 42628943206) et contrôler le site servi ; ne pas fusionner les branches de captures ou essai-codex-visuel.
Puis M04 : enquête professionnelle sourcée, et actualisation M02 sur le code courant. Aucun fournisseur ni équipement acheté.

## Contrôles regroupés pour M09
À exécuter une fois les changements stabilisés : suite complète, types/build, recette des parcours modifiés, mobile/bureau, dock privé, clavier/zoom et contrôle après publication. Les résultats déjà acquis restent consignés ; ne répéter que si une modification les remet en cause.
