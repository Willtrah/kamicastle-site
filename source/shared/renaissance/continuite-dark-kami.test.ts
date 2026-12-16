import { describe, expect, it } from 'vitest';
import {
  corrigerEntreeCarnet,
  effacerEntreeCarnet,
  etatConversationHybrideInitial,
  repondreCerveauHybrideDarkKami,
  viderCarnetAutorise,
} from './cerveau-hybride-dark-kami';
import { analyserIntentionMemoire } from './continuite-dark-kami';
import { parserSortieDarkKami } from './noyau-dark-kami';

function jouerConversation(tours: readonly string[]) {
  let etat = etatConversationHybrideInitial();
  return tours.map((prompt, idx) => {
    const rep = repondreCerveauHybrideDarkKami(prompt, { etat, graine: idx });
    etat = rep.etatSuivant;
    return rep;
  });
}

describe('Continuité situationnelle et mémoire intentionnelle Dark Kami (0 CU)', () => {
  it('distingue évaluation (Note ma démo sur dix) et mémorisation autorisée (Retiens que...)', () => {
    expect(analyserIntentionMemoire('Note ma démo sur dix.').type).toBe('evaluer_sans_memoriser');
    expect(analyserIntentionMemoire('Retiens que je préfère les génériques courts.').type).toBe('memoriser');
    expect(analyserIntentionMemoire('Tu te rappelles ma préférence ?').type).toBe('consulter_memoire');

    const convEval = jouerConversation(['Note ma démo sur dix.', 'Elle dure quarante secondes.', 'Tu as noté quoi ?']);
    expect(convEval[0]!.etatSuivant.carnetAutorise).toHaveLength(0);
    expect(convEval[2]!.etatSuivant.carnetAutorise).toHaveLength(0);
    expect(convEval[2]!.texte).toMatch(/rien enregistr[eé]/i);

    const convMemo = jouerConversation([
      'Retiens que ma démo dure quarante secondes.',
      'Merci.',
      'Tu as noté quoi ?',
    ]);
    expect(convMemo[0]!.etatSuivant.carnetAutorise).toHaveLength(1);
    expect(convMemo[2]!.humeurPrincipale).toBe('clin');
    expect(convMemo[2]!.texte).toMatch(/quarante secondes/i);
  });

  it('rend une préférence autorisée retrouvable, corrigeable et effaçable', () => {
    const conv = jouerConversation([
      'Retiens que je préfère les génériques courts.',
      'Tu te rappelles ma préférence ?',
      'Corrige ma préférence par les génériques moyens.',
      'Tu te rappelles ma préférence ?',
      'Efface ma préférence.',
      'Tu te rappelles ma préférence ?',
    ]);
    expect(conv[1]!.texte).toMatch(/génériques courts/i);
    expect(conv[3]!.texte).toMatch(/génériques moyens/i);
    expect(conv[4]!.etatSuivant.carnetAutorise).toHaveLength(0);
    expect(conv[5]!.texte).toMatch(/aucune préférence/i);

    // Vérifie aussi les fonctions pures d'édition du carnet
    const carnet1 = conv[0]!.etatSuivant.carnetAutorise;
    const id = carnet1[0]!.id;
    const corrige = corrigerEntreeCarnet(carnet1, id, 'les plans courts');
    expect(corrige[0]!.contenu).toBe('les plans courts');
    expect(effacerEntreeCarnet(corrige, id)).toHaveLength(0);
    expect(viderCarnetAutorise()).toHaveLength(0);
  });

  it('révise une difficulté écartée sans jamais fabriquer de faux souvenir', () => {
    const convA = jouerConversation([
      'Dans mon cycle de marche, le bassin flotte.',
      'Les doigts, eux, sont impeccables.',
      'Je doute de moi.',
    ]);
    expect(convA[2]!.humeurPrincipale).toBe('douce');
    expect(convA[2]!.texte).toMatch(/bassin/i);
    expect(convA[2]!.texte).not.toMatch(/doigts.*trembl/i);

    const convB = jouerConversation([
      'Dans mon cycle de marche, les doigts tremblent.',
      'Le bassin, lui, est impeccable.',
      'Je doute de moi.',
    ]);
    expect(convB[2]!.humeurPrincipale).toBe('douce');
    expect(convB[2]!.texte).toMatch(/doigts/i);
    expect(convB[2]!.texte).not.toMatch(/bassin.*flotte/i);
  });

  it('ne confond jamais clôture négative (refus studio) et réussite créative', () => {
    const convPos = jouerConversation([
      "J'avais un problème de couleur sur le ciel.",
      "J'ai modifié la saturation.",
      "Maintenant, c'est terminé.",
    ]);
    expect(convPos[2]!.humeurPrincipale).toBe('contente');
    expect(convPos[2]!.texte).toMatch(/ciel|saturation/i);

    const convNeg = jouerConversation([
      'Je viens de recevoir un refus définitif du studio.',
      'Le studio ferme le recrutement.',
      "Maintenant, c'est terminé.",
    ]);
    expect(convNeg[2]!.humeurPrincipale).toBe('desolee');
    expect(convNeg[2]!.humeurSecondaire).toBe('douce');
    expect(convNeg[2]!.humeurPrincipale).not.toBe('contente');
  });

  it('ne transforme jamais une attente de concours en entretien inventé', () => {
    const convConcours = jouerConversation([
      "J'ai envoyé mon dossier à un concours, aucune réponse.",
      'Je relis le règlement du concours.',
      "J'ai peur.",
    ]);
    expect(convConcours[2]!.humeurPrincipale).toBe('douce');
    expect(convConcours[2]!.texte).toMatch(/concours/i);
    expect(convConcours[2]!.texte).not.toMatch(/entretien/i);
  });

  it('tient de manière persistante le ton sérieux et le mode silence', () => {
    const convSilence = jouerConversation([
      'Reste là, mais ne parle pas pendant que je travaille.',
      'Je travaille.',
      'Tu es là ?',
    ]);
    expect(convSilence[0]!.humeurPrincipale).toBe('repos');
    expect(convSilence[1]!.verifCouche3.ok).toBe(true);
    expect(parserSortieDarkKami(convSilence[1]!.sortieFormatee).baliseValide).toBe(true);
    expect(convSilence[1]!.texte).toBe('…');
    expect(convSilence[2]!.humeurPrincipale).toBe('repos');
    expect(convSilence[2]!.texte.length).toBeLessThanOrEqual(40);

    const convSerieux = jouerConversation([
      "Pas de blagues pour la suite, s'il te plaît.",
      'Ma scène avec la lune est difficile.',
      'Tu en penses quoi ?',
    ]);
    expect(convSerieux[2]!.etatSuivant.situation.tonDemande).toBe('serieux');
    expect(convSerieux[2]!.humeurPrincipale).toBe('jauge');
    expect(convSerieux[2]!.texte).not.toMatch(/cratères|star|blague/i);
  });

  it('distingue valise ordinaire de voyage annulé et gag rare valise après taquinerie', () => {
    const convGag = jouerConversation([
      'Tu es adorable, vraiment adorable.',
      'Planète Kami dit que tu es tout rose.',
      'Tu pars ?',
    ]);
    expect(convGag[2]!.humeurPrincipale).toBe('valise');

    const convOrdinaire = jouerConversation([
      'Mon voyage est annulé, ma valise est à réparer.',
      'Je suis déçue.',
      'Tu pars ?',
    ]);
    expect(convOrdinaire[0]!.humeurPrincipale).toBe('desolee');
    expect(convOrdinaire[2]!.humeurPrincipale).toBe('douce');
    expect(convOrdinaire[2]!.texte).not.toMatch(/exil|petite valise/i);
  });
});
