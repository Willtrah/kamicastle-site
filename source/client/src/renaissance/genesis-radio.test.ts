import { describe, expect, it, vi } from 'vitest';
import { PISTES_RADIO, couperRadio, formatTempsRadio, pistePrecedente, pisteSuivante } from './genesis-radio';

describe('radio', () => {
  it('cycle : éteinte (-1) vers première piste, puis piste suivante, boucle après la dernière', () => {
    expect(pisteSuivante(-1)).toBe(0);
    expect(pisteSuivante(0)).toBe(1);
    expect(pisteSuivante(PISTES_RADIO.length - 1)).toBe(0);
  });
  it('coupure franche : pause, retour au début, enchaînement automatique retiré', () => {
    const audio = { pause: vi.fn(), currentTime: 42, onended: (() => {}) as HTMLAudioElement['onended'] };
    couperRadio(audio);
    expect(audio.pause).toHaveBeenCalledTimes(1);
    expect(audio.currentTime).toBe(0);
    expect(audio.onended).toBeNull();
  });
  it('précédente : boucle depuis la première et depuis éteinte', () => {
    expect(pistePrecedente(0)).toBe(PISTES_RADIO.length - 1);
    expect(pistePrecedente(-1)).toBe(PISTES_RADIO.length - 1);
    expect(pistePrecedente(3)).toBe(2);
  });
  it('temps player : format m:ss, valeurs invalides à zéro', () => {
    expect(formatTempsRadio(72)).toBe('1:12');
    expect(formatTempsRadio(188)).toBe('3:08');
    expect(formatTempsRadio(Number.NaN)).toBe('0:00');
  });
  it('coupure sans lecteur : aucun crash', () => {
    expect(() => couperRadio(null)).not.toThrow();
  });
});
