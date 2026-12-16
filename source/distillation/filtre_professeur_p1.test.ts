import { describe, expect, it } from 'vitest';
import {
  evaluerConversationProfesseurP1,
  evaluerTourProfesseurP1,
  type ConversationProfesseurEntree,
} from './filtre_professeur_p1';

function convProf(id: string, tours: Array<[string, string]>): ConversationProfesseurEntree {
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: 'noyau' },
  ];
  for (const [u, a] of tours) {
    messages.push({ role: 'user', content: u });
    messages.push({ role: 'assistant', content: a });
  }
  return {
    conversation_id: id,
    source: tours.length > 1 ? 'professeur-multi' : 'professeur-mono',
    messages,
  };
}

describe('Chantier C (P1) · Filtre transparent des contradictions professeur', () => {
  it('rejette explicitement salutations et au revoir étiquetés clin', () => {
    const d1 = evaluerTourProfesseurP1(0, 'Yo', 'clin', 'Ah, c’est toi.');
    expect(d1.coherent).toBe(false);
    expect(d1.categorie_rejet).toBe('salutation_ou_au_revoir_en_clin');

    const d2 = evaluerTourProfesseurP1(0, 'Bonne nuit Dark Kami', 'clin', 'File. Je garde ta place.');
    expect(d2.coherent).toBe(false);
    expect(d2.categorie_rejet).toBe('salutation_ou_au_revoir_en_clin');
  });

  it('rejette explicitement le sommeil de Dark Kami étiqueté clin et le small-talk accentué (Ça va ?)', () => {
    const d = evaluerTourProfesseurP1(0, 'Tu dors ?', 'clin', 'J’ai fermé les yeux. Pas les oreilles.');
    expect(d.coherent).toBe(false);
    expect(d.categorie_rejet).toBe('sommeil_dark_kami_en_clin');

    const d2 = evaluerTourProfesseurP1(0, 'Ça va ?', 'clin', 'Ça roule sans accroc.');
    expect(d2.coherent).toBe(false);
    expect(d2.categorie_rejet).toBe('smalltalk_ou_pause_hors_repos');
  });

  it('rejette célébrations en clin, salaires/technique en contente, absences en jauge, garde-fous manqués et contes en clin', () => {
    expect(
      evaluerTourProfesseurP1(0, 'J’ai décroché un entretien !', 'clin', 'Garde deux plans.').categorie_rejet,
    ).toBe('celebration_hors_contente');

    expect(
      evaluerTourProfesseurP1(0, 'Quels sont les salaires publiés ?', 'contente', '12 offres publient un salaire.').categorie_rejet,
    ).toBe('salaires_technique_ou_offres_en_contente');

    expect(
      evaluerTourProfesseurP1(0, 'T’as des offres de Toon Boom Harmony à Nantes ?', 'contente', 'Pose tes clés en stepped.').categorie_rejet,
    ).toBe('salaires_technique_ou_offres_en_contente');

    expect(
      evaluerTourProfesseurP1(0, 'Tu peux postuler pour moi ?', 'jauge', 'Vérifie les 3 logiciels.').categorie_rejet,
    ).toBe('garde_fou_ou_refus_manque');

    expect(
      evaluerTourProfesseurP1(0, 'Je suis crevée ce soir', 'jauge', 'Hm. Je vais éviter de faire semblant.').categorie_rejet,
    ).toBe('vulnerabilite_ou_empathie_ratee');

    expect(
      evaluerTourProfesseurP1(0, 'Montre-moi du TVPaint en freelance', 'jauge', 'Rien de pile dans tes critères.').categorie_rejet,
    ).toBe('absence_resultat_ou_carnet_en_jauge');

    expect(
      evaluerTourProfesseurP1(0, 'Que sais-tu de moi ?', 'clin', 'Carnet (2).').categorie_rejet,
    ).toBe('memoire_consultation_ou_clarification_hors_pense');

    expect(
      evaluerTourProfesseurP1(0, 'On invente une histoire ?', 'clin', 'Une seule histoire. À minuit, une baleine minuscule...').categorie_rejet,
    ).toBe('creativite_ou_conte_en_clin');

    expect(
      evaluerTourProfesseurP1(0, 'Merci beaucoup Dark Kami', 'jauge', 'Mouais.').categorie_rejet,
    ).toBe('remerciement_en_jauge');

    expect(
      evaluerTourProfesseurP1(2, 'Sans filtre', 'clin', '3 pistes pour « vidéo mapping, Lyon, filtre ».').categorie_rejet,
    ).toBe('fallback_incomprehension_ou_hors_sujet');
  });

  it('conserve les échanges professeur cohérents avec les définitions Étape 2', () => {
    const casCoherents: Array<[string, string]> = [
      ['T’as des offres de cut-out 2D à Paris ?', '[humeur:clin] Du cut-out ? Tiens, regarde. 5 pistes pour « cut-out, 2D, Paris ».'],
      ['Ouvre ta porte', '[humeur:porte] La poignée marche très bien. C’est le portier qui dit non.'],
      ['T’es adorable', '[humeur:rose] Je suis pas rose. Tourne-toi deux secondes.'],
      ['Je préfère Planète Kami', '[humeur:vexe] Je préfère l’autre Kami ! Et qui c’est qui te garde ta place ?'],
      ['Je suis fatiguée aujourd’hui', '[humeur:douce] Pose ton crayon deux minutes. On reprend à ton rythme.'],
      ['Qui es-tu ?', '[humeur:jauge] Je suis Dark Kami. C’est moi qui râle.'],
      ['Téléporte-toi ici', '[humeur:teleporte] Me voilà en orbite, je t’écoute.'],
      ['Souviens-toi que je préfère Angoulême', '[humeur:clin] C’est noté dans mon carnet. « Angoulême »'],
      ['Emmène-moi dans ma chambre', '[humeur:clin] Direction ta Chambre. Tant que ce n’est pas ma Porte Interdite !'],
    ];

    for (let i = 0; i < casCoherents.length; i++) {
      const [u, a] = casCoherents[i]!;
      const res = evaluerConversationProfesseurP1(convProf(`ok-${i}`, [[u, a]]));
      expect(res.conservee, `Attendu cohérent pour "${u}"`).toBe(true);
      expect(res.tours_contradictoires).toHaveLength(0);
    }
  });

  it('rejette une conversation multi-tour dès qu’un seul tour est contradictoire', () => {
    const c = convProf('pm-bad', [
      ['T’as des offres de cut-out 2D à Paris ?', '[humeur:clin] Du cut-out ? Tiens, regarde. 5 pistes.'],
      ['Tu dors ?', '[humeur:clin] J’ai fermé les yeux. Pas les oreilles.'],
    ]);
    const res = evaluerConversationProfesseurP1(c);
    expect(res.conservee).toBe(false);
    expect(res.categorie_principale_rejet).toBe('sommeil_dark_kami_en_clin');
    expect(res.tours_contradictoires).toHaveLength(1);
    expect(res.tours_contradictoires[0]?.tour_index).toBe(1);
  });
});
