/**
 * Auréole du Général Mahoraga — adaptation de Dark Kami.
 * La roue tourne d'un cran à chaque épreuve : interaction, échec,
 * compliment, porte, recherche vide, fatigue. L'état est persistant
 * (localStorage) et chaque cran adapte réponses, humeur et comportement.
 * Dark Kami reste une petite planète kawaii d'obsidienne, jamais humanoïde.
 */

export type EpreuveMahoraga =
  | 'interaction'
  | 'echec'
  | 'compliment'
  | 'porte'
  | 'recherche-vide'
  | 'fatigue'
  | 'celebration';

export interface EtatAdaptationMahoraga {
  version: 1;
  /** Nombre total de crans tournés par la roue. */
  cran: number;
  epreuves: Record<EpreuveMahoraga, number>;
  derniereEpreuve: EpreuveMahoraga | null;
  majLe: string | null;
}

export const CLE_MAHORAGA = 'kami.dark.mahoraga.v1';
export const CRANS_PAR_TOUR = 8;

const epreuvesVides = (): Record<EpreuveMahoraga, number> => ({
  interaction: 0, echec: 0, compliment: 0, porte: 0,
  'recherche-vide': 0, fatigue: 0, celebration: 0,
});

export function etatAdaptationInitial(): EtatAdaptationMahoraga {
  return { version: 1, cran: 0, epreuves: epreuvesVides(), derniereEpreuve: null, majLe: null };
}

function valider(brut: unknown): EtatAdaptationMahoraga {
  const base = etatAdaptationInitial();
  if (!brut || typeof brut !== 'object') return base;
  const o = brut as Partial<EtatAdaptationMahoraga>;
  const cran = Number.isFinite(o.cran) ? Math.max(0, Math.floor(o.cran as number)) : 0;
  const epreuves = epreuvesVides();
  if (o.epreuves && typeof o.epreuves === 'object') {
    for (const k of Object.keys(epreuves) as EpreuveMahoraga[]) {
      const v = (o.epreuves as Record<string, unknown>)[k];
      if (Number.isFinite(v)) epreuves[k] = Math.max(0, Math.floor(v as number));
    }
  }
  return {
    version: 1, cran, epreuves,
    derniereEpreuve: o.derniereEpreuve && o.derniereEpreuve in epreuves ? o.derniereEpreuve : null,
    majLe: typeof o.majLe === 'string' ? o.majLe : null,
  };
}

type Stockage = Pick<Storage, 'getItem' | 'setItem'>;
const stockageDefaut = (): Stockage | null => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};

export function lireAdaptationMahoraga(stockage: Stockage | null = stockageDefaut()): EtatAdaptationMahoraga {
  if (!stockage) return etatAdaptationInitial();
  try {
    const brut = stockage.getItem(CLE_MAHORAGA);
    return brut ? valider(JSON.parse(brut)) : etatAdaptationInitial();
  } catch { return etatAdaptationInitial(); }
}

export function ecrireAdaptationMahoraga(etat: EtatAdaptationMahoraga, stockage: Stockage | null = stockageDefaut()): void {
  if (!stockage) return;
  try { stockage.setItem(CLE_MAHORAGA, JSON.stringify(etat)); } catch { /* stockage plein : la roue tourne quand même en mémoire */ }
}

/** Un cran de roue par épreuve. Retourne un nouvel état, sans muter l'ancien. */
export function avancerAdaptation(etat: EtatAdaptationMahoraga, epreuve: EpreuveMahoraga, maintenant = new Date()): EtatAdaptationMahoraga {
  return {
    version: 1,
    cran: etat.cran + 1,
    epreuves: { ...etat.epreuves, [epreuve]: etat.epreuves[epreuve] + 1 },
    derniereEpreuve: epreuve,
    majLe: maintenant.toISOString(),
  };
}

/** Lire, avancer d'un cran, persister : le geste complet à chaque épreuve. */
export function epreuveMahoraga(epreuve: EpreuveMahoraga, stockage: Stockage | null = stockageDefaut()): EtatAdaptationMahoraga {
  const suivant = avancerAdaptation(lireAdaptationMahoraga(stockage), epreuve);
  ecrireAdaptationMahoraga(suivant, stockage);
  return suivant;
}

/** Tours complets de roue : le niveau d'adaptation durable. */
export const niveauAdaptation = (etat: EtatAdaptationMahoraga): number =>
  Math.floor(etat.cran / CRANS_PAR_TOUR);

/** Angle cible de la roue visuelle, en radians. */
export const angleRoueMahoraga = (etat: EtatAdaptationMahoraga): number =>
  (etat.cran % CRANS_PAR_TOUR) * ((Math.PI * 2) / CRANS_PAR_TOUR);

const PHRASES: Record<EpreuveMahoraga, readonly string[]> = {
  interaction: [
    'La roue tourne. Je m’adapte.',
    'Un cran de plus. Continue, je retiens tout.',
    'Tu parles, la roue tourne, je m’ajuste.',
  ],
  echec: [
    'La roue tourne sur l’échec. La prochaine fois, je saurai.',
    'Raté ? La roue a tourné. Je me suis adapté.',
  ],
  compliment: [
    'La roue tourne… même aux compliments je m’adapte. Tss.',
    'Un cran. Ne crois pas que ça me touche. …Un peu.',
  ],
  porte: [
    'La roue tourne devant la porte. Je garde, je m’adapte.',
  ],
  'recherche-vide': [
    'Rien trouvé, mais la roue tourne : je chercherai autrement.',
    'Vide cette fois. La roue tourne, je m’adapte.',
  ],
  fatigue: [
    'La roue tourne doucement. Repose-toi, je m’adapte à ton rythme.',
  ],
  celebration: [
    'La roue tourne pour la victoire. Adapté, comme toujours.',
  ],
};

/**
 * Phrase d'adaptation à glisser dans la réponse : seulement quand la roue
 * boucle un tour complet ou sur épreuve marquante, pour ne pas spammer.
 */
export function phraseAdaptation(etat: EtatAdaptationMahoraga): string | null {
  const epreuve = etat.derniereEpreuve;
  if (!epreuve || etat.cran === 0) return null;
  const tourComplet = etat.cran % CRANS_PAR_TOUR === 0;
  const marquante = epreuve === 'echec' || epreuve === 'recherche-vide' || epreuve === 'celebration';
  if (!tourComplet && !marquante) return null;
  const variantes = PHRASES[epreuve];
  return variantes[etat.cran % variantes.length]!;
}

/** Humeur adaptée : plus la roue a tourné, plus Dark Kami s'adoucit sans perdre son piquant. */
export function humeurAdaptee<H extends string>(humeur: H, etat: EtatAdaptationMahoraga): H | 'douce' | 'clin' {
  const niveau = niveauAdaptation(etat);
  if (niveau >= 3 && (humeur === 'vexe' || humeur === 'jauge')) return 'clin';
  if (niveau >= 1 && humeur === 'vexe') return 'douce';
  return humeur;
}
