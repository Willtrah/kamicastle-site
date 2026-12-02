# Genesis · Table de montage

Genesis permet de choisir ce qu’on assemble, puis de transmettre ce choix avec les essais qui pourraient le contredire. Il fonctionne en ligne de commande sans moteur graphique. Le fichier `livraison/Table_Genesis.html` propose la même épreuve sur téléphone, hors ligne. Il suffit de télécharger le fichier et de l’ouvrir dans le navigateur.

## L’épreuve du château

La branche `claude/beta-fable` porte un nouveau dessin du Château de papier. La branche `codex/beta-medias-20261112` conserve le dessin de leur ancêtre commun et ajoute un catalogue de production. Les deux couples composant / CSS ont le même chemin dans Git. Reprendre un seul fichier par son nom suffit à faire perdre son habillage au château.

| Source observée | Révision | Rôle dans l’épreuve |
| --- | --- | --- |
| Ancêtre commun | `21a93c4a442c6a3ef97885be1651a1e87b7d70b3` | Origine du dessin conservé côté Médias |
| Fable | `e08cd0db69492787fdc348d9375f0a8cda7e4217` | Composant et style qui ciblent `.chateau-papier` |
| Médias | `8a0fd18db6a978d29234e21ab9d56c908d85a1ae` | Composant et style qui ciblent `.chateau-papier-plateau`, catalogue versionné |

L’adaptateur `ancrage-css/1` lit la syntaxe TSX et CSS. Il cherche la classe racine littérale du composant et une classe directement ciblée dans le dernier élément d’un sélecteur. Une classe d’ancêtre ou la classe d’une négation ne valide pas le raccord. Une racine dynamique rend le résultat inconnu. Ce contrat étroit laisse les autres propriétés visuelles et la navigation à leurs propres vérifications.

Le lecteur applique les deux feuilles réelles à des calques SVG statiques issus des composants. Il affiche le nombre de règles de premier niveau qui correspondent effectivement à la racine et la couleur calculée d’un morceau du socle. Les fonctions TSX des contributeurs et les animations de porte restent inactives dans cette épreuve.

## Rejouer et se passer un choix

Depuis `source/genesis`, utiliser Node 22 ou plus récent.

```sh
npm ci --ignore-scripts
node atelier.mjs rejouer /tmp/genesis-atelier-a
node atelier.mjs importer /tmp/genesis-atelier-b livraison/Passation_Genesis.json
node atelier.mjs journal /tmp/genesis-atelier-b
```

Le fichier livré réunit sept objets. Deux éditions, quatre épreuves et une collection. La collection conserve deux raccords utilisables, leurs deux croisements écartés et la référence au catalogue Médias. Le catalogue déclare 29 entrées d’inventaire et 45 entrées de suivi. Cette lecture porte sur le manifeste Git. La disponibilité des médias externes reste inconnue.

Pour produire sa propre passation sur téléphone, choisir le dessin et le style, puis **Garder ce raccord**. Changer les deux sélecteurs pour retenir la seconde édition. **Exporter mes choix** fabrique un JSON que la commande `importer` sait vérifier. Sur ordinateur, `rejouer` affiche les identifiants utilisables ci-dessous.

| Commande après `node atelier.mjs` | Effet observable |
| --- | --- |
| `observer COFFRE DEPOT REVISION [EDITION_PARENTE]` | Relit les blobs d’un commit Git complet et garde le TSX et le CSS dans le coffre de cette machine |
| `brouillon COFFRE DEPOT [EDITION_PARENTE]` | Lit deux fois les fichiers autorisés du répertoire de travail et vérifie que HEAD et leurs octets sont restés stables pendant les lectures |
| `proposer COFFRE EDITION dessin enrichir` | Enregistre une intention sur une base identifiée. Les rôles acceptés sont dessin, style et catalogue. Les intentions sont adapter, enrichir et remplacer |
| `comparer COFFRE EDITION_A EDITION_B` | Affiche les empreintes des fragments communs ou différents. Une valeur nulle indique qu’aucun catalogue n’a été fourni à cette lecture |
| `eprouver COFFRE EDITION_DESSIN EDITION_STYLE` | Exécute le contrat et conserve son témoin |
| `conserver COFFRE ESSAI_1 ESSAI_2 --catalogue EDITION_MEDIA` | Conserve les variantes choisies ainsi que leurs combinaisons croisées. Le catalogue est facultatif |
| `exporter COFFRE CHOIX.json OBJET [AUTRE_OBJET]` | Écrit un nouveau fichier contenant les objets sélectionnés et leurs origines accessibles |
| `importer AUTRE_COFFRE CHOIX.json` | Contrôle les empreintes, la structure et les références, puis recalcule les verdicts avant la première écriture |
| `verifier COFFRE EDITION DEPOT` | Reconstitue une observation reçue à partir des fichiers du commit présents dans le clone |
| `restituer COFFRE EDITION NOUVEAU_DOSSIER` | Restitue à l’identique le TSX et la feuille conservés localement dans un nouveau dossier |
| `lister COFFRE` ou `lire COFFRE OBJET` | Consulte les objets et leurs dépendances |
| `journal COFFRE` | Relit les 40 dernières invocations consignées sur cette machine. Chaque reçu indique le résultat et les horodatages du processus |

