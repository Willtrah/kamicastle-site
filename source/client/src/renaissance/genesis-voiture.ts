export type ModeGenesis = 'pied' | 'nuage' | 'voiture' | 'z';

export type EtatVoiture = {
  x: number;
  z: number;
  rotationY: number;
  vitesse: number;
  derive?:number;
};

export type CommandeVoiture = {
  /** -1 marche arrière/frein, 0 neutre, 1 accélération. */
  gaz: number;
  /** -1 gauche, 0 droit, 1 droite. */
  direction: number;
  nitro?:boolean;
  usure?:number;
  tirage?:number;
};

export const VOITURE_DEPART: EtatVoiture = {
  x: -2.57,
  z: 6.5,
  rotationY: 1.01,
  vitesse: 0,
};

const angleAnnonce = -0.62;
export const BATIMENT_ANNONCE = {
  angle: angleAnnonce,
  x: Math.sin(angleAnnonce) * 34,
  z: -Math.cos(angleAnnonce) * 34,
  arretX: Math.sin(angleAnnonce) * 30.6,
  arretZ: -Math.cos(angleAnnonce) * 30.6,
  rotationY: -angleAnnonce,
};

export const RAYON_ROUTE = 6.48;
export const VITESSE_MAX_VOITURE = 29;
export const VITESSE_MAX_MARCHE_ARRIERE = 5.3;

const borner = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Conduite arcade lisible sur téléphone : accélération progressive, frein qui
 * devient marche arrière à l’arrêt, direction seulement quand la voiture roule.
 * La fonction est pure pour que les régressions soient testables sans WebGL.
 */
export function conduireVoiture(
  etat: EtatVoiture,
  commande: CommandeVoiture,
  dt: number,
): EtatVoiture {
  const pas = borner(dt, 0, 0.05);
  const gaz = borner(commande.gaz, -1, 1);
  const auto = 'distance' in commande;
  const direction = borner(commande.direction-(commande.tirage??0)*Math.min(1,Math.abs(etat.vitesse)/8), -1, 1);
  const puissance=1-.55*borner(commande.usure??0,0,1);
  const pousse=!!commande.nitro&&!auto;
  const limite=(pousse?42:VITESSE_MAX_VOITURE)*puissance;
  let vitesse = etat.vitesse;

  if (gaz > 0.04) {
    vitesse += gaz * (vitesse < 0 ? 10 : auto?6.2:puissance*(pousse?22:12.4)) * pas;
  } else if (gaz < -0.04) {
    vitesse += gaz * (vitesse > 0.12 ? auto?8.4:21 : 4.1) * pas;
  } else {
    const frottement = (auto?1.55:4.7+Math.abs(vitesse)*.17) * pas;
    vitesse = Math.abs(vitesse) <= frottement ? 0 : vitesse - Math.sign(vitesse) * frottement;
  }
  vitesse = borner(vitesse, -VITESSE_MAX_MARCHE_ARRIERE, Math.max(limite,etat.vitesse-10*pas));

  // À très basse vitesse, le volant ne fait pas pivoter la voiture sur place.
  const efficaciteDirection = borner(Math.abs(vitesse) / 1.35, 0, 1);
  const rotationY =
    etat.rotationY -
    direction * Math.sign(vitesse || 1) * efficaciteDirection * 1.72 * pas *
      (1 - Math.min(Math.abs(vitesse) / VITESSE_MAX_VOITURE, 1) * 0.28);

  // Un léger dérapage en virage rapide. La direction reprend progressivement son adhérence.
  const glisse = borner((vitesse-6.8)/4,0,1)*borner((Math.abs(direction)-.48)*2,0,1);
  const derive = (etat.derive??0)*Math.exp(-pas*6)+direction*glisse*.53*(1-Math.exp(-pas*6));
  const x = etat.x + Math.sin(rotationY+derive) * vitesse * pas;
  const z = etat.z + Math.cos(rotationY+derive) * vitesse * pas;
  return { x, z, rotationY, vitesse, derive };
}

/** Commande automatique utilisée par le clic souris/tactile au sol. */
export function commandeVersCible(
  etat: EtatVoiture,
  cible: { x: number; z: number },
): CommandeVoiture & { distance: number; arrivee: boolean } {
  const dx = cible.x - etat.x;
  const dz = cible.z - etat.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.85) return { gaz: etat.vitesse > 0.08 ? -1 : 0, direction: 0, distance, arrivee: true };
  const cap = Math.atan2(dx, dz);
  const ecart = Math.atan2(Math.sin(cap - etat.rotationY), Math.cos(cap - etat.rotationY));
  const plafondCap = Math.abs(ecart) > 0.85 ? 1.4 : Math.abs(ecart) > 0.42 ? 3.2 : distance > 14 ? 9.2 : distance > 6 ? 5.6 : 3.35;
  const vitesseSouhaitee = borner(Math.min(distance * 0.72, plafondCap), 0.14, 9.2);
  return {
    gaz: Math.abs(ecart) > 1.15 ? 0.28 : etat.vitesse < vitesseSouhaitee ? 1 : etat.vitesse > vitesseSouhaitee + 0.25 ? -0.85 : 0,
    direction: borner(-ecart * 2.1, -1, 1),
    distance,
    arrivee: false,
  };
}

export const voitureProche = (
  position: { x: number; z: number },
  voiture: { x: number; z: number },
) => Math.hypot(position.x - voiture.x, position.z - voiture.z) < 2.85;

/** L’offre ne s’ouvre qu’après un arrêt réel devant son bâtiment. */
export function arretDevantAnnonce(etat: EtatVoiture) {
  return (
    Math.hypot(etat.x - BATIMENT_ANNONCE.arretX, etat.z - BATIMENT_ANNONCE.arretZ) < 1.72 &&
    Math.abs(etat.vitesse) < 0.18
  );
}

export function presAnnonce(etat: EtatVoiture) {
  return Math.hypot(etat.x - BATIMENT_ANNONCE.arretX, etat.z - BATIMENT_ANNONCE.arretZ) < 2.35;
}
