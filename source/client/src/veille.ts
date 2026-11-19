/**
 * La veille automatique : le serveur relit les sources d'annonces (veille/veille.php),
 * vérifie les liens, et le site affiche le dernier résultat. Si le serveur ne répond pas,
 * le site garde les annonces vérifiées enregistrées lors de la dernière mise en ligne.
 */
import { offreSchema, offresFichierSchema, sourcesFichierSchema, type Offre, type OffresFichier, type SourcesFichier } from '../../shared/types';

import { coeurReel, type Motif } from './soulseed/coeur';

export interface EtatVeille {
  offres: OffresFichier;
  sources: SourcesFichier | null;
  historique?: OffresFichier;
  /** Date de la dernière lecture réussie (ISO). */
  maj: string;
  ageSec: number;
  /** Au-delà de cet âge (en secondes), la veille relit les sources. */
  intervalle: number;
  enCours: boolean;
}

const adresse = (action: string) => `${import.meta.env.BASE_URL}veille/veille.php?a=${action}`;

/** Accepte un fichier dont quelques annonces seulement sont invalides : on garde les autres. */
function lireOffres(brut: unknown, maj: string): OffresFichier | null {
  const complet = offresFichierSchema.safeParse(brut);
  if (complet.success) return complet.data;
  const liste = (brut as { offres?: unknown } | null)?.offres;
  if (!Array.isArray(liste)) return null;
  const vues = new Set<string>();
  const valides: Offre[] = [];
  for (const o of liste) {
    const r = offreSchema.safeParse(o);
    if (r.success && !vues.has(r.data.id) && r.data.origine === 'reelle') { vues.add(r.data.id); valides.push(r.data); }
  }
  return { version: 1, origine: 'reelle', genereLe: maj, offres: valides };
}

/** Dernier état connu de la veille ; null si le serveur ne répond pas ou n'a encore rien lu. */
export async function chargerVeille(signal?: AbortSignal, coeur = coeurReel): Promise<EtatVeille | null> {
  const op = coeur.demarrer('veille');
  const interrompre = () => op.finir('interrompu', undefined, 'sortie');
  if (signal?.aborted) { interrompre(); return null; }
  signal?.addEventListener('abort', interrompre, { once: true });
  let motif: Motif = 'acces';
  try {
    const r = await fetch(adresse('etat'), { signal, cache: 'no-store' });
    if (!r.ok) { op.finir('rupture', undefined, 'http'); return null; }
    op.passage();
    motif = 'format';
    const j = (await r.json()) as Record<string, unknown>;
    if (j?.ok === true && j.vide) { op.finir('inconnu', undefined, 'absent'); return null; }
    if (!j || j.ok !== true || typeof j.maj !== 'string') { op.finir('rupture', undefined, 'format'); return null; }
    const offres = lireOffres(j.offres, j.maj);
    if (!offres) { op.finir('rupture', undefined, 'format'); return null; }
    const sources = sourcesFichierSchema.safeParse(j.sources);
    const maj = Date.parse(j.maj);
    const listeBrute = (j.offres as { offres?: unknown } | null)?.offres;
    if (Array.isArray(listeBrute) && offres.offres.length < listeBrute.length) op.finir('inconnu', undefined, 'partiel', maj);
    else if (offres.origine === 'exemple') op.finir('inconnu', undefined, 'exemple', maj);
    else op.finir('resolution', offres.offres.filter(o => o.origine === 'reelle').length, undefined, maj);
    coeur.associerLecture(offres.offres, op.id);
    return {
      offres,
      historique: lireOffres(j.historique, j.maj) ?? undefined,
      sources: sources.success ? sources.data : null,
      maj: j.maj,
      ageSec: typeof j.ageSec === 'number' ? j.ageSec : 0,
      intervalle: typeof j.intervalle === 'number' ? j.intervalle : 21600,
      enCours: j.enCours === true,
    };
  } catch {
    if (signal?.aborted) interrompre(); else op.finir('rupture', undefined, motif);
    return null;
  } finally {
    signal?.removeEventListener('abort', interrompre);
  }
}

export type ReponseRafraichir = 'demarre' | 'frais' | 'en_cours' | 'indisponible';

/** Demande au serveur de relire les sources (il refuse poliment si la veille est déjà fraîche). */
export async function demanderRafraichissement(force = false, signal?: AbortSignal): Promise<ReponseRafraichir> {
  try {
    const r = await fetch(adresse('rafraichir') + (force ? '&force=1' : ''), { signal, cache: 'no-store' });
    if (!r.ok) return 'indisponible';
    const j = (await r.json()) as { ok?: boolean; demarre?: boolean; raison?: string };
    if (j.demarre) return 'demarre';
    return j.raison === 'en_cours' ? 'en_cours' : 'frais';
  } catch {
    return 'indisponible';
  }
}
