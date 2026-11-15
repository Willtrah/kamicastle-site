// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { IndicateursBureau } from './IndicateursBureau';

afterEach(cleanup);

describe('IndicateursBureau', () => {
  it('affiche quatre indicateurs réels, dont une case France cliquable', () => {
    render(<IndicateursBureau total={196} enFrance={53} nouvelles={3} selection={1} />);
    const liste = screen.getByRole('list', { name: 'Indicateurs du jour' });
    const items = liste.querySelectorAll('li');
    expect(items).toHaveLength(4);
    expect(items[0]!.textContent).toContain('196');
    expect(items[0]!.textContent).toContain('Annonces disponibles');
    expect(items[0]!.textContent).not.toContain('53 en France');
    expect(items[1]!.textContent).toContain('Nouvelles');
    expect(items[1]!.textContent).toContain('depuis ta dernière visite');
    expect(items[2]!.textContent).toContain('annonce gardée');
    expect(items[3]!.textContent).toContain('53');
    expect(items[3]!.textContent).toContain('France');
    expect(screen.getByRole('link', { name: 'Voir les 53 offres en France' }).getAttribute('href')).toBe('#offres/france');
  });

  it('première visite : ne prétend pas comparer avec une visite précédente', () => {
    render(<IndicateursBureau total={96} enFrance={24} nouvelles={96} selection={0} premiereVisite />);
    const items = screen.getByRole('list', { name: 'Indicateurs du jour' }).querySelectorAll('li');
    expect(items[1]!.textContent).toContain('Nouvelles disponibles');
    expect(items[1]!.textContent).toContain('première visite');
    expect(items[1]!.textContent).not.toContain('dernière visite');
  });
});
