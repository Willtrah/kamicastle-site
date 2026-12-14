import { expect, it } from 'vitest';
import { cycle, poseDuCycle } from './aller-retour';
it('conserve les extrémités une seule fois en lecture comme en export', () => {
  expect(cycle(6, true)).toBe(10);
  expect(Array.from({ length: 7 }, (_, i) => poseDuCycle(i, 4, true))).toEqual([0, 1, 2, 3, 2, 1, 0]);
  expect(poseDuCycle(5, 1, true)).toBe(0);
  expect(poseDuCycle(5, 4, false)).toBe(1);
});
