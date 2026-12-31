/**
 * La veille automatique : le serveur relit les sources d'annonces (veille/veille.php),
 * vérifie les liens, et le site affiche le dernier résultat. Si le serveur ne répond pas,
 * le site garde les annonces vérifiées enregistrées lors de la dernière mise en ligne.
 */
import { offreSchema, offresFichierSchema, sourcesFichierSchema, type Offre, type OffresFichier, type SourcesFichier } from '../../shared/types';

import { z } from 'zod';
import type { FicheConservee } from './historique';

const entier = z.number().int().nonnegative();
const bilanNinjaSchema = z.object({
  date: z.union([z.iso.date(), z.iso.datetime({offset:true})]),
  activesAvant: entier, activesApres: entier, totalConserve: entier,
  baisse: entier, entrees: entier, sorties: entier,
  // PHP peut sérialiser un tableau associatif vide sous la forme [].
  motifs: z.preprocess(v=>Array.isArray(v)&&v.length===0?{}:v, z.record(z.string(), entier)),
});
export type BilanNinja = z.infer<typeof bilanNinjaSchema>;

export interface EtatVeille {
  offres: OffresFichier;
  sources: SourcesFichier | null;
  historique?: Omit<OffresFichier, 'offres'> & {offres: FicheConservee[]};
  ninja?: BilanNinja;
  aReverifier?: Set<string>;
  /** Date de la dernière lecture réussie (ISO). */
  maj: string;
  ageSec: number;
  /** Au-delà de cet âge (en secondes), la veille relit les sources. */
  intervalle: number;
  enCours: boolean;
}

const adresse = (action: string) => `${import.meta.env.BASE_URL}veille/veille.php?a=${action}`;

function limiter(signal?: AbortSignal) {
  const ctrl = new AbortController();
  const fin = () => ctrl.abort();
  if (signal?.aborted) fin();
  else signal?.addEventListener('abort', fin, { once: true });
  const timer = setTimeout(fin, 20000);
  return { signal: ctrl.signal, terminer: () => {
    clearTimeout(timer);
    signal?.removeEventListener('abort', fin);
  }};
}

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

/** Les motifs sont facultatifs. Une note mal formée ne doit pas invalider une fiche. */
export function lireHistorique(brut: unknown, maj: string) {
  const fiches = lireOffres(brut, maj);
  if (!fiches || fiches.origine !== 'reelle') return;
  const notes = new Map<string, Pick<FicheConservee, 'motifArchive' | 'fusionneeAvec'>>();
  for (const fiche of (brut as {offres: unknown[]}).offres) {
    if (!fiche || typeof fiche !== 'object') continue;
    const {id, motifArchive, fusionneeAvec} = fiche as Record<string, unknown>;
    if (typeof id !== 'string') continue;
    notes.set(id, {
      motifArchive: typeof motifArchive === 'string' ? motifArchive.trim() : undefined,
      fusionneeAvec: typeof fusionneeAvec === 'string' ? fusionneeAvec.trim() : undefined,
    });
  }
  return {...fiches, offres: fiches.offres.map(o => ({...o, ...notes.get(o.id)}))};
}

/** Dernier état connu de la veille ; null si le serveur ne répond pas ou n'a encore rien lu. */
export async function chargerVeille(signal?: AbortSignal): Promise<EtatVeille | null> {
  const lecture = limiter(signal);
  try {
    const r = await fetch(adresse('etat'), { signal: lecture.signal, cache: 'no-store', credentials: 'same-origin', redirect: 'error' });
    if (!r.ok) return null;
    const j = (await r.json()) as Record<string, unknown>;
    if (!j || j.ok !== true || j.vide || typeof j.maj !== 'string') return null;
    const offres = lireOffres(j.offres, j.maj);
    if (!offres) return null;
    const sources = sourcesFichierSchema.safeParse(j.sources);
    return {
      offres,
      historique: lireHistorique(j.historique, j.maj),
      aReverifier: new Set((j.offres as {offres: Record<string,unknown>[]}).offres
        .filter(o=>o?.statutFraicheur==='a_reverifier' && typeof o.id==='string')
        .map(o=>o.id as string)),
      ninja: bilanNinjaSchema.safeParse((j.qualite as {ninja?: unknown} | null)?.ninja).data,
      sources: sources.success ? sources.data : null,
      maj: j.maj,
      ageSec: typeof j.ageSec === 'number' ? j.ageSec : 0,
      intervalle: typeof j.intervalle === 'number' ? j.intervalle : 21600,
      enCours: j.enCours === true,
    };
  } catch {
    return null;
  } finally { lecture.terminer(); }
}

export type ReponseRafraichir = 'demarre' | 'frais' | 'en_cours' | 'indisponible';

/** Demande au serveur de relire les sources (il refuse poliment si la veille est déjà fraîche). */
export async function demanderRafraichissement(force = false, signal?: AbortSignal): Promise<ReponseRafraichir> {
  const lecture = limiter(signal);
  try {
    const r = await fetch(adresse('rafraichir') + (force ? '&force=1' : ''), { signal: lecture.signal, cache: 'no-store', credentials: 'same-origin', redirect: 'error' });
    if (!r.ok) return 'indisponible';
    const j = (await r.json()) as { ok?: boolean; demarre?: boolean; raison?: string };
    if (j.ok !== true) return 'indisponible';
    if (j.demarre === true) return 'demarre';
    return j.raison === 'en_cours' ? 'en_cours' : j.raison === 'frais' ? 'frais' : 'indisponible';
  } catch {
    return 'indisponible';
  } finally { lecture.terminer(); }
}
