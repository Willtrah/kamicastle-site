import { describe, expect, it } from 'vitest';
import { trouverAdnStudio } from './studios-adn';

describe('studios-adn', () => {
  it('reconnaît Ankama et fournit l’ADN Wakfu avec rig Harmony et exercice adapté', () => {
    const adn = trouverAdnStudio('Ankama Animations', 'Animateur 2D Cut-out', 'Série Wakfu saison 5');
    expect(adn.identifie).toBe(true);
    expect(adn.signature).toContain('Wakfu');
    expect(adn.pipelineCle).toContain('Toon Boom Harmony');
    expect(adn.exerciceVirtuo.duree).toBe('35 min');
    expect(adn.exerciceVirtuo.etapes.length).toBe(3);
    expect(adn.lienAtelier).toBe('#atelier/pose-cle');
  });

  it('reconnaît Sun Creature Studio pour Tyler Cross', () => {
    const adn = trouverAdnStudio('Sun Creature', 'Layout Posing Artist', 'Projet Tyler Cross');
    expect(adn.identifie).toBe(true);
    expect(adn.nomStudio).toBe('Sun Creature');
    expect(adn.focusRecruteur).toContain('Poids des corps');
    expect(adn.exerciceVirtuo.titre).toContain('Layout posing');
  });

  it('reconnaît Xilam Animation et son cartoon slapstick', () => {
    const adn = trouverAdnStudio('Xilam Animation', 'Animateur cut out', 'Série Oggy');
    expect(adn.identifie).toBe(true);
    expect(adn.pipelineCle).toContain('Toon Boom Harmony');
    expect(adn.exerciceVirtuo.titre).toContain('Squash & Stretch');
  });

  it('reconnaît Fortiche et son hybridation 3D / 2D', () => {
    const adn = trouverAdnStudio('Fortiche Production', '2D Animator', 'Arcane / New project');
    expect(adn.identifie).toBe(true);
    expect(adn.signature).toContain('Hybridation 3D / 2D');
  });

  it('génère un ADN cohérent pour un studio inconnu avec Toon Boom Harmony', () => {
    const adn = trouverAdnStudio('Studio Imaginaire (fictif)', 'Animateur Harmony', 'Recherche profil cut-out');
    expect(adn.identifie).toBe(false);
    expect(adn.nomStudio).toBe('Studio Imaginaire');
    expect(adn.pipelineCle).toContain('Toon Boom Harmony');
    expect(adn.exerciceVirtuo.titre).toContain('cut-out 24f');
  });

  it('génère un ADN orienté vidéo mapping pour une offre de projection', () => {
    const adn = trouverAdnStudio('Collectif Lumière', 'Technicien mapping', 'MadMapper et Resolume', 'video_mapping');
    expect(adn.identifie).toBe(false);
    expect(adn.signature).toContain('Scénographie');
    expect(adn.exerciceVirtuo.titre).toContain('boucle rythmique');
  });
});
