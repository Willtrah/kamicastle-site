"""Diagnostic structurel du gabarit privé, sans écriture serveur ni fuite de contenu."""
import hashlib, json, os, re, urllib.parse, urllib.request
from pathlib import Path, PurePosixPath

lignes=[]
import atexit
def _resume():
    resume=os.environ.get('GITHUB_STEP_SUMMARY')
    if resume and lignes:
        with open(resume,'a',encoding='utf-8') as f:
            f.write('```text\n'+'\n'.join(lignes)+'\n```\n')
atexit.register(_resume)
def diag(*args):
    ligne=' '.join(str(a) for a in args)
    lignes.append(ligne)
    print(ligne)
    print('::notice title=DIAG::'+ligne.replace('%','%25').replace('\r','%0D').replace('\n','%0A'))
def exiger(ok, raison):
    if not ok: raise RuntimeError(raison)

racine = Path(__file__).resolve().parents[2]
ancien = (racine/'.github/workflows/cpanel.yml').read_text()
m = re.search(r'^\s*export CP_USER=([a-z0-9]+) CP_HOST=(https://[a-z0-9.-]+\.web-hosting\.com:2083)\s*$', ancien, re.M)
exiger(m is not None, 'Configuration cPanel introuvable.')
compte, hote = m.groups()
jeton = os.environ.pop('CPANEL_TOKEN')

def api(route, **params):
    req = urllib.request.Request(hote+'/execute/'+route,
        data=urllib.parse.urlencode(params).encode(),
        headers={'Authorization':'cpanel '+compte+':'+jeton,
                 'Content-Type':'application/x-www-form-urlencoded'})
    with urllib.request.urlopen(req, timeout=90) as r:
        rep = json.load(r)
    exiger(rep.get('status')==1, 'cPanel a refusé '+route)
    return rep['data']

web = api('DomainInfo/single_domain_data', domain='kamicastle.art')['documentroot']
exiger(web == '/home/'+compte+'/kami-chateau-genesis', 'Racine inattendue')
prive = str(PurePosixPath(web).parent/'.kami-porte-genesis')
contenu = api('Fileman/get_file_content', dir=prive, file='page.php',
              from_charset='iso-8859-1', to_charset='utf-8',
              update_html_document_encoding=0)['content'].encode('latin1')
texte = contenu.decode('utf-8', 'replace')
diag('DIAG taille', len(contenu), 'sha256', hashlib.sha256(contenu).hexdigest()[:16])
for mot in ['emeraude','destination','arrivee','Location','header(','session','mot','seuil-celeste','hirondelle','anneau','Lune','Plume']:
    diag('DIAG compte', mot, texte.lower().count(mot.lower()))
# Structure des lignes contenant emeraude/destination : numéros + squelette sans chaînes
for i, ligne in enumerate(texte.splitlines(), 1):
    bas = ligne.lower()
    if 'emeraude' in bas or 'destination' in bas:
        squelette = re.sub(r"'[^']*'", "'S'", ligne)
        squelette = re.sub(r'"[^"]*"', '"S"', squelette)
        squelette = re.sub(r'[A-Za-zÀ-ÿ]{4,}', lambda x: x.group(0) if x.group(0).lower() in
            ('emeraude','destination','arrivee','value','name','input','hidden','form','action','method','post','get','href','button','class','type','submit','header','location','session','isset','echo','print','exit','die','if','else','elseif','switch','case','break','return','function') else 'W', squelette)
        diag('DIAG ligne', i, squelette.strip()[:220])
diag('DIAG fin, aucune écriture serveur.')

