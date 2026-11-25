import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { Chronique, MAX_FAITS, simuler, sonder } from '../client/public/genesis-v/moteur.mjs';

const reglage=sonder(2,195);
assert.equal(reglage.essais,580);
assert.equal(simuler(reglage.angle,reglage.force).fin,'porte');
assert.equal(simuler(2,195).fin,'bord');
assert.equal(simuler(-5,195).fin,'Dark Kami');
assert.equal(simuler(28,195).fin,'Planète Kami');
assert.deepEqual(simuler(6,190),simuler(6,190));
assert.throws(()=>simuler(31,150));
const carnet=new Chronique();
carnet.inscrire('avis',2,195);carnet.inscrire('calcul',6,190,null,reglage.essais);
assert.equal(carnet.pour('Dark Kami')[0].essais,580);
assert.throws(()=>carnet.inscrire('avis',6,190,null,12));
assert.deepEqual(carnet.pour('Dark Kami').map(f=>f.type),['calcul']);
assert.deepEqual(carnet.pour('Planète Kami').map(f=>f.type),['avis']);
assert.deepEqual(Chronique.restaurer(carnet.exporter()).faits,carnet.faits);
for(let i=0;i<70;i++)carnet.inscrire('depart',6,190);
assert.equal(carnet.faits.length,MAX_FAITS);
const archive=JSON.parse(carnet.exporter());
for(const corrompu of [{...archive,version:2},{...archive,faits:[archive.faits[0],archive.faits[0]]},
  {...archive,faits:[{...archive.faits[0],angle:91}]},{...archive,faits:[{...archive.faits[0],type:'inconnu'}]}]){
  assert.throws(()=>Chronique.restaurer(JSON.stringify(corrompu)));
}
assert.throws(()=>Chronique.restaurer('x'.repeat(32769)));
console.log('Moteur, témoins, limites et restauration vérifiés.');
if(process.argv.includes('--navigateur')){
  const {chromium}=await import('playwright');
  const {expect}=await import('@playwright/test');
  const dossier=fileURLToPath(new URL('../dist-recette/',import.meta.url));
  await mkdir(join(dossier,'genesis-v'),{recursive:true});
  const url=pathToFileURL(join(dossier,'Reveil_du_Nexus.html')).href;
  const navigateur=await chromium.launch();
  try{
    for(const mobile of [true,false]){
      const ctx=await navigateur.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:900},
        hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference'});
      try{
        await ctx.setOffline(true);const page=await ctx.newPage();
        const erreurs=[],reseau=[];page.on('pageerror',e=>erreurs.push(e.message));
        page.on('request',r=>{if(/^https?:/.test(r.url()))reseau.push(r.url());});
        await page.goto(url);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        const id=nom=>page.locator('#'+nom);
        await id('angle').press('ArrowRight');await expect(id('v-angle')).toHaveText('+3°');
        await id('angle').press('ArrowLeft');
        await id('pk').click();await id('dk').click();await expect(id('replique')).toContainText('580');
        await expect(id('v-angle')).toHaveText('+2°');
        await id('adopter').click();await expect(id('mesure')).toContainText('Porte traversée');
        if(!mobile){
          await id('lancer').click();await id('rappel').click();await expect(id('etat')).toHaveText('Graine rappelée');
        }
        await id('lancer').click();await expect(id('etat')).toHaveText('Porte traversée',{timeout:20000});
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({path:join(dossier,'genesis-v',mobile?'mobile.png':'bureau.png'),fullPage:true});
        await page.locator('summary').click();
        await id('temoin').selectOption('Planète Kami');
        await expect(id('faits')).not.toContainText('580');await expect(id('faits')).toContainText('a lu la prévision');
        await id('temoin').selectOption('Dark Kami');
        await expect(id('faits')).toContainText('580');await expect(id('faits')).not.toContainText('a lu la prévision');
        assert.equal(await page.evaluate(()=>localStorage.length),0);
        const evenement=page.waitForEvent('download');await id('exporter').click();
        const fichier=await evenement;const sauvegarde=await readFile(await fichier.path(),'utf8');
        await id('garder').check();await page.reload();await page.locator('summary').click();
        await expect(id('garder')).toBeChecked();await id('garder').uncheck();
        await page.reload();await page.locator('summary').click();await expect(id('compte')).toHaveText('0 événement');
        await id('fichier').setInputFiles({name:'carnet.json',mimeType:'application/json',buffer:Buffer.from(sauvegarde)});
        await expect(id('notice')).toContainText('restaurée');
        const avant=await id('compte').textContent();
        await id('fichier').setInputFiles({name:'invalide.json',mimeType:'application/json',buffer:Buffer.from('{}')});
        await expect(id('notice')).toContainText('Import refusé');await expect(id('compte')).toHaveText(avant);
        assert.deepEqual(erreurs,[]);assert.deepEqual(reseau,[]);
        console.log((mobile?'Mobile 390 × 844':'Bureau 1280 × 900')+' · vol, témoins, export/import, zéro requête HTTP.');
      }finally{await ctx.close();}
    }
  }finally{await navigateur.close();}
}
