"""
Forge Vocale Neurale — Opération Incarnation (Carbon)
Génère :
1. 32 répliques vocales 100 % neurales masculines françaises pour Dark Kami
   (`fr-FR-RemyMultilingualNeural`, rate="-4%", pitch="-6Hz") dans `client/public/audio/dark-voix/*.mp3`,
   normalisées et encodées proprement via FFmpeg (mono 44.1 kHz, 64 kbps, léger gain chaud).
2. 2 répliques de joute croisée pour Planète Kami (`fr-FR-EloiseNeural`, rate="+10%", pitch="+24Hz")
   dans `client/public/audio/kami-voix/duel_kami_1.mp3` et `duel_kami_2.mp3`.
3. La boucle vidéo haute efficacité `client/public/media/passages/chateau-vivant-loop.mp4` + `.webp`
   à partir de `v-chateau-nuit-vivante.mp4` (Higgsfield 24 ips) pour la scène d'accueil du Château Vivant.
"""

import asyncio
import os
import subprocess
from pathlib import Path
import edge_tts

SCRIPT_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = SCRIPT_DIR.parent / "client" / "public"
DARK_DIR = PUBLIC_DIR / "audio" / "dark-voix"
KAMI_DIR = PUBLIC_DIR / "audio" / "kami-voix"
PASSAGES_DIR = PUBLIC_DIR / "media" / "passages"
TMP_DIR = Path(os.environ.get("TEMP", r"D:\KAMI\CARBON_INCARNATION\caches\temp")) / "voix_forge"
HF_NUIT = Path(r"D:\KAMI\CARBON_INCARNATION\medias\higgsfield\v-chateau-nuit-vivante.mp4")

VOIX_DARK = "fr-FR-RemyMultilingualNeural"
DARK_RATE = "-4%"
DARK_PITCH = "-6Hz"

VOIX_KAMI = "fr-FR-EloiseNeural"
KAMI_RATE = "+10%"
KAMI_PITCH = "+24Hz"

