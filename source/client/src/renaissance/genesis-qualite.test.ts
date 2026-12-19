import { describe, expect, it } from 'vitest';
import { ratioPixelAdapte, ratioPixelInitial } from './genesis-qualite';

describe('qualité nette adaptative Genesis', () => {
  it('démarre nettement au-dessus de l’ancien plafond mobile 1,3', () => {
    expect(ratioPixelInitial(3, true)).toBe(2);
    expect(ratioPixelInitial(2.625, true)).toBe(2);
    expect(ratioPixelInitial(2, false)).toBe(2);
    expect(ratioPixelInitial(3, true, true)).toBe(1.5);
  });

  it('baisse si le téléphone peine et remonte quand il respire', () => {
    expect(ratioPixelAdapte(2, 34, 3, true)).toBe(1.85);
    expect(ratioPixelAdapte(1.85, 45, 3, true)).toBe(1.75);
    expect(ratioPixelAdapte(1.75, 60, 3, true)).toBe(1.89);
    expect(ratioPixelAdapte(1.5, 20, 3, true)).toBe(1.45);
    expect(ratioPixelAdapte(1.95, 60, 3, true)).toBe(2);
  });
});
