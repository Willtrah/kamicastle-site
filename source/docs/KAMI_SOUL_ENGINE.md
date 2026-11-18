# KAMI SOUL ENGINE — architecture préparatoire

17 novembre 2026 · branche `feat/planete-kami-voix-vivante-phase1` · PR #99.

**Statut au 18 novembre : première intégration légère, pas un moteur déployé.** Le module `shared/kami-soul/personnalite.ts` fournit l'identité permanente et les émotions contextuelles au dialogue et au visage ; la prosodie consomme la même émotion. Le carnet volontaire est accessible depuis le dialogue. Le dépôt local relie une préférence confirmée à sa provenance, aucun fournisseur ajouté, aucune migration des conversations effectuée. Dark Kami reste hors de cette branche.

## Ce que les archives nous apprennent

Lecture ciblée des passages pertinents de `Zamasu3.txt`, `novvva_part_1.txt` et `Archipel Main Conv 940k.txt`, transmis par le propriétaire. Il ne s'agit pas d'une validation de tous les logiciels ou résultats annoncés dans ces conversations.

| Inspiration | Règle retenue pour Kami | Preuve attendue |
| --- | --- | --- |
| Zamasu : une incarnation reconnaissable, texte, voix et présence visuelle | Identité gentille, innocente, affectueuse et kawaii ; les effets accompagnent une fonction réelle | Une réponse écrite identique au texte transmis au moteur vocal ; événements de lecture observés |
| Nova5 : continuité réelle, récupération du contexte, routage traçable | Charger uniquement un contexte disponible et attribué ; ne pas confondre promesse et exécution | Source de chaque souvenir et résultat de chaque capacité |
| Archipel : identité, mémoire, orchestration et exécuteur séparés | Remplacer un adaptateur sans changer la personnalité ni donner de nouveaux pouvoirs | Interfaces versionnées, permissions et tests limités à chaque changement |
| LinkWave : créativité et variantes préservées | Ajouter des nuances sans écraser les répliques et médias existants | MP3 conservés, expressions contextuelles, variantes relisibles dans Git |
| Syndrome du Go-To | Chaque nouvelle passe répond à un défaut ou un critère mesurable | Tests ciblés, résultat consigné, pas de répétition sans motif |

Ces archives servent à extraire des principes d'architecture. Leur contenu personnel, leurs identités, identifiants et historiques ne sont pas copiés dans le dépôt ni transformés en souvenirs de Planète Kami. Leur ton ne remplace pas celui de Kami.

## Modules et contrats

```mermaid
flowchart TD
    I[Identité] --> D[Réponse structurée]
    M[Mémoire sourcée] --> D
    C[Capacités autorisées] --> D
    D --> V[Voix]
    V --> E[Expressions]
    D --> E
```

| Module | Responsabilité | Socle actuel / évolution ciblée |
| --- | --- | --- |
| Identité | Valeurs, style, limites relationnelles, exemples de réponses | `kami-soul/personnalite.ts`, consommé par le dialogue et le visage. Consignes PHP `PERSONNAGE_PLANETE` conservées ; pas encore de génération commune des prompts |
| Mémoire | Préférences confirmées, provenance, révision, oubli | `kami-soul/memoire.ts` : dépôt versionné isolé et testé ; `utils/memoire-kami.ts` : adaptateur appareil avec verrou. Intégré dans le panneau « Mon carnet » et les demandes locales du dialogue |
| Dialogue | Produire une réponse textuelle, son émotion et ses références d'offres | Le moteur local partagé joue un tour par `jouerTourLocal`. Le fournisseur avancé conserve sa validation des identifiants de fiches. |
| Voix | Lire le texte, sélectionner une voix autorisée, signaler son état | `parole-kami.ts`, `voix-kami.ts`, `useParoleKami.ts` ; le moteur local est interchangeable |
| Expressions | Traduire l'émotion et les événements réels en regard, sourcils et bouche | Boucle Canvas existante, mouvement réduit prioritaire, aucun moteur d'animation ajouté |
| Capacités | Rechercher, filtrer, ouvrir une fiche ; rendre un résultat vérifiable | Adaptateurs vers les fonctions emploi existantes. La personnalité ne modifie jamais leurs autorisations |

Le contrat implémenté dans `shared/kami-soul/tour-local.ts` renvoie le personnage, le texte affiché, l’émotion, l’événement, la recherche et les identifiants des fiches concernées. Une fiche conserve ses valeurs de contrat et de salaire publiées. Une identité fournit ses répliques sociales et sa réponse émotionnelle. Un test applique deux identités à la même recherche puis à un remerciement.

Le transport local `parlerTexteLocal` reçoit une direction vocale. Celle de Planète Kami conserve la voix française locale choisie et son rythme. Une autre identité peut exiger un choix explicite. Le transport garde le canal unique, les indices, les silences, les délais et les annulations. Le visage lit l’émotion, le début et les frontières de mots dans la boucle existante.

