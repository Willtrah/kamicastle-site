export const RAYON_MAP_GENESIS = 48;
export const ANCIEN_RAYON_MAP_GENESIS = 10.19;
export const RAPPORT_SURFACE_MAP =
  (RAYON_MAP_GENESIS * RAYON_MAP_GENESIS) /
  (ANCIEN_RAYON_MAP_GENESIS * ANCIEN_RAYON_MAP_GENESIS);

export const VITESSE_Z_CROISIERE = 13;
export const VITESSE_Z_BOOST = 34;
export const SEUIL_DESTRUCTION_Z = 24;
export const KI_MAX_Z = 100;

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

/** Distance minimale du segment de vol au centre d’un destructible. */
export function segmentTraverseDestructible(
  avant: PointZ,
  apres: PointZ,
  cible: DestructibleGenesis,
) {
  const dx = apres.x - avant.x;
  const dy = apres.y - avant.y;
  const dz = apres.z - avant.z;
  const longueur2 = dx * dx + dy * dy + dz * dz;
  const t = longueur2 === 0
    ? 0
    : Math.min(1, Math.max(0,
        ((cible.x - avant.x) * dx + (cible.y - avant.y) * dy + (cible.z - avant.z) * dz) /
          longueur2,
      ));
  const x = avant.x + dx * t - cible.x;
  const y = avant.y + dy * t - cible.y;
  const z = avant.z + dz * t - cible.z;
  return x * x + y * y + z * z <= (cible.rayon + 0.72) ** 2;
}

/** Seul un boost assez rapide casse : en dessous, Joanna rebondit. */
export function peutDetruireZ(boost: boolean, vitesse: number, seuil = SEUIL_DESTRUCTION_Z) {
  return boost && vitesse >= seuil;
}

export function kiApresZ(ki: number, boost: boolean, dt: number, attenteRegen: number) {
  if (boost) return Math.max(0, ki - 18 * dt);
  if (attenteRegen > 0) return Math.min(KI_MAX_Z, Math.max(0, ki));
  return Math.min(KI_MAX_Z, Math.max(0, ki) + 13 * dt);
}

/** Nova5 : réaction quand plus de trois bâtiments sont détruits. */
export const reactionKamiApresDestructions = (detruits: number) => detruits > 3;

export function vitesseCibleZ(boost: boolean, ki: number) {
  return boost && ki > 0 ? VITESSE_Z_BOOST : VITESSE_Z_CROISIERE;
}
