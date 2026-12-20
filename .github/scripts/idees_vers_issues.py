"""Index anonyme. Aucun contenu ni identifiant privé dans les tickets ou journaux."""
import hashlib
import json
import os
import subprocess
import urllib.parse
import urllib.request


class SansRedirection(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def lire(action, **params):
    params["dir"] = "/home/jaunbxbm/kami_prive"
    req = urllib.request.Request(
        "https://server702.web-hosting.com:2083/execute/Fileman/" + action,
        data=urllib.parse.urlencode(params).encode(),
        headers={"Authorization": "cpanel jaunbxbm:" + os.environ["CPANEL_TOKEN"]})
    with urllib.request.build_opener(SansRedirection()).open(req, timeout=30) as rep:
        doc = json.load(rep)
    if doc.get("status") != 1:
        raise SystemExit("Lecture privée impossible. Index inchangé.")
    return doc["data"]


def gh(*args):
    return subprocess.check_output(["gh", *args], text=True)


fichiers = lire("list_files")
if not isinstance(fichiers, list) or not fichiers:
    raise SystemExit("Répertoire privé non vérifiable.")
if not any(f["file"] == "idees.json" for f in fichiers):
    print("Répertoire vérifié. Aucune boîte créée sur ce serveur.")
    raise SystemExit(0)
idees = json.loads(lire("get_file_content", file="idees.json")["content"])
if not isinstance(idees, list) or not all(isinstance(i, dict) and isinstance(i.get("id"), str)
                                          and i["id"] and isinstance(i.get("fait"), bool) for i in idees):
    raise SystemExit("Boîte illisible. Index inchangé.")
label = "idée de Kami"
gh("label", "create", label, "--color", "F48FB1", "--force")
tickets = gh("issue", "list", "--label", label, "--state", "all", "--limit", "10000", "--json", "body")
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
