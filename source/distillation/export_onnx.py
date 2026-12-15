#!/usr/bin/env python3
"""
Fusionne un adaptateur LoRA dressé dans le modèle de base, exporte en ONNX causal LM
avec KV cache (`past_key_values`), quantifie en `q4f16` (MatMul 4-bit + FP16) au format
réel attendu par `@huggingface/transformers` :
  - `onnx/model_q4f16.onnx`
  - `onnx/model_q4f16.onnx_data` (external data prouvée sur disque et chargée par ORT)
  - `manifest.json` (hashes SHA-256, `noyau_sha256`, taille exacte, statut d'entraînement honnête)

Commande canonique (cwd = `source/`) :
  python3 distillation/export_onnx.py \
    --adapter distillation/out/models/smoke/adapter \
    --output-dir client/public/modeles/dark-kami-q4f16 \
    --training-mode smoke-cpu
"""

from __future__ import annotations

import argparse
import gc
import hashlib
import json
import shutil
import tempfile
import time
from pathlib import Path
from typing import Any

import numpy as np
import onnx
import onnxruntime as ort
import torch
from onnxruntime.quantization.matmul_4bits_quantizer import (
    DefaultWeightOnlyQuantConfig,
    MatMul4BitsQuantizer,
)
from optimum.exporters.onnx import main_export
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer

