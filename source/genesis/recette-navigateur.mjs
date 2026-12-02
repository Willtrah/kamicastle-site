import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { coffre } from './coffre.mjs';
import { importer } from './passation.mjs';

const html=process.argv[2] ?? fileURLToPath(new URL('./livraison/Table_Genesis.html',import.meta.url));
const sortie=process.argv[3], temp=await mkdtemp(join(tmpdir(),'genesis-navigateur-'));
const navigateur=await chromium.launch(process.env.GENESIS_CHROMIUM ? {executablePath:process.env.GENESIS_CHROMIUM} : {channel:'chrome'});
try {
  const ctx=await navigateur.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'});
  const page=await ctx.newPage(), distantes=[];
  page.on('request',r=>{if(/^https?:/.test(r.url()))distantes.push(r.url());});
  await page.goto(pathToFileURL(resolve(html)).href);
  const feuille=page.getByLabel('Feuille de style'), dessin=page.getByLabel('Dessin');
  const bouton=page.getByRole('button',{name:'Garder ce raccord'});
  async function mesure(valeur) {
    await page.waitForFunction(v=>document.getElementById('mesure').innerText.includes(v),valeur);
    return page.locator('#mesure').innerText();
  }
  async function capture(nom) {
    if (sortie) {
      await mkdir(sortie,{recursive:true});
      await page.screenshot({path:join(sortie,nom+'.jpg'),type:'jpeg',quality:85});
    }
  }
  const fable=await mesure('rgb(184, 146, 106)');
  await capture('Fable'); await bouton.click();
  await feuille.selectOption('1');
  const croisement=await mesure('rgb(0, 0, 0)');
  assert.equal(await bouton.isDisabled(),true); await capture('Croisement');
  await dessin.selectOption('1');
  const medias=await mesure('rgb(251, 244, 230)'); await bouton.click();
  const charge=page.waitForEvent('download');
  await page.getByRole('button',{name:'Exporter mes choix'}).click();
  const fichier=await charge, destination=join(temp,'choix.json');
  await fichier.saveAs(destination);
  const paquet=JSON.parse(await readFile(destination,'utf8'));
  const reception=await importer(coffre(join(temp,'destinataire')),paquet);
  const reference=JSON.parse(await readFile(new URL('./livraison/Passation_Genesis.json',import.meta.url),'utf8'));
  assert.deepEqual(reception,{racines:reference.racines,objets:7});
  assert.deepEqual(distantes,[]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await capture('Passation');
  console.log(JSON.stringify({fable,croisement,medias,reception,requetesDistantes:distantes.length}));
} finally { await navigateur.close();await rm(temp,{recursive:true,force:true}); }
