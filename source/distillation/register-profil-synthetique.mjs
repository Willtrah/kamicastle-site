/**
 * Enregistre le hook ESM `loader-profil-synthetique.mjs` avant l'exécution de `tsx`.
 * Usage depuis `cwd = source/` :
 *   npx tsx --import ./distillation/register-profil-synthetique.mjs distillation/generate.ts
 */
import { register } from 'node:module';

register(new URL('./loader-profil-synthetique.mjs', import.meta.url));
