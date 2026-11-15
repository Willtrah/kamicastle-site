// @vitest-environment jsdom
import { createRef } from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import type { OffreAnalysee } from '../../../shared/types';
import AccueilChateau, { aRegarderEnPremier, PORTES } from './AccueilChateau';

vi.mock('../studio/Studio', () => ({ Ed: ({ def }: { def: string }) => <span>{def}</span> }));


const offre = (id: string, score: number, date: string): OffreAnalysee => ({
  id, origine: 'reelle', titre: `Animatrice ${id}`, entreprise: `Studio ${id}`,
  lieu: { ville: 'Paris', pays: 'France', codePays: 'FR' }, teletravail: 'inconnu', contrat: 'CDD',
  dureeLibelle: null, experienceLibelle: null, datePublication: date, dateCollecte: date, description: '',
  urlOrigine: 'https://exemple.org', sources: [{ sourceId: 's', nom: 'S', url: 'https://exemple.org', vuLe: date }],
  contacts: [], contactsNote: null,
  analyse: { score, poseCle: score >= 70, framesSur24: 0, specialites: [], specialitePrincipale: null, criteres: [], pointsForts: [], manques: [], plafond: null },
} as OffreAnalysee);

const OFFRES = [
  offre('a', 40, '2026-11-01'), offre('b', 91, '2026-11-02'), offre('c', 75, '2026-11-03'),
  offre('d', 60, '2026-11-04'), offre('e', 82, '2026-11-05'), offre('f', 99, '2026-11-06'), offre('g', 10, '2026-11-07'),
];

const props = (sur: Partial<Parameters<typeof AccueilChateau>[0]> = {}) => ({
  headingRef: createRef<HTMLHeadingElement>(),
  titre: 'Opportunités du jour',
  chiffres: { offres: 7, correspondances: 4, seuil: 70, meilleur: 99, derniereVeille: '10 nov. 2026' },
  veille: null,
  recherche: <input aria-label="Rechercher"/>,
  offres: OFFRES,
  statuts: { f: 'ecartee' as const },
  onCorrespondances: vi.fn(),
  gelatine: 'nuit' as const,
  pause: false,
  scenes: <p>Scène existante</p>,
  onVersionOriginale: vi.fn(),
  ...sur,
});

describe('AccueilChateau', () => {
  afterEach(() => { cleanup(); location.hash = ''; });

  it('classe les cinq meilleures offres, sans les offres écartées', () => {
    expect(aRegarderEnPremier(OFFRES, { f: 'ecartee' }).map(o => o.id)).toEqual(['b', 'e', 'c', 'd', 'a']);
  });

  it('donne tout de suite la feuille du jour : titre, chiffres réels, lignes et actions', () => {
    render(<AccueilChateau {...props()}/>);
    expect(screen.getByRole('heading', { level: 1, name: 'Opportunités du jour' })).toBeTruthy();
    expect(screen.getByText('10 nov. 2026')).toBeTruthy();
    const lignes = screen.getAllByRole('listitem').filter(li => li.closest('.ac-lignes'));
    expect(lignes).toHaveLength(5);
    expect(lignes[0]!.querySelector('a')?.getAttribute('href')).toBe('#offre/b');
    expect(lignes[0]!.textContent).toContain('91 %');
    expect(screen.getByRole('link', { name: 'Voir les correspondances' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Toutes les offres' }).getAttribute('href')).toBe('#offres');
  });

  it('relie les six portes à leurs destinations', () => {
    const p = props();
    render(<AccueilChateau {...p}/>);
    const reglette = screen.getByRole('navigation', { name: 'Portes du château' });
    const boutons = reglette.querySelectorAll('button');
    expect(boutons).toHaveLength(PORTES.length);
    fireEvent.click(screen.getByRole('button', { name: /La vigie/ }));
    expect(location.hash).toBe('#offres');
    fireEvent.click(screen.getByRole('button', { name: /L’atelier/ }));
    expect(location.hash).toBe('#atelier/table');
    fireEvent.click(screen.getByRole('button', { name: /Le mur/ }));
    expect(location.hash).toBe('#atelier');
    fireEvent.click(screen.getByRole('button', { name: /La chambre/ }));
    expect(location.hash).toBe('#chambre');
    fireEvent.click(screen.getByRole('button', { name: /Le pont-levis/ }));
    expect(p.onVersionOriginale).toHaveBeenCalledOnce();
  });

  it('l’observatoire déplie les scènes existantes', () => {
    render(<AccueilChateau {...props()}/>);
    expect(screen.queryByText('Scène existante')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /L’observatoire/ }));
    expect(screen.getByText('Scène existante')).toBeTruthy();
  });

  it('montre le château SVG quand la 3D se déclare indisponible', async () => {
    const { container } = render(<AccueilChateau {...props()}/>);
    await waitFor(() => expect(container.querySelector('.ac-table .chateau-papier')).not.toBeNull());
    expect(container.querySelectorAll('.ac-table .cp-porte')).toHaveLength(6);
  });

  it('la porte survolée dans la réglette s’allume aussi dans le château', async () => {
    const { container } = render(<AccueilChateau {...props()}/>);
    await waitFor(() => expect(container.querySelector('.chateau-papier')).not.toBeNull());
    fireEvent.focus(screen.getByRole('button', { name: /Le mur/ }));
    expect(container.querySelector('.cp-porte.est-active')?.getAttribute('data-id')).toBe('mur');
  });
});
