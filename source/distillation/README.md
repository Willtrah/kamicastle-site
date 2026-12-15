# Distillation & Inférence Locale Dark Kami (`source/distillation/`)

Pipeline reproductible, 100 % local ou gratuit, pour donner vie à **Dark Kami** sans aucune API payante, sans fuite de données personnelles de Joanna et sans candidature automatique.

## 1. Convention unique (chemins & répertoire de travail)

- **Emplacement unique** : `source/distillation/`
- **Répertoire de travail unique (`cwd`)** : `source/` (partout pareil : `noyau-emit`, `generate`, `filter`, `test_train_mask`, `train`, `export_onnx`, `eval_gold`, `mesurer_mobile`).
- **Configuration partagée unique** : `source/distillation/config.json`.
- **Modèle de base par défaut** : `Qwen/Qwen2.5-0.5B-Instruct` (option mobile légère : `HuggingFaceTB/SmolLM2-135M-Instruct` via `--base-model`).

## 2. Ordre canonique des commandes (depuis `cwd = source/`)

### Étape A — Noyau canonique unique (`construireNoyau()`)
```bash
npm run distill:noyau
# équiv. : npx tsx distillation/noyau-emit.ts
```
Produit `distillation/out/noyau.txt` et `distillation/out/noyau.meta.json` (SHA-256 croisé entre Node `crypto` et `hashNoyauBase()` TypeScript pur). Jamais recopié à la main.

### Étape B — Génération du corpus & jeu d'or (~200 tours) avec import réel du professeur sous `tsx`
```bash
npm run distill:generate
# équiv. : npx tsx --import ./distillation/register-profil-synthetique.mjs distillation/generate.ts
```
- Le hook ESM `loader-profil-synthetique.mjs` résout `@profil/joanna_profil.yaml` vers le profil 100 % synthétique **Camille Atelier** sans jamais lire `profil/joanna_profil.yaml`.
- Utilise le catalogue synthétique complet **24 / 24** (`catalogue-synthetique.ts`), validé par `offresFichierSchema`, `origine: "exemple"` assumée et `sources` non vides (`example.invalid`).
- Émet `distillation/out/raw_corpus.jsonl`, `distillation/out/gold_200.jsonl` (208 tours depuis `jeuOrComplet()`), et `distillation/out/generate_stats.json`.

### Étape C — Filtrage, anti-fuite vie privée, quotas cohérents & split par conversation
```bash
npm run distill:filter
# équiv. : npx tsx distillation/filter.ts
```
- Vérifie que le plafond `13 × max_par_humeur` (`7 280`) est `>= min_tours_train` (`4 500`).
- Rejette toute fuite Joanna, tout secret, toute URL/email réel, tout chevauchement avec le jeu d'or et tout doublon.
- Effectue un split strict par `conversation_id` (`0` chevauchement entre `train.jsonl` et `val.jsonl`).
- Produit `distillation/out/train.jsonl`, `distillation/out/val.jsonl` et `distillation/out/filter_report.json`.

### Étape D — Preuve du masque `system + user` (-100) et calcul du coût Colab avant toute unité brûlée
```bash
python3 -m pip install -r distillation/requirements-train.txt
python3 distillation/test_train_mask.py
python3 distillation/train.py --dry-run
```
- `test_train_mask.py` prouve `0` token `system`/`user` appris sur mono-tour, 2 tours et 3+ tours réels.
- `train.py --dry-run` calcule le coût Colab exact sur les tokens réels (`distillation/out/cost_estimate.json`) **avec 0 unité brûlée**.

### Étape E — Preuve locale CPU + reprise checkpoint (`--resume`)
```bash
python3 distillation/train.py --smoke-cpu-steps 2 --output-dir distillation/out/models/smoke
python3 distillation/train.py --smoke-cpu-steps 4 --output-dir distillation/out/models/smoke --resume
```

### Étape F — Entraînement complet Colab T4/L4 (uniquement sur feu vert explicite de Nova5, plafond <= 20 CU)
```bash
python3 distillation/train.py --confirm-budget --output-dir distillation/out/models/dark-kami-lora
```
Bloqué sans `--confirm-budget` et bloqué automatiquement si l'estimation dépasse `20` unités Colab.

### Étape G — Fusion LoRA + Export ONNX `q4f16` + external data + preuve ORT
```bash
python3 distillation/export_onnx.py \
  --adapter distillation/out/models/smoke/adapter \
  --output-dir client/public/modeles/dark-kami-q4f16 \
  --training-mode smoke-cpu
```
Quantifie directement toutes les projections linéaires en `MatMulNBits` 4-bit depuis le graphe FP32 propre et convertit `model.embed_tokens.weight` en `float16` (+ un `Cast` FP16→FP32 après `Gather` et après `Transpose` lié pour `lm_head`), évitant les NaN FP16 de Qwen2.5 tout en produisant `onnx/model_q4f16.onnx`, `onnx/model_q4f16.onnx_data` et `manifest.json` (incluant `noyau_sha256`, tailles exactes et preuve de forward pass ORT `finite: true`).

### Étape H — Préparation WASM locale, évaluation Gold et banc mobile Avant/Après
```bash
npm run distill:prepare-wasm
npx tsx --import ./distillation/register-profil-synthetique.mjs distillation/eval_gold.ts
npm run build
node distillation/mesurer_mobile.mjs
```

## 3. Garde-fous non négociables

- **Zéro donnée Joanna** dans `train.jsonl`, `val.jsonl`, `gold_200.jsonl`, Colab ou l'adaptateur.
- **Zéro API payante**, **zéro sortie réseau externe** du moteur navigateur (`allowRemoteModels = false`, WASM servi localement).
- **Secours jamais silencieux** : `dark-kami-llm.ts` vérifie `manifest.json`, `noyau_sha256` et les deux fichiers ONNX ; tout échec ou sortie hors format `[humeur:…]` affiche explicitement la cause du repli dans `DarkKamiScene.tsx`.
- **Aucune candidature automatique** : le site ne postule jamais à la place de Joanna.
- **Poids binaires exclus de Git** : `*.onnx`, `*.onnx_data`, `distillation/out/models/`, `client/public/modeles/` et `client/public/ort-wasm/` sont dans `source/.gitignore`.
