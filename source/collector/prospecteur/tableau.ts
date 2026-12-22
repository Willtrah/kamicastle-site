import type {Page} from '@playwright/test';
import type {Carte} from './fiches';

export const vitrines = { spcareers: 'Socialpoint', nmcareers: 'NaturalMotion' } as const;
export type Tableau = keyof typeof vitrines;
export const domaine = 'https://job-boards.greenhouse.io';

// Date publiée dans le HTML de la liste, jamais l'heure de collecte ou updated_at.
// Lier les métadonnées à une ancre réellement affichée. Ne jamais exécuter le contenu.
export function dateFiche(html:string,url:string) {
  const paire='"absolute_url":'+JSON.stringify(url);
  const position=html.indexOf(paire);
  if(position<0) return '';
  const jour=html.slice(position+paire.length,position+paire.length+100)
    .match(/^\s*,\s*"published_at"\s*:\s*"(\d{4}-\d\d-\d\d)T/)?.[1];
  if(!jour||!Number.isFinite(Date.parse(jour))||new Date(jour).toISOString().slice(0,10)!==jour)return '';
  return jour;
}

export function destinations(slug:Tableau,liens:string[]) {
  const prefixe=domaine+'/'+slug+'/jobs/';
  return [...new Set(liens.filter(u=>u.startsWith(prefixe)&&/^\d+$/.test(u.slice(prefixe.length))))];
}

export async function parcourir(page:Page,slug:Tableau,permis:(url:string)=>boolean,attendre:()=>Promise<void>){
  let cible='';
  await page.route('**/*',async route=>{
    const req=route.request();
    if(req.url()!==cible||req.method()!=='GET'||!req.isNavigationRequest()||req.frame()!==page.mainFrame())
      return route.abort();
    const reponse=await route.fetch({maxRedirects:0,timeout:10000}).catch(()=>null);
    if(!reponse)return route.abort();
    if(reponse.status()>=300&&reponse.status()<400)return route.abort();
    return route.fulfill({response:reponse});
  });
  async function ouvrir(url:string){
    if(!permis(url))throw Error('Adresse hors périmètre');
    cible=url;
    await attendre();
    const r=await page.goto(url,{waitUntil:'domcontentloaded',timeout:12000});
    if(!r||r.url()!==url||page.url()!==url||r.status()>=300)throw Error('Page indisponible');
    return r;
  }
  const accueil=await ouvrir(domaine+'/'+slug);
  const html=await accueil.text();
  if(Array.from(html.matchAll(/"total_pages"\s*:\s*(\d+)/g)).some(m=>Number(m[1])>1))
    throw Error('Tableau multipage, utiliser la liste complète de l’API');
  const liens=destinations(slug,await page.locator('tr.job-post a[href]').evaluateAll(
    els=>els.map(el=>(el as HTMLAnchorElement).href)));
  if(!liens.length || liens.length>24)throw Error('Tableau absent ou trop grand');
  const cartes:Carte[]=[];
  for(const url of liens){
    if(!permis(url))continue;
    const date=dateFiche(html,url);
    if(!date)throw Error('Date non attestée');
    await ouvrir(url);
    const titre=(await page.locator('.job__title h1').first().textContent({timeout:1800}))?.trim();
    const lieu=(await page.locator('.job__location').first().textContent({timeout:1800}))?.trim();
    const texte=(await page.locator('.job__description').first().innerText({timeout:1800})).replace(/\s+/g,' ').trim();
    if(!titre||!lieu||!texte)throw Error('Fiche incomplète');
    cartes.push({url,titre,studio:vitrines[slug],lieu:lieu.split(',')[0]!.trim(),pays:lieu.split(',').at(-1)!.trim(),date,nom:'Greenhouse',tags:lieu,texte});
  }
  if(!cartes.length)throw Error('Aucune fiche lisible');
  return cartes;
}
