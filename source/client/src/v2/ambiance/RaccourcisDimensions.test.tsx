// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { RaccourcisDimensions } from './RaccourcisDimensions';

afterEach(cleanup);

describe('RaccourcisDimensions', () => {
  it('propose un bouton isolé par dimension, dans l’ordre du portail, avec des verbes d’action', () => {
    render(<RaccourcisDimensions ambiance="sakura" onAmbiance={vi.fn()} />);
    const groupe = screen.getByRole('group', { name: 'Changer de dimension en un clic' });
    const noms = within(groupe).getAllByRole('button').map(b => b.getAttribute('aria-label'));
    expect(noms).toEqual(['Retour aux étoiles filantes', 'Ouvrir le Nexus', 'Glacer le site', 'Sakura, dimension actuelle', 'Invoquer Dark Kami', 'Passer au Bureau']);
    expect(groupe.querySelector('[role="menu"], [aria-haspopup], [aria-expanded]')).toBeNull();
  });

  it('marque la dimension actuelle autrement que par la couleur : état et nom affiché', () => {
    render(<RaccourcisDimensions ambiance="nuit" onAmbiance={vi.fn()} />);
    const actuelle = screen.getByRole('button', { name: 'Étoiles filantes, dimension actuelle' });
    expect(actuelle.getAttribute('aria-current')).toBe('true');
    expect(actuelle.textContent).toContain('Étoiles filantes');
    expect(screen.getAllByRole('button').filter(b => b.hasAttribute('aria-current'))).toHaveLength(1);
  });

  it('un clic entre directement dans la dimension, sans menu', () => {
    const onAmbiance = vi.fn();
    render(<RaccourcisDimensions ambiance="sakura" onAmbiance={onAmbiance} />);
    fireEvent.click(screen.getByRole('button', { name: 'Glacer le site' }));
    expect(onAmbiance).toHaveBeenCalledExactlyOnceWith('glace');
  });

  it('la dimension déjà active ne rejoue rien', () => {
    const onAmbiance = vi.fn();
    render(<RaccourcisDimensions ambiance="glace" onAmbiance={onAmbiance} />);
    fireEvent.click(screen.getByRole('button', { name: 'Glace, dimension actuelle' }));
    expect(onAmbiance).not.toHaveBeenCalled();
  });
});
