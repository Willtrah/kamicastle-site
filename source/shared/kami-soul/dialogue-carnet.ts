import { normaliser } from '../../collector/scoring/normaliser';
import { VILLES } from '../../collector/scoring/vocabulaire';
import { comprendre, type Demande } from '../dialogue-planete';
import type { FaitMemoireKami, SouvenirKami } from './memoire';

export const CONTRATS_CARNET = ['CDI', 'CDD', 'CDDU', 'Stage', 'Alternance', 'Freelance'] as const;
export type ClePreference = Exclude<FaitMemoireKami['cle'], 'fiche-consultee'>;
export const NOMS_PREFERENCES: Record<ClePreference, string> = {
  'ville-recherche': 'Ville recherchée', 'contrat-recherche': 'Contrat recherché', 'style-dialogue': 'Détail des réponses',
};
export function libelleFait(f: FaitMemoireKami): string {
  if (f.categorie === 'relation') return 'Fiche consultée · ' + f.valeur;
  const valeur = f.valeur === 'concis' ? 'réponses courtes' : f.valeur === 'detaille' ? 'réponses détaillées' : f.valeur;
  return NOMS_PREFERENCES[f.cle] + ' · ' + valeur;
}
type IntentionCarnet =
  | { type: 'proposer'; fait: FaitMemoireKami; extrait: string }
  | { type: 'consulter' | 'oublier'; cle?: ClePreference }
  | { type: 'chercher'; recherche: string } | { type: 'preciser' };

function cleDemandee(n: string): ClePreference | undefined {
  if (/\bville\b/.test(n)) return 'ville-recherche';
  if (/\bcontrat\b/.test(n)) return 'contrat-recherche';
  if (/\b(style|detail|reponses)\b/.test(n)) return 'style-dialogue';
}
export function intentionCarnet(texte: string): IntentionCarnet | null {
  const n = normaliser(texte);
  if (/^(?:retiens|souviens toi que|memorise|garde en memoire|rappelle toi que|note que|n oublie pas que)\b/.test(n)) {
    // N'accepter qu'une valeur entièrement reconnue. Une négation, une deuxième
    // valeur ou des détails privés nécessitent la sélection explicite dans le carnet.
    const valeur = n.replace(/^(?:retiens|souviens toi que|memorise|garde en memoire|rappelle toi que|note que|n oublie pas que) (?:que |qu )?/, '')
      .replace(/^(?:je cherche |je prefere |ma ville (?:preferee |de recherche )?est |mon contrat prefere est |je veux )/, '')
      .replace(/^(?:(?:travailler |chercher )?(?:a |en )|les |le |des |un |une )/, '');
    const ville = VILLES.find(v => normaliser(v.ville) === valeur);
    const contrat = CONTRATS_CARNET.find(c => normaliser(c) === valeur);
    const style = /^(?:reponses? )?(?:courtes?|concises?)$/.test(valeur) ? 'concis'
      : /^(?:reponses? )?detaillees?$/.test(valeur) ? 'detaille' : null;
    const fait: FaitMemoireKami | null = ville ? { categorie: 'professionnel', cle: 'ville-recherche', valeur: ville.ville }
      : contrat ? { categorie: 'professionnel', cle: 'contrat-recherche', valeur: contrat }
      : style ? { categorie: 'preference', cle: 'style-dialogue', valeur: style } : null;
    return fait && texte.length <= 160 ? { type: 'proposer', fait, extrait: texte } : { type: 'preciser' };
  }
  if (/^(?:oublie|efface|supprime) (?:ma ville|mon contrat|mon style|mes preferences|mes souvenirs|mon carnet|tout mon carnet)\b/.test(n))
    return { type: 'oublier', cle: cleDemandee(n) };
  if (/^(?:que sais tu de moi|(?:qu est ce que|que) (?:tu as retenu|as tu retenu)|(?:tu te souviens|te souviens tu) de |(?:quelle? (?:est|sont)|quelles sont|rappelle moi|montre moi|lis) (?:ma ville|mon contrat|mes preferences|mon carnet|mes souvenirs)|mes preferences$)/.test(n))
    return { type: 'consulter', cle: cleDemandee(n) };
  const marqueur = /\b(?:avec|selon|en utilisant) (?:mes preferences|mon carnet)\b/;
  if (marqueur.test(n)) return { type: 'chercher', recherche: n.replace(marqueur, '').trim() };
  return null;
}

/** Complète uniquement les axes absents. Les critères saisis, même négatifs, restent prioritaires. */
export function appliquerCarnet(demande: Demande, souvenirs: readonly SouvenirKami[]) {
  const criteres = [...demande.criteres];
  const utilises: SouvenirKami[] = [];
  for (const s of souvenirs) {
    if (s.fait.categorie === 'relation') continue;
    if (s.fait.cle === 'style-dialogue') { utilises.push(s); continue; }
    const type = s.fait.cle === 'ville-recherche' ? 'lieu' : 'contrat';
    if (criteres.some(c => c.type === type)) continue;
    const critere = comprendre(s.fait.valeur).criteres.find(c => c.type === type && !c.negatif);
    if (critere) { criteres.push(critere); utilises.push(s); }
  }
  return { demande: { ...demande, criteres }, utilises, detail: utilises.some(s => s.fait.cle === 'style-dialogue' && s.fait.valeur === 'detaille') };
}
