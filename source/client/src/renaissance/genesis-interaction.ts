import type { Offre } from '../../../shared/types';
import type { PlaneteGenesis } from './genesis-planetes';

export const RAYON_INTERACTION_PLANETE = 2.3;

export type EtatRetourGenesis = {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  yaw: number;
  tilt: number;
  distance: number;
  vol: boolean;
  altitude: number;
  boost: number;
  nuageX: number;
  nuageY: number;
  nuageZ: number;
};

const nombre = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Lit l’état exact à restaurer après le chat. Toute valeur douteuse est rejetée. */
export function lireEtatRetour(brut: string | null): EtatRetourGenesis | null {
  try {
    const lu = JSON.parse(brut ?? 'null') as Partial<EtatRetourGenesis> | null;
    if (
      !lu ||
      !nombre(lu.x) || !nombre(lu.y) || !nombre(lu.z) ||
      !nombre(lu.rotationY) || !nombre(lu.yaw) || !nombre(lu.tilt) || !nombre(lu.distance) ||
      typeof lu.vol !== 'boolean' || !nombre(lu.altitude) || !nombre(lu.boost) ||
      !nombre(lu.nuageX) || !nombre(lu.nuageY) || !nombre(lu.nuageZ)
    ) return null;
    return {
      x: lu.x,
      y: lu.y,
      z: lu.z,
      rotationY: lu.rotationY,
      yaw: lu.yaw,
      tilt: lu.tilt,
      distance: lu.distance,
      vol: lu.vol,
      altitude: lu.altitude,
      boost: Math.max(0, Math.min(5, Math.trunc(lu.boost))),
      nuageX: lu.nuageX,
      nuageY: lu.nuageY,
      nuageZ: lu.nuageZ,
    };
  } catch {
    return null;
  }
}

/**
 * Proximité seulement : cette fonction ne déclenche aucun chat.
 * Le bouton « Interagir » ou un toucher explicite sur la planète décide.
 */
export function planeteAInteragir(
  position: { x: number; z: number },
  astres: readonly { id: PlaneteGenesis; x: number; z: number }[],
): PlaneteGenesis | null {
  let plusProche: PlaneteGenesis | null = null;
  let distanceMin = RAYON_INTERACTION_PLANETE;
  for (const astre of astres) {
    const distance = Math.hypot(astre.x - position.x, astre.z - position.z);
    if (distance <= distanceMin) {
      distanceMin = distance;
      plusProche = astre.id;
    }
  }
  return plusProche;
}

const instant = (o: Offre) => {
  const collecte = Date.parse(o.dateCollecte);
  const publication = o.datePublication ? Date.parse(o.datePublication) : Number.NaN;
  return Number.isFinite(collecte) ? collecte : publication;
};

/**
 * Dernière trouvaille réelle. Les pistes fraîches de l’Agent Ninja passent
 * d’abord quand elles sont fournies ; sinon le catalogue réel fait foi.
 */
export function derniereTrouvaille<T extends Offre>(
  catalogue: readonly T[],
  pistesNinja: readonly Offre[] = [],
): Offre | null {
  const reelles = (offres: readonly Offre[]) =>
    offres.filter((o) => o.origine === 'reelle' && Number.isFinite(instant(o)));
  const ninja = reelles(pistesNinja);
  const candidates = ninja.length ? ninja : reelles(catalogue);
  return candidates.slice().sort((a, b) =>
    instant(b) - instant(a) ||
    (b.datePublication ?? '').localeCompare(a.datePublication ?? '') ||
    a.entreprise.localeCompare(b.entreprise, 'fr'),
  )[0] ?? null;
}

/** Trajectoire haute et périphérique du messager : aucun contact avec Joanna. */
export function positionMessager(temps: number, sobre = false) {
  const angle = (sobre ? 0.75 : temps * 0.055) + 0.75;
  return {
    x: Math.sin(angle) * 8.35,
    y: 5.15 + (sobre ? 0 : Math.sin(temps * 0.7) * 0.28),
    z: -Math.cos(angle) * 8.35,
    rotationY: angle + Math.PI / 2,
  };
}
