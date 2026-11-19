import { readFile } from 'node:fs/promises';
import { exporterPage } from './exporter-page.mjs';

const capture = await readFile(new URL('../docs/recette/soulseed-parcours-mobile.mp4', import.meta.url));
const lecteur = `<details id="film-soulseed" class="film-local">
  <summary>Voir la capture du parcours · 13 s</summary>
  <p>Enregistrement d’une navigation en fenêtre portrait. Les actions dans ce film datent de la capture.</p>
  <video controls playsinline preload="none" width="390" height="844" aria-label="Parcours de Portail à Dark Kami puis recherche d’une liaison absente"><source type="video/mp4" src="data:video/mp4;base64,${capture.toString('base64')}"></video>
  <p>Le trajet enregistré passe par le Nexus. Le second essai, de Glace vers Dark Kami, affiche une absence de chemin déclaré.</p>
</details>`;

await exporterPage('SoulSeed.html', 'src/soulseed/portable.tsx', 'soulseed.html', process.argv[2], html => {
  const emplacement = '<!-- capture hors ligne -->';
  if (!html.includes(emplacement)) throw new Error('Emplacement de la capture absent.');
  return html.replace(emplacement, () => lecteur);
});
