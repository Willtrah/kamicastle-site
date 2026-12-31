import * as T from 'three';
import { souder, boule, cercle, forme, groupe, plat, tore, type Piece } from './genesis-formes';
import { angleRoueMahoraga, lireAdaptationMahoraga } from '../../../shared/renaissance/mahoraga-dark-kami';

export type PlaneteGenesis = 'kami' | 'dark';
export interface AstreGenesis {
  id: PlaneteGenesis;
  nom: string;
  node: T.Group;
  x: number;
  z: number;
  /** Roue Mahoraga de Dark Kami (absente chez Planète Kami). */
  roueMahoraga?: T.Group;
}

const or = 0xe7ac56;

// Huit crans. La jante pivote dans son propre plan, indépendant du visage.
// Deux lots de rendu, métal éclairé et points d’émail lumineux.
export function roueEclipse(parent:T.Group) {
  const cadre=groupe(parent,0,1.4,0);
  cadre.rotation.set(-.99,0,-.055,'ZXY');
  const roue=groupe(cadre);
  roue.name='Roue Mahoraga';
  const bronze=0x9b5423,laiton=0xf5b94c,ivoire=0xffe6a3;
  const anneau=(r:number,epaisseur:number,z:number,c:number)=>{
    forme(roue,new T.TorusGeometry(r,epaisseur,7,48),c,0,0,z);
  };
  anneau(.619,.044,0,bronze);
  anneau(.621,.034,.027,laiton);
  anneau(.621,.034,-.027,laiton);
  anneau(.58,.009,0,ivoire);
  for(let i=0;i<8;i++){
    const bras=groupe(roue);
    bras.rotation.z=i*Math.PI/4;
    forme(bras,new T.CylinderGeometry(.026,.046,.53,8),laiton,0,.37,0);
    forme(bras,new T.CylinderGeometry(.052,.031,.09,8),ivoire,0,.548,0);
    forme(bras,new T.CylinderGeometry(.051,.055,.064,8),bronze,0,.674,0);
    forme(bras,new T.SphereGeometry(.094,12,8),laiton,0,.771,0);
    forme(bras,new T.TorusGeometry(.09,.009,5,16),ivoire,0,.771,0).rotation.x=Math.PI/2;
    forme(bras,new T.SphereGeometry(.022,6,4),plat(i?0xffefb9:0x9cfbec),-.021,.797,.086);
    if(!i)forme(bras,new T.OctahedronGeometry(.052),plat(0x86ffe2),0,.439,.017);
  }
  forme(roue,new T.CylinderGeometry(.156,.156,.121,24),bronze).rotation.x=Math.PI/2;
  for(const cote of [-1,1]){
    anneau(.143,.024,cote*.059,ivoire);
    forme(roue,new T.SphereGeometry(.112,16,8),laiton,0,0,.051*cote).scale.z=.65;
    forme(roue,new T.OctahedronGeometry(.078),plat(0xffe4a0),0,0,.093*cote);
  }
  souder(roue);
  for(const m of roue.children){
    if(m instanceof T.Mesh && m.material.isMeshLambertMaterial){
      m.material.dispose();
      m.material=new T.MeshStandardMaterial({vertexColors:true,metalness:.52,roughness:.31,emissive:0x532100,emissiveIntensity:.42});
    }
  }
  roue.rotation.z=angleRoueMahoraga(lireAdaptationMahoraga());
  return roue;
}

