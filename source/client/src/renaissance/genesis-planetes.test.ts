import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { planetesGenesis } from './genesis-planetes';

describe('planètes de la Chambre d’Émeraude', () => {
  it('place Kami et Dark Kami, sphères à visage identifiables au toucher', () => {
    const scene = new T.Scene();
    const astres = planetesGenesis(scene);
    expect(astres.map((a) => a.id)).toEqual(['kami', 'dark']);
    expect(astres.map((a) => a.nom)).toEqual(['Planète Kami', 'Dark Kami']);
    for (const astre of astres) {
      expect(Math.hypot(astre.x, astre.z)).toBeGreaterThan(3);
      let pieces = 0;
      astre.node.traverse((o) => {
        pieces++;
        expect(o.userData.planeteGenesis).toBe(astre.id);
      });
      expect(pieces).toBeGreaterThan(15);
    }
    // Les deux planètes sont séparées : approcher l’une ne déclenche pas l’autre.
    expect(Math.hypot(astres[0]!.x - astres[1]!.x, astres[0]!.z - astres[1]!.z)).toBeGreaterThan(6);
  });
});
