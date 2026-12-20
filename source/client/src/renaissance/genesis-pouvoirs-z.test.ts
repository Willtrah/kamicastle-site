import { describe, expect, it } from 'vitest';
import {
  destructiblesGenesis,
  kiApresZ,
  peutDetruireZ,
  RAPPORT_SURFACE_MAP,
  reactionKamiApresDestructions,
  segmentTraverseDestructible,
  vitesseCibleZ,
} from './genesis-pouvoirs-z';

describe('Chambre immense et pouvoirs Z', () => {
  it('multiplie la surface jouable par plus de vingt', () => {
    expect(RAPPORT_SURFACE_MAP).toBeGreaterThan(20);
    expect(RAPPORT_SURFACE_MAP).toBeLessThan(30);
  });

  it('répartit les destructibles loin du centre', () => {
    expect(destructiblesGenesis).toHaveLength(10);
    for (const cible of destructiblesGenesis) {
      expect(Math.hypot(cible.x, cible.z)).toBeGreaterThan(20);
    }
  });

  it('casse seulement en boost au-dessus du seuil', () => {
    expect(peutDetruireZ(true, 34)).toBe(true);
    expect(peutDetruireZ(true, 13)).toBe(false);
    expect(peutDetruireZ(false, 34)).toBe(false);
  });

  it('détecte la traversée rapide sans rater la cible', () => {
    const cible = destructiblesGenesis[0]!;
    expect(segmentTraverseDestructible(
      { x: cible.x - 8, y: cible.y, z: cible.z },
      { x: cible.x + 8, y: cible.y, z: cible.z },
      cible,
    )).toBe(true);
    expect(segmentTraverseDestructible(
      { x: cible.x - 8, y: cible.y + 8, z: cible.z },
      { x: cible.x + 8, y: cible.y + 8, z: cible.z },
      cible,
    )).toBe(false);
  });

  it('consomme puis régénère le ki et déclenche Kami après trois destructions', () => {
    expect(kiApresZ(100, true, 1, 0)).toBe(82);
    expect(kiApresZ(82, false, 1, 0)).toBe(95);
    expect(vitesseCibleZ(true, 0)).toBe(13);
    expect(reactionKamiApresDestructions(3)).toBe(false);
    expect(reactionKamiApresDestructions(4)).toBe(true);
  });
});
