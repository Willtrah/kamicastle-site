import { describe, expect, it } from 'vitest';
import { analyserOffre } from '../../collector/scoring/score';
import { profil } from '../profil-joanna';
import type { Offre, OffreAnalysee } from '../types';
import {
  PRESETS_REVOIR_SI,
  STOCKAGE_REVOIR_SI,
  aNouvelleObservation,
  creerQuestionRevoirSi,
  ecrireQuestionsRevoirSi,
  extrairePassageVerbatim,
  lireQuestionsRevoirSi,
  synchroniserObservation,
} from './revoir-si';

function creerOffreTest(description: string, id = 'studio-sillage-01'): OffreAnalysee {
  const base: Offre = {
    id,
    titre: 'Animateur / Animatrice 2D Cut-out',
    entreprise: 'Studio Sillage',
    lieu: { ville: 'Genève', pays: 'Suisse', codePays: 'CH' },
    contrat: 'CDD',
    teletravail: 'hybride',
    dateCollecte: '2026-12-05T09:00:00.000Z',
    datePublication: '2026-12-05T08:00:00.000Z',
    urlOrigine: 'https://studio-sillage.test/offre-01',
    sources: [{ sourceId: 'sillage', nom: 'Studio Sillage', url: 'https://studio-sillage.test/offre-01', vuLe: '2026-12-05T09:00:00.000Z' }],
    description,
    contacts: [],
    dureeLibelle: null,
    experienceLibelle: null,
    contactsNote: null,
    origine: 'reelle',
  };
  return { ...base, analyse: analyserOffre(base, profil) };
}

describe('revoir-si · moteur de décision en suspens', () => {
  it('extrait un passage verbatim pertinent sans reformuler la source', () => {
    const desc =
      'Studio indépendant basé à Genève. Un extrait d’animation est demandé. Les études personnelles sont admises pour cette sélection. Contrat de 6 mois.';
    const extrait = extrairePassageVerbatim(desc, PRESETS_REVOIR_SI[0]!.question);
    expect(extrait).toContain('Les études personnelles sont admises');
  });

  it('ajoute une nouvelle observation datée uniquement lorsque le texte de l’offre change', () => {
    const v1 = creerOffreTest('Un extrait d’animation est demandé.');
    const q1 = creerQuestionRevoirSi(v1, PRESETS_REVOIR_SI[0]!.question, '2026-12-05T09:00:00.000Z');
    expect(q1.observations).toHaveLength(1);
    expect(aNouvelleObservation(q1)).toBe(false);

    // Même texte -> aucune duplication d'observation
    const meme = synchroniserObservation(q1, v1, '2026-12-05T11:00:00.000Z');
    expect(meme.modifiee).toBe(false);
    expect(meme.entree.observations).toHaveLength(1);

    // Texte modifié à 16h -> seconde observation datée conservée à côté de la première
    const v2 = creerOffreTest('Les études personnelles sont admises pour cette sélection.');
    const maj = synchroniserObservation(q1, v2, '2026-12-05T16:00:00.000Z');
    expect(maj.modifiee).toBe(true);
    expect(maj.entree.observations).toHaveLength(2);
    expect(maj.entree.observations[0]!.extrait).toContain('Un extrait d’animation est demandé.');
    expect(maj.entree.observations[1]!.extrait).toContain('Les études personnelles sont admises');
    expect(aNouvelleObservation(maj.entree)).toBe(true);
  });

  it('persiste sous kami-revoir-si-v1 sans jamais altérer les autres clés de localStorage', () => {
    const mem = new Map<string, string>([['kami-table-lumineuse-v1', '{"v":1,"intact":true}']]);
    const storage: Pick<Storage, 'getItem' | 'setItem'> = {
      getItem: k => mem.get(k) ?? null,
      setItem: (k, v) => {
        mem.set(k, v);
      },
    };
    const offre = creerOffreTest('Poste Harmony 2D à Paris.');
    const q = creerQuestionRevoirSi(offre, 'Le contrat est-il en CDD ?', '2026-12-05T10:00:00.000Z');
    expect(ecrireQuestionsRevoirSi(storage, { [offre.id]: q })).toBe(true);
    expect(mem.has(STOCKAGE_REVOIR_SI)).toBe(true);
    expect(mem.get('kami-table-lumineuse-v1')).toBe('{"v":1,"intact":true}');

    const relu = lireQuestionsRevoirSi(storage);
    expect(relu.erreur).toBe('');
    expect(relu.registre[offre.id]?.question).toBe('Le contrat est-il en CDD ?');
  });
});
