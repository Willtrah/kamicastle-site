> **Mandat exact du propriétaire : « le meilleur site du monde, le meilleur de tous ceux qui ont été créés ».** Projet porté par l'amour et le désir d'aider autrui. Ne pas affaiblir cet objectif en « site exceptionnel ». Lire l'intention complète dans MISSION_BETA.md ; elle motive le travail sans devenir automatiquement un slogan public.

> **PRIORITÉ CRÉATIVE ABSOLUE :** lire [MISSION_BETA.md](MISSION_BETA.md). Le propriétaire demande « LE MEILLEUR SITE DU MONDE », avec **Codex/Astra + Claude Fable dernière version accessible + Higgsfield**, liberté totale de reconstruction dans la BÊTA et parité fonctionnelle avec l'original.

# PASSATION DISPONIBLE DIRECTEMENT SUR GITHUB

Branche : codex/reprise-pc-beta. Aucun ZIP nécessaire.
Les sources cloud en cours sont archivées dans `passation-pc/source/` ; ce répertoire n'est pas le code actif. Elles sont maintenant committées comme instantané de passation, mais leurs modifications ne sont PAS encore intégrées au site ni validées par CI. Comparer avec `source/` et appliquer les différences voulues sur une branche de travail. Le dépôt complet et les consignes sont accessibles par git.

# REPRISE SUR PC — KAMI — 10 novembre 2026

## Lire en premier
Ce document transmet le contexte opérationnel ; ce n'est PAS une transcription intégrale de la conversation. Le ZIP contient un instantané PARTIEL des fichiers de travail cloud, pas un dépôt complet ni un site installable seul. Aucun secret inclus intentionnellement : ne jamais importer de clés dans Git.

## Objectif actuel, autorisé par le propriétaire
Créer une version BÊTA ambitieuse et aussi fonctionnelle que l'originale, accessible par un clic simple comparable au changement de dimension existant. S'imprégner de tout le site actuel, préserver ses éléments et fonctions utiles, mais liberté totale de refonte du design et de l'organisation DANS LA BÊTA. L'utilisateur autorise à casser/reconstruire cette version.
Préserver l'original et ses données : cette autorisation de refonte concerne la BÊTA, pas une destruction de production. Ne pas supprimer d'œuvres, clés, boîtes mail, historiques ou comptes.
Utilisateur maintenant sur PC avec Codex installé : l'ancienne contrainte « sans PC » est levée.
Il souhaite un travail Astra + Fable + Higgsfield et indique avoir accès à Fable 5.2 jusqu'au 16 novembre. Disponibilité/version et outils de coordination à vérifier dans la session locale ; aucune session Fable n'a été ouverte depuis ici.
Pas encore de BÊTA réalisée. Première étape sur PC : reprendre les fichiers, exécuter l'original, l'inventorier et préparer la stratégie BÊTA.

## Dépôt et branches
Dépôt : https://github.com/Willtrah/kamicastle-site
Site identifié pendant le travail : https://kamicastle.art (le nom kamistudio.art avait été utilisé au départ).
Main était eee5be90fcef9d785aca3fed13fa6fce0d9f6992 à notre dernier contrôle ; vérifier le main actuel.
PR86 : https://github.com/Willtrah/kamicastle-site/pull/86 — branche codex/tableau-mobile.
PR87 : https://github.com/Willtrah/kamicastle-site/pull/87 — branche codex/atelier-professionnel, empilée sur codex/tableau-mobile.
Dernier commit de branche connu au début du travail non committé : lire le HEAD actuel et le diff. PR non fusionnées lors de notre dernier contrôle. Ne pas fusionner aveuglément.
Ancienne branche essai-codex-visuel : octobre, obsolète face aux évolutions de main. Ne PAS la fusionner intégralement.
Branches essai-* contiennent parfois captures et builds générés : ne pas les intégrer aveuglément à main.
Un push/main déclenche publication. Consignes du dépôt : branche et PR, jamais push direct sur main.

## Règles utilisateur de collaboration
Agir et avancer sans demandes répétées de confirmation.
Conserver réellement les instructions dans CARNET_PROJET.md et PLAN_PARTAGE.md ; mettre à jour états/preuves/point de reprise pour toutes les IA.
Quelques contrôles ciblés pendant le développement ; regroupement des vérifications exhaustives à la fin. Ne pas répéter inutilement les centaines de tests existants ; ne pas désactiver la CI.
Ne jamais annoncer terminé, testé ou publié ce qui ne l'est pas.
Le propriétaire veut un site exceptionnel, et est prêt à investir : documenter les options, prix et matériel nécessaires plutôt qu'abandonner faute de moyens.
Lire AGENTS.md, CLAUDE.md, source/AGENTS.md, le journal, le plan et les docs de style sur la branche retenue. Autorisation BÊTA récente prioritaire sur les anciennes restrictions artistiques incompatibles, dans le périmètre BÊTA.

## Travail déjà committé dans PR86
Tableau de bord placé en haut sur MOBILE : titre compact, chiffres/veille/recherche avant présentation, ordre DOM et focus cohérents.
283 tests à l'époque + captures publics multi-largeurs validés. Aucun déploiement confirmé.

