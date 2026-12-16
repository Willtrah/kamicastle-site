// Lancer après npm run build. Aucune connexion au domaine ni à la Chambre.
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const serveur = await preview({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: false,
  preview: { host: '127.0.0.1', port: 4296, strictPort: true },
});
const origine = 'http://127.0.0.1:4296';
let navigateur;
try {
  navigateur = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  });
  for (const bride of [false, true]) {
    const page = await navigateur.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
    });
    await page.route('**/*', (route) => {
      const requete = route.request(),
        url = new URL(requete.url());
      if (url.origin !== origine || requete.method() !== 'GET' || url.pathname.includes('.php'))
        return route.abort();
      return route.continue();
    });
    await page.goto(origine);
    await page.locator('.pc-deployer').waitFor();
    await page.locator('button[data-monde=nexus]').click();
    await page.locator('.pc-palais[data-monde=nexus] .pc-special').click();
    await page.locator('.nx-charger').waitFor();
    // Conserver les horodatages du navigateur, sans inventer d'images ni de collisions.
    if (bride)
      await page.evaluate(() => {
        const raf = window.requestAnimationFrame.bind(window),
          annuler = window.cancelAnimationFrame.bind(window);
        const attentes = new Map();
        let compteur = -1;
        window.requestAnimationFrame = (rappel) => {
          const id = compteur--,
            debut = performance.now();
          const attendre = (t) => {
            if (t - debut < 39) {
              attentes.set(id, raf(attendre));
              return;
            }
            attentes.delete(id);
            rappel(t);
          };
          attentes.set(id, raf(attendre));
          return id;
        };
        window.cancelAnimationFrame = (id) => {
          annuler(attentes.get(id) ?? id);
          attentes.delete(id);
        };
      });
    const commande = page.locator('.nx-charger');
    await commande.scrollIntoViewIfNeeded();
    const rect = await commande.boundingBox();
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await page.evaluate(() => {
      const stats = document.querySelector('.nrx-mesures');
      window.bilan = { pic: 0, derniereMesure: '', duree: 0 };
      document.querySelector('.nx-charger').addEventListener(
        'pointerdown',
        () => {
          const debut = performance.now();
          const suivi = new MutationObserver(() => {
            if (!stats.isConnected) {
              window.bilan.duree = Math.round(performance.now() - debut);
              suivi.disconnect();
              return;
            }
            const sorties = stats.querySelectorAll('output');
            window.bilan.pic = Math.max(window.bilan.pic, Number(sorties[0].textContent));
            window.bilan.derniereMesure = sorties[3].textContent;
          });
          suivi.observe(document.querySelector('dialog.nx'), {
            childList: true,
            subtree: true,
            characterData: true,
          });
        },
        { once: true },
      );
    });
    await page.mouse.down();
    await page.locator('.nx[data-seul=true]').waitFor({ timeout: 80000 });
    await page.mouse.up();
    const mesures = await page.evaluate(() => ({
      ...window.bilan,
      masse: localStorage.getItem('kami-naissance-physique-v1'),
    }));
    console.log(JSON.stringify({ bride, ...mesures }));
    assert.ok(mesures.pic > 0 && mesures.duree > 0);
    assert.ok(['24', '36', '48'].includes(mesures.masse));
    assert.equal(await page.locator('.nx-astre').count(), 0);
    await page.close();
  }
} finally {
  await navigateur?.close();
  serveur.httpServer.close();
}
