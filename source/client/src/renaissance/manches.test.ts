// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { exemples } from '../../../shared/exemples';
import type { OffreAnalysee } from '../../../shared/types';
import { attribuerAura } from './aura';
import { bilan, confronter } from './manches';

const offre: OffreAnalysee = {
  ...exemples.offres[0]!,
  id: 'a',
  description: '',
  datePublication: null,
  contrat: 'Inconnu',
  lieu: { ville: null, pays: null, codePays: null },
  teletravail: 'inconnu',
  analyse: {
    score: 78,
    poseCle: true,
    framesSur24: 19,
    specialites: [],
    specialitePrincipale: null,
    pointsForts: [],
    manques: [],
    plafond: null,
    criteres: [],
  },
};

afterEach(() => localStorage.removeItem('kami-face-a-face-v1'));

it('ne transforme pas une date de collecte en date de publication ni une donnée inconnue en victoire', () => {
  const b: OffreAnalysee = { ...offre, id: 'b', contrat: 'CDI', datePublication: '2026-10-10T12:00:00Z' };
  const m = confronter(offre, b);
  expect(m[1]!.textes[0]).toContain('Lieu non précisé');
  expect(m[2]!.textes[0]).toContain('Contrat non précisé');
  expect(m[2]!.textes[0]).toContain('Salaire non précisé');
  expect(m[4]!.textes[0]).toBe('Date non précisée');
  expect(bilan(m, 5)).toEqual({ points: [0, 0], vainqueur: null });
});

it('additionne les points réellement gagnés, dans les deux sens et au fil des manches', () => {
  const a = { ...offre, datePublication: '2026-10-01T10:00:00Z' };
  const b = {
    ...offre,
    id: 'b',
    analyse: { ...offre.analyse, score: 81 },
    datePublication: '2026-10-02T10:00:00Z',
  };
  const m = confronter(a, b);
  expect(bilan(m, 1)).toEqual({ points: [0, 1], vainqueur: 1 });
  expect(bilan(m, 5)).toEqual({ points: [0, 2], vainqueur: 1 });
  expect(bilan(confronter(b, a), 5)).toEqual({ points: [2, 0], vainqueur: 0 });
});

it('déplace et retire une aura sans toucher aux autres duels ni aux statuts', () => {
  expect(attribuerAura('a', 'b', 'a')).toBe(true);
  expect(attribuerAura('c', 'd', 'c')).toBe(true);
  expect(attribuerAura('a', 'b', 'b')).toBe(true);
  expect(attribuerAura('a', 'b', 'c')).toBe(false);
  expect(JSON.parse(localStorage.getItem('kami-face-a-face-v1')!)).toEqual(['c', 'b']);
  expect(attribuerAura('a', 'b', null)).toBe(true);
  expect(JSON.parse(localStorage.getItem('kami-face-a-face-v1')!)).toEqual(['c']);
});
