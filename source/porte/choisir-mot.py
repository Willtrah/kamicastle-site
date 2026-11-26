"""Définir le mot de passe KAMI depuis le terminal cPanel authentifié."""
import fcntl, getpass, json, os, re, secrets, subprocess, tempfile
from pathlib import Path
private = Path('/home/jaunbxbm/.kami-porte-genesis')
if Path.home().resolve() != private.parent or private.is_symlink():
    raise SystemExit('Compte cPanel inattendu.')
if not os.isatty(0):
    raise SystemExit('Ouvrir le terminal interactif cPanel.')
os.umask(0o077)
with (private / 'changement.lock').open('a') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    p = getpass.getpass('Mot de passe convenu pour le château : ')
    if not (len(p) >= 14 and len(p.encode()) <= 72) or '\0' in p or p != getpass.getpass('Confirmer le mot de passe : '):
        raise SystemExit('Saisies différentes ou longueur incorrecte (14 caractères minimum, 72 octets maximum).')
    code = '$p=stream_get_contents(STDIN);echo password_hash($p,defined("PASSWORD_ARGON2ID")?PASSWORD_ARGON2ID:PASSWORD_DEFAULT);'
    empreinte = subprocess.run(['php','-r',code],input=p.encode(),stdout=subprocess.PIPE,check=True).stdout.decode()
    if not empreinte.startswith(('$argon2id$','$2y$')):raise SystemExit('PHP a refusé le hachage.')
    with tempfile.NamedTemporaryFile(dir=str(private),delete=False) as f:
        tmp=f.name
        f.write(json.dumps({'empreinte':empreinte,'sel':secrets.token_hex(32)}).encode())
        f.flush();os.fsync(f.fileno())
    try:
        os.chmod(tmp,0o600)
        os.replace(tmp,str(private/'configuration.json'))
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
    for billet in (private/'sessions').iterdir():
        if re.fullmatch('[a-f0-9]{64}',billet.name) and billet.is_dir() and not billet.is_symlink():
            for marque in billet.iterdir():
                if re.fullmatch('[0-9]{10}',marque.name) and marque.is_file():marque.unlink()
            try:billet.rmdir()
            except OSError:pass
    print('Mot de passe enregistré. Vérification de la connexion HTTPS en cours…',flush=True)

    # Le mot passe uniquement du terminal au formulaire HTTPS habituel de KAMI.
    import http.cookiejar, time, urllib.parse, urllib.request, urllib.error
    class SansRedirection(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args):return None
    navigateur=urllib.request.build_opener(SansRedirection(),urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def requete(route,form=None):
        body=urllib.parse.urlencode(form).encode() if form else None
        req=urllib.request.Request('https://kamicastle.art'+route,data=body,headers={'Cache-Control':'no-cache','User-Agent':'Kami-Recette-Proprietaire/1'})
        try: rep=navigateur.open(req,timeout=15)
        except urllib.error.HTTPError as e:rep=e
        with rep:return rep.status,rep.headers,rep.read(24000)
    def jeton():
        c,h,b=requete('/porte-kami.php')
        m=re.search(rb'name="forme" value="([0-9a-f]{48})"',b)
        if c not in (200,401) or not m:raise RuntimeError('Le formulaire ne fournit pas son jeton.')
        return m[1].decode()
    def controle(route,code):
        c,h,b=requete(route)
        if c!=code or 'no-store' not in h.get('Cache-Control',''):raise RuntimeError('Contrôle de '+route+' : HTTP '+str(c))
        return b
    status={'date_utc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'motEnregistre':True,'connexionVerifiee':False}
    ouvert=False
    try:
        controle('/',401);controle('/data/offres.json',401)
        c,h,b=requete('/porte-kami.php',{'mot':p,'forme':jeton()})
        if c!=303 or h.get('Location')!='/':raise RuntimeError('Le formulaire a répondu HTTP '+str(c))
        ouvert=True
        controle('/',200)
        if b'"offres"' not in controle('/data/offres.json',200):raise RuntimeError('Catalogue inattendu.')
        c,h,b=requete('/porte-kami.php',{'sortir':'1','forme':jeton()})
        if c!=303:raise RuntimeError('Déconnexion non confirmée.')
        ouvert=False;controle('/',401);controle('/data/offres.json',401)
        status['connexionVerifiee']=True
        print('Vérifié avec le mot saisi : visiteur 401, connexion acceptée, catalogue 200, déconnexion 401.')
    except (OSError,RuntimeError) as e:
        print('Mot enregistré. Contrôle HTTPS à reprendre : '+str(e)[:140])
    finally:
        if ouvert:
            try:requete('/porte-kami.php',{'sortir':'1','forme':jeton()})
            except (OSError,RuntimeError):pass
        del p
        with tempfile.NamedTemporaryFile(dir=str(private),delete=False) as f:
            trace=f.name;f.write(json.dumps(status).encode());f.flush();os.fsync(f.fileno())
        os.chmod(trace,0o600);os.replace(trace,str(private/'choix-proprietaire-verifie.json'))
