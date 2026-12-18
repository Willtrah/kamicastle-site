import { resolve } from 'node:path';
import type { Piste } from './lot';
import { specialites } from './lot';

const metiers = [
  'Animation 2D de personnages, animateur cut-out, marionnettes Toon Boom Harmony ou Spine, animation FX 2D',
  'Character layout, posing, dessin de personnages, storyboard, mise en scène de plans pour film animé',
  'Technicienne vidéo mapping, projection scénique, régie vidéo de spectacle, Resolume et vidéoprojecteurs',
  'Gestion de projet, production et administration, commerce ou développement logiciel',
];

// Classement relatif sans seuil en pourcentage. Le score affiché provient du profil sur l'appareil.
export async function classer(pistes: Piste[]) {
  if (!pistes.length) return pistes;
  const { env, pipeline } = await import('@huggingface/transformers');
  env.allowRemoteModels = false;
  env.localModelPath = resolve(import.meta.dirname, '../../dist/modeles') + '/';
  const moteur = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', {
    dtype: 'q8',
    local_files_only: true,
    device: 'cpu',
    session_options: { intraOpNumThreads: 2 },
  });
  try {
    const encoder = async (texte: string) => {
      const tenseur = await moteur(texte, { pooling: 'mean', normalize: true });
      const v = Array.from(tenseur.data as Float32Array);
      tenseur.dispose();
      return v;
    };
    const centres: number[][] = [];
    for (const m of metiers) centres.push(await encoder('query: ' + m));
    const rangs: Array<{ p: Piste; poids: number }> = [];
    for (const p of pistes) {
      const v = await encoder('passage: ' + p.offre.titre + ' · ' + p.offre.description);
      const scores = centres.map((c) => c.reduce((s, n, i) => s + n * v[i]!, 0));
      const meilleur = Math.max(...scores.slice(0, 3));
      const categorie = specialites[scores.indexOf(meilleur)]!;
      const marge = meilleur - scores[3]!;
      // Une annonce atypique est proposée comme piste voisine et reste à vérifier.
      rangs.push({
        p: { ...p, proche: categorie, annexe: p.annexe || marge <= 0 || categorie !== p.proche },
        poids: marge,
      });
    }
    return rangs.sort((a, b) => b.poids - a.poids).map((r) => r.p);
  } finally {
    await moteur.dispose();
  }
}
