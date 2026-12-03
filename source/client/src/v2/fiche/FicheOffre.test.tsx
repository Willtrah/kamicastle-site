// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FicheOffre } from './FicheOffre';
import type { OffreAnalysee } from '../../../../shared/types';

afterEach(cleanup);

const offre = (sur: Partial<OffreAnalysee['analyse']> = {}): OffreAnalysee => ({
  id: 'kami-xilam-cutout-paris', origine: 'reelle',
  titre: 'Animateur·rice 2D Cut-Out — Toon Boom Harmony (Série TV, saison 3, équipe de Paris)',
  entreprise: 'Xilam Animation', lieu: { ville: 'Paris', pays: 'France', codePays: 'FR' },
  teletravail: 'hybride', contrat: 'CDDU', dureeLibelle: null, experienceLibelle: null,
  datePublication: '2026-10-24', dateCollecte: '2026-10-25T20:00:00Z', description: 'Texte',
  urlOrigine: 'https://xilam.com/carrieres/',
  sources: [{ sourceId: 'studios-directs', nom: 'Xilam Animation Carrières', url: 'https://xilam.com/carrieres/', vuLe: '2026-10-25' }],
  contacts: [], contactsNote: null,
  analyse: { score: 87, poseCle: true, framesSur24: 21, specialites: ['cut_out_2d'], specialitePrincipale: 'cut_out_2d', criteres: [],
    pointsForts: ['Harmony et rigs de personnages présents sur le CV'], manques: [{ terme: 'anglais', categorie: 'langue', message: 'Anglais demandé : niveau à préciser.' }], plafond: null, ...sur },
} as unknown as OffreAnalysee);

describe('FicheOffre', () => {
  it('donne le titre entier, le studio, le lieu, le contrat, le télétravail, la date et la source', () => {
    render(<FicheOffre offre={offre()} statut="nouvelle" nouveau />);
    const fiche = screen.getByRole('article', { name: /Animateur·rice 2D Cut-Out — Toon Boom Harmony \(Série TV, saison 3, équipe de Paris\)/ });
    expect(fiche.textContent).toContain('Xilam Animation');
    const meta = fiche.querySelector('.fiche-meta')?.textContent ?? '';
    for (const t of ['Paris, France', 'Xilam Animation Carrières', '2026']) expect(meta).toContain(t);
    expect(screen.getByText('Nouvelle')).toBeTruthy();
  });

  it('cache le score en tri par date et le montre en tri par score, avec la pose clé', () => {
    const { rerender } = render(<FicheOffre offre={offre()} statut="nouvelle" nouveau={false} />);
    expect(screen.queryByLabelText(/Correspondance 87 %/)).toBeNull();
    rerender(<FicheOffre offre={offre()} statut="nouvelle" nouveau={false} afficherScore />);
    expect(screen.getByLabelText('Correspondance 87 %, pose clé')).toBeTruthy();
  });

  it('une ligne d’atout et une ligne à vérifier, sans texte de remplissage quand l’analyse est vide', () => {
    const { rerender } = render(<FicheOffre offre={offre()} statut="nouvelle" nouveau={false} />);
    expect(screen.getByText('Harmony et rigs de personnages présents sur le CV')).toBeTruthy();
    expect(screen.getByText('Anglais demandé : niveau à préciser.')).toBeTruthy();
    rerender(<FicheOffre offre={offre({ pointsForts: [], manques: [] })} statut="nouvelle" nouveau={false} />);
    expect(screen.queryByText('Atout')).toBeNull();
    expect(screen.queryByText('À vérifier')).toBeNull();
  });

  it('affiche le salaire publié dans l’annonce, et rien quand il n’y en a pas', () => {
    const { rerender } = render(<FicheOffre offre={{ ...offre(), id: 'fiche-avec-salaire', description: 'Salaire : 2 200 € brut par mois.' }} statut="nouvelle" nouveau={false} />);
    expect(screen.getByText('Salaire')).toBeTruthy();
    expect(document.querySelector('.fiche-salaire dd')?.textContent?.replace(/[  ]/g, ' ')).toBe('2 200 € brut par mois');
    rerender(<FicheOffre offre={offre()} statut="nouvelle" nouveau={false} />);
    expect(screen.queryByText('Salaire')).toBeNull();
  });

  it('en tri par salaire, met le montant et son rang en tête de fiche, sans le répéter plus bas', () => {
    render(<FicheOffre offre={{ ...offre(), id: 'fiche-salaire-tete', description: 'Salaire : 2 200 € brut par mois.' }} statut="nouvelle" nouveau={false} salaireEnAvant rang={2} />);
    const tete = document.querySelector('.fiche-salaire-tete')!;
    expect(tete.querySelector('.fiche-salaire-rang')?.textContent).toBe('Rang 2');
    expect(tete.querySelector('strong')?.textContent?.replace(/[\u00a0\u202f]/g, ' ')).toBe('2 200 € brut par mois');
    expect(tete.querySelector('.fiche-salaire-equivalent')?.textContent?.replace(/[\u00a0\u202f]/g, ' ')).toBe('soit environ 26 400 € par an');
    expect(document.querySelector('.fiche-salaire')).toBeNull();
  });

  it('ouvre la fiche complète et garde la sélection', () => {
    const onStatut = vi.fn();
    render(<FicheOffre offre={offre()} statut="nouvelle" nouveau={false} onStatut={onStatut} />);
    expect(screen.getByRole('link', { name: /Voir la fiche/ }).getAttribute('href')).toBe('#offre/kami-xilam-cutout-paris');
    fireEvent.click(screen.getByRole('button', { name: /Garder/ }));
    expect(onStatut).toHaveBeenCalledWith('a_regarder');
  });

  it('ouvre Écho studio avec sources datées, mention fictive et lien contextualisé vers l’atelier', () => {
    localStorage.clear();
    render(<FicheOffre offre={offre()} statut="nouvelle" nouveau={false} />);
    const toggle = screen.getByRole('button', { name: /Écho studio/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    expect(screen.getByText(/Studio identifié par alias entreprise/)).toBeTruthy();
    expect(screen.getByText(/Exercice fictif \/ pédagogique/)).toBeTruthy();
    const lienAtelier = screen.getByRole('link', { name: /Ouvrir l’exercice sur Pose clé/ });
    expect(lienAtelier.getAttribute('href')).toBe('#atelier/pose-cle?session=sess-kami-xilam-cutout-paris-pose-cle');
  });

  it('ne confond pas un autre studio qui cite Arcane dans sa description avec Fortiche', () => {
    localStorage.clear();
    const autre: OffreAnalysee = {
      ...offre(),
      id: 'autre-studio-1',
      entreprise: 'Atelier Pixel Nord',
      description: 'Projet inspiré par Arcane et Wakfu.',
    };
    render(<FicheOffre offre={autre} statut="nouvelle" nouveau={false} />);
    fireEvent.click(screen.getByRole('button', { name: /Écho studio/ }));
    expect(screen.getByText(/Profil par spécialité \(hypothèse\)/)).toBeTruthy();
    expect(screen.queryByText(/Fortiche/)).toBeNull();
  });
});
