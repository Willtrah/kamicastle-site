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

// Les deux planètes sauvées de l’ancienne Chambre : sphères kawaii à visage,
// anneau doré incliné, aucun membre. Dark Kami obsidienne couronnée,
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
  if (dark) {
    // Couronne dorée.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pointe = forme(
        visage,
        new T.ConeGeometry(0.09, 0.3, 6),
        plat(or),
        Math.sin(a) * 0.34,
        0.92,
        Math.cos(a) * 0.34,
      );
      pointe.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
    }
    tore(visage, plat(or), 0, 0.8, 0, 0.36, 0.05, 32).rotation.x = Math.PI / 2;
  } else {
    // Fleur blanche.
    const fleur = groupe(visage, 0.42, 0.68, 0.34);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      boule(fleur, plat(0xffffff), Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0, 0.1, 0.13, 0.05);
    }
    boule(fleur, plat(0xffd166), 0, 0, 0.05, 0.08, 0.08, 0.05);
  }
  souder(visage);
  // Auréole du Général Mahoraga : roue dorée au-dessus de Dark Kami,
  // elle tourne d'un cran à chaque épreuve et il s'adapte. Groupe séparé
  // du visage soudé pour pouvoir tourner ; planète kawaii, aucun membre.
  let roueMahoraga: T.Group | undefined;
  if (dark) {
    roueMahoraga = groupe(corps, 0, 1.32, 0);
    roueMahoraga.name = 'Roue Mahoraga';
    tore(roueMahoraga, plat(or), 0, 0, 0, 0.42, 0.035, 48);
    tore(roueMahoraga, plat(0xfde19d), 0, 0, 0, 0.3, 0.018, 40);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rayon = forme(roueMahoraga, new T.BoxGeometry(0.035, 0.42, 0.035), plat(or),
        Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0);
      rayon.rotation.z = -a;
      boule(roueMahoraga, plat(i === 0 ? 0x8fd8ff : 0xfde19d),
        Math.sin(a) * 0.42, Math.cos(a) * 0.42, 0, i === 0 ? 0.075 : 0.05);
    }
    boule(roueMahoraga, plat(or), 0, 0, 0, 0.07);
    roueMahoraga.rotation.z = angleRoueMahoraga(lireAdaptationMahoraga());
    souder(roueMahoraga);
  }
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
      const cible = angleRoueMahoraga(lireAdaptationMahoraga());
      const actuel = a.roueMahoraga.rotation.z;
      let delta = cible - actuel;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      a.roueMahoraga.rotation.z = actuel + delta * 0.04 + (sobre ? 0 : 0.0015);
    }
  });
}
