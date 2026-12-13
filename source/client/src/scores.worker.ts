import { analyserOffre, type OffreAScorer } from '../../collector/scoring/score';
import type { Profil } from '../../shared/profil';

// Même moteur que l'import manuel. Rien à lire sur le réseau ni à persister.
self.onmessage = ({ data }: MessageEvent<{ profil: Profil; offres: OffreAScorer[] }>) => {
  self.postMessage(data.offres.map((o) => analyserOffre(o, data.profil)));
};
