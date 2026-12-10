import { expect, test } from '@playwright/test';

test('Glace affiche l’igloo léger sur mobile et ne charge la 3D qu’à la demande', async ({ page }) => {
  test.skip(test.info().project.name !== 'mobile');
  const chargementsIgloo: string[] = [];
  page.on('request', r => { if (/\/components\/Igloo\.tsx(?:\?|$)/.test(r.url())) chargementsIgloo.push(r.url()); });
  // Recette locale : ne pas solliciter les services de production.
  await page.route(/\.php(?:\?|$)/, route => route.fulfill({ status: 503, body: "{}" }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#today');
  await page.getByRole('button', { name: 'Glacer le site', exact: true }).click();
  const apercu = page.getByRole('region', { name: 'L’igloo des offres' });
  await expect(apercu).toBeVisible();
  await expect(page.getByRole('button', { name: /Igloo des offres/ })).toHaveAttribute('aria-pressed', 'true');
  expect(chargementsIgloo).toHaveLength(0);
  await apercu.getByRole('button', { name: 'Ouvrir l’igloo en 3D' }).click();
  const retour = page.getByRole('button', { name: 'Vue légère de l’igloo' });
  await expect(retour).toBeVisible();
  await expect.poll(() => chargementsIgloo.length).toBeGreaterThan(0);
  await retour.press('Enter');
  await expect(apercu).toBeVisible();
  await page.getByRole('button', { name: 'Retour aux étoiles filantes', exact: true }).click();
  await expect(apercu).toHaveCount(0);
});
