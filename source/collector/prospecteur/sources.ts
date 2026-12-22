import {domaine, parcourir, type Tableau} from './tableau';
import { chromium, type Page } from '@playwright/test';
import robotsParser from 'robots-parser';
import { decode } from 'html-entities';
import { setTimeout as pause } from 'node:timers/promises';
import { jour, type Carte } from './fiches';

const agent = 'KamiProspecteur';
const headers = { 'User-Agent': agent + '/1.0 (+https://kamicastle.art/)' };
const jobo = 'https://www.jobotropo.com',
  api = 'https://api.jobotropo.com',
  gh = 'https://boards-api.greenhouse.io';

async function regles(hote: string) {
  const robots = hote + '/robots.txt';
  const r = await fetch(robots, { headers, signal: AbortSignal.timeout(12000), redirect: 'error' });
  if (!r.ok && r.status !== 404) throw Error('Règles inaccessibles');
  const texte = r.ok ? (await r.text()).split(/<!doctype html>/i)[0]! : '';
  const politique = robotsParser(robots, texte);
  return {
    permet: (url: string) => politique.isAllowed(url, agent) === true,
    delai: Math.max(1250, 1000 * (politique.getCrawlDelay(agent) || 0)),
  };
}

export async function lireCartes(page: Page) {
  const fiches = await page.locator('article.job-full-card[data-job-id]').evaluateAll((elements) =>
    elements.map((el) => {
      const lieu = el.querySelector('[data-tag="location"]');
      return {
        id: el.getAttribute('data-job-id') || '',
        studio: el.querySelector('.organization-first-header h3')?.textContent?.trim() || '',
        date: el.querySelector('.organization-first-header .jobo-subtitle-italic')?.textContent || '',
        titre: el.querySelector('.job-role > span')?.textContent?.trim() || '',
        pays: lieu?.getAttribute('title')?.split('🌍')[1]?.trim() || '',
        lieu: Array.from(el.querySelectorAll('[data-tag="location"]'))
          .map((tag) => tag.textContent?.trim())
          .join(' / '),
        tags: Array.from(el.querySelectorAll('.job-filter-tags [data-tag]:not([data-tag="location"])'))
          .map((t) => t.textContent?.trim())
          .join(' · '),
        texte: (el.querySelector('.job-description-group section') as HTMLElement | null)?.innerText || '',
      };
    }),
  );
  return fiches
    .filter((c) => /^\d+$/.test(c.id))
    .map((c) => ({ ...c, nom: 'Jobotropo', date: jour(c.date), url: jobo + '/jobs/' + c.id }));
}

export async function jobotropo(): Promise<Carte[]> {
  const [site, flux] = await Promise.all([regles(jobo), regles(api)]);
  if (!site.permet(jobo + '/jobs') || !flux.permet(api + '/jobs')) throw Error('Source non autorisée');
  const navigateur = await chromium.launch({ channel: process.platform === 'win32' ? 'chrome' : undefined });
  try {
    const p = await navigateur.newPage({
      userAgent: headers['User-Agent'],
      serviceWorkers: 'block',
      acceptDownloads: false,
    });
    // Aucune authentification, publicité, sonde de compte ni ressource tierce.
    await p.route('**/*', (route) => {
      const requete = route.request(),
        url = requete.url(),
        u = new URL(url);
      const publicSeulement =
        requete.method() === 'GET' &&
        !u.username &&
        !u.password &&
        ((u.origin === jobo &&
          site.permet(url) &&
          (u.pathname === '/jobs' ||
            (u.pathname.startsWith('/assets/') &&
              ['script', 'stylesheet'].includes(requete.resourceType())))) ||
          (u.origin === api &&
            flux.permet(url) &&
            ['/jobs', '/info/jobs/filters', '/jobs/stats/all'].includes(u.pathname)));
      return publicSeulement ? route.continue() : route.abort();
    });
    let refuse = false;
    p.on('response', (r) => {
      if (r.status() >= 400 && new URL(r.url()).pathname === '/jobs') refuse = true;
    });
    await pause(site.delai);
    const rep = await p.goto(jobo + '/jobs', { waitUntil: 'domcontentloaded', timeout: 20000 });
    if (!rep?.ok()) throw Error('Liste inaccessible');
    const cartes = p.locator('article.job-full-card[data-job-id]');
    await cartes.first().waitFor({ timeout: 20000 });
    // Une seule lecture du flux, limitée à six pages publiques, sans suivre les annonces archivées.
    for (let i = 1; i < 6 && !refuse; i++) {
      const n = await cartes.count();
      if (n % 10 !== 0) break;
      await pause(flux.delai);
      await cartes.last().scrollIntoViewIfNeeded({ timeout: 3000 });
      if (
        !(await cartes
          .nth(n)
          .waitFor({ state: 'attached', timeout: 4200 })
          .then(
            () => true,
            () => false,
          ))
      )
        break;
    }
    if (refuse) throw Error('Accès interrompu');
    const lot = (await lireCartes(p)).filter((c) => site.permet(c.url));
    if (!lot.some((c) => c.studio && c.date && c.titre && c.texte)) throw Error('Structure modifiée');
    return lot;
  } finally {
    await navigateur.close();
  }
}

export async function studios() {
  const politique = await regles(gh);
  return async (slug: 'nmcareers' | 'spcareers'): Promise<Carte[]> => {
    const url = gh + '/v1/boards/' + slug + '/jobs?content=true';
    if (!politique.permet(url)) throw Error('Source non autorisée');
    await pause(politique.delai);
    const r = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw Error('Studio indisponible');
    const donnees = (await r.json()) as {
      jobs: Array<{
        absolute_url: string;
        title: string;
        company_name: string;
        first_published: string;
        location: { name: string };
        content: string;
        application_deadline?: string;
      }>;
    };
    return donnees.jobs
      .filter((x) => !x.application_deadline || Date.parse(x.application_deadline) > Date.now())
      .map((x) => ({
        nom: 'Greenhouse',
        titre: x.title,
        studio: x.company_name.trim(),
        date: x.first_published.slice(0, 10),
        url: x.absolute_url.split('?')[0]!,
        lieu: x.location.name.split(',')[0]!.trim(),
        pays: x.location.name.split(',').at(-1)!.trim(),
        tags: '',
        texte: decode(decode(x.content).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' '),
      }))
      .filter((c) => new RegExp('^https://job-boards\\.greenhouse\\.io/' + slug + '/jobs/\\d+$').test(c.url));
  };
}

// Les pages publiques des studios priment. Le flux séparé ne prend le relais
// que si la vitrine est indisponible ou que sa structure a changé.
export async function lireStudio(slug:Tableau) {
  const regle = await regles(domaine);
  const navigateur=await chromium.launch({channel:process.platform==='win32'?'chrome':undefined});
  try {
    const page=await navigateur.newPage({
      javaScriptEnabled:false,serviceWorkers:'block',acceptDownloads:false,userAgent:headers['User-Agent'],
    });
    return await parcourir(page,slug,regle.permet,()=>pause(regle.delai));
  } finally {await navigateur.close();}
}
