import { describe, expect, it } from 'vitest';
import { briefV1Schema, lienOffre } from './brief';
import fictif from './brief-fictif.json';
import { nouvelleSession, transition } from './session';

const date = '2026-12-03T00:00:00.000Z';

describe('brief pédagogique v1', () => {
  it('conserve une copie indépendante et figée de la fixture étiquetée', () => {
    const entree = structuredClone(fictif);
    const s = nouvelleSession('session-fictive', entree, date);
    entree.etapes[0]!.libelle = 'Consigne modifiée';
    entree.provenance.presetVersion++;
    expect(s.brief).toEqual(fictif);
    expect(s.brief.titre).toMatch(/fictif/i);
    for (const valeur of [s, s.brief, s.brief.provenance, s.brief.etapes, s.brief.etapes[0], s.etapesCochees])
      expect(Object.isFrozen(valeur)).toBe(true);
    const suivante = transition(s, 0, { type: 'reprendre' }, date);
    expect(s.etat).toBe('brouillon');
    expect(suivante.brief).toEqual(s.brief);
    expect(lienOffre(s.brief)).toBe('#offre/offre-fictive-silhouette');
  });

  it('admet les deux outils et distingue exercice, offre, déduction et preuve éditoriale', () => {
    for (const provenance of [
      fictif.provenance, { type: 'offre', date: '2026-12-03' }, { type: 'deduction', date: '2026-12-03' },
      { type: 'source-verifiee', date: '2026-12-03', sourceRef: 'registre-12' },
    ]) {
      expect(briefV1Schema.parse({ ...fictif, outil: 'pose-cle', objectif: 'Cadrer en 3/4.', provenance }).provenance)
        .toEqual(provenance);
    }
  });

  it('refuse les champs hors contrat, les versions inconnues et les étapes non identifiables', () => {
    const premiere = fictif.etapes[0]!;
    const invalides = [
      { version: 2 }, { offreId: '' }, { outil: '#atelier/table' }, { titre: ' ' }, { etapes: [] },
      { etapes: [premiere, premiere] }, { etapes: [{ ...premiere, id: '' }] },
      { etapes: Array.from({ length: 25 }, (_, n) => ({ ...premiere, id: 'pas-' + n })) },
      { description: 'Texte brut' }, { contacts: [] }, { chemin: 'dessin.png' }, { score: 100 },
      { etapes: [{ ...premiere, email: 'test@example.invalid' }] },
      { provenance: { ...fictif.provenance, date: '2026-02-31' } },
      { provenance: { type: 'source-verifiee', date: '2026-12-03' } },
      { provenance: { type: 'preset-pedagogique', date: '2026-12-03' } },
    ];
    for (const changement of invalides)
      expect(briefV1Schema.safeParse({ ...fictif, ...changement }).success, JSON.stringify(changement)).toBe(false);
  });

  it('écarte les contacts et les chemins même placés dans un libellé autorisé', () => {
    for (const objectif of [
      'Écrire à test@example.invalid', 'Appeler le 01 02 03 04 05', 'Ouvrir https://example.invalid',
      'Charger C:\\atelier\\dessin.png', 'Ouvrir ../dessin', 'Lire /tmp/dessin', 'Prendre dessin.png',
      'Ouvrir projet/dessin', 'Contacter @compte', 'Une ligne\npuis la description',
    ]) expect(briefV1Schema.safeParse({ ...fictif, objectif }).success, objectif).toBe(false);
  });
});
