import { expect, it } from 'vitest';
import { Coeur } from './coeur';
import { chercherChemin, sontExtremites } from './parcours';

it('relie le portail à Dark dans le sens enregistré et laisse les deux personnages indépendants', () => {
  expect(chercherChemin('portail', 'dark')).toEqual(['nexus', 'dark']);
  expect(chercherChemin('dark', 'planete')).toBeNull();
  expect(chercherChemin('dark', 'dark')).toEqual([]);
  expect(sontExtremites(['portail', 'description privée'])).toBe(false);
  const coeur = new Coeur();
  const op = coeur.demarrer('chemin', { extremites: ['portail', 'dark'] });
  op.finir('resolution', 2);
  expect(coeur.lire().traces.at(-1)).toMatchObject({ lien: 'chemin', extremites: ['portail', 'dark'], nombre: 2 });
});
