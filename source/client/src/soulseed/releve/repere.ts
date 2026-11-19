import { LIMITE_RECU, type Domaine, type Recu } from './protocole';

const DUREE = 30 * 24 * 60 * 60 * 1000;
const cle = (d: Domaine) => 'kami-soulseed-repere-v1-' + d;
export function lireRepere(d: Domaine): { texte: string | null; avis?: string } {
  try {
    const brut = localStorage.getItem(cle(d));
    if (brut === null) return { texte: null };
    if (brut.length <= LIMITE_RECU) {
      const { sauveLe, recu } = JSON.parse(brut);
      const age = Date.now() - sauveLe;
      if (Number.isSafeInteger(sauveLe) && age >= 0 && age < DUREE && recu?.domaine === d) {
        return { texte: JSON.stringify(recu) };
      }
    }
    localStorage.removeItem(cle(d));
    return { texte: null, avis: 'Le repère expiré ou illisible a été effacé.' };
  } catch { return { texte: null, avis: 'Le repère local est inaccessible ou illisible. Tu peux utiliser un fichier.' }; }
}
export function sauverRepere(recu: Recu) {
  localStorage.setItem(cle(recu.domaine), JSON.stringify({ sauveLe: Date.now(), recu }));
}
export function oublierRepere(d: Domaine) { localStorage.removeItem(cle(d)); }
