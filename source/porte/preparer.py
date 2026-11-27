#!/usr/bin/env python3
"""Préparer, activer ou retirer la porte pour le seul domaine kamicastle.art."""
import argparse
import fcntl
import getpass
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shlex
import shutil
import subprocess
import sys
import tempfile

import epreuve

DOMAINE = "kamicastle.art"
KIT = Path(__file__).resolve().parent
PRIVE = Path.home() / ".kami-porte-genesis"
FICHIERS = ("session.php", "page.php", "astrolabe.webp", "porte.php", "chambre-emeraude.html", "retrait-sw.js", "veille-cli.php")
DEBUT = b"# BEGIN KAMI PORTE 1\n"


def uapi(fonction, *args):
    commande = shutil.which("uapi") or "/usr/local/cpanel/bin/uapi"
    p = subprocess.run([commande, "--output=json", "DomainInfo", fonction, *args],
                       capture_output=True, text=True, check=True)
    resultat = json.loads(p.stdout)["result"]
    if resultat.get("status") != 1:
        raise ValueError("cPanel ne confirme pas la configuration des domaines.")
    return resultat["data"]


def recouper(chemins, domaine=DOMAINE):
    if domaine not in chemins:
        raise ValueError("Le domaine demandé manque dans cPanel.")
    cible = chemins[domaine].resolve(strict=True)
    for nom, chemin in chemins.items():
        autre = chemin.resolve(strict=True)
        if nom != domaine and nom != "www." + domaine and (
            autre == cible or cible in autre.parents or autre in cible.parents
        ):
            raise ValueError("Deux sites partagent ou imbriquent leurs racines. Activation suspendue.")
        if autre == PRIVE or autre in PRIVE.resolve().parents:
            raise ValueError("Le répertoire privé est exposé par un domaine.")
    return cible


def racine():
    liste = uapi("list_domains")
    noms = {liste["main_domain"], *liste["addon_domains"], *liste["parked_domains"], *liste["sub_domains"]}
    chemins = {}
    for nom in noms:
        data = uapi("single_domain_data", "domain=" + nom)
        if not isinstance(data.get("documentroot"), str) or not Path(data["documentroot"]).is_absolute():
            raise ValueError("Une racine cPanel reste inconnue.")
        chemins[nom] = Path(data["documentroot"])
    cible = recouper(chemins)
    if Path.home().resolve() not in cible.parents or cible.is_symlink():
        raise ValueError("Racine non isolée dans le compte.")
    # Ne jamais modifier un autre château, une racine vide ou un dossier homonyme.
    if not (cible/"index.html").is_file() or not (cible/"veille/veille.php").is_file():
        raise ValueError("Le château attendu manque dans la racine cPanel.")
    return cible


def atomique(fichier, contenu, mode):
    with tempfile.NamedTemporaryFile(dir=fichier.parent, delete=False) as f:
        temp = Path(f.name)
        try:
            f.write(contenu)
            f.flush()
            os.fsync(f.fileno())
            os.chmod(temp, mode)
            os.replace(temp, fichier)
        finally:
            temp.unlink(missing_ok=True)


def bloc(prive):
    if not re.fullmatch(r"[/A-Za-z0-9_.-]+", str(prive)):
        raise ValueError("Chemin privé incompatible avec les règles Apache.")
    return (KIT/"regles.conf").read_bytes().replace(b"@@PRIVE@@", str(prive).encode("ascii"))


def chargeur(prive):
    return ("<?php\nrequire '" + str(prive) + "/porte.php';\n").encode("ascii")


def original(f):
    if f.is_symlink() or (f.exists() and not f.is_file()):
        raise ValueError("La configuration existante n’est pas un fichier ordinaire.")
    return f.read_bytes() if f.exists() else b""