Pour une future édition, conserver les chemins autorisés de l’adaptateur, observer le nouveau commit ou le brouillon, puis éprouver son dessin avec la matière d’une édition précédente. Le paramètre parent facultatif enregistre une filiation **déclarée**. Une épreuve incompatible reste consultable. Plusieurs contributeurs peuvent ajouter des objets au même coffre sur un système de fichiers local qui accepte les liens durs. Une empreinte déterministe désigne chaque document. Il n’existe aucune tête partagée à remplacer. L’écriture publie le fichier complet en une seule opération.

## Attribuer une intervention

`cle COFFRE` crée une clé Ed25519 locale. `signer COFFRE OBJET` produit une attestation que l’on peut exporter. `controler COFFRE ATTESTATION EMPREINTE_ATTENDUE` vérifie la signature et la clé attendue. Chaque atelier choisit les clés qu’il reconnaît. Une identité humaine ou un modèle doivent être rattachés à cette clé par un canal de confiance distinct. Les branches Fable et Médias fournissent deux provenances Git. Leurs noms ne suffisent pas à attribuer chaque ligne.

Les clés privées, les fichiers source et le journal local restent hors des paquets de passation. Une édition importée est une observation reçue. La commande `verifier` peut ensuite en contrôler l’origine dans Git. Les signatures sont facultatives et n’accordent aucun droit de fusion, de déploiement, de publication ou d’écriture sur la branche d’un autre.

## Continuité et limites

Le coffre persiste jusqu’à sa suppression par son propriétaire. L’export conserve le graphe technique, les témoins et les éventuelles attestations. Pour récupérer les octets d’un brouillon non publié après perte du disque, le propriétaire doit avoir sauvegardé son coffre local. Le journal distingue les invocations locales des objets reçus, qui peuvent être importés à plusieurs reprises. Le moteur ne contacte ni agent, ni forge, ni fournisseur d’IA.

L’adaptateur actuel connaît deux fichiers d’œuvre et la projection numérique facultative du catalogue. Les instantanés des personnages et les données privées du site restent sur leurs branches. Pour étendre le système à un autre domaine, ajouter son lecteur, définir un contrat versionné et un témoin falsifiable, puis instruire le validateur des paquets. Une observation existante conserve la signification de son contrat.

## Recette reproductible

```sh
node --test atelier.test.mjs passation.test.mjs
node atelier.mjs verifier-exemples /tmp/genesis-verification /chemin/du/clone
node livrer.mjs --git /chemin/du/clone /tmp/genesis-livraison
node recette-navigateur.mjs /tmp/genesis-livraison/Table_Genesis.html
```

Les deux commits BÊTA doivent être présents dans le clone pour les lectures Git. La recette Chrome ouvre le fichier local hors ligne, mesure trois assemblages, télécharge la sélection et la réimporte dans un coffre neuf. L’option d’environnement `GENESIS_CHROMIUM` permet d’utiliser un exécutable Chromium installé. Le workflow `genesis.yml` lit les deux révisions et reproduit les livrables octet par octet.

La projection portable ne contient aucune conversation, clé privée, référence de tâche tierce, adresse de contact ou référence privée de téléchargement de média. La clé de la collection de référence est `b4d1aba9b54b363803818586e1043bdf7b4c343c8eac644b2f4a7599a9b398fb`.
