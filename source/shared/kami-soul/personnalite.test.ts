import { expect, it } from 'vitest';
import { emotionContexteKami } from './personnalite';
import { chercher, comprendre, emotionRecherche, reponse } from '../dialogue-planete';
import { ouvertureBoucheKami, preparerParoleKami, prosodieKami, visageParoleKami } from '../parole-kami';

it('répond au compliment et au découragement sans inventer de relation passée', () => {
  const compliment = chercher([], comprendre('tu es adorable'));
  expect(compliment.demande.criteres).toEqual([]);
  expect(emotionRecherche(compliment)).toBe('timide');
  expect(reponse(compliment)).toContain('merci');
  const peine = chercher([], comprendre('je suis découragée'));
  expect(emotionRecherche(peine)).toBe('rassurante');
  expect(reponse(peine)).toContain('un critère à la fois');
  expect(reponse(chercher([], comprendre('salut')))).not.toMatch(/retrouver|souviens|manqu/);
});

it('ne transforme pas un compliment avec critères emploi en conversation hors sujet', () => {
  const d = comprendre('tu es adorable, cherche du layout à Paris en CDI');
  expect(d.criteres.map(c => c.cle)).toEqual(['specialite:layout_posing', 'lieu:ville:paris', 'contrat:CDI']);
  expect(comprendre('un univers adorable').criteres.some(c => c.cle === 'theme:mignon')).toBe(true);
  const r = chercher([], d);
  expect(emotionRecherche(r)).toBe('rassurante');
  expect(reponse(r)).toContain('Rien pour');
  expect(emotionContexteKami({ type: 'offre', nouvelle: false })).toBe('douce');
  expect(emotionContexteKami({ type: 'offre', nouvelle: true })).toBe('surprise');
});

it('présente une émotion aussi sans voix, bouche fermée ; garde le contexte d’une question délicate', () => {
  const etat = { active: false, emotion: 'timide' as const, impulsion: 100 };
  expect(visageParoleKami(etat, 200)?.rougeur).toBeGreaterThan(0);
  expect(ouvertureBoucheKami(etat, 200, false)).toBe(0);
  expect(visageParoleKami(etat, 3400)).toBeNull();
  expect(visageParoleKami({ ...etat, active: true }, 3400)).not.toBeNull();
  expect(ouvertureBoucheKami({ ...etat, active: true }, 200, true)).toBe(0);
  for (const emotion of ['timide', 'rassurante', 'surprise'] as const) {
    expect(preparerParoleKami('On regarde ensemble ?', emotion)[0]?.emotion).toBe(emotion);
    expect(prosodieKami(emotion, 'vivant').rate).toBeLessThan(1.15);
  }
});

it('accueille une nouvelle annoncée et garde les négations, souhaits et questions distincts', () => {
  const recherche = chercher([], comprendre('Bonne nouvelle, on m’a proposé un entretien !'));
  expect(emotionRecherche(recherche)).toBe('joyeuse');
  expect(reponse(recherche)).toContain('un entretien');
  for (const texte of ['Je n’ai pas eu un entretien', 'Si j’ai eu un entretien ?', 'Je voudrais un entretien', 'J’ai eu un entretien ?']) {
    expect(comprendre(texte).intention).not.toBe('entretien-obtenu');
  }
});