Les actions restent dans leurs composants propriétaires. Une fiche est ouverte par son identifiant présent dans le catalogue. Le carnet valide la provenance et la confirmation avant écriture. Les pouvoirs de la chambre nécessitent son accès habituel. L’historique du dialogue est borné à 80 bulles dans cet onglet. Le dialogue privé du carnet en est exclu.

## Identité relationnelle

- Gentille et curieuse, heureuse d'aider, vocabulaire simple et chaleureux. Le kawaii reste léger ; aucune obligation d'ajouter une exclamation ou un emoji à chaque phrase.
- Rassurante face à une recherche vide ou imparfaite ; joyeuse pour une piste exacte ou un remerciement ; curieuse pour une question, sans effacer un contexte rassurant.
- Pas de sarcasme, de jalousie, de chantage affectif ou de reproche après une absence. Pas de formule prétendant qu'elle attendait, pensait à la personne hors session, ou avait vécu un événement non enregistré.
- L'affection ne transforme pas une piste en offre certaine, un contrat inconnu en CDI, ni une compétence absente du CV en compétence acquise.
- Une émotion est un état de présentation. Elle n'est pas un souvenir ni une preuve de conscience ou d'autonomie.

Intégration actuelle : les compliments et découragements explicites sont reconnus sans effacer une recherche en cours. « Adorable » reste un thème de recherche lorsqu'il qualifie un univers, pas Kami. Une nouvelle offre produit une légère surprise uniquement à partir du marqueur de nouveauté existant. En mode écrit, le visage présente la nuance pendant 3,2 secondes sans mouvement de bouche ; pendant la voix, les événements la maintiennent. Timidité et compassion ne deviennent pas arbitrairement joyeuses sur une phrase interrogative.

## Mémoire dans Planète Kami

« Mon carnet » permet de choisir un des trois carnets sur cet appareil, saisir une préférence, relire la valeur et confirmer. Un nouveau choix du même type présente l'ancienne valeur avant remplacement. Chaque ligne indique son origine et son expiration. On peut exporter le JSON, oublier un élément ou vider le carnet. Une nouvelle fenêtre peut rouvrir le même carnet. Le fil de l'onglet et les réponses en cours changent avec le carnet sélectionné.

Par exemple, « Retiens que je cherche à Paris » propose une confirmation. « Quelle est ma ville préférée ? » relit la donnée conservée. « Storyboard avec mes préférences » applique la ville si la demande ne la précise pas déjà. « Oublie ma ville » présente la suppression. Après confirmation, une nouvelle demande de rappel relit un carnet vide pour cette clé. Ces tours et les résultats provenant du carnet restent hors du fil envoyé au raisonnement avancé. L'API de la planète ne consulte plus les notes privées de la chambre. La chambre conserve ses propres notes et actions.

Le dépôt utilise une clé distincte par profil et par personnage. Les carnets numérotés sont un cloisonnement fonctionnel dans un navigateur partagé. Ce ne sont pas des comptes authentifiés. La portée affichée est cet appareil. Les archives et le CV ne sont pas des sources de souvenirs.

| Couche | État actuel | Durée / origine |
| --- | --- | --- |
| Identité permanente | `IDENTITE_PLANETE`, version 1, valeurs du personnage | Configuration Git ; aucune identité personnelle de l'utilisateur |
| Conversation active | Fil existant en sessionStorage, limité à 80 bulles ; contexte avancé limité aux derniers échanges | Session du navigateur ; pas une mémoire définitive et pas un consentement de conservation |
| Préférences explicites | Réglages vocaux déjà conservés séparément ; carnet local : style de dialogue concis/détaillé | Dépôt : 180 jours, message utilisateur et confirmation visible liée au fait |
| Événements relationnels | Carnet local : fiche consultée, identifiant de l'offre et événement d'ouverture réussi | 30 jours, preuve de l'interface et confirmation ; jamais « candidature envoyée » déduite d'un clic |
| Informations professionnelles | Carnet local : ville ou contrat recherché | 90 jours, préférence déclarée et confirmée ; pas une nouvelle compétence ni une donnée du CV |
| Univers commun | Contrat `SouvenirUniversKami`, catalogue `UNIVERS_KAMI` vide | Futur contenu éditorial attribué à un chemin et une révision Git ; séparé des souvenirs personnels |

Le dépôt est borné à 100 souvenirs et 128 000 caractères sérialisés par profil opaque. Les catégories et champs sont une liste fermée. Pas de CV, pièce d'identité, santé, adresse privée, contact ou transcription complète accepté comme champ libre. Un extrait de provenance est limité à 160 caractères ; l'interface fait relire cet extrait avec la valeur à conserver. Une catégorie fermée ne remplace pas cette revue de minimisation.

### Contrat réellement disponible

`creerDepotMemoireKami({ profil, stockage, preuve, maintenant? })` expose :

