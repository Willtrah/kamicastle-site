import { describe, expect, it } from 'vitest';
import {
  BASSE_MEDIEVALE,
  CLE_MUSIQUE_CHAMBRE,
  MELODIE_MEDIEVALE,
  VOLUME_MUSIQUE_CHAMBRE,
  memoriserMusique,
  musiqueActivee,
} from './genesis-musique';

describe('musique médiévale de la Chambre', () => {
  it('reste discrète et boucle sur quatre mesures', () => {
    expect(VOLUME_MUSIQUE_CHAMBRE).toBeLessThanOrEqual(0.05);
    expect(MELODIE_MEDIEVALE).toHaveLength(32);
    expect(BASSE_MEDIEVALE).toHaveLength(4);
    expect(MELODIE_MEDIEVALE.some((note) => note === 0)).toBe(true);
  });

  it('mémorise le choix couper / rallumer sur l’appareil', () => {
    const valeurs = new Map<string, string>();
    const stockage = {
      getItem: (cle: string) => valeurs.get(cle) ?? null,
      setItem: (cle: string, valeur: string) => void valeurs.set(cle, valeur),
    };
    expect(musiqueActivee(stockage)).toBe(true);
    memoriserMusique(stockage, false);
    expect(valeurs.get(CLE_MUSIQUE_CHAMBRE)).toBe('coupee');
    expect(musiqueActivee(stockage)).toBe(false);
    memoriserMusique(stockage, true);
    expect(musiqueActivee(stockage)).toBe(true);
  });
});
