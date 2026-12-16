// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Courrier from './Courrier';

vi.mock('./Studio', () => ({
  useStudio: () => ({
    avecCle: <T,>(f: (cle: string) => Promise<T>) => f('cle-de-test'),
  }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('charge automatiquement le bilan Kami à l’ouverture et permet d’interroger la sélection avec accord explicite', async () => {
  const transport = vi.fn().mockImplementation(async (url: string) => {
    if (url.includes('a=boite_bilan')) {
      return {
        ok: true,
        json: async () => ({
          ok: true,
          adresse: 'joanna@kamicastle.art',
          total: 2,
          aujourdHui: 1,
          jour: '2026-11-02',
          fuseau: 'Europe/Paris',
          ia: { disponible: true, fournisseur: 'Anthropic', limiteJour: 20, restant: 19 },
          messages: [
            {
              id: '10:2',
              sujet: 'Entretien Animation 2D Harmony',
              expediteur: 'Studio Fortiche <recrutement@example.org>',
              date: 'Mon, 02 Nov 2026 09:30:00 +0100',
              nonLu: true,
              technique: false,
            },
            {
              id: '10:1',
              sujet: 'Client configuration settings for joanna@kamicastle.art',
              expediteur: '"cPanel" <cpanel@kamicastle.art>',
              date: 'Sun, 01 Nov 2026 19:00:00 +0100',
              nonLu: false,
              technique: true,
            },
          ],
        }),
      };
    }
    if (url.includes('a=boite_question')) {
      return {
        ok: true,
        json: async () => ({
          ok: true,
          reponse: 'Studio Fortiche te propose un entretien pour le poste Animation 2D Harmony.',
          sources: [{ id: '10:2', sujet: 'Entretien Animation 2D Harmony' }],
          partiel: false,
        }),
      };
    }
    return { ok: true, json: async () => ({ ok: false }) };
  });
  vi.stubGlobal('fetch', transport);

  render(<Courrier />);

  await waitFor(() => {
    expect(screen.getByText(/Tu as reçu 1 mail aujourd’hui/)).toBeTruthy();
  });
  expect(screen.getByText('Notice technique')).toBeTruthy();

  const boutonDemander = screen.getByRole('button', { name: 'Demander à Kami' }) as HTMLButtonElement;
  expect(boutonDemander.disabled).toBe(true);

  fireEvent.click(screen.getByRole('button', { name: 'Y a-t-il une réponse d’entreprise ou un entretien ?' }));
  expect(boutonDemander.disabled).toBe(false);

  fireEvent.click(boutonDemander);

  await waitFor(() => {
    expect(screen.getByText(/Studio Fortiche te propose un entretien/)).toBeTruthy();
  });

  const appelQuestion = transport.mock.calls.find(c => String(c[0]).includes('a=boite_question'));
  expect(appelQuestion).toBeTruthy();
  const corps = JSON.parse(String((appelQuestion?.[1] as RequestInit).body));
  expect(corps).toEqual({
    question: 'Y a-t-il une réponse d’entreprise ou un entretien ?',
    ids: ['10:2'],
    consentement: true,
  });
});
