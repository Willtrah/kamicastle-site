import { describe, expect, it } from 'vitest';
import { DUREE_ENTREE_EMERAUDE_MS, doitAnimerEntreeEmeraude, projectArchToContainer } from './entree-emeraude';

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

  it('projette l’arche en cover et vise le centre du viewport', () => {
    // Conteneur mobile portrait : l'image source 1600×1000 est recadrée
    // latéralement, l'arche centrale reste au centre horizontal.
    const cible = projectArchToContainer({
      containerWidth: 390,
      containerHeight: 320,
      containerLeft: 0,
      containerTop: 240,
      viewportWidth: 390,
      viewportHeight: 844,
    });
    expect(cible.x).toBeCloseTo(195);
    expect(cible.xPct).toBeCloseTo(50);
    expect(cible.dxEnd).toBeCloseTo(0);
    // L'arche finit exactement au centre vertical du viewport.
    expect(240 + cible.y + cible.dyEnd).toBeCloseTo(422);
    // Conteneur large : recadrage vertical, arche toujours centrée en x.
    const large = projectArchToContainer({
      containerWidth: 1200,
      containerHeight: 400,
      containerLeft: 40,
      containerTop: 100,
      viewportWidth: 1280,
      viewportHeight: 800,
    });
    expect(40 + large.x + large.dxEnd).toBeCloseTo(640);
    expect(100 + large.y + large.dyEnd).toBeCloseTo(400);
  });
});