// Les deux planètes sauvées de l’ancienne Chambre : sphères kawaii à visage,
// anneau doré incliné, aucun membre. Dark Kami obsidienne surmontée de sa roue,
// Planète Kami rose à fleur blanche.
function planete(parent: Piece, id: PlaneteGenesis, x: number, z: number): AstreGenesis {
  const dark = id === 'dark';
  const node = groupe(parent, x, 0, z);
  node.name = dark ? 'Dark Kami' : 'Planète Kami';
  const corps = groupe(node, 0, 1.55, 0);
  boule(corps,new T.MeshPhysicalMaterial({color:dark?0x231e40:0xff9ec2,roughness:.36,clearcoat:.37,sheen:.46,sheenColor:new T.Color(dark?0x3498ff:0xffb3bc)}),0,0,0,.78);
  // Un seul groupe rigide pour les traits et l'anneau, séparé du vernis de la planète.
  const visage=groupe(corps);
  // Cratères / taches douces sur la sphère.
  const taches: [number, number, number, number][] = dark
    ? [[-0.42, 0.34, 0.58, 0.16], [0.5, -0.28, 0.52, 0.13], [0.18, 0.58, 0.48, 0.1]]
    : [[-0.45, -0.2, 0.56, 0.15], [0.48, 0.3, 0.53, 0.12], [-0.1, 0.62, 0.44, 0.1]];
  for (const [tx, ty, tz, r] of taches) boule(visage, dark ? 0x2c3050 : 0xf8d3dc, tx, ty, tz, r, r, r * 0.45);
  // Visage sur la sphère : yeux crème, sourcils dorés épais, joues roses.
  for (const s of [-1, 1]) {
    boule(visage, plat(0xfff6e0), s * 0.27, 0.08, 0.72, 0.085, 0.13, 0.05);
    boule(visage, plat(0x14142a), s * 0.27, 0.06, 0.76, 0.04, 0.07, 0.03);
    const sourcil = forme(visage, new T.BoxGeometry(0.24, 0.055, 0.04), plat(0xf2d59b), s * 0.27, 0.3, 0.72);
    sourcil.rotation.z = s * (dark ? -0.28 : 0.18);
    boule(visage, plat(0xf49ac1), s * 0.48, -0.16, 0.62, 0.11, 0.07, 0.04);
  }
  const bouche = tore(visage, plat(0x3a2438), 0, -0.18, 0.74, 0.09, 0.022, 24);
  bouche.rotation.z = dark ? 0.5 : Math.PI + 0.15;
  // Anneau doré d’éclipse, incliné.
  const anneau = tore(visage, plat(or), 0, 0, 0, 1.12, 0.045, 72);
  anneau.rotation.set(Math.PI / 2.35, 0, dark ? -0.32 : 0.32);
  const anneau2 = tore(visage, plat(0xfde19d), 0, 0, 0, 1.26, 0.02, 72);
  anneau2.rotation.copy(anneau.rotation);
  if (!dark) {
    // Fleur blanche.
    const fleur = groupe(visage, 0.42, 0.68, 0.34);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      boule(fleur, plat(0xffffff), Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0, 0.1, 0.13, 0.05);
    }
    boule(fleur, plat(0xffd166), 0, 0, 0.05, 0.08, 0.08, 0.05);
  }
  souder(visage);
  const roueMahoraga=dark?roueEclipse(corps):undefined;
  // Socle lumineux au sol : zone de rencontre lisible.
  cercle(node, plat(dark ? 0x8fd8ff : 0xffc2d4), 0, 0.06, 0, 1.05, 0.035, 64);
  cercle(node, plat(0xfde19d), 0, 0.065, 0, 1.22, 0.018, 64);
  node.traverse((o) => {
    o.userData.planeteGenesis = id;
  });
  return { id, nom: node.name, node, x, z, ...(roueMahoraga ? { roueMahoraga } : {}) };
}

export function planetesGenesis(parent: Piece): AstreGenesis[] {
  return [planete(parent, 'kami', -4.6, 2.4), planete(parent, 'dark', 4.6, 2.4)];
}

export function animerPlanetes(astres: AstreGenesis[], t: number, sobre: boolean) {
  astres.forEach((a, i) => {
    const corps = a.node.children[0]!;
    corps.position.y = 1.55 + (sobre ? 0 : 0.09 * Math.sin(t * 1.4 + i * 2.1));
    corps.rotation.y = sobre ? 0 : 0.16 * Math.sin(t * 0.5 + i * 1.7);
    if (a.roueMahoraga) {
      // La roue vise le cran d'adaptation persisté, avec un souffle lent.
      const roue=a.roueMahoraga;
      // La roue surplombe la cavalière, sans traverser ses jambes.
      roue.parent!.position.y=a.node.userData.montee?3.06:1.4;
      if(roue.userData.prochaineLecture===undefined||t>=roue.userData.prochaineLecture){
        roue.userData.cible=angleRoueMahoraga(lireAdaptationMahoraga());
        roue.userData.prochaineLecture=t+.2;
      }
      const cible = roue.userData.cible as number;
      const actuel = a.roueMahoraga.rotation.z;
      let delta = cible - actuel;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      roue.rotation.z = sobre ? cible : actuel + delta * .105;
    }
  });
}
