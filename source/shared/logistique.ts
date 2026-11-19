/** Profil de recherche public et non nominatif. Ne jamais placer CV, contacts ou candidatures dans le bundle. */
export const LOGISTIQUE = {
  metiers: ['préparateur de commandes', 'préparatrice de commandes', 'agent logistique', 'magasinier', 'préparation de commandes', 'order picker', 'kommissionierer'],
  villes: ['Annemasse', 'Genève', 'Geneva', 'Carouge', 'Meyrin', 'Vernier', 'Saint-Julien-en-Genevois', 'Angers', 'Verrières-en-Anjou'],
  qualification: 'CACES R489 catégorie 1B',
} as const;

export type OffreLogistique = {
  titre: string;
  description?: string | null;
  ville?: string | null;
  pays?: string | null;
  url: string;
  date?: string | null;
};

const simplifier = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const interdit = /\b(caces\s*(?:3|5|2|4|6)|r489\s*(?:3|5)|permis\s*c|chauffeur\s*poids\s*lourd)\b/i;

/** Tri explicable : un score faible n'est pas un rejet, les exigences restent à vérifier. */
export function evaluerLogistique(offre: OffreLogistique) {
  const texte = simplifier([offre.titre, offre.description ?? ''].join(' '));
  const lieu = simplifier(offre.ville ?? '');
  const titre = simplifier(offre.titre);
  let score = 0;
  const raisons: string[] = [];
  if (LOGISTIQUE.metiers.some(m => titre.includes(simplifier(m)))) { score += 5; raisons.push('Métier recherché dans le titre'); }
  else if (LOGISTIQUE.metiers.some(m => texte.includes(simplifier(m)))) { score += 2; raisons.push('Métier mentionné'); }
  if (/\b(1b|r489|caces|transpalette|picking)\b/.test(texte)) { score += 2; raisons.push('Qualification ou matériel pertinent'); }
  if (LOGISTIQUE.villes.some(v => lieu.includes(simplifier(v)))) { score += 3; raisons.push('Zone prioritaire'); }
  const autresCaces = interdit.test(texte);
  if (autresCaces) raisons.push('Vérifier les autres qualifications exigées');
  return { score, raisons, verificationRequise: autresCaces, url: offre.url };
}

/** Aucune candidature n'est envoyée par ce module. */
export function trierLogistique<T extends OffreLogistique>(offres: readonly T[]): T[] {
  return [...offres].sort((a, b) => evaluerLogistique(b).score - evaluerLogistique(a).score);
}
