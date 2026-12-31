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
  boost: boolean;
  options: boolean;
  vertical: number;
  interagir: boolean;
  pouvoirsZ: boolean;
  bouleKi: boolean;
  voiture: boolean;
};

const REPOS: EtatManette = {
  connectee: false, nom: '', deplacementX: 0, deplacementY: 0,
  cameraX: 0, cameraY: 0, sprint: false, boost:false, options:false, vertical: 0,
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
// A/Croix et X/Carré : interagir. Y/Triangle : monter et descendre. B/Rond : pouvoirs Z.
// RB/R1 ou L3 : sprint et nitro, bascule du boost en vol. RT monter, LT descendre.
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
      boost: nouveau(5) || nouveau(10),
      options: nouveau(9),
      vertical: limiter(pression(m, 7) - pression(m, 6)),
      interagir: nouveau(0) || nouveau(2),
      pouvoirsZ: nouveau(1),
      bouleKi: nouveau(4), // L1 / LB
      voiture: nouveau(3),
    },
  };
}

let prefere=-1;
export function choisirManette(liste:(Gamepad|null)[]){
  const connectees=liste.filter((m):m is Gamepad=>!!m?.connected);
  const active=connectees.find(m=>m.buttons.some(b=>b.pressed))
    ?? connectees.find(m=>m.axes.slice(0,2).some(v=>Math.abs(v)>.22))
    ?? connectees.find(m=>m.axes.slice(2,4).some(v=>Math.abs(v)>.22));
  const m=active??connectees.find(g=>g.index===prefere)??connectees[0]??null;
  prefere=m?.index??-1;return m;
}
export function ecouterSeuil(){
  if(!navigator.getGamepads)return;
  const lire=()=>{
    if(document.hidden)return;
    try{choisirManette(Array.from(navigator.getGamepads()))}catch{/* permission du navigateur */}
  };
  lire();window.addEventListener('gamepadconnected',lire);
  window.addEventListener('gamepaddisconnected',lire);
  window.setInterval(lire,350);
}

export class ManetteChambre {
  private presses = new Set<number>();
  private index = -1;
  etat: EtatManette = REPOS;

  // À appeler à chaque image. Retourne vrai si la connexion a changé.
  actualiser(): boolean {
    let liste: (Gamepad | null)[] = [];
    try { liste = navigator.getGamepads ? Array.from(navigator.getGamepads()) : []; } catch { liste = []; }
    const brute=choisirManette(liste);
    if(this.index!==(brute?.index??-1)||this.etat.nom!==(brute?.id??''))this.presses.clear();
    this.index=brute?.index??-1;
    const avantConnectee = this.etat.connectee;
    const { etat, presses } = lireManetteBrute(brute, this.presses);
    this.presses = presses;
    this.etat = etat;
    return etat.connectee !== avantConnectee;
  }
}
