import type { Offre } from '../../../shared/types';
import type { PlaneteGenesis } from './genesis-planetes';
import { arretDevantAnnonce, BATIMENT_ANNONCE, type EtatVoiture, type ModeGenesis } from './genesis-voiture';

type PointXZ={x:number; z:number};
// Le rayon horizontal suit le bâtiment jusqu’au toit. En zone de recouvrement,
// le plus proche l’emporte. Le même résultat pilote le bouton, E et la manette.
export function studioAccessible<T extends PointXZ>(p:PointXZ, studios:readonly T[], mode:ModeGenesis, vitesse:number) {
  if(mode==='voiture' && Math.abs(vitesse)>=.18)return;
  let meilleur:T|undefined, distance=12;
  for(const studio of studios){
    const d=Math.hypot(studio.x-p.x,studio.z-p.z);
    if(d<distance){meilleur=studio; distance=d;}
  }
  return meilleur;
}

export function annonceAccessible(p:PointXZ,mode:ModeGenesis,auto:EtatVoiture){
  if(mode==='voiture')return arretDevantAnnonce(auto);
  if(mode==='pied')return Math.hypot(p.x-BATIMENT_ANNONCE.arretX,p.z-BATIMENT_ANNONCE.arretZ)<1.72;
  return Math.hypot(p.x-BATIMENT_ANNONCE.x,p.z-BATIMENT_ANNONCE.z)<12;
}

export const RAYON_INTERACTION_PLANETE = 2.3;

/** Point de départ sûr de Joanna, au centre de la cour céleste. */
export const SPAWN_JOANNA = { x: 0, y: 0, z: 5.63, rotationY: 0.39 } as const;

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
  propulsion?:boolean;
  nuageX: number;
  nuageY: number;
  nuageZ: number;
  mode?: ModeGenesis;
  porteAuto?:boolean;
  compagnon?:PlaneteGenesis|null;
  voitureX?: number;
  voitureZ?: number;
  voitureRotationY?: number;
  voitureVitesse?: number;
  impacts?: {x:number;z:number;v:number}[];
  kiZ?: number;
  detruitsZ?: string[];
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
      ...(lu.mode==='z' && (lu.compagnon==='kami'||lu.compagnon==='dark')?{compagnon:lu.compagnon}:{}),
      ...(lu.mode==='z' && lu.porteAuto===true?{porteAuto:true}:{}),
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
      ...(lu.mode==='z'&&lu.propulsion===true?{propulsion:true}:{}),
      nuageX: lu.nuageX,
      nuageY: lu.nuageY,
      nuageZ: lu.nuageZ,
      ...(lu.mode === 'pied' || lu.mode === 'nuage' || lu.mode === 'voiture' || lu.mode === 'z' ? { mode: lu.mode } : {}),
      ...(nombre(lu.voitureX) && nombre(lu.voitureZ) && nombre(lu.voitureRotationY) && nombre(lu.voitureVitesse)
        ? {
            voitureX: lu.voitureX,
            voitureZ: lu.voitureZ,
            voitureRotationY: lu.voitureRotationY,
            voitureVitesse: Math.max(-5.3, Math.min(42, lu.voitureVitesse)),
          }
        : {}),
      ...(Array.isArray(lu.impacts)?{impacts:lu.impacts.slice(0,24).filter(c=>c&&nombre(c.x)&&nombre(c.z)&&nombre(c.v)&&Math.abs(c.x)<=1&&Math.abs(c.z)<2.06&&c.v>0&&c.v<=43)}:{}),
      ...(nombre(lu.kiZ) ? { kiZ: Math.max(0, Math.min(100, lu.kiZ)) } : {}),
      ...(Array.isArray(lu.detruitsZ) ? { detruitsZ: lu.detruitsZ.filter((id): id is string => typeof id === 'string') } : {}),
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
    x: Math.sin(angle) * 24,
    y: 9.5 + (sobre ? 0 : Math.sin(temps * 0.7) * 0.28),
    z: -Math.cos(angle) * 24,
    rotationY: angle + Math.PI / 2,
  };
}
