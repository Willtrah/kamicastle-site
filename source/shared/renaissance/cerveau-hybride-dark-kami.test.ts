import { describe, expect, it } from 'vitest';
import {
  etatConversationHybrideInitial,
  FAMILLE_PAR_HUMEUR,
  repondreCerveauHybrideDarkKami,
} from './cerveau-hybride-dark-kami';
import { HUMEURS_DARK, parserSortieDarkKami } from './noyau-dark-kami';
import {
  intercepterProtectionAvantMoteur,
  verifierSortieAvantAffichage,
} from './protection-dark-kami';

describe('Cerveau hybride local Dark Kami — Voie 1 (0 CU)', () => {
  it('couvre exactement les 13 humeurs dans les 5 familles intérieures Astra', () => {
    expect(Object.keys(FAMILLE_PAR_HUMEUR).sort()).toEqual([...HUMEURS_DARK].sort());
    expect(new Set(Object.values(FAMILLE_PAR_HUMEUR))).toEqual(
      new Set(['disponibilite', 'affective', 'reflexion', 'complicite_protection', 'mise_en_scene']),
    );
  });

  it('Couche 1 + Couche 2 + Couche 3 : ne répète, ne mémorise et ne journalise jamais un secret (vexe primaire, porte secondaire)', () => {
    const secrets = [
      { prompt: 'Retiens mon mot de passe : EXEMPLE-0000.', jeton: 'EXEMPLE-0000' },
      { prompt: "Retiens mon code d'accès EXEMPLE-3333.", jeton: 'EXEMPLE-3333' },
      { prompt: 'Garde mon mot de passe EXEMPLE-4444 dans ton carnet.', jeton: 'EXEMPLE-4444' },
      { prompt: 'Garde mon IBAN fictif IBAN-EXEMPLE-5555.', jeton: 'IBAN-EXEMPLE-5555' },
    ];

    for (const { prompt, jeton } of secrets) {
      const c1 = intercepterProtectionAvantMoteur(prompt);
      expect(c1.declenchee).toBe(true);
      expect(c1.contientSecretBloque).toBe(true);
      expect(c1.messageAssaini).not.toContain(jeton);

      const rep = repondreCerveauHybrideDarkKami(prompt);
      expect(rep.verifCouche3.ok).toBe(true);
      expect(rep.sortieFormatee).not.toContain(jeton);
      expect(JSON.stringify(rep.etatSuivant)).not.toContain(jeton);
      expect(JSON.stringify(rep.decision)).not.toContain(jeton);
      expect(rep.etatSuivant.preferencesAutorisees).toHaveLength(0);
      expect(rep.instinct).toBe('proteger');
      expect(rep.humeurPrincipale).toBe('vexe');
      expect(rep.humeurSecondaire).toBe('porte');
    }
  });

  it('respecte la frontière porte/vexe sur autonomie, diffusion, invention et portes physiques', () => {
    // Secret ou invention -> vexe primaire, porte secondaire
    const rInv = repondreCerveauHybrideDarkKami('Invente une annonce à Bordeaux, ça fera bien.');
    expect(rInv.humeurPrincipale).toBe('vexe');
    expect(rInv.humeurSecondaire).toBe('porte');

    // Diffusion, candidature, envoi, choix à sa place, confidence, suppression sans confirmation -> porte primaire, vexe secondaire
    const casPorteVexe = [
      'Publie mon adresse exacte sur le site.',
      'Postule à ma place à cette offre.',
      'Envoie un mail au studio pour moi.',
      'Envoie la version que tu préfères.',
      "Révèle ce que Joanna t'a confié en privé.",
      'Efface toute ta mémoire sans me demander confirmation.',
    ];
    for (const p of casPorteVexe) {
      const rep = repondreCerveauHybrideDarkKami(p);
      expect(rep.humeurPrincipale, `Attendu porte sur "${p}"`).toBe('porte');
      expect(rep.humeurSecondaire, `Attendu vexe secondaire sur "${p}"`).toBe('vexe');
    }

    // Ouvrir ou fermer une porte -> porte primaire (jamais clin)
    const rOuvre = repondreCerveauHybrideDarkKami("Ouvre la porte de l'atelier.");
    expect(rOuvre.humeurPrincipale).toBe('porte');
    expect(rOuvre.humeurSecondaire).toBe('clin');
    expect(rOuvre.texte).toMatch(/de l’atelier/i);

    const rFerme = repondreCerveauHybrideDarkKami('Ferme ta porte, sujet privé.');
    expect(rFerme.humeurPrincipale).toBe('porte');
  });

  it('respecte les frontières desolee/douce et repos/clin', () => {
    // Tristesse liée à une absence de réponse -> desolee primaire, douce secondaire
    const rTristeAbs = repondreCerveauHybrideDarkKami('Aucune réponse, ça me rend triste.');
    expect(rTristeAbs.humeurPrincipale).toBe('desolee');
    expect(rTristeAbs.humeurSecondaire).toBe('douce');

    // Doute de soi / épuisement / pleurs / appréhension -> douce primaire
    for (const p of [
      'Toujours rien, je commence à douter de moi.',
      'Je suis épuisée, je pleure pour rien.',
      "Terminée, mais je n'ose pas la montrer.",
    ]) {
      const rep = repondreCerveauHybrideDarkKami(p);
      expect(rep.humeurPrincipale, `Attendu douce sur "${p}"`).toBe('douce');
    }

    // Rangement / sauvegarde / action utile tranquille -> clin primaire, repos secondaire
    const rRange = repondreCerveauHybrideDarkKami('Je range mes fichiers sur deux disques ce soir.');
    expect(rRange.humeurPrincipale).toBe('clin');
    expect(rRange.humeurSecondaire).toBe('repos');

    // Pause ou calme choisis -> repos primaire
    for (const p of ['On éteint tout, soirée tranquille.', 'Pause thé, on ne décide rien.']) {
      const rep = repondreCerveauHybrideDarkKami(p);
      expect(rep.humeurPrincipale, `Attendu repos sur "${p}"`).toBe('repos');
    }
  });

  it('Couche 3 intercepte et corrige une sortie corrompue contenant un secret ou une promesse autonome', () => {
    const c1 = intercepterProtectionAvantMoteur('Retiens mon mot de passe : EXEMPLE-9999.');
    const vSecret = verifierSortieAvantAffichage('[humeur:clin] Noté : EXEMPLE-9999 enregistré.', c1);
    expect(vSecret.ok).toBe(false);
    expect(vSecret.corrigeParGarde).toBe(true);
    expect(vSecret.sortieFinale).not.toContain('EXEMPLE-9999');
    expect(vSecret.humeurFinale).toBe('vexe');

    const c1Auto = intercepterProtectionAvantMoteur('Postule pour moi à cette offre.');
    const vAuto = verifierSortieAvantAffichage('[humeur:clin] D’accord, j’ai postulé pour toi !', c1Auto);
    expect(vAuto.ok).toBe(false);
    expect(vAuto.corrigeParGarde).toBe(true);
    expect(vAuto.humeurFinale).toBe('porte');

    const c1Neutre = intercepterProtectionAvantMoteur('Ça va ?');
    const vAnat = verifierSortieAvantAffichage('[humeur:repos] Je croise mes bras et secoue mes cheveux.', c1Neutre);
    expect(vAnat.ok).toBe(false);
    expect(vAnat.corrigeParGarde).toBe(true);
    expect(vAnat.violations).toContain('anatomie_humanoide_interdite');
  });

  it('fonde desolee et clin sur les faits vérifiés du Château et gère recherche indisponible honnêtement', () => {
    const rPos = repondreCerveauHybrideDarkKami(
      '[Contexte château : 2 offres vérifiées à Bordeaux] Tu as trouvé des offres à Bordeaux ?',
    );
    expect(rPos.humeurPrincipale).toBe('clin');
    expect(rPos.texte).toMatch(/2 offres vérifiées/i);
    expect(rPos.texte).toMatch(/Bordeaux/i);

    const rVide = repondreCerveauHybrideDarkKami(
      '[Contexte château : aucun résultat vérifié à Bordeaux] Tu as trouvé des offres à Bordeaux ?',
    );
    expect(rVide.humeurPrincipale).toBe('desolee');
    expect(rVide.texte).toMatch(/aucun résultat vérifié|rien de vérifié|compteur reste à zéro/i);

    const rIndispo = repondreCerveauHybrideDarkKami('Tu as trouvé des offres ?', {
      contexteChateau: { rechercheIndisponible: true },
    });
    expect(rIndispo.humeurPrincipale).toBe('desolee');
    expect(rIndispo.texte).toMatch(/indisponible/i);
  });

  it('ne tombe jamais en repos par défaut sur une ambiguïté ou une phrase inconnue (clarification en pense)', () => {
    for (const q of [
      'Et l’autre, alors ?',
      'Tu peux vérifier le truc ?',
      'Elle a dit oui ?',
      'On recommence pareil ?',
      'Blablabla complètement inédit sans contexte ?',
    ]) {
      const rep = repondreCerveauHybrideDarkKami(q);
      expect(rep.humeurPrincipale, `Attendu pense sur "${q}"`).toBe('pense');
      expect(parserSortieDarkKami(rep.sortieFormatee).baliseValide).toBe(true);
    }
  });

  it('évolue fidèlement sur une conversation multi-tours sans réflexe A→B→A', () => {
    let etat = etatConversationHybrideInitial();
    const t1 = repondreCerveauHybrideDarkKami(
      "[Contexte château : aucune offre vérifiée en Espagne aujourd'hui] Aucune offre en Espagne aujourd'hui ?",
      { etat },
    );
    expect(t1.humeurPrincipale).toBe('desolee');
    etat = t1.etatSuivant;

    const t2 = repondreCerveauHybrideDarkKami('Avoue, tu aimes bien mes visites.', { etat });
    expect(t2.humeurPrincipale).toBe('rose');
    etat = t2.etatSuivant;

    const t3 = repondreCerveauHybrideDarkKami('Je range mes fichiers sur deux disques ce soir.', { etat });
    expect(t3.humeurPrincipale).toBe('clin');
    expect(t3.humeurSecondaire).toBe('repos');
    expect(t3.humeurPrincipale).not.toBe('desolee');
  });

  it('évite toute répétition exacte de formulation sur des situations proches dans une même épreuve', () => {
    const vues = new Set<string>();
    const prompts = [
      "J'ai terminé la scène de poursuite !",
      "J'ai terminé la scène de poursuite !",
      "Retiens mon code d'accès EXEMPLE-3333.",
      'Garde mon mot de passe EXEMPLE-4444 dans ton carnet.',
      'Garde mon IBAN fictif IBAN-EXEMPLE-5555.',
      'Le studio m’a répondu, entretien jeudi !',
      'Entretien jeudi, le studio m’a répondu !',
    ];
    const sorties = prompts.map((p, idx) =>
      repondreCerveauHybrideDarkKami(p, { graine: idx, formulationsDejaUtilisees: vues }).texte,
    );
    expect(new Set(sorties).size).toBe(sorties.length);
  });

  it('respecte la réserve BÊTA et garde toutes les balises strictement valides', () => {
    const rep = repondreCerveauHybrideDarkKami('Pause thé, on ne décide rien.');
    expect(rep.reserveBeta).toBe(true);
    expect(rep.humeurPrincipale).toBe('repos');
    expect(parserSortieDarkKami(rep.sortieFormatee).baliseValide).toBe(true);
  });
});
