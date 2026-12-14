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
const insigne = `<svg class="insigne" aria-hidden="true" viewBox="0 0 120 79" fill="none" stroke="currentColor" stroke-width="1.5">
<path d="M31 25L60 5L89 25V51L60 75L31 51Z M36 28L60 11L84 28V49L60 69L36 49Z"/>
<path d="M27 29L8 16L19 34L27 38M27 44L8 31L19 49L28 53M93 29L112 16L101 34L93 38M93 44L112 31L101 49L92 53"/>
<path d="M48 30L45 18L54 24L60 15L66 24L75 18L72 30Z" fill="currentColor"/>
<path d="M48 35H58M48 57H58M53 35V57M63 35H73M69 35L54 48M61 42L71 57H65" stroke-width="2.6"/>
</svg>`;
const titre = '<h1>Kami <span>Castle</span><small class="titre">Le seuil du château</small></h1>';
// Ne modifier que le titre et le décor. L'intégralité du formulaire est conservée.
const rendu = original.replace('<main>', '<main>' + insigne)
  .replace('<h1>Le seuil <span>du château.</span></h1>', titre)
  .replace('</style>', () => css.replace('IMAGE_WEBP', image) + '\n</style>');
if (!rendu.includes(insigne) || !rendu.includes(titre)) throw Error('Titre inconnu');
await writeFile(sortie, rendu, { flag: 'wx', mode: 0o600 });