REPLIQUES_DARK: dict[str, str] = {
    "arrivee-1": "Tu as choisi ma planète ? Bon… j'imagine que tu as du goût.",
    "arrivee-2": "Dark Kami. Tu peux rester discuter. Mais si on te demande, j'étais en pleine sieste. Et ne touche pas à ma porte à gauche.",
    "porte-toc-1": "J'ai entendu ça. Tu peux frapper, ça lui fait sa sortie de la journée. Mais pour entrer… c'est non.",
    "porte-toc-2": "J'ai compté les coups. Toujours la même porte. Toujours fermée.",
    "porte-poignee": "La poignée en laiton fonctionne très bien. C'est le portier qui dit non.",
    "porte-marche": "Deux semaines de tranquillité ? Tentant. Trois ? … Non. Je garde ma porte.",
    "porte-partir": "Merci. Enfin… le paillasson te remercie. On retourne à notre discussion ?",
    "compliment-1": "Adorable ? Moi ? Regarde ailleurs deux secondes… C'est juste la température de mon atmosphère ! On parlait de quoi ?",
    "compliment-2": "Tu recommences ? C'est un phénomène astronomique parfaitement normal. Voilà.",
    "fuite-valise": "C'est trop. Humiliation cosmique maximale. Je prends ma valise, Planète Kami assure l'intérim !",
    "retour-teleporte": "Tch… téléportation forcée. Tu me dois une boîte d'aspirine et zéro compliment.",
    "sieste": "Cinq minutes d'éclipse… Si un studio appelle, réveille-moi seulement si le score dépasse soixante-dix pour cent.",
    "reveil": "Je ne dormais pas. J'observais mes paupières de l'intérieur. Qu'est-ce qu'il y a ?",
    "salut": "Salut Joanna. Pas besoin de courbettes sur la face cachée : on discute tranquillement, ou tu veux que j'inspecte les studios ?",
    "humour": "Une blague d'atelier ? Vingt-quatre images par seconde, et pourtant le vendredi après-midi dure soixante-douze heures.",
    "memoire-note": "C'est gravé dans mon carnet d'éclipse. Même Planète Kami le saura, mais moi je m'en servirai avec discernement.",
    "memoire-lecture": "Voilà exactement ce que j'ai gardé en mémoire sur tes préférences. Tu gardes la main si tu veux en rayer une.",
    "memoire-oubli": "Ardoise effacée. Plus aucune trace dans le carnet, on repart à neuf.",
    "ambigu": "Précise ta pensée : tu parles d'une ville, d'un studio, ou de l'une des annonces qu'on vient de regarder ?",
    "pause-boulot": "Ça me va. Je range les classeurs de studios. De quoi tu veux parler ?",
    "entretien-bravo": "Un entretien ? … Bon, évidemment que ta bande-démo allait passer. Ne prends pas la grosse tête, mais bravo.",
    "regle-sacree": "Hors de question d'envoyer une candidature en automatique. Ici on trie au scalpel, et c'est toi seule qui signes.",
    "trouve-exact": "J'ai passé le catalogue au crible. Regarde ces pistes : là, il y a du concret pour ton profil.",
    "trouve-proche": "Rien qui coche cent pour cent de tes critères aujourd'hui, mais j'ai isolé les studios les plus proches.",
    "studio-cutout": "Animation cut-out deux D et rigs Harmony : c'est clairement ton terrain de chasse. Regarde la sélection.",
    "studio-layout": "Layout, posing et mise en scène : j'ai sorti les annonces qui demandent un vrai sens du cadrage.",
    "studio-mapping": "Vidéo mapping et scénographie : peu de monde maîtrise ça proprement. Voilà les pistes actives.",
    "studio-france": "J'ai filtré sur les studios en France. Regarde les correspondances qui sortent du lot.",
    "studio-teletravail": "Télétravail et hybride uniquement : voilà les studios qui te laissent animer au calme.",
    "passage-chambre": "Direction ta Chambre. Tant que ce n'est pas ma Porte Interdite, je t'ouvre le passage.",
    "passage-chateau": "Je t'ouvre le passage à travers le Château. Choisis ta porte, ou coupe court si tu es pressée.",
    "crayon-cv": "Voyons cette phrase… Trop de formules tièdes. Montre tes productions réelles et tes outils, droit au but.",
    "duel-dark-1": "Écoute-moi bien, boule de barbe à papa : Joanna n'a pas besoin de paillettes, elle a besoin de studios sérieux qui respectent l'animation deux D.",
    "duel-dark-2": "Tch… j'avoue que sur Wakfu et le cut-out, ses poses clés tiennent largement la route. Mais ne lui répète pas que j'ai dit ça.",
}

REPLIQUES_KAMI_DUEL: dict[str, str] = {
    "duel_kami_1": "Ne fais pas ton grognon Dark Kami ! On a gardé ses préférences dans le carnet, et toutes les portes du Château vivant sont prêtes !",
    "duel_kami_2": "Hi hi, je savais bien que tu veillais sur elle en secret ! Allez Joanna, choisis ta planète ou franchis une porte du Château !",
}


async def synth_one(sem: asyncio.Semaphore, cle: str, texte: str, out_dir: Path, voice: str, rate: str, pitch: str, warm_bass: bool):
    async with sem:
        raw_mp3 = TMP_DIR / f"{cle}_raw.mp3"
        final_mp3 = out_dir / f"{cle}.mp3"
        comm = edge_tts.Communicate(texte, voice, rate=rate, pitch=pitch)
        await comm.save(str(raw_mp3))
        af = (
            "equalizer=f=130:width_type=o:width=1.2:g=2.4,loudnorm=I=-16:TP=-1.5:LRA=11"
            if warm_bass
            else "loudnorm=I=-16:TP=-1.5:LRA=11"
        )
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
    DARK_DIR.mkdir(parents=True, exist_ok=True)
    KAMI_DIR.mkdir(parents=True, exist_ok=True)
    PASSAGES_DIR.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)

    sem = asyncio.Semaphore(5)
    tasks = []
    for cle, txt in REPLIQUES_DARK.items():
        tasks.append(synth_one(sem, cle, txt, DARK_DIR, VOIX_DARK, DARK_RATE, DARK_PITCH, warm_bass=True))
    for cle, txt in REPLIQUES_KAMI_DUEL.items():
        tasks.append(synth_one(sem, cle, txt, KAMI_DIR, VOIX_KAMI, KAMI_RATE, KAMI_PITCH, warm_bass=False))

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
