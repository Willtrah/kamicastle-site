// Manette de la Chambre d'Émeraude.
// Le navigateur ne révèle une manette qu'après un premier geste sur la page
// (appui ou stick, page au premier plan) : on écoute donc en permanence,
// dès l'entrée, pour que ce geste naturel suffise — aucun menu technique.
export type EtatManette = {
  connectee: boolean;
  nom: string;
  deplacementX: number;
  deplacementY: number;
  cameraX: number;
  cameraY: number;
  sprint: boolean;
  vertical: number;
  interagir: boolean;
  pouvoirsZ: boolean;
  bouleKi: boolean;
  voiture: boolean;
};

const REPOS: EtatManette = {
  connectee: false, nom: '', deplacementX: 0, deplacementY: 0,
  cameraX: 0, cameraY: 0, sprint: false, vertical: 0,
  interagir: false, pouvoirsZ: false, bouleKi: false, voiture: false,
};

export function zoneMorte(valeur: number, seuil = 0.16): number {
  const v = Number.isFinite(valeur) ? valeur : 0;
  if (Math.abs(v) <= seuil) return 0;
  return Math.sign(v) * Math.min(1, (Math.abs(v) - seuil) / (1 - seuil));
}

type Bouton = { pressed: boolean; value: number };
export type ManetteBrute = {
  id: string;
  connected: boolean;
  mapping: string;
  axes: readonly number[];
  buttons: readonly Bouton[];
};

const bouton = (m: ManetteBrute, i: number) => m.buttons[i]?.pressed === true;
const pression = (m: ManetteBrute, i: number) => m.buttons[i]?.value ?? 0;
const axe = (m: ManetteBrute, i: number) => zoneMorte(m.axes[i] ?? 0);

// Lit une manette brute (standard ou générique) en commandes de la Chambre.
// Stick gauche et croix : déplacer. Stick droit : caméra.
// A/Croix et X/Carré : interagir. Y/Triangle : pouvoirs Z. B/Rond : voiture.
// RB/R1 ou stick gauche enfoncé : sprint/boost. RT monter, LT descendre.
export function lireManetteBrute(m: ManetteBrute | null, avant: ReadonlySet<number>): { etat: EtatManette; presses: Set<number> } {
  if (!m || !m.connected) return { etat: REPOS, presses: new Set() };
  const presses = new Set<number>();
  m.buttons.forEach((b, i) => { if (b.pressed) presses.add(i); });
  const nouveau = (i: number) => presses.has(i) && !avant.has(i);
  const croixX = (bouton(m, 15) ? 1 : 0) - (bouton(m, 14) ? 1 : 0);
  const croixY = (bouton(m, 13) ? 1 : 0) - (bouton(m, 12) ? 1 : 0);
  const limiter = (v: number) => Math.max(-1, Math.min(1, v));
  return {
    presses,
    etat: {
      connectee: true,
      nom: m.id,
      deplacementX: limiter(axe(m, 0) + croixX),
      deplacementY: limiter(axe(m, 1) + croixY),
      cameraX: axe(m, 2),
      cameraY: axe(m, 3),
      sprint: bouton(m, 5) || bouton(m, 10),
      vertical: limiter(pression(m, 7) - pression(m, 6)),
      interagir: nouveau(0) || nouveau(2),
      pouvoirsZ: nouveau(3),
      bouleKi: nouveau(3), // Triangle/Y : boule de ki quand les ennemis-offres sont actifs
      voiture: nouveau(1),
    },
  };
}

export class ManetteChambre {
  private presses = new Set<number>();
  private index = -1;
  etat: EtatManette = REPOS;

  // À appeler à chaque image. Retourne vrai si la connexion a changé.
  actualiser(): boolean {
    let liste: (Gamepad | null)[] = [];
    try { liste = navigator.getGamepads ? Array.from(navigator.getGamepads()) : []; } catch { liste = []; }
    let brute: Gamepad | null = this.index >= 0 ? liste[this.index] ?? null : null;
    if (!brute || !brute.connected) {
      brute = liste.find((g) => g && g.connected) ?? null;
      this.index = brute ? brute.index : -1;
    }
    const avantConnectee = this.etat.connectee;
    const { etat, presses } = lireManetteBrute(brute, this.presses);
    this.presses = presses;
    this.etat = etat;
    return etat.connectee !== avantConnectee;
  }
}
