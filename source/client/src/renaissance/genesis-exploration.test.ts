import { describe, expect, it } from 'vitest';
import {
  ajouterEclat,
  anneauxGenesis,
  batimentsGenesis,
  boostApresAnneau,
  boostDecroissant,
  lireProgression,
  multiplicateurBoost,
  traverseAnneau,
} from './genesis-exploration';

describe('quartier Genesis', () => {
  it('propose beaucoup de bâtiments fonctionnels distincts', () => {
    expect(batimentsGenesis.length).toBeGreaterThanOrEqual(9);
    expect(new Set(batimentsGenesis.map((b) => b.id)).size).toBe(batimentsGenesis.length);
    expect(batimentsGenesis.every((b) => b.action && b.detail)).toBe(true);
  });
  it('détecte seulement la traversée du centre d’un anneau', () => {
    const a = anneauxGenesis[0]!;
    const avant = { x: a.x - a.nx * 0.5, y: a.y, z: a.z - a.nz * 0.5 };
    const centre = { x: a.x + a.nx * 0.5, y: a.y, z: a.z + a.nz * 0.5 };
    const cote = { x: centre.x, y: a.y + a.rayon + 0.4, z: centre.z };
    expect(traverseAnneau(avant, centre, a)).toBe(true);
    expect(traverseAnneau({ ...avant, y: cote.y }, cote, a)).toBe(false);
  });
  it('cumule les boosts, les plafonne et les laisse décroître', () => {
    expect(boostApresAnneau(0)).toBe(1);
    expect(boostApresAnneau(4)).toBe(5);
    expect(boostApresAnneau(5)).toBe(5);
    expect(multiplicateurBoost(3)).toBeGreaterThan(multiplicateurBoost(2));
    expect(boostDecroissant(4, 3.9)).toBe(4);
    expect(boostDecroissant(4, 4)).toBe(3);
    expect(boostDecroissant(2, 99)).toBe(0);
  });
  it('garde une progression locale sûre et sans doublon', () => {
    expect(lireProgression('cassé')).toEqual({ eclats: [], aura: 0 });
    const p = ajouterEclat(lireProgression('{"eclats":["fontaine","inconnu"],"aura":7}'), 'fontaine');
    expect(p).toEqual({ eclats: ['fontaine'], aura: 3 });
    expect(ajouterEclat(p, 'ciel').eclats).toEqual(['fontaine', 'ciel']);
  });
});
