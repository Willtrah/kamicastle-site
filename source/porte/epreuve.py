"""Attestation de la racine et contrôle de la session sur le nom public."""
from contextlib import contextmanager
from http.cookiejar import CookieJar
from pathlib import Path
import re
import secrets
import urllib.error
import urllib.parse
import urllib.request

ORIGINE = "https://kamicastle.art"


class SansRedirection(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Visiteur:
    def __init__(self):
        self.cookies = CookieJar()
        self.client = urllib.request.build_opener(SansRedirection(), urllib.request.HTTPCookieProcessor(self.cookies))

    def lire(self, chemin, formulaire=None):
        data = urllib.parse.urlencode(formulaire).encode() if formulaire is not None else None
        req = urllib.request.Request(ORIGINE+chemin, data=data,
                                     headers={"Cache-Control":"no-cache","User-Agent":"Kami-Recette/1.0"})
        try:
            rep = self.client.open(req, timeout=12)
        except urllib.error.HTTPError as e:
            rep = e
        with rep:
            return rep.status, rep.headers, rep.read(24000)


@contextmanager
def temoin(cible):
    # Le nom et le contenu sont indépendants. Un écho de l'URL ne valide pas la racine.
    chemin = "/kami-attestation-"+secrets.token_hex(16)+".txt"
    reponse = secrets.token_hex(32).encode()
    fichier = cible/chemin[1:]
    with fichier.open("xb") as f:
        f.write(reponse)
    try:
        fichier.chmod(0o644)
        yield chemin, reponse
    finally:
        fichier.unlink(missing_ok=True)


def exiger(test, message):
    if not test:
        raise ValueError(message)


def avant(chemin, temoin):
    etat, _, retour = Visiteur().lire(chemin)
    exiger(etat == 200 and retour == temoin, "Le domaine public ne renvoie pas le témoin de cette racine.")


def apres(chemin, temoin, mot):
    visiteur = Visiteur()
    for cible in [chemin, "/", "/data/offres.json", "/veille/veille.php?a=etat"]:
        code,h,_ = visiteur.lire(cible)
        exiger(code == 401 and h.get("X-Kami-Porte") == "1", "Une ressource n’est pas verrouillée sur le domaine public.")
    def jeton():
        _,_,page = visiteur.lire("/porte-kami.php")
        m = re.search(rb'name="forme" value="([a-f0-9]{48})"',page)
        exiger(m is not None, "Formulaire de connexion absent.")
        return m[1].decode()
    code,h,_ = visiteur.lire("/porte-kami.php", {"mot":mot,"forme":jeton()})
    exiger(code == 303 and h.get("Location") == "/", "Connexion de contrôle refusée.")
    code,h,retour = visiteur.lire(chemin)
    exiger(code == 200 and retour == temoin and "no-store" in ",".join(h.get_all("Cache-Control") or []),
           "La session ne donne pas accès au bon site sans cache.")
    code,_,_ = visiteur.lire("/porte-kami.php", {"sortir":"1","forme":jeton()})
    exiger(code == 303 and visiteur.lire(chemin)[0] == 401, "Fermeture de session non confirmée.")
