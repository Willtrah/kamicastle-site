import { describe, expect, it } from 'vitest';
import { grandsLivres, livresSources, type MiniLivreSource } from './genesis-concepts';

const catalogue: MiniLivreSource[] = [
  { id: 'a', titre: 'Three.js / React Three Fiber', resume: 'Scènes 3D web', source: 'reel', usage: 'site', statut: 'curaté', categorie: 'Skills curatés', mots: 'three.js webgl' },
  { id: 'b', titre: 'Recette de soupe', resume: 'Manger', source: 'reel', usage: 'cuisine', statut: 'brut', categorie: 'IA & outils', mots: 'soupe' },
  { id: 'c', titre: 'Shader canvas', resume: 'Effets', source: 'reel', usage: 'site', statut: 'brut', categorie: 'Web & interface', mots: 'shader canvas' },
];

describe('grands livres concepts', () => {
  it('propose une vitrine courte et lisible, dont le livre 3D', () => {
    expect(grandsLivres.length).toBeGreaterThanOrEqual(5);
    expect(grandsLivres.length).toBeLessThanOrEqual(8);
    expect(grandsLivres[0]!.titre).toContain('3D');
    expect(grandsLivres.every((l) => l.chapitres.length >= 3 && l.retenir)).toBe(true);
  });
  it('relie chaque concept aux skills sources pertinents', () => {
    const sources = livresSources(grandsLivres[0]!, catalogue);
    expect(sources.map((l) => l.id)).toEqual(['a', 'c']);
  });
});
