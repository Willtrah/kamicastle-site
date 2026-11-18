# KAMI SOUL ENGINE — architecture préparatoire

17 novembre 2026 · branche `feat/planete-kami-voix-vivante-phase1` · PR #99.

**Statut au 18 novembre : première intégration légère, pas un moteur déployé.** Le module `shared/kami-soul/personnalite.ts` fournit l'identité permanente et les émotions contextuelles au dialogue et au visage ; la prosodie consomme la même émotion. Aucune mémoire relationnelle longue durée n'est encore activée, aucun fournisseur ajouté, aucune migration des conversations effectuée. Dark Kami reste hors de cette branche.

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
| Mémoire | Préférences confirmées, provenance, révision, oubli | Aujourd'hui : préférences vocales locales et fil en sessionStorage. Futur dépôt indépendant, désactivé jusqu'à sa recette |
| Dialogue | Produire une réponse textuelle, son émotion et ses références d'offres | Moteur local et raisonnement avancé existants ; aucun remplacement général prévu |
| Voix | Lire le texte, sélectionner une voix autorisée, signaler son état | `parole-kami.ts`, `voix-kami.ts`, `useParoleKami.ts` ; le moteur local est interchangeable |
| Expressions | Traduire l'émotion et les événements réels en regard, sourcils et bouche | Boucle Canvas existante, mouvement réduit prioritaire, aucun moteur d'animation ajouté |
| Capacités | Rechercher, filtrer, ouvrir une fiche ; rendre un résultat vérifiable | Adaptateurs vers les fonctions emploi existantes. La personnalité ne modifie jamais leurs autorisations |

Une réponse future transporte `{ id, texte, emotion, referencesOffres, referencesSouvenirs }`. La voix consomme `texte` sans le réécrire. Ses événements portent `{ reponseId, etat, index, emotion, raison? }`. Les callbacks d'un autre `reponseId` sont ignorés. La phase actuelle applique déjà l'équivalent par propriétaire de session et AbortController ; aucune réécriture générale n'est nécessaire pour préparer ces interfaces.

Les capacités renvoient `{ actionId, etat: 'reussi' | 'echoue' | 'annule', preuve }`. « J'ai ouvert la fiche » exige un résultat de navigation ; « je peux t'aider à la regarder » n'en exige pas. Une tâche proposée ne devient jamais une tâche accomplie dans le dialogue.

## Identité relationnelle

- Gentille et curieuse, heureuse d'aider, vocabulaire simple et chaleureux. Le kawaii reste léger ; aucune obligation d'ajouter une exclamation ou un emoji à chaque phrase.
- Rassurante face à une recherche vide ou imparfaite ; joyeuse pour une piste exacte ou un remerciement ; curieuse pour une question, sans effacer un contexte rassurant.
- Pas de sarcasme, de jalousie, de chantage affectif ou de reproche après une absence. Pas de formule prétendant qu'elle attendait, pensait à la personne hors session, ou avait vécu un événement non enregistré.
- L'affection ne transforme pas une piste en offre certaine, un contrat inconnu en CDI, ni une compétence absente du CV en compétence acquise.
- Une émotion est un état de présentation. Elle n'est pas un souvenir ni une preuve de conscience ou d'autonomie.

Intégration actuelle : les compliments et découragements explicites sont reconnus sans effacer une recherche en cours. « Adorable » reste un thème de recherche lorsqu'il qualifie un univers, pas Kami. Une nouvelle offre produit une légère surprise uniquement à partir du marqueur de nouveauté existant. En mode écrit, le visage présente la nuance pendant 3,2 secondes sans mouvement de bouche ; pendant la voix, les événements la maintiennent. Timidité et compassion ne deviennent pas arbitrairement joyeuses sur une phrase interrogative.

## Mémoire relationnelle : proposition version 1

La mémoire doit commencer **vide**. Aucun prénom, lien affectif, date de rencontre ou préférence n'est déduit des archives d'autres personnages ou du profil propriétaire. Le fil actuel reste une conversation de session, pas une preuve suffisante pour une nouvelle mémoire permanente.

Contrat proposé, non encore branché au produit :

