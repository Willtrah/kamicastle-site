"""Recette HTTPS du kit installé, côté client. Jeu de données entièrement synthétique."""
import http.client
from http.cookies import SimpleCookie
import os
from pathlib import Path
import re
import ssl
import sys

port, dossier = int(sys.argv[1]), Path(sys.argv[2])
context = ssl.create_default_context(cafile=str(dossier/"cert.pem"))
jar = {}
effectues = []


def requete(chemin, donnees=None, methode=None, navigateur=True, entetes=None):
    from urllib.parse import urlencode
    h = {"Host": "kamicastle.art", "Accept": "text/html" if navigateur else "application/octet-stream"}
    if jar:
        h["Cookie"] = "; ".join(k+"="+v for k, v in jar.items())
    if donnees is not None:
        h["Content-Type"] = "application/x-www-form-urlencoded"
    h.update(entetes or {})
    c = http.client.HTTPSConnection("localhost", port, context=context, timeout=8)
    c.request(methode or ("POST" if donnees is not None else "GET"), chemin,
              urlencode(donnees).encode() if donnees is not None else None, h)
    rep = c.getresponse()
    status, headers, contenu = rep.status, rep.headers, rep.read()
    c.close()
    for s in headers.get_all("Set-Cookie") or []:
        cookie = SimpleCookie(s)
        for nom, m in cookie.items():
            assert m["secure"] and m["httponly"] and m["samesite"] == "Lax" and m["path"] == "/" and not m["domain"]
            if m.value:
                jar[nom] = m.value
            else:
                jar.pop(nom, None)
    return status, headers, contenu


def verifier(nom, ok):
    if not ok:
        raise AssertionError(nom)
    effectues.append(nom)
    print("OK", nom, flush=True)


def formulaire():
    code, _, page = requete("/porte-kami.php")
    champ = re.search(rb'name="forme" value="([a-f0-9]{48})"', page)
    assert champ, ("formulaire", code)
    return champ[1].decode()


if __name__ == "__main__":
    pwd = (dossier/"mot-jetable").read_text().strip()
    code, headers, page = requete("/")
    verifier("Porte côté serveur, un champ visible", code == 401 and page.count(b'type="password"') == 1 and b'name="username"' not in page)
    for route in ["/index.html", "/assets/style.css", "/data/offres.json", "/chambre/facade.php", "/enfant/page.txt"]:
        code, headers, corps = requete(route, navigateur=False)
        verifier("Accès anonyme refusé "+route, code == 401 and b"KAMI_FIXTURE" not in corps)
    code, headers, js = requete("/sw.js", navigateur=False)
    verifier("Ancien worker remplacé sans session", code == 200 and b"caches.delete('kami-v1')" in js and b"addEventListener('fetch'" not in js)
    code, _, _ = requete("/porte-kami.php", {"mot":pwd, "forme":"absente"})
    verifier("Formulaire expiré refusé", code == 403)
    forme = formulaire()
    code, _, _ = requete("/porte-kami.php", {"mot":pwd+"x", "forme":forme})
    verifier("Mot de passe incorrect refusé", code == 401 and "__Host-Kami" not in jar)
    code, headers, _ = requete("/porte-kami.php", {"mot":pwd, "forme":forme})
    verifier("Session HTTPS émise après vérification", code == 303 and headers.get("Location") == "/" and "__Host-Kami" in jar)
    salle = "/porte-kami.php?arrivee=emeraude"
    code, entetes, contenu = requete(salle)
    nonce = re.search(rb'<script nonce="([A-Za-z0-9+/=]+)">', contenu)
    verifier("Salle de jeu protégée et script autorisé par requête", code == 200 and nonce
             and ("'nonce-"+nonce[1].decode()+"'") in entetes["Content-Security-Policy"]
             and b"__KAMI_NONCE__" not in contenu and "no-store" in entetes["Cache-Control"])
    for route in ["/", "/assets/style.css", "/data/offres.json", "/chambre/facade.php", "/enfant/page.txt"]:
        code, headers, corps = requete(route)
        verifier("Ressource autorisée "+route, code == 200 and b"KAMI_FIXTURE" in corps and "no-store" in ",".join(headers.get_all("Cache-Control") or []))
    code, _, contenu = requete("/chambre/facade.php", {"essai":"manuel"})
    verifier("POST application transmis à PHP", code == 200 and b"manuel" in contenu)
    verifier("Restriction enfant préservée", requete("/chambre/interdit.txt")[0] == 403)
    code, _, part = requete("/assets/style.css", entetes={"Range":"bytes=0-3"})
    verifier("Lecture partielle native conservée", code == 206 and len(part)==4)
    ancien = jar["__Host-Kami"]
    code, _, _ = requete("/porte-kami.php", {"sortir":"1", "forme":formulaire()})
    jar["__Host-Kami"] = ancien
    verifier("Session révoquée aussi côté serveur", code == 303 and requete("/data/offres.json", navigateur=False)[0] == 401)
    code, _, contenu = requete(salle)
    verifier("La salle fermée rend uniquement le formulaire", code == 401 and b'type="password"' in contenu and b'id="anneaux"' not in contenu)
    code, entetes, _ = requete("/porte-kami.php", {"mot":pwd, "forme":formulaire(), "destination":"emeraude"})
    verifier("Le choix du jeu ouvre sa route fixe", code == 303 and entetes.get("Location") == salle)
    requete("/porte-kami.php", {"sortir":"1", "forme":formulaire()})
    jar.clear()
    forme = formulaire()
    for n in range(3):
        assert requete("/porte-kami.php", {"mot":pwd+"x","forme":forme})[0] == 401
    code, h, _ = requete("/porte-kami.php", {"mot":pwd, "forme":forme})
    verifier("Limitation effective même après changement de cookie", code == 429 and h.get("Retry-After") == "600")
