import { describe, expect, it } from 'vitest';
import { DUREE_ENTREE_EMERAUDE_MS, doitAnimerEntreeEmeraude } from './entree-emeraude';

describe('entrée Chambre d’Émeraude', () => {
  it('anime le passage dans le tableau en un peu plus d’une seconde', () => {
    expect(DUREE_ENTREE_EMERAUDE_MS).toBeGreaterThan(900);
    expect(DUREE_ENTREE_EMERAUDE_MS).toBeLessThan(1500);
    expect(doitAnimerEntreeEmeraude({ pause: false, mouvementReduit: false, modificateur: false })).toBe(true);
  });

  it('entre directement sans animation si le mouvement est réduit, en pause ou avec un modificateur', () => {
    expect(doitAnimerEntreeEmeraude({ pause: false, mouvementReduit: true, modificateur: false })).toBe(false);
    expect(doitAnimerEntreeEmeraude({ pause: true, mouvementReduit: false, modificateur: false })).toBe(false);
    expect(doitAnimerEntreeEmeraude({ pause: false, mouvementReduit: false, modificateur: true })).toBe(false);
  });
});
