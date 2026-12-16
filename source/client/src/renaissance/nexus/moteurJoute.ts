import {
  adversaire,
  dialogues,
  type Camp,
  type Humeur,
  type Ligne,
  type Sujet,
  type Echange,
} from './repliques';

export type Geste = 'interruption' | 'silence' | 'rire' | 'suite';
export interface Partie {
  choix: Camp;
  contexte: Sujet;
  heure: Sujet;
  points: { kami: number; dark: number };
  tour: number;
  reponse?: Ligne;
  courante?: Ligne;
  vainqueur?: Camp;
  // Les identifiants sont locaux à la compilation et ne traversent pas un rechargement.
  memoire: number[];
  dernierSujet?: Sujet;
  dernierChoc: number;
  force: number;
}
export function ouvrirPartie(choix: Camp, contexte: string, heure: number, memoire: number[] = []): Partie {
  return {
    choix,
    contexte: ['nuit', 'glace', 'sakura', 'nexus', 'bureau', 'aura'].includes(contexte)
      ? (contexte as Sujet)
      : 'nexus',
    heure: heure < 5 || heure >= 22 ? 'minuit' : heure < 10 ? 'aube' : heure < 18 ? 'jour' : 'soir',
    points: { kami: 0, dark: 0 },
    tour: 0,
    memoire: [...memoire],
    dernierChoc: 0,
    force: 0,
  };
}

// Points de jeu, distincts des mesures de particules et de tout signal sonore.
export const intensite: Record<Humeur, number> = {
  calme: 2,
  vif: 3,
  taquin: 3,
  blessé: 1,
  triomphant: 4,
  tendre: 2,
  'en colère': 4,
  'en fusion': 4,
};
function choisir(camp: Camp, sujet: Sujet, memoire: number[], tirer: () => number): Echange {
  const possibles = dialogues.filter((d) => d.entree.camp === camp && d.entree.sujet === sujet);
  const recents = possibles.filter((d) => !memoire.includes(d.id));
  if (recents.length) return recents[Math.floor(tirer() * recents.length)]!;
  return possibles.reduce((a, b) => (memoire.lastIndexOf(a.id) < memoire.lastIndexOf(b.id) ? a : b));
}

export function prochaine(
  p: Partie,
  geste: Geste,
  pression: number,
  tirer: () => number = Math.random,
): Partie {
  if (p.vainqueur) return p;
  const ecart = p.points.kami - p.points.dark;
  const victoire = p.tour >= 10 && ecart !== 0 && (!p.reponse || p.tour >= 14);
  let qui: Camp = p.courante ? adversaire(p.courante.camp) : p.choix;
  // Les ripostes restent liées à leur amorce, sauf interruption explicite.
  // Dès qu’un échange se termine, le score change les sujets disponibles.
  let texte: Ligne, reponse: Ligne | undefined;
  let memoire = p.memoire;
  if (!victoire && p.reponse && (geste === 'suite' || p.tour >= 12)) {
    texte = p.reponse;
  } else {
    let sujet: Sujet;
    if (victoire) {
      qui = ecart > 0 ? 'kami' : 'dark';
      sujet = 'victoire';
    } else if (!p.tour) {
      sujet = p.contexte;
    } else if (geste !== 'suite' && p.tour < 12) {
      sujet = geste;
    } else if (pression >= 0.64 && p.dernierSujet !== 'bascule') {
      sujet = 'bascule';
    } else {
      const proche = ecart === 0 ? 'partage' : (qui === 'kami' ? ecart : -ecart) > 0 ? 'devant' : 'retard';
      const pool: Sujet[] = [p.heure, p.contexte, proche, proche, 'silence', 'rire', 'souffle', 'nexus'];
      const reste = pool.filter((x) => x !== p.dernierSujet);
      sujet = reste[Math.floor(tirer() * reste.length)]!;
    }
    const e = choisir(qui, sujet, p.memoire, tirer);
    texte = e.entree;
    reponse = e.reponse;
    memoire = [...p.memoire, e.id].slice(-50);
  }
  if (victoire) return { ...p, vainqueur: qui, courante: texte, reponse: undefined, force: 0, memoire };
  const bonus = p.courante?.humeur === 'en colère' && texte.humeur === 'calme' ? 1 : 0;
  const force = intensite[texte.humeur] + bonus;
  const points = { ...p.points, [qui]: p.points[qui] + force };
  const tour = p.tour + 1;
  return {
    ...p,
    points,
    tour,
    memoire,
    force,
    courante: texte,
    reponse,
    dernierSujet: texte.sujet,
    dernierChoc: force >= 3 ? tour : p.dernierChoc,
  };
}

export const noms: Record<Camp, string> = { kami: 'Planète Kami', dark: 'Dark Kami' };
