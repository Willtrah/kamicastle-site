import { describe, expect, it } from 'vitest';
import { evaluerLogistique, trierLogistique } from './logistique';

describe('classement logistique', () => {
  it('priorise une préparation de commandes à Annemasse', () => {
    const pertinent = { titre: 'Préparateur de commandes CACES 1B', ville: 'Annemasse', url: 'https://example.org/1' };
    const autre = { titre: 'Développeur', ville: 'Paris', url: 'https://example.org/2' };
    expect(trierLogistique([autre, pertinent])[0]).toEqual(pertinent);
  });
  it('signale une qualification supplémentaire au lieu de prétendre à une compatibilité', () => {
    const offre = { titre: 'Préparateur de commandes', description: 'CACES 1B et CACES 5 exigés', ville: 'Genève', url: 'https://example.org/3' };
    expect(evaluerLogistique(offre).verificationRequise).toBe(true);
  });
  it('ne modifie pas la liste originale', () => {
    const offres = [{ titre: 'Magasinier', url: 'https://example.org/1' }, { titre: 'Autre', url: 'https://example.org/2' }];
    trierLogistique(offres);
    expect(offres[0].titre).toBe('Magasinier');
  });
});
