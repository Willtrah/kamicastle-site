"""Chambre unifiée : le seuil mène uniquement à Genesis #emeraude.

Sauvegarde privée préalable de porte.php et page.php, transformation
stricte par motifs exacts, php -l, contrôle 401, restauration si échec.
Aucun contenu privé ni secret n'est affiché.
"""
import hashlib, json, os, re, secrets, subprocess, tempfile, time
import urllib.error, urllib.parse, urllib.request
from pathlib import Path, PurePosixPath

def diag(*args):
    ligne = ' '.join(str(a) for a in args)
    print(ligne, flush=True)
    print('::notice title=SEUIL::' + ligne.replace('%', '%25'), flush=True)

def exiger(ok, raison):
    if not ok:
        raise RuntimeError(raison)

class SansRedirection(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

client = urllib.request.build_opener(SansRedirection())
racine = Path(__file__).resolve().parents[2]
ancien = (racine / '.github/workflows/cpanel.yml').read_text()
m = re.search(r'^\s*export CP_USER=([a-z0-9]+) CP_HOST=(https://[a-z0-9.-]+\.web-hosting\.com:2083)\s*$', ancien, re.M)
exiger(m is not None, 'Configuration cPanel introuvable.')
compte, hote = m.groups()
jeton = os.environ.pop('CPANEL_TOKEN')

def transmettre(route, corps, type_contenu):
    req = urllib.request.Request(hote + route, data=corps, headers={
        'Authorization': 'cpanel ' + compte + ':' + jeton,
        'Content-Type': type_contenu})
    with client.open(req, timeout=90) as r:
        return json.load(r)

def api(route, **params):
    r = transmettre('/execute/' + route,
                    urllib.parse.urlencode(params).encode(),
                    'application/x-www-form-urlencoded')
    exiger(r.get('status') == 1, 'cPanel a refusé ' + route)
    return r['data']

web = api('DomainInfo/single_domain_data', domain='kamicastle.art')['documentroot']
exiger(web == '/home/' + compte + '/kami-chateau-genesis', 'Racine inattendue')
prive = str(PurePosixPath(web).parent / '.kami-porte-genesis')

def lire(fichier):
    return api('Fileman/get_file_content', dir=prive, file=fichier,
               from_charset='iso-8859-1', to_charset='utf-8',
               update_html_document_encoding=0)['content'].encode('latin1')

def envoyer(fichier, contenu, ecraser):
    b = 'Kami' + secrets.token_hex(18)
    champs = {'dir': prive, 'overwrite': '1' if ecraser else '0'}
    debut = ''.join('--' + b + '\r\nContent-Disposition: form-data; name="' + cle + '"\r\n\r\n' + val + '\r\n'
                    for cle, val in champs.items())
    debut += '--' + b + '\r\nContent-Disposition: form-data; name="file-1"; filename="' + fichier + '"\r\nContent-Type: application/octet-stream\r\n\r\n'
    r = transmettre('/execute/Fileman/upload_files',
                    debut.encode() + contenu + ('\r\n--' + b + '--\r\n').encode(),
                    'multipart/form-data; boundary=' + b)
    exiger(r.get('status') == 1, 'Transfert refusé ' + fichier)
    exiger(lire(fichier) == contenu, 'Relecture différente ' + fichier)

def php_lint(contenu, nom):
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / nom
        p.write_bytes(contenu)
        subprocess.run(['php', '-l', str(p)], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def controle():
    for chemin in ('/', '/porte-kami.php?arrivee=emeraude'):
        url = 'https://kamicastle.art' + chemin + ('&' if '?' in chemin else '?') + 'controle=' + secrets.token_hex(6)
        try:
            reponse = client.open(urllib.request.Request(url, headers={'Cache-Control': 'no-cache'}), timeout=15)
        except urllib.error.HTTPError as e:
            reponse = e
        with reponse:
            exiger(reponse.status == 401, 'Statut seuil inattendu ' + str(reponse.status))
            exiger(reponse.headers.get('X-Kami-Porte') == '1', 'En-tête porte absent')
            page = reponse.read(900000)
            exiger(b'id="mot"' in page, 'Formulaire mot de passe absent')
            exiger(b'name="destination" value="emeraude"' in page, 'Bouton Chambre absent')
            exiger(b'arrivee=emeraude' not in page, 'Ancien lien Chambre encore proposé')

porte_avant = lire('porte.php')
page_avant = lire('page.php')
diag('SEUIL porte sha', hashlib.sha256(porte_avant).hexdigest()[:12],
     'page sha', hashlib.sha256(page_avant).hexdigest()[:12])

if b'chambre-unifiee-genesis' in porte_avant and b'chambre-unifiee-genesis' in page_avant:
    controle()
    diag('SEUIL déjà unifié, contrôle 401 OK.')
    raise SystemExit(0)

# --- Transformation stricte porte.php ---
porte = porte_avant
motif_destination = re.compile(rb"(\$arrivee\s*=\s*)'/porte-kami\.php\?arrivee=emeraude'(;)")
exiger(len(motif_destination.findall(porte)) == 1, 'Motif destination emeraude introuvable ou multiple')
porte = motif_destination.sub(rb"\1'/#emeraude'\2", porte, count=1)

motif_salle = re.compile(
    rb"(if\s*\(\$admis\s*&&\s*\$chambre\s*&&\s*in_array\(\$methode,\s*\[['\"]GET['\"],\s*['\"]HEAD['\"]\],\s*true\)\)\s*\{)")
exiger(len(motif_salle.findall(porte)) == 1, 'Motif ancienne salle introuvable ou multiple')
porte = motif_salle.sub(
    rb"\1\n    // chambre-unifiee-genesis : ancienne salle remplacee par Genesis.\n"
    rb"    header('Location: /#emeraude', true, 303);\n    exit;",
    porte, count=1)
exiger(b'chambre-unifiee-genesis' in porte, 'Marqueur porte absent')

# --- Transformation stricte page.php ---
page = page_avant
exiger(page.count(b'href="/porte-kami.php?arrivee=emeraude"') == 1,
       'Lien admis ancienne Chambre introuvable ou multiple')
page = page.replace(b'href="/porte-kami.php?arrivee=emeraude"',
                    b'href="/#emeraude"', 1)
exiger(b'arrivee=emeraude' not in page, 'Ancien lien encore présent page')
page = page.replace(b'<!doctype html>',
                    b'<!doctype html>\n<!-- chambre-unifiee-genesis -->', 1)
exiger(b'chambre-unifiee-genesis' in page, 'Marqueur page absent')

php_lint(porte, 'porte.php')
php_lint(page, 'page.php')
diag('SEUIL php -l OK porte et page.')

# --- Sauvegardes privées ---
sauvegardes = {}
for nom, contenu in (('porte', porte_avant), ('page', page_avant)):
    sauvegarde = 'avant-chambre-unifiee-' + nom + '-' + hashlib.sha256(contenu).hexdigest()[:12] + '.php'
    sauvegardes[nom] = sauvegarde
    fichiers = {v['file'] for v in api('Fileman/list_files', dir=prive, show_hidden=1)}
    if sauvegarde not in fichiers:
        envoyer(sauvegarde, contenu, ecraser=False)
    exiger(lire(sauvegarde) == contenu, 'Sauvegarde différente ' + nom)
diag('SEUIL sauvegardes privées vérifiées', sauvegardes['porte'], sauvegardes['page'])

# --- Publication avec restauration ---
try:
    envoyer('porte.php', porte, ecraser=True)
    envoyer('page.php', page, ecraser=True)
    derniere = None
    for i in range(5):
        try:
            controle()
            derniere = None
            break
        except Exception as e:
            derniere = e
            time.sleep(4)
    if derniere is not None:
        raise derniere
except Exception:
    diag('SEUIL échec, restauration des originaux.')
    if lire('porte.php') != porte_avant:
        envoyer('porte.php', porte_avant, ecraser=True)
    if lire('page.php') != page_avant:
        envoyer('page.php', page_avant, ecraser=True)
    diag('SEUIL originaux restaurés.')
    raise

diag('SEUIL unifié : destination et arrivee emeraude mènent à Genesis #emeraude, contrôle 401 OK.')
