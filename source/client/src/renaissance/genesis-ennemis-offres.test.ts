import { describe, expect, it } from 'vitest';
import { bouleKi, ennemisActifs, fabriquerEnnemis, lirePosition, sauverPosition } from './genesis-ennemis-offres';
import type { OffreAnalysee } from '../../../shared/types';

const offre = (id: string, titre: string, entreprise: string, origine: 'reelle' | 'exemple' = 'reelle') =>
  ({ id, titre, entreprise, origine }) as unknown as OffreAnalysee;

describe('ennemis-offres', () => {
  it('désactivés par défaut, jamais forcés', () => {
    expect(ennemisActifs(null)).toBe(false);
    expect(ennemisActifs({ getItem: () => null })).toBe(false);
    expect(ennemisActifs({ getItem: () => '1' })).toBe(true);
  });
  it('titre mystérieux sans entreprise', () => {
    const [e] = fabriquerEnnemis([offre('a', 'Dessinatrice layout — Studio Secret', 'Studio Secret')]);
    expect(e!.titreMystere).not.toContain('Studio Secret');
    expect(e!.energie).toBe(100);
    expect(e!.exemple).toBe(false);
  });
  it('exemples marqués si aucune offre réelle', () => {
    const [e] = fabriquerEnnemis([offre('b', '[EXEMPLE] Animatrice', 'X', 'exemple')]);
    expect(e!.exemple).toBe(true);
  });
  it('boule de ki entame la jauge sans passer sous zéro', () => {
    const [e] = fabriquerEnnemis([offre('a', 'Poste', 'Y')]);
    expect(e!.type).toBe('kami');
    expect(bouleKi(e!).energie).toBe(49); // lumière : effet renforcé
    expect(bouleKi({ ...e!, energie: 10 }).energie).toBe(0);
  });
  it('Dark Kami Mahoraga : roue tourne, adaptation, résistance croissante', () => {
    const [, dark] = fabriquerEnnemis([offre('a', 'Poste', 'Y'), offre('b', 'Poste 2', 'Z')]);
    expect(dark!.type).toBe('dark-kami');
    const coup1 = bouleKi(dark!);
    expect(coup1.adaptations).toBe(1);
    expect(coup1.energie).toBe(66);
    const coup2 = bouleKi(coup1);
    expect(coup2.adaptations).toBe(2);
    expect(coup1.energie - coup2.energie).toBeLessThan(34);
  });
  it('position sauvegardée relue, corrompue rejetée', () => {
    const mem = new Map<string, string>();
    const stockage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
    sauverPosition(stockage, { x: 1, y: 2, z: 3, rotationY: .5 });
    expect(lirePosition(stockage)).toEqual({ x: 1, y: 2, z: 3, rotationY: .5 });
    mem.set('kami.chambre.position-avant-annonce', '{"x":"a"}');
    expect(lirePosition(stockage)).toBeNull();
  });
});
