// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BriefDock } from './BriefDock';
import { STOCKAGE_TABLE } from '../studio/tableModel';
import { PREFIXE_SESSIONS } from './session-store';
import type { OffreAnalysee } from '../../../shared/types';

const offreDemo = (id = 'offre-fortiche-2d'): OffreAnalysee => ({
  id,
  origine: 'reelle',
  titre: 'Animateur·rice 2D Volume & Trait',
  entreprise: 'Fortiche Production',
  lieu: { ville: 'Paris', pays: 'France', codePays: 'FR' },
  teletravail: 'sur_site',
  contrat: 'CDD',
  dureeLibelle: null,
  experienceLibelle: null,
  datePublication: '2026-12-01',
  dateCollecte: '2026-12-02T10:00:00Z',
  description: 'Animation 2D.',
  urlOrigine: 'https://forticheprod.com/fr/become-a-forticher/',
  sources: [{ sourceId: 'fortiche', nom: 'Fortiche', url: 'https://forticheprod.com/job-offers/feed/', vuLe: '2026-12-02' }],
  contacts: [],
  contactsNote: null,
  analyse: {
    score: 88,
    poseCle: true,
    framesSur24: 21,
    specialites: ['cut_out_2d'],
    specialitePrincipale: 'cut_out_2d',
    criteres: [],
    pointsForts: ['Dessin et ligne claire'],
    manques: [],
    plafond: null,
  },
} as unknown as OffreAnalysee);

describe('BriefDock (raccord session-store R0)', () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('persiste la progression sous kami-fil-carriere-v1:, survit au rechargement et préserve le dessin table', () => {
    const dessinExistant = JSON.stringify({
      v: 1,
      titre: 'Projet de Joanna intact',
      ips: 24,
      images: [{ id: 'img-1', traits: [] }],
      date: '2026-12-01',
    });
    localStorage.setItem(STOCKAGE_TABLE, dessinExistant);

    const offre = offreDemo();
    const { unmount } = render(
      <BriefDock outil="table" sessionIdParam={null} offreIdParam={offre.id} offresConnues={[offre]} />,
    );

    expect(screen.getByTestId('brief-dock')).toBeTruthy();
    expect(screen.getByText(/Exercice fictif et pédagogique/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Retour à la fiche' }).getAttribute('href')).toBe(
      `#offre/${offre.id}`,
    );

    const clesFil = Object.keys(localStorage).filter(k => k.startsWith(PREFIXE_SESSIONS));
    expect(clesFil).toHaveLength(1);

    const cases = screen.getAllByRole('checkbox');
    fireEvent.click(cases[0]!);
    expect(localStorage.getItem(STOCKAGE_TABLE)).toBe(dessinExistant);

    unmount();
    render(<BriefDock outil="table" sessionIdParam={null} offreIdParam={null} offresConnues={[offre]} />);
    const casesApres = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(casesApres[0]!.checked).toBe(true);
    expect(casesApres[1]!.checked).toBe(false);

    // Termine et rouvre l'exercice
    fireEvent.click(casesApres[1]!);
    fireEvent.click(casesApres[2]!);
    fireEvent.click(screen.getByRole('button', { name: 'Terminer le brief' }));
    expect(screen.getByText('Terminé')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Rouvrir l’exercice' }));
    expect(screen.getByRole('button', { name: 'Terminer le brief' })).toBeTruthy();
  });

  it('se replie proprement et garde le brief lisible avec retour #offres si l’offre disparaît', () => {
    const offre = offreDemo('offre-ephemere');
    const { unmount } = render(
      <BriefDock outil="table" sessionIdParam={null} offreIdParam={offre.id} offresConnues={[offre]} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Plier le brief' }));
    expect(screen.queryByRole('checkbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Déplier le brief' }));
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);

    unmount();
    render(
      <BriefDock outil="table" sessionIdParam={null} offreIdParam="offre-ephemere" offresConnues={[]} />,
    );
    expect(screen.getByRole('status').textContent).toContain('ne figure plus dans la liste actuelle');
    expect(screen.getByRole('link', { name: 'Retour aux offres' }).getAttribute('href')).toBe('#offres');
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
  });

  it('propose Réessayer et Revenir en cas d’échec d’écriture locale (ecriture-impossible)', () => {
    const offre = offreDemo('offre-quota');
    render(<BriefDock outil="table" sessionIdParam={null} offreIdParam={offre.id} offresConnues={[offre]} />);

    let bloquer = true;
    const origSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (bloquer && k.startsWith(PREFIXE_SESSIONS)) throw new Error('QuotaExceededError');
      return origSetItem.call(this, k, v);
    });

    const cases = screen.getAllByRole('checkbox');
    fireEvent.click(cases[0]!);
    expect(screen.getByRole('alert').textContent).toContain('sauvegarde locale a échoué');

    bloquer = false;
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer la sauvegarde' }));
    expect(screen.getByText(/Sauvegarde rétablie/)).toBeTruthy();
  });
});