def preparer(cible, prive, mot):
    if prive.exists():
        raise ValueError("Une préparation existe déjà. Utiliser son état ou son retour arrière.")
    if len(mot) < 14 or len(mot.encode()) > 72 or "\0" in mot:
        raise ValueError("Choisir au moins 14 caractères, et au maximum 72 octets.")
    ht = cible/".htaccess"
    existant = original(ht)
    if DEBUT in existant or (cible/"porte-kami.php").exists() or (cible/"porte-kami.php").is_symlink():
        raise ValueError("Une autre installation occupe déjà ce nom.")
    # Un enfant qui ignore l'héritage peut soustraire son contenu aux règles du parent.
    for enfant in cible.rglob(".htaccess"):
        if enfant != ht and re.search(rb"(?im)^\s*Rewrite(?:Options\b[^\n]*IgnoreInherit|Engine\s+Off\b)", original(enfant)):
            raise ValueError("Une règle enfant désactive l’héritage. La revoir avant activation.")
    empreinte = subprocess.run(["php", "-r",
        "$p=stream_get_contents(STDIN); echo password_hash($p, defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT);"],
        input=mot.encode(), capture_output=True, check=True).stdout.decode()
    if not empreinte.startswith(("$argon2id$", "$2y$")):
        raise ValueError("Empreinte PHP indisponible.")
    prive.parent.mkdir(mode=0o711, parents=True, exist_ok=True)
    if prive.parent.is_symlink():
        raise ValueError("Répertoire privé lié.")
    with tempfile.TemporaryDirectory(dir=prive.parent) as temporaire:
        etape = Path(temporaire)/"kit"
        etape.mkdir(mode=0o711)
        for nom in FICHIERS:
            shutil.copyfile(KIT/nom, etape/nom)
            (etape/nom).chmod(0o600)
            if nom.endswith(".php"):
                subprocess.run(["php", "-l", str(etape/nom)], check=True, stdout=subprocess.DEVNULL)
        for nom, contenu in {
            "configuration.json": json.dumps({"empreinte": empreinte, "sel": secrets.token_hex(32)}).encode(),
            "htaccess.avant": existant,
            "htaccess.apres": bloc(prive) + b"\n" + existant,
            "etat.json": json.dumps({"racine": str(cible), "existait": ht.exists(),
                    "mode": (ht.stat().st_mode & 0o777) if ht.exists() else 0o644}).encode(),
        }.items():
            atomique(etape/nom, contenu, 0o600)
        (etape/"sessions").mkdir()
        (etape/"sessions").chmod(0o711)
        etape.chmod(0o711)
        etape.rename(prive)


def activer(cible, prive):
    ht, porte = cible/".htaccess", cible/"porte-kami.php"
    etat = json.loads((prive/"etat.json").read_text())
    if str(cible) != etat["racine"] or ht.exists() != etat["existait"] or original(ht) != (prive/"htaccess.avant").read_bytes():
        raise ValueError("La configuration a changé depuis la sauvegarde. Aucune écriture.")
    # Reprise possible si la mise en place s’est interrompue entre les deux écritures.
    if (porte.exists() or porte.is_symlink()) and original(porte) != chargeur(prive):
        raise ValueError("Le nom du contrôleur est déjà occupé.")
    atomique(porte, chargeur(prive), 0o644)
    atomique(ht, (prive/"htaccess.apres").read_bytes(), etat["mode"])


def retirer(cible, prive):
    ht, porte = cible/".htaccess", cible/"porte-kami.php"
    etat = json.loads((prive/"etat.json").read_text())
    if str(cible) != etat["racine"]:
        raise ValueError("Racine différente de la sauvegarde.")
    avant = (prive/"htaccess.avant").read_bytes()
    apres = (prive/"htaccess.apres").read_bytes()
    actuel = original(ht)
    if actuel not in (avant, apres) or ((porte.exists() or porte.is_symlink()) and original(porte) != chargeur(prive)):
        raise ValueError("Le serveur a évolué. Les deux versions sont conservées pour revue.")
    if actuel == apres:
        if etat["existait"]:
            atomique(ht, avant, etat["mode"])
        else:
            ht.unlink()
    if porte.exists():
        porte.unlink()
    # Même une réactivation ultérieure doit exiger une nouvelle connexion.
    for billet in (prive/"sessions").iterdir():
        if billet.is_dir() and re.fullmatch("[a-f0-9]{64}", billet.name):
            shutil.rmtree(billet)