## Travail déjà committé dans PR87
Études officielles M04/M05 : ENQUETE_OUTILS_ATELIER.md, INFRASTRUCTURE_ATELIER.md et ARCHITECTURE_COACHING_ATELIER.md.
Compétences déclarées du profil : Harmony, TVPaint, Blender, Photoshop/Illustrator/After Effects, Kitsu planning. Vérifier versions et licences réellement disponibles.
Pas de preuve du pipeline actuel de Wakfu ; sources Ankama/Harmony précises concernent notamment Princesse Dragon, pas une généralisation à toutes les productions.
Poste distant : stylet mobile NON garanti. Parsec Enhanced Pen absent Android/Web ; DCV web pas cible mobile ; Shadow Pro à piloter ; AWS streaming embarqué sous conditions d'écran/tablette.
Photopea à la demande en chambre privée ; SessionPSDProvider au-dessus des routes conserve l'iframe entre changements de rubrique ; fermeture confirmée et session détruite au verrouillage.
Table : holds 1–240 images par dessin, lecture/WebM cohérents, projets JSON v2 transférables, migration v1, feuille d'exposition CSV.
Coaching initial Mon travail : brief, logiciel/cadence/contraintes, JPEG local facultatif, consentement avant envoi, analyse structurée et export Markdown.
Backend planete/coaching.php : auth/origine/quota, JPEG borné, pas d'URL distante ni outils web/pouvoirs du site, pas de stockage automatique du dossier, erreur fournisseur générique, coût compté.
Commit source final connu de ce lot : dbb4863143b88c8cec85196c867df69b77bb4b49 ; CI42642909895 réussie. Les commits documentaires postérieurs sont aussi dans la branche.
Aucun essai réel payant, fichier professionnel envoyé, abonnement créé ou mise en ligne depuis ce travail.
Le coaching initial a été validé avec fournisseur simulé ; l'utilité réelle et le modèle configuré restent à vérifier.

## EN COURS : modifications cloud NON COMMITTÉES, dans le ZIP
Suite de M06 : dossiers récupérables, conversation suivie et annotations.
- dossierTravail.ts : JSON dossier v1 canonique, 8 dossiers locaux max, 12 échanges max sans purge silencieuse ; image exclue par défaut ; import/export ; question en cours ; coût/tailles/identifiants validés.
- DossierTravailProvider.tsx et main.tsx : brouillon en mémoire au-dessus des routes, reset au verrouillage, pas d'écriture durable à chaque frappe.
- MonTravail.tsx : liste/enregistrement/reprise/retrait de dossiers, confirmations, suivi des questions et historique.
- ReferenceAnnotee.tsx : 8 repères max, clic/souris/clavier, coordonnées normalisées, positions calculées sur l'image affichée avec ResizeObserver.
- ConseilsTravail.tsx : chaque réponse conserve son snapshot et exporte ses conseils.
- coachingModel.ts : requête enrichie et validation renforcée.
- planete/coaching.php : question actuelle, historique textuel limité à3 échanges et repères ; filtrage par SHA256 du JPEG effectivement joint ; refus avant quota des entrées invalides.
- mon-travail.css, tests ciblés.
Deux tests purs de dossier exécutés localement avec succès après dernière correction.
AUCUN passage CI de ces dernières modifications, pas de typecheck complet disponible localement. PHP/React non exécutés localement.
Les fichiers *.local-test.mts et *.local-model.mts sont des adaptations temporaires de test Node, exclus de ce ZIP et à ne pas committer.

## Relecture indépendante du travail non committé
Points détectés puis corrigés dans l'instantané :
1. Anciennes propositions à24 ips réinjectées sous60 ips : chaque résumé historique porte maintenant l'ancien logiciel, FPS et consigne.
2. Repères en pourcentage d'une boîte différente : les marqueurs utilisent maintenant les pixels calculés sur la taille réelle de l'image.
3. Perte du brouillon au changement de rubrique : provider racine ajouté.
Ces corrections doivent encore passer CI et recette ciblée.
Cas à vérifier : stockage saturé, restauration sans consentement/appel automatique, import corrompu sans perte, image différente sans repères fantômes, navigation pendant analyse et coût potentiel d'une demande interrompue.
Les requêtes en attente ne sont pas relancées automatiquement.
JSON dossier de travail et JSON film sont deux formats distincts ; aucun import natif Harmony/TVPaint promis.

## Plan général historique
M00 carnet/continuité ; M01 tableau mobile ; M02 inventaire ; M03 définition coaching ; M04 étude outils ; M05 infrastructure ; M06 coaching privé ; M07 outils dessin/animation ; M08 finition ; M09 validation/livraison.
M04/M05 documentés, pas matériel acheté. M06 fonction initiale sur branche + suite non committée. Démonstrations visuelles/vidéos générées non implémentées.
Nouvelle BÊTA : ajouter une mission dédiée dans le plan, conserver les anciennes demandes utiles et préciser la nouvelle liberté artistique.

## Procédure de reprise locale
1. Ouvrir le dépôt dans Codex sur PC. Vérifier git status et les instructions actuelles avant modification.
2. Lire ce document, puis récupérer les branches et inspecter PR86/87 et main actuels.
3. Comparer les fichiers du ZIP à codex/atelier-professionnel ; appliquer uniquement les changements voulus dans une branche de reprise. Ne pas copier tout le ZIP par-dessus main.
4. Enregistrer les modifications non committées après revue et quelques contrôles ciblés. Mettre à jour journal et plan.
5. Lancer l'original en local ; inventorier toutes fonctions/routes/rôles/themes sur l'état courant avant la BÊTA.
6. Concevoir un accès BÊTA par un clic, réversible, et une architecture qui conserve la parité fonctionnelle sans altérer les données originales.
7. Utiliser Astra/Fable/Higgsfield selon les accès réellement présents, sans prétendre que ces sessions se partagent automatiquement le contexte.
8. Livrer un aperçu local concret et un bilan fidèle : réalisé / en cours / à vérifier / non publié.

## Historique intégral de chat
Pour conserver chaque message mot pour mot, fournir aussi l'export/copie de cette conversation à la session PC. Ce paquet ne contient que le contexte opérationnel et les sources de travail disponibles, pas une archive intégrale de ChatGPT.
