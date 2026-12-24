import { describe, expect, it, vi } from 'vitest';
import { PISTES_RADIO, couperRadio, pisteSuivante } from './genesis-radio';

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
  it('coupure sans lecteur : aucun crash', () => {
    expect(() => couperRadio(null)).not.toThrow();
  });
});
