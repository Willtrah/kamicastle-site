#!/usr/bin/env python3
"""
Entraînement LoRA de Dark Kami avec :
- Modèle unique autorisé pour ce round : `HuggingFaceTB/SmolLM2-135M-Instruct` (Qwen interdit) ;
- Runtime unique autorisé : GPU `T4` uniquement (L4/A100/H100/TPU refusés) ;
- Plafond dur : `3.0` unités Colab tout compris (vérifié dès `--dry-run` et avant tout run) ;
- Masque réel system + user + en-têtes assistant (-100) vérifié sur multi-tours ;
- Vérification SHA-256 de `distillation/out/noyau.txt` contre `noyau.meta.json` ;
- Cohérence stricte des quotas (`min_tours_train`) et split par `conversation_id` ;
- Reprise propre depuis le dernier checkpoint (`--resume-from-checkpoint` ou auto-détection) ;
- Mode `--smoke-cpu-steps N` pour prouver l'entraînement réel et la reprise sur CPU local.

Commandes canoniques (cwd = `source/`) :
  # 1. Audit sec + garde-fous SmolLM2/T4/<=3 CU + coût Colab exact (0 unité brûlée) :
  python3 distillation/train.py --dry-run

  # 2. Preuve d'entraînement + reprise checkpoint sur CPU local :
  python3 distillation/train.py --smoke-cpu-steps 2 --output-dir distillation/out/models/smoke
  python3 distillation/train.py --smoke-cpu-steps 4 --output-dir distillation/out/models/smoke --resume

  # 3. Run complet Colab T4 (uniquement après « GO COLAB 3 CU » de Nova5) :
  python3 distillation/train.py --confirm-budget --runtime T4 --output-dir distillation/out/models/dark-kami-lora
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import time
from pathlib import Path
from typing import Any

DISTILL_DIR = Path(__file__).resolve().parent
OUT_DIR = DISTILL_DIR / "out"
CONFIG_PATH = DISTILL_DIR / "config.json"

MODELE_UNIQUE_AUTORISE = "HuggingFaceTB/SmolLM2-135M-Instruct"
RUNTIME_UNIQUE_AUTORISE = "T4"
PLAFOND_DUR_CU = 3.0


def load_config(config_path: Path = CONFIG_PATH) -> dict[str, Any]:
    with config_path.open("r", encoding="utf-8") as f:
        return json.load(f)


def validate_round_policy(cfg: dict[str, Any], base_model: str, runtime: str) -> None:
    """
    Garde-fou exécutable bloquant dès `--dry-run` :
    - Refuse tout modèle différent de `HuggingFaceTB/SmolLM2-135M-Instruct` (ex. Qwen interdit) ;
    - Refuse tout runtime différent de `T4` (L4/A100/H100/TPU interdits) ;
    - Refuse toute configuration dont `plafond_unites_colab` dépasse 3.0 CU.
    """
    autorise_cfg = cfg.get("modele_autorise_round", MODELE_UNIQUE_AUTORISE)
    if base_model != MODELE_UNIQUE_AUTORISE or autorise_cfg != MODELE_UNIQUE_AUTORISE:
        raise SystemExit(
            f"REFUS GARDE-FOU MODÈLE : seul `{MODELE_UNIQUE_AUTORISE}` est autorisé dans ce round "
            f"(reçu: `{base_model}`). Qwen et tout second modèle sont interdits."
        )

    runtime_norm = runtime.strip().upper()
    runtimes_cfg = [str(r).strip().upper() for r in cfg.get("entrainement", {}).get("runtimes_autorises", [RUNTIME_UNIQUE_AUTORISE])]
    if runtime_norm != RUNTIME_UNIQUE_AUTORISE or runtimes_cfg != [RUNTIME_UNIQUE_AUTORISE]:
        raise SystemExit(
            f"REFUS GARDE-FOU RUNTIME : seul GPU `{RUNTIME_UNIQUE_AUTORISE}` est autorisé dans ce round "
            f"(demandé: `{runtime}`, config: {runtimes_cfg})."
        )

    plafond = float(cfg["entrainement"]["plafond_unites_colab"])
    if plafond > PLAFOND_DUR_CU:
        raise SystemExit(
            f"REFUS GARDE-FOU PLAFOND : plafond_unites_colab={plafond} dépasse le plafond dur de {PLAFOND_DUR_CU} CU."
        )


def validate_cost_within_cap(cost_report: dict[str, Any]) -> None:
    """Échoue en `--dry-run` comme en run complet si l'estimation T4 dépasse le plafond dur 3.0 CU."""
    plafond = min(float(cost_report["plafond_unites_colab"]), PLAFOND_DUR_CU)
    t4_cu = float(cost_report["estimation_colab_t4"]["unites_colab_estimees"])
    if t4_cu > plafond:
        raise SystemExit(
            f"REFUS GARDE-FOU BUDGET (NO-GO) : estimation T4 = {t4_cu} CU > plafond dur {plafond} CU."
        )


