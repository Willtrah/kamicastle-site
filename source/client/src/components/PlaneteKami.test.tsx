// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import PlaneteKami from './PlaneteKami';
import { exemples } from '../../../shared/exemples';
import { analyserOffre } from '../../../collector/scoring/score';
import { profil } from '../../../shared/profil-joanna';
import { chercher, comprendre, reponse } from '../../../shared/dialogue-planete';
import { setStudioSoundEnabled } from '../utils/sound';
import type { EvenementParoleKami } from '../utils/voix-kami';

const voix = vi.hoisted(() => ({ lire: vi.fn(), stop: vi.fn() }));
const avance = vi.hoisted(() => ({ disponible: false, demander: vi.fn() }));
vi.mock('../utils/voix-kami', () => ({
  parlerReponseKami: voix.lire, arreterVoixKami: vi.fn(),
  voixFrancaisesLocales: () => [],
}));
vi.mock('../studio/Studio', () => ({ useStudio: () => ({ admin: false, contenu: {}, avecCle: vi.fn() }) }));
vi.mock('./planete-avancee', async importOriginal => ({
  ...await importOriginal<typeof import('./planete-avancee')>(),
  modeAvanceDisponible: async () => avance.disponible,
  demanderAvance: avance.demander,
}));

const offres = exemples.offres.map(o => ({ ...o, origine: 'import_manuel' as const, analyse: analyserOffre(o, profil) }));
let evenement: ((e: EvenementParoleKami) => void) | undefined;
beforeEach(() => {
  vi.useFakeTimers(); localStorage.clear(); sessionStorage.clear();
  avance.disponible = false; avance.demander.mockReset(); evenement = undefined;
  voix.lire.mockReset(); voix.stop.mockReset();
  voix.lire.mockImplementation((_texte, options) => { evenement = options.onEtat; return voix.stop; });
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
  vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({ createImageData: () => ({ data: new Uint8ClampedArray(96 * 96 * 4) }), createRadialGradient: () => gradient, createLinearGradient: () => gradient }, {
    get: (c, key) => key in c ? c[key as keyof typeof c] : () => {},
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
  setStudioSoundEnabled(true);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

async function monter() {
  const vue = render(<PlaneteKami offres={offres} depuisVisite={null} />);
  await act(async () => { await Promise.resolve(); });
  return vue;
}
async function envoyer(vue: ReturnType<typeof render>, texte: string) {
  fireEvent.change(vue.getByLabelText('Dis à la planète ce que tu cherches'), { target: { value: texte } });
  fireEvent.click(vue.getByRole('button', { name: 'Envoyer à la planète' }));
  await act(async () => { vi.advanceTimersByTime(800); await Promise.resolve(); });
  await act(async () => { vi.advanceTimersByTime(800); });
}

it('garde les résultats, liens, historique et tout voir ; lit exactement la réponse affichée', async () => {
  const v = await monter();
  await envoyer(v, 'layout à Paris en CDI');
  const attendu = reponse(chercher(offres, comprendre('layout à Paris en CDI')));
  expect(v.container.querySelector('.kami-dit p')?.textContent).toBe(attendu);
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
  expect(voix.lire).not.toHaveBeenCalled(); // lecture automatique opt-in
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  expect(voix.lire).toHaveBeenLastCalledWith(attendu, expect.objectContaining({ emotion: 'joyeuse' }));
  act(() => evenement?.({ etat: 'parle', emotion: 'joyeuse', index: 0 }));
  fireEvent.click(v.getByRole('button', { name: 'Arrêter la lecture de Kami' }));
  expect(voix.stop).toHaveBeenCalled();
  fireEvent.click(v.getByRole('button', { name: /Historique/ }));
  expect(v.getByRole('dialog').textContent).toContain(attendu);
  fireEvent.click(v.getByRole('button', { name: 'Fermer l’historique' }));
  fireEvent.click(v.getByRole('button', { name: /^Tout voir$/ }));
  expect(v.container.querySelector('.kami-dit p')?.textContent).toContain('(12)');
});

it('un merci après zéro résultat reste affectueux et reçoit une nouvelle émotion', async () => {
  const v = await monter();
  fireEvent.click(v.getByLabelText('Lire les réponses à voix haute'));
  await envoyer(v, 'zorglub');
  expect(voix.lire).toHaveBeenLastCalledWith(expect.stringContaining('introuvable'), expect.objectContaining({ emotion: 'rassurante' }));
  await envoyer(v, 'merci');
  expect(voix.lire).toHaveBeenLastCalledWith(expect.stringContaining('Avec plaisir'), expect.objectContaining({ emotion: 'joyeuse' }));
});

it('lit la réponse avancée entière sans ajout oral caché et garde ses annonces', async () => {
  avance.disponible = true;
  const texte = 'Coucou ! Studio Cadre propose 1 piste à Paris. On la regarde ensemble ?';
  avance.demander.mockResolvedValue({ sujet: 'annonces', reponse: texte, annonces: [{ id: 'exemple-6', raison: 'Layout à Paris' }], exact: true, retenu: '' });
  const v = await monter(); await envoyer(v, 'Un poste pour moi');
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  const lu = voix.lire.mock.lastCall?.[0] as string;
  expect(lu.replace(/\s/g, ' ')).toBe(texte);
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
  expect(lu).not.toContain('En tête');
});

it('la panne vocale ne masque aucun texte ni résultat et annonce le repli', async () => {
  const v = await monter(); await envoyer(v, 'layout à Paris en CDI');
  const avant = v.container.querySelector('.kami-dit p')?.textContent;
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  act(() => evenement?.({ etat: 'texte', emotion: 'joyeuse', index: 0, raison: 'sans-voix' }));
  expect(v.getByRole('status').textContent).toContain('On continue à l’écrit');
  expect(v.container.querySelector('.kami-dit p')?.textContent).toBe(avant);
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
  act(() => setStudioSoundEnabled(false));
  expect(v.getByRole('button', { name: 'Écouter la réponse de Kami' }).hasAttribute('disabled')).toBe(true);
});

it('arrête la session possédée au démontage et conserve le choix de lecture', async () => {
  const v = await monter(); fireEvent.click(v.getByLabelText('Lire les réponses à voix haute'));
  await envoyer(v, 'merci'); v.unmount();
  expect(voix.stop).toHaveBeenCalled();
  const suivant = await monter();
  expect((suivant.getByLabelText('Lire les réponses à voix haute') as HTMLInputElement).checked).toBe(true);
});
