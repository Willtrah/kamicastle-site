/**
 * Le pantin de Kami en papier découpé, monté en 3D à partir des pièces du jeu Pose clé
 * (mêmes images, même squelette, mêmes pivots que studio/pose-cle/rig.ts).
 * Logique pure en tête (cycle de marche, respiration), construction three.js ensuite.
 */
import * as THREE from 'three';
import { HIERARCHIE, ORDRE, PIECES, type PieceId } from '../../studio/pose-cle/rig';

/** Rotations locales en degrés, relatives à la pose de repos (sens trigonométrique à l'écran). */
export type Deltas = Partial<Record<PieceId, number>>;
export interface PoseMarche { deltas: Deltas; /** Montée ou descente du bassin, en unités de scène. */ bob: number }

/** Animé « sur deux » : 12 poses par seconde, sans interpolation entre elles. */
export const IMAGES_PAR_SECONDE = 12;
export const HAUTEUR_PANTIN = 0.85;

/** Demi-cycle : contact, descente, passage, montée. La seconde moitié est son miroir. */
const DEMI_CYCLE: PoseMarche[] = [
  { deltas: { jambeG: 24, tibiaG: -4, jambeD: -22, tibiaD: -16, brasG: -18, avbrasG: -10, brasD: -16, avbrasD: 8, torse: 0, tete: 2 }, bob: 0 },
  { deltas: { jambeG: 15, tibiaG: -12, jambeD: -14, tibiaD: -26, brasG: -10, avbrasG: -6, brasD: -9, avbrasD: 6, torse: -1.5, tete: 1 }, bob: -0.022 },
  { deltas: { jambeG: 0, tibiaG: -3, jambeD: 6, tibiaD: -34, brasG: 0, avbrasG: -2, brasD: 0, avbrasD: 2, torse: 0, tete: 0 }, bob: 0.006 },
  { deltas: { jambeG: -12, tibiaG: -2, jambeD: 17, tibiaD: -12, brasG: 10, avbrasG: 6, brasD: 9, avbrasD: -4, torse: 1.5, tete: -1 }, bob: 0.024 },
];

const MIROIR: Record<PieceId, PieceId> = {
  torse: 'torse', tete: 'tete', brasG: 'brasD', brasD: 'brasG', avbrasG: 'avbrasD', avbrasD: 'avbrasG',
  jambeG: 'jambeD', jambeD: 'jambeG', tibiaG: 'tibiaD', tibiaD: 'tibiaG',
};

/** Pose symétrique : gauche et droite échangées, angles opposés. */
export function miroir(pose: PoseMarche): PoseMarche {
  const deltas: Deltas = {};
  for (const [id, angle] of Object.entries(pose.deltas) as [PieceId, number][]) deltas[MIROIR[id]] = angle === 0 ? 0 : -angle;
  return { deltas, bob: pose.bob };
}

/** Les huit poses du cycle de marche. */
export const CYCLE_MARCHE: readonly PoseMarche[] = [...DEMI_CYCLE, ...DEMI_CYCLE.map(miroir)];

/** Numéro de la pose affichée après `secondes` de marche (pas de pose intermédiaire). */
export function imageDeMarche(secondes: number): number {
  const n = CYCLE_MARCHE.length;
  return ((Math.floor(Math.max(0, secondes) * IMAGES_PAR_SECONDE) % n) + n) % n;
}

/** Respiration à peine visible : deux poses, alternées lentement. */
export function souffle(etape: number): PoseMarche {
  return etape % 2 === 0
    ? { deltas: {}, bob: 0 }
    : { deltas: { tete: 1.2, brasG: -1.6, brasD: 1.6, avbrasG: -0.8, avbrasD: 0.8 }, bob: 0.004 };
}

// ——— Construction three.js ———

const BAS = Math.max(...Object.values(PIECES).map(p => p.y + p.h));
const HAUT = Math.min(...Object.values(PIECES).map(p => p.y));
const S = HAUTEUR_PANTIN / (BAS - HAUT);
const rad = (d: number) => d * Math.PI / 180;

export class Pantin {
  /** Posée au sol : les pieds touchent y = 0. */
  readonly racine = new THREE.Group();
  private readonly corps = new THREE.Group();
  private readonly os = {} as Record<PieceId, THREE.Group>;
  private readonly materiaux: THREE.MeshBasicMaterial[] = [];
  private readonly ressources: { dispose(): void }[] = [];
  private readonly baseY: number;

  constructor(media: string, onCharge: () => void) {
    this.racine.name = 'pantin';
    const torse = PIECES.torse;
    this.baseY = (BAS - torse.pivot[1]) * S;
    this.corps.position.set(0, this.baseY, 0);
    this.racine.add(this.corps);

    const chargeur = new THREE.TextureLoader();
    let restantes = HIERARCHIE.length;
    const fini = () => { restantes -= 1; if (restantes === 0) onCharge(); };

    for (const [id, parent] of HIERARCHIE) {
      const p = PIECES[id];
      const g = new THREE.Group();
      g.name = id;
      if (parent) {
        const pp = PIECES[parent].pivot;
        g.position.set((p.pivot[0] - pp[0]) * S, -(p.pivot[1] - pp[1]) * S, 0);
        this.os[parent].add(g);
      } else this.corps.add(g);
      this.os[id] = g;

      const texture = chargeur.load(`${media}${id}.webp`, fini, undefined, fini);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 2;
      const materiau = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.45, side: THREE.DoubleSide });
      const geometrie = new THREE.PlaneGeometry(p.w * S, p.h * S);
      const mesh = new THREE.Mesh(geometrie, materiau);
      // Ordre de dessin du pantin : de petits décalages en profondeur, du fond vers l'avant.
      mesh.position.set((p.x + p.w / 2 - p.pivot[0]) * S, -(p.y + p.h / 2 - p.pivot[1]) * S, ORDRE.indexOf(id) * 0.0035);
      mesh.renderOrder = 2;
      g.add(mesh);
      this.materiaux.push(materiau);
      this.ressources.push(texture, materiau, geometrie);
    }

    // Ombre de contact sous les pieds.
    const ombreGeo = new THREE.CircleGeometry(0.2, 28);
    const ombreMat = new THREE.MeshBasicMaterial({ color: 0x0e0b16, transparent: true, opacity: 0.32, depthWrite: false });
    const ombre = new THREE.Mesh(ombreGeo, ombreMat);
    ombre.rotation.x = -Math.PI / 2;
    ombre.scale.set(1.15, 0.42, 1);
    ombre.position.set(0.01, 0.012, 0.02);
    this.racine.add(ombre);
    this.ressources.push(ombreGeo, ombreMat);
  }

  poser(pose: PoseMarche) {
    for (const id of ORDRE) this.os[id].rotation.z = rad(pose.deltas[id] ?? 0);
    this.corps.position.y = this.baseY + pose.bob;
  }

  teinter(couleur: THREE.Color) { for (const m of this.materiaux) m.color.copy(couleur); }

  dispose() { for (const r of this.ressources) r.dispose(); }
}
