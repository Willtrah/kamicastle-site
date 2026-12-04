import { HAUTEUR, LARGEUR, creerImage, type ImageTable, type Point, type Trait } from './tableModel';

export type ModeEssaiExposition = 'original' | 'essai';

export type RaisonIndisponibleEssai =
  | 'film_vide'
  | 'pose_vide'
  | 'aucune_pose_suivante'
  | 'pose_suivante_vide'
  | 'tenue_insuffisante';

export type AnalyseEssaiExposition =
  | {
      possible: true;
      indexRetour: number;
      debutContact: number;
      finContact: number;
      indexTemoin: number;
      finPoseSuivante: number;
    }
  | {
      possible: false;
      raison: RaisonIndisponibleEssai;
      message: string;
    };

/** Compare deux images selon leurs traits ordonnés (outil, couleur, taille, points), en ignorant l'identifiant de cellule. */
export function traitsIdentiques(a: readonly Trait[], b: readonly Trait[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const ta = a[i]!;
    const tb = b[i]!;
    if (
      ta.outil !== tb.outil ||
      ta.couleur !== tb.couleur ||
      ta.taille !== tb.taille ||
      ta.points.length !== tb.points.length
    ) {
      return false;
    }
    for (let j = 0; j < ta.points.length; j++) {
      const pa = ta.points[j]!;
      const pb = tb.points[j]!;
      if (pa.x !== pb.x || pa.y !== pb.y || pa.p !== pb.p) {
        return false;
      }
    }
  }
  return true;
}

/** Repère si la pose courante peut emprunter une image à la tenue de la pose suivante. */
export function analyserTenueSuivante(
  images: readonly ImageTable[],
  index: number,
): AnalyseEssaiExposition {
  if (!images.length || index < 0 || index >= images.length) {
    return {
      possible: false,
      raison: 'film_vide',
      message: 'Aucune image disponible pour comparer le rythme.',
    };
  }
  const courante = images[index]!;
  if (!courante.traits.length) {
    return {
      possible: false,
      raison: 'pose_vide',
      message: 'Dessine d’abord cette pose avant d’essayer une tenue plus longue.',
    };
  }

  let debutContact = index;
  while (debutContact > 0 && traitsIdentiques(images[debutContact - 1]!.traits, courante.traits)) {
    debutContact -= 1;
  }

  let finContact = index;
  while (
    finContact + 1 < images.length &&
    traitsIdentiques(images[finContact + 1]!.traits, courante.traits)
  ) {
    finContact += 1;
  }

  const indexTemoin = finContact + 1;
  if (indexTemoin >= images.length) {
    return {
      possible: false,
      raison: 'aucune_pose_suivante',
      message: 'Aucune pose suivante à emprunter après cette image.',
    };
  }

  const suivante = images[indexTemoin]!;
  if (!suivante.traits.length) {
    return {
      possible: false,
      raison: 'pose_suivante_vide',
      message: 'La pose suivante est vide.',
    };
  }

  let finPoseSuivante = indexTemoin;
  while (
    finPoseSuivante + 1 < images.length &&
    traitsIdentiques(images[finPoseSuivante + 1]!.traits, suivante.traits)
  ) {
    finPoseSuivante += 1;
  }

  if (finPoseSuivante - indexTemoin + 1 < 2) {
    return {
      possible: false,
      raison: 'tenue_insuffisante',
      message: 'La pose suivante ne tient qu’une image.',
    };
  }

  return {
    possible: true,
    indexRetour: index,
    debutContact,
    finContact,
    indexTemoin,
    finPoseSuivante,
  };
}

/** Retourne l'index source à afficher à l'instant k : seul k === r recule à r - 1 en mode essai. */
export function resoudreImageEssai(
  totalImages: number,
  indexTemoin: number,
  k: number,
  mode: ModeEssaiExposition,
): number {
  if (totalImages <= 0) return 0;
  const borne = Math.max(0, Math.min(totalImages - 1, k));
  if (mode === 'essai' && borne === indexTemoin && indexTemoin > 0) {
    return indexTemoin - 1;
  }
  return borne;
}

function pt(x: number, y: number, p = 0.72): Point {
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, p };
}

function segment(x1: number, y1: number, x2: number, y2: number, couleur = '#35304d', taille = 6): Trait {
  const xm = (x1 + x2) / 2;
  const ym = (y1 + y2) / 2;
  return { outil: 'stylo', couleur, taille, points: [pt(x1, y1), pt(xm, ym), pt(x2, y2)] };
}

