"""Comparer des ressources publiques par HTTPS sans enregistrer les réponses."""
import hashlib
import http.client
from pathlib import Path
import re
import socket
import ssl

DOMAINE = "kamicastle.art"
ORIGINE = "server702.web-hosting.com"


def adresses(hote):
    return sorted({r[4][0] for r in socket.getaddrinfo(hote, 443, type=socket.SOCK_STREAM)})


def lire(adresse, chemin):
    with socket.create_connection((adresse, 443), 8) as raw:
        with ssl.create_default_context().wrap_socket(raw, server_hostname=DOMAINE) as tls:
            tls.sendall(("GET "+chemin+" HTTP/1.1\r\nHost: "+DOMAINE+"\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n").encode())
            rep = http.client.HTTPResponse(tls)
            rep.begin()
            contenu = rep.read(4_000_001)
            if len(contenu) > 4_000_000:
                raise ValueError("Ressource trop volumineuse.")
            return rep.status, rep.getheader("Content-Type", "").split(";")[0], contenu


def empreinte(b):
    return hashlib.sha256(b).hexdigest()


def comparer(chemin, paire):
    a,b = paire
    print(chemin, "public", a[0], a[1], empreinte(a[2]), "| serveur", b[0], b[1], empreinte(b[2]))
    return a[0] == b[0] == 200 and a[1] == b[1] and a[2] == b[2]


if __name__ == "__main__":
    try:
        public, serveur = adresses(DOMAINE), adresses(ORIGINE)
        print("IP communes au domaine et au serveur de publication :", sorted(set(public) & set(serveur)))
        def paire(chemin):
            return [lire(adresse, chemin) for adresse in (DOMAINE, serveur[0])]
        pages = paire("/")
        print("Accueils identiques :", comparer("/", pages))
        bundles = [set(re.findall(rb'(?:src|href)="(/?assets/[a-zA-Z0-9._/-]+\.(?:js|css))"', p[2])) for p in pages]
        communs = sorted(bundles[0] & bundles[1])
        print("Bundles de l’accueil public, de l’origine et communs :", len(bundles[0]), len(bundles[1]), len(communs))
        if communs:
            chemin="/"+communs[0].decode().lstrip("/")
            print("Même bundle JS/CSS vérifié :", comparer(chemin, paire(chemin)))
        workers=paire("/sw.js")
        print("Même service worker vérifié :", comparer("/sw.js",workers))
        connu=Path(__file__).resolve().parents[1]/"client/public/sw.js"
        if connu.is_file():
            print("Worker identique au fichier versionné (public, serveur) :", [w[2]==connu.read_bytes() for w in workers])
    except (OSError, ValueError, http.client.HTTPException) as exc:
        print("Observation indisponible :", type(exc).__name__)
