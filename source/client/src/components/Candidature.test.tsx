// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { EnvoiCandidature } from './Candidature';
import type { OffreAnalysee } from '../../../shared/types';
const offre = { id: 'test', origine: 'reelle', titre: 'Animation', urlOrigine: 'https://example.org/job', contacts: [{ type: 'email', valeur: 'recrutement@example.org' }] } as unknown as OffreAnalysee;
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });
it('exige une confirmation renouvelée après modification du texte et bloque le double clic', async () => {
  const transport = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
  vi.stubGlobal('fetch', transport);
  const { rerender } = render(<EnvoiCandidature offre={offre} texte="Premier texte" />);
  fireEvent.click(screen.getByText('Postuler avec cette lettre'));
  fireEvent.change(screen.getByLabelText('Clé de ta chambre'), { target: { value: 'cle-de-recette' } });
  const bouton = screen.getByRole('button', { name: 'Envoyer ma candidature' }) as HTMLButtonElement;
  expect(bouton.disabled).toBe(true);
  fireEvent.click(screen.getByRole('checkbox'));
  expect(bouton.disabled).toBe(false);
  rerender(<EnvoiCandidature offre={offre} texte="Texte corrigé" />);
  expect(bouton.disabled).toBe(true);
  expect(transport).not.toHaveBeenCalled();
  const statuts: unknown[] = [];
  const ecoute = (e: Event) => statuts.push((e as CustomEvent).detail);
  window.addEventListener('kami:statut', ecoute);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(bouton); fireEvent.click(bouton);
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain('accepté'));
  expect(transport).toHaveBeenCalledTimes(1);
  expect(bouton.disabled).toBe(true);
  expect(statuts).toEqual([{ id: 'test', statut: 'postule' }]);
  window.removeEventListener('kami:statut', ecoute);
});
it('sans contact publié, propose la source officielle et aucun envoi', () => {
  render(<EnvoiCandidature offre={{ ...offre, contacts: [] }} texte="Bonjour" />);
  fireEvent.click(screen.getByText('Postuler avec cette lettre'));
  expect(screen.queryByRole('button', { name: 'Envoyer ma candidature' })).toBeNull();
  expect(screen.getByRole('link', { name: /candidature officielle/ }).getAttribute('href')).toBe('https://example.org/job');
});
