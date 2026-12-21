"""Index anonyme. Aucun contenu ni identifiant privé dans les tickets ou journaux."""
import hashlib
import http.client
import json
import os
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request


class SansRedirection(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def lire(action, **params):
    if action not in ("list_files", "get_file_content"):
        raise ValueError("Seules les lectures sont permises.")
    params["dir"] = "/home/jaunbxbm/kami_prive"
    req = urllib.request.Request(
        "https://server702.web-hosting.com:2083/execute/Fileman/" + action,
        data=urllib.parse.urlencode(params).encode(),
        headers={"Authorization": "cpanel jaunbxbm:" + os.environ["CPANEL_TOKEN"]})
    # Les deux requêtes Fileman sont des lectures, même si leurs paramètres
    # passent dans le corps HTTP. Une écriture GitHub ne passe jamais ici.
    client = urllib.request.build_opener(SansRedirection())
    for essai in range(1, 4):
        brut = b""
        try:
            with client.open(req, timeout=30) as rep:
                brut = rep.read()
            doc = json.loads(brut)
        except urllib.error.HTTPError as erreur:
            erreur.close()
            motif = f"HTTP {erreur.code}"
            if erreur.code not in (408, 429, 500, 502, 503, 504):
                raise SystemExit(f"Lecture {action} refusée ({motif}). Index inchangé.") from None
        except (urllib.error.URLError, TimeoutError, ConnectionError, http.client.IncompleteRead):
            motif = "connexion interrompue"
        except ValueError:
            motif = "réponse vide" if not brut.strip() else "réponse non JSON"
        else:
            if not isinstance(doc, dict) or doc.get("status") != 1 or "data" not in doc:
                raise SystemExit(f"Lecture {action} non confirmée. Index inchangé.")
            return doc["data"]

        # Aucun extrait de réponse, nom de fichier privé ou en-tête dans les logs.
        message = f"Lecture {action}, tentative {essai}/3, {motif}."
        if essai == 3:
            raise SystemExit(message + " Index inchangé.")
        print("::warning::" + message)
        time.sleep(5 * essai)


def gh(*args):
    return subprocess.check_output(["gh", *args], text=True)


def main():
    fichiers = lire("list_files")
    if (not isinstance(fichiers, list) or not fichiers
            or not all(isinstance(f, dict) and isinstance(f.get("file"), str) for f in fichiers)):
        raise SystemExit("Répertoire privé non vérifiable.")
    if not any(f["file"] == "idees.json" for f in fichiers):
        print("Répertoire vérifié. Aucune boîte créée sur ce serveur.")
        return
    boite = lire("get_file_content", file="idees.json")
    try:
        idees = json.loads(boite["content"])
    except (ValueError, KeyError, TypeError):
        raise SystemExit("Boîte illisible. Index inchangé.") from None
    if not isinstance(idees, list) or not all(isinstance(i, dict) and isinstance(i.get("id"), str)
                                              and i["id"] and isinstance(i.get("fait"), bool) for i in idees):
        raise SystemExit("Boîte illisible. Index inchangé.")
    if not any(not i["fait"] for i in idees):
        print(len(idees), "entrées vérifiées, aucune idée active.")
        return
    label = "idée de Kami"
    gh("label", "create", label, "--color", "F48FB1", "--force")
    tickets = gh("issue", "list", "--label", label, "--state", "all", "--limit", "10000", "--json", "body")
    # Un historique incomplet ne permet pas de garantir le dédoublonnage.
    try:
        index = json.loads(tickets)
    except ValueError:
        raise SystemExit("Historique GitHub illisible. Aucun ticket créé.") from None
    if (not isinstance(index, list) or len(index) >= 10000
            or not all(isinstance(t, dict) and isinstance(t.get("body"), str) for t in index)):
        raise SystemExit("Historique GitHub incomplet. Aucun ticket créé.")
    n = 0
    for idee in idees:
        ident = idee["id"]
        ref = hashlib.sha256(("kami:idee:" + ident).encode()).hexdigest()[:24]
        if idee["fait"] or ref in tickets or ident in tickets:
            continue
        gh("issue", "create", "--label", label, "--title", "Idée à examiner · " + ref[:8],
           "--body", "Consulter la boîte privée de la Chambre. Aucun texte transféré.\n<!-- idee:" + ref + " -->")
        tickets += ref
        n += 1
    print(len(idees), "entrées vérifiées,", n, "nouveaux repères anonymes.")


if __name__ == "__main__":
    main()
