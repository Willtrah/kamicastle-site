"""Compare l'accueil public à celui du vhost joignable sur le serveur de publication."""
import hashlib
import http.client
import socket
import ssl

DOMAINE = "kamicastle.art"
ORIGINE = "server702.web-hosting.com"


def adresses(hote):
    return sorted({r[4][0] for r in socket.getaddrinfo(hote, 443, type=socket.SOCK_STREAM)})


def accueil(adresse):
    with socket.create_connection((adresse, 443), 8) as raw:
        with ssl.create_default_context().wrap_socket(raw, server_hostname=DOMAINE) as tls:
            tls.sendall(("GET / HTTP/1.1\r\nHost: "+DOMAINE+"\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n").encode())
            rep = http.client.HTTPResponse(tls)
            rep.begin()
            contenu = rep.read(2_000_001)
            if len(contenu) > 2_000_000:
                raise ValueError("Accueil trop volumineux pour la comparaison.")
            return rep.status, hashlib.sha256(contenu).hexdigest()


if __name__ == "__main__":
    try:
        public, serveur = adresses(DOMAINE), adresses(ORIGINE)
        print("IP communes au domaine et au serveur de publication :", sorted(set(public) & set(serveur)))
        a, b = accueil(DOMAINE), accueil(serveur[0])
        print("Accueil public (statut et SHA-256) :", *a)
        print("Même Host et même SNI sur le serveur de publication :", *b)
        print("Réponses identiques :", a == b)
    except (OSError, ValueError, http.client.HTTPException) as exc:
        print("Observation indisponible :", type(exc).__name__)
