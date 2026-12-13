import { typo } from '../texte-fr';
import prises from './repliques-dark.json';

export type CleVoixDarkKami = keyof typeof prises;
export const FICHIERS_VOIX_DARK = Object.keys(prises) as CleVoixDarkKami[];

/** Une seule partition pour le mixage, les bulles et la relecture. */
export function texteDark(cle: CleVoixDarkKami): string {
  const ligne = prises[cle];
  return typo('suite' in ligne ? `${ligne.texte} ${ligne.suite.texte}` : ligne.texte);
}

const normaliser = (s: string) => s.trim().replace(/\s+/gu, ' ').replaceAll("'", '’');
const parTexte = new Map(FICHIERS_VOIX_DARK.map(cle => [normaliser(texteDark(cle)), cle]));

/** Seule la réplique complète, éventuellement suivie d'un paragraphe de détails, est éligible. */
export function priseDark(texte: string) {
  const [ligne, ...suite] = texte.split('\n');
  const cle = parTexte.get(normaliser(ligne ?? ''));
  return cle && { cle, partielle: suite.some(s => s.trim() !== '') };
}

export function avecDetailsDark(cle: CleVoixDarkKami, details: string): string {
  return `${texteDark(cle)}\n${details}`;
}
