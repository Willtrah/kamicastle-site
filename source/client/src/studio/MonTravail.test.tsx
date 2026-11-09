// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MonTravail from './MonTravail';

const appels = vi.hoisted(() => ({ analyse: vi.fn(), planete: vi.fn() }));
vi.mock('./Studio', () => ({ useStudio: () => ({ avecCle: (f: (c: string) => unknown) => f('cle-de-test'), planete: appels.planete }) }));
vi.mock('./api', () => ({ demanderCoaching: appels.analyse }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });
it('n’envoie rien sans consentement et clic, puis présente l’analyse reçue', async () => {
  appels.planete.mockResolvedValue({ ok: true, planete: { actif: true } });
  appels.analyse.mockResolvedValue({ ok: true, modele: 'modèle de test', cout: .01, analyse: { objectif: 'Rendre la pose lisible', observations: [], etapes: [{ action: 'Séparer les bras du buste', resultat: 'Une silhouette plus claire' }], timing: [{ pose: 'Hésitation', debut: 1, fin: 12, note: 'Timing indicatif' }], controles: ['Vérifier la silhouette'], limites: ['Une seule image fixe'] } });
  render(<MonTravail ouvrirCle={vi.fn()} />);
  fireEvent.change(screen.getByLabelText('Ce que tu veux réaliser'), { target: { value: 'Préparer les poses d’un personnage qui hésite.' } });
  const envoyer = screen.getByRole('button', { name: 'Analyser avec Super Kami' });
  expect((envoyer as HTMLButtonElement).disabled).toBe(true);
  expect(appels.analyse).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(appels.analyse).not.toHaveBeenCalled();
  fireEvent.click(envoyer);
  await waitFor(() => expect(appels.analyse).toHaveBeenCalledTimes(1));
  expect(appels.analyse.mock.calls[0]?.[1]).toMatchObject({ accord: true, ips: 24 });
  expect(appels.analyse.mock.calls[0]?.[1]).not.toHaveProperty('image');
  await screen.findByText('Rendre la pose lisible');
  expect(screen.getByText('Séparer les bras du buste')).toBeTruthy();
  expect(screen.getByText('Une seule image fixe')).toBeTruthy();
});
