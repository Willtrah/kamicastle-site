import { z } from 'zod';
import { normaliser } from '../scoring/normaliser';
import { indexOffres } from '../../shared/offres';
import { offreSchema, type Offre } from '../../shared/types';

export const specialites = ['Animation 2D', 'Layout et poses', 'Vidéo mapping'] as const;
export const lotSchema = z.object({
  genereLe: z.iso.datetime(),
  sources: z
    .array(
      z.object({
        nom: z.string().max(80),
        lues: z.number().int().min(0),
        indisponible: z.boolean(),
        voie: z.enum(['navigateur', 'api']).optional(),
      }),
    )
    .max(16),
  moteur: z.enum(['E5', 'lexical']),
  pistes: z
    .array(
      z.object({
        offre: offreSchema.refine(
          (o) =>
            o.origine === 'reelle' &&
            o.id.startsWith('eclaireur-') &&
            /^https:\/\/(?:www\.jobotropo\.com\/jobs\/\d+|job-boards\.greenhouse\.io\/(?:spcareers|nmcareers)\/jobs\/\d+)$/.test(
              o.urlOrigine,
            ),
        ),
        proche: z.enum(specialites),
        annexe: z.boolean(),
      }),
    )
    .max(80),
});
export type Lot = z.infer<typeof lotSchema>;
export type Piste = Lot['pistes'][number];

function studio(o: Offre) {
  return normaliser(o.entreprise)
    .replace(/\b(studios?|productions?|france|paris)\b/g, '')
    .replaceAll(' ', '');
}
// Un même poste peut être publié en français et en anglais sur deux plateformes.
// En cas de doute, classer comme doublon possible plutôt que l'insérer automatiquement.
function famille(o: Offre) {
  const t = normaliser(o.titre);
  if (/\bstoryboard/.test(t)) return 'board';
  if (/\blayout\b|\bposing\b/.test(t)) return 'layout';
  if (/\bfx\b/.test(t)) return 'fx';
  if (/\b2d\b/.test(t) && /\banimat/.test(t)) return 'animation2d';
  if (/designer|design/.test(t) && /personnage|character/.test(t)) return 'chara';
  return '';
}
export function comparer(pistes: Piste[], catalogue: Offre[]) {
  const existe = indexOffres(catalogue);
  const aVoir: Piste[] = [],
    douteuses: Piste[] = [];
  let dejaVues = 0;
  for (const p of pistes) {
    const o = p.offre;
    if (existe(o) || catalogue.some((c) => c.id === o.id) || aVoir.some((q) => q.offre.id === o.id)) {
      dejaVues++;
      continue;
    }
    const s = studio(o),
      f = famille(o);
    const similaire = (c: Offre) => c.origine !== 'exemple' && s && f && studio(c) === s && famille(c) === f;
    if (catalogue.some(similaire) || aVoir.some((q) => similaire(q.offre))) douteuses.push(p);
    else aVoir.push(p);
  }
  return { aVoir, douteuses, dejaVues };
}

/** Offres du Ninja prêtes pour les annonces générales, source visible sur chaque carte. */
export function offresDuLot(lot: Lot): Offre[] {
  return lot.pistes.map(({ offre }) => ({
    ...offre,
    sources: offre.sources.map((source) => ({
      ...source,
      nom: source.nom.startsWith('Agent Ninja · ') ? source.nom : 'Agent Ninja · ' + source.nom,
    })),
  }));
}
