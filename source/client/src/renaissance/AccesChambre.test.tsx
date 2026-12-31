// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AccesChambre } from './AccesChambre';

vi.mock('./Genesis', () => ({
  default: ({ surOuverture }: { surOuverture: () => void }) =>
    <button onClick={surOuverture}>Première image</button>,
}));

afterEach(cleanup);

it('conserve le même sceau et le retour au château jusqu’à l’ouverture du monde', async () => {
  render(<AccesChambre offres={[]} />);
  const seuil = screen.getByRole('status');
  expect(screen.getByRole('link', {name:'Retour au château'}).getAttribute('href')).toBe('#today');
  const moteur = await screen.findByText('Première image', {}, {timeout:3000});
  expect(screen.getByRole('status')).toBe(seuil);
  fireEvent.click(moteur);
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByText('Première image')).toBe(moteur);
});
