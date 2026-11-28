// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { KamiBaladeuse } from './KamiBaladeuse';
import { lireFusion } from '../nexus';
const prive = vi.hoisted(() => ({ admin: false, ouvrir: vi.fn() }));
vi.mock('../studio/Studio', () => ({ useStudio: () => ({ admin: prive.admin }) }));
vi.mock('../studio/Chambre', () => ({ ouvrirTiroirChambre: prive.ouvrir }));
vi.mock('../utils/voix-kami', () => ({ parlerVoixKami: vi.fn(() => () => {}), jouerCarillonKawaii: vi.fn(), choisirCleVoixKami: () => 'aide' }));
vi.mock('../utils/sound', () => ({ playPlaneteBulleSound: vi.fn() }));
class Preference extends EventTarget { matches = false; }
let preference: Preference;
let cache = false;
let compteur = 0;
const frames = new Map<number, FrameRequestCallback>();
const props = { nexus: true, ice: false, dark: true, offres: [], onToggleNexus: vi.fn(), onToggleIce: vi.fn(), onToggleDark: vi.fn() };
beforeEach(() => {
  vi.useFakeTimers(); localStorage.clear(); prive.admin = false; prive.ouvrir.mockClear(); cache = false;
  preference = new Preference(); frames.clear(); compteur = 0;
  vi.stubGlobal('matchMedia', () => preference);
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => cache);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frames.set(++compteur, cb); return compteur; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it('arrête la boucle dès pause, mouvement réduit ou onglet caché', () => {
  const r = render(<KamiBaladeuse {...props} />); expect(frames.size).toBe(1);
  r.rerender(<KamiBaladeuse {...props} pause />); expect(frames.size).toBe(0);
  r.rerender(<KamiBaladeuse {...props} />); expect(frames.size).toBe(1);
  act(() => { preference.matches = true; preference.dispatchEvent(new Event('change')); }); expect(frames.size).toBe(0);
  act(() => { preference.matches = false; preference.dispatchEvent(new Event('change')); }); expect(frames.size).toBe(1);
  act(() => { cache = true; document.dispatchEvent(new Event('visibilitychange')); }); expect(frames.size).toBe(0);
});
it('ouvre au clic clavier et affiche zéro sans inventer 70 offres', () => {
  const r = render(<KamiBaladeuse {...props} />);
  fireEvent.click(r.getByRole('button', {name:/Parler avec Kami/}), {detail:0});
  expect(r.getByRole('dialog')).toBeTruthy();
  expect(r.container.querySelector('.kami-code-banner')?.textContent).toContain('0 offres');
});
it('demande la clé pour évoluer et rejoint le tiroir courrier exact', () => {
  const r = render(<KamiBaladeuse {...props} />);
  fireEvent.click(r.getByRole('button', {name:'Basculer le look Super Kami'}));
  expect(prive.ouvrir).toHaveBeenLastCalledWith('assistante');
  expect(r.container.querySelector('.is-super-kami')).toBeNull();
  fireEvent.click(r.getByRole('button', {name:/Parler avec Kami/}), {detail:0});
  fireEvent.change(r.getByLabelText('Message pour Kami'), {target:{value:'Ouvre mon courrier'}});
  fireEvent.click(r.getByRole('button', {name:'Envoyer'}));
  expect(prive.ouvrir).toHaveBeenLastCalledWith('courrier');
});
it('retire le look privé au verrouillage et agit sur la vraie fusion du Nexus', () => {
  prive.admin = true; const r = render(<KamiBaladeuse {...props} />);
  expect(r.container.querySelector('.is-super-kami')).not.toBeNull();
  prive.admin = false; r.rerender(<KamiBaladeuse {...props} />);
  expect(r.container.querySelector('.is-super-kami')).toBeNull();
  fireEvent.click(r.getByRole('button', {name:/Parler avec Kami/}), {detail:0});
  fireEvent.change(r.getByLabelText('Message pour Kami'), {target:{value:'Remets à zéro'}});
  fireEvent.click(r.getByRole('button', {name:'Envoyer'})); expect(lireFusion()).toBe(0);
});

it('met la petite Kami dans la page et suspend sa boucle pendant la lecture de la scène', () => {
  const escale = document.createElement('div'); document.body.append(escale);
  try {
    const r = render(<KamiBaladeuse {...props} escale={escale} />);
    const bouton = r.getByRole('button', {name:'Ouvrir la discussion avec la petite Kami'});
    expect(escale.contains(bouton)).toBe(true); expect(frames.size).toBe(0);
    fireEvent.click(bouton); expect(r.getByRole('dialog')).toBeTruthy();
    fireEvent.click(r.getByLabelText('Fermer la fenêtre de Kami'));
    r.rerender(<KamiBaladeuse {...props} />); expect(frames.size).toBe(1);
  } finally { escale.remove(); }
});
