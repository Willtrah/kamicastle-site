"""Appliquer uniquement la présentation VIII dans le dossier privé déjà en service."""
import fcntl
import hashlib
import json
import os
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

os.umask(0o077)
lot = Path(__file__).resolve().parent
prive = lot.parent
preuve = lot / 'bilan.json'
avant = {
    'chambre-emeraude.html': None,
    'porte.php': 'fb792a942e662fb1c1b62f6d57394c75fe1a4f122cdc746265df694c720fb96c',
    'page.php': '7b8d236290438f21d909f73d80d4e7fd01658d1b510fcdd21d08ef37dfb96ee4',
}
ordre = ['chambre-emeraude.html', 'porte.php', 'page.php']


def exiger(ok, raison):
    if not ok:
        raise ValueError(raison)


def somme(octets):
    return hashlib.sha256(octets).hexdigest()


def atomique(path, contenu):
    with tempfile.NamedTemporaryFile(dir=str(path.parent), delete=False) as f:
        f.write(contenu)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, str(path))


def visiter(chemin, accept):
    sep = '&' if '?' in chemin else '?'
    req = urllib.request.Request('https://kamicastle.art'+chemin+sep+'edition='+str(int(time.time()*1000)),
                                 headers={'Cache-Control':'no-cache','Accept':accept})
    try:
        reponse = urllib.request.urlopen(req, timeout=14)
    except urllib.error.HTTPError as e:
        reponse = e
    with reponse:
        exiger(reponse.status == 401 and 'no-store' in reponse.headers.get('Cache-Control',''), 'porte')
        return reponse.read(150000)


def appliquer():
    attendu = json.loads((lot/'empreintes.json').read_text())
    exiger(set(attendu) == set(ordre), 'liste')
    exiger(prive.name == '.kami-porte-genesis' and lot.name.startswith('edition-emeraude-'), 'dossier')
    exiger((prive/'configuration.json').is_file() and (prive/'sessions').is_dir(), 'origine')
    remplacements = {}
    for nom in ordre:
        actif, sauvegarde = prive/nom, lot/('avant-'+nom)
        exiger(not actif.is_symlink(), 'lien')
        actuel = somme(actif.read_bytes()) if actif.is_file() else None
        exiger(actuel in (avant[nom], attendu[nom]), 'version')
        contenu = (lot/('nouveau-'+nom)).read_bytes()
        exiger(somme(contenu) == attendu[nom], 'transport')
        if nom.endswith('.php'):
            subprocess.run(['/usr/local/bin/php','-l'], input=contenu, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
        if actuel == avant[nom] and actuel is not None and not sauvegarde.exists():
            atomique(sauvegarde, actif.read_bytes())
        if avant[nom] is not None:
            exiger(sauvegarde.is_file() and somme(sauvegarde.read_bytes()) == avant[nom], 'sauvegarde')
        if actuel != attendu[nom]:
            remplacements[nom] = contenu
    try:
        for nom in ordre:
            if nom in remplacements:
                atomique(prive/nom, remplacements[nom])
        for nom in ordre:
            exiger(somme((prive/nom).read_bytes()) == attendu[nom], 'relecture')
        for chemin in ['/', '/porte-kami.php?arrivee=emeraude']:
            page = visiter(chemin, 'text/html')
            exiger(b'name="destination" value="emeraude"' in page and b'id="anneaux"' not in page, 'formulaire')
        exiger(b'id="anneaux"' not in visiter('/data/offres.json','application/json'), 'donnees')
    except Exception:
        for nom in reversed(ordre):
            cible = prive/nom
            if not cible.exists() or somme(cible.read_bytes()) != attendu[nom]:
                continue
            if avant[nom] is None:
                cible.unlink()
            else:
                atomique(cible,(lot/('avant-'+nom)).read_bytes())
        raise


with (prive/'changement.lock').open('a') as verrou:
    fcntl.flock(verrou,fcntl.LOCK_EX)
    if not preuve.exists():
        try:
            appliquer()
            bilan = {'ok':True, 'porte':401, 'salleAnonyme':401, 'catalogueAnonyme':401}
        except Exception as e:
            raisons = {'liste','dossier','origine','lien','version','transport','sauvegarde','relecture','porte','formulaire','donnees'}
            bilan = {'ok': False, 'etape':str(e) if str(e) in raisons else type(e).__name__}
        atomique(preuve, json.dumps(bilan).encode())
