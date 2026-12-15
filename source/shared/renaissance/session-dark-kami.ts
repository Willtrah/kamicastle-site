/**
 * Persistance de session multi-visites et résumé local pour Dark Kami.
 * Fournit explicitement `lireSession`, `ecrireSession`, `viderSession` et `resumer`
 * (sans aucune donnée sensible ni sortie réseau : stockage 100 % local au navigateur).
 */

import { etatDiscoursInitial, type EtatDiscoursKami } from './cerveau-kami';
import {
  contientDonneeSensible,
  ecrireFilPlanetePersistant,
  lireFilPlanetePersistant,
  viderFilPlanetePersistant,
  type BullePersistante,
} from './memoire-planetes';
import { POSES_DARK, type PoseDark } from './noyau-dark-kami';

export const CLE_SESSION_DARK = 'kami-dark-session-v1';
const MAX_BULLES_SESSION = 40;

export interface BulleSessionDark {
  id: string;
  de: 'toi' | 'dark' | 'kami';
  texte: string;
  offresIds?: string[];
  sourceMoteur?: 'onnx-local' | 'repli-deterministe' | 'scene';
}

export interface SessionDarkKami {
  version: 1;
  bulles: BulleSessionDark[];
  discours: EtatDiscoursKami;
  pose: PoseDark;
  nbCompliments: number;
  nbCoupsPorte: number;
  enFuite: boolean;
  resume: string;
  misAJourLe: string | null;
}

let sessionSecours: SessionDarkKami | null = null;

function estPoseValide(v: unknown): v is PoseDark {
  return typeof v === 'string' && (POSES_DARK as readonly string[]).includes(v);
}

function obtenirStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) return storage;
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? (globalThis.localStorage ?? null)
      : null;
  } catch {
    return null;
  }
}

export function sessionDarkVide(): SessionDarkKami {
  return {
    version: 1,
    bulles: [],
    discours: etatDiscoursInitial(),
    pose: 'jauge',
    nbCompliments: 0,
    nbCoupsPorte: 0,
    enFuite: false,
    resume: '',
    misAJourLe: null,
  };
}

/**
 * Résume localement un fil de discussion en une courte note structurée (≤ maxChars)
 * afin d'alimenter le contexte du modèle local entre deux visites sans dépasser le budget tokens mobile.
 * Exclut strictement toute donnée sensible.
 */
