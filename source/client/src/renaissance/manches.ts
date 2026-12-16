import {
  LIBELLE_CONTRAT,
  LIBELLE_SPECIALITE,
  LIBELLE_TELETRAVAIL,
  type OffreAnalysee,
  type CritereCle,
} from '../../../shared/types';
import { formaterSalaire, salaireDeOffre } from '../../../shared/salaires';

export type Camp = 0 | 1;
type Manche = {
  titre: string;
  textes: [string, string];
  valeurs: [number | null, number | null];
  point: Camp | null;
  motif: string;
};

function lireScore(o: OffreAnalysee, cle: CritereCle) {
  const c = o.analyse.criteres.find((v) => v.cle === cle);
  return c && c.max > 0 ? c.points / c.max : null;
}

function manche(titre: string, textes: [string, string], valeurs: Manche['valeurs'], motif: string): Manche {
  const [a, b] = valeurs;
  const point = a === null || b === null || a === b ? null : a > b ? 0 : 1;
  return { titre, textes, valeurs, point, motif };
}

/** Les chiffres du duel ne modifient jamais l'analyse de l'offre. Un critère incomplet reste neutre. */
export function confronter(a: OffreAnalysee, b: OffreAnalysee): Manche[] {
  const salA = salaireDeOffre(a),
    salB = salaireDeOffre(b);
  const known = a.contrat !== 'Inconnu' && b.contrat !== 'Inconnu';
  const base = (o: OffreAnalysee) => lireScore(o, 'contrat_niveau');
  const lieu = (o: OffreAnalysee) =>
    ([o.lieu.ville, o.lieu.pays || o.lieu.codePays].filter(Boolean).join(', ') || 'Lieu non précisé') +
    '\n' +
    LIBELLE_TELETRAVAIL[o.teletravail];
  const noteLieu = (o: OffreAnalysee) =>
    o.lieu.codePays || o.teletravail === 'total' ? lireScore(o, 'lieu') : null;
  const conditions = (o: OffreAnalysee) => {
    const sal = salaireDeOffre(o);
    return LIBELLE_CONTRAT[o.contrat] + '\n' + (sal ? formaterSalaire(sal) : 'Salaire non précisé');
  };
  const metier = (o: OffreAnalysee) =>
    o.analyse.specialites.map((s) => LIBELLE_SPECIALITE[s]).join(' · ') || 'Aucune détectée';
  const jour = (o: OffreAnalysee) => {
    if (!o.datePublication) return null;
    const d = new Date(o.datePublication);
    return Number.isNaN(d.getTime()) ? null : d.setHours(0, 0, 0, 0);
  };
  const publication = (o: OffreAnalysee) => {
    const d = jour(o);
    return d === null
      ? 'Date non précisée'
      : new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  let contrat: Manche['valeurs'] = known ? [base(a), base(b)] : [null, null];
  let motif = 'Compatibilité du contrat et du niveau avec le profil.';
  // Ne départager que des rémunérations explicitement comparables. Pas de conversion, ni de plafond pris comme salaire garanti.
  if (
    known &&
    a.contrat === b.contrat &&
    contrat[0] !== null &&
    contrat[0] === contrat[1] &&
    salA &&
    salB &&
    salA.devise === salB.devise &&
    salA.periode === salB.periode &&
    salA.brut !== null &&
    salA.brut === salB.brut &&
    salA.borne !== 'max' &&
    salB.borne !== 'max' &&
    !salA.plusieurs &&
    !salB.plusieurs
  ) {
    contrat = [salA.min, salB.min];
    motif = 'À contrat et note identiques, départage au minimum salarial publié sur la même base.';
  }
  return [
    manche(
      'Profil',
      [a.analyse.score + ' %', b.analyse.score + ' %'],
      [a.analyse.score, b.analyse.score],
      'Score global de correspondance.',
    ),
    manche(
      'Lieu et rythme',
      [lieu(a), lieu(b)],
      [noteLieu(a), noteLieu(b)],
      'Critère lieu et télétravail du profil.',
    ),
    manche('Contrat et salaire', [conditions(a), conditions(b)], contrat, motif),
    manche(
      'Spécialités',
      [metier(a), metier(b)],
      [lireScore(a, 'specialite'), lireScore(b, 'specialite')],
      'Critère spécialité et intitulé du profil.',
    ),
    manche(
      'Publication',
      [publication(a), publication(b)],
      [jour(a), jour(b)],
      'Date de publication la plus récente.',
    ),
  ];
}

export function bilan(manches: Manche[], tour: number) {
  const points: [number, number] = [0, 0];
  for (const { point } of manches.slice(0, tour)) if (point !== null) points[point]++;
  const vainqueur: Camp | null = points[0] === points[1] ? null : points[0] > points[1] ? 0 : 1;
  return { points, vainqueur };
}
