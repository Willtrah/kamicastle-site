// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import TableLumineuse from './TableLumineuse';
import { STOCKAGE_TABLE, creerImage, type Trait } from './tableModel';
import {
  analyserTenueSuivante,
  creerPlanAtterrissageFictif,
  resoudreImageEssai,
  traitsIdentiques,
} from './essai-exposition';

vi.mock('./Studio', () => ({
  useStudio: () => ({
    admin: false,
    ajouterOeuvre: vi.fn(),
  }),
}));

const traitTest = (x: number): Trait => ({
  outil: 'stylo',
  couleur: '#35304d',
  taille: 5,
  points: [
    { x, y: 120, p: 0.7 },
    { x: x + 20, y: 140, p: 0.7 },
  ],
});

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      media: '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    stroke: vi.fn(),
    drawImage: vi.fn(),
    setTransform: vi.fn(),
    setLineDash: vi.fn(),
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '#fff',
    strokeStyle: '#000',
    lineCap: 'round',
    lineJoin: 'round',
    lineWidth: 2,
  }) as unknown as unknown as ReturnType<HTMLCanvasElement["getContext"]>);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Prêter une image — moteur pur', () => {
  it('repère la tenue voisine depuis le plan fictif d’atterrissage (05–06 puis 07–09)', () => {
    const plan = creerPlanAtterrissageFictif();
    expect(plan.images).toHaveLength(12);
    expect(plan.ips).toBe(24);

    // Depuis l'image 06 (index 5) et depuis 05 (index 4), r vaut toujours 6 (image 07).
    const depuis06 = analyserTenueSuivante(plan.images, 5);
    expect(depuis06.possible).toBe(true);
    if (depuis06.possible) {
      expect(depuis06.debutContact).toBe(4);
      expect(depuis06.finContact).toBe(5);
      expect(depuis06.indexTemoin).toBe(6);
      expect(depuis06.finPoseSuivante).toBe(8);
      expect(depuis06.indexRetour).toBe(5);
    }

    const depuis05 = analyserTenueSuivante(plan.images, 4);
    expect(depuis05.possible).toBe(true);
    if (depuis05.possible) {
      expect(depuis05.indexTemoin).toBe(6);
      expect(depuis05.indexRetour).toBe(4);
    }
  });

  it('prête r - 1 uniquement à k === r en mode essai et conserve toutes les autres images', () => {
    for (let k = 0; k < 12; k++) {
      expect(resoudreImageEssai(12, 6, k, 'original')).toBe(k);
      expect(resoudreImageEssai(12, 6, k, 'essai')).toBe(k === 6 ? 5 : k);
    }
  });

  it('refuse proprement si la pose suivante ne tient qu’une image ou si une pose est vide', () => {
    const poseA = [traitTest(100)];
    const poseB = [traitTest(220)];
    const poseC = [traitTest(340)];
    const uneSeule = [
      creerImage(poseA),
      creerImage(poseA),
      creerImage(poseB),
      creerImage(poseC),
    ];
    const res = analyserTenueSuivante(uneSeule, 1);
    expect(res.possible).toBe(false);
    if (!res.possible) {
      expect(res.raison).toBe('tenue_insuffisante');
      expect(res.message).toBe('La pose suivante ne tient qu’une image.');
    }

    const vide = [creerImage([]), creerImage(poseB), creerImage(poseB)];
    expect(analyserTenueSuivante(vide, 0).possible).toBe(false);
    expect(traitsIdentiques(poseA, poseA)).toBe(true);
    expect(traitsIdentiques(poseA, poseB)).toBe(false);
  });
});

describe('Prêter une image — raccord TableLumineuse', () => {
  it('ouvre l’essai sur 07, compare sans toucher au localStorage, et revient sur 06 avec le travail non enregistré intact', () => {
    const sauvegardeInitiale = JSON.stringify({
      v: 1,
      titre: 'Sauvegarde existante',
      ips: 12,
      images: [creerImage([traitTest(50)])],
      date: '2026-12-04T00:00:00.000Z',
    });
    localStorage.setItem(STOCKAGE_TABLE, sauvegardeInitiale);

    render(<TableLumineuse />);

    // Film de démo 6 images : aucune tenue suivante -> bouton désactivé avec explication claire.
    const btnEssayerInit = screen.getByTestId('table-btn-essayer');
    expect((btnEssayerInit as HTMLButtonElement).disabled).toBe(true);

    // Charger le plan d'atterrissage fictif (12 images) sur l'image 06.
    fireEvent.click(screen.getByTestId('table-btn-exemple'));

    // Ajouter une modification non enregistrée avant d'ouvrir l'essai.
    const champTitre = screen.getByLabelText('Titre du film') as HTMLInputElement;
    fireEvent.change(champTitre, { target: { value: 'Atterrissage brouillon non sauvé' } });
    expect(screen.getByText('Modifications non enregistrées')).toBeTruthy();

    // Tracer un coup de crayon au clavier sur l'image 06 (non enregistré).
    const surface = screen.getByLabelText(/Surface de dessin, image 6 sur 12/);
    fireEvent.keyDown(surface, { key: 'Enter' });
    fireEvent.keyDown(surface, { key: 'ArrowRight' });
    fireEvent.keyDown(surface, { key: 'Enter' });

    const btnEssayer = screen.getByTestId('table-btn-essayer');
    expect((btnEssayer as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(btnEssayer);

    // L'essai s'ouvre directement à l'arrêt sur l'image témoin 07.
    expect(screen.getByTestId('essai-exposition')).toBeTruthy();
    expect(screen.getByText('Image 07 sur 12 · 24 images/s')).toBeTruthy();
    expect(screen.getByTestId('essai-exposition').textContent).toContain('07 / 12');
    expect(screen.getByTestId('essai-btn-essai').getAttribute('aria-pressed')).toBe('true');

    // Bascule sur Original : reste sur 07 et change uniquement la version lue.
    fireEvent.click(screen.getByTestId('essai-btn-original'));
    expect(screen.getByTestId('essai-btn-original').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Image 07 sur 12 · 24 images/s')).toBeTruthy();

    // Aucune écriture ni altération du localStorage.
    expect(localStorage.getItem(STOCKAGE_TABLE)).toBe(sauvegardeInitiale);

    // Retour au dessin : retrouve 06/12 et la modification non enregistrée intacte.
    fireEvent.click(screen.getByTestId('essai-retour'));
    expect(screen.queryByTestId('essai-exposition')).toBeNull();
    expect(screen.getByLabelText(/Surface de dessin, image 6 sur 12/)).toBeTruthy();
    expect((screen.getByLabelText('Titre du film') as HTMLInputElement).value).toBe(
      'Atterrissage brouillon non sauvé',
    );
    expect(screen.getByText('Modifications non enregistrées')).toBeTruthy();
    expect(localStorage.getItem(STOCKAGE_TABLE)).toBe(sauvegardeInitiale);
  });
});
