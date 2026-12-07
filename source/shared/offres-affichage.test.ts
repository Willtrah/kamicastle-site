import { describe, expect, it } from 'vitest';
import type { Offre } from './types';
import { regrouperOffresAffichees } from './offres-affichage';

const make = (id: string, urlOrigine: string, extra: Partial<Offre> = {}): Offre => ({
  id, urlOrigine, origine: 'reelle', titre: 'Senior 2D Animator (remote)', entreprise: 'Studio Exemple',
  sources: [], ...extra,
} as Offre);
const source = (url: string) => ({ url, sourceId: 'exemple', nom: 'Exemple', vuLe: '2026-12-07' });

describe('regroupement du catalogue affiché', () => {
  it('relie les annonces qui partagent un lien précis, y compris via deux liens secondaires', () => {
    const a = make('a', 'https://exemple.test/jobs/123?utm_source=x');
    const b = make('b', 'https://autre.test/jobs/456', { sources: [source('https://www.exemple.test/jobs/123/'), source('https://media.test/jobs/789')] });
    const c = make('c', 'https://distant.test/jobs/01', { titre: 'Senior 2D Animator', sources: [source('https://media.test/jobs/789')] });
    expect(regrouperOffresAffichees([a, b, c], {})).toEqual([a]);
  });

  it('préfère la fiche déjà suivie, sans modifier la liste ni les anciens IDs', () => {
    const a = make('a', 'https://exemple.test/jobs/123');
    const b = make('b', 'https://exemple.test/jobs/123?utm_source=y');
    const entree = Object.freeze([Object.freeze(a), Object.freeze(b)]);
    expect(regrouperOffresAffichees(entree, { b: 'postule', a: 'a_regarder' })).toEqual([b]);
    expect(entree.map(o => o.id)).toEqual(['a', 'b']);
  });

  it('ne rapproche pas les offres sans lien commun, les pages génériques ou des postes différents', () => {
    const a = make('a', 'https://exemple.test/jobs/123?id=1', { sources: [source('https://exemple.test/fr/careers')] });
    const b = make('b', 'https://exemple.test/jobs/123?id=2', { sources: [source('https://exemple.test/fr/careers')] });
    const c = make('c', 'https://exemple.test/jobs/123?id=1', { titre: 'Character Designer' });
    const d = make('d', 'https://exemple.test/jobs/123?id=1', { entreprise: 'Autre studio' });
    const e = make('e', 'https://exemple.test/jobs/123?id=1', { origine: 'exemple' });
    expect(regrouperOffresAffichees([a, b, c, d, e], {})).toEqual([a, b, c, d, e]);
  });
});
