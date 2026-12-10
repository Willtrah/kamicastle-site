/**
 * Moteur déclaratif des Passages Cinématographiques du Château de papier
 * (Opération Incarnation · Acte II · Carbon High)
 *
 * Unifie :
 * - Les 5 portes du Château de papier (Chambre de Joanna, Atelier Table Lumineuse, Vigie, Mur, Observatoire),
 * - Les productions Higgsfield 1080p24 + franchissements intérieurs 3D Origami Blender 5.1.2,
 * - La mémoire de session (visites répétées automatiquement condensées en « passage court »),
 * - Le respect strict de `prefers-reduced-motion: reduce`, de l'économie de données (`saveData`)
 *   et d'un mode choisi par Joanna (`auto` | `complet` | `court` | `direct`),
 * - Le préchargement non bloquant des affiches WebP et flux MP4 `faststart`.
 */

export type PorteChateauId = 'vigie' | 'atelier' | 'mur' | 'observatoire' | 'chambre';

export type ModePassagesChateau = 'auto' | 'complet' | 'court' | 'direct';

export type VariantePassage = 'complet' | 'court' | 'direct';

export interface PassageChateauSpec {
  id: PorteChateauId;
  nom: string;
  kicker: string;
  sousTitre: string;
  icone: string;
  href: string;
  video: string;
  poster: string;
  accentHex: string;
  haloRgba: string;
  fondSeuil: string;
  /** Durée totale de la traversée complète (approche Higgsfield + couloir origami 3D) */
  dureeCompleteMs: number;
  /** Durée condensée lors d'une visite répétée dans la même session */
  dureeCourteMs: number;
  /** Point d'entrée vidéo (secondes) pour le passage condensé (seuil intérieur direct) */
  repeatStartSec: number;
  /** Fenêtre finale (ms) de dissolution optique en iris vers l'interface interactive déjà montée */
  dissolveMs: number;
}