function poly(points: Array<[number, number]>, couleur = '#35304d', taille = 5): Trait {
  return { outil: 'stylo', couleur, taille, points: points.map(([x, y]) => pt(x, y)) };
}

function silhouetteAtterrissage(params: {
  hancheX: number;
  hancheY: number;
  genouX: number;
  genouY: number;
  piedX: number;
  piedY: number;
  busteAngleX: number;
  teteY: number;
  brasX: number;
  brasY: number;
}): Trait[] {
  const solY = Math.round(HAUTEUR * 0.78);
  const { hancheX, hancheY, genouX, genouY, piedX, piedY, busteAngleX, teteY, brasX, brasY } = params;
  const epauleX = hancheX + busteAngleX;
  const epauleY = teteY + 46;
  const rTete = 30;
  const cercleTete: Array<[number, number]> = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    cercleTete.push([epauleX + Math.cos(a) * rTete, teteY + Math.sin(a) * rTete]);
  }
  return [
    // Ligne de sol fixe (témoin fixe commun aux deux lectures)
    segment(LARGEUR * 0.16, solY, LARGEUR * 0.84, solY, '#498caa', 3),
    // Tête et tronc
    poly(cercleTete, '#35304d', 5),
    segment(epauleX, epauleY - 12, hancheX, hancheY, '#35304d', 6),
    // Bras balanciers
    segment(epauleX, epauleY + 4, brasX, brasY, '#35304d', 5),
    // Jambe d'appui : hanche -> genou -> talon -> pointe de pied
    poly(
      [
        [hancheX, hancheY],
        [genouX, genouY],
        [piedX, piedY],
        [piedX + 34, piedY],
      ],
      '#35304d',
      7,
    ),
    // Jambe arrière
    poly(
      [
        [hancheX, hancheY],
        [hancheX - 38, (hancheY + piedY) / 2 + 6],
        [hancheX - 58, piedY],
      ],
      '#665171',
      5,
    ),
    // Repère visuel sur le contact talon au sol
    poly(
      [
        [piedX - 7, piedY],
        [piedX + 7, piedY],
      ],
      '#da678e',
      9,
    ),
  ];
}

/**
 * Plan fictif de 12 images à 24 images/s pour éprouver « Prêter une image » sans modifier
 * les créations de Joanna ni le film de démonstration d'origine.
 * 01–04 : Approche · 05–06 : Contact pied au sol · 07–09 : Genou fléchi · 10–12 : Redressement.
 */
export function creerPlanAtterrissageFictif(): {
  titre: string;
  ips: number;
  images: ImageTable[];
} {
  const solY = Math.round(HAUTEUR * 0.78);
  const cx = Math.round(LARGEUR * 0.5);

  const poseApproche = silhouetteAtterrissage({
    hancheX: cx - 34,
    hancheY: solY - 178,
    genouX: cx - 12,
    genouY: solY - 110,
    piedX: cx - 18,
    piedY: solY - 46,
    busteAngleX: -14,
    teteY: solY - 295,
    brasX: cx - 92,
    brasY: solY - 268,
  });

  const poseContact = silhouetteAtterrissage({
    hancheX: cx - 4,
    hancheY: solY - 138,
    genouX: cx + 10,
    genouY: solY - 70,
    piedX: cx,
    piedY: solY,
    busteAngleX: 6,
    teteY: solY - 252,
    brasX: cx - 64,
    brasY: solY - 196,
  });

  const poseGenouFlechi = silhouetteAtterrissage({
    hancheX: cx + 4,
    hancheY: solY - 84,
    genouX: cx + 54,
    genouY: solY - 48,
    piedX: cx,
    piedY: solY,
    busteAngleX: 28,
    teteY: solY - 184,
    brasX: cx - 66,
    brasY: solY - 118,
  });

  const poseRedressement = silhouetteAtterrissage({
    hancheX: cx,
    hancheY: solY - 142,
    genouX: cx + 4,
    genouY: solY - 72,
    piedX: cx,
    piedY: solY,
    busteAngleX: 0,
    teteY: solY - 262,
    brasX: cx - 32,
    brasY: solY - 154,
  });

  const sequence = [
    poseApproche,
    poseApproche,
    poseApproche,
    poseApproche,
    poseContact,
    poseContact,
    poseGenouFlechi,
    poseGenouFlechi,
    poseGenouFlechi,
    poseRedressement,
    poseRedressement,
    poseRedressement,
  ];

  return {
    titre: 'Atterrissage 12 images (exemple)',
    ips: 24,
    images: sequence.map(traits => creerImage(traits.map(t => ({ ...t, points: t.points.map(p => ({ ...p })) })))),
  };
}