- `lire()` : instantané versionné avec révision ; purge des expirés au prochain accès réussi.
- `confirmer({ fait, sourceId, confirmationId, extrait?, remplaceId? }, revisionAttendue)` : ajout ou correction explicitement désignée.
- `oublier(id, revisionAttendue)` et `toutOublier(revisionAttendue)` : retrait des contenus et de leur provenance.
- `exporter()` : JSON avec portée réelle (`session` ou `appareil`), provenance et durées.

Chaque appel retourne `{ ok: true, valeur, portee }` ou `{ ok: false, erreur }`. Un quota dépassé, une interdiction de stockage, un verrou absent ou une erreur de lecture ne deviennent jamais un succès temporaire présenté comme une sauvegarde.

Le port `preuve(id)` consulte le registre temporaire du carnet : message de l'utilisateur, événement d'ouverture réussi, choix effectué dans le formulaire, ou confirmation explicite du fait exact et de sa source. La réponse du modèle ne doit jamais pouvoir créer ces preuves. Le dépôt vérifie les identifiants, le profil, l'extrait exact, l'ordre chronologique, la concordance entre confirmation et fait et la fraîcheur de la confirmation (cinq minutes). Un message de Kami ne peut pas servir de source utilisateur. Cette provenance atteste le contexte enregistré dans l'application, pas la vérité externe d'une déclaration ni une signature inviolable contre la modification manuelle du stockage.

### Persistance et oubli

L'adaptateur appareil reçoit explicitement un stockage compatible localStorage et un gestionnaire de verrous compatible Web Locks. Lecture, contrôle de révision et écriture ont lieu sous le même verrou par profil. Une révision ancienne ou une préférence contradictoire est refusée ; la correction doit identifier la valeur remplacée. Aucune éviction silencieuse à la limite de capacité.

L’espace historique de Planète Kami est `kami-soul-memoire-v1:<profil>`. Les autres personnages ont un espace `kami-soul-memoire-v1:<personnage>:<profil>`. Les clés de voix, les offres, les candidatures et les données de Joanna ne sont jamais effacées ou réécrites par ce module. Le profil est un identifiant technique de séparation, **pas une authentification**. Aucune protection entre utilisateurs du même navigateur n'est revendiquée.

`creerStockageSessionKami()` reste explicitement de portée `session`. L'adaptateur appareil survit à une nouvelle instance grâce au stockage fourni ; cela ne garantit ni sauvegarde définitive, ni synchronisation entre appareils, ni conservation après effacement du navigateur. Aucun secours automatique de l'adaptateur appareil vers la session.

La lecture/export supprime les expirés du document ; sans nouvel accès, les octets restent présents jusqu'à cet accès ou l'effacement du navigateur. Une erreur d'écriture de purge est signalée et ne restitue pas les souvenirs comme valides. Correction et oubli retirent la valeur et son extrait sans archive cachée. Après un oubli, seules la révision, la date du dernier oubli et les métadonnées du dépôt restent pour rejeter un ancien onglet ou consentement. Les autres souvenirs encore voulus sont préservés. Aucun index dérivé n'existe dans ce prototype ; tout futur résumé ou index devra participer à l'oubli.

Un document inconnu, corrompu ou appartenant à un autre profil est refusé **sans être remplacé par du vide**. Pas d'import automatique ni de migration destructive.

### Validation et prochaines intégrations

28 tests de mémoire couvrent source absente/inventée/émise par Kami, autre profil, confirmation périmée ou divergente, événement échoué, relecture dans une autre instance de l'adaptateur appareil, concurrence, révision, contradiction/correction, expiration, export, oubli, quotas, verrous, document invalide, catégories interdites et capacité. Les adaptateurs de stockage et verrous sont simulés dans ces tests ; ce n'est pas une validation Web Locks sur iOS/Android.

Suite progressive :

1. Terminer l'écoute sur des appareils possédant une voix française locale, et la recette lecteur d'écran/mouvement réduit.
2. Étendre les catégories uniquement pour des usages confirmés. Le parcours actuel gère ville, contrat et détail de réponse. Le contrat de fiche consultée reste disponible sans enregistrement automatique.
3. Valider l'expérience sur des appareils physiques et avec lecteur d'écran.
4. Évaluer une synchronisation privée authentifiée côté serveur dans un lot distinct : profils, conflits, conservation, suppression, accès. Aucune nouvelle dépense n'est impliquée par ce socle.

## Capacités et validations

Les fonctions emploi existantes restent les exécuteurs. Les contrats de réponse et de résultat présentés plus haut sont une direction d'architecture, pas une nouvelle couche d'orchestration déjà installée. Ajouter des références de preuve à mesure des besoins, sans transférer les permissions à la personnalité et sans lancer une refonte générale. Un souvenir « fiche consultée » ne permet aucune candidature ni modification du site.

Aucune autonomie hors session, aucun service de voix distant payant, aucun déploiement et aucun Dark Kami dans cette phase. Les résultats sont des comportements observables, pas une mesure abstraite de conscience.
