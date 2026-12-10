// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PASSAGES_CHATEAU,
  aDejaTraversePiece,
  ecrireModePassagesChateau,
  marquerPieceTraversee,
  reinitialiserPiecesTraversees,
  resoudrePlanPassage,
  type PorteChateauId,
} from '../../../shared/renaissance/passages-chateau';
import { PassageChateauOverlay, type RequetePassageChateau } from './PassageChateauOverlay';

describe('Acte II — Moteur des Passages Cinématographiques du Château de papier', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    ecrireModePassagesChateau('auto');
    reinitialiserPiecesTraversees();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('vérifie la présence physique et le manifeste SHA-256 des 5 passages et posters générés par la Forge locale', () => {
    const publicDir = path.resolve(__dirname, '../../public');
    const manifestPath = path.join(publicDir, 'media/passages/manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    expect(manifest.fps).toBe(24);
    expect(manifest.resolution).toBe('960x540');

    const portes: PorteChateauId[] = ['chambre', 'atelier', 'vigie', 'mur', 'observatoire'];
    for (const id of portes) {
      const spec = PASSAGES_CHATEAU[id];
      const videoFile = path.join(publicDir, spec.video);
      const posterFile = path.join(publicDir, spec.poster);
      expect(fs.existsSync(videoFile)).toBe(true);
      expect(fs.existsSync(posterFile)).toBe(true);
      expect(fs.statSync(videoFile).size).toBeGreaterThan(20_000);
      expect(fs.statSync(posterFile).size).toBeGreaterThan(2_000);
      expect(manifest.passages[id]?.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('joue la cinématique complète à la première entrée dans la Chambre de Joanna puis condense automatiquement les visites répétées', () => {
    expect(aDejaTraversePiece('chambre')).toBe(false);

    const premierPlan = resoudrePlanPassage('chambre');
    expect(premierPlan.jouerCinematique).toBe(true);
    expect(premierPlan.variante).toBe('complet');
    expect(premierPlan.startSec).toBe(0);
    expect(premierPlan.dureeMs).toBe(PASSAGES_CHATEAU.chambre.dureeCompleteMs);

    marquerPieceTraversee('chambre');
    expect(aDejaTraversePiece('chambre')).toBe(true);

    const secondPlan = resoudrePlanPassage('chambre');
    expect(secondPlan.jouerCinematique).toBe(true);
    expect(secondPlan.variante).toBe('court');
    expect(secondPlan.startSec).toBeGreaterThan(1.0);
    expect(secondPlan.dureeMs).toBeLessThan(premierPlan.dureeMs);

    // Possibilité explicite de rejouer l'entrée complète
    const rejoueComplet = resoudrePlanPassage('chambre', { forcerComplet: true });
    expect(rejoueComplet.variante).toBe('complet');
    expect(rejoueComplet.startSec).toBe(0);
  });

  it('permet de passer immédiatement la transition par le bouton « Passer » ou la touche Échap', () => {
    const onTerminer = vi.fn();
    const passage: RequetePassageChateau = {
      requeteId: 1,
      cible: 'chambre',
      plan: resoudrePlanPassage('chambre'),
    };

    const { unmount } = render(
      <PassageChateauOverlay passage={passage} onTerminer={onTerminer} />,
    );

    expect(screen.getByTestId('passage-chateau-overlay').getAttribute('data-cible')).toBe('chambre');
    expect(screen.getByText('La Chambre de Joanna')).toBeTruthy();

    fireEvent.click(screen.getByTestId('passage-passer'));
    expect(onTerminer).toHaveBeenCalledTimes(1);
    expect(onTerminer).toHaveBeenCalledWith(1, 'chambre');
    expect(aDejaTraversePiece('chambre')).toBe(true);

    unmount();

    // Test de l'interruption par la touche Échap
    const onTerminerEsc = vi.fn();
    const passage2: RequetePassageChateau = {
      requeteId: 2,
      cible: 'atelier',
      plan: resoudrePlanPassage('atelier'),
    };
    render(<PassageChateauOverlay passage={passage2} onTerminer={onTerminerEsc} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onTerminerEsc).toHaveBeenCalledWith(2, 'atelier');
  });

  it('entre en dissolution optique avant la fin du plan et gère un changement de destination en cours de passage', () => {
    const onTerminer = vi.fn();
    const onChangerDestination = vi.fn();
    const planChambre = resoudrePlanPassage('chambre');

    const { rerender } = render(
      <PassageChateauOverlay
        key={10}
        passage={{ requeteId: 10, cible: 'chambre', plan: planChambre }}
        onTerminer={onTerminer}
        onChangerDestination={onChangerDestination}
      />,
    );

    // Clic sur la pilule Atelier en plein vol
    fireEvent.click(screen.getByRole('button', { name: /Atelier/i }));
    expect(onChangerDestination).toHaveBeenCalledWith('atelier');

    // Rerender vers Atelier avec un nouvel identifiant de requête
    const planAtelier = resoudrePlanPassage('atelier');
    rerender(
      <PassageChateauOverlay
        key={11}
        passage={{ requeteId: 11, cible: 'atelier', plan: planAtelier }}
        onTerminer={onTerminer}
        onChangerDestination={onChangerDestination}
      />,
    );

    // Avance jusqu'à la fenêtre de dissolution optique (sans conclure encore)
    act(() => {
      vi.advanceTimersByTime(planAtelier.dureeMs - planAtelier.spec.dissolveMs + 20);
    });
    expect(screen.getByTestId('passage-chateau-overlay').className).toContain('est-dissolution');
    expect(onTerminer).not.toHaveBeenCalled();

    // Fin naturelle du passage
    act(() => {
      vi.advanceTimersByTime(planAtelier.spec.dissolveMs + 30);
    });
    expect(onTerminer).toHaveBeenCalledTimes(1);
    expect(onTerminer).toHaveBeenCalledWith(11, 'atelier');
  });

  it('respecte prefers-reduced-motion, le mode « direct » choisi par l’utilisatrice, et le repli si le média échoue', () => {
    // 1. Mode direct explicite
    ecrireModePassagesChateau('direct');
    expect(resoudrePlanPassage('vigie').jouerCinematique).toBe(false);
    expect(resoudrePlanPassage('vigie').variante).toBe('direct');

    // 2. prefers-reduced-motion: reduce
    ecrireModePassagesChateau('auto');
    const matchMediaOrig = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    expect(resoudrePlanPassage('chambre').jouerCinematique).toBe(false);
    window.matchMedia = matchMediaOrig;

    // 3. Panne média (<video> émet une erreur) -> repli optique immédiat sans blocage
    const onTerminer = vi.fn();
    const planMur = resoudrePlanPassage('mur');
    const { container } = render(
      <PassageChateauOverlay
        passage={{ requeteId: 99, cible: 'mur', plan: planMur }}
        onTerminer={onTerminer}
      />,
    );

    const videoEl = container.querySelector('video');
    expect(videoEl).toBeTruthy();
    fireEvent.error(videoEl!);

    expect(screen.getByTestId('passage-chateau-overlay').className).toContain('est-repli-optique');
    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect(onTerminer).toHaveBeenCalledWith(99, 'mur');
  });
});
