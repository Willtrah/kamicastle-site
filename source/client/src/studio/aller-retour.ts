/** Un cycle aller-retour à trois poses joue A, B, C, B. */
export function cycle(nombre: number, retour: boolean) {
  return retour && nombre > 1 ? 2 * nombre - 2 : Math.max(1, nombre);
}
export function poseDuCycle(frame: number, nombre: number, retour: boolean) {
  const periode = cycle(nombre, retour);
  const i = frame % periode;
  return i < nombre ? i : periode - i;
}