```ts
type SouvenirKami = {
  version: 1;
  id: string;
  personnage: 'planete-kami';
  profilLocal: string;
  categorie: 'adresse-preferee' | 'preference-dialogue' | 'preference-recherche';
  valeur: string;
  source: { messageId: string; auteur: 'utilisateur'; extraitExact: string };
  consentement: { messageId: string; confirmeLe: string };
  creeLe: string;
  modifieLe: string;
  expireLe?: string;
  remplace?: string;
};

interface DepotMemoireKami {
  lire(profilLocal: string): Promise<SouvenirKami[]>;
  confirmer(souvenir: SouvenirKami, revisionAttendue: number): Promise<void>;
  corriger(id: string, remplacement: SouvenirKami, revisionAttendue: number): Promise<void>;
  oublier(id: string, revisionAttendue: number): Promise<void>;
  exporter(profilLocal: string): Promise<string>;
}
```

### Acquisition, lecture et correction

1. L'utilisateur demande explicitement de retenir une préférence, ou confirme une proposition visible. Un texte généré par Kami n'est pas une source utilisateur. Les déductions ne sont jamais enregistrées comme faits.
2. La source et le consentement doivent pointer vers des messages effectivement présents et correspondre au profil local. L'extrait exact permet la revue ; il ne vaut pas vérification du monde extérieur.
3. Le dépôt valide version, limites de taille, catégorie, provenance et révision. Une écriture échouée ne reçoit pas « je m'en souviendrai » : Kami indique que la préférence n'a pas été conservée.
4. Avant une réponse, récupérer les souvenirs confirmés, non expirés, du bon profil et pertinents pour la demande. La récupération fournit les identifiants utilisés avec la réponse.
5. En cas de contradiction, demander quelle préférence garder. Une correction explicite remplace l'ancienne ; les anciennes variantes ne réapparaissent pas après export/import ou résumé.
6. Permettre de voir, corriger, exporter et oublier chaque souvenir. L'oubli retire aussi ses références des résumés et index dérivés. « Tout oublier » ne conserve pas une copie cachée.

Ne pas mémoriser les résultats d'emploi comme faits durables : annonces, contrats et disponibilités changent. Les préférences de recherche peuvent être retenues ; les annonces doivent venir de la source emploi actuelle. Pas de CV, pièce d'identité, donnée de santé ou message privé importé automatiquement dans ce module.

### Persistance à choisir au moment de l'implémentation

Premier adaptateur recommandé pour le prototype : stockage local versionné, borné, exportable, sans compte et sans service payant. Prévoir l'échec de stockage et le mode session. Il ne doit jamais promettre une conservation sur un autre appareil ou après effacement du navigateur. IndexedDB pourra être retenu si le volume dépasse les préférences actuelles ; aucune base vectorielle ou dépendance lourde n'est nécessaire au premier lot.

Une éventuelle synchronisation serveur nécessitera un profil authentifié, une portée privée, une stratégie de conflit et de suppression ainsi qu'une revue dédiée. Ne pas envoyer automatiquement la mémoire au fournisseur de raisonnement existant : ne transmettre que les éléments autorisés et utiles, lorsque cette fonction sera explicitement introduite.

## Stabilisation avant extension

Ordre de passage :

1. Valider la voix disponible sur de vrais appareils : texte exact, timbre, débit, coupure, reprise, visibilité et panne. Conserver la matrice de recette dans `PLANETE_KAMI_PHASE2.md`.
2. Confirmer le comportement mobile, le clavier, le lecteur d'écran et le mouvement réduit. L'absence de voix doit laisser toutes les fonctions emploi utilisables.
3. Ajouter le dépôt de mémoire dans un lot autonome, avec interface de consentement et d'oubli. Tests essentiels : source absente refusée, autre profil exclu, contradiction, redémarrage, quota, export et oubli complet.
4. Introduire les contrats de réponse et de capacité à mesure des besoins. Vérifier qu'aucun changement de personnalité ne donne une permission supplémentaire.

Pas de refonte générale, d'autonomie hors session, de voix distante payante ni de Dark Kami dans cette phase. Les critères sont des comportements observables, pas un pourcentage abstrait de « conscience » ou de « vie ».
