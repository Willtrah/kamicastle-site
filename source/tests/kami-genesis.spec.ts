import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { exemples } from '../shared/exemples';

async function ouvrirPlanete(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ouvrir le Nexus' }).click();
  await expect(page.getByRole('button', { name: 'Mon carnet' })).toBeVisible();
}
async function dire(page: Page, texte: string) {
  const champ = page.getByRole('textbox', { name: 'Dis à la planète ce que tu cherches' });
  await champ.fill(texte);
  await champ.press('Enter');
}

test('du Nexus à une fiche, avec carnet confirmé, export, voix simulée et oubli après réouverture', async ({ page, context, baseURL }) => {
  // Le parcours complet inclut deux navigations et un téléchargement. Une action bloquée reste bornée.
  test.setTimeout(60_000);
  page.setDefaultTimeout(7_000);
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(baseURL!).origin) return route.abort();
    if (url.pathname.endsWith('/data/offres.json')) {
      return route.fulfill({ json: { ...exemples, origine: 'reelle', offres: exemples.offres.map(o => ({ ...o, origine: 'reelle' })) } });
    }
    if (url.pathname.endsWith('.php')) return route.fulfill({ json: { disponible: false } });
    return route.continue();
  });
  // Le test observe le texte transmis. Aucune voix installée ni sortie acoustique supposée.
  await context.addInitScript(() => {
    const lu: string[] = [];
    Object.defineProperty(window, 'phrasesKamiRecette', { value: lu });
    const modele = { name: 'Français de recette', lang: 'fr-FR', localService: true, default: true, voiceURI: 'fr-recette' };
    const moteur = Object.assign(new EventTarget(), {
      paused: false, getVoices: () => [modele], cancel() {}, resume() {},
      speak(u: SpeechSynthesisUtterance) {
        lu.push(u.text);
        queueMicrotask(() => { u.onstart?.call(u, new Event('start') as SpeechSynthesisEvent); u.onend?.call(u, new Event('end') as SpeechSynthesisEvent); });
      },
    });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: moteur });
    // La propriété native voice n'accepte que des objets natifs de la plateforme.
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(public text: string) {} } });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrirPlanete(page);
  await page.getByRole('button', {name:'Petite pause',exact:true}).click();
  await expect(page.getByRole('button', {name:'Reprendre avec Kami'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button', {name:'Reprendre avec Kami'}).click();
  const bouton = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
  const profil = (p: Page) => p.getByRole('combobox', { name: 'Carnet sur cet appareil' });
  await bouton(page, 'Mon carnet').click();
  await profil(page).selectOption('carnet-1');
  await bouton(page, 'Fermer le carnet').click();
  await dire(page, 'Retiens que je cherche à Paris');
  await expect(page.getByRole('dialog')).toContainText('Aucune préférence enregistrée');
  await bouton(page, 'Confirmer l’enregistrement').click();
  await expect(page.getByRole('dialog')).toContainText('Préférence enregistrée sur cet appareil');
  await bouton(page, 'Exporter en JSON').click();
  const telechargement = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Télécharger le fichier JSON' }).click();
  const exporte = await telechargement;
  const json = JSON.parse(await readFile((await exporte.path())!, 'utf8'));
  expect(json.profil).toBe('carnet-1');
  expect(json.souvenirs[0].source.extrait).toBe('Retiens que je cherche à Paris');
  await bouton(page, 'Fermer le carnet').click();
  await dire(page, 'layout avec mes préférences');
  const reponse = page.locator('.kami-dit p');
  await expect(reponse).toContainText('Ville recherchée · Paris');
  await expect(page.locator('.kami-carte-corps')).toHaveAttribute('href', '#offre/exemple-6');
  const affiche = await reponse.textContent();
  await bouton(page, 'Écouter la réponse de Kami').click();
  await expect.poll(() => page.evaluate(() => (window as Window & { phrasesKamiRecette: string[] }).phrasesKamiRecette.join(''))).toBe(affiche);
  await page.locator('.kami-carte-corps').click();
  await expect(page).toHaveURL(/#offre\/exemple-6$/);
  await page.close();
  const reprise = await context.newPage();
  await ouvrirPlanete(reprise);
  await bouton(reprise, 'Mon carnet').click();
  await expect(profil(reprise)).toHaveValue('');
  await profil(reprise).selectOption('carnet-2');
  await expect(reprise.getByRole('dialog')).toContainText('Aucune préférence enregistrée');
  await profil(reprise).selectOption('carnet-1');
  await expect(reprise.getByRole('dialog')).toContainText('Ville recherchée · Paris');
  await bouton(reprise, 'Oublier').click();
  await bouton(reprise, 'Confirmer l’oubli').click();
  await expect(reprise.getByRole('dialog')).toContainText('Aucune préférence enregistrée');
  await ouvrirPlanete(reprise);
  await dire(reprise, 'Quelle est ma ville préférée ?');
  await expect(reprise.locator('.kami-dit p')).toContainText('aucune préférence enregistrée');
});
