# M03 / M06 — Coaching professionnel : architecture proposée
9 novembre 2026. Spécification technique prête pour la prochaine implémentation ; le coaching multimodal n'est pas annoncé opérationnel.

## État réel du site
Lecture de `studio/Assistante.tsx`, `studio/api.ts`, `Studio.tsx` et `client/public/planete/api.php` sur le code courant :
- Super Kami dialogue, gère des modifications du site, des offres et des évolutions de code ; un système de mémoire existe.
- Le serveur propose déjà des images via Higgsfield et des clés gardées côté serveur. Cela ne prouve pas que les clés sont actuellement configurées.
- Le schéma ReponseAssistante traite des opérations du site ; il n'établit pas une séance de production ni une analyse de références importées.
- La table et le nouveau Retouche PSD ont des usages propres. Ils ne constituent pas à eux seuls l'assistance IA demandée.

## Choix d'architecture
Créer une capacité **coaching de production** distincte du pouvoir de modifier le site, tout en gardant Super Kami comme personnage et point d'entrée.
Aucun accès aux candidatures, e-mails, jetons GitHub ou commandes d'évolution dans cette capacité. Une annotation dans une image ou une instruction du brief ne doit pas déclencher de changement du site.

### Une séance
1. Objectif, logiciel/version, consigne de plan, échéance et livrable attendu.
2. Une à quelques références explicitement sélectionnées ; aperçu des fichiers et de ce qui sera envoyé.
3. Analyse structurée : observations, incertitudes, poses clés, timing, étapes dans le logiciel et contrôles qualité.
4. Demande distincte de démonstration visuelle/animée : devis/limites, choix de variante, provenance.
5. Comparaison avant/après et corrections ; export des notes et livrables.
6. Historique privé, suppression et contrôle de la conservation.

## Raisonnement visuel et génération sont deux opérations
La [documentation Vision de Claude](https://platform.claude.com/docs/en/build-with-claude/vision) décrit des blocs image base64, URL ou Files API, et l'analyse conjointe de plusieurs références. Le GIF animé n'est pas une vidéo analysée : seul son premier cadre est utilisé. Pour le mouvement, extraire des images repérées dans le temps et annoncer l'échantillonnage ; le modèle ne doit pas prétendre avoir vu ce qui n'a pas été envoyé.
Choix du modèle et tarification : configurables, à lire dans la documentation au moment du branchement, pas figés sur un nom présenté comme le meilleur.

La [documentation API Higgsfield](https://docs.higgsfield.ai/docs) décrit des jobs image/vidéo asynchrones avec suivi/annulation et médias d'entrée. Les sorties sont disponibles au moins sept jours : conserver volontairement les résultats retenus dans le stockage du projet. Le connecteur ChatGPT ne fournit pas automatiquement au site une session ou des droits API. Aucun média de studio ne doit être rendu public pour contourner une contrainte technique ; étudier upload privé et accès signé de durée limitée, si la politique fournisseur le permet.

## Contrat de données proposé, à implémenter
- Session : identifiant privé, titre, logiciel/version, brief, FPS, résolution, couleurs, tâches/état, date.
- Référence : identifiant local puis serveur privé, type/taille/dimensions, droits de partage confirmés, durée de conservation.
- Retour : observations sourcées par référence et image/temps, incertitudes, étapes, timing proposé, critères d'acceptation.
- Génération : fournisseur/modèle, coût estimé/plafond, état du job, résultat retenu et provenance.
Ne pas stocker un secret dans ces objets. Validation serveur stricte, contrôle de la clé de chambre et séparation des comptes.

## Coût et contrôle
Une action volontaire par demande, plafond par séance/jour, arrêt/annulation, limite de fichiers et de taille. Afficher ce qui est facturé et l'échec sans prétendre à un résultat. Ne pas recycler les anciens chiffres de coût de la planète comme devis de vidéo professionnelle.
Le studio garde ses règles de confidentialité ; le propriétaire du site ne peut pas autoriser à lui seul la transmission de tous les actifs d'un employeur.

## Premier lot à développer ensuite
- Entrée « Mon travail » dans la chambre : brief et référence locale, puis envoi explicite au coaching dédié.
- Backend image + texte sans outil de modification du site, avec coût/limite et réponse structurée.
- Annotation localisée, référence horodatée et étapes vérifiables.
- Génération image/vidéo séparée une fois les coûts et conditions validés.
Trois recettes finales : diagnostic d'un plan, mouvement court de personnage, correction sous délai. Pas d'essai avec fichier professionnel non autorisé.

## Premier parcours implémenté — poursuite du 9 novembre 2026
La spécification ci-dessus reste la cible complète. Le lot courant implémente :
- studio/MonTravail.tsx + coachingModel.ts : dossier et référence locale facultative, consentement, analyse et export Markdown.
- planete/coaching.php via api.php?a=coaching : une seule image JPEG transmise en base64, aucun téléchargement d'URL, aucun outil web ou pouvoir du site ; modèle et quotas existants, coût d'usage compté.
- La réponse est validée côté serveur puis côté client ; texte rendu par React, aucun HTML généré exécuté. Aucun stockage automatique de ce dossier ; journal d'erreur générique.
- L'image d'origine est réencodée avant envoi (orientation appliquée, métadonnées exclues), référence limitée à 1280 px et 240000 caractères base64 côté client. Validation serveur : JPEG réel et 300000 caractères au plus.
Restent conversation suivie, repères/annotations sur l'image, stockage privé de dossiers et génération visuelle/vidéo. Le premier parcours ne prétend pas les fournir. Essais avec fournisseur simulé seulement ; modèle réel/configuration à vérifier lors de M09 avec un média autorisé.
