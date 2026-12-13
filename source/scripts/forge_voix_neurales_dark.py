"""Ancienne forge Carbon. Conserve les deux lignes de Planète Kami et la vidéo du château.

Les MP3 de Dark ont leur propre forge locale dans voix_dark.py. Cette commande
historique ne doit plus les écraser avec les anciens dialogues de la V2.1.
"""

import asyncio
import os
import subprocess
from pathlib import Path
import edge_tts

SCRIPT_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = SCRIPT_DIR.parent / "client" / "public"
KAMI_DIR = PUBLIC_DIR / "audio" / "kami-voix"
PASSAGES_DIR = PUBLIC_DIR / "media" / "passages"
TMP_DIR = Path(os.environ.get("TEMP", r"D:\KAMI\CARBON_INCARNATION\caches\temp")) / "voix_forge"
HF_NUIT = Path(r"D:\KAMI\CARBON_INCARNATION\medias\higgsfield\v-chateau-nuit-vivante.mp4")

VOIX_KAMI = "fr-FR-EloiseNeural"
KAMI_RATE = "+10%"
KAMI_PITCH = "+24Hz"

REPLIQUES_KAMI_DUEL: dict[str, str] = {
    "duel_kami_1": "Ne fais pas ton grognon Dark Kami ! On a gardé ses préférences dans le carnet, et toutes les portes du Château vivant sont prêtes !",
    "duel_kami_2": "Hi hi, je savais bien que tu veillais sur elle en secret ! Allez Joanna, choisis ta planète ou franchis une porte du Château !",
}


async def synth_one(sem: asyncio.Semaphore, cle: str, texte: str, out_dir: Path, voice: str, rate: str, pitch: str):
    async with sem:
        raw_mp3 = TMP_DIR / f"{cle}_raw.mp3"
        final_mp3 = out_dir / f"{cle}.mp3"
        comm = edge_tts.Communicate(texte, voice, rate=rate, pitch=pitch)
        await comm.save(str(raw_mp3))
        af = "loudnorm=I=-16:TP=-1.5:LRA=11"
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-i", str(raw_mp3),
                "-af", af,
                "-ac", "1", "-ar", "44100", "-b:a", "64k",
                str(final_mp3),
            ],
            check=True,
        )
        kb = round(final_mp3.stat().st_size / 1024, 1)
        print(f"  [VOIX OK] {out_dir.name}/{cle}.mp3 ({kb} Ko)")


async def main():
    KAMI_DIR.mkdir(parents=True, exist_ok=True)
    PASSAGES_DIR.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)

    sem = asyncio.Semaphore(5)
    tasks = []
    for cle, txt in REPLIQUES_KAMI_DUEL.items():
        tasks.append(synth_one(sem, cle, txt, KAMI_DIR, VOIX_KAMI, KAMI_RATE, KAMI_PITCH))

    print(f"=== SYNTHÈSE NEURALE ({len(tasks)} fichiers) ===")
    await asyncio.gather(*tasks)

    if HF_NUIT.exists():
        print("=== ENCODAGE BOUCLE CHÂTEAU VIVANT (v-chateau-nuit-vivante.mp4) ===")
        loop_mp4 = PASSAGES_DIR / "chateau-vivant-loop.mp4"
        loop_webp = PASSAGES_DIR / "chateau-vivant-loop.webp"
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-ss", "0.4", "-t", "5.2", "-i", str(HF_NUIT),
                "-vf", "scale=960:540,eq=saturation=1.12:contrast=1.04,fps=24,format=yuv420p",
                "-c:v", "libx264", "-profile:v", "main", "-crf", "25", "-preset", "slow",
                "-movflags", "+faststart", "-an",
                str(loop_mp4),
            ],
            check=True,
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-ss", "1.0", "-i", str(loop_mp4),
                "-vf", "scale=640:360", "-frames:v", "1", "-quality", "82",
                str(loop_webp),
            ],
            check=True,
        )
        print(f"  [VIDEO OK] chateau-vivant-loop.mp4 ({round(loop_mp4.stat().st_size/1024, 1)} Ko)")

    print("=== FORGE VOCALE & CINÉMA TERMINÉE ===")


if __name__ == "__main__":
    asyncio.run(main())
