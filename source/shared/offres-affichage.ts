import type { Offre, Statut } from './types';

function texteComparable(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
}

function lienAnnonce(value: string): string | null {
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
    const chemin = url.pathname.replace(/\/+$/, '');
    const morceaux = chemin.split('/').filter(Boolean);
    const dernier = morceaux.at(-1) ?? '';
    // Une page d’entreprise ou de recherche commune ne prouve pas qu’il s’agit de la même annonce.
    if (/^(?:careers?|jobs?|offres?|emplois?|vacancies|recruitment|recrutement|apply|search|openings|positions|index(?:\.html)?|home)$/i.test(dernier)
      || (morceaux.length < 2 && !/[-_](?:\d{4,}|[a-f0-9]{10,})(?:\.html)?$/i.test(dernier))) return null;
    for (const parametre of [...url.searchParams.keys()]) {
      if (/^(?:utm_|(?:fbclid|gclid|trackingid|trk)$)/i.test(parametre)) url.searchParams.delete(parametre);
    }
    url.searchParams.sort();
    return url.host.replace(/^www\./i, '') + chemin + url.search;
  } catch {
    return null;
  }
}

function priorite(statut?: Statut): number {
  if (statut === 'postule') return 3;
  if (statut === 'a_regarder') return 2;
  if (statut && statut !== 'nouvelle') return 1;
  return 0;
}

/** Regroupement de présentation : un lien d’annonce commun + le même employeur et le même rôle.
 * Les originaux et leurs identifiants restent disponibles pour les liens et la chambre.
 */
export function regrouperOffresAffichees<T extends Offre>(
  offres: readonly T[], statuts: Readonly<Record<string, Statut>>,
): T[] {
  const parent = offres.map((_, i) => i);
  const premierParCle = new Map<string, number>();
  const racine = (i: number) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  };

  for (const [i, offre] of offres.entries()) {
    if (offre.origine !== 'reelle') continue;
    const employeur = texteComparable(offre.entreprise);
    const titre = texteComparable(offre.titre).replace(/\s+(?:remote|teletravail|homeoffice)$/u, '');
    if (!employeur || employeur === 'entreprise non precisee' || !titre) continue;
    for (const brut of [offre.urlOrigine, ...offre.sources.map(source => source.url)]) {
      const lien = lienAnnonce(brut);
      if (!lien) continue;
      const cle = JSON.stringify([employeur, titre, lien]);
      const autre = premierParCle.get(cle);
      if (autre === undefined) premierParCle.set(cle, i);
      else {
        const a = racine(i), b = racine(autre);
        parent[Math.max(a, b)] = Math.min(a, b);
      }
    }
  }

  const cartes = new Map<number, T>();
  for (const [i, offre] of offres.entries()) {
    const groupe = racine(i);
    const carte = cartes.get(groupe);
    if (!carte || priorite(statuts[offre.id]) > priorite(statuts[carte.id])) cartes.set(groupe, offre);
  }
  return [...cartes.values()];
}
