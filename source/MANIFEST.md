# MANIFEST — projet Kami (veille emploi de Joanna Albert)

## SoulSeed — observatoire local

Le fichier autonome mobile de référence figure dans [le paquet du 19 novembre](docs/recette/SoulSeed-mobile-20261119.zip). Le même fichier contient le lecteur de sa capture portrait.

Le [guide et la recette SoulSeed](docs/SOULSEED.md) rassemblent le parcours de recherche, la récupération locale et le film des impulsions.

Le registre et les opérations se trouvent dans `client/src/soulseed/`. La route `#soulseed` dans App relie dimensions, filtres et fichiers du site. L’hologramme conserve ses commandes artistiques. `client/soulseed.html` est l’entrée portable, `scripts/exporter-soulseed.mjs` produit le fichier autonome avec le même exporteur HTML que Black Flag.

## Black Flag — prototype de la PR Dark Kami

Le répertoire `client/src/components/black-flag` contient les deux portraits de l’atelier, les poses, les scènes, le sélecteur et le coach. `shared/kami-soul/coach-cv.ts` décrit les corrections expliquées. Le point d’entrée autonome passe par `client/black-flag.html` et `scripts/exporter-black-flag.mjs`. Les captures de travail figurent dans `docs/recette/dark-*.jpg`. Le parcours du HTML exporté, ses captures et son téléchargement sont décrits dans `docs/DARK_KAMI_PROTOTYPE.md`.

## Genesis — contrats de personnages

shared/kami-soul/tour-local.ts et son test relient les identités au moteur métier. tests/kami-genesis.spec.ts exerce le parcours depuis l’accueil jusqu’à la fiche, à la voix et au carnet. La vérification de PR conserve ses tests PHP et sa construction.

## Genesis — présence et interfaces

La ponctuation française, les événements vocaux, les nuances du visage et la suspension des animations sont traités dans parole-kami, voix-kami, PlaneteKami et KamiBaladeuse. Le carnet propose une copie lisible et un lien JSON. Les deux captures Chromium se trouvent sous docs/recette.

## Genesis — dialogue, 18 novembre 2026

Le dialogue partagé distingue précisions, corrections et questions sur la fiche. PlaneteKami restaure le contexte de son fil de session. Les scénarios sont dans dialogue-planete.test.ts et PlaneteKami.test.tsx.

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
# Planète Kami — ajout de passation du 17 novembre 2026

Lot mémoire : `shared/kami-soul/memoire.ts`, `memoire.test.ts` (dépôt isolé, provenance, consentement, durée, révision et oubli), `client/src/utils/memoire-kami.ts` (persistance appareil explicitement fournie, verrouillée), `docs/KAMI_SOUL_ENGINE.md` (contrats et état d'intégration), `docs/recette/planete-kami-soul-phase2.jpg` (capture Chromium de recherche). Journal, passation et recette phase 2 actualisés.

Lot expressions : `shared/kami-soul/personnalite.ts` et test (identité, contexte et visage), `dialogue-planete.ts` (compliment/découragement sans détourner l'emploi), `parole-kami.ts` (nuances et présence écrite), `PlaneteKami.tsx`, son test et `useParoleKami.ts` (intégration sans nouvelle boucle). Architecture, journal et passation mis à jour.

Lot du 18 novembre : `shared/parole-kami.ts` et tests (segmentation et rythmes), `utils/voix-kami.ts` et tests (catalogue tardif et reprise), `useParoleKami.ts`, `PlaneteKami.tsx` et tests (réglages conservés), `docs/PLANETE_KAMI_PHASE2.md` (recette réelle et limites), `docs/KAMI_SOUL_ENGINE.md` (conception modulaire préparatoire). Journal et passation actualisés.

| Fichier | Rôle de la phase 1 |
| --- | --- |
| `shared/parole-kami.ts` | Segments fidèles, palette émotionnelle et ouverture de bouche sans nouvelle boucle |
| `shared/parole-kami.test.ts` | Fidélité textuelle, émotion et mouvement réduit |
| `client/src/utils/voix-kami.ts` | Synthèse française locale sur le canal commun des MP3, arrêt et secours écrit |
| `client/src/utils/voix-kami-dynamique.test.ts` | Cycle vocal, refus des voix distantes, événements tardifs et erreurs |
| `client/src/components/voix/useParoleKami.ts` | Préférences, statut accessible et référence de synchronisation |
| `client/src/components/PlaneteKami.tsx` | Réponse affichée lue fidèlement, visage et commandes vocales |
| `client/src/components/PlaneteKami.test.tsx` | Recherche, historique, lecture, repli et réponse avancée simulée |
| `client/src/components/planete-kami.css` | Réglages lisibles et cibles tactiles |
| `shared/dialogue-planete.ts` | Ton local tendre et émotion fondée sur l'issue réelle |
| `client/public/planete/api.php` | Consignes douces propres à la planète, règles métier conservées |
| `docs/PLANETE_KAMI_PHASE1.md` | Audit, choix techniques, limites et recette avant fusion |
| `docs/JOURNAL.md`, `docs/PASSATION_CODEX_ANTIGRAVITY.md` | Point de reprise et sauvegarde sur branche dédiée |
| `../.github/workflows/verifier-pr.yml` | Syntaxe PHP Planète Kami, avec non-régression emploi existante |

Reprise phase 2 : `PlaneteKami.tsx` invalide les réponses tardives et les callbacks du micro ; les tests d'intégration couvrent fermeture, historique, nouvelle discussion et émotion des pistes approchantes. Le CSS sépare les actions de la réponse et préserve la place du visage et de la saisie sur petit écran.



Genesis — `shared/kami-soul/dialogue-carnet.ts`, `client/src/components/memoire/{CarnetKami.tsx,useCarnetKami.ts,carnet-kami.css}`, PlaneteKami et tests : carnet volontaire, utilisable en dialogue. Dépôt mémoire et test étendus au choix de formulaire et à la séparation des personnages. `client/public/planete/api.php` sépare le dialogue de la mémoire privée de la chambre.
