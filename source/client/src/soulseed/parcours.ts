import { ENTITES, LIENS, ROUTES, type Entite, type Lien } from './registre';

export type Extremites = readonly [Entite, Entite];

export function sontExtremites(valeur: unknown): valeur is Extremites {
  return Array.isArray(valeur) && valeur.length === 2 &&
    valeur.every(id => typeof id === 'string' && Object.hasOwn(ENTITES, id));
}

/** Chemin orienté le plus court. Une entrée sans fiche ne peut pas attester un passage. */
export function chercherChemin(de: Entite, vers: Entite): Lien[] | null {
  if (ENTITES[de].manquante || ENTITES[vers].manquante) return null;
  if (de === vers) return [];
  const visites = new Set<Entite>([de]);
  const file: { entite: Entite; liens: Lien[] }[] = [{ entite: de, liens: [] }];
  for (const noeud of file) {
    for (const id of ROUTES) {
      const lien = LIENS[id];
      if (lien.de !== noeud.entite || visites.has(lien.vers) || ENTITES[lien.vers].manquante) continue;
      const liens = [...noeud.liens, id];
      if (lien.vers === vers) return liens;
      visites.add(lien.vers);
      file.push({ entite: lien.vers, liens });
    }
  }
  return null;
}
