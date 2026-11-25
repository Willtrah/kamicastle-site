"""Vérifie les étapes YAML dans un répertoire temporaire, entièrement hors réseau."""
import io,json,os,subprocess,tempfile,yaml
from pathlib import Path
from unittest.mock import patch
base=Path(__file__).resolve().parents[1]/'workflows'
pub=yaml.safe_load((base/'publier.yml').read_text())['jobs']['publier']['steps']
collecte=yaml.safe_load((base/'collecter-annonces.yml').read_text())['jobs']['collecter']['steps'][0]['run']
pre=next(e['run'] for e in pub if e.get('name','').startswith('Exiger'))
livre=next(e['run'] for e in pub if e.get('name','').startswith('Mettre en ligne'))
cPanel=next(e['run'] for e in pub if e.get('name','').startswith('Identifier')).split("\n",1)[1].rsplit('\nPY',1)[0]
def fichier(p,texte):
 p.write_text(texte); p.chmod(0o700)
def commande(d,texte,e):
 return subprocess.run(['bash','-c',texte],cwd=d,env=e,capture_output=True,text=True).returncode
resultats=[]
with tempfile.TemporaryDirectory() as t:
 d=Path(t)
 fichier(d/'curl',"""#!/bin/bash
if [[ ${PERDRE_APRES:-0} == 1 && -f "$RUNNER_TEMP/transfert" ]]; then STATUT=200; fi
while (($#)); do if [[ $1 == -D ]]; then shift; out=$1; fi; shift; done
printf 'X-Kami-Porte: %s\r\n' "${MARQUE:-1}" > "$out"
printf '%s' "${STATUT:-401}"
""")
 fichier(d/'lftp',"""#!/bin/bash
if [[ "$*" == *"cls -1a"* ]]; then echo "${LISTE:-porte-kami.php}"; exit 0; fi
if [[ "$*" == *"mirror -R"* ]]; then echo oui > "$RUNNER_TEMP/transfert"; exit 0; fi
exit 2
""")
 e={**os.environ,'PATH':str(d)+':'+os.environ['PATH'],'RUNNER_TEMP':str(d),'GITHUB_RUN_ID':'essai','KAMI_FTP_UTILISATEUR':'depot@kamicastle.art','KAMI_FTP_MOT_DE_PASSE':'fixture-locale'}
 for nom,code,marque,ok in [('porte attendue','401','1',True),('site ouvert','200','1',False),('autre 401','401','0',False),('redirection','302','1',False)]:
  q={**e,'STATUT':code,'MARQUE':marque}
  assert (commande(d,pre,q)==0)==ok
  assert (commande(d,collecte,q)==0)==ok
  resultats.append(nom)
 for nom,liste,code,ok in [('chargeur absent','index.html','401',False),('porte perdue','porte-kami.php','200',False),('transfert borné','porte-kami.php','401',True)]:
  dist=d/'source/dist';(dist/'data').mkdir(parents=True,exist_ok=True)
  for f in ['.htaccess','porte-kami.php','data/offres.json','sw.js','index.html']:(dist/f).write_text('test')
  (d/'transfert').unlink(missing_ok=True)
  q={**e,'LISTE':liste,'STATUT':code}
  assert (commande(d,livre,q)==0)==ok
  assert (d/'transfert').exists()==ok
  if ok:assert [p.name for p in dist.rglob('*') if p.is_file()]==['index.html']
  resultats.append(nom)
 (d/'transfert').unlink(missing_ok=True)
 assert commande(d,livre,{**e,'PERDRE_APRES':'1'})!=0
 assert (d/'transfert').exists()
 resultats.append('perte de protection après transfert signalée')
 def topologie(alias,ftp_home):
  def api(self,req,timeout):
   methode=req.full_url.split('/execute/')[1]
   if methode=='DomainInfo/list_domains': donnees=dict(main_domain='principal.test',addon_domains=[] if alias else ['kamicastle.art'],sub_domains=[])
   elif methode=='DomainInfo/single_domain_data':donnees={'documentroot':'/home/jaunbxbm/'+('kamicastle.art' if b'kamicastle.art' in req.data else 'public_html')}
   elif methode=='Ftp/list_ftp':donnees=[{'user':'depot@kamicastle.art','homedir':ftp_home}]
   else:raise AssertionError(methode)
   return io.BytesIO(json.dumps({'status':1,'data':donnees}).encode())
  with patch('urllib.request.OpenerDirector.open',api),patch.dict(os.environ,{'CPANEL_TOKEN':'fixture-locale','KAMI_FTP_UTILISATEUR':'depot@kamicastle.art'}):
   try:exec(cPanel,{});return True
   except SystemExit:return False
 for nom,alias,ftp,ok in [('alias partagé',True,'/home/jaunbxbm',False),('FTP trop large',False,'/home/jaunbxbm',False),('FTP isolé',False,'/home/jaunbxbm/kamicastle.art',True)]:
  assert topologie(alias,ftp)==ok;resultats.append(nom)
assert 'Ftp/passwd' not in cPanel+livre and 'rafraichir' not in collecte
print(json.dumps({'cas':resultats,'total':len(resultats),'reseau':'simulé','succes':True},ensure_ascii=False,indent=2))