def programmer(prive):
    # L'outil crontab est exécuté sous le compte courant. Conserver chaque ligne tierce.
    if not (prive/"etat.json").is_file():
        raise ValueError("Préparer la porte avant sa tâche de veille.")
    php = shutil.which("php")
    if not php:
        raise ValueError("PHP CLI absent.")
    marque = "# kami-porte-genesis-veille"
    ligne = "23 */6 * * * " + shlex.quote(php) + " " + shlex.quote(str(prive/"veille-cli.php")) + " >>" + shlex.quote(str(prive/"veille.log")) + " 2>&1 " + marque
    def lire():
        p = subprocess.run(["crontab","-l"], capture_output=True, env={**os.environ, "LC_ALL":"C"})
        if p.returncode and not (p.returncode == 1 and b"no crontab for" in p.stderr.lower()):
            raise ValueError("Lecture de la planification impossible.")
        return p.stdout
    avant = lire()
    if ligne.encode() in avant.splitlines():
        return
    if marque.encode() in avant:
        raise ValueError("Une tâche Kami différente existe déjà.")
    atomique(prive/"crontab.avant",avant,0o600)
    if lire() != avant:
        raise ValueError("La planification vient de changer.")
    subprocess.run(["crontab","-"], input=avant+(b"\n" if avant and not avant.endswith(b"\n") else b"")+ligne.encode()+b"\n", check=True)
    atomique(prive/"veille.cron", ligne.encode(), 0o600)
    if ligne.encode() not in lire().splitlines():
        raise ValueError("Planification non confirmée.")


def deprogrammer(prive):
    suivi = prive/"veille.cron"
    if not suivi.exists():
        return
    ligne = suivi.read_bytes()
    commande = ["crontab", "-l"]
    lecture = subprocess.run(commande, check=True, capture_output=True).stdout
    reste = b"".join(l for l in lecture.splitlines(keepends=True) if l.rstrip(b"\r\n") != ligne)
    if reste != lecture:
        if subprocess.run(commande, check=True, capture_output=True).stdout != lecture:
            raise ValueError("La planification vient de changer.")
        subprocess.run(["crontab", "-"], input=reste, check=True)
    suivi.unlink()


def main():
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("action", choices=["diagnostic", "preparer", "activer", "retirer"])
    commande = a.parse_args().action
    if commande == "retirer":
        cible = Path(json.loads((PRIVE/"etat.json").read_text())["racine"]).resolve(strict=True)
        if Path.home().resolve() not in cible.parents:
            raise ValueError("Racine sauvegardée hors du compte.")
    else:
        cible = racine()
    print(DOMAINE, "→", cible, flush=True)
    if commande == "diagnostic":
        with epreuve.temoin(cible) as (chemin, contenu):
            epreuve.avant(chemin, contenu)
        print("Racine attestée par HTTPS. Empreinte du document d’accueil local",
              hashlib.sha256((cible/"index.html").read_bytes()).hexdigest())
        return
    # Verrou local au compte, indépendant du Web et partagé par préparation, activation et retrait.
    with open(Path.home()/".kami-porte-operation.lock", "a", encoding="ascii") as verrou:
        fcntl.flock(verrou, fcntl.LOCK_EX)
        if commande == "preparer":
            mot = getpass.getpass("Nouveau mot de passe du château : ")
            if mot != getpass.getpass("Encore une fois : "):
                raise ValueError("Les deux saisies diffèrent.")
            preparer(cible, PRIVE, mot)
            print("Sauvegarde et porte prêtes. Le site public n’a pas changé.")
        elif commande == "activer":
            mot = getpass.getpass("Mot de passe du château pour la recette HTTPS : ")
            with epreuve.temoin(cible) as (chemin, contenu):
                epreuve.avant(chemin, contenu)
                programmer(PRIVE)
                try:
                    activer(cible, PRIVE)
                    epreuve.apres(chemin, contenu, mot)
                except BaseException:
                    retirer(cible, PRIVE)
                    deprogrammer(PRIVE)
                    raise
            print("Protection du domaine confirmée par HTTPS. Connexion et déconnexion vérifiées.")
        else:
            retirer(cible, PRIVE)
            deprogrammer(PRIVE)
            print("Configuration antérieure restaurée.")


if __name__ == "__main__":
    os.umask(0o077)
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as erreur:
        sys.exit("Opération interrompue. " + str(erreur))
