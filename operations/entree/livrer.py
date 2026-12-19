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
chargeur = api('Fileman/get_file_content', dir=web, file='porte-kami.php',
              from_charset='iso-8859-1', to_charset='utf-8',
              update_html_document_encoding=0)['content'].encode('latin1').decode('utf-8','replace')
diag('DIAG taille', len(contenu), 'sha256', hashlib.sha256(contenu).hexdigest()[:16])
for mot in ['emeraude','destination','arrivee','Location','header(','session','mot','seuil-celeste','hirondelle','anneau','Lune','Plume']:
    pass
hits=[(i,l.strip()) for i,l in enumerate(chargeur.splitlines(),1) if any(x in l for x in ('destination','arrivee','chambre','include','require','header(','Location','page.php'))]
diag('DIAG chargeur lignes', len(chargeur.splitlines()), 'hits', len(hits))
for j in range(0,min(len(hits),21),3):
    diag('DIAG chargeur', ' | '.join(f"{i}:{re.sub(r'[^A-Za-z0-9_.$=<>!?/:#@()\[\]{};,&+*-]', ' ', l)[:170]}" for i,l in hits[j:j+3]))
diag('DIAG fin, aucune écriture serveur.')

