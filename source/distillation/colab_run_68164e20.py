#!/usr/bin/env python3
"""
Lanceur Colab T4 auditable pour le run unique Dark Kami (commit 68164e20).

Architecture sobre et fiable :
- GPU T4 Colab : uniquement ce qui utilise le GPU -> vérif T4, 12/12 SHA-256 commit 68164e20,
  dry-run, entraînement LoRA SmolLM2-135M-Instruct (366 steps), évaluation LoRA 208/208 sur
  gold_200_candidat.jsonl, et empaquetage de l'adaptateur LoRA + preuves complètes (~15 Mo).
- Export ONNX q4f16 et évaluation parité ONNX (100 % CPU) exécutés ensuite en local sous
  Python 3.11 avec les versions exactes de requirements-train.txt (0 CU Colab).
- Coupe-circuit budget automatique à 2,75 CU cumulés (plafond dur 3,00 CU).
"""

from __future__ import annotations

import datetime
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.request
import zipfile
from pathlib import Path

os.environ["USE_TF"] = "0"
os.environ["TRANSFORMERS_NO_TF"] = "1"
os.environ["USE_FLAX"] = "0"
os.environ["USE_JAX"] = "0"
os.environ["TOKENIZERS_PARALLELISM"] = "false"

import torch

WS = Path("/content/workspace")
SRC = WS / "source"
OUT = SRC / "distillation/out"
LORA_DIR = OUT / "models/dark-kami-lora"
WS.mkdir(parents=True, exist_ok=True)

PRIOR_CU = 1.49
RATE_CU_H = 1.32
SOFT_CUTOFF_CU = 2.75
t_session = time.perf_counter()
t_session_utc = datetime.datetime.now(datetime.timezone.utc).isoformat()


def check_budget(stage: str) -> float:
    elapsed_h = (time.perf_counter() - t_session) / 3600.0
    cum_cu = round(PRIOR_CU + elapsed_h * RATE_CU_H, 3)
    print(f"[BUDGET] stage={stage} elapsed_min={round(elapsed_h * 60, 2)} est_cum_cu={cum_cu}/3.00", flush=True)
    if cum_cu >= SOFT_CUTOFF_CU:
        raise SystemExit(f"BUDGET_GUARD_STOP: est_cum_cu={cum_cu} >= {SOFT_CUTOFF_CU} at {stage}")
    return cum_cu


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for ch in iter(lambda: f.read(1024 * 1024), b""):
            h.update(ch)
    return h.hexdigest()


