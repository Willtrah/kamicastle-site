import { describe, expect, it } from 'vitest';
import {
  avancerAdaptation, angleRoueMahoraga, epreuveMahoraga, etatAdaptationInitial,
  humeurAdaptee, lireAdaptationMahoraga, niveauAdaptation, phraseAdaptation,
} from './mahoraga-dark-kami';

const fauxStockage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
};

describe('roue Mahoraga de Dark Kami', () => {
  it('tourne d’un cran par épreuve, sans muter l’état précédent', () => {
    const a = etatAdaptationInitial();
    const b = avancerAdaptation(a, 'echec');
    expect(a.cran).toBe(0);
    expect(b.cran).toBe(1);
    expect(b.epreuves.echec).toBe(1);
    expect(b.derniereEpreuve).toBe('echec');
  });

  it('persiste et se relit, état corrompu réparé', () => {
    const s = fauxStockage();
    epreuveMahoraga('interaction', s);
    epreuveMahoraga('compliment', s);
    const relu = lireAdaptationMahoraga(s);
    expect(relu.cran).toBe(2);
    expect(relu.epreuves.compliment).toBe(1);
    s.setItem('kami.dark.mahoraga.v1', '{cassé');
    expect(lireAdaptationMahoraga(s).cran).toBe(0);
  });

  it('niveau et angle suivent les crans', () => {
    let e = etatAdaptationInitial();
    for (let i = 0; i < 8; i++) e = avancerAdaptation(e, 'interaction');
    expect(niveauAdaptation(e)).toBe(1);
    expect(angleRoueMahoraga(e)).toBe(0);
    e = avancerAdaptation(e, 'interaction');
    expect(angleRoueMahoraga(e)).toBeCloseTo(Math.PI / 4);
  });

  it('phrase seulement aux tours complets et épreuves marquantes', () => {
    let e = avancerAdaptation(etatAdaptationInitial(), 'interaction');
    expect(phraseAdaptation(e)).toBeNull();
    e = avancerAdaptation(e, 'recherche-vide');
    expect(phraseAdaptation(e)).toContain('roue');
    for (let i = 0; i < 6; i++) e = avancerAdaptation(e, 'interaction');
    expect(e.cran).toBe(8);
    expect(phraseAdaptation(e)).toContain('roue');
  });

  it('humeur s’adoucit avec les tours, sans effacer les autres', () => {
    let e = etatAdaptationInitial();
    expect(humeurAdaptee('vexe', e)).toBe('vexe');
    for (let i = 0; i < 8; i++) e = avancerAdaptation(e, 'interaction');
    expect(humeurAdaptee('vexe', e)).toBe('douce');
    for (let i = 0; i < 16; i++) e = avancerAdaptation(e, 'interaction');
    expect(humeurAdaptee('jauge', e)).toBe('clin');
    expect(humeurAdaptee('rose', e)).toBe('rose');
  });
});
