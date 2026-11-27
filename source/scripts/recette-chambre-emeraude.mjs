import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { chromium, webkit, devices } from '@playwright/test';

const document=await readFile(new URL('../porte/chambre-emeraude.html',import.meta.url),'utf8');
const serveur=createServer((req,res)=>{
  if(req.url!=='/'){res.writeHead(404).end();return;}
  const nonce=randomBytes(24).toString('base64');
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
    'Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`});
  res.end(document.replace('__KAMI_NONCE__',nonce));
});
await new Promise(r=>serveur.listen(0,'127.0.0.1',r));
const profils=[
  ['Bureau Chromium',chromium,{viewport:{width:1280,height:800}}],
  ['Android Pixel 7',chromium,devices['Pixel 7']],
  ['iPhone 13 WebKit',webkit,devices['iPhone 13']]
];
try{
  for(const [nom,moteur,profil] of profils){
    const navigateur=await moteur.launch();
    try{
      const page=await navigateur.newPage({...profil,reducedMotion:'reduce'});
      const erreurs=[];
      page.on('pageerror',e=>erreurs.push(e.message));
      const origines=new Set();
      page.on('request',r=>origines.add(new URL(r.url()).origin));
      await page.goto('http://127.0.0.1:'+serveur.address().port+'/');
      await page.locator('#scene canvas').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      const action=async selecteur=>profil.hasTouch? page.locator(selecteur).tap():page.locator(selecteur).click();
      await action('[data-guide="dark"]');await action('#indice');
      assert.match(await page.locator('#replique').innerText(),/3 crans à droite/);
      for(let i=0;i<3;i++)await action('#droite');
      await action('#plan-mode');
      assert.equal(await page.locator('#planche').isVisible(),true);
      for(let i=0;i<2;i++)await action('#gauche');
      await page.reload();
      assert.match(await page.locator('#compte').innerText(),/2 accords/);
      assert.equal(await page.locator('[data-guide="dark"]').getAttribute('aria-pressed'),'true');
      for(let i=0;i<4;i++)await action('#gauche');
      assert.match(await page.locator('#replique').innerText(),/Baisse la tête/);
      await action('button[data-vue="2"]');await action('#rejouer');await action('[data-guide="planete"]');
      assert.match(await page.locator('#replique').innerText(),/plier la lumière/);
      assert.deepEqual(erreurs,[]);assert.equal(origines.size,1);
      console.log(nom+' : maquette, gestes, trois accords, mémoire, interlocuteurs, largeur et autonomie OK.');
    }finally{await navigateur.close();}
  }
}finally{await new Promise(r=>serveur.close(r));}
