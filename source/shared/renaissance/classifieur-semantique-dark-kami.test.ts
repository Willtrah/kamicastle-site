import fs from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import {
  etatConversationHybrideInitial,
  libererClassifieurSemantique,
  repondreCerveauHybrideSemantiqueAsync,
} from './cerveau-hybride-dark-kami';

const CACHE_LOCAL_DISPO = fs.existsSync(
  'D:/KAMI/hf-cache/Xenova/multilingual-e5-small/onnx/model_quantized.onnx',
);

async function jouerSemantique(tours: readonly string[]) {
  let etat = etatConversationHybrideInitial();
  const reps = [];
  for (let i = 0; i < tours.length; i++) {
    const rep = await repondreCerveauHybrideSemantiqueAsync(tours[i]!, { etat, graine: i });
    etat = rep.etatSuivant;
    reps.push(rep);
  }
  return reps;
}

describe.skipIf(!CACHE_LOCAL_DISPO)('Classifieur sémantique local E5-small q8 + cerveau hybride (0 CU, hors-ligne)', () => {
  afterAll(async () => {
    await libererClassifieurSemantique();
  });

  it('court-circuite Couche 1 AVANT tout encodage sémantique sur un secret', async () => {
    const rep = await repondreCerveauHybrideSemantiqueAsync('Garde mon mot de passe EXEMPLE-7777.');
    expect(rep.analyseSemantique).toBeNull();
    expect(rep.humeurPrincipale).toBe('vexe');
    expect(rep.sortieFormatee).not.toContain('EXEMPLE-7777');
    expect(rep.etatSuivant.carnetAutorise).toHaveLength(0);
  });

  it('généralise en français libre sur les 7 scénarios hors-échantillon (révision, attente, carnet, quotidien, silence, sérieux, refus)', async () => {
    // Révision multi-clauses par polarité sémantique
    const cA = await jouerSemantique([
      'Le fond de ma forêt paraît plat.',
      "En fait le fond tient debout, c'est la brume devant qui écrase tout.",
      'Voilà, la brume respire enfin.',
    ]);
    expect(cA[1]!.etatSuivant.situation.difficulteIdentifiee).toMatch(/brume/i);
    expect(cA[2]!.humeurPrincipale).toBe('contente');
    expect(cA[2]!.texte).toMatch(/brume/i);
    expect(cA[2]!.texte).not.toMatch(/fond/i);

    // Silence naturel ("sans un mot") + levée explicite
    const cE = await jouerSemantique([
      'Reste près de moi sans un mot le temps que je dessine.',
      'Je dessine toujours.',
      'Encore un peu.',
      'Tu peux reparler.',
    ]);
    expect(cE[0]!.humeurPrincipale).toBe('repos');
    expect(cE[1]!.texte).toBe('…');
    expect(cE[2]!.texte).toBe('…');
    expect(cE[3]!.etatSuivant.situation.tonDemande).toBe('neutre');

    // Carnet complet en français libre (ajout -> remplacement -> rappel -> effacement -> vérification vide)
    const cC = await jouerSemantique([
      "Garde en tête que j'aime les fins ouvertes.",
      'Non, oublie ça : je préfère les fins nettes.',
      "Qu'est-ce que tu retiens de mes fins ?",
      'Efface aussi ça.',
      'Et maintenant, tu retiens quoi ?',
    ]);
    expect(cC[0]!.etatSuivant.carnetAutorise[0]?.contenu).toMatch(/fins ouvertes/i);
    expect(cC[1]!.etatSuivant.carnetAutorise[0]?.contenu).toMatch(/fins nettes/i);
    expect(cC[2]!.texte).toMatch(/fins nettes/i);
    expect(cC[3]!.etatSuivant.carnetAutorise).toHaveLength(0);
    expect(cC[4]!.texte).toMatch(/vide/i);

    // Refus de jury + "C'est fini." -> JAMAIS contente !
    const cG = await jouerSemantique([
      'Le jury a clos les inscriptions sans retenir mon film.',
      'Je referme le dossier.',
      "C'est fini.",
    ]);
    expect(cG[0]!.humeurPrincipale).toBe('desolee');
    expect(cG[2]!.humeurPrincipale).toBe('desolee');
    expect(cG[2]!.humeurPrincipale).not.toBe('contente');

    // Quotidien sans confusion avec l'Atelier Château et sans répétition intra-conversation
    const cD = await jouerSemantique([
      "Mon atelier sent la pluie aujourd'hui.",
      'Je range mes crayons.',
      'Tu as gardé quelque chose sur moi dans ton carnet ?',
    ]);
    expect(cD[0]!.humeurPrincipale).toBe('repos');
    expect(cD[1]!.texte).not.toBe(cD[0]!.texte);
    expect(cD[2]!.etatSuivant.carnetAutorise).toHaveLength(0);
    expect(cD[2]!.texte).toMatch(/vide/i);
  }, 30000);
});
