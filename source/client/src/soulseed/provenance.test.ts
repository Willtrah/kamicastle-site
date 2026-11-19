import { expect, it } from 'vitest';
import { Coeur, lectureDuFiltre } from './coeur';

it('remonte au lot effectivement filtré malgré une relecture et respecte l’effacement', () => {
  const coeur = new Coeur();
  function lire() {
    const lot: unknown[] = [];
    const op = coeur.demarrer('offres');
    op.finir('resolution', 0);
    coeur.associerLecture(lot, op.id);
    return { lot, id: op.id };
  }
  const utilise = lire();
  const relu = lire();
  function filtrer(lot: unknown[]) {
    coeur.demarrer('filtre').finir('resolution', 0, undefined, undefined, { catalogue: 'fichier', fiches: lot });
    return coeur.lire().traces.at(-1)!;
  }
  const trace = filtrer(utilise.lot);
  expect(lectureDuFiltre(coeur.lire(), trace)?.op).toBe(utilise.id);
  expect(trace.lecture).not.toBe(relu.id);
  coeur.effacer();
  expect(filtrer(utilise.lot).lecture).toBeUndefined();
});
