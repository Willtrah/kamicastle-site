import { expect, it } from 'vitest';
import { ouvertureBoucheKami, preparerParoleKami } from './parole-kami';
import { chercher, comprendre, emotionRecherche, reponse } from './dialogue-planete';

it('préserve mot pour mot noms, négations, chiffres, pourcentages et réponse longue', () => {
  const texte = '  Coucou ! Studio Éclat à Angoulême : 3 offres, 72,5 %. Aucun CDI. ' + 'Une piste douce pour toi. '.repeat(60);
  const segments = preparerParoleKami(texte, 'joyeuse');
  expect(segments.map(s => s.texte).join('')).toBe(texte);
  expect(segments.every(s => texte.slice(s.debut, s.debut + s.texte.length) === s.texte)).toBe(true);
  expect(segments.every(s => s.texte.length <= 180)).toBe(true);
  const mot = 'é'.repeat(250) + ' 😊';
  expect(preparerParoleKami(mot).map(s => s.texte).join('')).toBe(mot);
  expect(preparerParoleKami('')).toEqual([]);
});

it('garde une émotion rassurante en absence de résultat et joyeuse pour un merci', () => {
  expect(emotionRecherche(chercher([], comprendre('cut-out à Paris')))).toBe('rassurante');
  const merci = chercher([], comprendre('merci'));
  expect(emotionRecherche(merci)).toBe('joyeuse');
  expect(reponse(merci)).toContain('Avec plaisir');
  expect(emotionRecherche(chercher([], comprendre('tout voir')))).toBe('douce');
  expect(preparerParoleKami('On essaie ensemble ?', 'rassurante')[0]?.emotion).toBe('rassurante');
  expect(preparerParoleKami('Et toi ?', 'douce')[0]?.emotion).toBe('curieuse');
});

it('ferme la bouche au repos, en pause et en mouvement réduit, même pendant la parole', () => {
  const e = { active: true, emotion: 'douce' as const, impulsion: 100 };
  expect(ouvertureBoucheKami(e, 100, false)).toBe(1);
  expect(ouvertureBoucheKami(e, 500, false)).toBe(0.25);
  expect(ouvertureBoucheKami(e, 100, true)).toBe(0);
  expect(ouvertureBoucheKami({ ...e, active: false }, 100, false)).toBe(0);
});
