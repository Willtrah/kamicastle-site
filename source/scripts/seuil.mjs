// Habillage de la porte hors dépôt. Écrit toujours une nouvelle copie hors de dist.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';

const [, , source, sortie] = process.argv;
if (!source || !sortie || extname(source) !== extname(sortie) ||
    /[/\\](dist|public)[/\\]/.test(resolve(sortie))) {
  throw Error('Usage : node scripts/seuil.mjs original.php copie.php (hors espace public)');
}
const original = await readFile(source, 'utf8');
if (!original.includes('seuil') || !original.includes('.saisie') ||
    original.split('</style>').length !== 2 || original.includes('seuil-celeste')) {
  throw Error('Version de porte inconnue ou déjà habillée.');
}
const image = await readFile(new URL('../client/public/media/seuil.webp', import.meta.url), 'base64');
const css = await readFile(new URL('./seuil.css', import.meta.url), 'utf8');
// Les guillemets sont évités pour les gabarits PHP entre guillemets ou en heredoc.
const ajout = css.replace('IMAGE_WEBP', image);
await writeFile(sortie, original.replace('</style>', () => ajout + '\n</style>'), { flag: 'wx', mode: 0o600 });
