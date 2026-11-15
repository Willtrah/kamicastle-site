/**
 * Contrat de la scène 3D du Château de papier (BÊTA).
 * L'accueil fournit les portes, la gélatine (une des cinq dimensions du site) et l'état de pause ;
 * la scène signale la porte survolée, ouvre une porte, ou se déclare indisponible
 * (pas de WebGL, contexte perdu, modèle absent) pour laisser place au château SVG.
 */
export type PorteId = 'vigie' | 'atelier' | 'mur' | 'observatoire' | 'chambre' | 'pont';

export interface Porte {
  id: PorteId;
  nom: string;
  detail: string;
}

/** Les cinq dimensions existantes du site, posées comme des gélatines sur la lumière. */
export type Gelatine = 'nuit' | 'glace' | 'sakura' | 'nexus' | 'bureau';

export interface Chateau3DProps {
  portes: Porte[];
  gelatine: Gelatine;
  /** Vrai quand tout mouvement doit s'arrêter (pause du décor, feuille de travail ouverte…). */
  pause: boolean;
  active: PorteId | null;
  onActive(id: PorteId | null): void;
  onOuvrir(id: PorteId): void;
  /** À appeler quand la scène ne peut pas s'afficher : l'accueil montre alors le château SVG. */
  onIndisponible(): void;
}
