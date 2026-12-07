/**
 * Adaptateur navigateur du Fil de carrière branché directement sur le stockage R0 de Codex
 * (`client/src/renaissance/session-store.ts`, clés `kami-fil-carriere-v1:<id>`).
 * Aucun stockage concurrent n'est créé.
 */
import type { OffreAnalysee } from '../../../shared/types';
import type { StudioAdn } from '../../../shared/studios-adn';
import { identifiantFil } from '../../../shared/renaissance/brief';
import {
  construireBriefV1DepuisOffre,
  slugifierIdentifiantFil,
  type OutilAtelier,
} from '../../../shared/renaissance/brief-offre';
import {
  creerStockageSessions,
  ErreurSession,
  type SessionV1,
  type StockageSessions,
} from './session-store';

export { ErreurSession, type SessionV1, type StockageSessions } from './session-store';

let instancePartagee: StockageSessions | null = null;

export function obtenirStockageFil(): StockageSessions {
  if (!instancePartagee) {
    instancePartagee = creerStockageSessions();
  }
  return instancePartagee;
}

export function retrouverSessionActivePourOffre(
  offreId: string,
  store: StockageSessions = obtenirStockageFil(),
): SessionV1 | null {
  try {
    const idValide = identifiantFil.safeParse(offreId).success
      ? offreId
      : slugifierIdentifiantFil(offreId, 'offre-demo');
    return store.lister(idValide).find(s => s.etat !== 'archive') ?? null;
  } catch {
    return null;
  }
}

export function lancerOuReprendreSessionPourOffre(
  offre: Pick<OffreAnalysee, 'id' | 'titre' | 'entreprise'>,
  adn: StudioAdn,
  outilForce?: OutilAtelier,
  store: StockageSessions = obtenirStockageFil(),
): SessionV1 {
  const brief = construireBriefV1DepuisOffre(offre, adn, outilForce);
  const existantes = store.lister(brief.offreId);
  const active = existantes.find(s => s.etat !== 'archive' && s.brief.outil === brief.outil)
    ?? existantes.find(s => s.etat !== 'archive');

  if (active) {
    return active.etat === 'brouillon' ? store.reprendre(active.id, active.revision) : active;
  }

  let index = 1;
  let candidatId = slugifierIdentifiantFil(`sess-${brief.offreId}-${brief.outil}`, 'sess-atelier');
  while (index <= 25) {
    try {
      const creee = store.creer(candidatId, brief);
      return store.reprendre(creee.id, creee.revision);
    } catch (err) {
      if (err instanceof ErreurSession && err.code === 'session-existante') {
        index += 1;
        candidatId = slugifierIdentifiantFil(`sess-${brief.offreId}-${brief.outil}-${index}`, `sess-${index}`);
        continue;
      }
      throw err;
    }
  }
  throw new ErreurSession('session-existante');
}

export function retrouverSessionPourAtelier(
  sessionIdParam: string | null,
  offreIdParam: string | null,
  outil: OutilAtelier,
  store: StockageSessions = obtenirStockageFil(),
): { session: SessionV1 | null; erreur: ErreurSession | null } {
  try {
    if (sessionIdParam) {
      const s = store.retrouver(sessionIdParam);
      if (s && s.etat !== 'archive') return { session: s, erreur: null };
    }
    if (offreIdParam) {
      const parOffre = retrouverSessionActivePourOffre(offreIdParam, store);
      if (parOffre) return { session: parOffre, erreur: null };
    }
    if (!sessionIdParam && !offreIdParam) {
      const toutes = store.lister();
      const correspondante =
        toutes.find(s => s.etat !== 'archive' && s.brief.outil === outil) ??
        toutes.find(s => s.etat !== 'archive') ??
        null;
      return { session: correspondante, erreur: null };
    }
    return { session: null, erreur: null };
  } catch (err) {
    if (err instanceof ErreurSession) {
      const fallback = sessionIdParam ? store.copieLocale(sessionIdParam) : null;
      return { session: fallback, erreur: err };
    }
    return { session: null, erreur: new ErreurSession('lecture-impossible') };
  }
}

export function notifierMiseAJourFil() {
  try {
    window.dispatchEvent(new Event('kami:fil-carriere'));
  } catch {
    // Hors navigateur
  }
}
