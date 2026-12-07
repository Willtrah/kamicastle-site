// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chercher, comprendre, lexiqueOffres, type Demande } from '../../../shared/dialogue-planete';
import { analyserOffre } from '../../../collector/scoring/score';
import { profil } from '../../../shared/profil-joanna';
import type { Offre, OffreAnalysee } from '../../../shared/types';
import { RechercheKamiBarre } from './RechercheKamiBarre';
import { RevoirSiPanneau } from './RevoirSiPanneau';
import { PortailChateauNeon } from './PortailChateauNeon';
import { creerQuestionRevoirSi, PRESETS_REVOIR_SI } from '../../../shared/renaissance/revoir-si';

function offreAnalysee(partiel: Partial<Offre> & { id: string; titre: string; entreprise: string }): OffreAnalysee {
  const base: Offre = {
    id: partiel.id,
    titre: partiel.titre,
    entreprise: partiel.entreprise,
    lieu: partiel.lieu ?? { ville: 'Paris', pays: 'France', codePays: 'FR' },
    contrat: partiel.contrat ?? 'CDD',
    teletravail: partiel.teletravail ?? 'hybride',
    dateCollecte: partiel.dateCollecte ?? '2026-12-06T09:00:00.000Z',
    datePublication: partiel.datePublication ?? '2026-12-06T08:00:00.000Z',
    urlOrigine: partiel.urlOrigine ?? 'https://studio.test/offre',
    sources: partiel.sources ?? [{ sourceId: 's1', nom: partiel.entreprise, url: 'https://studio.test/offre', vuLe: '2026-12-06T09:00:00.000Z' }],
    description: partiel.description ?? 'Animation 2D sur Toon Boom Harmony.',
    contacts: partiel.contacts ?? [],
    dureeLibelle: partiel.dureeLibelle ?? null,
    experienceLibelle: partiel.experienceLibelle ?? null,
    contactsNote: partiel.contactsNote ?? null,
    origine: partiel.origine ?? 'reelle',
  };
  return { ...base, analyse: analyserOffre(base, profil) };
}

afterEach(() => {
  cleanup();
});

describe('RechercheKamiBarre · recherche contextuelle sur les offres', () => {
  it('supporte une demande initiale puis un affinement géographique et le retrait de critères', () => {
    const offres = [
      offreAnalysee({
        id: 'o-paris',
        titre: 'Storyboarder 2D Série Manga',
        entreprise: 'Studio Lumière',
        lieu: { ville: 'Paris', pays: 'France', codePays: 'FR' },
        description: 'Storyboard 2D pour série anime et jeu vidéo sur Toon Boom Harmony.',
      }),
      offreAnalysee({
        id: 'o-geneve',
        titre: 'Storyboarder 2D Animation',
        entreprise: 'Studio Sillage',
        lieu: { ville: 'Genève', pays: 'Suisse', codePays: 'CH' },
        description: 'Storyboard et layout 2D sur Toon Boom Storyboard Pro.',
      }),
    ];

    const lexique = lexiqueOffres(offres);
    let demande: Demande | null = comprendre('storyboard à Paris', null, lexique);
    const r1 = chercher(offres, demande);
    expect(r1.complets.map(x => x.offre.id)).toContain('o-paris');

    // Affinement en second tour : « Et en Suisse ? »
    demande = comprendre('Et en Suisse ?', demande, lexique);
    const r2 = chercher(offres, demande);
    expect(r2.complets.map(x => x.offre.id)).toContain('o-geneve');

    const onRetirer = vi.fn();
    const onReinit = vi.fn();
    render(
      <RechercheKamiBarre
        ouvert
        onBasculer={vi.fn()}
        demande={demande}
        resultat={r2}
        onSoumettre={vi.fn()}
        onRetirerCritere={onRetirer}
        onReinitialiser={onReinit}
      />,
    );

    expect(screen.getByText(/Demander à Kami/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Toutes les offres' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Toutes les offres' }));
    expect(onReinit).toHaveBeenCalledTimes(1);
  });
});

describe('RevoirSiPanneau · décision en suspens', () => {
  it('enregistre une question pré-remplie puis affiche le passage daté attribué', () => {
    const offre = offreAnalysee({
      id: 'sillage-1',
      titre: 'Animateur 2D Cut-out',
      entreprise: 'Studio Sillage',
      description: 'Un extrait d’animation est demandé. Contrat CDD 6 mois.',
    });
    const onEnregistrer = vi.fn();
    const onChangerEtat = vi.fn();
    const onRetirer = vi.fn();

    const { rerender } = render(
      <RevoirSiPanneau
        offre={offre}
        questionActive={null}
        onEnregistrer={onEnregistrer}
        onChangerEtat={onChangerEtat}
        onRetirer={onRetirer}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: PRESETS_REVOIR_SI[0]!.libelleCourt }));
    expect(onEnregistrer).toHaveBeenCalledWith(offre, PRESETS_REVOIR_SI[0]!.question);

    const active = creerQuestionRevoirSi(offre, PRESETS_REVOIR_SI[0]!.question, '2026-12-06T09:00:00.000Z');
    rerender(
      <RevoirSiPanneau
        offre={offre}
        questionActive={active}
        onEnregistrer={onEnregistrer}
        onChangerEtat={onChangerEtat}
        onRetirer={onRetirer}
      />,
    );

    expect(screen.getByText(/Un extrait d’animation est demandé/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Marquer relue' }));
    expect(onChangerEtat).toHaveBeenCalledWith('sillage-1', 'relue');
  });
});

describe('PortailChateauNeon · château de papier 360° & portes', () => {
  it('expose les 5 portes cliquables et tourne au clavier sur 72 vues', () => {
    const onOuvrirPorte = vi.fn();
    render(
      <PortailChateauNeon
        pause
        nbOffres={12}
        nbPosesCles={4}
        onOuvrirPorte={onOuvrirPorte}
      />,
    );

    expect(screen.getByText(/VUE 00\/72/)).toBeTruthy();
    const cadre = screen.getByRole('application');
    fireEvent.keyDown(cadre, { key: 'ArrowRight' });
    expect(screen.getByText(/VUE 01\/72/)).toBeTruthy();

    const boutonsAtelier = screen.getAllByRole('button', { name: /L’Atelier/i });
    expect(boutonsAtelier.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(boutonsAtelier[0]!);
    expect(onOuvrirPorte).toHaveBeenCalledWith('atelier');
  });
});