def write_status(name: str, payload: dict) -> None:
    (WS / f"status_{name}.json").write_text(
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def main() -> int:
    # ── STAGE 1 : Garde-fou T4 + 12 fichiers commit 68164e20 + deps train/eval + dry-run ──
    if not torch.cuda.is_available():
        raise SystemExit("REFUS: no CUDA GPU")
    gpu_name = torch.cuda.get_device_name(0)
    if "T4" not in gpu_name.upper():
        raise SystemExit(f"REFUS GPU: expected T4, got {gpu_name}")
    gpu_mem_mb = round(torch.cuda.get_device_properties(0).total_memory / (1024 * 1024), 1)
    smi = subprocess.check_output(
        ["nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv,noheader"],
        text=True,
    ).strip()
    rt_info = {
        "session_start_utc": t_session_utc,
        "python_version": sys.version.split()[0],
        "torch_version": torch.__version__,
        "cuda_version": torch.version.cuda,
        "gpu_name": gpu_name,
        "gpu_mem_mib": gpu_mem_mb,
        "nvidia_smi": smi,
        "t4_verified": True,
    }
    (WS / "runtime_info.json").write_text(json.dumps(rt_info, indent=2) + "\n", encoding="utf-8")
    print("STAGE1_GPU_OK:", json.dumps(rt_info), flush=True)

    commit = "68164e20dee1576e9f10cf7fe44b70764d46c1ab"
    base_url = f"https://raw.githubusercontent.com/Willtrah/kamicastle-site/{commit}/"
    files_sha = {
        "source/distillation/config.json": "0bb33934976d52453c1bb919c4cb7ebb38ae3ebb7d2edc76646fd5ef911f75d7",
        "source/distillation/criteres_acceptation_gold.json": "ea990f62a8b3975d9af7ef9a075867f2228b9820be89d99aca05c2d3d0cd1add",
        "source/distillation/requirements-train.txt": "bf5bea2580dd02e9d675d32c2095e2776893f6d05afdd263d56406f2f7352e5a",
        "source/distillation/train.py": "0d68115d4c30d1aa8e69ab9c6ec5109909e5db1b60d9e36269fd27b98cd7e8c1",
        "source/distillation/export_onnx.py": "4f9c1af1934f24ce39310da523a79e422718b6d5899a16a84c48cfdc43b4b74f",
        "source/distillation/eval_model_gold.py": "29cb37ad67e01fe9ac7db5c2631cd141ba8e687df1906662525327c0fcc24b1f",
        "source/distillation/filter.ts": "713241773c0198a0dc1561e27798a03bbbe75a1b96e84fa69be2c71181f2b0e3",
        "source/distillation/out/noyau.txt": "b126707976e32e1cea691a23680fe326c9412edc5b334b0f1dbad006e7257af5",
        "source/distillation/out/noyau.meta.json": "548a6bf980b220d0e77f4ae1f2508eea505b33e3c56dca12c7c0159cb9a8eefc",
        "source/distillation/out/train.jsonl": "8fb965bc25529682a2fd1e3fc365e476f5db2d56f107bb872e6fa2fc1e60560d",
        "source/distillation/out/val.jsonl": "e89c2e6a71f7f43218f97eeb33c49a146960f9911baf421388d60660d84b6a93",
        "source/distillation/out/gold_200_candidat.jsonl": "2e72d17bb840628d26e10754bf97814bcb6527c3fa81eecd4104ca217a1573fb",
    }
    for rel, exp in files_sha.items():
        dest = WS / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        data = urllib.request.urlopen(base_url + rel, timeout=30).read()
        got = hashlib.sha256(data).hexdigest()
        if got != exp:
            raise SystemExit(f"REFUS SHA-256 {rel}: exp={exp} got={got}")
        dest.write_bytes(data)
    print("STAGE1_SHA256_OK: 12/12", flush=True)

    # Installer uniquement les paquets GPU train/eval LoRA (sans toucher protobuf 6.x ni optimum/onnx)
    pkgs = [
        "transformers==4.49.0",
        "peft==0.14.0",
        "accelerate==1.4.0",
        "datasets==3.3.2",
        "safetensors==0.5.3",
        "sentencepiece==0.2.1",
    ]
    subprocess.check_call(
        [sys.executable, "-m", "pip", "install", "-q", "--only-binary=sentencepiece,safetensors", *pkgs]
    )

    import accelerate
    import datasets
    import peft
    import safetensors
    import sentencepiece
    import transformers

    vers = {
        "torch": torch.__version__,
        "transformers": transformers.__version__,
        "peft": peft.__version__,
        "accelerate": accelerate.__version__,
        "datasets": datasets.__version__,
        "safetensors": safetensors.__version__,
        "sentencepiece": sentencepiece.__version__,
    }
    print("STAGE1_VERSIONS:", json.dumps(vers), flush=True)

    dry = subprocess.run(
        [sys.executable, "distillation/train.py", "--dry-run"],
        cwd=str(SRC),
        text=True,
        capture_output=True,
        env=os.environ.copy(),
    )
    print(dry.stdout, flush=True)
    if dry.returncode != 0:
        print("DRY_STDERR:", dry.stderr, flush=True)
        raise SystemExit(dry.returncode)

    write_status("stage1", {"ok": True, "runtime_info": rt_info, "versions": vers, "est_cum_cu": check_budget("stage1_done")})
    print("STAGE1_DONE", flush=True)

    # ── STAGE 2 : Entraînement LoRA unique (SmolLM2-135M-Instruct, T4, 366 steps) ──
    check_budget("stage2_start")
    LORA_DIR.mkdir(parents=True, exist_ok=True)
    t2_utc = datetime.datetime.now(datetime.timezone.utc).isoformat()
    t2 = time.perf_counter()
    write_status("stage2_running", {"train_start_utc": t2_utc, "gpu_name": gpu_name})
    print("STAGE2_TRAIN_START_UTC:", t2_utc, flush=True)

    train_log = LORA_DIR / "train_stdout.log"
    proc = subprocess.Popen(
        [sys.executable, "-u", "distillation/train.py", "--confirm-budget", "--runtime", "T4", "--output-dir", str(LORA_DIR)],
        cwd=str(SRC),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
        env=os.environ.copy(),
    )
    with train_log.open("w", encoding="utf-8") as lf:
        lf.write(f"TRAIN_START_UTC: {t2_utc}\n")
        assert proc.stdout is not None
        for line in proc.stdout:
            print(line, end="", flush=True)
            lf.write(line)
            lf.flush()
    rc2 = proc.wait()
    t2_end_utc = datetime.datetime.now(datetime.timezone.utc).isoformat()
    dur2 = round(time.perf_counter() - t2, 2)
    ckpts = sorted([p.name for p in LORA_DIR.glob("checkpoint-*")], key=lambda n: int(n.split("-")[-1]))
    train_res = json.loads((LORA_DIR / "train_result.json").read_text(encoding="utf-8")) if (LORA_DIR / "train_result.json").is_file() else {}
    timing2 = {
        "returncode": rc2,
        "train_start_utc": t2_utc,
        "train_end_utc": t2_end_utc,
        "train_duration_s": dur2,
        "train_duration_min": round(dur2 / 60.0, 2),
        "checkpoints": ckpts,
        "train_result": train_res,
        "est_cum_cu": check_budget("stage2_done"),
    }
    (LORA_DIR / "colab_train_timing.json").write_text(json.dumps(timing2, indent=2) + "\n", encoding="utf-8")
    write_status("stage2_train", timing2)
    print("STAGE2_DONE:", json.dumps(timing2), flush=True)
    if rc2 != 0:
        raise SystemExit(f"TRAIN_FAILED rc={rc2}")

    # ── STAGE 3 : Évaluation complète LoRA sur gold_200_candidat.jsonl (208/208) ──
    check_budget("stage3_start")
    gold_sha = "2e72d17bb840628d26e10754bf97814bcb6527c3fa81eecd4104ca217a1573fb"
    lora_rep_path = OUT / "eval_lora_gold_candidat_report.json"
    lora_turns_path = OUT / "eval_lora_gold_candidat_turns.jsonl"
    r3 = subprocess.run(
        [
            sys.executable,
            "distillation/eval_model_gold.py",
            "--backend",
            "lora",
            "--model-path",
            "distillation/out/models/dark-kami-lora/adapter",
            "--base-model",
            "HuggingFaceTB/SmolLM2-135M-Instruct",
            "--gold",
            "distillation/out/gold_200_candidat.jsonl",
            "--gold-sha256",
            gold_sha,
            "--criteres",
            "distillation/criteres_acceptation_gold.json",
            "--out-report",
            str(lora_rep_path),
            "--out-turns",
            str(lora_turns_path),
        ],
        cwd=str(SRC),
        text=True,
        capture_output=True,
        env=os.environ.copy(),
    )
    print("STAGE3_STDOUT:", r3.stdout, flush=True)
    if r3.stderr:
        print("STAGE3_STDERR_TAIL:", r3.stderr[-1500:], flush=True)
    if r3.returncode != 0:
        raise SystemExit(f"EVAL_LORA_FAILED rc={r3.returncode}")
    lora_rep = json.loads(lora_rep_path.read_text(encoding="utf-8"))
    write_status(
        "stage3_eval_lora",
        {
            "ok": True,
            "metriques": lora_rep["metriques"],
            "metriques_par_humeur": lora_rep["metriques_par_humeur"],
            "verdict_criteres": lora_rep["verdict_criteres"],
            "est_cum_cu": check_budget("stage3_done"),
        },
    )
    print("STAGE3_DONE", flush=True)

    # ── STAGE 4 : Empaquetage léger (adaptateur LoRA + toutes les preuves Colab) ──
    t_end_utc = datetime.datetime.now(datetime.timezone.utc).isoformat()
    total_s = round(time.perf_counter() - t_session, 2)
    last_ts = (LORA_DIR / ckpts[-1] / "trainer_state.json") if ckpts and (LORA_DIR / ckpts[-1] / "trainer_state.json").is_file() else None
    summary = {
        "ok": True,
        "session_start_utc": t_session_utc,
        "session_end_utc": t_end_utc,
        "session_duration_s": total_s,
        "session_duration_min": round(total_s / 60.0, 2),
        "prior_cu_failed_attempts": PRIOR_CU,
        "est_session_cu_at_1_32": round((total_s / 3600.0) * RATE_CU_H, 3),
        "est_total_cum_cu": round(PRIOR_CU + (total_s / 3600.0) * RATE_CU_H, 3),
        "runtime_info": rt_info,
        "versions": vers,
        "checkpoints": ckpts,
    }
    (OUT / "colab_session_summary.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    bundle_zip = Path("/content/dark_kami_colab_lora_et_preuves_68164e20.zip")
    pfiles = [
        (WS / "runtime_info.json", "runtime_info.json"),
        (OUT / "colab_session_summary.json", "colab_session_summary.json"),
        (OUT / "cost_estimate.json", "cost_estimate.json"),
        (LORA_DIR / "train_result.json", "train_result.json"),
        (LORA_DIR / "colab_train_timing.json", "colab_train_timing.json"),
        (LORA_DIR / "train_stdout.log", "train_stdout.log"),
        (lora_rep_path, "eval_lora_gold_candidat_report.json"),
        (lora_turns_path, "eval_lora_gold_candidat_turns.jsonl"),
    ]
    if last_ts:
        pfiles.append((last_ts, "trainer_state.json"))

    with zipfile.ZipFile(bundle_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for sp, an in pfiles:
            if sp.is_file():
                zf.write(sp, an)
        adapter_dir = LORA_DIR / "adapter"
        for p in sorted(adapter_dir.rglob("*")):
            if p.is_file():
                zf.write(p, f"adapter/{p.relative_to(adapter_dir).as_posix()}")

    done_payload = {
        "ok": True,
        "summary": summary,
        "bundle_zip": {
            "path": str(bundle_zip),
            "bytes": bundle_zip.stat().st_size,
            "sha256": sha256_file(bundle_zip),
        },
    }
    write_status("DONE", done_payload)
    print("ALL_COLAB_STAGES_COMPLETE:", json.dumps(done_payload, ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
