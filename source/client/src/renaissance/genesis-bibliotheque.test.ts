import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type MiniLivre = { id: string; titre: string; resume: string; source: string; usage: string; statut: string; categorie: string };

describe('bibliothèque Genesis', () => {
  it('branche le vrai catalogue sourcé, pas trois livres codés en dur', () => {
    const data = JSON.parse(
      readFileSync(new URL('../../public/data/bibliotheque.json', import.meta.url), 'utf8'),
    ) as { totalCatalogue: number; livres: MiniLivre[] };
    expect(data.totalCatalogue).toBe(730);
    expect(data.livres.length).toBe(431);
    expect(data.livres.filter((l) => l.categorie === 'Skills curatés')).toHaveLength(12);
    for (const livre of data.livres) {
      expect(livre.titre.length).toBeGreaterThan(2);
      expect(livre.resume.length).toBeGreaterThan(10);
      expect(livre.source).toMatch(/catalogue\.csv|BIBLIOTHEQUE_SKILLS\.md|^https:\/\/www\.instagram\.com\/reel\//);
      expect(livre.usage.length).toBeGreaterThan(5);
      expect(livre.statut.length).toBeGreaterThan(5);
    }
    expect(new Set(data.livres.map((l) => l.id)).size).toBe(data.livres.length);
  });
});
