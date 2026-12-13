"""Voix de Dark Kami · synthèse française locale et montage des prises.

Voir docs/VOIX_DARK_KAMI.md pour les trois fichiers publics du modèle.
Aucun texte, enregistrement ni paramètre de conversation ne quitte la machine.
"""
import argparse
import hashlib
import json
import os
import subprocess
import tempfile
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"

import numpy as np
import pocket_tts
import torch
import yaml
from scipy.signal import resample_poly

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = json.loads((ROOT / "shared/renaissance/repliques-dark.json").read_text(encoding="utf-8"))
DEST = ROOT / "client/public/audio/dark-voix"
HZ = 24000
FICHIERS = {
    "tokenizer.json": "6211acffe9cb95172f71f0051f18e26ea305b2b32ea00b331ee976551c70887f",
    "model.safetensors": "56366cfed6c25bfcd3bf4c61e66e06efaf52e78a5d06e1dcade1c588495bc699",
    "javert.safetensors": "de53da3263a749289bfed884faab4aba87541133828af506412f88becd3adbc1",
}

# Vitesse de bande pour cent, gain relatif entre les deux parties de la réplique.
JEUX = {
    "protocole": (97, 0), "blasé": (96, 0), "sieste": (93, -0.8),
    "sec": (98, 0.3), "clin": (101, 0.3), "retenue": (96, -1.6),
    "rose": (104, 0), "panique": (106, 0.6), "imitation": (111, 0.1),
    "soutien": (97, -1),
}


def charger(dossier):
    for nom, empreinte in FICHIERS.items():
        with (dossier / nom).open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != empreinte:
                raise ValueError(f"Empreinte inattendue pour {nom}")
    config = Path(pocket_tts.__file__).parent / "config/french.yaml"
    params = yaml.safe_load(config.read_text(encoding="utf-8"))
    params["weights_path"] = str(dossier / "model.safetensors")
    params["flow_lm"]["lookup_table"]["tokenizer_path"] = str(dossier / "tokenizer.json")
    with tempfile.TemporaryDirectory() as tmp:
        chemin = Path(tmp) / "fr.yaml"
        chemin.write_text(yaml.safe_dump(params), encoding="utf-8")
        modele = pocket_tts.TTSModel.load_model(config=chemin, temp=0.52)
    assert modele.sample_rate == HZ
    return modele, modele.get_state_for_audio_prompt(dossier / "javert.safetensors")


def rythmer(signal, pauses):
    """Recale les silences longs, avec une marge de 30 ms pour les consonnes."""
    pas = HZ // 100
    rms = np.sqrt(np.mean(signal[:len(signal)//pas*pas].reshape(-1, pas)**2, axis=1))
    actifs = np.flatnonzero(rms > 0.002)
    if len(actifs) < 5:
        raise ValueError("Prise muette")
    morceaux = []
    debut = int(max(0, actifs[0]-3)) * pas
    for i, saut in enumerate(np.flatnonzero(np.diff(actifs) >= 24)):
        fin = int(actifs[saut]+4) * pas
        blanc = pauses[i] if i < len(pauses) else 255
        morceaux.extend([signal[debut:fin], np.zeros((blanc-60)*HZ//1000)])
        debut = int(actifs[saut+1]-3) * pas
    morceaux.append(signal[debut:(actifs[-1]+4)*pas])
    return np.concatenate(morceaux)


def prise(modele, voix, part):
    vitesse, gain = JEUX[part["jeu"]]
    texte = part.get("oral", part["texte"]).replace("’", "'")
    torch.manual_seed(part.get("graine", 25))
    brut = modele.generate_audio(voix, texte).numpy()
    signal = resample_poly(rythmer(brut, part.get("pauses", [])), 100, vitesse)
    niveau = np.sqrt(np.mean(signal[signal**2 > 0.0001]**2))
    if not np.isfinite(niveau):
        raise ValueError("Niveau insuffisant")
    return signal * (10**((gain-21)/20) / niveau)


def master(signal, sortie):
    # Présence dans le médium pour haut-parleur de téléphone, graves contenus.
    filtres = ("highpass=f=65,equalizer=f=155:t=o:w=1:g=1.5,equalizer=f=335:t=o:w=1.1:g=-1.2,"
               "equalizer=f=2800:t=o:w=1.2:g=1.2,acompressor=threshold=0.15:ratio=2:attack=12:release=115,"
               "loudnorm=I=-17:TP=-2.5:LRA=8")
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ac", "1", "-ar", str(HZ), "-i", "pipe:0",
         "-af", filtres, "-ar", str(HZ), "-ac", "1", "-b:a", "80k", "-f", "mp3", "-y", str(sortie)],
        input=np.pad(signal, (1320, 3600)).astype("<f4").tobytes(), check=True,
    )


def generer(cles, dossier, dest):
    torch.set_num_threads(3)
    modele, voix = charger(dossier.resolve())
    dest.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        for cle in cles:
            ligne = SCRIPT[cle]
            signal = prise(modele, voix, ligne)
            if "suite" in ligne:
                suite = ligne["suite"]
                silence = np.zeros(suite["attente"] * HZ // 1000)
                signal = np.concatenate([signal, silence, prise(modele, voix, suite)])
            fichier = Path(tmp) / f"{cle}.mp3"
            master(signal, fichier)
            print(f"{cle}  {len(signal)/HZ:.2f} s", flush=True)
        for fichier in Path(tmp).glob("*.mp3"):
            os.replace(fichier, dest / fichier.name)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("cles", nargs="*", help="Sans argument, refaire toute la banque Dark.")
    cli.add_argument("--modele", type=Path, required=True)
    cli.add_argument("--dest", type=Path, default=DEST)
    args = cli.parse_args()
    if inconnues := set(args.cles) - SCRIPT.keys():
        cli.error(f"Répliques inconnues : {sorted(inconnues)}")
    generer(args.cles or SCRIPT.keys(), args.modele, args.dest)
