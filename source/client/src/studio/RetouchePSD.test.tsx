// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import RetouchePSD from './RetouchePSD';
import { SessionPSDProvider } from './SessionPSD';

const etat = vi.hoisted(() => ({ admin: true }));
vi.mock('./Studio', () => ({ useStudio: () => etat }));
afterEach(() => { cleanup(); etat.admin = true; });
it('conserve le même éditeur après réduction et changement de rubrique, puis le retire sur fermeture ou verrouillage', async () => {
  const { container, rerender } = render(<SessionPSDProvider><RetouchePSD /></SessionPSDProvider>);
  expect(container.querySelector('iframe')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir Photopea dans l’atelier' }));
  const frame = screen.getByTitle('Photopea — retouche PSD et calques');
  fireEvent.click(screen.getByRole('button', { name: 'Réduire et garder ouvert' }));
  rerender(<SessionPSDProvider><p>Autre rubrique</p></SessionPSDProvider>);
  expect(container.querySelector('iframe')).toBe(frame);
  fireEvent.click(screen.getByRole('button', { name: 'Reprendre mon PSD' }));
  expect(container.querySelector('iframe')).toBe(frame);
  fireEvent.click(screen.getByRole('button', { name: 'Fermer l’éditeur' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuer à travailler' }));
  expect(container.querySelector('iframe')).toBe(frame);
  fireEvent.click(screen.getByRole('button', { name: 'Fermer l’éditeur' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer l’éditeur maintenant' }));
  await waitFor(() => expect(container.querySelector('iframe')).toBeNull());
  rerender(<SessionPSDProvider><RetouchePSD /></SessionPSDProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir Photopea dans l’atelier' }));
  etat.admin = false;
  rerender(<SessionPSDProvider><p>Chambre verrouillée</p></SessionPSDProvider>);
  expect(container.querySelector('iframe')).toBeNull();
});