DISTILL_DIR = Path(__file__).resolve().parent
OUT_DIR = DISTILL_DIR / "out"
CONFIG_PATH = DISTILL_DIR / "config.json"


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description="Fusion LoRA + Export ONNX q4f16 avec external data prouvée")
    parser.add_argument("--base-model", default=None, help="Modèle de base (défaut: config.json)")
    parser.add_argument("--adapter", required=True, help="Dossier de l'adaptateur LoRA dressé")
    parser.add_argument(
        "--output-dir",
        default=str(DISTILL_DIR.parent / "client" / "public" / "modeles" / "dark-kami-q4f16"),
        help="Dossier cible du modèle ONNX prêt pour @huggingface/transformers",
    )
    parser.add_argument(
        "--training-mode",
        choices=["smoke-cpu", "colab-full"],
        default="smoke-cpu",
        help="Mention honnête du stade d'entraînement dans manifest.json",
    )
    args = parser.parse_args()

    cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    base_model = args.base_model or cfg["modele_base"]
    adapter_dir = Path(args.adapter)
    if not (adapter_dir / "adapter_model.safetensors").is_file() and not (adapter_dir / "adapter_model.bin").is_file():
        raise FileNotFoundError(f"Adaptateur LoRA introuvable dans {adapter_dir}")

    meta_noyau = json.loads((OUT_DIR / "noyau.meta.json").read_text(encoding="utf-8"))
    noyau_sha = meta_noyau["sha256"]
    noyau_version = meta_noyau["version"]

    t0 = time.perf_counter()
    output_dir = Path(args.output_dir)
    onnx_dir = output_dir / "onnx"
    if output_dir.exists():
        shutil.rmtree(output_dir)
    onnx_dir.mkdir(parents=True, exist_ok=True)

    adapter_weights = (
        adapter_dir / "adapter_model.safetensors"
        if (adapter_dir / "adapter_model.safetensors").is_file()
        else adapter_dir / "adapter_model.bin"
    )
    adapter_sha = sha256_file(adapter_weights)

    with tempfile.TemporaryDirectory(prefix="dark_kami_export_") as tmp:
        tmp_path = Path(tmp)
        merged_dir = tmp_path / "merged"
        fp32_dir = tmp_path / "onnx_fp32"

        # 1. Fusion réelle LoRA -> poids dressés complets
        base = AutoModelForCausalLM.from_pretrained(base_model, torch_dtype=torch.float32)
        peft_model = PeftModel.from_pretrained(base, str(adapter_dir))
        merged = peft_model.merge_and_unload()
        merged.save_pretrained(str(merged_dir), safe_serialization=True)
        tokenizer = AutoTokenizer.from_pretrained(str(adapter_dir))
        tokenizer.save_pretrained(str(merged_dir))
        del merged, peft_model, base
        gc.collect()

        # 2. Export ONNX causal LM avec KV cache (`text-generation-with-past`)
        main_export(
            model_name_or_path=str(merged_dir),
            output=fp32_dir,
            task="text-generation-with-past",
            opset=17,
            device="cpu",
            fp16=False,
            no_post_process=False,
            model_kwargs={"attn_implementation": "eager"},
        )

        fp32_onnx = fp32_dir / "model.onnx"
        if not fp32_onnx.is_file():
            raise FileNotFoundError(f"Export ONNX échoué : {fp32_onnx} absent")

        # 3. Quantification directe 4-bit (MatMulNBits) sur le graphe FP32 propre + stockage FP16
        #    de la table d'embeddings (`embed_tokens` + Cast FP16->FP32 après Gather).
        #    Évite les débordements FP16 (NaN RMSNorm/Qwen2.5) et les corruptions de Cast,
        #    tout en restant rapide en SIMD WASM sur mobile (format q4f16 attendu par Transformers.js).
        exp_cfg = cfg["export_onnx"]
        quant_config = DefaultWeightOnlyQuantConfig(
            block_size=int(exp_cfg["block_size"]),
            is_symmetric=bool(exp_cfg["is_symmetric"]),
            accuracy_level=4,
        )
        quantizer = MatMul4BitsQuantizer(
            model=str(fp32_onnx),
            algo_config=quant_config,
        )
        quantizer.process()

        q_model = quantizer.model.model
        embed_converted = False
        for init in q_model.graph.initializer:
            if init.name == "model.embed_tokens.weight" and init.data_type == onnx.TensorProto.FLOAT:
                arr_fp32 = onnx.numpy_helper.to_array(init)
                arr_fp16 = arr_fp32.astype(np.float16)
                new_init = onnx.numpy_helper.from_array(arr_fp16, name=init.name)
                init.CopyFrom(new_init)
                embed_converted = True
                break

        if embed_converted:
            new_nodes = []
            for node in q_model.graph.node:
                if node.op_type in ("Gather", "Transpose") and "model.embed_tokens.weight" in node.input:
                    orig_out = node.output[0]
                    fp16_out = f"{orig_out}_fp16"
                    node.output[0] = fp16_out
                    new_nodes.append(node)
                    cast_node = onnx.helper.make_node(
                        "Cast",
                        inputs=[fp16_out],
                        outputs=[orig_out],
                        name=f"{node.name}_fp16_to_fp32",
                        to=onnx.TensorProto.FLOAT,
                    )
                    new_nodes.append(cast_node)
                else:
                    new_nodes.append(node)
            del q_model.graph.node[:]
            q_model.graph.node.extend(new_nodes)

        # 4. Sauvegarde au format EXACT attendu par Transformers.js :
        #    `onnx/model_q4f16.onnx` + external data `onnx/model_q4f16.onnx_data`
        target_onnx = onnx_dir / "model_q4f16.onnx"
        target_data = onnx_dir / "model_q4f16.onnx_data"
        onnx.save_model(
            q_model,
            str(target_onnx),
            save_as_external_data=True,
            all_tensors_to_one_file=True,
            location="model_q4f16.onnx_data",
            size_threshold=1024,
        )
        del quantizer, q_model
        gc.collect()

        # 5. Copie des fichiers de config & tokenizer attendus par `@huggingface/transformers`
        for fname in (
            "config.json",
            "generation_config.json",
            "tokenizer.json",
            "tokenizer_config.json",
            "special_tokens_map.json",
            "vocab.json",
            "merges.txt",
        ):
            src = fp32_dir / fname
            if not src.is_file():
                src = merged_dir / fname
            if src.is_file():
                shutil.copy2(src, output_dir / fname)

    if not target_onnx.is_file() or not target_data.is_file():
        raise RuntimeError(f"Export incomplet : {target_onnx.is_file()=}, {target_data.is_file()=}")

    # 6. Preuve par chargement RÉEL dans ONNX Runtime + forward pass réel
    sess = ort.InferenceSession(str(target_onnx), providers=["CPUExecutionProvider"])
    input_names = [inp.name for inp in sess.get_inputs()]
    output_names = [out.name for out in sess.get_outputs()]

    tok = AutoTokenizer.from_pretrained(str(output_dir))
    sample_ids = tok.encode("Bonjour Dark Kami", return_tensors="np").astype(np.int64)
    seq_len = sample_ids.shape[1]
    feeds: dict[str, Any] = {
        "input_ids": sample_ids,
        "attention_mask": np.ones((1, seq_len), dtype=np.int64),
    }
    if "position_ids" in input_names:
        feeds["position_ids"] = np.arange(seq_len, dtype=np.int64)[None, :]
    model_cfg = json.loads((output_dir / "config.json").read_text(encoding="utf-8"))
    num_kv_heads = int(model_cfg.get("num_key_value_heads", model_cfg["num_attention_heads"]))
    head_dim = int(model_cfg["hidden_size"]) // int(model_cfg["num_attention_heads"])
    actual_kv_dtype = "float32"
    for inp in sess.get_inputs():
        if inp.name.startswith("past_key_values."):
            if "float16" in inp.type:
                actual_kv_dtype = "float16"
            dtype_np = np.float16 if "float16" in inp.type else np.float32
            feeds[inp.name] = np.zeros((1, num_kv_heads, 0, head_dim), dtype=dtype_np)

    # Aligner `transformers.js_config.kv_cache_dtype.q4f16` sur le type réel du graphe ONNX
    tfjs_cfg = model_cfg.setdefault("transformers.js_config", {})
    kv_cfg = tfjs_cfg.setdefault("kv_cache_dtype", {})
    if isinstance(kv_cfg, dict):
        kv_cfg["q4f16"] = actual_kv_dtype
    else:
        tfjs_cfg["kv_cache_dtype"] = {"q4f16": actual_kv_dtype}
    (output_dir / "config.json").write_text(json.dumps(model_cfg, indent=2) + "\n", encoding="utf-8")

    t_inf = time.perf_counter()
    ort_out = sess.run([output_names[0]], feeds)
    ort_ms = round((time.perf_counter() - t_inf) * 1000.0, 1)
    logits = ort_out[0]
    next_token_id = int(np.argmax(logits[0, -1, :]))
    next_token_txt = tok.decode([next_token_id])
    if not np.isfinite(logits).all():
        raise RuntimeError("Logits non finis (NaN/Inf) détectés dans model_q4f16.onnx !")

    onnx_bytes = target_onnx.stat().st_size
    data_bytes = target_data.stat().st_size
    tokenizer_bytes = sum(
        p.stat().st_size
        for p in output_dir.iterdir()
        if p.is_file() and p.name != "manifest.json"
    )
    total_bytes = onnx_bytes + data_bytes + tokenizer_bytes

    train_meta_path = adapter_dir.parent / "train_result.json"
    train_meta = json.loads(train_meta_path.read_text(encoding="utf-8")) if train_meta_path.is_file() else {}

    manifest = {
        "schema_version": 1,
        "model_id": "dark-kami-q4f16",
        "base_model": base_model,
        "dtype": "q4f16",
        "training_mode": args.training_mode,
        "training_steps": train_meta.get("global_step"),
        "training_loss": train_meta.get("train_loss"),
        "adapter_sha256": adapter_sha,
        "noyau_version": noyau_version,
        "noyau_sha256": noyau_sha,
        "onnx_file": "onnx/model_q4f16.onnx",
        "external_data_file": "onnx/model_q4f16.onnx_data",
        "use_external_data_format": True,
        "onnx_bytes": onnx_bytes,
        "external_data_bytes": data_bytes,
        "tokenizer_config_bytes": tokenizer_bytes,
        "total_bytes": total_bytes,
        "total_mib": round(total_bytes / (1024 * 1024), 2),
        "onnx_sha256": sha256_file(target_onnx),
        "external_data_sha256": sha256_file(target_data),
        "ort_forward_verified": {
            "ok": True,
            "logits_shape": list(logits.shape),
            "finite": True,
            "forward_ms_cpu": ort_ms,
            "sample_next_token": next_token_txt,
        },
        "exported_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "export_duration_s": round(time.perf_counter() - t0, 2),
    }

    (output_dir / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (OUT_DIR / "export_report.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(manifest, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
