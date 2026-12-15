/**
 * Émet `distillation/out/noyau.txt` et `distillation/out/noyau.meta.json` directement
 * depuis `construireNoyau()` (jamais recopié à la main).
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/noyau-emit.ts
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  construireNoyau,
  hashNoyauBase,
  HUMEURS_DARK,
  POSES_DARK,
  VERSION_NOYAU,
} from '../shared/renaissance/noyau-dark-kami';

const DISTILL_DIR = import.meta.dirname;
const OUT_DIR = path.join(DISTILL_DIR, 'out');

mkdirSync(OUT_DIR, { recursive: true });

const noyau = construireNoyau();
const shaNode = createHash('sha256').update(noyau, 'utf8').digest('hex');
const shaPur = hashNoyauBase();

if (shaNode !== shaPur) {
  throw new Error(`Divergence SHA-256 noyau : node=${shaNode} vs pur=${shaPur}`);
}

const noyauPath = path.join(OUT_DIR, 'noyau.txt');
const metaPath = path.join(OUT_DIR, 'noyau.meta.json');

writeFileSync(noyauPath, noyau, 'utf8');
writeFileSync(
  metaPath,
  JSON.stringify(
    {
      version: VERSION_NOYAU,
      sha256: shaNode,
      bytes: Buffer.byteLength(noyau, 'utf8'),
      chars: noyau.length,
      humeurs: HUMEURS_DARK,
      nb_humeurs: HUMEURS_DARK.length,
      nb_poses: POSES_DARK.length,
      generated_at: new Date().toISOString(),
    },
    null,
    2,
  ) + '\n',
  'utf8',
);

console.log(
  JSON.stringify(
    {
      ok: true,
      cwd: process.cwd(),
      noyau_path: path.relative(process.cwd(), noyauPath),
      meta_path: path.relative(process.cwd(), metaPath),
      version: VERSION_NOYAU,
      sha256: shaNode,
      bytes: Buffer.byteLength(noyau, 'utf8'),
      chars: noyau.length,
    },
    null,
    2,
  ),
);
