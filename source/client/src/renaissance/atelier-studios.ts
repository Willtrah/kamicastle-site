import type { OffreAnalysee } from '../../../shared/types';
import { reconnaitreStudioParEntreprise } from '../../../shared/renaissance/studio-sources';

export const estAnkama = (entreprise: string) => reconnaitreStudioParEntreprise(entreprise)?.id === 'ankama';

// Jamais de rapprochement à partir du texte d'une annonce, du CV ou d'un titre.
export function annoncesDuStudio(liste: readonly OffreAnalysee[], entreprise: string) {
  const identite = reconnaitreStudioParEntreprise(entreprise)?.id;
  const cle = entreprise.trim().toLocaleLowerCase('fr');
  const vus = new Set<string>();
  return liste.filter(f => {
    if (!cle || f.origine !== 'reelle' || !f.id || vus.has(f.id)) return false;
    if (identite ? reconnaitreStudioParEntreprise(f.entreprise)?.id !== identite
      : f.entreprise.trim().toLocaleLowerCase('fr') !== cle) return false;
    vus.add(f.id);
    return true;
  });
}

export type EntreeAtelier = { entreprise: string; selection: string };
export function entreeStudio(enseigne: string, id: string): EntreeAtelier {
  return { entreprise: estAnkama(enseigne) ? 'Ankama' : enseigne, selection:id };
}
