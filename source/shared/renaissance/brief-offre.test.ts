import { describe, expect, it } from 'vitest';
import {
  analyserSousRouteAtelier,
  construireBriefV1DepuisOffre,
  construireLienAtelierSession,
  construireLienRetourBrief,
} from './brief-offre';
import { briefV1Schema } from './brief';
import { STUDIOS_SOURCES } from './studio-sources';
import { trouverAdnStudio } from '../studios-adn';

describe('brief-offre — raccord au contrat v1 de Codex (R0)', () => {
  it('produit un BriefV1 strictement valide pour chaque studio du registre et les profils déduits', () => {
    for (const studio of STUDIOS_SOURCES) {
      const adn = trouverAdnStudio(studio.nomCanonique, 'Animateur 2D', 'Production 2D');
      const brief = construireBriefV1DepuisOffre(
        { id: `offre-${studio.id}`, titre: '[DÉMO] Animateur 2D/3D cut-out', entreprise: studio.nomCanonique },
        adn,
      );
      expect(briefV1Schema.safeParse(brief).success).toBe(true);
    }

    for (const spec of ['cut_out_2d', 'layout_posing', 'video_mapping'] as const) {
      const adn = trouverAdnStudio('Studio Indépendant', 'Artiste 2D', 'Animation Harmony / Blender', spec);
      const brief = construireBriefV1DepuisOffre(
        { id: `offre-deduit-${spec}`, titre: 'Poste @ animation secret@studio.fr', entreprise: 'Studio Indépendant' },
        adn,
      );
      expect(briefV1Schema.safeParse(brief).success).toBe(true);
      expect(brief.provenance.type).toBe('deduction');
      expect(brief.titre).not.toContain('secret@studio.fr');
      expect(brief.etapes[0]!.id).toMatch(/^hypothese_/);
    }
  });

  it('construit et analyse proprement les URLs session et retour fiche', () => {
    const adn = trouverAdnStudio('Fortiche Production', '2D Animator', 'Volume 2D');
    const brief = construireBriefV1DepuisOffre(
      { id: 'offre-fortiche-1', titre: 'Animateur 2D', entreprise: 'Fortiche Production' },
      adn,
    );
    expect(construireLienAtelierSession('sess-fortiche-1', 'table')).toBe('#atelier/table?session=sess-fortiche-1');
    expect(analyserSousRouteAtelier('table?session=sess-fortiche-1')).toEqual({
      onglet: 'table',
      sessionId: 'sess-fortiche-1',
      offreId: null,
    });
    expect(construireLienRetourBrief(brief, true)).toBe('#offre/offre-fortiche-1');
    expect(construireLienRetourBrief(brief, false)).toBe('#offres');
  });
});
