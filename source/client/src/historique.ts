import { fusionnerOffresActives } from '../../shared/offres';
import type { Offre, OffresFichier } from '../../shared/types';
import { normaliser } from '../../collector/scoring/normaliser';
import { ordrePublication } from './ordre-publication';

export type FicheConservee = Offre & {
  motifArchive?: string;
  fusionneeAvec?: string;
};

/** Une copie ancienne ne peut ni réactiver une archive ni gagner le dédoublonnage.
 * La veille courante et les ajouts manuels conservent leur priorité. */
export function catalogueHorsArchives({
  veille, donnees, imports, prospecteur, quotidien, idsArchives,
}: {
  veille: readonly Offre[] | null;
  donnees: OffresFichier | null;
  imports: readonly Offre[];
  prospecteur: readonly Offre[] | null;
  quotidien: readonly Offre[];
  idsArchives: ReadonlySet<string>;
}) {
  const active = (o: Offre) => !idsArchives.has(o.id);
  const secours = donnees && idsArchives.size
    ? { ...donnees, offres: donnees.offres.filter(active) }
    : donnees;
  const lots = [...(prospecteur ?? []), ...quotidien];
  return fusionnerOffresActives(veille, secours, [...imports, ...lots.filter(active)]);
}

/** Un lien ou un intitulé identique n'invalide pas un ancien identifiant. */
export function conserverParId(...lots: (readonly FicheConservee[])[]) {
  const parId = new Map<string, FicheConservee>();
  for (const lot of lots) {
    for (const offre of lot) {
      if (offre.origine === 'reelle' && !parId.has(offre.id)) parId.set(offre.id, offre);
    }
  }
  return [...parId.values()];
}

/** Hors du catalogue, les variantes restent consultables sous leur propre URL.
 * Les fiches archivées par le serveur ont priorité sur les fichiers de secours. */
export function fichesHorsCatalogue(
  actives: readonly Offre[],
  historique: readonly FicheConservee[],
  brutes: readonly Offre[],
  secours: readonly Offre[],
) {
  const visibles = new Set(actives.map(o => o.id));
  const regroupees = new Set(brutes.map(o => o.id));
  return conserverParId(historique, brutes, secours)
    .filter(o => !visibles.has(o.id))
    .map(o => regroupees.has(o.id) && !o.motifArchive
      ? { ...o, motifArchive: 'Regroupée dans le catalogue' }
      : o)
    .sort(ordrePublication);
}

export function indexHistorique(fiches: readonly FicheConservee[]) {
  return fiches.map(fiche => ({
    fiche,
    texte: normaliser([
      fiche.id, fiche.titre, fiche.entreprise, fiche.lieu.ville, fiche.lieu.pays,
      fiche.motifArchive, fiche.fusionneeAvec, ...fiche.sources.map(s=>s.nom),
    ].join(' ')),
  }));
}
