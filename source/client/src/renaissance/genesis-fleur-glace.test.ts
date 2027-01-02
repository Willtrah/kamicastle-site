import { expect, it } from 'vitest';
import * as T from 'three';
import { fleurDeGlace } from './genesis-fleur-glace';
import { liberer } from './genesis-formes';

it('réserve la floraison à la fontaine de Glace après la victoire et réutilise le même cristal', () => {
  const fontaine = new T.Group();
  const fleurir = fleurDeGlace(fontaine, 2.494);
  fleurir('Glace', false, 1, false);
  for (const saison of ['Jade', 'Sakura', 'Nexus'] as const) fleurir(saison, true, 1, false);
  expect(fontaine.children).toHaveLength(0);

  fleurir('Glace', true, .01, false);
  const fleur = fontaine.getObjectByName('Fleur de givre') as T.InstancedMesh;
  expect(fleur.visible).toBe(true);
  expect(fleur.position.y).toBeCloseTo(2.494);
  const pointe = () => {
    const m = new T.Matrix4();
    fleur.getMatrixAt(0, m);
    return new T.Vector3(0, 1, .12).applyMatrix4(m);
  };
  expect(pointe().z).toBeLessThan(.2);
  for (let i = 0; i < 150; i++) fleurir('Glace', true, 1 / 60, false);
  expect(pointe().z).toBeGreaterThan(2);
  const ouverte = fleur.instanceMatrix.array.slice();
  const version = fleur.instanceMatrix.version;
  fleurir('Glace', true, .1, false);
  expect(fleur.instanceMatrix.version).toBe(version);

  fleurir('Jade', true, .1, false);
  expect(fleur.visible).toBe(false);
  fleurir('Glace', true, 0, true);
  expect(fleur.visible).toBe(true);
  expect(fontaine.children).toHaveLength(1);
  expect(fleur.instanceMatrix.array).toEqual(ouverte);
  fleurir('Glace', false, .1, true);
  expect(fleur.visible).toBe(false);
  liberer(fontaine);
});
