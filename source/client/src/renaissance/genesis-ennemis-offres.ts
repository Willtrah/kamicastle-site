import type { OffreAnalysee } from '../../../shared/types';

// Ennemis-offres (inspiration Nova5 2026-12-24) : option activable, désactivée
// par défaut, jamais forcée. Chaque ennemi porte le titre du poste à pourvoir,
// sans entreprise ni pays : le mystère d'abord, l'annonce ensuite si elle clique.
export type TypeEnnemi = 'kami' | 'dark-kami';
export type EnnemiOffre = {
  type: TypeEnnemi;
  adaptations: number; // crans Mahoraga (Dark Kami seulement)
  offreId: string;
  titreMystere: string;
  energie: number; // 0..100
  x: number; // position écran relative 0..1 (V1 overlay, branchement 3D prêt)
  y: number;
  exemple: boolean;
};

export const CLE_ENNEMIS = 'kami.chambre.ennemis-offres';
export const CLE_POSITION = 'kami.chambre.position-avant-annonce';

export function ennemisActifs(stockage: Pick<Storage, 'getItem'> | null): boolean {
  try { return stockage?.getItem(CLE_ENNEMIS) === '1'; } catch { return false; }
}

const POSITIONS = [
  { x: .18, y: .34 }, { x: .78, y: .3 }, { x: .3, y: .58 },
  { x: .68, y: .55 }, { x: .5, y: .24 }, { x: .86, y: .68 },
] as const;

export function fabriquerEnnemis(offres: readonly OffreAnalysee[], max = 6): EnnemiOffre[] {
  const reelles = offres.filter((o) => o.origine === 'reelle');
  const source = reelles.length ? reelles : offres;
  return source.slice(0, max).map((o, i) => ({
    offreId: o.id,
    type: i % 2 === 0 ? 'kami' : 'dark-kami',
    adaptations: 0,
    // Titre seul, nettoyé de l'entreprise si elle y est collée.
    titreMystere: o.titre.replace(new RegExp(o.entreprise.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '').replace(/\s{2,}/g, ' ').trim() || 'Poste à pourvoir',
    energie: 100,
    x: POSITIONS[i % POSITIONS.length]!.x,
    y: POSITIONS[i % POSITIONS.length]!.y,
    exemple: o.origine !== 'reelle',
  }));
}

// Attaques différentes selon le type :
// - Planète Kami, douce/lumière : la boule de ki l'apaise, gros effet, elle s'endort en lumière.
// - Planète Dark Kami, obsidienne : la roue Mahoraga tourne à chaque coup, il s'adapte,
//   chaque adaptation réduit l'effet du coup suivant (résistance croissante, jamais invincible).
export function bouleKi(ennemi: EnnemiOffre, puissance = 34): EnnemiOffre {
  if (ennemi.type === 'kami') {
    return { ...ennemi, energie: Math.max(0, ennemi.energie - Math.round(puissance * 1.5)) };
  }
  const resistance = Math.min(.75, ennemi.adaptations * .15);
  return {
    ...ennemi,
    adaptations: ennemi.adaptations + 1,
    energie: Math.max(0, ennemi.energie - Math.max(6, Math.round(puissance * (1 - resistance)))),
  };
}

export const LIBELLE_TYPE: Record<TypeEnnemi, string> = {
  kami: 'Planète Kami · douceur de lumière',
  'dark-kami': 'Planète Dark Kami · la roue tourne, il s’adapte',
};

export type PositionSauvee = { x: number; y: number; z: number; rotationY: number };

export function sauverPosition(stockage: Pick<Storage, 'setItem'>, p: PositionSauvee): void {
  try { stockage.setItem(CLE_POSITION, JSON.stringify(p)); } catch { /* session seulement */ }
}

export function lirePosition(stockage: Pick<Storage, 'getItem'> | null): PositionSauvee | null {
  try {
    const brut = stockage?.getItem(CLE_POSITION);
    if (!brut) return null;
    const p = JSON.parse(brut) as Partial<PositionSauvee>;
    return [p.x, p.y, p.z, p.rotationY].every((v) => typeof v === 'number' && Number.isFinite(v))
      ? (p as PositionSauvee) : null;
  } catch { return null; }
}
