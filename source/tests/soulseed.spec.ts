import { expect, test } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

test('relie le filtre affiché au Nexus et isole les répétitions du journal restauré',async({page})=>{
  await page.route('**/veille/**',r=>r.abort());
  await page.route('**/chambre/**',r=>r.abort());
  await page.goto('/');
  const offres=page.getByRole('heading',{name:/À l’affiche/});
  await expect(offres).toContainText(/[1-9]/);
  await page.getByRole('searchbox',{name:'Rechercher un studio, poste ou logiciel'}).fill('storyboard');
  const nombre=(await offres.innerText()).match(/\d+/)?.[0];
  expect(nombre).toBeDefined();
  await page.getByRole('link',{name:/Explorer le Nexus vivant/}).click();
  const app=page.getByRole('article',{name:'Observatoire SoulSeed'});
  const bouton=(nom:string)=>app.getByRole('button',{name:nom,exact:true});
  const preuve=app.locator('.ss-preuve');
  await expect(preuve).toContainText(nombre+' résultats du filtre');
  await bouton('Démonstration').click();
  await bouton('Commencer une lecture fictive').click();await bouton('Transmettre').click();
  await expect(app.locator('.ss-souffle')).toHaveText('Circulation');
  await bouton('Simuler une rupture').click();
  await expect(preuve).toContainText('Scénario fictif');
  await bouton('Mode réel').click();
  await expect(preuve).toContainText('résultats du filtre');
  await app.getByText('Vérifier un fragment de relation',{exact:true}).click();
  await app.getByRole('textbox',{name:'Relation au format JSON'}).fill('{privé');
  await bouton('Vérifier le fragment').click();
  await expect(preuve).toContainText('Format invalide');
  const reprise=app.getByRole('checkbox',{name:/Retrouver le journal/});
  await reprise.check();
  expect(await page.evaluate(()=>sessionStorage.getItem('kami-soulseed-onglet-v1'))).not.toContain('privé');
  await page.reload();await app.getByRole('button',{name:/\d.*Lecture du fragment Format invalide/}).click();
  await expect(preuve).toContainText('Journal restauré');
  await bouton('Effacer le journal local').click();await reprise.uncheck();
  expect(await page.evaluate(()=>sessionStorage.getItem('kami-soulseed-onglet-v1'))).toBeNull();
});

test('ouvre le fichier autonome hors ligne et vérifie une relation existante',async({page,context})=>{
  const externes:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))externes.push(r.url());});
  await context.setOffline(true);await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(pathToFileURL(path.resolve('dist-recette','SoulSeed.html')).href);
  await page.getByText('Vérifier un fragment de relation',{exact:true}).click();
  await page.getByRole('button',{name:'Vérifier le fragment',exact:true}).click();
  await expect(page.locator('.ss-preuve')).toContainText('1 relation confirmée');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(externes).toEqual([]);
});