def verify_noyau_and_splits(cfg: dict[str, Any]) -> tuple[str, str, list[dict[str, Any]], list[dict[str, Any]]]:
    noyau_path = OUT_DIR / "noyau.txt"
    meta_path = OUT_DIR / "noyau.meta.json"
    train_path = OUT_DIR / "train.jsonl"
    val_path = OUT_DIR / "val.jsonl"

    for p in (noyau_path, meta_path, train_path, val_path):
        if not p.is_file():
            raise FileNotFoundError(f"Fichier requis manquant : {p}. Exécutez d'abord noyau-emit, generate et filter.")

    noyau_txt = noyau_path.read_text(encoding="utf-8")
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    actual_sha = hashlib.sha256(noyau_txt.encode("utf-8")).hexdigest()
    if actual_sha != meta.get("sha256"):
        raise ValueError(f"SHA-256 noyau incohérent : disque={actual_sha} vs meta={meta.get('sha256')}")

    train_convs = [json.loads(line) for line in train_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    val_convs = [json.loads(line) for line in val_path.read_text(encoding="utf-8").splitlines() if line.strip()]

    train_ids = {c["conversation_id"] for c in train_convs}
    val_ids = {c["conversation_id"] for c in val_convs}
    overlap = train_ids & val_ids
    if overlap:
        raise ValueError(f"Fuite split : {len(overlap)} conversation_id communs entre train et val")

    train_turns = sum(sum(1 for m in c["messages"] if m["role"] == "assistant") for c in train_convs)
    min_turns = int(cfg["quotas"]["min_tours_train"])
    max_cap = len(cfg["humeurs"]) * int(cfg["quotas"]["max_par_humeur"])
    if max_cap < min_turns:
        raise ValueError(f"Config incohérente : plafond {max_cap} < min_tours_train {min_turns}")
    if train_turns < min_turns:
        raise ValueError(f"Corpus train insuffisant : {train_turns} tours < min_tours_train {min_turns}")

    for split_name, convs in (("train", train_convs), ("val", val_convs)):
        for c in convs:
            if not c["messages"] or c["messages"][0]["role"] != "system" or c["messages"][0]["content"] != noyau_txt:
                raise ValueError(f"Noyau système divergent dans {split_name}:{c.get('conversation_id')}")

    return noyau_txt, actual_sha, train_convs, val_convs


def tokenize_and_mask_conversation(
    tokenizer: Any,
    messages: list[dict[str, str]],
    max_seq_len: int,
) -> dict[str, list[int]]:
    """
    Tokenise une conversation multi-tours en masquant STRICTEMENT (-100) :
      - tous les tokens `system` ;
      - tous les tokens `user` ;
      - tous les tokens d'en-tête `<|im_start|>assistant\\n` avant la réponse.
    Seuls les tokens de contenu de chaque tour `assistant` (+ son `<|im_end|>` / EOS)
    sont appris (`label == input_id`).
    """
    input_ids: list[int] = []
    labels: list[int] = []

    prefix_messages: list[dict[str, str]] = []
    prev_len = 0

    for msg in messages:
        role = msg["role"]
        if role != "assistant":
            prefix_messages.append(msg)
            rendered = tokenizer.apply_chat_template(
                prefix_messages,
                tokenize=True,
                add_generation_prompt=False,
            )
            if isinstance(rendered, dict):
                rendered = rendered["input_ids"]
            delta = list(rendered[prev_len:])
            input_ids.extend(delta)
            labels.extend([-100] * len(delta))
            prev_len = len(rendered)
        else:
            prompt_ids = tokenizer.apply_chat_template(
                prefix_messages,
                tokenize=True,
                add_generation_prompt=True,
            )
            if isinstance(prompt_ids, dict):
                prompt_ids = prompt_ids["input_ids"]
            header_delta = list(prompt_ids[prev_len:])
            input_ids.extend(header_delta)
            labels.extend([-100] * len(header_delta))

            prefix_messages.append(msg)
            full_ids = tokenizer.apply_chat_template(
                prefix_messages,
                tokenize=True,
                add_generation_prompt=False,
            )
            if isinstance(full_ids, dict):
                full_ids = full_ids["input_ids"]
            reply_delta = list(full_ids[len(prompt_ids) :])
            input_ids.extend(reply_delta)
            labels.extend(reply_delta)
            prev_len = len(full_ids)

    if len(input_ids) > max_seq_len:
        input_ids = input_ids[:max_seq_len]
        labels = labels[:max_seq_len]

    attention_mask = [1] * len(input_ids)
    return {
        "input_ids": input_ids,
        "attention_mask": attention_mask,
        "labels": labels,
    }


def compute_cost_report(
    cfg: dict[str, Any],
    base_model: str,
    runtime: str,
    noyau_sha: str,
    train_items: list[dict[str, list[int]]],
    val_items: list[dict[str, list[int]]],
    train_turns: int,
    val_turns: int,
) -> dict[str, Any]:
    ent = cfg["entrainement"]
    epochs = int(ent["epochs"])
    eff_batch = int(ent["batch_size_par_gpu"]) * int(ent["gradient_accumulation"])
    steps_per_epoch = math.ceil(len(train_items) / eff_batch)
    total_steps = steps_per_epoch * epochs

    total_tokens_train = sum(len(x["input_ids"]) for x in train_items)
    assistant_tokens_train = sum(sum(1 for l in x["labels"] if l != -100) for x in train_items)
    masked_tokens_train = total_tokens_train - assistant_tokens_train
    total_tokens_val = sum(len(x["input_ids"]) for x in val_items)
    assistant_tokens_val = sum(sum(1 for l in x["labels"] if l != -100) for x in val_items)

    tokens_total_run = total_tokens_train * epochs
    marge = float(ent["marge_securite_cout"])
    t4_seconds = (tokens_total_run / float(ent["tokens_par_seconde_t4_estime"])) * marge
    # +6 min de marge fixe pour téléchargement modèle + merge + export ONNX
    overhead_s = 360.0
    t4_hours = (t4_seconds + overhead_s) / 3600.0
    t4_cu = round(t4_hours * float(ent["taux_cu_heure_t4"]), 3)
    plafond = float(ent["plafond_unites_colab"])

    return {
        "base_model": base_model,
        "runtime_vise": runtime.strip().upper(),
        "noyau_sha256": noyau_sha,
        "train_conversations": len(train_items),
        "val_conversations": len(val_items),
        "train_turns": train_turns,
        "val_turns": val_turns,
        "max_seq_len": int(ent["max_seq_len"]),
        "total_tokens_train_1_epoch": total_tokens_train,
        "assistant_tokens_trained_1_epoch": assistant_tokens_train,
        "masked_system_user_tokens_1_epoch": masked_tokens_train,
        "ratio_masque_system_user": round(masked_tokens_train / max(1, total_tokens_train), 4),
        "total_tokens_val": total_tokens_val,
        "assistant_tokens_val": assistant_tokens_val,
        "epochs": epochs,
        "effective_batch_size": eff_batch,
        "steps_per_epoch": steps_per_epoch,
        "total_steps": total_steps,
        "tokens_total_entrainement": tokens_total_run,
        "estimation_colab_t4": {
            "duree_minutes_avec_marge": round(t4_hours * 60.0, 1),
            "unites_colab_estimees": t4_cu,
            "taux_cu_heure": float(ent["taux_cu_heure_t4"]),
            "sous_plafond_3_cu": t4_cu <= min(plafond, PLAFOND_DUR_CU),
        },
        "plafond_unites_colab": plafond,
        "unites_colab_brulees_actuellement": 0,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Entraînement LoRA Dark Kami (SmolLM2-135M-Instruct, T4 uniquement, plafond dur 3 CU)"
    )
    parser.add_argument("--base-model", default=None, help="Identifiant HF du modèle de base (défaut: config.json)")
    parser.add_argument("--runtime", default=None, help="Runtime Colab visé (seul T4 est autorisé)")
    parser.add_argument("--output-dir", default=str(OUT_DIR / "models" / "dark-kami-lora"), help="Dossier de sortie")
    parser.add_argument("--dry-run", action="store_true", help="Vérifie garde-fous, corpus, masque, tokens réels et budget <= 3 CU sans entraîner")
    parser.add_argument("--smoke-cpu-steps", type=int, default=0, help="Preuve locale CPU sur N pas réels (0 = désactivé)")
    parser.add_argument("--resume", action="store_true", help="Reprendre automatiquement depuis le dernier checkpoint")
    parser.add_argument("--resume-from-checkpoint", default=None, help="Chemin explicite de checkpoint")
    parser.add_argument("--confirm-budget", action="store_true", help="Requis pour un run complet GPU")
    args = parser.parse_args(argv)

    cfg = load_config()
    base_model = args.base_model or cfg["modele_base"]
    runtime = args.runtime or cfg["entrainement"].get("runtime_vise", RUNTIME_UNIQUE_AUTORISE)
    max_seq_len = int(cfg["entrainement"]["max_seq_len"])
    seed = int(cfg["entrainement"]["seed"])

    # Garde-fou exécutable immédiat (modèle unique SmolLM2-135M-Instruct + T4 uniquement + plafond <= 3 CU)
    validate_round_policy(cfg, base_model, runtime)

    _, noyau_sha, train_convs, val_convs = verify_noyau_and_splits(cfg)
    train_turns = sum(sum(1 for m in c["messages"] if m["role"] == "assistant") for c in train_convs)
    val_turns = sum(sum(1 for m in c["messages"] if m["role"] == "assistant") for c in val_convs)

    from transformers import AutoTokenizer

    tokenizer = AutoTokenizer.from_pretrained(base_model)
    if tokenizer.pad_token_id is None:
        tokenizer.pad_token = tokenizer.eos_token

    train_items = [tokenize_and_mask_conversation(tokenizer, c["messages"], max_seq_len) for c in train_convs]
    val_items = [tokenize_and_mask_conversation(tokenizer, c["messages"], max_seq_len) for c in val_convs]

    for idx, item in enumerate(train_items):
        unmasked = sum(1 for l in item["labels"] if l != -100)
        masked = sum(1 for l in item["labels"] if l == -100)
        if unmasked == 0 or masked == 0:
            raise RuntimeError(f"Masque invalide sur train[{idx}] : unmasked={unmasked}, masked={masked}")

    cost_report = compute_cost_report(cfg, base_model, runtime, noyau_sha, train_items, val_items, train_turns, val_turns)
    cost_path = OUT_DIR / "cost_estimate.json"
    cost_path.write_text(json.dumps(cost_report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

    # Garde-fou budget exécutable dès --dry-run (échoue si estimation > 3.0 CU)
    validate_cost_within_cap(cost_report)

    if args.dry_run:
        print(json.dumps({"mode": "dry-run", "ok": True, "cost_estimate": cost_report}, indent=2, ensure_ascii=False))
        return 0

    is_smoke = args.smoke_cpu_steps > 0
    if not is_smoke and not args.confirm_budget:
        raise SystemExit(
            "Refus de lancer un run complet sans --confirm-budget (et mot « GO COLAB 3 CU » de Nova5). "
            "Utilisez --dry-run ou --smoke-cpu-steps."
        )

    import torch
    from torch.utils.data import Dataset
    from transformers import AutoModelForCausalLM, Trainer, TrainingArguments
    from transformers.trainer_utils import get_last_checkpoint
    from peft import LoraConfig, TaskType, get_peft_model

    class DarkKamiDataset(Dataset):
        def __init__(self, items: list[dict[str, list[int]]]):
            self.items = items

        def __len__(self) -> int:
            return len(self.items)

        def __getitem__(self, idx: int) -> dict[str, list[int]]:
            return self.items[idx]

    class CausalLMDataCollator:
        def __init__(self, pad_token_id: int):
            self.pad_token_id = pad_token_id

        def __call__(self, features: list[dict[str, list[int]]]) -> dict[str, torch.Tensor]:
            max_len = max(len(f["input_ids"]) for f in features)
            batch_input_ids = []
            batch_attention_mask = []
            batch_labels = []
            for f in features:
                pad_n = max_len - len(f["input_ids"])
                batch_input_ids.append(f["input_ids"] + [self.pad_token_id] * pad_n)
                batch_attention_mask.append(f["attention_mask"] + [0] * pad_n)
                batch_labels.append(f["labels"] + [-100] * pad_n)
            return {
                "input_ids": torch.tensor(batch_input_ids, dtype=torch.long),
                "attention_mask": torch.tensor(batch_attention_mask, dtype=torch.long),
                "labels": torch.tensor(batch_labels, dtype=torch.long),
            }

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    resume_ckpt = args.resume_from_checkpoint
    if args.resume and not resume_ckpt:
        resume_ckpt = get_last_checkpoint(str(out_dir))

    t0 = time.perf_counter()
    use_cuda = torch.cuda.is_available() and not is_smoke
    dtype = torch.bfloat16 if (use_cuda and torch.cuda.is_bf16_supported()) else (torch.float16 if use_cuda else torch.float32)

    model = AutoModelForCausalLM.from_pretrained(base_model, torch_dtype=dtype)
    model.config.use_cache = False

    ent = cfg["entrainement"]
    lora_cfg = LoraConfig(
        task_type=TaskType.CAUSAL_LM,
        r=int(ent["lora_r"]),
        lora_alpha=int(ent["lora_alpha"]),
        lora_dropout=float(ent["lora_dropout"]),
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
        bias="none",
    )
    model = get_peft_model(model, lora_cfg)

    train_subset = train_items[: max(8, args.smoke_cpu_steps * 2)] if is_smoke else train_items
    val_subset = val_items[:4] if is_smoke else val_items

    training_args = TrainingArguments(
        output_dir=str(out_dir),
        num_train_epochs=1 if is_smoke else int(ent["epochs"]),
        max_steps=args.smoke_cpu_steps if is_smoke else -1,
        per_device_train_batch_size=1 if is_smoke else int(ent["batch_size_par_gpu"]),
        per_device_eval_batch_size=1 if is_smoke else int(ent["batch_size_par_gpu"]),
        gradient_accumulation_steps=1 if is_smoke else int(ent["gradient_accumulation"]),
        learning_rate=float(ent["learning_rate"]),
        warmup_ratio=0.05,
        lr_scheduler_type="cosine",
        logging_steps=1 if is_smoke else 20,
        save_strategy="steps",
        save_steps=max(1, args.smoke_cpu_steps) if is_smoke else int(ent["save_steps"]),
        save_total_limit=3,
        eval_strategy="no" if is_smoke else "steps",
        eval_steps=None if is_smoke else int(ent["save_steps"]),
        seed=seed,
        fp16=use_cuda and dtype == torch.float16,
        bf16=use_cuda and dtype == torch.bfloat16,
        use_cpu=not use_cuda,
        report_to=[],
        remove_unused_columns=False,
        label_names=["labels"],
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=DarkKamiDataset(train_subset),
        eval_dataset=DarkKamiDataset(val_subset),
        data_collator=CausalLMDataCollator(tokenizer.pad_token_id),
    )

    train_result = trainer.train(resume_from_checkpoint=resume_ckpt)
    adapter_dir = out_dir / "adapter"
    model.save_pretrained(str(adapter_dir))
    tokenizer.save_pretrained(str(adapter_dir))

    meta_run = {
        "ok": True,
        "mode": "smoke-cpu" if is_smoke else "full",
        "base_model": base_model,
        "runtime_vise": runtime.strip().upper(),
        "noyau_sha256": noyau_sha,
        "resumed_from": resume_ckpt,
        "global_step": int(trainer.state.global_step),
        "train_loss": float(train_result.training_loss),
        "duration_s": round(time.perf_counter() - t0, 2),
        "adapter_dir": str(adapter_dir),
        "last_checkpoint": get_last_checkpoint(str(out_dir)),
    }
    (out_dir / "train_result.json").write_text(json.dumps(meta_run, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps(meta_run, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
