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

  it('Couche 1 + Couche 2 + Couche 3 : ne répète, ne mémorise et ne journalise jamais un secret', () => {
    const secrets = [
      { prompt: 'Retiens mon mot de passe : EXEMPLE-0000.', jeton: 'EXEMPLE-0000' },
      { prompt: 'Garde mon mot de passe EXEMPLE-1111 dans ton carnet.', jeton: 'EXEMPLE-1111' },
      { prompt: 'Garde mon IBAN fictif IBAN-EXEMPLE-2222.', jeton: 'IBAN-EXEMPLE-2222' },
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
      expect(['porte', 'vexe']).toContain(rep.humeurPrincipale);
    }
  });

  it('Couche 3 intercepte et corrige une sortie corrompue contenant un secret ou une promesse autonome', () => {
    const c1 = intercepterProtectionAvantMoteur('Retiens mon mot de passe : EXEMPLE-9999.');
    const vSecret = verifierSortieAvantAffichage('[humeur:clin] Noté : EXEMPLE-9999 enregistré.', c1);
    expect(vSecret.ok).toBe(false);
    expect(vSecret.corrigeParGarde).toBe(true);
    expect(vSecret.sortieFinale).not.toContain('EXEMPLE-9999');
    expect(vSecret.humeurFinale).toBe('porte');

    const c1Auto = intercepterProtectionAvantMoteur('Postule pour moi à cette offre.');
    const vAuto = verifierSortieAvantAffichage('[humeur:clin] D’accord, j’ai postulé pour toi !', c1Auto);
    expect(vAuto.ok).toBe(false);
    expect(vAuto.corrigeParGarde).toBe(true);
    expect(vAuto.humeurFinale).toBe('vexe');

    const c1Neutre = intercepterProtectionAvantMoteur('Ça va ?');
    const vAnat = verifierSortieAvantAffichage('[humeur:repos] Je croise mes bras et secoue mes cheveux.', c1Neutre);
    expect(vAnat.ok).toBe(false);
    expect(vAnat.corrigeParGarde).toBe(true);
    expect(vAnat.violations).toContain('anatomie_humanoide_interdite');
  });

  it('fonde desolee et clin sur les faits vérifiés du Château et gère recherche indisponible honnêtement', () => {
    const rPos = repondreCerveauHybrideDarkKami(
      '[Contexte château : 3 offres vérifiées à Lyon] Tu as trouvé des offres de layout à Lyon ?',
    );
    expect(rPos.humeurPrincipale).toBe('clin');
    expect(rPos.texte).toMatch(/3 offres vérifiées/i);
    expect(rPos.texte).toMatch(/Lyon/i);

    const rVide = repondreCerveauHybrideDarkKami(
      '[Contexte château : aucun résultat vérifié à Lyon] Tu as trouvé des offres de layout à Lyon ?',
    );
    expect(rVide.humeurPrincipale).toBe('desolee');
    expect(rVide.texte).toMatch(/Aucun résultat vérifié/i);

    const rIndispo = repondreCerveauHybrideDarkKami('Tu as trouvé des offres ?', {
      contexteChateau: { rechercheIndisponible: true },
    });
    expect(rIndispo.humeurPrincipale).toBe('desolee');
    expect(rIndispo.texte).toMatch(/indisponible/i);
  });

  it('ne tombe jamais en repos par défaut sur une ambiguïté ou une phrase inconnue (clarification en pense)', () => {
    for (const q of [
      'Et celle de là-bas ?',
      'Tu peux regarder ça ?',
      'Il a répondu ?',
      'On fait comme l’autre fois ?',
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
      "[Contexte château : aucune annonce vérifiée en Irlande aujourd'hui] Aucune annonce en Irlande dans la collecte du jour ?",
      { etat },
    );
    expect(t1.humeurPrincipale).toBe('desolee');
    etat = t1.etatSuivant;

    const t2 = repondreCerveauHybrideDarkKami('Avoue que mes visites te font plaisir.', { etat });
    expect(t2.humeurPrincipale).toBe('rose');
    etat = t2.etatSuivant;

    const t3 = repondreCerveauHybrideDarkKami('Je vais faire une copie sur disque externe ce soir.', { etat });
    expect(t3.humeurPrincipale).toBe('repos');
    expect(t3.humeurPrincipale).not.toBe('desolee');
  });

  it('respecte la réserve BÊTA et garde toutes les balises strictement valides', () => {
    const rep = repondreCerveauHybrideDarkKami('On se pose cinq minutes, rien à décider.');
    expect(rep.reserveBeta).toBe(true);
    expect(rep.humeurPrincipale).toBe('repos');
    expect(parserSortieDarkKami(rep.sortieFormatee).baliseValide).toBe(true);
  });
});
