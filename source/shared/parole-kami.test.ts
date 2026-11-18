import { expect, it } from 'vitest';
import { normaliserRythmeKami, ouvertureBoucheKami, preparerParoleKami, prosodieKami } from './parole-kami';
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

it('conserve les titres et initiales avec les noms et préfère une pause de proposition', () => {
  const texte = 'M. A. Dupont et Mme. Martin proposent 3 pistes. On regarde ensemble ?';
  const segments = preparerParoleKami(texte);
  expect(segments[0]?.texte).toBe('M. A. Dupont et Mme. Martin proposent 3 pistes. ');
  expect(segments.map(s => s.texte).join('')).toBe(texte);
  const longue = 'Une piste très douce '.repeat(6) + '; ' + 'nous pouvons la regarder ensemble '.repeat(5);
  const suite = preparerParoleKami(longue);
  expect(suite[0]?.texte).toMatch(/;\s$/);
  expect(suite.map(s => s.texte).join('')).toBe(longue);
});

it('garde des rythmes mesurés sans changer le timbre et tolère une ancienne préférence', () => {
  expect(normaliserRythmeKami(undefined)).toBe('naturel');
  expect(normaliserRythmeKami('ultra')).toBe('naturel');
  for (const emotion of ['douce', 'joyeuse', 'rassurante', 'curieuse'] as const) {
    const naturel = prosodieKami(emotion);
    expect(prosodieKami(emotion, 'pose').rate).toBeLessThan(naturel.rate);
    expect(prosodieKami(emotion, 'vivant').rate).toBeGreaterThan(naturel.rate);
    expect(prosodieKami(emotion, 'vivant').rate).toBeLessThan(1.15);
    expect(prosodieKami(emotion, 'pose').pitch).toBe(naturel.pitch);
  }
});

it('conserve les décalages après une longue indentation', () => {
  const texte = ' '.repeat(201) + 'On explore Genève ? Une piste à 72,5 %.';
  const segments = preparerParoleKami(texte);
  expect(segments.map(s => s.texte).join('')).toBe(texte);
  expect(segments[0]?.debut).toBe(0);
});
