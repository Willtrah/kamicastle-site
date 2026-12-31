const borner = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Netteté de départ : le téléphone ne reste plus bloqué à 1,3×. */
export function ratioPixelInitial(dpr: number, mobile: boolean, sobre = false, resolutionReduite = false) {
  const ecran = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const plafond = resolutionReduite ? (sobre ? 1.25 : mobile ? 1.5 : 1.75) : sobre ? 1.5 : mobile ? 2 : 2.25;
  return resolutionReduite ? borner(ecran * .75, .8, plafond) : borner(ecran, 1, plafond);
}

/**
 * Adaptation douce selon les images réellement affichées.
 * On baisse seulement si la fluidité souffre, puis on remonte quand elle revient.
 */
export function ratioPixelAdapte(
  actuel: number,
  fps: number,
  dpr: number,
  mobile: boolean,
  sobre = false,
  resolutionReduite = false,
) {
  const maximum = ratioPixelInitial(dpr, mobile, sobre, resolutionReduite);
  const minimum = Math.min(maximum, resolutionReduite ? .8 : mobile ? 1.45 : 1.5);
  let prochain = actuel;
  if (fps < 38) prochain -= 0.15;
  else if (fps < 47) prochain -= 0.1;
  else if (fps < 53) prochain -= 0.05;
  else if (fps > 58.5) prochain += 0.14;
  else if (fps > 56) prochain += 0.06;
  return borner(Math.round(prochain * 100) / 100, minimum, maximum);
}
