# Proposition chiffrée de diversification du corpus Dark Kami (non exécutée — en attente jugement Bond & Nova5)

## 1. Constat chiffré actuel (source : `distillation/out/audit_corpus_rapport.json`)

- **`train.jsonl`** (`2 678` conversations / `4 963` tours assistant) :
  - `96,07 %` canon (`4 768` tours) vs `3,93 %` professeur (`195` tours, 0 tour sur `repos`/`pense`/`desolee`/`dort`/`valise`).
  - **`347` réponses assistant uniques** avec balise (`346` sans balise) → **taux de doublons = `93,01 %`**, moyenne `14,30` répétitions/réponse.
  - Côté canon : `4 768` tours produits à partir de seulement **`208` répliques uniques** (`13` humeurs × `16` phrases), soit **`22,92` répétitions/réplique** en moyenne (top gabarits : `36`, `34`, `34`, `33`, `33`, `32` occurrences).
- **`val.jsonl`** (`367` conversations / `710` tours assistant) :
  - **`694 / 710` tours assistant (`97,75 %`)** sont textuellement identiques à une réponse déjà présente dans `train.jsonl`.
  - Conséquence : la `val_loss` mesurerait une mémorisation quasi totale des 208 répliques au lieu d'une généralisation.
- **Bruit professeur contradictoire** : `195` tours dans `train` (`3,93 %`) et `50` tours dans `val` (`7,04 %`), dont des salutations (`Yo`, `Bonsoir`) et des tours sommeil (`Tu dors ?`) étiquetés `clin` par le professeur en contradiction directe avec `repos` et `dort` du canon et du jeu d'or.

---

## 2. Proposition de diversification (3 chantiers locaux, 0 CU Colab)

### Chantier A — Diversification réelle des réponses canoniques (zéro variante cosmétique)
- **Cible** : remplacer les `16` phrases fixes par humeur (`12` réponses + `4` suivis = `208` uniques) par au moins **`150` formulations originales par humeur** (`115` réponses principales + `35` suivis multi-tours de situations distinctes) = **`>= 1 950` réponses assistant uniques** (au lieu de `208`), avec des contextes métier, atelier, mémoire, émotions et réparties variés.
- **Plafond dur anti-perroquet dans `filter.ts`** : ajouter une contrainte exécutable `max_occurrences_reponse_train = 2` (au lieu d'aucun plafond aujourd'hui, où une phrase apparaît jusqu'à `36` fois !).
- **Mesure avant / après obligatoire** via `audit_corpus.ts` :
  - Réponses uniques dans `train` : `347` → **`>= 1 700`** ;
  - Taux de doublons assistant dans `train` : `93,01 %` → **`<= 50 %`** (moyenne `<= 2,0` répétitions/réponse) ;
  - Max occurrences d'une même réponse dans `train` : `36` → **`<= 2`**.

### Chantier B — Validation (`val.jsonl`) strictement disjointe sur le texte assistant (`0 %` doublon train/val)
- **Mécanisme** : partitionner **en amont** chaque banque canonique (et chaque fil professeur) en `pool_train` (`85 %`, ex. `128` réponses uniques/humeur) et `pool_val` (`15 %`, ex. `22` réponses uniques/humeur), **avant** l'assemblage des conversations.
- **Garde-fou exécutable dans `filter.ts`** : échec bloquant si `tours_assistant_val_identiques_a_train > 0`.
- **Mesure avant / après** :
  - Recouvrement textuel assistant `val` ∩ `train` : **`97,75 %` (`694/710`)** → **`0,00 %` (`0` tour)** ;
  - `0` chevauchement `conversation_id`, `0` chevauchement questions avec le jeu d'or gelé, `0` fuite Joanna/secrets.

### Chantier C — Nettoyage du bruit professeur contradictoire (`3,93 %` train / `7,04 %` val)
- **Option P1 (recommandée)** : filtrer dans `generate.ts` / `filter.ts` les tours professeur dont l'intention tombe sur une des 5 humeurs absentes (`repos`, `pense`, `desolee`, `dort`, `valise`) ou sur une contradiction connue (salutations/sommeil renvoyés en `clin`), et ne garder de la voie professeur que les échanges structurés **cohérents avec `definitions_humeurs_dark_kami.md`** (offres réelles trouvées `clin`, Crayon CV / analyse factuelle `jauge`, Porte Interdite `porte`, compliments `rose`, jalousie `vexe`, téléportation `teleporte`, empathie `douce`).
- **Option P2 (alternative si gel rapide souhaité)** : isoler la voie professeur à `0` tour contradictoire ou documenter par écrit le résidu exact (`<= 1 %`) avec sa liste d'IDs. **Recommandation : P1**, pour ne jamais apprendre `[humeur:clin]` sur `"Yo"` ou `"Tu dors ?"`.

---

## 3. Arbitrage quotas & budget Colab T4 (SmolLM2-135M-Instruct uniquement, plafond dur 3 CU)

| Option | Quotas train proposés | Réponses uniques train (cible) | `val` disjointe (tours / doublons vs train) | Steps estimés (3 epochs, bs=16) | Coût T4 estimé (marge 1,5x) | Marge sous plafond 3 CU |
|---|---|---:|---|---:|---:|---:|
| **État actuel (NO-GO)** | `min 300 / max 560` (`4 963` tours) | `347` (`93,01 %` doublons) | `710` tours / **`97,75 %`** doublons | `504` | `2,631 CU` | `0,369 CU` |
| **Option 1 (Recommandée)** | `min 220 / max 310` (~`3 400` tours, ~`1 900` convs) | `>= 1 700` (`<= 50 %` doublons, max `2×`/phrase) | ~`460` tours / **`0,00 %`** doublons | ~`360` | **~`1,95 CU`** (~`60 min`) | **`+1,05 CU`** |
| **Option 2 (Volume plein)** | `min 300 / max 420` (~`4 550` tours, ~`2 500` convs) | `>= 2 250` (`<= 50 %` doublons, max `2×`/phrase) | ~`600` tours / **`0,00 %`** doublons | ~`471` | **~`2,48 CU`** (~`76 min`) | **`+0,52 CU`** |

## 4. Coût en temps d'exécution locale (avant tout Colab)

- **Chantier A** (rédaction & contrôle anti-cosmétique des `1 950` à `2 250` formulations sur 13 humeurs + test d'unicité lexicale) : **~2 h** (Option 1) à **~2 h 45** (Option 2).
- **Chantiers B + C** (split disjoint train/val en amont + filtre anti-contradiction professeur + garde-fous `filter.ts` + régénération `audit_corpus.ts` + `train.py --dry-run`) : **~45 min**.
- **Coût Colab de préparation** : **`0,000 CU`** (100 % local).
- **Statut** : **NON EXÉCUTÉ** dans ce round, en attente du feu vert explicite de Bond et Nova5 sur le choix Option 1 vs Option 2 et Option P1 vs P2.
