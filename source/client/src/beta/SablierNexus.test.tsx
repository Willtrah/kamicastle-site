// @vitest-environment jsdom
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SablierNexus } from './SablierNexus';

describe('SablierNexus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Mock HTMLCanvasElement.getContext
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
      fillRect: vi.fn(),
      fillText: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      stroke: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('affiche le sablier avec son titre et la durée par défaut de 25 min', () => {
    render(<SablierNexus initialMinutes={25} />);

    expect(screen.getByText('Sablier de Séance')).toBeDefined();
    expect(screen.getByText('Nexus 3D ASCII')).toBeDefined();
    expect(screen.getByText('25:00')).toBeDefined();
    expect(screen.getByText('Démarrer séance')).toBeDefined();
  });

  it('permet de changer la durée avec les boutons presets', () => {
    render(<SablierNexus initialMinutes={25} />);

    const btn15 = screen.getByRole('button', { name: '15 min' });
    fireEvent.click(btn15);
    expect(screen.getByText('15:00')).toBeDefined();

    const btn45 = screen.getByRole('button', { name: '45 min' });
    fireEvent.click(btn45);
    expect(screen.getByText('45:00')).toBeDefined();
  });

  it('démarre le compte à rebours et peut être mis en pause', () => {
    render(<SablierNexus initialMinutes={1} />);

    expect(screen.getByText('01:00')).toBeDefined();

    const btnDemarrer = screen.getByText('Démarrer séance');
    fireEvent.click(btnDemarrer);

    expect(screen.getByText('Pause')).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText('00:57')).toBeDefined();

    const btnPause = screen.getByText('Pause');
    fireEvent.click(btnPause);

    expect(screen.getByText('Démarrer séance')).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    // Le temps n'a pas bougé pendant la pause
    expect(screen.getByText('00:57')).toBeDefined();
  });

  it('réinitialise le temps au clic sur le bouton reset', () => {
    render(<SablierNexus initialMinutes={25} />);

    fireEvent.click(screen.getByText('Démarrer séance'));
    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(screen.getByText('24:50')).toBeDefined();

    const btnReset = screen.getByLabelText('Réinitialiser le sablier');
    fireEvent.click(btnReset);

    expect(screen.getByText('25:00')).toBeDefined();
  });
});