export const PASSAGES_CHATEAU: Readonly<Record<PorteChateauId, PassageChateauSpec>> = {
  chambre: {
    id: 'chambre',
    nom: 'La Chambre de Joanna',
    kicker: 'Aile Rose-Ambre · Seuil Privé',
    sousTitre: 'Espace personnel, candidatures & carnet secret',
    icone: '🗝',
    href: '#chambre',
    video: 'media/passages/passage-chambre.mp4',
    poster: 'media/passages/passage-chambre.webp',
    accentHex: '#f49cbb',
    haloRgba: 'rgba(244, 156, 187, 0.44)',
    fondSeuil:
      'radial-gradient(circle at 50% 48%, rgba(252, 198, 154, 0.86) 0%, rgba(132, 58, 86, 0.76) 46%, rgba(14, 9, 17, 0.96) 100%)',
    dureeCompleteMs: 2650,
    dureeCourteMs: 1120,
    repeatStartSec: 1.42,
    dissolveMs: 480,
  },
  atelier: {
    id: 'atelier',
    nom: 'L’Atelier · Table Lumineuse',
    kicker: 'Nef Centrale · Cadence 24 ips',
    sousTitre: 'Feuilles d’exposition, pelure d’oignon & dessin vivant',
    icone: '✎',
    href: '#atelier/table',
    video: 'media/passages/passage-atelier.mp4',
    poster: 'media/passages/passage-atelier.webp',
    accentHex: '#f6c46b',
    haloRgba: 'rgba(246, 196, 107, 0.44)',
    fondSeuil:
      'radial-gradient(circle at 50% 48%, rgba(252, 212, 136, 0.88) 0%, rgba(142, 86, 28, 0.76) 46%, rgba(14, 10, 7, 0.96) 100%)',
    dureeCompleteMs: 2600,
    dureeCourteMs: 1100,
    repeatStartSec: 1.38,
    dissolveMs: 480,
  },
  vigie: {
    id: 'vigie',
    nom: 'La Vigie des Studios',
    kicker: 'Tour Ouest · Horizon France & Europe',
    sousTitre: 'Catalogue vérifié, filtres par calques & veille active',
    icone: '🔭',
    href: '#offres',
    video: 'media/passages/passage-vigie.mp4',
    poster: 'media/passages/passage-vigie.webp',
    accentHex: '#6ec1ff',
    haloRgba: 'rgba(110, 193, 255, 0.42)',
    fondSeuil:
      'radial-gradient(circle at 50% 48%, rgba(154, 212, 255, 0.86) 0%, rgba(32, 84, 144, 0.78) 46%, rgba(8, 13, 24, 0.96) 100%)',
    dureeCompleteMs: 2600,
    dureeCourteMs: 1100,
    repeatStartSec: 1.38,
    dissolveMs: 480,
  },
  mur: {
    id: 'mur',
    nom: 'Le Mur & Galerie Scénique',
    kicker: 'Aile Est · Projection & Œuvres',
    sousTitre: 'Créations, vidéo mapping & inspirations de l’atelier',
    icone: '✧',
    href: '#atelier',
    video: 'media/passages/passage-mur.mp4',
    poster: 'media/passages/passage-mur.webp',
    accentHex: '#c89bff',
    haloRgba: 'rgba(200, 155, 255, 0.42)',
    fondSeuil:
      'radial-gradient(circle at 50% 48%, rgba(214, 176, 255, 0.86) 0%, rgba(92, 52, 144, 0.78) 46%, rgba(12, 9, 22, 0.96) 100%)',
    dureeCompleteMs: 2600,
    dureeCourteMs: 1100,
    repeatStartSec: 1.38,
    dissolveMs: 480,
  },
  observatoire: {
    id: 'observatoire',
    nom: 'L’Observatoire Céleste',
    kicker: 'Coupole Haute · Univers & Scènes',
    sousTitre: 'Wakfu, Tyler Cross, Bestiale & constellations 24 ips',
    icone: '✦',
    href: '#univers-atelier',
    video: 'media/passages/passage-observatoire.mp4',
    poster: 'media/passages/passage-observatoire.webp',
    accentHex: '#f5d487',
    haloRgba: 'rgba(245, 212, 135, 0.42)',
    fondSeuil:
      'radial-gradient(circle at 50% 48%, rgba(250, 218, 148, 0.86) 0%, rgba(116, 88, 38, 0.76) 46%, rgba(10, 11, 20, 0.96) 100%)',
    dureeCompleteMs: 2650,
    dureeCourteMs: 1120,
    repeatStartSec: 1.42,
    dissolveMs: 480,
  },
};

const CLE_MODE_PASSAGES = 'kami-incarnation-passages-mode-v1';
const CLE_PIECES_VUES = 'kami-incarnation-passages-vus-v1';

let modeMemoire: ModePassagesChateau = 'auto';
const piecesVuesMemoire = new Set<PorteChateauId>();
const precharges = new Set<PorteChateauId>();

export function estPorteChateauId(valeur: string): valeur is PorteChateauId {
  return (
    valeur === 'chambre' ||
    valeur === 'atelier' ||
    valeur === 'vigie' ||
    valeur === 'mur' ||
    valeur === 'observatoire'
  );
}

export function detecterMouvementReduitOuEconomie(): boolean {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    } catch {
      /* environnement test */
    }
  }
  if (typeof navigator !== 'undefined') {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData === true) return true;
  }
  return false;
}

export function lireModePassagesChateau(): ModePassagesChateau {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
      const brut = localStorage.getItem(CLE_MODE_PASSAGES);
      if (brut === 'auto' || brut === 'complet' || brut === 'court' || brut === 'direct') {
        modeMemoire = brut;
        return brut;
      }
    }
  } catch {
    /* repli mémoire */
  }
  return modeMemoire;
}

