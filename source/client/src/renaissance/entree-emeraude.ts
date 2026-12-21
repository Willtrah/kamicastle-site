/** Entrée immersive dans la Chambre d'Émeraude, comme dans un tableau. */
export const DUREE_ENTREE_EMERAUDE_MS = 1150;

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
