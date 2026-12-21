// Surfaces brutes, hors chenal. La limite du sol ne bride pas le vol.
export const RAYON_MAP_GENESIS = 235;
export const ANCIEN_RAYON_MAP_GENESIS = 48;
export const BORD_INTERIEUR = 54;
export const RAPPORT_SURFACE_MAP =
  1 + (RAYON_MAP_GENESIS ** 2 - BORD_INTERIEUR ** 2) / ANCIEN_RAYON_MAP_GENESIS ** 2;

export const VITESSE_Z_CROISIERE = 13;
export const VITESSE_Z_BOOST = 34;
export const SEUIL_DESTRUCTION_Z = 24;
export const KI_MAX_Z = 100;
/** Nova5 : boost long — jauge pleine ≈ 12,5 s (avant ≈ 5,6 s), vitesse inchangée. */
export const KI_DRAIN_Z_PAR_SECONDE = 8;
export const KI_REGEN_Z_PAR_SECONDE = 16;
export const DUREE_BOOST_Z_PLEIN = KI_MAX_Z / KI_DRAIN_Z_PAR_SECONDE;

export type DestructibleGenesis = {
  id: string;
  nom: string;
  x: number;
  y: number;
  z: number;
  rayon: number;
  hauteur: number;
  seuil: number;
  teinte: number;
};

const poser = (
  id: string,
  nom: string,
  angle: number,
  distance: number,
  hauteur: number,
  teinte: number,
): DestructibleGenesis => ({
  id,
  nom,
  x: Math.sin(angle) * distance,
  y: hauteur / 2,
  z: -Math.cos(angle) * distance,
  rayon: 1.55,
  hauteur,
  seuil: SEUIL_DESTRUCTION_Z,
  teinte,
});

/** Tours/rochers d’entraînement, loin des bâtiments utiles de Joanna. */
export const destructiblesGenesis: DestructibleGenesis[] = [
  poser('tour-aube', 'Tour de l’aube', -1.05, 24, 6.4, 0x8a5a44),
  poser('rocher-mousse', 'Rocher de mousse', -0.28, 38, 5.2, 0x527a68),
  poser('tour-sakura', 'Tour sakura', 0.38, 27, 7.2, 0x9a5b72),
  poser('monolithe-lune', 'Monolithe de lune', 1.08, 41, 8, 0x5b6f9a),
  poser('tour-braise', 'Tour de braise', 1.72, 25, 6.8, 0x9a5a3c),
  poser('rocher-corail', 'Rocher corail', 2.34, 39, 5.6, 0xa66a72),
  poser('tour-brume', 'Tour de brume', 2.95, 28, 7.6, 0x4f7d86),
  poser('monolithe-or', 'Monolithe d’or', -2.72, 42, 8.4, 0xa9823f),
  poser('tour-vent', 'Tour du vent', -2.08, 26, 6.6, 0x5f8a7a),
  poser('rocher-nuit', 'Rocher de nuit', -1.62, 40, 5.8, 0x3d4668),
];

export type PointZ = { x: number; y: number; z: number };

/**
 * Balayer le volume de la tour sur la portion du trajet qui croise sa hauteur.
 * La base, la flèche et le sommet doivent répondre au même geste de vol.
 */
export function segmentTraverseDestructible(
  avant: PointZ, apres: PointZ, cible: DestructibleGenesis, marge = .72,
) {
  const bas = -1.65, haut = cible.hauteur + 1.29;
  const dy = apres.y - avant.y;
  let debut = 0, fin = 1;
  if (Math.abs(dy) < 1e-8) {
    if (avant.y < bas || avant.y > haut) return false;
  } else {
    const t0 = (bas - avant.y) / dy, t1 = (haut - avant.y) / dy;
    debut = Math.max(0, Math.min(t0, t1));
    fin = Math.min(1, Math.max(t0, t1));
    if (debut > fin) return false;
  }
  const dx = apres.x - avant.x, dz = apres.z - avant.z;
  const x = cible.x - avant.x, z = cible.z - avant.z;
  const l2 = dx*dx + dz*dz;
  const t = l2 === 0 ? debut : Math.max(debut, Math.min(fin, (x*dx + z*dz) / l2));
  return (x - t*dx)**2 + (z - t*dz)**2 <= (cible.rayon + marge)**2;
}

/** Seul un boost assez rapide casse : en dessous, Joanna rebondit. */
export function peutDetruireZ(boost: boolean, vitesse: number, seuil = SEUIL_DESTRUCTION_Z) {
  return boost && vitesse >= seuil;
}

export function kiApresZ(ki: number, boost: boolean, dt: number, attenteRegen: number) {
  if (boost) return Math.max(0, ki - KI_DRAIN_Z_PAR_SECONDE * dt);
  if (attenteRegen > 0) return Math.min(KI_MAX_Z, Math.max(0, ki));
  return Math.min(KI_MAX_Z, Math.max(0, ki) + KI_REGEN_Z_PAR_SECONDE * dt);
}

/** Nova5 : réaction quand plus de trois bâtiments sont détruits. */
export const reactionKamiApresDestructions = (detruits: number) => detruits > 3;

export function vitesseCibleZ(boost: boolean, ki: number) {
  return boost && ki > 0 ? VITESSE_Z_BOOST : VITESSE_Z_CROISIERE;
}
