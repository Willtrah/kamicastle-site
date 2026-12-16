import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' });

async function ouvrir(page: Page, url = '/') {
  // Le catalogue du dépôt suffit. Aucune session ni requête vers le site en ligne.
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' && !url.pathname.endsWith('.php') ? route.continue() : route.abort();
  });
  await page.goto(url);
  await expect(page.locator('.kc-billet')).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
}

async function ouvrirNexus(page: Page) {
  await page.locator('button[data-monde=nexus]').click();
  await page.locator('.pc-special').click();
  const nexus = page.getByRole('dialog', { name: 'Le cœur du Nexus' });
  await expect(nexus).toBeVisible({ timeout: 15000 });
  return nexus;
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
    if (mobile && width! <= 390) {
      const bas = await page
        .locator('.kc-recherche[role=search]')
        .evaluate((el) => el.getBoundingClientRect().bottom);
      const haut = await page.locator('.kc-nav').evaluate((el) => el.getBoundingClientRect().top);
      expect(bas).toBeLessThanOrEqual(haut);
    }
    await expect(page.locator('.kc-menu button.ambiance-declencheur')).toHaveAccessibleName('Ambiance');
    await page.locator('.kc-scenes').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.kc-choix button')).toHaveCount(6);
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

test('le Nexus est le seul accès aux planètes, dialogue et Igloo', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.nx,.nx-astre')).toHaveCount(0);
  const nexus = await ouvrirNexus(page);
  await expect(nexus.locator('.nx-astre')).toHaveCount(2);
  await nexus.getByRole('button', { name: 'Joute vocale' }).click();
  await expect(nexus.locator('.nex-joute')).toBeVisible();
  await expect(nexus.locator('.nj-ecart')).toContainText('Tour 1');
  await nexus.getByRole('button', { name: 'Pause' }).click();
  await expect(nexus.locator('.nj-son')).toContainText('Joute en pause');
  await page.keyboard.press('Escape');
  await expect(nexus).not.toBeVisible();
  await page.locator('.pc-special').click();
  await nexus.getByRole('button', { name: 'Dark Kami', exact: true }).click();
  await nexus.getByRole('button', { name: 'Discussion' }).click();
  await expect(page.locator('.kc-conversation')).toBeVisible();
  const champ = page.getByRole('textbox', { name: 'Message aux planètes' });
  await champ.fill('Ya du boulot ?');
  await champ.press('Enter');
  await expect(page.locator('.kc-voix a')).toHaveCount(3);
  await expect(page.locator('.kc-voix')).toContainText('dans la vigie');
  await page.locator('.kc-vers').click();
  await expect(page.locator('.kc-retour h1')).toHaveText('Dark Kami');
  await page.locator('#dk-input').fill('Et en France ?');
  await page.locator('#dk-input').press('Enter');

  await expect(page.locator('.dk-bulle').last()).toContainText('France');
  await verifierLargeur(page);
  await page.locator('.kc-retour button').first().click();
  await page.locator('button[data-monde=glace]').click();
  await expect(page.locator('.nx,.dk-scene-card')).toHaveCount(0);
  await page.locator('.pc-special').click();
  await expect(page.locator('.glacier')).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Lot suivant' }).click();
  await expect(page.locator('.glacier-pager')).toContainText('lot 2');
  await page.getByRole('button', { name: 'Augmenter la résolution' }).click();
  await expect(page.locator('.glacier-hd')).toHaveAttribute('aria-pressed', 'true');
  await verifierLargeur(page);
  await page.locator('.kc-retour button').first().click();
  await expect(page.locator('.kc-portes')).toBeVisible();
});

test('la visionneuse historique reste accessible depuis les scènes', async ({ page }) => {
  await ouvrir(page);
  await page.locator('.kc-scenes').click();
  await page.locator('.kc-choix button').filter({ hasText: 'Archives' }).click();
  await expect(page.locator('.pcn-reglette')).toBeVisible();
});

