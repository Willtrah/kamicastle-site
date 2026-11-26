import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const racine = fileURLToPath(new URL('../', import.meta.url))
const cible = resolve(process.argv[2] || resolve(racine, 'dist-recette/La_Serre_des_plis.html'))
const entree =
  "import {demarrer} from './client/src/beta/serre/atelier.mjs'; import * as marees from './client/public/genesis-v/moteur.mjs'; demarrer(marees);"
const paquet = await build({
  stdin: { contents: entree, resolveDir: racine },
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  legalComments: 'inline',
  write: false,
})
const require = createRequire(import.meta.url)
const licence = await readFile(resolve(dirname(require.resolve('three')), '../LICENSE'), 'utf8')
let html = await readFile(resolve(racine, 'client/serre.html'), 'utf8')
const css = await readFile(resolve(racine, 'client/src/beta/serre/serre.css'), 'utf8')
html = html
  .replace('href="./genesis-v/index.html"', 'aria-label="Château de Kami"')
  .replace('<link rel="stylesheet" href="./src/beta/serre/serre.css">', () => '<style>' + css + '</style>')
  .replace(
    '<script type="module" src="./src/beta/serre/entree.mjs"></script>',
    () =>
      '<script>/*\n' +
      licence +
      '\n*/\n' +
      paquet.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
await mkdir(dirname(cible), { recursive: true })
await writeFile(cible, html)
console.log(cible)
