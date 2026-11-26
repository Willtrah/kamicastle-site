import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import * as marees from '../client/public/genesis-v/moteur.mjs'
import { ETAPES, Memoire, chemin, faconner, libre } from '../client/src/beta/serre/monde.mjs'

const cap = marees.sonder(2, 195)
const vol = marees.simuler(cap.angle, cap.force)
const dernier = vol.points.length - 1
const pli = faconner(marees, cap.angle, cap.force, dernier)
const interrompu = faconner(marees, cap.angle, cap.force, Math.floor(dernier / 2))
assert.equal(vol.fin, 'porte')
assert.deepEqual(
  pli.marques,
  [0.18, 0.52, 0.86].map((t) => vol.points[Math.round(t * dernier)]),
)
assert.notEqual(pli.envergure, interrompu.envergure)
assert.throws(() => faconner(marees, cap.angle, cap.force, dernier + 1))

const origine = { x: 0, z: 2 },
  cible = { x: 0, z: -4.2 }
const detour = chemin(origine, cible)
assert.ok(detour.length > 1)
assert.deepEqual(detour.at(-1), cible)
let depart = origine
for (const arret of detour) {
  for (let i = 1; i <= 30; i++) {
    assert.ok(libre(depart.x + ((arret.x - depart.x) * i) / 30, depart.z + ((arret.z - depart.z) * i) / 30))
  }
  depart = arret
}
assert.deepEqual(chemin(ETAPES.table, { x: 0, z: -1.55 }), [])
const carnet = new Memoire()
carnet.noter('sonde', 'dk', ['dk'], null, cap.essais)
carnet.noter('retour', 'jo', ['pk'], interrompu)
carnet.noter('pli', 'jo', ['pk'], interrompu)
assert.equal(carnet.vusPar('dk').length, 1)
assert.equal(
  carnet.vusPar('pk').some((f) => f.type === 'sonde'),
  false,
)
assert.deepEqual(Memoire.relire(carnet.exporter(), marees).ouvrage, carnet.ouvrage)
carnet.noter('envol', 'jo', ['pk'], interrompu)
const depuisArchive = Memoire.relire(carnet.exporter(), marees)
assert.equal(depuisArchive.ouvrage, null)
assert.deepEqual(depuisArchive.galerie, carnet.galerie)
const invalide = JSON.parse(carnet.exporter())
invalide.galerie[0].trame += 1
assert.throws(() => Memoire.relire(JSON.stringify(invalide), marees))
console.log(
  'OK trois empreintes du vrai vol, rappel distinct, contournement, témoins, restauration et intégrité.',
)

if (process.argv.includes('--navigateur')) {
  const { chromium } = await import('playwright')
  const { expect } = await import('@playwright/test')
  const fichier = new URL('../dist-recette/La_Serre_des_plis.html', import.meta.url)
  const dossier = new URL('../dist-recette/genesis-vi/', import.meta.url)
  await mkdir(dossier, { recursive: true })
  const cheminPhoto = (nom) => fileURLToPath(new URL(nom + '.png', dossier))
  const chrome = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    for (const mobile of [false, true]) {
      const qui = mobile ? 'mobile' : 'bureau'
      const ctx = await chrome.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: mobile ? 'reduce' : 'no-preference',
        deviceScaleFactor: 1,
      })
      try {
        const page = await ctx.newPage(),
          erreurs = [],
          demandes = []
        page.on('pageerror', (e) => erreurs.push(e.message))
        page.on('request', (r) => {
          if (/^https?:/i.test(r.url())) demandes.push(r.url())
        })
        await ctx.setOffline(true)
        await page.goto(fichier.href)
        const el = (id) => page.locator('#' + id)
        const phase = (nom) => expect(el('fenetre')).toHaveAttribute('data-phase', nom)
        await phase('libre')
        await expect(el('fenetre')).toHaveAttribute('data-vue', 'volume')
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
          true,
        )
        await page.screenshot({ path: cheminPhoto('entree-' + qui) })
        await el('choisir-dk').click()
        await el('ecouter').click()
        await expect(el('parole')).toContainText(cap.essais + ' trajectoires')
        await el('adopter').click()
        await expect(el('angle')).toHaveValue(String(cap.angle))
        await el('agir').click()
        if (mobile) {
          await expect(el('agir')).toHaveText('Terminer le vol')
          await phase('vol')
          await el('agir').click()
          await phase('graine')
          await page.locator('[data-lieu=forge]').click()
          await el('agir').click()
          await phase('pli')
          await page.locator('details.carnet summary').click()
          await el('conserver').check()
          await page.reload()
          await phase('pli')
          await el('choisir-dk').click()
          await page.locator('[data-lieu=perchoir]').click()
          await el('agir').click()
          await phase('libre')
          await expect(el('mission')).toContainText('1 phalène')
          await el('merci').click()
          await expect(el('parole')).toContainText('température de mon atmosphère')
          await el('mode').click()
          await expect(el('fenetre')).toHaveAttribute('data-vue', 'plan')
          await el('mode').click()
          await expect(el('fenetre')).toHaveAttribute('data-vue', 'volume')
          await page.evaluate(() => window.scrollTo(0, 0))
          await page.screenshot({ path: cheminPhoto('premiere-phalene') })
          await page.locator('details.carnet summary').click()
          await el('temoin').selectOption('pk')
          await expect(el('faits')).not.toContainText('580 trajectoires')
          await el('temoin').selectOption('dk')
          await expect(el('faits')).toContainText('580 trajectoires')
        } else {
          await el('rappeler').click()
          await phase('graine')
          await expect(el('etat')).toContainText('trame')
          await el('mode').click()
          await expect(el('fenetre')).toHaveAttribute('data-vue', 'plan')
          await el('plan').focus()
          await page.keyboard.down('ArrowRight')
          try {
            await expect(el('lieu')).toHaveText('Allée de la serre', { timeout: 15000 })
          } finally {
            await page.keyboard.up('ArrowRight')
          }
          await page.evaluate(() => window.scrollTo(0, 0))
          await page.screenshot({ path: cheminPhoto('plan-botanique') })
        }
        assert.deepEqual(erreurs, [])
        assert.deepEqual(demandes, [])
        console.log('OK ' + qui + ' Chromium hors ligne, vrai volume WebGL, commandes et bascule de vue.')
      } finally {
        await ctx.close()
      }
    }
  } finally {
    await chrome.close()
  }
}
