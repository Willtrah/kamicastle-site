/** Entrée immersive dans la Chambre d'Émeraude : traversée de la Grande Arche. */
export const DUREE_ENTREE_EMERAUDE_MS = 1150;

/**
 * Coordonnées de la grande arche centrale dans l'image/scène source du
 * château (fractions de la largeur/hauteur naturelles). Le château de
 * l'accueil est rendu en « cover » : ces coordonnées doivent être projetées
 * dans le conteneur visible avant de servir de point de fuite au zoom.
 */
export const ARCH_SOURCE = {
  naturalWidth: 1600,
  naturalHeight: 1000,
  x: 0.5,
  y: 0.67,
} as const;

export interface ArchTarget {
  /** Point de l'arche dans le conteneur, en px (transform-origin). */
  x: number;
  y: number;
  /** Même point en % du conteneur, pour placer l'arche cliquable. */
  xPct: number;
  yPct: number;
  /** Translation finale pour amener l'arche au centre du viewport. */
  dxEnd: number;
  dyEnd: number;
  /** Échelle « cover » appliquée à l'image source. */
  scale: number;
}

/**
 * Projette l'arche source dans un conteneur en object-fit: cover
 * (background-size: cover, position centrée), puis calcule la translation
 * qui amène ce point au centre du viewport pendant le zoom.
 */
export function projectArchToContainer({
  containerWidth,
  containerHeight,
  containerLeft = 0,
  containerTop = 0,
  viewportWidth,
  viewportHeight,
  naturalWidth = ARCH_SOURCE.naturalWidth,
  naturalHeight = ARCH_SOURCE.naturalHeight,
  archX = ARCH_SOURCE.x,
  archY = ARCH_SOURCE.y,
}: {
  containerWidth: number;
  containerHeight: number;
  containerLeft?: number;
  containerTop?: number;
  viewportWidth: number;
  viewportHeight: number;
  naturalWidth?: number;
  naturalHeight?: number;
  archX?: number;
  archY?: number;
}): ArchTarget {
  const scale = Math.max(containerWidth / naturalWidth, containerHeight / naturalHeight);
  const renderedWidth = naturalWidth * scale;
  const renderedHeight = naturalHeight * scale;
  const offsetX = (containerWidth - renderedWidth) / 2;
  const offsetY = (containerHeight - renderedHeight) / 2;
  const x = offsetX + archX * renderedWidth;
  const y = offsetY + archY * renderedHeight;
  return {
    x,
    y,
    xPct: containerWidth ? (x / containerWidth) * 100 : 50,
    yPct: containerHeight ? (y / containerHeight) * 100 : 50,
    dxEnd: viewportWidth / 2 - (containerLeft + x),
    dyEnd: viewportHeight / 2 - (containerTop + y),
    scale,
  };
}

export function doitAnimerEntreeEmeraude({
  pause,
  mouvementReduit,
  modificateur,
}: {
  pause: boolean;
  mouvementReduit: boolean;
  modificateur: boolean;
}): boolean {
  return !pause && !mouvementReduit && !modificateur;
}
