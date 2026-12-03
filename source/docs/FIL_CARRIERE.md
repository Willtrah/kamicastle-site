# Fil de carrière · contrat v1

Depuis la fiche, valider le brief en lecture seule. La session naît au clic « Commencer ». Dans l’atelier, retrouver la session par son identifiant ou en chercher une par offre. L’exercice reste lisible depuis sa copie locale si l’annonce expire.

~~~ts
import { briefV1Schema } from '@shared/renaissance/brief';
import fictif from '@shared/renaissance/brief-fictif.json';
import { creerStockageSessions } from '@/renaissance/session-store';

const fil = creerStockageSessions(); // Partager cette instance entre les deux écrans.
const brief = briefV1Schema.parse(fictif); // Afficher « Exercice fictif ».
const commencer = () => {
  const s = fil.creer(crypto.randomUUID(), brief);
  return fil.reprendre(s.id, s.revision);
};
const retrouverApresRechargement = (id: string) => fil.retrouver(id);
~~~

Transmettre seulement l’identifiant de session au parcours. Lire l’outil dans la copie validée pour choisir la Table lumineuse ou Pose clé. La fonction **lienOffre(brief: BriefV1): string** fournit le retour vers la fiche. Si l’offre ne figure plus au catalogue, l’atelier conserve l’exercice et peut proposer le retour à la liste.

Sur une fiche réelle, composer `briefV1Schema.parse({ ...presetRelu, offreId: offre.id })`. Le preset fournit son propre titre d’exercice, son objectif, ses identifiants d’étapes et sa provenance. Pour Écho Studio, attribuer ces identifiants dans le preset avant sa traduction ou sa réorganisation. Le catalogue reste propriétaire du texte de l’annonce.

## Données acceptées

Le schéma strict et le type **BriefV1** se trouvent dans **shared/renaissance/brief.ts**. Version 1, identifiants du brief et de l’offre, titre et objectif pédagogiques, outil **table** ou **pose-cle**, une à 24 étapes avec des identifiants uniques. Conserver les identifiants du preset lors d’une correction de libellé ou d’un changement d’ordre. **studio** (libellé collectif public) et **dureeMinutes** sont facultatifs.

La provenance porte une date civile ISO. Son type vaut **offre**, **deduction**, **preset-pedagogique** (avec **presetVersion**, entier positif) ou **source-verifiee** (avec **sourceRef**, identifiant de la source dans le registre éditorial). Le producteur fournit du texte pédagogique relu. Écarter les noms de personnes, adresses et citations de l’annonce dès la composition. Le schéma refuse les champs supplémentaires et les formes courantes de contact, liens ou chemins. Un nom propre dans une phrase demande une vérification éditoriale.

## Signatures du stockage

**creerStockageSessions(stockage?: StockageFil): StockageSessions**. Le stockage facultatif expose **length**, **key**, **getItem** et **setItem**. L’import et la construction du store ne lisent ni n’écrivent le navigateur.

| Méthode | Résultat |
| --- | --- |
| `creer(id: string, brief: unknown): SessionV1` | Création explicite, brouillon à révision 0. Un identifiant déjà utilisé est refusé. |
| `retrouver(id: string): SessionV1 \| null` | Copie persistée validée, ou null si la clé est absente. |
| `lister(offreId?: string): readonly SessionV1[]` | Sessions persistées, archives incluses, de la dernière modification à la plus ancienne. |
| `reprendre(id: string, revision: number): SessionV1` | Démarre un brouillon. Relire une session en cours conserve sa révision. |
| `cocher(id: string, revision: number, etapeId: string, coche: boolean): SessionV1` | Coche ou décoche une étape connue de la session en cours. |
| `terminer(id: string, revision: number): SessionV1` | Exige que chaque étape soit cochée. |
| `rouvrir(id: string, revision: number): SessionV1` | Rouvre explicitement un exercice terminé. |
| `archiver(id: string, revision: number): SessionV1` | Conserve la copie et ferme les modifications. |
| `associer(id: string, revision: number, choix: ChoixProjet): SessionV1` | Choix explicite **{ confirme: true, projetRef: string }** avec UUID v4 opaque du projet choisi. |
| `copieLocale(id: string): SessionV1 \| null` | Proposition en attente ou dernier état valide de cette instance. |
| `reessayer(id: string): SessionV1` | Retente l’écriture en attente après relecture de sa révision de base. |
| `abandonnerAttente(id: string): boolean` | Oublie explicitement la proposition en mémoire. |

**SessionV1** conserve le brief figé en profondeur, les identifiants d’étapes cochées, l’état, la révision, la date de modification et la référence facultative au projet. « Terminé » indique que les étapes ont été cochées. Chaque outil reste responsable des commandes qui ouvrent, créent ou remplacent un dessin. La Table actuelle n’expose aucun identifiant de projet pérenne. Montrer l’association seulement si le parcours dispose déjà d’une référence stable pour le projet choisi.

## Reprise après une erreur

Chaque clé a la forme **kami-fil-carriere-v1:&lt;id&gt;**. Le store relit cette clé avant chaque modification. Une révision dépassée produit une **ErreurSession** de code **revision-obsolete**. Relire la session et laisser la personne choisir la suite. Deux onglets peuvent encore lire la même révision avant leurs écritures respectives. Web Storage ne fournit pas de transaction entre cette lecture et cette écriture.

Une lecture impossible ou une valeur illisible bloque l’écriture et laisse les octets en place. Un échec de sauvegarde produit **ecriture-impossible**. Garder la même instance, afficher la proposition renvoyée par **copieLocale(id)** et proposer de réessayer ou de l’exporter explicitement avant de quitter. Une relecture du disque conserve cette proposition en mémoire. Si une autre révision a été enregistrée, le nouvel essai échoue. Après choix explicite, **abandonnerAttente(id)** permet de repartir de la version persistée. Seule une sauvegarde réussie survit à la fermeture de l’onglet.
