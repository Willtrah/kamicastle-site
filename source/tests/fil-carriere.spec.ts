import { expect, test } from '@playwright/test';
import path from 'node:path';
import { build } from 'vite';
import type { StockageSessions } from '../client/src/renaissance/session-store';
import { STOCKAGE_TABLE } from '../client/src/studio/tableModel';
import fictif from '../shared/renaissance/brief-fictif.json' with { type: 'json' };

declare global { interface Window { filTest: StockageSessions } }

test('reprend après reload et refuse une révision dépassée dans un deuxième onglet', async ({ context, page }) => {
  const racine = path.resolve(import.meta.dirname, '..');
  // Ce test charge le vrai module sans démarrer le site, sa veille ou un serveur.
  const compilation = await build({
    configFile: false, publicDir: false, logLevel: 'silent', root: racine,
    resolve: { alias: { '@shared': path.join(racine, 'shared') } },
    build: { write: false, lib: { entry: path.join(racine, 'client/src/renaissance/session-store.ts'), formats: ['es'] } },
  });
  const [sortie] = Array.isArray(compilation) ? compilation : [compilation];
  const module = sortie && 'output' in sortie && sortie.output.find(f => f.type === 'chunk' && f.isEntry);
  if (!module || module.type !== 'chunk') throw new Error('Module du Fil introuvable');

  const url = 'https://fil.test/';
  const externes: string[] = [];
  await context.route('**/*', route => {
    const demande = route.request().url();
    if (demande === url) return route.fulfill({ contentType: 'text/html', body:
      '<!doctype html><meta charset="utf-8"><script type="module">import {creerStockageSessions} from "/fil.js"; window.filTest = creerStockageSessions();</script>',
    });
    if (demande === url + 'fil.js') return route.fulfill({ contentType: 'text/javascript', body: module.code });
    externes.push(demande);
    return route.abort();
  });
  await page.goto(url);
  await page.waitForFunction(() => !!window.filTest);
  const dessin = JSON.stringify({ v: 1, titre: 'Film fictif', ips: 24, date: '2026-12-03', images: [
    { id: 'image-a', traits: [{ outil: 'stylo', couleur: '#102030', taille: 2, points: [{ x: 30, y: 12, p: 0.6 }] }] },
  ] });
  const prise = await page.evaluate(({ cle, dessin, fictif }) => {
    localStorage.setItem(cle, dessin);
    const fil = window.filTest;
    const s = fil.creer('test-navigateur', fictif);
    const active = fil.reprendre(s.id, s.revision);
    return fil.cocher(s.id, active.revision, 'anticipation', true);
  }, { cle: STOCKAGE_TABLE, dessin, fictif });

  await page.reload();
  await page.waitForFunction(() => !!window.filTest);
  expect(await page.evaluate(id => window.filTest.retrouver(id), prise.id)).toEqual(prise);
  const autre = await context.newPage();
  await autre.goto(url);
  await autre.waitForFunction(() => !!window.filTest);
  const avancee = await autre.evaluate(s => window.filTest.cocher(s.id, s.revision, 'suspension', true), prise);
  await expect(page.evaluate(s => window.filTest.archiver(s.id, s.revision), prise)).rejects.toThrow('revision-obsolete');
  await expect(page.evaluate(s => window.filTest.terminer(s.id, s.revision), avancee)).rejects.toThrow('brief-incomplet');
  expect(await page.evaluate(() => window.filTest.lister())).toEqual([avancee]);
  expect(await page.evaluate(cle => localStorage.getItem(cle), STOCKAGE_TABLE)).toBe(dessin);
  expect(externes).toEqual([]);
});
