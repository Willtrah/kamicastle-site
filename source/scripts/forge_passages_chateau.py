"""
Pipeline Maître de la Forge Cinématographique Locale (Opération Incarnation · Acte II · Carbon)
Assemble :
  1. Les plans réels Higgsfield 1080p24 du Château de papier (`v-chateau-entree.mp4`, `v-chateau-portes.mp4`, `v-chateau-dessus.mp4`)
     recadrés et étalonnés vers la porte exacte choisie par Joanna,
  2. Les franchissements intérieurs 3D Origami rendus localement par Blender 5.1.2 (`forge_passages_blender.py`),
  3. L'encodage web haute efficacité FFmpeg (`960x540` @ 24 ips, H.264 `faststart`, muet pour autoplay universel mobile/desktop,
     + posters `.webp` instantanés + manifeste SHA-256 vérifié).
"""

import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

ATELIER_ROOT = Path(os.environ.get("KAMI_ATELIER_ROOT", r"D:\KAMI\CARBON_INCARNATION"))
BLENDER_EXE = os.environ.get("BLENDER_EXE", r"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe")
HF_DIR = ATELIER_ROOT / "medias" / "higgsfield"
RENDERS_3D = ATELIER_ROOT / "renders" / "passages_3d"
TMP_VID = ATELIER_ROOT / "renders" / "passages_tmp"

SCRIPT_DIR = Path(__file__).resolve().parent
PUBLIC_OUT = SCRIPT_DIR.parent / "client" / "public" / "media" / "passages"