export function resumer(
  bulles: readonly Pick<BulleSessionDark, 'de' | 'texte' | 'offresIds'>[],
  maxChars = 280,
): string {
  const propres = bulles.filter(
    b => b.texte.trim().length > 0 && !contientDonneeSensible(b.texte),
  );
  if (propres.length === 0) return '';

  const questions = propres.filter(b => b.de === 'toi').map(b => b.texte.trim());
  const reponses = propres.filter(b => b.de === 'dark').map(b => b.texte.trim());
  const nbOffres = new Set(propres.flatMap(b => b.offresIds ?? [])).size;

  const morceaux: string[] = [];
  if (questions.length > 0) {
    const recentes = questions.slice(-3).map(q => q.replace(/\s+/g, ' ').slice(0, 65));
    morceaux.push(`Sujets récents (${questions.length} échanges) : ${recentes.join(' | ')}`);
  }
  if (nbOffres > 0) {
    morceaux.push(`${nbOffres} offre(s) déjà évoquée(s)`);
  }
  if (reponses.length > 0) {
    const derniere = reponses[reponses.length - 1]!.replace(/\s+/g, ' ').slice(0, 80);
    morceaux.push(`Dernière réplique DK : ${derniere}`);
  }

  const texte = morceaux.join(' · ');
  if (texte.length <= maxChars) return texte;
  return `${texte.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
}

function nettoyerBulles(brut: unknown): BulleSessionDark[] {
  if (!Array.isArray(brut)) return [];
  const resultat: BulleSessionDark[] = [];
  for (const item of brut) {
    if (!item || typeof item !== 'object') continue;
    const b = item as Partial<BulleSessionDark>;
    if (
      typeof b.id === 'string' &&
      typeof b.texte === 'string' &&
      (b.de === 'toi' || b.de === 'dark' || b.de === 'kami') &&
      !contientDonneeSensible(b.texte)
    ) {
      resultat.push({
        id: b.id.slice(0, 64),
        de: b.de,
        texte: b.texte.slice(0, 1200),
        ...(Array.isArray(b.offresIds)
          ? { offresIds: b.offresIds.filter((x): x is string => typeof x === 'string').slice(0, 6) }
          : {}),
        ...(b.sourceMoteur === 'onnx-local' ||
        b.sourceMoteur === 'repli-deterministe' ||
        b.sourceMoteur === 'scene'
          ? { sourceMoteur: b.sourceMoteur }
          : {}),
      });
    }
  }
  return resultat.slice(-MAX_BULLES_SESSION);
}

function nettoyerDiscours(brut: unknown): EtatDiscoursKami {
  const base = etatDiscoursInitial();
  if (!brut || typeof brut !== 'object') return base;
  const d = brut as Partial<EtatDiscoursKami>;
  return {
    ...base,
    ...(typeof d.dernierSujet === 'string' ? { dernierSujet: d.dernierSujet } : {}),
    ...(Array.isArray(d.dernieresOffresIds)
      ? { dernieresOffresIds: d.dernieresOffresIds.filter((x): x is string => typeof x === 'string').slice(0, 12) }
      : {}),
    ...(typeof d.dernierStudio === 'string' || d.dernierStudio === null ? { dernierStudio: d.dernierStudio } : {}),
    ...(typeof d.derniereVille === 'string' || d.derniereVille === null ? { derniereVille: d.derniereVille } : {}),
    ...(typeof d.derniereQuestion === 'string' && !contientDonneeSensible(d.derniereQuestion)
      ? { derniereQuestion: d.derniereQuestion.slice(0, 240) }
      : {}),
    ...(typeof d.enPauseBoulot === 'boolean' ? { enPauseBoulot: d.enPauseBoulot } : {}),
    ...(typeof d.nbTours === 'number' && Number.isFinite(d.nbTours) && d.nbTours >= 0
      ? { nbTours: Math.floor(d.nbTours) }
      : {}),
    ...(d.recit && typeof d.recit === 'object' ? { recit: d.recit } : {}),
    ...(d.conte && typeof d.conte === 'object' ? { conte: d.conte } : {}),
    ...(d.confidence === 'jour' || d.confidence === 'dessin' ? { confidence: d.confidence } : {}),
    ...(d.pistes && typeof d.pistes === 'object' ? { pistes: d.pistes } : {}),
  };
}

/**
 * Relit la session Dark Kami entre visites (repli sur le fil historique `kami-incarnation-fil-dark-v1`
 * si aucune session v1 n'existe encore, puis repli mémoire si `localStorage` est bloqué).
 */
export function lireSession(storage?: Storage | null): SessionDarkKami {
  const st = obtenirStorage(storage);
  if (!st) {
    return sessionSecours
      ? { ...sessionSecours, bulles: [...sessionSecours.bulles] }
      : sessionDarkVide();
  }
  try {
    const brut = st.getItem(CLE_SESSION_DARK);
    if (brut) {
      const j = JSON.parse(brut) as Partial<SessionDarkKami>;
      if (j && j.version === 1) {
        const bulles = nettoyerBulles(j.bulles);
        return {
          version: 1,
          bulles,
          discours: nettoyerDiscours(j.discours),
          pose: estPoseValide(j.pose) ? j.pose : 'jauge',
          nbCompliments:
            typeof j.nbCompliments === 'number' && Number.isFinite(j.nbCompliments)
              ? Math.max(0, Math.min(20, Math.floor(j.nbCompliments)))
              : 0,
          nbCoupsPorte:
            typeof j.nbCoupsPorte === 'number' && Number.isFinite(j.nbCoupsPorte)
              ? Math.max(0, Math.min(50, Math.floor(j.nbCoupsPorte)))
              : 0,
          enFuite: Boolean(j.enFuite),
          resume: typeof j.resume === 'string' && !contientDonneeSensible(j.resume)
            ? j.resume.slice(0, 320)
            : resumer(bulles),
          misAJourLe: typeof j.misAJourLe === 'string' ? j.misAJourLe.slice(0, 32) : null,
        };
      }
    }
  } catch {
    if (sessionSecours) return { ...sessionSecours, bulles: [...sessionSecours.bulles] };
  }

  // Rétrocompatibilité avec le fil existant (`kami-incarnation-fil-dark-v1`)
  const ancienFil = lireFilPlanetePersistant('dark', st);
  if (ancienFil.length > 0) {
    const bulles: BulleSessionDark[] = ancienFil.map(b => ({
      id: b.id,
      de: b.de === 'kami' ? 'kami' : b.de === 'toi' ? 'toi' : 'dark',
      texte: b.texte,
      ...(b.offresIds ? { offresIds: b.offresIds } : {}),
    }));
    return {
      ...sessionDarkVide(),
      bulles,
      resume: resumer(bulles),
    };
  }

  return sessionDarkVide();
}

/**
 * Enregistre la session complète de Dark Kami et synchronise aussi le fil persistant partagé
 * pour que `TroneChateauVivant` reste cohérent.
 */
export function ecrireSession(session: SessionDarkKami, storage?: Storage | null): boolean {
  const bulles = nettoyerBulles(session.bulles);
  const propre: SessionDarkKami = {
    version: 1,
    bulles,
    discours: nettoyerDiscours(session.discours),
    pose: estPoseValide(session.pose) ? session.pose : 'jauge',
    nbCompliments: Math.max(0, Math.min(20, Math.floor(session.nbCompliments || 0))),
    nbCoupsPorte: Math.max(0, Math.min(50, Math.floor(session.nbCoupsPorte || 0))),
    enFuite: Boolean(session.enFuite),
    resume: resumer(bulles),
    misAJourLe: new Date().toISOString(),
  };
  sessionSecours = propre;

  const filCompatible: BullePersistante[] = bulles.map(b => ({
    id: b.id,
    de: b.de,
    texte: b.texte,
    heure: '',
    ...(b.offresIds ? { offresIds: b.offresIds } : {}),
  }));
  ecrireFilPlanetePersistant('dark', filCompatible, storage);

  const st = obtenirStorage(storage);
  if (!st) return false;
  try {
    if (bulles.length > 0 || propre.nbCoupsPorte > 0 || propre.nbCompliments > 0 || propre.enFuite) {
      st.setItem(CLE_SESSION_DARK, JSON.stringify(propre));
    } else {
      st.removeItem(CLE_SESSION_DARK);
    }
    return true;
  } catch {
    return false;
  }
}

export function viderSession(storage?: Storage | null): void {
  sessionSecours = null;
  viderFilPlanetePersistant('dark', storage);
  const st = obtenirStorage(storage);
  if (!st) return;
  try {
    st.removeItem(CLE_SESSION_DARK);
  } catch {
    /* mémoire seule */
  }
}
