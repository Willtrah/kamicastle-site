import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });

async function ouvrir(page: Page) {
  // Le catalogue du dépôt suffit. Aucune session ni requête vers le site en ligne.
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' && !url.pathname.endsWith('.php') ? route.continue() : route.abort();
  });
  await page.goto('/');
  await expect(page.locator('.kc-billet')).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
}

async function verifierLargeur(page: Page) {
  const largeur = page.viewportSize()!.width;
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(largeur);
}

test('cinq portes séparées, accessibles au premier écran et au clavier', async ({ page }, info) => {
  const mobile = info.project.name === 'mobile';
  const formats = mobile
    ? [
        [320, 640],
        [360, 623],
        [390, 844],
        [430, 932],
        [768, 1024],
      ]
    : [
        [1024, 768],
        [1440, 900],
      ];
  if (mobile) await page.addInitScript(() => localStorage.setItem('kami-cosmos-v5', 'light'));
  await ouvrir(page);
  for (const [width, height] of formats) {
    await page.setViewportSize({ width: width!, height: height! });
    await verifierLargeur(page);
    const portes = page.locator('.kc-portes button');
    await expect(portes).toHaveCount(5);
    const zones = await portes.evaluateAll((boutons) =>
      boutons.map((b) => {
        const r = b.getBoundingClientRect();
        return {
          x: r.x,
          fin: r.right,
          w: r.width,
          h: r.height,
          accessible: b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
        };
      }),
    );
    for (const [i, zone] of zones.entries()) {
      expect(zone.w).toBeGreaterThanOrEqual(44);
      expect(zone.h).toBeGreaterThanOrEqual(44);
      expect(zone.accessible).toBe(true);
      if (i > 0) expect(zone.x).toBeGreaterThanOrEqual(zones[i - 1]!.fin);
    }
    await expect(page.locator('.kc-recherche[role=search] button')).toBeInViewport({ ratio: 0.99 });
    await expect(page.locator('.kc-menu button.ambiance-declencheur')).toHaveAccessibleName('Ambiance');
    await page.locator('.kc-scenes').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.kc-choix button')).toHaveCount(10);
    await verifierLargeur(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('.kc-scenes')).toBeFocused();
  }
});

test('feuilleter, garder une annonce, retrouver sa fiche et chercher', async ({ page }) => {
  await ouvrir(page);
  const annonce = page.locator('.kc-affiche');
  const debut = await annonce.getAttribute('href');
  await page.getByRole('button', { name: 'Offre suivante' }).click();
  await expect(annonce).not.toHaveAttribute('href', debut!);
  await page.getByRole('button', { name: 'Offre précédente' }).click();
  await expect(annonce).toHaveAttribute('href', debut!);
  await page.locator('.kc-metiers button').nth(1).click();
  const cible = await annonce.getAttribute('href');
  await page.getByRole('button', { name: 'Garder cette offre' }).click();
  await expect(page.locator('.kc-billet button')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.kc-compteurs button').last().click();
  await expect(page.locator('.fiche-titre a').first()).toHaveAttribute('href', cible!);
  await page.locator('.fiche-titre a').first().click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe(cible);
  await page.locator('.kc-nav a').first().click();
  const recherche = page.getByRole('search').locator('input').first();
  await recherche.fill('animator');
  await recherche.press('Enter');
  await expect(page).toHaveURL(/#offres$/);
  await expect(page.locator('.recherche-rapide')).toHaveValue('animator');
  await expect(page.locator('.fiche-titre a').first()).toBeVisible();
  await verifierLargeur(page);
});

test('planètes, joute, orbite et igloo reviennent au château', async ({ page }, info) => {
  await ouvrir(page);
  await page.locator('.kc-cinema button').first().click();
  await expect(page.locator('.kc-conversation')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('.kc-or').click();
  await page.locator('.kc-vers').click();
  await expect(page.locator('.kc-retour h1')).toHaveText('Dark Kami');
  await page.locator('.kc-retour button').first().click();
  await page.locator('.kc-cinema button').last().click();
  await expect(page.locator('.pcn-reglette')).toBeVisible();
  await page.locator('.kc-nav a').first().click();
  await expect(page.locator('.kc-portes')).toBeVisible();
  if (info.project.name === 'mobile') {
    await page.locator('.kc-scenes').click();
    await page.locator('.kc-choix button').filter({ hasText: 'Igloo' }).click();
    await expect(page.locator('.igloo-apercu-action')).toBeVisible();
    await verifierLargeur(page);
    await page.locator('.kc-retour button').first().click();
    await expect(page.locator('.kc-portes')).toBeVisible();
  }
});

test('les cinq portes mènent chacune à leur destination', async ({ page }) => {
  await ouvrir(page);
  await page.locator('[data-porte=observatoire]').click();
  await expect(page.locator('.kami-stories-bar').first()).toBeVisible();
  for (const [porte, hash] of [
    ['vigie', '#offres'],
    ['mur', '#atelier'],
    ['atelier', '#atelier/table'],
    ['chambre', '#chambre'],
  ] as const) {
    await page.locator('[data-porte=' + porte + ']').click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe(hash);
    await verifierLargeur(page);
    await page.locator('.kc-nav a').first().click();
    await expect(page.locator('.kc-portes')).toBeVisible();
  }
});
