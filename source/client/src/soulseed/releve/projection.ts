import type { Fiche } from './protocole';

type Entree = { nom: string; famille: string; fonction: string; source: string; manquante?: true };
type Relation = { de: string; vers: string; nom: string; source: string };
export function fichesRegistre(entites: Record<string, Entree>, liens: Record<string, Relation>): Fiche[] {
  return [
    ...Object.entries(entites).map(([id, e]) => ({ cle: 'entite:' + id, champs: [e.nom, e.famille, e.fonction, e.source, e.manquante ? 'absente' : 'définie'] })),
    ...Object.entries(liens).map(([id, l]) => ({ cle: 'lien:' + id, champs: [l.nom, l.de, l.vers, l.source] })),
  ];
}
