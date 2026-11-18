import { expect, it } from 'vitest';
import { intentionScene, reactionScene } from './personnages';
it('fait passer Dark du bâillement au faux sommeil puis à un clin d’œil, et distingue le compliment', () => {
  expect(reactionScene('dark',intentionScene('Tu dors ?')).poses.map(p=>p.pose)).toEqual(['baille','dort','ecoute','clin','repos']);
  expect(reactionScene('dark',intentionScene('Tu es adorable')).poses.map(p=>p.pose)).toContain('rose');
  expect(reactionScene('planete','compliment').texte).not.toBe(reactionScene('dark','compliment').texte);
});
