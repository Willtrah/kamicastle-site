import { analyserOffre, type OffreAScorer } from '../../collector/scoring/score';
import { profil } from '../../shared/profil-joanna';
import type { Analyse, Offre } from '../../shared/types';

// L'historique et la collecte peuvent contenir deux versions d'une annonce.
// Une modification de fin de description ou de pays doit aussi invalider le score.
const analyses = new Map<string, { offre: OffreAScorer; analyse: Analyse }>();
function retrouver(o: Offre) {
  const entree = analyses.get(o.id);
  const a = entree?.offre;
  return a &&
    a.titre === o.titre &&
    a.description === o.description &&
    a.experienceLibelle === o.experienceLibelle &&
    a.contrat === o.contrat &&
    a.teletravail === o.teletravail &&
    a.lieu.ville === o.lieu.ville &&
    a.lieu.pays === o.lieu.pays &&
    a.lieu.codePays === o.lieu.codePays
    ? entree.analyse
    : undefined;
}

function champs({ titre, description, experienceLibelle, contrat, teletravail, lieu }: Offre): OffreAScorer {
  return { titre, description, experienceLibelle, contrat, teletravail, lieu };
}

export function analyseMemo(o: Offre) {
  const connue = retrouver(o);
  if (connue) return connue;
  const analyse = analyserOffre(o, profil);
  analyses.set(o.id, { offre: champs(o), analyse });
  return analyse;
}

/** Prépare les gros lots sans bloquer les portes, la saisie ou le défilement.
 * En cas de CSP restrictive ou de cache hors ligne incomplet, analyseMemo prend le relais. */
export async function preparerScores(lot: readonly Offre[], signal: AbortSignal) {
  const restantes = lot.filter((o) => !retrouver(o));
  if (signal.aborted || restantes.length < 12) return;
  const offres = restantes.map(champs);
  let worker: Worker | undefined;
  try {
    worker = new Worker(new URL('./scores.worker.ts', import.meta.url), { type: 'module' });
    const calcul = worker;
    const scores = await new Promise<Analyse[] | undefined>((resolve) => {
      const terminer = (resultat?: Analyse[]) => {
        signal.removeEventListener('abort', annuler);
        clearTimeout(delai);
        resolve(resultat);
      };
      const annuler = () => terminer();
      const delai = setTimeout(annuler, 15000);
      signal.addEventListener('abort', annuler, { once: true });
      calcul.onmessage = (e) => terminer(e.data);
      calcul.onmessageerror = annuler;
      calcul.onerror = (e) => {
        e.preventDefault();
        annuler();
      };
      try {
        calcul.postMessage({ profil, offres });
      } catch {
        annuler();
      }
    });
    if (signal.aborted) return;
    if (scores && scores.length === offres.length) {
      restantes.forEach((o, i) => analyses.set(o.id, { offre: offres[i]!, analyse: scores[i]! }));
      return;
    }
  } catch {
    // Les navigateurs sans Worker et les refus de démarrage utilisent le même repli.
  } finally {
    worker?.terminate();
  }
  // En mode dégradé, rendre la main entre deux tranches pour les gestes et le rendu.
  let debut = performance.now();
  for (const offre of restantes) {
    if (signal.aborted) return;
    analyseMemo(offre);
    if (performance.now() - debut >= 8) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      debut = performance.now();
    }
  }
}
