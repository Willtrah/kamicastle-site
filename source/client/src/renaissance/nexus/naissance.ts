import { useSyncExternalStore } from 'react';
import type { ReponseCerveau } from '../../../../shared/renaissance/cerveau-kami';

// Une seule origine pour la naissance. Les anciennes intensités du décor
// ne sont jamais interprétées comme une collision ou une victoire.
const cle = 'kami-naissance-physique-v1';
let volatile: number | undefined;
export function masseLocale() {
  if (volatile !== undefined) return volatile;
  try {
    const m = Number(localStorage.getItem(cle));
    return Number.isSafeInteger(m) && m > 0 && m <= 256 ? m : 0;
  } catch {
    return 0;
  }
}
export function inscrire(masse: number) {
  try {
    if (masse) localStorage.setItem(cle, String(masse));
    else localStorage.removeItem(cle);
    volatile = undefined;
  } catch {
    volatile = masse;
  }
  window.dispatchEvent(new Event(cle));
  return volatile === undefined;
}
function observer(rappel: () => void) {
  const sync = (e: StorageEvent) => {
    if (e.key === cle || e.key === null) {
      volatile = undefined;
      rappel();
    }
  };
  addEventListener(cle, rappel);
  addEventListener('storage', sync);
  return () => {
    removeEventListener(cle, rappel);
    removeEventListener('storage', sync);
  };
}
export function useMasse() {
  return useSyncExternalStore(observer, masseLocale, () => 0);
}
// Seules les répliques locales des anciennes planètes changent de voix.
// Les anciennes conversations, les annonces et les citations restent intactes.
export function texteCompagnon(rep: ReponseCerveau, masse: number) {
  const { texte, action } = rep;
  if (!masse || rep.offresIds.length || rep.coachCv || rep.memoireMaj) return texte;
  if (action === 'invoquer-dark' || action === 'retour-kami') {
    return 'Je suis Super Kami. Nos deux orbites se sont rejointes. Pour nous séparer, tu peux réinitialiser la fusion dans le Nexus.';
  }
  if (!/Dark Kami|Planète Kami|Je suis ta compagne d’orbite/i.test(texte)) return texte;
  if (/Crayon de Dark Kami/i.test(texte))
    return 'Colle-moi une phrase de ta lettre entre guillemets. On va la rendre plus précise.';
  if (/dimensions/i.test(texte))
    return 'Le château a cinq dimensions. Nuit, Glace, Sakura, Nexus et Bureau. Mes deux anciennes orbites se retrouvent dans le Nexus.';
  if (/Casse-Planètes|pétale rose/i.test(texte))
    return 'Depuis la fusion, je vois deux fois plus de choses à retoucher sur chaque dessin. Ça devait me faire gagner du temps…';
  return 'Je suis Super Kami. J’ai gardé le goût des belles lignes et le réflexe de traquer les petits caractères. On regarde tes croquis ou une annonce ?';
}

export const ouvrirJoute = () => window.dispatchEvent(new Event('kami:confrontation'));
