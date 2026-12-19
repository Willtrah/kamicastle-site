import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { joannaGenesis } from './genesis-joanna';

describe('avatar Joanna Genesis', () => {
  it('garde des proportions adultes lisibles et les signatures de la charte', () => {
    const scene = new T.Scene();
    const { node } = joannaGenesis(scene);
    node.updateWorldMatrix(true, true);
    const total = new T.Box3().setFromObject(node);
    const taille = total.getSize(new T.Vector3());
    const tete = node.getObjectByName('Tête Joanna')!;
    const boiteTete = new T.Box3().setFromObject(tete);
    const tailleTete = boiteTete.getSize(new T.Vector3());
    expect(taille.y).toBeGreaterThan(1.85);
    expect(tailleTete.x / taille.y).toBeLessThan(0.36);
    expect(tailleTete.y / taille.y).toBeLessThan(0.45);
    let pieces = 0;
    node.traverse((o) => { if (o instanceof T.Mesh) pieces++; });
    expect(pieces).toBeGreaterThan(12);
  });
});
