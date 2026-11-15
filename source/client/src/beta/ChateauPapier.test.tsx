// @vitest-environment jsdom
import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { ChateauPapier } from './ChateauPapier';
import type { Porte } from './chateau3d/types';

const PORTES: Porte[] = [
  { id: 'vigie', nom: 'La vigie', detail: 'Offres' },
  { id: 'atelier', nom: 'L’atelier', detail: 'Table' },
  { id: 'mur', nom: 'Le mur', detail: 'Œuvres' },
  { id: 'observatoire', nom: 'L’observatoire', detail: 'Scènes' },
  { id: 'chambre', nom: 'La chambre', detail: 'Privée' },
  { id: 'pont', nom: 'Le pont-levis', detail: 'Original' },
];

describe('ChateauPapier', () => {
  afterEach(cleanup);

  it('dessine les six portes, sans styles en ligne, décoratif pour les lecteurs d’écran', () => {
    const { container } = render(<ChateauPapier portes={PORTES} active={null} onActive={() => {}} onOuvrir={() => {}}/>);
    expect(container.querySelectorAll('.cp-porte')).toHaveLength(6);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('[style]')).toBeNull();
  });

  it('signale la porte survolée, allume la porte active et l’ouvre au clic', () => {
    const onActive = vi.fn();
    const onOuvrir = vi.fn();
    const { container } = render(<ChateauPapier portes={PORTES} active="mur" onActive={onActive} onOuvrir={onOuvrir}/>);
    expect(container.querySelector('.chateau-papier')?.getAttribute('data-porte')).toBe('mur');
    expect(container.querySelector('.cp-porte.est-active')?.getAttribute('data-id')).toBe('mur');
    const vigie = container.querySelector('.cp-porte[data-id="vigie"]')!;
    fireEvent.pointerEnter(vigie);
    expect(onActive).toHaveBeenCalledWith('vigie');
    fireEvent.click(vigie);
    expect(onOuvrir).toHaveBeenCalledWith('vigie');
  });
});
