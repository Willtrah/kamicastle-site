import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORTES_FACE, pasVers } from './ChateauOrbite';

const media = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/media/beta/chateau-nuit');
const nom = (i: number) => `${String(i).padStart(2, '0')}.webp`;

describe('château en suites d’images', () => {
  it('a ses 72 vues et ses 34 images de dépliage', () => {
    for (let i = 0; i < 72; i++) expect(existsSync(path.join(media, 'orbite', nom(i))), `orbite ${i}`).toBe(true);
    for (let i = 0; i < 34; i++) expect(existsSync(path.join(media, 'deplie', nom(i))), `dépliage ${i}`).toBe(true);
  });

  it('cale les six portes sur la vue de face, sans chevauchement', () => {
    const ids = Object.keys(PORTES_FACE).sort();
    expect(ids).toEqual(['atelier', 'chambre', 'mur', 'observatoire', 'pont', 'vigie']);
    const pos = Object.values(PORTES_FACE);
    for (const p of pos) { expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(100); }
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
      expect(Math.hypot(pos[i]!.x - pos[j]!.x, pos[i]!.y - pos[j]!.y)).toBeGreaterThan(5);
    }
  });

  it('revient de face par le plus court chemin', () => {
    expect(pasVers(0, 0)).toBe(0);
    expect(pasVers(10, 0)).toBe(-1);
    expect(pasVers(60, 0)).toBe(1);
  });
});
