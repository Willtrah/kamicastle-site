# Atelier professionnel — cadrage et premières missions
9 novembre 2026 — Codex. Analyse du code de la branche essai-codex-visuel, pas une enquête de marché.

## M01 — Contrat de disposition mobile
Demande confirmée : le tableau de bord doit être en haut sur téléphone.
Ordre cible : en-tête compact et navigation utile ; indicateurs ; état de la veille ; recherche ; raccourcis ; présentation et scènes décoratives ensuite.
À 390×844, les indicateurs doivent apparaître sans défiler. Une recherche complète et tous les outils ne tiendront pas nécessairement ensemble dans le premier écran ; ne pas promettre leur visibilité simultanée.
Conserver titres accessibles, ordre clavier cohérent et valeurs réelles. Vérifier dock privé, clavier virtuel, zoom texte, chargement et thèmes clair/Nexus/Glace. Le desktop doit conserver une composition adaptée.
Preuves attendues : captures aux largeurs 320/360/390/430, contrôle du défilement horizontal et absence de recouvrement des commandes. Statut : spécifié, non implémenté.

## M02 — Inventaire vérifié dans le code
Sources : client/src/studio/TableLumineuse.tsx, tableModel.ts et Chambre.tsx.
| Capacité | Constat |
|---|---|
| Dessin | Stylo/gomme, six couleurs proposées, épaisseur, pression du stylet et lissage |
| Animation | Images, duplication, pelure d'oignon, lecture en boucle ; cadences acceptées 6/12/24 ips |
| Dimensions et limites | 960×600 ; 48 images ; 120 traits/image ; 1 800 points/trait ; validation de sauvegarde limitée à 45 000 points au total |
| Historique | Annuler/rétablir, jusqu'à 30 états par image |
| Conservation | Sauvegarde locale explicite ; une clé de stockage dédiée ; pas de bibliothèque de projets prouvée |
| Exports | PNG, SVG et WebM si MediaRecorder/captureStream disponibles ; vidéo 2 Mbit/s ; support navigateur à vérifier |
| Publication | Épinglage au mur avec choix privé/public réservé à l'administratrice |
| Assistance actuelle | Tiroir Kami, commandes du site et raisonnement autour des offres ; ne pas assimiler cela à une analyse professionnelle de plans animés |

Pas de fonctions de calques, rigging cut-out, courbes d'animation ou pipeline de compositing identifiées dans ces fichiers. Ce constat limité au code inspecté n'affirme pas qu'aucun autre module n'existe.
Risques à tester : persistance locale sur mobile, perte/changement d'appareil, précision tactile/stylet, compatibilité WebM, qualité et échanges avec les logiciels utilisés par l'artiste.
Conclusion : conserver l'outil comme croquis rapide pendant l'étude, ne pas le présenter comme équivalent à un logiciel professionnel.

## M03 — Premier parcours d'assistance au travail
1. Créer une séance privée et donner le contexte : logiciel, tâche, livrable, échéance et contraintes.
2. Joindre volontairement une référence autorisée, une image ou un court plan ; expliquer le mouvement recherché.
3. L'IA reformule l'objectif, identifie les informations manquantes et distingue observation et hypothèse.
4. Produire une proposition exploitable : poses clés, timing, découpage, conseils adaptés au logiciel ; démonstration visuelle ou animée si l'outil retenu le permet.
5. Comparer référence/proposition, annoter et demander des variantes. L'artiste choisit et garde son style.
6. Exporter les formats réellement compatibles et retrouver la séance, avec suppression accessible.

### Recette de valeur à préparer
- Un mouvement court de personnage cut-out : intention claire, poses, timing et étapes reproductibles.
- Une correction d'un plan : diagnostic justifié, corrections prioritaires, limites explicites.
- Une tâche sous délai : plan d'exécution réaliste et contrôle qualité.
Évaluer avec l'artiste qualité, utilité, temps gagné, facilité d'usage et compatibilité. Ne pas inventer de performances.

### Décisions encore ouvertes
Outils et modèles multimodaux ; génération de vidéo vs démonstrations dessinées ; limites fichiers ; conservation ; intégration aux logiciels ; coûts/quotas ; disponibilité sur mobile.
Fichiers professionnels privés : consentement, autorisations du studio, conditions du fournisseur et maîtrise des envois à concevoir avant activation.

## M04/M05 — Grille d'enquête à remplir
Pour chaque outil : fournisseur/source/date, version, usage de production prouvé, fonctions, OS, API ou accès distant, formats d'échange, stylet/mobile, licence, coût total, confidentialité, essai disponible.
Étudier notamment animation 2D/cut-out, dessin, compositing et révision de plans. Une liste de marques n'est pas une preuve d'usage actuel par un studio.
Comparer navigateur autonome, workstation cloud GPU et PC distant. Inclure latence réelle, qualité d'image, stockage/sauvegardes, licences autorisant l'hébergement, maintenance et budget.
Aucun choix matériel ni fournisseur arrêté ; les ressources manquantes deviennent des besoins chiffrés, pas une raison d'abandonner l'ambition.

## Réinventaire et réalisation — 9 novembre 2026, code courant
La précédente analyse d'octobre n'était plus suffisante. Lecture actualisée : Atelier.tsx propose mur, table, Pose clé, commissions et présentation ; Chambre.tsx comporte Super Kami, courrier/candidatures et outils auxiliaires. Les mécanismes de candidature ne sont pas modifiés par ce lot.
La table garde le format 960×600 et 48 dessins maximum ; elle contient déjà une démonstration de six poses. Les fichiers natifs des grands logiciels de production ne sont pas gérés par son modèle.
Nouveau lot M07 sur branche : temps d'exposition et sauvegarde transférable JSON v2 (v1 migrée), feuille CSV de timing, Photopea à la demande dans un tiroir privé. Retouche PSD ne signifie pas coaching IA ; génération/analyse multimodale restent M06.
Voir ENQUETE_OUTILS_ATELIER.md, INFRASTRUCTURE_ATELIER.md et ARCHITECTURE_COACHING_ATELIER.md pour les décisions, sources et limites. Contrôles navigateur détaillés reportés à M09 dans le plan partagé.
