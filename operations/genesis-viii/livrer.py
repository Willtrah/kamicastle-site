"""Transporter les trois fichiers de la porte au moyen du compte cPanel déjà configuré."""
import hashlib
import json
import os
import re
import secrets
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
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


def historique(module,fonction,**params):
    params.update(cpanel_jsonapi_user=compte,cpanel_jsonapi_apiversion=2,
                  cpanel_jsonapi_module=module,cpanel_jsonapi_func=fonction)
    r=transmettre('/json-api/cpanel',urllib.parse.urlencode(params).encode(),'application/x-www-form-urlencoded')['cpanelresult']
    exiger(not r.get('error') and str(r.get('event',{}).get('result'))=='1',module+'/'+fonction)
    return r.get('data') or []


def liste(path):
    return {v['file']:v for v in api('Fileman/list_files',dir=str(path),show_hidden=1)}


def lire(path,nom):
    return api('Fileman/get_file_content',dir=str(path),file=nom,from_charset='iso-8859-1',
               to_charset='utf-8',update_html_document_encoding=0)['content'].encode('latin1')


def deposer(path,nom,octets):
    if nom not in liste(path):
        b='Kami'+secrets.token_hex(18)
        debut=('--'+b+'\r\nContent-Disposition: form-data; name="dir"\r\n\r\n'+str(path)+'\r\n--'+b+
               '\r\nContent-Disposition: form-data; name="file-1"; filename="'+nom+'"\r\nContent-Type: application/octet-stream\r\n\r\n').encode()
        r=transmettre('/execute/Fileman/upload_files',debut+octets+('\r\n--'+b+'--\r\n').encode(),'multipart/form-data; boundary='+b)
        exiger(r.get('status')==1,'Dépôt privé refusé.')
    exiger(lire(path,nom)==octets,'Fichier privé différent '+nom)


def etat_services():
    domaines=['kamicastle.art','jaune.lol']
    racines=[api('DomainInfo/single_domain_data',domain=d)['documentroot'] for d in domaines]
    courrier=sorted(x['email'] for x in api('Email/list_pops',domain=domaines[0]) if x.get('email','').endswith('@'+domaines[0]))
    redirections=api('Email/list_forwarders',domain=domaines[0])
    def zone(d):
        return sorted((x['dname_b64'],x['record_type'],x['ttl'],tuple(x['data_b64']))
                      for x in api('DNS/parse_zone',zone=d) if x.get('type')=='record' and x.get('record_type')!='SOA')
    return racines,courrier,redirections,[zone(d) for d in domaines]


avant=etat_services()
web,jaune=map(PurePosixPath,avant[0])
exiger(web.name=='kami-chateau-genesis' and jaune==web.parent/'public_html' and len(avant[1])==3,'Rattachement à contrôler.')
prive=web.parent/'.kami-porte-genesis'
fichiers={n:(racine/'source/porte'/n).read_bytes() for n in ['chambre-emeraude.html','porte.php','page.php']}
sommes={n:hashlib.sha256(b).hexdigest() for n,b in fichiers.items()}
manifeste=json.dumps(sommes,sort_keys=True).encode()
installateur=Path(__file__).with_name('installer.py').read_bytes()
lot=prive/('edition-emeraude-'+hashlib.sha256(manifeste+installateur).hexdigest()[:16])
if lot.name not in liste(prive):
    historique('Fileman','mkdir',path=str(prive),name=lot.name,permissions='0700')
r=liste(prive)[lot.name];mode=str(r.get('mode',''))
exiger(r.get('type')=='dir' and (mode.lstrip('0')=='700' or mode.isdigit() and int(mode)&0o777==0o700),'Droits du lot privé.')
for nom,octets in fichiers.items():
    deposer(lot,'nouveau-'+nom,octets)
deposer(lot,'empreintes.json',manifeste)
deposer(lot,'installer.py',installateur)


def lignes():
    return [r for r in historique('Cron','listcron') if r.get('command')]


def cron(fonction,**params):
    r=historique('Cron',fonction,**params)
    exiger(r and all(str(x.get('status',1))=='1' for x in r),'Planification de la livraison.')


cmd='/usr/bin/python3 '+str(lot/'installer.py')+' > /dev/null 2>&1'
try:
    if 'bilan.json' not in liste(lot) and not any(x['command']==cmd for x in lignes()):
        cron('add_line',minute=str((datetime.now(timezone.utc).minute+1)%60),hour='*',day='*',month='*',weekday='*',command=cmd)
    for _ in range(45):
        if 'bilan.json' in liste(lot):
            break
        time.sleep(4)
    bilan=json.loads(lire(lot,'bilan.json'))
    print('Porte privée',json.dumps(bilan),flush=True)
    exiger(bilan.get('ok'),'Installation suspendue.')
finally:
    ligne=[x for x in lignes() if x['command']==cmd]
    if len(ligne)==1:
        cron('remove_line',line=ligne[0].get('line',ligne[0].get('count')))
    exiger(not any(x['command']==cmd for x in lignes()),'Planification temporaire restante.')
exiger(etat_services()==avant,'État des autres services à comparer.')
print('Racines, zones DNS, trois boîtes et redirections identiques avant et après la livraison.')
