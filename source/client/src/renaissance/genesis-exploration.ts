export type BatimentGenesis = {
  id: string;
  nom: string;
  detail: string;
  action: string;
  href?: string;
  a: number;
  x: number;
  z: number;
  teinte: number;
};

const poser = (
  id: string,
  nom: string,
  detail: string,
  action: string,
  a: number,
  rayon: number,
  teinte: number,
  href?: string,
): BatimentGenesis => ({
  id,
  nom,
  detail,
  action,
  href,
  a,
  x: Math.sin(a) * rayon,
  z: -Math.cos(a) * rayon,
  teinte,
});

export const batimentsGenesis: BatimentGenesis[] = [
  poser('observatoire', 'Observatoire des offres', 'Le télescope suit les nouvelles pistes du catalogue et les studios à surveiller.', 'Voir les offres', -0.5, 31, 0x8fd8ff, '#offres'),
  poser('atelier-ninja', 'Atelier de l’Agent Ninja', 'Consulte les nouvelles pistes de la veille ou affine la recherche par métier, pays et télétravail.', 'Dérouler la mission Ninja', 0.5, 24, 0xffc2d4, '#offres/prospecteur'),
  poser('marche-studios', 'Marché des studios', 'Les pavillons mettent en avant les trois studios les mieux classés du moment.', 'Parcourir le catalogue', -1.48, 38, 0xffbd71, '#offres'),
  poser('tour-planetes', 'Tour des planètes', 'Planète Kami et Dark Kami veillent sur la cour, chacune chez elle. Approche puis choisis Interagir pour parler.', 'Parler à Planète Kami', 1.48, 20, 0xb6acff, '#kami'),
  poser('jardin-fontaine', 'Jardin de la fontaine', 'Un lieu vivant pour souffler, écouter la musique et chercher un éclat d’émeraude.', 'Chercher près de la fontaine', -2.25, 27, 0x7affce),
  poser('garde-robe', 'Garde-robe d’exploration', 'Change la couleur de l’aura de Joanna. Le choix reste sur cet appareil.', 'Changer l’aura', 2.25, 34, 0xffa5aa),
  poser('porte-dimensions', 'Porte des dimensions', 'Le seuil vers le château et ses autres dimensions.', 'Retourner au château', -2.85, 42, 0xfde19d, '#today'),
  poser('maisons-livres', 'Maisons des livres', 'De petites maisons-rayons gardent les trésors de la bibliothèque.', 'Ouvrir la bibliothèque', 2.85, 29, 0x96ffe4),
  {
    id: 'quai-nuage',
    nom: 'Quai du nuage magique',
    detail: 'Joanna commence toujours à pied. Touche le nuage visible pour monter dessus, puis traverse les anneaux dorés pour accélérer.',
    action: 'Monter sur le nuage',
    a: Math.PI,
    x: 2.7,
    z: 6.9,
    teinte: 0xffffff,
  },
];

export const anneauxGenesis = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2 + 0.32;
  return {
    id: i,
    x: Math.sin(a) * (13 + i * 5.2),
    y: 4.2 + (i % 3) * 1.35,
    z: -Math.cos(a) * (13 + i * 5.2),
    // Normale tangente au circuit : on traverse l’anneau en suivant la cour.
    nx: Math.cos(a),
    ny: 0,
    nz: Math.sin(a),
    rayon: 1.55,
  };
});

export const eclatsGenesis = [
  { id: 'fontaine', nom: 'Éclat de la fontaine', x: Math.sin(-2.25) * 24.5, y: 1.15, z: -Math.cos(-2.25) * 24.5 },
  { id: 'bibliotheque', nom: 'Éclat de la bibliothèque', x: 0, y: 1.25, z: -30 },
  { id: 'ciel', nom: 'Éclat du ciel', x: Math.sin(-0.5) * 31, y: 6.2, z: -Math.cos(-0.5) * 31 },
];

export type Point3 = { x: number; y: number; z: number };
export type AnneauGenesis = (typeof anneauxGenesis)[number];

/** Vrai seulement si le segment traverse le disque central de l’anneau. */
export function traverseAnneau(avant: Point3, apres: Point3, anneau: AnneauGenesis) {
  const dAvant = (avant.x - anneau.x) * anneau.nx + (avant.y - anneau.y) * anneau.ny + (avant.z - anneau.z) * anneau.nz;
  const dApres = (apres.x - anneau.x) * anneau.nx + (apres.y - anneau.y) * anneau.ny + (apres.z - anneau.z) * anneau.nz;
  if (dAvant === 0 || dAvant * dApres > 0) return false;
  const t = dAvant / (dAvant - dApres);
  const x = avant.x + (apres.x - avant.x) * t - anneau.x;
  const y = avant.y + (apres.y - avant.y) * t - anneau.y;
  const z = avant.z + (apres.z - avant.z) * t - anneau.z;
  return x * x + y * y + z * z <= anneau.rayon * anneau.rayon;
}

export const BOOST_MAX = 5;
export const boostApresAnneau = (niveau: number) => Math.min(BOOST_MAX, Math.max(0, niveau) + 1);
export const multiplicateurBoost = (niveau: number) => 1 + Math.min(BOOST_MAX, Math.max(0, niveau)) * 0.34;
/** Un niveau de boost s’éteint toutes les quatre secondes sans nouvel anneau. */
export const boostDecroissant = (niveau: number, secondes: number) =>
  Math.max(0, niveau - Math.floor(Math.max(0, secondes) / 4));

export type ProgressionGenesis = { eclats: string[]; aura: number };
export function lireProgression(brut: string | null): ProgressionGenesis {
  try {
    const lu = JSON.parse(brut ?? 'null') as Partial<ProgressionGenesis> | null;
    const connus = new Set(eclatsGenesis.map((e) => e.id));
    return {
      eclats: Array.isArray(lu?.eclats) ? [...new Set(lu.eclats.filter((id) => connus.has(id)))] : [],
      aura: Number.isFinite(lu?.aura) ? Math.abs(Math.trunc(lu!.aura!)) % 4 : 0,
    };
  } catch {
    return { eclats: [], aura: 0 };
  }
}
export function ajouterEclat(progression: ProgressionGenesis, id: string): ProgressionGenesis {
  if (!eclatsGenesis.some((e) => e.id === id) || progression.eclats.includes(id)) return progression;
  return { ...progression, eclats: [...progression.eclats, id] };
}
export const queteTerminee = (progression: ProgressionGenesis) =>
  progression.eclats.length >= eclatsGenesis.length;
