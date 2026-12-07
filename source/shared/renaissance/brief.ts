import { z } from 'zod';

/** Identité technique conservée telle quelle, y compris pour le retour à l'offre. */
export const identifiantFil = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/);

// Les libellés sont rédigés pour l'exercice. Un rapport 3/4 est courant en posing.
// Les coordonnées, liens, chemins, fichiers et paragraphes importés n'ont pas leur place ici.
function libelle(max: number) {
  return z.string().min(1).max(max).refine(texte => {
    const normalise = texte.normalize('NFKC').replace(/\b\d{1,2}\/\d{1,2}\b/g, '');
    return texte === texte.trim()
      && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}@/\\<>]/u.test(normalise)
      && !/\b(?:mailto|tel|file|https?|data|blob):/i.test(normalise)
      && !/[\p{L}\d_-]\.[\p{L}]{2,}\b/u.test(normalise)
      && !/(?:\+?\d[\s().-]*){8,}\d/.test(normalise);
  }, 'Libellé pédagogique court requis');
}

const etape = z.strictObject({ id: identifiantFil, libelle: libelle(240) }).readonly();
const date = z.iso.date();
const provenance = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('offre'), date }),
  z.strictObject({ type: z.literal('preset-pedagogique'), date, presetVersion: z.int().positive() }),
  z.strictObject({ type: z.literal('deduction'), date }),
  z.strictObject({ type: z.literal('source-verifiee'), date, sourceRef: identifiantFil }),
]).readonly();

export const briefV1Schema = z.strictObject({
  version: z.literal(1),
  id: identifiantFil,
  offreId: identifiantFil,
  titre: libelle(140),
  objectif: libelle(320),
  studio: libelle(100).optional(),
  dureeMinutes: z.int().positive().max(1440).optional(),
  outil: z.enum(['table', 'pose-cle']),
  etapes: z.array(etape).min(1).max(24)
    .refine(items => new Set(items.map(item => item.id)).size === items.length, 'Identifiants d’étape en double')
    .readonly(),
  provenance,
}).readonly();

export type BriefV1 = z.infer<typeof briefV1Schema>;

export function lienOffre(brief: BriefV1): string {
  return '#offre/' + encodeURIComponent(brief.offreId);
}
