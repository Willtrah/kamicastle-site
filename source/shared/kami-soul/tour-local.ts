import { chercher, contexteRecherche, petitePhrase, repondreSurFiche, reponse, typo, type Demande, type Intention } from '../dialogue-planete';
import type { OffreAnalysee } from '../types';
import { emotionContexteKami, IDENTITE_PLANETE, type ContexteEmotionKami, type EmotionKami } from './personnalite';

export interface PersonnageDialogue<E extends string> {
  id: string;
  emotion: (evenement: ContexteEmotionKami) => E;
  social: (intention: Intention, total: number) => string;
}

export const DIALOGUE_PLANETE: PersonnageDialogue<EmotionKami> = {
  id: IDENTITE_PLANETE.id, emotion: emotionContexteKami, social: petitePhrase,
};

/** Les identités disposent de leurs répliques et de leurs émotions. Le moteur garde la sélection et ses faits. */
export function jouerTourLocal<E extends string>(personnage: PersonnageDialogue<E>, demande: Demande,
  offres: OffreAnalysee[], fiche?: OffreAnalysee, detail = false) {
  const recherche = chercher(offres, demande);
  const evenement = contexteRecherche(recherche);
  const social = !demande.tout && !demande.criteres.length && demande.intention;
  const texte = demande.fiche ? repondreSurFiche(demande.fiche, fiche)
    : social ? typo(personnage.social(social, offres.length)) : reponse(recherche, detail);
  const references = demande.fiche && fiche ? [fiche.id] : [...recherche.complets, ...recherche.proches].map(r => r.offre.id);
  return { personnage: personnage.id, texte, emotion: personnage.emotion(evenement), evenement, recherche, references };
}
