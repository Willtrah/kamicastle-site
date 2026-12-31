// Le compteur n'est ni une mesure physique ni la fréquence envoyée aux enceintes.
// Conserver des chiffres décimaux en stockage assure la reprise des anciens réglages.
const cle = 'kami-nexus-frequence';
const evenement = 'kami:frequence';
export const singularite = 4_000n;

export function frequenceLocale(): bigint {
  try {
    const brut = localStorage.getItem(cle);
    if (brut && /^\d+$/.test(brut)) return BigInt(brut);
  } catch { /* Stockage privé */ }
  return 250n;
}

export function ecrireFrequence(hz: bigint) {
  const valeur = hz < 0n ? 0n : hz;
  try { localStorage.setItem(cle, valeur.toString()); } catch { /* Pour cette session */ }
  window.dispatchEvent(new CustomEvent(evenement, { detail: valeur }));
}

export function suivreFrequence(recevoir: (hz: bigint) => void) {
  function local(e: Event) {
    const hz = (e as CustomEvent<unknown>).detail;
    if (typeof hz === 'bigint' && hz >= 0n) recevoir(hz);
  }
  function distant(e: StorageEvent) {
    if (e.key === cle || e.key === null) recevoir(frequenceLocale());
  }
  window.addEventListener(evenement, local);
  window.addEventListener('storage', distant);
  return () => {
    window.removeEventListener(evenement, local);
    window.removeEventListener('storage', distant);
  };
}

// La lumière et les rubans gardent leur dynamique d'origine, même au-delà de 4 000.
export function intensiteOnde(hz: bigint): number {
  return hz >= singularite ? 1 : Math.sqrt(Number(hz) / Number(singularite));
}

// Conserver la progression de la pluie au-delà de la singularité sans jamais
// convertir l'entier complet en flottant. La vitesse tend vers ×7.
export function vitessePluie(hz: bigint): number {
  const chiffres = (500n + hz).toString();
  const ordre = Math.log10(Number(chiffres.slice(0, 12)) / 500) + Math.max(0, chiffres.length - 12);
  return .75 + 6.25 * ordre / (ordre + 2);
}

export function pasCurseur(hz: bigint): bigint {
  if (hz < singularite) return 1n;
  const echelle = 10n ** BigInt(hz.toString().length - 4);
  return hz >= singularite * echelle ? echelle * 10n : echelle;
}