export function ecrireModePassagesChateau(mode: ModePassagesChateau): void {
  modeMemoire = mode;
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
      localStorage.setItem(CLE_MODE_PASSAGES, mode);
    }
  } catch {
    /* repli mémoire */
  }
}

function lireEnsembleSession(): Set<PorteChateauId> {
  const ensemble = new Set<PorteChateauId>(piecesVuesMemoire);
  try {
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.getItem === 'function') {
      const brut = sessionStorage.getItem(CLE_PIECES_VUES);
      if (brut) {
        const liste = JSON.parse(brut);
        if (Array.isArray(liste)) {
          for (const item of liste) {
            if (typeof item === 'string' && estPorteChateauId(item)) {
              ensemble.add(item);
            }
          }
        }
      }
    }
  } catch {
    /* repli mémoire */
  }
  return ensemble;
}

export function aDejaTraversePiece(id: PorteChateauId): boolean {
  return lireEnsembleSession().has(id);
}

export function marquerPieceTraversee(id: PorteChateauId): void {
  piecesVuesMemoire.add(id);
  const ensemble = lireEnsembleSession();
  ensemble.add(id);
  try {
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.setItem === 'function') {
      sessionStorage.setItem(CLE_PIECES_VUES, JSON.stringify([...ensemble]));
    }
  } catch {
    /* repli mémoire */
  }
}

export function reinitialiserPiecesTraversees(): void {
  piecesVuesMemoire.clear();
  try {
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.removeItem === 'function') {
      sessionStorage.removeItem(CLE_PIECES_VUES);
    }
  } catch {
    /* repli mémoire */
  }
}

export interface PlanPassageResolu {
  jouerCinematique: boolean;
  variante: VariantePassage;
  dureeMs: number;
  startSec: number;
  dejaVisitee: boolean;
  modeActif: ModePassagesChateau;
  spec: PassageChateauSpec;
}

export function resoudrePlanPassage(
  id: PorteChateauId,
  options?: { forcerComplet?: boolean; modeForce?: ModePassagesChateau },
): PlanPassageResolu {
  const spec = PASSAGES_CHATEAU[id];
  const dejaVisitee = aDejaTraversePiece(id);
  const modeActif = options?.modeForce ?? lireModePassagesChateau();

  if (!options?.forcerComplet && (detecterMouvementReduitOuEconomie() || modeActif === 'direct')) {
    return {
      jouerCinematique: false,
      variante: 'direct',
      dureeMs: 0,
      startSec: 0,
      dejaVisitee,
      modeActif,
      spec,
    };
  }

  const jouerComplet =
    Boolean(options?.forcerComplet) ||
    modeActif === 'complet' ||
    (modeActif === 'auto' && !dejaVisitee);

  if (jouerComplet) {
    return {
      jouerCinematique: true,
      variante: 'complet',
      dureeMs: spec.dureeCompleteMs,
      startSec: 0,
      dejaVisitee,
      modeActif,
      spec,
    };
  }

  return {
    jouerCinematique: true,
    variante: 'court',
    dureeMs: spec.dureeCourteMs,
    startSec: spec.repeatStartSec,
    dejaVisitee,
    modeActif,
    spec,
  };
}

/**
 * Précharge l'affiche WebP et amorce les premiers octets MP4 `faststart` au survol ou au focus
 * d'une porte du Château, uniquement lorsque les cinématiques sont actives.
 */
export function prechargerPassageChateau(id: PorteChateauId, baseUrl = '/'): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (precharges.has(id)) return;
  if (detecterMouvementReduitOuEconomie() || lireModePassagesChateau() === 'direct') return;

  precharges.add(id);
  const spec = PASSAGES_CHATEAU[id];
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = `${prefix}${spec.poster}`;
  } catch {
    /* silencieux */
  }

  try {
    const linkId = `kami-preload-passage-${id}`;
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'preload';
      link.as = 'video';
      link.href = `${prefix}${spec.video}`;
      document.head?.appendChild(link);
    }
  } catch {
    /* silencieux */
  }
}
