"""Transporter uniquement la présentation de la porte au moyen du compte cPanel déjà configuré."""
import hashlib
import json
import os
import re
import secrets
import time
import urllib.parse
import urllib.request
import subprocess, tempfile, urllib.error
from pathlib import Path, PurePosixPath


def exiger(ok, raison):
    if not ok:
        raise RuntimeError(raison)


class SansRedirection(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None


client = urllib.request.build_opener(SansRedirection())
racine = Path(__file__).resolve().parents[2]
# La configuration opérationnelle préexistante désigne déjà le compte et son hôte.
ancien = (racine/'.github/workflows/cpanel.yml').read_text()
m = re.search(r'^\s*export CP_USER=([a-z0-9]+) CP_HOST=(https://[a-z0-9.-]+\.web-hosting\.com:2083)\s*$',ancien,re.M)
exiger(m is not None,'Configuration cPanel introuvable.')
compte, hote = m.groups()
jeton = os.environ.pop('CPANEL_TOKEN')


def transmettre(route,corps,type_contenu):
    req=urllib.request.Request(hote+route, data=corps, headers={
        'Authorization':'cpanel '+compte+':'+jeton,'Content-Type':type_contenu})
    with client.open(req,timeout=90) as r:
        return json.load(r)


def api(route,**params):
    r=transmettre('/execute/'+route, urllib.parse.urlencode(params).encode(),'application/x-www-form-urlencoded')
    exiger(r.get('status')==1, 'cPanel a refusé '+route)
    return r['data']




# L'édition vérifiée de Genesis VIII est la seule base autorisée.
empreinte = '6c67dbb9013bdd3d9a4a50d4dee353a3bffe24e301333c4be88432a54bfb012e'
web = api('DomainInfo/single_domain_data',domain='kamicastle.art')['documentroot']
exiger(web == '/home/'+compte+'/kami-chateau-genesis', 'Racine inattendue')
prive = str(PurePosixPath(web).parent/'.kami-porte-genesis')
nom = 'page.php'
avant = 'avant-grande-entree-'+empreinte[:12]+'.php'


def lire(fichier):
    exiger(fichier in (nom,avant),'Nom de fichier')
    return api('Fileman/get_file_content',dir=prive,file=fichier,from_charset='iso-8859-1',
               to_charset='utf-8',update_html_document_encoding=0)['content'].encode('latin1')


def envoyer(fichier, contenu):
    exiger(fichier in (nom,avant),'Nom de fichier')
    b='Kami'+secrets.token_hex(18)
    champs={'dir':prive,'overwrite':'1' if fichier==nom else '0'}
    debut=''.join('--'+b+'\r\nContent-Disposition: form-data; name="'+cle+'"\r\n\r\n'+val+'\r\n'
                  for cle,val in champs.items())
    debut+='--'+b+'\r\nContent-Disposition: form-data; name="file-1"; filename="'+fichier+'"\r\nContent-Type: application/octet-stream\r\n\r\n'
    r=transmettre('/execute/Fileman/upload_files',debut.encode()+contenu+('\r\n--'+b+'--\r\n').encode(),
                  'multipart/form-data; boundary='+b)
    exiger(r.get('status')==1,'Transfert refusé')
    exiger(lire(fichier)==contenu,'Relecture différente')


def controle(nouvelle):
    for chemin in ('/', '/porte-kami.php?arrivee=emeraude', '/data/offres.json'):
        url='https://kamicastle.art'+chemin+('&' if '?' in chemin else '?')+'controle='+secrets.token_hex(6)
        try:
            reponse=client.open(urllib.request.Request(url,headers={'Cache-Control':'no-cache',
                'Accept':'application/json' if chemin.endswith('json') else 'text/html'}),timeout=15)
        except urllib.error.HTTPError as e:
            reponse=e
        with reponse:
            exiger(reponse.status==401 and reponse.headers.get('X-Kami-Porte')=='1','Réponse privée inattendue')
            if not chemin.endswith('json'):
                page=reponse.read(800000)
                exiger(b'name="destination" value="emeraude"' in page and b'id="mot"' in page,'Formulaire absent')
                if nouvelle:
                    exiger(b'seuil-celeste' in page and b'class="insigne"' in page,'Rendu non actualisé')


def publier():
    original=lire(nom)
    if b'seuil-celeste' in original:
        controle(True)
        print('Seuil déjà en ligne.')
        return
    exiger(hashlib.sha256(original).hexdigest()==empreinte,'Le gabarit a évolué, aucun transfert.')
    print('Gabarit Genesis VIII confirmé.',flush=True)
    with tempfile.TemporaryDirectory() as d:
        src=Path(d)/'actuel.php'
        dest=Path(d)/'rendu.php'
        src.write_bytes(original)
        subprocess.run(['node',str(racine/'source/scripts/seuil.mjs'),str(src),str(dest)],check=True)
        subprocess.run(['php','-l',str(dest)],check=True)
        nouveau=dest.read_bytes()
    def php(contenu):
        return re.findall(rb'<\?.*?\?>',contenu,re.S)
    exiger(php(original)==php(nouveau) and re.findall(rb'<form.*?</form>',original,re.S)==re.findall(rb'<form.*?</form>',nouveau,re.S),
           'Le PHP et les formulaires doivent rester identiques')
    controle(False)
    fichiers = {v['file']:v for v in api('Fileman/list_files',dir=prive,show_hidden=1) if v['file'] in (nom,avant)}
    exiger(fichiers[nom]['type']=='file','Type inattendu')
    if avant not in fichiers:
        envoyer(avant,original)
    exiger(lire(avant)==original and lire(nom)==original,'Sauvegarde ou version inattendue')
    print('Sauvegarde privée vérifiée.',flush=True)
    try:
        envoyer(nom,nouveau)
        for i in range(5):
            try:
                controle(True)
                break
            except Exception:
                if i==4:
                    raise
                time.sleep(4)
    except Exception:
        if lire(nom)==nouveau:
            envoyer(nom,original)
            print('Présentation précédente rétablie.')
        raise
    print('Accueil et Émeraude actualisés. Accès privé vérifié.')


publier()