# Définition cinématographique propre à chacune des 5 portes du Château :
# - Approche extérieure Higgsfield (plan + mouvement optique vers la porte)
# - Fondu xfade dans la traversée intérieure 3D Blender 5.1.2
PASSAGES_SPEC = {
    "chambre": {
        "hf_source": "v-chateau-entree.mp4",
        "hf_start": "1.6",
        "hf_dur": "1.85",
        # Léger cadrage vers l'aile droite rose-ambre (Chambre de Joanna) + chaleur dorée douce
        "hf_filter": "scale=1040:585,crop=960:540:72:22,eq=saturation=1.12:brightness=0.02,colorbalance=rs=0.06:gs=-0.01:bs=0.03,fps=24,format=yuv420p",
        "xfade_offset": "1.45",
        "xfade_dur": "0.40",
    },
    "atelier": {
        "hf_source": "v-chateau-entree.mp4",
        "hf_start": "2.4",
        "hf_dur": "1.80",
        # Plongée centrale directe au-dessus des tenons de la table lumineuse
        "hf_filter": "scale=960:540,eq=saturation=1.10:contrast=1.04,colorbalance=rs=0.05:gs=0.02:bs=-0.04,fps=24,format=yuv420p",
        "xfade_offset": "1.40",
        "xfade_dur": "0.40",
    },
    "vigie": {
        "hf_source": "v-chateau-portes.mp4",
        "hf_start": "0.5",
        "hf_dur": "1.80",
        # Zoom progressif vers la porte de gauche (La Vigie) qui s'ouvre
        "hf_filter": "scale=1120:630,crop=960:540:28:46,colorbalance=rs=-0.04:gs=0.01:bs=0.08,fps=24,format=yuv420p",
        "xfade_offset": "1.40",
        "xfade_dur": "0.40",
    },
    "mur": {
        "hf_source": "v-chateau-dessus.mp4",
        "hf_start": "5.4",
        "hf_dur": "1.80",
        # Mouvement orbital latéral autour des tourelles en papier vers l'aile d'exposition
        "hf_filter": "scale=960:540,colorbalance=rs=0.04:gs=-0.02:bs=0.07,fps=24,format=yuv420p",
        "xfade_offset": "1.40",
        "xfade_dur": "0.40",
    },
    "observatoire": {
        "hf_source": "v-chateau-dessus.mp4",
        "hf_start": "0.6",
        "hf_dur": "1.85",
        # Plongée zénithale majestueuse au-dessus du disque lumineux du Château
        "hf_filter": "scale=960:540,eq=contrast=1.05:saturation=1.08,fps=24,format=yuv420p",
        "xfade_offset": "1.45",
        "xfade_dur": "0.40",
    },
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def run_cmd(cmd: list[str]):
    subprocess.run(cmd, check=True)


def main():
    RENDERS_3D.mkdir(parents=True, exist_ok=True)
    TMP_VID.mkdir(parents=True, exist_ok=True)
    PUBLIC_OUT.mkdir(parents=True, exist_ok=True)

    # 1. Rendu 3D Blender 5.1.2 des 5 seuils intérieurs en papier origami
    blender_script = SCRIPT_DIR / "forge_passages_blender.py"
    force_args = ["--force"] if "--force" in sys.argv else []
    print("=== [1/3] RENDU 3D BLENDER 5.1.2 DES SEUILS ORIGAMI ===")
    run_cmd([BLENDER_EXE, "--background", "--python", str(blender_script), "--", str(RENDERS_3D), *force_args])

    # 2. Assemblage FFmpeg (Higgsfield + Seuil 3D Blender + fondu xfade + poster WebP)
    print("=== [2/3] ASSEMBLAGE CINÉMATOGRAPHIQUE FFMPEG & ENCODAGE MOBILE/WEB ===")
    manifest = {"fps": 24, "resolution": "960x540", "passages": {}}

    for room_id, spec in PASSAGES_SPEC.items():
        hf_in = HF_DIR / spec["hf_source"]
        if not hf_in.exists():
            raise FileNotFoundError(f"Média Higgsfield manquant : {hf_in}")

        clip_a = TMP_VID / f"{room_id}_a.mp4"
        clip_b = TMP_VID / f"{room_id}_b.mp4"
        final_mp4 = PUBLIC_OUT / f"passage-{room_id}.mp4"
        poster_webp = PUBLIC_OUT / f"passage-{room_id}.webp"

        # Extrait A : Approche Higgsfield étalonnée
        run_cmd([
            "ffmpeg", "-y", "-loglevel", "error",
            "-ss", spec["hf_start"], "-t", spec["hf_dur"], "-i", str(hf_in),
            "-vf", spec["hf_filter"],
            "-c:v", "libx264", "-crf", "20", "-preset", "fast", "-an",
            str(clip_a),
        ])

        # Extrait B : Franchissement 3D Blender (30 frames @ 24 ips = 1.25s) avec bloom final doux
        frames_pattern = str(RENDERS_3D / room_id / "frame_%04d.png")
        run_cmd([
            "ffmpeg", "-y", "-loglevel", "error",
            "-framerate", "24", "-i", frames_pattern,
            "-vf", "scale=960:540,fps=24,format=yuv420p",
            "-c:v", "libx264", "-crf", "20", "-preset", "fast", "-an",
            str(clip_b),
        ])

        # Fusion A -> B par fondu optique doux (clair-obscur continu sans flash blanc) + encodage web léger faststart
        run_cmd([
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(clip_a), "-i", str(clip_b),
            "-filter_complex",
            f"[0:v][1:v]xfade=transition=fade:duration={spec['xfade_dur']}:offset={spec['xfade_offset']},format=yuv420p[v]",
            "-map", "[v]",
            "-c:v", "libx264", "-profile:v", "main", "-crf", "24", "-preset", "slow",
            "-movflags", "+faststart", "-an",
            str(final_mp4),
        ])

        # Poster WebP ultra-léger (frame à 0.35s)
        run_cmd([
            "ffmpeg", "-y", "-loglevel", "error",
            "-ss", "0.35", "-i", str(final_mp4),
            "-vf", "scale=640:360", "-frames:v", "1", "-quality", "80",
            str(poster_webp),
        ])

        size_kb = round(final_mp4.stat().st_size / 1024, 1)
        poster_kb = round(poster_webp.stat().st_size / 1024, 1)
        sha = sha256_file(final_mp4)
        print(f"  [OK] passage-{room_id}.mp4 ({size_kb} Ko | poster {poster_kb} Ko | sha256={sha[:16]}...)")
        manifest["passages"][room_id] = {
            "video": f"media/passages/passage-{room_id}.mp4",
            "poster": f"media/passages/passage-{room_id}.webp",
            "size_kb": size_kb,
            "poster_kb": poster_kb,
            "sha256": sha,
            "source_higgsfield": spec["hf_source"],
            "forge_3d": f"Blender 5.1.2 EEVEE ({room_id})",
        }

    manifest_path = PUBLIC_OUT / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"=== [3/3] MANIFESTE ÉCRIT : {manifest_path} ===")


if __name__ == "__main__":
    main()
