import { chromium } from 'playwright';
import { expect } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const racine=fileURLToPath(new URL('..',import.meta.url));
const preuves=resolve(racine,'dist-recette/genesis-iii');
await mkdir(preuves,{recursive:true});
const chrome=await chromium.launch();
const ctx=await chrome.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
let serveur;
try {
  const page=await ctx.newPage();
  const erreurs=[];page.on('pageerror',err=>erreurs.push(err.message));
  const reseau=[];page.on('request',req=>{if(/^https?:/.test(req.url()))reseau.push(req.url());});
  await ctx.setOffline(true);
  await page.goto(pathToFileURL(resolve(racine,'dist-recette/Les_deux_Kami.html')).href);
  const bouton=nom=>page.getByRole('button',{name:nom,exact:true});
  const offres=page.getByRole('link',{name:'Offres',exact:true});
  await bouton('Connecter le Nexus').click();
  await bouton('Demander aux Kami').click();
  await expect(bouton('Autoriser le repère')).toBeVisible();
  const encre=page.getByRole('slider',{name:'Comparer les encres'});
  await expect(encre).toHaveValue('50');
  await encre.focus();
  await encre.press('Home');
  await expect(encre).toHaveAttribute('aria-valuetext','0 % de l’encre de Dark Kami');
  await encre.press('End');
  await expect(encre).toHaveAttribute('aria-valuetext','100 % de l’encre de Dark Kami');
  await expect(offres).not.toHaveAttribute('data-soulseed-repere',/.+/);
  await page.screenshot({path:resolve(preuves,'accord-mobile.png')});
  await bouton('Autoriser le repère').click();
  await expect(page.locator('[data-agent="pk"]')).toHaveAttribute('data-couleur','rouge');
  await expect(page.locator('[data-agent="dk"]')).toHaveAttribute('data-couleur','vert');
  await expect(offres).toHaveAttribute('data-soulseed-repere',/.+/);
  await page.getByLabel('Dimension',{exact:true}).selectOption('glace');
  await expect(page.locator('.gi-corps')).toHaveAttribute('data-dimension','glace');
  await page.screenshot({path:resolve(preuves,'expulsion-mobile.png')});
  await bouton('Rappeler PK').click();
  await expect(page.locator('[data-agent="pk"]')).toHaveAttribute('data-couleur','jaune');
  await expect(page.locator('[data-agent="pk"]')).toHaveAttribute('data-couleur','blanc');
  await bouton('Retirer le repère').click();
  await expect(offres).not.toHaveAttribute('data-soulseed-repere',/.+/);
  await page.reload();
  await expect(bouton('Déconnecter le Nexus')).toBeVisible();
  await bouton('Demander aux Kami').click();
  await bouton('Déconnecter le Nexus').click();
  await expect(page.locator('.gi-corps')).toHaveCount(0);
  await expect(bouton('Connecter le Nexus')).toBeVisible();
  if(reseau.length||erreurs.length)throw Error('La démonstration hors ligne a émis une requête ou une erreur.');
  console.log('OK fichier autonome hors ligne, autorisation, expulsion, Glace, retour, retrait et interruption.');
  if(process.argv.includes('--site')){
    const dist=resolve(racine,'dist');
    const types={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
    serveur=createServer(async(req,res)=>{
      try{
        const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
        const f=resolve(dist,'.'+(path==='/'?'/index.html':path));
        if(!f.startsWith(dist+sep))throw Error();
        const b=await readFile(f);res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream'});res.end(b);
      }catch{res.writeHead(404);res.end();}
    });
    await new Promise(ok=>serveur.listen(0,'127.0.0.1',ok));
    const url='http://127.0.0.1:'+serveur.address().port;
    await ctx.setOffline(false);
    await ctx.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==url||/^\/(?:veille|chambre|planete)\//.test(u.pathname))await route.abort();
      else await route.continue();
    });
    await page.addInitScript(()=>{localStorage.setItem('kami-ice-v1','true');localStorage.setItem('kami-nexus-v1','true');});
    await page.goto(url+'/?version=beta',{waitUntil:'domcontentloaded'});
    const nav=page.getByRole('navigation',{name:'Navigation principale'}).getByRole('link',{name:'Offres',exact:true});
    await expect(nav).toHaveAttribute('href','#offres');
    await expect(page.locator('html')).toHaveAttribute('data-ice','false');
    await page.getByRole('button',{name:/Liaison Nexus/}).click();
    await bouton('Connecter le Nexus').click();
    await bouton('Demander aux Kami').click();
    await bouton('Autoriser le repère').click();
    await expect(nav).toHaveAttribute('data-soulseed-repere',/.+/);
    await bouton('Retirer le repère').click();
    await bouton('Réduire la liaison').click();
    await nav.click();
    await expect(page).toHaveURL(/#offres$/);
    await page.getByRole('button',{name:/Liaison Nexus/}).click();
    await page.getByRole('link',{name:'Entrer dans l’Observatoire des marées'}).click();
    await expect(page).toHaveURL(/[/]genesis-v[/]index[.]html$/);
    await page.getByRole('button',{name:'Dark Kami',exact:true}).click();
    await expect(page.locator('#replique')).toContainText('580');
    await page.getByRole('button',{name:'Reprendre le réglage de Dark'}).click();
    await page.getByRole('button',{name:'Lancer la graine'}).click();
    await expect(page.locator('#etat')).toHaveText('Porte traversée');
    console.log('OK portail du château construit, modules chargés, conseil et arrivée dans la porte.');
    console.log('OK château BÊTA construit, départ Étoiles malgré les anciennes clés, vrai lien Offres restauré et ouvert.');
  }
} finally { if(serveur)serveur.close();await chrome.close(); }
