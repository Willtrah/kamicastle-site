import { describe, expect, it } from 'vitest';
import { trouverAdnStudio } from './studios-adn';
import { reconnaitreStudioParEntreprise } from './renaissance/studio-sources';

describe('trouverAdnStudio — identité studio et sources (R2)', () => {
  it('reconnaît un studio via un alias confirmé du champ entreprise uniquement', () => {
    const adn = trouverAdnStudio('Fortiche Production', '2D Animator', 'Animation hybride et volume.');
    expect(adn.identifie).toBe(true);
    expect(adn.cleStudio).toBe('fortiche');
    expect(adn.niveauPreuve).toBe('source_publique');
    expect(adn.sourcesPubliques.length).toBeGreaterThan(0);
    expect(adn.sourcesPubliques[0]!.url).toMatch(/^https:\/\//);
    expect(adn.sourcesPubliques[0]!.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(adn.exerciceVirtuo.fictif).toBe(true);
    expect(adn.exerciceVirtuo.etiquette).toContain('Exercice fictif');
  });

  it('ne transforme jamais un autre studio qui cite Arcane, Wakfu, Dofus ou Oggy en Fortiche, Ankama ou Xilam', () => {
    const adnArcane = trouverAdnStudio(
      'Atelier Pixel Nord',
      'Animateur 2D',
      'Nous cherchons une sensibilité proche de Arcane, Wakfu ou Tyler Cross pour notre série.',
    );
    expect(adnArcane.identifie).toBe(false);
    expect(adnArcane.nomStudio).toBe('Atelier Pixel Nord');
    expect(adnArcane.cleStudio).not.toBe('fortiche');
    expect(adnArcane.niveauPreuve).toBe('hypothese_pedagogique');
    expect(adnArcane.sourcesPubliques).toHaveLength(0);

    expect(reconnaitreStudioParEntreprise('Autre Studio Paris')).toBeNull();
  });

  it('reconnaît MadLab Animations comme filiale alias d’Ankama', () => {
    const adn = trouverAdnStudio('MadLab Animations', 'Animateur 2D cut-out', 'Série animée Toon Boom Harmony');
    expect(adn.identifie).toBe(true);
    expect(adn.cleStudio).toBe('ankama');
    expect(adn.pipelineDetail.niveau).toBe('hypothese_pedagogique');
    expect(adn.recrutementDetail.niveau).toBe('source_publique');
    expect(adn.sourcesPubliques.some(s => s.url.includes('recrutement.ankama.com'))).toBe(true);
  });

  it('porte des sources datées pour Xilam et Sun Creature', () => {
    const xilam = trouverAdnStudio('Xilam Animation', 'Animateur cut-out', 'Série 2D');
    expect(xilam.identifie).toBe(true);
    expect(xilam.pipelineDetail.niveau).toBe('source_publique');
    expect(xilam.sourcesPubliques.some(s => s.date === '2025-01-11')).toBe(true);

    const sun = trouverAdnStudio('Sun Creature Studio', 'Layout Posing Artist', 'Série 2D');
    expect(sun.identifie).toBe(true);
    expect(sun.sourcesPubliques.some(s => s.url.includes('suncreature.com'))).toBe(true);
  });

  it('marque explicitement comme hypothèse pédagogique un studio sans source pipeline publiée', () => {
    const bobby = trouverAdnStudio('Bobbypills', 'Animateur 2D', 'Animation cut-out');
    expect(bobby.identifie).toBe(true);
    expect(bobby.pipelineDetail.niveau).toBe('hypothese_pedagogique');
    expect(bobby.recrutementDetail.niveau).toBe('hypothese_pedagogique');
    expect(bobby.niveauPreuve).toBe('hypothese_pedagogique');
  });

  it('génère un exercice fictif orienté vidéo mapping ou layout sans faux partenariat', () => {
    const mapping = trouverAdnStudio('Collectif Lumière (fictif)', 'Concepteur mapping', 'MadMapper et Resolume', 'video_mapping');
    expect(mapping.identifie).toBe(false);
    expect(mapping.nomStudio).toBe('Collectif Lumière');
    expect(mapping.exerciceVirtuo.outil).toBe('table');
    expect(mapping.exerciceVirtuo.fictif).toBe(true);
    expect(mapping.lienAtelier).toBe('#atelier/table');

    const layout = trouverAdnStudio('Collectif Posing', 'Layout Posing', 'Cadrage et décors', 'layout_posing');
    expect(layout.exerciceVirtuo.outil).toBe('table');
    expect(layout.pipelineDetail.niveau).toBe('hypothese_pedagogique');
  });
});
