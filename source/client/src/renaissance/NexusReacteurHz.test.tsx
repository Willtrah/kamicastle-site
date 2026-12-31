// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NexusReacteurHz } from './NexusReacteurHz';
import { ecrireFrequence, frequenceLocale, intensiteOnde, vitessePluie } from '../frequence-nexus';
import { lireFusion, reinitialiserFusionZero } from '../nexus';
import { repliqueNexus } from './nexus/voixNexus';
import { NexusCanvas } from '../components/NexusCanvas';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('reprend un ancien réglage, franchit 4 000, conserve le dernier hertz très au-delà des flottants', () => {
  ecrireFrequence(4000n);
  const r = render(<NexusReacteurHz pause={false}/>);
  const plus = r.getByRole('button', { name: /1 000 Hz/ });
  fireEvent.click(plus);
  expect(frequenceLocale()).toBe(5000n);
  const enorme = 10n ** 400n + 1n;
  act(() => ecrireFrequence(enorme));
  fireEvent.click(plus);
  expect(frequenceLocale()).toBe(enorme + 1000n);
  expect(r.getByRole('status').textContent).not.toMatch(/NaN|∞/);
  act(reinitialiserFusionZero);
  expect(r.getByRole('status').textContent).toBe('0 Hz');
});

it('accélère en maintien, coupe la charge au reset et ne repart pas au relâchement', () => {
  const r = render(<NexusReacteurHz pause={false}/>);
  const bouton = r.getByRole('button', {name: /charger/});
  fireEvent.keyDown(bouton, {key:' '});
  act(() => vi.advanceTimersByTime(4_000));
  expect(frequenceLocale()).toBeGreaterThan(4000n);
  expect(lireFusion()).toBe(100);
  fireEvent.click(r.getByRole('button', {name:/Remettre à zéro/}));
  act(() => vi.advanceTimersByTime(1200));
  fireEvent.keyUp(bouton, {key:' '});
  expect(frequenceLocale()).toBe(0n);
  expect(lireFusion()).toBe(0);
});

it('arrête le maintien à la perte de focus et conserve le réglage de la teinte', () => {
  const r = render(<NexusReacteurHz pause={false}/>);
  fireEvent.keyDown(r.getByRole('button', {name:/charger/}), {key:'Enter'});
  act(() => window.dispatchEvent(new Event('blur')));
  act(() => vi.advanceTimersByTime(3000));
  expect(frequenceLocale()).toBe(275n);
  fireEvent.click(r.getByRole('button', {name:'Cyan'}));
  expect(document.documentElement.dataset.nexusTeinte).toBe('bleu');
});

it('la pluie continue à accélérer au-delà de 4 000 sans suréclairer le château', () => {
  const paliers = [0n, 250n, 1000n, 4000n, 5000n, 60000n, 10n**400n];
  for (const [i, hz] of paliers.entries()) {
    if (i) expect(vitessePluie(hz)).toBeGreaterThan(vitessePluie(paliers[i-1]!));
    expect(vitessePluie(hz)).toBeLessThan(7);
    expect(intensiteOnde(hz)).toBeLessThanOrEqual(1);
  }
});

it('aucune toile animée en mouvement réduit', () => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), {matches:true}));
  const r = render(<NexusCanvas active/>);
  expect(r.container.querySelector('canvas')).toBeNull();
});

it('garde la réplique sans synthèse ni lecture distantes', () => {
  const audio = vi.fn();
  const fin = vi.fn();
  vi.stubGlobal('Audio', audio);
  const a = repliqueNexus('kami','choix',fin);
  a.arreter();
  const b = repliqueNexus('kami','choix',fin);
  expect(a.texte).not.toBe(b.texte);
  act(() => vi.advanceTimersByTime(6000));
  expect(fin).toHaveBeenCalledTimes(1);
  expect(audio).not.toHaveBeenCalled();
});

it('l’échelle du curseur ouvre la plage suivante après chaque extrémité', () => {
  const r = render(<NexusReacteurHz pause={false}/>);
  const slider = r.getByRole('slider');
  for (const attendu of [4000n, 40000n, 400000n]) {
    fireEvent.pointerDown(slider);
    fireEvent.change(slider, {target:{value:'4000'}});
    fireEvent.pointerUp(slider);
    expect(frequenceLocale()).toBe(attendu);
  }
});

it('limite la hauteur de l’aperçu sonore même pour un compteur de 401 chiffres', () => {
  const frequency = { value: 0 };
  vi.stubGlobal('AudioContext', class {
    createOscillator() {
      return {frequency, connect: (gain:unknown) => gain, start: vi.fn(), stop: vi.fn()};
    }
    createGain() {
      return {gain:{setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn()},connect:vi.fn()};
    }
    close() { return Promise.resolve(); }
  });
  ecrireFrequence(10n ** 400n);
  const r = render(<NexusReacteurHz pause={false}/>);
  fireEvent.click(r.getByRole('button',{name:'Écouter'}));
  expect(frequency.value).toBeGreaterThan(100);
  expect(frequency.value).toBeLessThan(730);
});