test('fusion, comparateur et traversée 3D de la Vigie par un vrai toucher', async ({ page }, info) => {
  await ouvrir(page);
  await page.locator('button[data-monde=sakura]').click();
  await page.getByRole('button', { name: 'Fusion', exact: true }).click();
  await page.locator('.pc-allier button').filter({ hasText: 'Glace' }).click();
  await expect(page.locator('.pc-cartouche')).toContainText('Sakura × Glace');
  await page.locator('.pc-duel').click();
  await expect(page.locator('.pc-duo section')).toHaveCount(2);
  await page.getByRole('combobox', { name: 'Offre 2' }).selectOption({ index: 3 });
  await expect(page.locator('.ka-match').getByRole('button', { name: /garder/i })).toHaveCount(0);
  await page.getByRole('button', { name: 'Lancer le duel' }).click();
  await expect(page.locator('.ka-manches [data-jouee=true]')).toHaveCount(5);
  await expect(page.locator('.ka-bandeau')).toContainText(/Victoire de |Égalité/);
  const gagnant = page.locator('.ka-tribunes section[data-victoire=true]');
  if (await gagnant.count()) await expect(gagnant).toHaveAttribute('data-aura', 'true');
  await page.locator('.ka-decision [aria-pressed=false]').first().click();
  await expect(page.locator('.ka-decision [aria-pressed=true]')).toHaveCount(1);
  const elu = page.locator('.ka-tribunes section[data-aura=true] a');
  const lien = await elu.getAttribute('href');
  await verifierLargeur(page);
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('button[data-monde=nuit]').click();
  await expect(page.locator('.pc-palais')).toHaveAttribute('data-monde', 'nuit');
  await expect(page.locator('.pc-seuil')).toHaveCount(0);
  await expect(page.locator('.pc-horizon')).toHaveAttribute('data-pret', 'true', { timeout: 17000 });
  await page.waitForTimeout(1400);
  await page.locator('.pc-agrandir').click();
  await expect(page.locator('.pc-palais')).toHaveAttribute('data-immersif', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.pc-palais')).toHaveAttribute('data-immersif', 'false');
  const c = page.locator('.pc-maquette');
  await c.scrollIntoViewIfNeeded();
  const box = (await c.boundingBox())!;
  const position = { x: box.width / 2 - box.height * 0.33, y: box.height * 0.59 };
  if (info.project.name === 'mobile') await c.tap({ position });
  else await c.click({ position });
  await expect(page.locator('.pc-passer')).toContainText('Vigie');
  await expect(page.locator('video:visible')).toHaveCount(0);
  await expect(page).toHaveURL(/#offres$/, { timeout: 10000 });
  await expect(page.locator('.pc-duel')).toBeVisible();
  // La Vigie peut filtrer la liste. Retrouver la paire sur le même catalogue qu'au départ.
  await page.locator('.kc-nav a').first().click();
  await expect(page.locator('.kc-billet')).toBeVisible();
  await page.reload();
  await expect(page.locator('.kc-billet')).toBeVisible({timeout: 30000});
  await page.locator('.pc-duel').click();
  await expect(elu).toHaveAttribute('href', lien!);
  await page.locator('.ka-decision [aria-pressed=true]').click();
  await expect(elu).toHaveCount(0);
  await page.keyboard.press('Escape');
  await verifierLargeur(page);
});

test('le château Higgsfield 360° conserve le choix des portes après rechargement', async ({ page }) => {
  await ouvrir(page);
  const face = () => page.waitForResponse(r => r.url().endsWith('/media/beta/chateau-nuit/orbite/00.webp') && r.ok(), { timeout: 15000 });
  await Promise.all([face(), page.locator('.pc-papier').click()]);
  await Promise.all([face(), page.reload()]);
  await expect(page.locator('.pc-papier')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pc-horizon')).toHaveAttribute('data-pret', 'true', { timeout: 17000 });
  await page.getByRole('button', { name: 'Tourner à droite' }).click();
  await page.locator('[data-porte=chambre]').click();
  await expect(page.locator('.porte input[type=password]')).toBeVisible();
  await verifierLargeur(page);
});

test('la voix enregistrée démarre dans le lecteur local et le conte suit les choix', async ({ page }) => {
  // Observer le lecteur réel, sans simuler play() ni solliciter le micro.
  await page.addInitScript(() => {
    const AudioNatif = window.Audio;
    window.Audio = class extends AudioNatif {
      constructor(url?: string) {
        super(url);
        this.addEventListener('playing', () => {
          if (this.currentSrc.includes('/audio/dark-voix/')) document.body.dataset.lectureDark = 'oui';
        });
      }
    };
  });
  await ouvrir(page);
  const nexus = await ouvrirNexus(page);
  await nexus.locator('.nx-dark').click();
  await nexus.getByRole('button', { name: /Entrer chez Dark Kami/ }).click();
  await page.getByRole('button', { name: 'Écouter la réponse de Dark Kami' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-lecture-dark', 'oui');
  await page.getByRole('button', { name: 'Une histoire', exact: true }).click();
  await expect(page.locator('.dk-bulle').last()).toContainText('baleine');
  const champ = page.locator('#dk-input');
  await champ.fill('La mer');
  await champ.press('Enter');
  await expect(page.locator('.dk-bulle').last()).toContainText('coquillage');
  await verifierLargeur(page);
});

test('déployer les tours, changer de monde et rejoindre la feuille du jour', async ({page}) => {
  await ouvrir(page);
  const scene = page.locator('.pc-palais');
  await scene.locator('.pc-deployer').click({timeout:17000});
  for (const monde of ['glace', 'sakura', 'nuit']) {
    await scene.locator('button[data-monde='+monde+']').click();
    await expect(scene).toHaveAttribute('data-monde', monde);
    await expect(scene.locator('.pc-deployer')).toHaveAttribute('aria-pressed','true');
    await verifierLargeur(page);
  }
  await scene.locator('.pc-special').click();
  await expect(page.locator('#affiche-du-jour')).toBeFocused();
  await expect(page.locator('.kc-billet')).toBeInViewport();
  await scene.locator('[data-porte=atelier]').click();
  await expect(page).toHaveURL(/#atelier/);
});

test('accrocher un dessin, le déplacer et le retirer en préservant le film', async ({page}) => {
  await ouvrir(page);
  await page.evaluate(() => { location.hash = '#atelier/table'; });
  await page.getByTestId('table-btn-exemple').click();
  const empreinte = () => page.locator('.table-frise canvas').evaluateAll(cs =>
    cs.map(c => (c as HTMLCanvasElement).toDataURL()).join(''));
  await expect(page.locator('.table-frise canvas')).toHaveCount(12);
  const film = await empreinte();
  await page.getByRole('button',{name:'Suspendre au château'}).click();
  const boite = page.getByRole('dialog',{name:'Mon ciel'});
  await expect(boite.locator('img')).toHaveJSProperty('naturalWidth',320);
  await boite.getByText('Fixer dans le ciel').click();
  expect(await empreinte()).toEqual(film);
  await page.evaluate(() => { location.hash = '#today'; });
  const bijou = page.locator('.ciel-suspendu');
  await bijou.click();
  await boite.getByText('À droite').click();
  await boite.getByText('Fixer dans le ciel').click();
  await page.reload();
  await expect(bijou).toHaveAttribute('data-droite','true');
  await bijou.click();
  await boite.getByText('Retirer du ciel').click();
  await expect(bijou).toHaveCount(0);
  await verifierLargeur(page);
});


test('sans WebGL la veille et les portes restent disponibles', async ({page}) => {
  await page.addInitScript(() => {
    const initial = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{
      value(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        return type.startsWith('webgl') ? null : Reflect.apply(initial,this,[type,...args]);
      }
    });
  });
  await ouvrir(page);
  await expect(page.locator('.pc-repli')).toBeVisible();
  await expect(page.locator('.kc-portes button')).toHaveCount(5);
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(e => e.name.includes('/renaissance/visite.ts')))).toBe(false);
  await expect(page.locator('.pc-deployer')).toHaveCount(0);
  await page.locator('.kc-portes').getByRole('button', { name: 'Vigie' }).click();
  await expect(page).toHaveURL(/#offres$/);
  await verifierLargeur(page);
});

test('la fusion au clavier persiste et seule une confirmation sépare les deux planètes', async ({page}) => {
  await ouvrir(page);
  const nexus = await ouvrirNexus(page);
  const charger = nexus.locator('.nx-charger');
  const chocs = nexus.locator('.nrx-mesures output').first();
  await expect(chocs).toHaveText('0');
  await charger.focus();
  await page.keyboard.down('Space');
  try {
    await expect(chocs).toHaveText(/^[1-9]\d*$/, {timeout: 10000});
    await expect(nexus).toHaveAttribute('data-seul', 'true', {timeout: 50000});
  } finally {
    await page.keyboard.up('Space');
  }
  await expect(nexus.locator('.nx-astre,.nx-charger,.nrx-mesures,.nex-joute')).toHaveCount(0);
  await expect(nexus.locator('h2')).toHaveText('Super Kami');
  const masse = (await nexus.locator('.nx-suite p').first().innerText()).match(/\d+ u\./)?.[0];
  expect(masse).toMatch(/^[1-9]\d* u\.$/);
  await page.reload();
  await ouvrirNexus(page);
  await expect(nexus.locator('.nx-suite')).toContainText(masse!);
  await expect(nexus.locator('.nx-astre')).toHaveCount(0);
  await nexus.getByRole('button', { name: 'Réinitialiser la fusion' }).click();
  await nexus.getByRole('button', { name: 'Annuler' }).click();
  await expect(nexus.locator('h2')).toHaveText('Super Kami');
  await nexus.getByRole('button', { name: 'Réinitialiser la fusion' }).click();
  await nexus.getByRole('button', { name: 'Oui, réinitialiser' }).click();
  await expect(nexus.locator('.nx-astre')).toHaveCount(2);
  await expect(chocs).toHaveText('0');
  await verifierLargeur(page);
});

for (const variante of [false, true]) {
  test('Bureau, quatre fiches et ' + (variante ? 'rangée réservée avec Postuler' : 'ouverture seule'), async ({page}) => {
    await ouvrir(page, variante ? '/?dock=ligne&fiche=postuler' : '/');
    await page.locator('button[data-monde=bureau]').click();
    await page.locator('.pc-special').click();
    const bureau = page.locator('.bx-studio-jour');
    const fiches = bureau.locator('.bureau-fiche');
    const rang = bureau.locator('.bx-rang');
    await expect(bureau.locator('.bureau-indicateurs li')).toHaveCount(4);
    await expect(fiches).toHaveCount(4);
    await expect(bureau.locator('.bx-actions a')).toHaveCount(4);
    await expect(bureau.locator('.postuler-bouton')).toHaveCount(variante ? 4 : 0);
    await expect(rang).toHaveCount(variante ? 1 : 0);
    await expect(page.locator('.dock,.nx,.pc-palais')).toHaveCount(0);
    await expect(fiches.first()).toBeInViewport();
    if (variante) {
      const ligne = (await rang.boundingBox())!;
      expect(ligne.y + ligne.height).toBeLessThanOrEqual((await fiches.first().boundingBox())!.y);
    }
    await verifierLargeur(page);
    const total = Number((await bureau.locator('.bx-toutes').innerText()).match(/\d+/)?.[0]);
    await bureau.locator('.bx-toutes').click();
    await expect(page).toHaveURL(/#offres$/);
    await expect(page.locator('.fiche-titre a').first()).toBeVisible();
    await expect(page.locator('.offers .fiche')).toHaveCount(total, { timeout: 30000 });
  });
}
