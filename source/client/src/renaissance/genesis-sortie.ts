import type { EtatVoiture } from './genesis-voiture';

type Position = {x:number; z:number};
type Volume = Position & {r:number};

// Le côté conducteur a priorité. Chaque zone de réception est reliée au siège par
// une trajectoire dont le segment entier doit être libre, y compris en marche arrière.
export function choisirSortie(auto:EtatVoiture, obstacles:Volume[], solLibre:(p:Position)=>boolean) {
  const x = Math.cos(auto.rotationY), z = -Math.sin(auto.rotationY);
  const elan = Math.max(-1.85,Math.min(1.85,auto.vitesse*.11));
  for (const avant of [elan,0,-.8,.8]) for(const cote of [-1,1]) {
    const dx = x*cote*2.15-z*avant, dz = z*cote*2.15+x*avant;
    const fin={x:auto.x+dx,z:auto.z+dz};
    const debut={x:auto.x+x*cote*.82,z:auto.z+z*cote*.82};
    if (!solLibre(fin)||!solLibre(debut)) continue;
    const vx=fin.x-debut.x,vz=fin.z-debut.z;
    if (obstacles.some(o=>{
      const t=Math.max(0,Math.min(1,((o.x-debut.x)*vx+(o.z-debut.z)*vz)/(vx*vx+vz*vz)));
      return Math.hypot(debut.x+t*vx-o.x,debut.z+t*vz-o.z)<o.r+.46;
    })) continue;
    return {debut,fin,cote};
  }
  return null;
}

// Impulsion latérale, appui du bras côté voiture, flexion à la réception.
export function poseSortie(phase:number) {
  const t=Math.max(0,Math.min(1,phase));
  const air=Math.min(1,t/.72);
  const appui=Math.sin(Math.PI*air);
  const reception=t<.63?0:Math.sin(Math.PI*(t-.63)/.37);
  return {avance:air*(2-air),hauteur:1.04*4*air*(1-air),appui,reception};
}
