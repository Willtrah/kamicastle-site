// Compilé après Vite pour exclure le modèle du préchargement général du château.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const racine = resolve(import.meta.dirname, '..');
const sortie = resolve(racine, 'dist/modeles');
const cache = process.env.KAMI_HF_CACHE || resolve(racine, '../../hf-cache');
const modele = 'Xenova/multilingual-e5-small';
const revision = '761b726dd34fb83930e26aab4e9ac3899aa1fa78';
const attendus = {
  'onnx/model_quantized.onnx': 'f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193',
  'config.json': 'cb99455288675345e1a4f411438d5d0adbba5fbd3a67ea4fb03c015433b996c1',
  'tokenizer_config.json': 'a1d6bc8734a6f635dc158508bef000f8e2e5a759c7d92f984b2c86e5ff53425b',
  'tokenizer.json': '0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39',
};
const lib = resolve(racine, 'node_modules/@huggingface/transformers');
const hachage = (b) => createHash('sha256').update(b).digest('hex');
const fichiers = {};

async function lireArtefact(f, sha) {
  const chemin = resolve(cache, modele, f);
  try {
    const b = await readFile(chemin);
    if (hachage(b) !== sha) throw Error('Empreinte locale différente pour ' + f);
    return b;
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  for (let i = 1; i <= 3; i++) {
    try {
      const r = await fetch('https://huggingface.co/' + modele + '/resolve/' + revision + '/' + f, {
        signal: AbortSignal.timeout(150000),
      });
      if (!r.ok) throw Error('Téléchargement ' + f + ' HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (hachage(b) !== sha) throw Error('Empreinte différente pour ' + f);
      return b;
    } catch (e) {
      if (i === 3) throw e;
      await pause(i * 2200);
    }
  }
}

async function publier(chemin, contenu) {
  const cible = resolve(sortie, chemin);
  await mkdir(dirname(cible), { recursive: true });
  await writeFile(cible, contenu);
  fichiers[chemin] = { sha256: hachage(contenu), octets: contenu.length };
}
for (const [f, h] of Object.entries(attendus)) await publier(modele + '/' + f, await lireArtefact(f, h));
for (const ext of ['wasm', 'mjs']) {
  const nom = 'ort-wasm-simd-threaded.jsep.' + ext;
  await publier('wasm/' + nom, await readFile(resolve(lib, 'dist', nom)));
}
await publier('transformers-3.8.1.js', await readFile(resolve(lib, 'dist/transformers.min.js')));
await copyFile(resolve(lib, 'LICENSE'), resolve(sortie, 'transformers-LICENSE.txt'));
await writeFile(
  resolve(sortie, 'provenance.txt'),
  [
    'Multilingual E5 small / MIT / Microsoft Research',
    'https://huggingface.co/intfloat/multilingual-e5-small',
    'https://huggingface.co/' + modele + '/tree/' + revision,
    'Transformers.js 3.8.1 / Apache-2.0 / Hugging Face',
    'ONNX Runtime Web / MIT / Microsoft Corporation',
    'https://github.com/microsoft/onnxruntime/blob/main/LICENSE',
  ].join('\n'),
);
const b = await build({
  entryPoints: [resolve(racine, 'client/src/renaissance/dark-local.worker.ts')],
  platform: 'browser',
  format: 'esm',
  target: 'es2022',
  bundle: true,
  write: false,
  minify: true,
  plugins: [
    {
      name: 'moteur-local',
      setup(ctx) {
        ctx.onResolve({ filter: /^@huggingface\/transformers$/ }, () => ({
          path: '/modeles/transformers-3.8.1.js',
          external: true,
        }));
      },
    },
  ],
});
await publier('dark-8b71b26.js', b.outputFiles[0].contents);
await writeFile(
  resolve(sortie, 'dark-8b71b26.json'),
  JSON.stringify({ version: '8b71b26', revision, fichiers }, null, 2),
);
console.log('Dark Kami 8b71b26 · modèle local vérifié et compilé.');
