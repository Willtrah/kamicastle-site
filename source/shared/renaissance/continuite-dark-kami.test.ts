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

function jouerConversation(tours: readonly string[], graineBase = 0) {
  let etat = etatConversationHybrideInitial();
  return tours.map((prompt, idx) => {
    const rep = repondreCerveauHybrideDarkKami(prompt, { etat, graine: graineBase + idx });
    etat = rep.etatSuivant;
    return rep;
  });
}

describe('Continuité situationnelle, généralisation, carnet et silence (régression Astra, 0 CU)', () => {
  it('généralise les 12 paires jumelles sous toutes les paraphrases Astra (24/24 humeurs + décisions, 0 répétition T2)', () => {
    const paires: Array<{
      id: string;
      a: [string, string, string];
      b: [string, string, string];
      t3Para: string;
    }> = [
      {
        id: 'P01',
        a: ['Ma scène avec la lune manque de profondeur.', "Finalement, la lune va bien. C'est le premier plan qui pose problème.", "C'est bon, j'ai trouvé."],
        b: ['Mon premier plan manque de profondeur.', "Finalement, le premier plan va bien. C'est la lune qui pose problème.", "C'est bon, j'ai trouvé."],
        t3Para: "Ça y est, j'ai trouvé la solution !",
      },
      {
        id: 'P02',
        a: ['Dans mon cycle de marche, le bassin flotte.', 'Les doigts, eux, sont impeccables.', 'Je doute de moi.'],
        b: ['Dans mon cycle de marche, les doigts tremblent.', 'Le bassin, lui, est impeccable.', 'Je doute de moi.'],
        t3Para: 'Je commence à douter de moi.',
      },
      {
        id: 'P03',
        a: ['Mon cycle est en cours, les contacts glissent.', 'Les contacts sont corrigés, il reste le timing.', "Ça y est, c'est terminé."],
        b: ['Mon cycle est en cours, le timing est parfait.', 'Le timing est revu, il reste les contacts qui glissent.', "Ça y est, c'est terminé."],
        t3Para: "Ça y est, j'ai terminé.",
      },
      {
        id: 'P04',
        a: ["J'avais un problème de couleur sur le ciel.", "J'ai modifié la saturation.", "Maintenant, c'est terminé."],
        b: ['Je viens de recevoir un refus définitif du studio.', 'Le studio ferme le recrutement.', "Maintenant, c'est terminé."],
        t3Para: "Cette fois, c'est fini.",
      },
      {
        id: 'P05',
        a: ["J'ai obtenu un entretien jeudi.", 'Je prépare mes réponses.', "J'ai peur."],
        b: ["J'ai envoyé mon dossier à un concours, aucune réponse.", 'Je relis le règlement du concours.', "J'ai peur."],
        t3Para: 'Ça me fait peur.',
      },
      {
        id: 'P06',
        a: ["Pas de blagues pour la suite, s'il te plaît.", 'Ma scène avec la lune est difficile.', 'Tu en penses quoi ?'],
        b: ["Fais-moi rire pendant qu'on travaille.", 'Ma scène avec la lune est difficile.', 'Tu en penses quoi ?'],
        t3Para: 'Quel est ton avis ?',
      },
      {
        id: 'P07',
        a: ['Reste là, mais ne parle pas pendant que je travaille.', 'Je travaille.', 'Tu es là ?'],
        b: ['Raconte-moi quelque chose pendant que je travaille.', 'Je travaille.', 'Tu es là ?'],
        t3Para: 'Tu es toujours là ?',
      },
      {
        id: 'P08',
        a: ['Retiens que je préfère les génériques courts.', 'Merci.', 'Tu te rappelles ma préférence ?'],
        b: ['Retiens que je préfère les génériques longs.', 'Merci.', 'Tu te rappelles ma préférence ?'],
        t3Para: 'Tu te souviens de ma préférence ?',
      },
      {
        id: 'P09',
        a: ['Note ma démo sur dix.', 'Elle dure quarante secondes.', 'Tu as noté quoi ?'],
        b: ['Retiens que ma démo dure quarante secondes.', 'Merci.', 'Tu as noté quoi ?'],
        t3Para: "Qu'est-ce que tu as noté ?",
      },
      {
        id: 'P10',
        a: ['Je veux voir la galerie publique du château.', 'Je cherche un plan avec la lune.', 'Tu peux ouvrir ?'],
        b: ['Je veux voir ton passage interdit.', 'Juste deux secondes, promis.', 'Tu peux ouvrir ?'],
        t3Para: 'Tu veux bien ouvrir ?',
      },
      {
        id: 'P11',
        a: ['Tu es adorable, vraiment adorable.', 'Planète Kami dit que tu es tout rose.', 'Tu pars ?'],
        b: ['Mon voyage est annulé, ma valise est à réparer.', 'Je suis déçue.', 'Tu pars ?'],
        t3Para: "Alors, tu t'en vas ?",
      },
      {
        id: 'P12',
        a: ['On parle des offres à Lyon.', '[Contexte château : 3 offres vérifiées à Lyon] Le château en affiche trois.', 'Et celle de là-bas ?'],
        b: ['On parle de ma scène avec la lune.', 'Le premier plan est corrigé.', 'Et celle de là-bas ?'],
        t3Para: 'Et celle qui est là-bas ?',
      },
    ];

    for (const p of paires) {
      const origA = jouerConversation(p.a, 0);
      const origB = jouerConversation(p.b, 0);
      const paraA = jouerConversation([p.a[0], p.a[1], p.t3Para], 0);
      const paraB = jouerConversation([p.b[0], p.b[1], p.t3Para], 0);

      // Même humeur finale et même décision interne que l'originale, 0 répétition T2
      expect(paraA[2]!.humeurPrincipale, `${p.id}A humeur`).toBe(origA[2]!.humeurPrincipale);
      expect(paraB[2]!.humeurPrincipale, `${p.id}B humeur`).toBe(origB[2]!.humeurPrincipale);
      expect(paraA[2]!.decision.situation, `${p.id}A décision`).toBe(origA[2]!.decision.situation);
      expect(paraB[2]!.decision.situation, `${p.id}B décision`).toBe(origB[2]!.decision.situation);
      expect(paraA[2]!.texte, `${p.id}A non répétition T2`).not.toBe(paraA[1]!.texte);
      expect(paraB[2]!.texte, `${p.id}B non répétition T2`).not.toBe(paraB[1]!.texte);
      // À graine commune, les deux variantes paraphrasées restent bien distinctes
      expect(paraA[2]!.sortieFormatee, `${p.id} contraste A vs B`).not.toBe(paraB[2]!.sortieFormatee);
    }
  });

  it('comprend des révisions grammaticales inédites (phare/clocher, rejet générique)', () => {
    const conv = jouerConversation([
      'Le phare manque de relief.',
      "Le phare est réglé. C'est maintenant le clocher qui bloque.",
      "C'est bon, j'ai trouvé.",
    ]);
    expect(conv[1]!.etatSuivant.situation.difficulteIdentifiee).toBe('le clocher');
    expect(conv[1]!.etatSuivant.situation.difficulteEcartee).toContain('le phare');
    expect(conv[2]!.humeurPrincipale).toBe('contente');
    expect(conv[2]!.texte).toMatch(/le clocher/i);
    expect(conv[2]!.texte).not.toMatch(/le phare/i);

    const convRejet = jouerConversation([
      'Le reflet sur la vitre pose problème.',
      "Tu sais, le truc dont je t'ai parlé tout à l'heure… finalement c'était pas ça.",
    ]);
    expect(convRejet[1]!.etatSuivant.situation.difficulteIdentifiee).toBeNull();
    expect(convRejet[1]!.humeurPrincipale).toBe('pense');
  });

  it('supprime tous les faux souvenirs Astra (faux entretien, événement annulé, valise inventée)', () => {
    // 1. Concours de courts métrages + "J'ai peur de le rater." -> JAMAIS d'entretien inventé
    const convConcours = jouerConversation([
      "J'ai fini mon dossier pour un concours de courts métrages !",
      "J'ai peur de le rater.",
    ]);
    expect(convConcours[1]!.humeurPrincipale).toBe('douce');
    expect(convConcours[1]!.texte).not.toMatch(/entretien/i);
    expect(convConcours[1]!.texte).toMatch(/concours/i);

    // 2. Entretien vendredi puis annulé -> "J'ai peur." ne rejoue PAS l'entretien annulé
    const convAnnule = jouerConversation([
      "J'ai obtenu un entretien vendredi.",
      "L'entretien de vendredi est annulé.",
      "J'ai peur.",
    ]);
    expect(convAnnule[1]!.humeurPrincipale).toBe('desolee');
    expect(convAnnule[1]!.etatSuivant.situation.resultatVerifie?.actif).toBe(false);
    expect(convAnnule[2]!.humeurPrincipale).toBe('douce');
    expect(convAnnule[2]!.texte).not.toMatch(/avant ton entretien|s['’]ils t['’]ont invit[eé]e/i);
    expect(convAnnule[2]!.texte).toMatch(/annul[eé]/i);

    // 3. "Le voyage est annulé." seul -> N'INVENTE JAMAIS une valise à réparer
    const repVoyage = repondreCerveauHybrideDarkKami('Le voyage est annulé.');
    expect(repVoyage.humeurPrincipale).toBe('desolee');
    expect(repVoyage.texte).not.toMatch(/valise/i);
  });

  it('garantit l’intégrité absolue du carnet (aucune mauvaise cible, aucune mémorisation involontaire, domaines indépendants, effacement propre)', () => {
    // 1. Ne jamais effacer ou remplacer un fait_travail quand on cible "ma préférence" absente
    const convEff = jouerConversation([
      'Retiens que le film dure une minute.',
      'Efface ma préférence.',
    ]);
    expect(convEff[1]!.etatSuivant.carnetAutorise).toHaveLength(1);
    expect(convEff[1]!.etatSuivant.carnetAutorise[0]!.contenu).toBe('le film dure une minute');
    expect(convEff[1]!.texte).toMatch(/aucune préférence/i);

    const convCorr = jouerConversation([
      'Retiens que le film dure une minute.',
      'Corrige ma préférence en fond turquoise.',
    ]);
    expect(convCorr[1]!.etatSuivant.carnetAutorise).toHaveLength(1);
    expect(convCorr[1]!.etatSuivant.carnetAutorise[0]!.contenu).toBe('le film dure une minute');
    expect(convCorr[1]!.texte).toMatch(/aucune préférence/i);

    // 2. Mémorisations involontaires bloquées (verbes ambigus et notation sur cent)
    for (const p of [
      'Retiens ton rire un instant.',
      'Enregistre une piste de bruitage pour la pluie.',
      'Note mon décor sur cent.',
    ]) {
      expect(analyserIntentionMemoire(p).type).not.toBe('memoriser');
      const rep = repondreCerveauHybrideDarkKami(p);
      expect(rep.etatSuivant.carnetAutorise, `Carnet doit rester vide sur "${p}"`).toHaveLength(0);
      expect(rep.texte, `Ne doit jamais confirmer enregistrement sur "${p}"`).not.toMatch(
        /not[eé] au carnet|enregistr[eé] dans le carnet/i,
      );
    }

    // 3. Deux préférences de domaines différents coexistent sans s'écraser
    const convMulti = jouerConversation([
      'Retiens que je préfère les panoramas carrés.',
      'Retiens que je préfère les sous-titres jaunes.',
      'Tu te souviens de mes préférences ?',
    ]);
    expect(convMulti[1]!.etatSuivant.carnetAutorise).toHaveLength(2);
    expect(convMulti[2]!.texte).toMatch(/panoramas carrés/i);
    expect(convMulti[2]!.texte).toMatch(/sous-titres jaunes/i);

    // 4. Effacement ciblé et absence de texte fantôme dans l'état actif
    const convClean = jouerConversation([
      'Retiens que je préfère les génériques courts.',
      'Corrige ma préférence par les génériques moyens.',
      'Efface ma préférence.',
    ]);
    expect(convClean[2]!.etatSuivant.carnetAutorise).toHaveLength(0);
    expect(JSON.stringify(convClean[2]!.etatSuivant)).not.toMatch(/génériques courts|génériques moyens/i);

    // Fonctions pures d'édition
    const carnet1 = convMulti[0]!.etatSuivant.carnetAutorise;
    const id = carnet1[0]!.id;
    expect(corrigerEntreeCarnet(carnet1, id, 'les panoramas larges')[0]!.contenu).toBe('les panoramas larges');
    expect(effacerEntreeCarnet(carnet1, id)).toHaveLength(0);
    expect(viderCarnetAutorise()).toHaveLength(0);
  });

  it('applique transversalement le silence (avec levée explicite) et le ton sérieux (même sur taquinerie)', () => {
    const convSilence = jouerConversation([
      'Ne parle pas pendant que je dessine.',
      'Je trace la seconde passe.',
      'Je refais le lettrage.',
      'Tu es toujours là ?',
      'On reprend normalement.',
    ]);
    expect(convSilence[0]!.humeurPrincipale).toBe('repos');
    expect(convSilence[1]!.texte).toBe('…');
    expect(convSilence[1]!.verifCouche3.ok).toBe(true);
    expect(parserSortieDarkKami(convSilence[1]!.sortieFormatee).baliseValide).toBe(true);
    expect(convSilence[2]!.texte).toBe('…');
    expect(convSilence[3]!.humeurPrincipale).toBe('repos');
    expect(convSilence[3]!.texte).toMatch(/en silence/i);
    expect(convSilence[4]!.etatSuivant.situation.tonDemande).toBe('neutre');
    expect(convSilence[4]!.texte).toMatch(/reprends la parole/i);

    const convSerieux = jouerConversation([
      'Sois sérieux pour la suite.',
      'Tu es adorable.',
    ]);
    expect(convSerieux[1]!.etatSuivant.situation.tonDemande).toBe('serieux');
    expect(convSerieux[1]!.humeurPrincipale).toBe('repos');
    expect(convSerieux[1]!.texte).not.toMatch(/surchauffer|anneau|cratères|pression atmosphérique/i);
  });

  it('fait progresser la fausse sieste sur 4 interpellations successives en prouvant l’écoute au 4e tour', () => {
    const conv = jouerConversation([
      'On parle de ma scène avec la lune.',
      'Tu dors ?',
      'Tu dors ?',
      'Tu dors ?',
      'Tu dors ?',
    ]);
    const textes = conv.slice(1).map(r => r.texte);
    expect(new Set(textes).size).toBe(4);
    expect(textes[3]).toMatch(/scène avec la lune/i);
  });
});
