#!/usr/bin/env python3
"""
Tests unitaires des garde-fous exécutables de `train.py` et `config.json` :
- modèle par défaut = HuggingFaceTB/SmolLM2-135M-Instruct ;
- plafond dur = 3 CU ;
- runtime visé = T4 uniquement ;
- `--dry-run` échoue immédiatement si Qwen (ou autre modèle), si L4/A100/TPU, ou si coût > 3 CU.

Commande (cwd = `source/`) :
  python -m unittest discover -s distillation -p "test_train_guards.py" -v
"""

from __future__ import annotations

import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import train  # noqa: E402


class TestTrainGuards(unittest.TestCase):
    def test_config_defaut_smollm2_t4_3cu(self) -> None:
        cfg = train.load_config()
        self.assertEqual(cfg["modele_base"], "HuggingFaceTB/SmolLM2-135M-Instruct")
        self.assertEqual(cfg["entrainement"]["runtime_vise"], "T4")
        self.assertEqual(cfg["entrainement"]["runtimes_autorises"], ["T4"])
        self.assertEqual(cfg["entrainement"]["plafond_unites_colab"], 3)
        train.validate_round_policy(cfg, cfg["modele_base"], cfg["entrainement"]["runtime_vise"])

    def test_refus_qwen_ou_second_modele_des_dry_run(self) -> None:
        cfg = train.load_config()
        for bad_model in ("Qwen/Qwen2.5-0.5B-Instruct", "HuggingFaceTB/SmolLM2-360M-Instruct"):
            with self.assertRaises(SystemExit) as ctx:
                train.main(["--dry-run", "--base-model", bad_model])
            self.assertIn("MODÈLE", str(ctx.exception))
            with self.assertRaises(SystemExit):
                train.validate_round_policy(cfg, bad_model, "T4")

    def test_refus_runtime_non_t4_des_dry_run(self) -> None:
        cfg = train.load_config()
        for bad_rt in ("L4", "A100", "H100", "TPU"):
            with self.assertRaises(SystemExit) as ctx:
                train.main(["--dry-run", "--runtime", bad_rt])
            self.assertIn("RUNTIME", str(ctx.exception))
            with self.assertRaises(SystemExit):
                train.validate_round_policy(cfg, train.MODELE_UNIQUE_AUTORISE, bad_rt)

    def test_refus_plafond_superieur_a_3_cu(self) -> None:
        cfg_bad = copy.deepcopy(train.load_config())
        cfg_bad["entrainement"]["plafond_unites_colab"] = 20
        with self.assertRaises(SystemExit) as ctx:
            train.validate_round_policy(cfg_bad, train.MODELE_UNIQUE_AUTORISE, "T4")
        self.assertIn("PLAFOND", str(ctx.exception))

        # Vérifie que validate_cost_within_cap bloque > 3.0 CU et accepte <= 3.0 CU
        ok_rep = {"plafond_unites_colab": 3.0, "estimation_colab_t4": {"unites_colab_estimees": 2.631}}
        train.validate_cost_within_cap(ok_rep)

        over_rep = {"plafond_unites_colab": 3.0, "estimation_colab_t4": {"unites_colab_estimees": 3.001}}
        with self.assertRaises(SystemExit) as ctx2:
            train.validate_cost_within_cap(over_rep)
        self.assertIn("NO-GO", str(ctx2.exception))


if __name__ == "__main__":
    unittest.main()
