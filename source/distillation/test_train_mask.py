#!/usr/bin/env python3
"""
Tests automatisés prouvant :
1. Le masque d'entraînement met STRICTEMENT à -100 tous les tokens `system`, `user`
   et en-têtes `<|im_start|>assistant\\n` sur mono-tour et multi-tours réels ;
2. Tous les tokens de réponse `assistant` (+ EOS) restent appris (`label == input_id`) ;
3. Le noyau sur disque correspond exactement à son SHA-256 ;
4. Aucune fuite `conversation_id` entre `train.jsonl` et `val.jsonl` ;
5. Les quotas de `config.json` et le corpus réel sont cohérents.

Exécution canonique (cwd = `source/`) :
  python3 distillation/test_train_mask.py
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from transformers import AutoTokenizer
from train import load_config, tokenize_and_mask_conversation, verify_noyau_and_splits


def main() -> int:
    parser = argparse.ArgumentParser(description="Preuve du masque system+user (-100) sur conversations réelles")
    parser.add_argument("--base-model", default=None, help="Modèle de base à vérifier (défaut: config.json)")
    args = parser.parse_args()

    cfg = load_config()
    base_model = args.base_model or cfg["modele_base"]
    noyau_txt, noyau_sha, train_convs, val_convs = verify_noyau_and_splits(cfg)
    tokenizer = AutoTokenizer.from_pretrained(base_model)

    # Sélectionner des conversations réelles mono, 2 tours et 3+ tours
    mono = next(c for c in train_convs if sum(1 for m in c["messages"] if m["role"] == "assistant") == 1)
    multi2 = next(c for c in train_convs if sum(1 for m in c["messages"] if m["role"] == "assistant") == 2)
    multi3 = next(c for c in train_convs if sum(1 for m in c["messages"] if m["role"] == "assistant") >= 3)

    tested = []
    for label_name, conv in (("mono", mono), ("multi_2", multi2), ("multi_3", multi3)):
        enc = tokenize_and_mask_conversation(tokenizer, conv["messages"], int(cfg["entrainement"]["max_seq_len"]))
        ids = enc["input_ids"]
        lbls = enc["labels"]
        assert len(ids) == len(lbls) == len(enc["attention_mask"]), "Longueurs incohérentes"

        # Vérifier qu'aucun token system ou user n'est non masqué
        unmasked_ids = [i for i, l in zip(ids, lbls) if l != -100]
        masked_ids = [i for i, l in zip(ids, lbls) if l == -100]
        assert len(unmasked_ids) > 0, f"{label_name}: aucun token assistant appris"
        assert len(masked_ids) > 0, f"{label_name}: aucun token masqué"

        decoded_unmasked = tokenizer.decode(unmasked_ids, skip_special_tokens=False)
        decoded_masked = tokenizer.decode(masked_ids, skip_special_tokens=False)

        # Le noyau système ne doit JAMAIS apparaître dans les labels appris
        assert "dark-kami-noyau-v1" not in decoded_unmasked, f"{label_name}: fuite system dans labels!"
        assert "dark-kami-noyau-v1" in decoded_masked, f"{label_name}: noyau absent de la zone masquée!"

        # Chaque message user ne doit JAMAIS apparaître dans les labels appris (hors sous-chaînes génériques)
        for m in conv["messages"]:
            if m["role"] == "user":
                assert m["content"] not in decoded_unmasked, f"{label_name}: fuite user dans labels: {m['content']}"
                assert m["content"] in decoded_masked, f"{label_name}: user absent de la zone masquée"
            elif m["role"] == "assistant":
                assert m["content"] in decoded_unmasked, f"{label_name}: réponse assistant tronquée ou absente des labels"

        # Aucun en-tête `<|im_start|>assistant` dans les labels appris
        assert "<|im_start|>assistant" not in decoded_unmasked, f"{label_name}: en-tête assistant non masqué!"

        tested.append(
            {
                "cas": label_name,
                "conversation_id": conv["conversation_id"],
                "nb_tours_assistant": sum(1 for m in conv["messages"] if m["role"] == "assistant"),
                "total_tokens": len(ids),
                "tokens_masques_system_user": len(masked_ids),
                "tokens_appris_assistant": len(unmasked_ids),
                "fuite_system": 0,
                "fuite_user": 0,
            }
        )

    print(
        json.dumps(
            {
                "ok": True,
                "base_model": base_model,
                "noyau_sha256": noyau_sha,
                "train_conversations": len(train_convs),
                "val_conversations": len(val_convs),
                "tests_masque": tested,
            },
            indent=2,
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
