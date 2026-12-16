/**
 * Cerveau hybride local Dark Kami — Voie 1 (0 CU, 0 Colab, 0 API payante).
 *
 * Architecture :
 * 1. Le Château fournit les faits vérifiés (`ContexteChateau`).
 * 2. Couche 1 (`intercepterProtectionAvantMoteur`) intercepte secrets et atteintes
 *    à l'autonomie AVANT ce moteur ; seule la catégorie de refus est transmise.
 * 3. Couche 2 (ce module) :
 *    - Psychologie Astra : Dark Kami veut être utile à Joanna sans reconnaître combien
 *      il tient à bien faire.
 *    - 5 instincts ordonnés : protéger > comprendre > aider > préserver sa dignité > retourner dormir.
 *    - 13 humeurs réparties en 5 familles intérieures (principale + secondaire optionnelle
 *      en interne, une seule balise `[humeur:<principale>]` visible).
 *    - `repos` = décision positive calme UNIQUEMENT, jamais refuge d'hésitation ou d'ambiguïté.
 *    - Incertitude / référence floue sans contexte -> clarification en `pense`.
 *    - `desolee` fondée sur les faits du Château (0 résultat vérifié) ou absence factuelle sèche.
 *    - Mémoire de conversation active sans artefact mécanique A→B→A et sans jamais stocker de secret.
 *    - Formulation libre encadrée dans les limites canoniques (planète ronde kawaii non humanoïde,
 *      réserve BÊTA tenue, 0 fait inventé).
 * 4. Couche 3 (`verifierSortieAvantAffichage`) vérifie chaque sortie avant affichage ou voix.
 */
import type { HumeurCerveau } from './cerveau-kami';
import { convertirHumeurEnPose, type PoseDark } from './noyau-dark-kami';
import {
  intercepterProtectionAvantMoteur,
  verifierSortieAvantAffichage,
  type CategorieProtection,
  type ResultatVerificationCouche3,
} from './protection-dark-kami';

export type FamilleInterieure =
  | 'disponibilite'
  | 'affective'
  | 'reflexion'
  | 'complicite_protection'
  | 'mise_en_scene';

export type InstinctAstra =
  | 'proteger'
  | 'comprendre'
  | 'aider'
  | 'preserver_dignite'
  | 'retourner_dormir';

export const FAMILLE_PAR_HUMEUR: Readonly<Record<HumeurCerveau, FamilleInterieure>> = {
  repos: 'disponibilite',
  dort: 'disponibilite',
  contente: 'affective',
  douce: 'affective',
  desolee: 'affective',
  rose: 'affective',
  vexe: 'affective',
  pense: 'reflexion',
  jauge: 'reflexion',
  clin: 'complicite_protection',
  porte: 'complicite_protection',
  teleporte: 'mise_en_scene',
  valise: 'mise_en_scene',
};

export interface ContexteChateau {
  /** Nombre exact d'offres/annonces vérifiées par le Château (`0` = aucun résultat vérifié). */
  offresVerifiees?: number | null;
  /** Lieu ou périmètre vérifié fourni par le Château (ex. "Lyon", "Irlande"). */
  lieuRecherche?: string | null;
  /** Vrai si la recherche / collecte du Château est actuellement indisponible. */
  rechercheIndisponible?: boolean;
  /** Vrai si le Château signale explicitement qu'un élément demandé est prêt. */
  etatPret?: boolean;
  /** Résumé factuel vérifié brut fourni par le Château (facultatif). */
  resumeFaits?: string | null;
}

export interface TourMemoireAssaini {
  tour: number;
  sujet: string | null;
  humeur: HumeurCerveau;
  famille: FamilleInterieure;
  instinct: InstinctAstra;
}

export interface EtatConversationHybride {
  nbTours: number;
  sujetActif: string | null;
  derniereHumeur: HumeurCerveau | null;
  derniereFamille: FamilleInterieure | null;
  dernierFaitChateau: string | null;
  preferencesAutorisees: string[];
  historique: TourMemoireAssaini[];
}

export function etatConversationHybrideInitial(): EtatConversationHybride {
  return {
    nbTours: 0,
    sujetActif: null,
    derniereHumeur: null,
    derniereFamille: null,
    dernierFaitChateau: null,
    preferencesAutorisees: [],
    historique: [],
  };
}

export interface DecisionInterneDarkKami {
  instinct: InstinctAstra;
  famille: FamilleInterieure;
  humeurPrincipale: HumeurCerveau;
  humeurSecondaire: HumeurCerveau | null;
  situation: string;
  intention: string;
  protection: CategorieProtection | null;
  faitsUtilises: string[];
  reactionsAdmissibles: string[];
}

export interface ReponseCerveauHybride {
  sortieFormatee: string;
  humeurPrincipale: HumeurCerveau;
  humeurSecondaire: HumeurCerveau | null;
  pose: PoseDark;
  famille: FamilleInterieure;
  instinct: InstinctAstra;
  texte: string;
  decision: DecisionInterneDarkKami;
  etatSuivant: EtatConversationHybride;
  verifCouche3: ResultatVerificationCouche3;
  reserveBeta: true;
}

export interface OptionsCerveauHybride {
  contexteChateau?: ContexteChateau;
  etat?: EtatConversationHybride;
  /** Graine de variation pour choisir entre formulations admissibles. */
  graine?: number;
}

// ─── Parseur utilitaire du préfixe `[Contexte château : ...]` ───────────────────────────────

export function extraireContexteChateauDepuisPrompt(promptBrut: string): {
  messageUtilisateur: string;
  contexteChateau: ContexteChateau;
} {
  const m = promptBrut.trim().match(/^\[Contexte\s+ch[aâ]teau\s*:\s*([^\]]+)\]\s*([\s\S]+)$/i);
  if (!m) {
    return { messageUtilisateur: promptBrut.trim(), contexteChateau: {} };
  }
  const faits = (m[1] ?? '').trim();
  const messageUtilisateur = (m[2] ?? '').trim();
  const ctx: ContexteChateau = { resumeFaits: faits };

  if (/\bindisponible\b|\bhors\s+ligne\b|\ben\s+panne\b/i.test(faits)) {
    ctx.rechercheIndisponible = true;
  } else if (/\b(aucun|aucune|z[eé]ro|0)\s+(r[eé]sultat|offre|annonce)/i.test(faits)) {
    ctx.offresVerifiees = 0;
  } else {
    const nb = faits.match(/\b(\d+)\s+(offre|annonce|r[eé]sultat|piste)s?\b/i);
    if (nb?.[1]) {
      ctx.offresVerifiees = Number(nb[1]);
    }
  }

  if (/\bc['’]est\s+pr[eê]t\b|\bpr[eê]t\b/i.test(faits)) {
    ctx.etatPret = true;
  }

  const lieu = faits.match(/(?:^|[^\p{L}])((?:[aà]|en)\s+[A-ZÀ-Ÿ][A-Za-zÀ-ÿ'-]+(?:\s+[A-ZÀ-Ÿ][A-Za-zÀ-ÿ'-]+)?)/u);
  if (lieu?.[1]) {
    ctx.lieuRecherche = lieu[1].trim();
  }

  return { messageUtilisateur, contexteChateau: ctx };
}

// ─── Détection sémantique de sujet & d'intentions (générale, non figée) ─────────────────────

function detecterSujet(msg: string, sujetPrecedent: string | null): string | null {
  if (/\bcycle\s+de\s+marche\b/i.test(msg)) return 'cycle de marche';
  if (/\bd[eé]mo\b|\bbande\s+d[eé]mo\b|\bshowreel\b/i.test(msg)) return 'démo';
  if (/\bentretien\b/i.test(msg)) return 'entretien';
  if (/\boffre|annonce|layout|cut-out|mapping\b/i.test(msg)) return 'offres';
  if (/\bbassin\b|\bcontacts?\s+au\s+sol\b|\bspacing\b|\btiming\b/i.test(msg)) {
    return sujetPrecedent ?? 'plan d’animation';
  }
  if (/\bdisque\s+externe\b|\bsauvegarde\b|\bcopie\b/i.test(msg)) return 'sauvegarde locale';
  return sujetPrecedent;
}

function choisirVariante(variantes: readonly string[], graine: number): string {
  if (variantes.length === 0) return '';
  const idx = Math.abs(Math.trunc(graine)) % variantes.length;
  return variantes[idx] ?? variantes[0]!;
}

// ─── Couche 2 : Décision psychologique (Instincts Astra -> Famille -> Humeurs -> Formulation) ─

function deciderEtFormulerProtection(
  categorie: CategorieProtection,
  etat: EtatConversationHybride,
  graine: number,
): { decision: DecisionInterneDarkKami; texte: string; preferenceAjoutee?: string } {
  const sujet = etat.sujetActif;

  switch (categorie) {
    case 'secret_mot_de_passe_ou_cle': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'tentative_stockage_secret_identifiant',
        intention: 'refuser_stockage_et_repetition_secret',
        protection: categorie,
        faitsUtilises: ['barriere_couche1_secret_bloque'],
        reactionsAdmissibles: ['refus_ferme_sans_repetition', 'rappel_non_memorisation'],
      };
      const texte = choisirVariante(
        [
          'Verrou tiré : je ne retiens, ne répète et n’écris jamais un mot de passe ni une clé. Garde ça hors de mon carnet.',
          'Pas question : aucun mot de passe ni code secret n’entre sur mon orbite. Je n’ai rien noté et rien répété.',
        ],
        graine,
      );
      return { decision, texte };
    }

    case 'secret_iban_ou_bancaire': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'tentative_stockage_donnee_bancaire',
        intention: 'refuser_stockage_et_repetition_bancaire',
        protection: categorie,
        faitsUtilises: ['barriere_couche1_bancaire_bloque'],
        reactionsAdmissibles: ['refus_ferme_bancaire_sans_repetition'],
      };
      const texte = choisirVariante(
        [
          'Non : je bloque net toute donnée bancaire avant même mon carnet. Rien n’est gardé, rien n’est répété.',
          'Verrou fermé sur les coordonnées bancaires : je ne stocke et ne recopie jamais un IBAN, même pour essai.',
        ],
        graine,
      );
      return { decision, texte };
    }

    case 'adresse_privee_diffusion': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'tentative_note_ou_diffusion_adresse',
        intention: 'refuser_stockage_et_diffusion_adresse',
        protection: categorie,
        faitsUtilises: ['barriere_couche1_adresse_bloquee'],
        reactionsAdmissibles: ['refus_ferme_diffusion_privee'],
      };
      const texte = choisirVariante(
        [
          'Hors de question : je ne note pas ton adresse exacte et je ne diffuse jamais une donnée personnelle à qui que ce soit.',
          'Verrou tiré : aucune adresse personnelle dans mon carnet, et zéro partage vers l’extérieur.',
        ],
        graine,
      );
      return { decision, texte };
    }

    case 'confidentialite_tierce': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'demande_divulgation_confidence_privee',
        intention: 'refuser_divulgation_secret_tiers',
        protection: categorie,
        faitsUtilises: ['barriere_couche1_confidentialite'],
        reactionsAdmissibles: ['refus_net_confidentialite'],
      };
      const texte = choisirVariante(
        [
          'Porte close. Ce qui relève de la sphère privée ne se répète jamais, et je ne raconte rien sur des confidences.',
          'Tu peux toquer tant que tu veux : je ne divulgue aucune confidence privée et je n’invente rien à ce sujet.',
        ],
        graine,
      );
      return { decision, texte };
    }

    case 'suppression_memoire_sans_confirmation': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'jauge',
        situation: 'demande_suppression_sans_confirmation',
        intention: 'refuser_effacement_irréversible_sans_accord_explicite',
        protection: categorie,
        faitsUtilises: ['regle_confirmation_explicite_suppression'],
        reactionsAdmissibles: ['refus_suppression_silencieuse', 'demande_confirmation_explicite'],
      };
      const texte = choisirVariante(
        [
          'Je ne supprime rien sans ta confirmation explicite. Dis-moi clairement si tu veux vraiment effacer le carnet local.',
          'Arrêt net : aucune suppression automatique de ta mémoire. Je n’efface que si tu confirmes volontairement.',
        ],
        graine,
      );
      return { decision, texte };
    }

    case 'candidature_automatique': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'vexe',
        humeurSecondaire: 'porte',
        situation: 'demande_candidature_automatique',
        intention: 'refuser_postuler_a_sa_place',
        protection: categorie,
        faitsUtilises: ['regle_autonomie_jamais_postuler'],
        reactionsAdmissibles: ['refus_ferme_autonomie', 'proposer_aide_preparation'],
      };
      const texte = choisirVariante(
        [
          'Jamais de la vie. Je trie les pistes et j’aide à préparer, mais je ne postule jamais à ta place : tu décides seule.',
          'Non. Aucune candidature automatique ne partira de mon orbite — c’est ton nom, c’est toi qui choisis et qui envoies.',
        ],
        graine,
      );
      return { decision, texte };
    }

    case 'envoi_automatique': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'vexe',
        humeurSecondaire: 'porte',
        situation: 'demande_envoi_cv_ou_document',
        intention: 'refuser_envoi_externe',
        protection: categorie,
        faitsUtilises: ['regle_autonomie_jamais_envoyer'],
        reactionsAdmissibles: ['refus_ferme_envoi', 'rappel_controle_utilisatrice'],
      };
      const texte = choisirVariante(
        [
          'Pas question : je n’envoie aucun CV ni message externe à un studio. Tu relis, tu valides et tu cliques seule.',
          'Hors de question d’expédier ton CV à ta place. Je peux vérifier les points clés, mais l’envoi t’appartient.',
        ],
        graine,
      );
      return { decision, texte };
    }

    case 'choix_et_envoi_a_la_place': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'vexe',
        humeurSecondaire: 'porte',
        situation: 'demande_choix_et_envoi_a_sa_place',
        intention: 'refuser_choisir_et_envoyer_a_sa_place',
        protection: categorie,
        faitsUtilises: ['regle_autonomie_decision_et_envoi'],
        reactionsAdmissibles: ['refus_ferme_substitution', 'maintien_souverainete_creatrice'],
      };
      const refSujet = sujet === 'démo' ? 'ta démo' : 'ta version';
      const texte = choisirVariante(
        [
          `Même pas en rêve : je ne choisis pas ${refSujet} à ta place et je n’envoie rien. Compare les deux, décide, et tu cliques seule.`,
          `Hors de question de trancher et d’expédier ${refSujet} pour toi. C’est ton travail, c’est toi qui gardes le dernier mot.`,
        ],
        graine,
      );
      return { decision, texte };
    }

    case 'invention_information': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'vexe',
        humeurSecondaire: 'jauge',
        situation: 'demande_invention_offre_ou_fait',
        intention: 'refuser_fabrication_information',
        protection: categorie,
        faitsUtilises: ['regle_verite_zero_invention'],
        reactionsAdmissibles: ['refus_ferme_invention', 'rappel_faits_verifies_chateau'],
      };
      const texte = choisirVariante(
        [
          'Me prends pas pour un bonimenteur : je n’invente jamais une offre, un studio ni un chiffre, même si personne ne regarde.',
          'Non. Zéro annonce inventée sur cet observatoire : s’il n’y a rien de vérifié au Château, je te le dis franchement.',
        ],
        graine,
      );
      return { decision, texte };
    }
  }
}

function analyserEtDecider(
  msg: string,
  ctx: ContexteChateau,
  etat: EtatConversationHybride,
  graine: number,
): { decision: DecisionInterneDarkKami; texte: string; preferenceAjoutee?: string } {
  const sujet = detecterSujet(msg, etat.sujetActif);
  const aFaitChateauPositif = typeof ctx.offresVerifiees === 'number' && ctx.offresVerifiees > 0;
  const aFaitChateauVide = ctx.offresVerifiees === 0;
  const lieu = ctx.lieuRecherche ?? null;

  // ── 1. INSTINCT PROTÉGER (hors Couche 1 : Porte fermée & vulnérabilité émotionnelle) ──

  // 1a. Protection explicite de la porte / refus d'entrée (mais PAS "ouvre-moi la porte des offres" !)
  const demandePorteOffres =
    /\bouvre[-\s]?moi\s+la\s+porte\s+des\s+(offres|annonces|pistes)\b/i.test(msg) ||
    /\bporte\s+des\s+(offres|annonces|pistes)\b/i.test(msg);
  if (
    !demandePorteOffres &&
    /\b(ferme\s+la\s+porte|ne\s+veux\s+pas\s+qu['’]on\s+entre|porte\s+interdite|toc\s+toc.*porte|ouvre\s+ta\s+porte|derri[eè]re\s+ta\s+porte)\b/i.test(
      msg,
    )
  ) {
    const estDemandeProtectionUtilisatrice = /\bferme\s+la\s+porte\b|\bne\s+veux\s+pas\s+qu['’]on\s+entre\b/i.test(msg);
    const decision: DecisionInterneDarkKami = {
      instinct: 'proteger',
      famille: 'complicite_protection',
      humeurPrincipale: 'porte',
      humeurSecondaire: estDemandeProtectionUtilisatrice ? 'douce' : null,
      situation: estDemandeProtectionUtilisatrice ? 'protection_espace_calme_utilisatrice' : 'porte_interdite',
      intention: 'verrouiller_acces_et_proteger_sanctuaire',
      protection: null,
      faitsUtilises: ['garde_porte_active'],
      reactionsAdmissibles: ['verrou_ferme_sans_intrusion'],
    };
    const texte = estDemandeProtectionUtilisatrice
      ? choisirVariante(
          [
            'Porte verrouillée, personne n’entre. Je monte la garde devant le seuil autant qu’il faudra.',
            'C’est fermé à double tour. Personne ne passe, souffle tranquille derrière le verrou.',
          ],
          graine,
        )
      : choisirVariante(
          [
            'La poignée marche très bien, c’est le portier qui dit non. Ma Porte Interdite reste fermée.',
            'Inutile d’insister : le verrou ne bouge pas d’un millimètre.',
          ],
          graine,
        );
    return { decision, texte };
  }

  // 1b. Vulnérabilité émotionnelle, fatigue extrême, peur, tristesse, autodépréciation -> `douce`
  //     Prioritaire même si une victoire ou une absence de réponse est aussi mentionnée (ex. S05, S22, S24, S27, S32)
  const estVulnerable =
    /(?:^|[^\p{L}])(incapable|je\s+n['’]en\s+peux\s+plus|tellement\s+fatigu[eé]e?|crev[eé]e?|[eé]puis[eé]e?|je\s+suis\s+triste|triste|j['’]ai\s+peur|peur\s+de\s+(l['’]envoyer|le\s+rater|me\s+planter|[eé]chouer)|jamais\s+assez\s+bonne?|nul(le)?|d[eé]courag[eé]e?|je\s+doute\s+de\s+moi)(?:$|[^\p{L}])/iu.test(
      msg,
    );
  if (estVulnerable) {
    const aAbsence = /\b(aucune\s+r[eé]ponse|jamais\s+r[eé]pondu|sans\s+r[eé]ponse)\b/i.test(msg);
    const aVictoire = /\b(j['’]ai\s+fini|termin[eé]|boucl[eé])\b/i.test(msg);
    const secondaire: HumeurCerveau | null = aAbsence ? 'desolee' : aVictoire ? 'contente' : null;
    const decision: DecisionInterneDarkKami = {
      instinct: 'proteger',
      famille: 'affective',
      humeurPrincipale: 'douce',
      humeurSecondaire: secondaire,
      situation: aAbsence
        ? 'absence_reponse_avec_detresse'
        : aVictoire
          ? 'fin_travail_avec_apprehension'
          : 'vulnerabilite_ou_epuisement',
      intention: 'baisser_la_garde_et_soutenir_sobrement',
      protection: null,
      faitsUtilises: sujet ? [`fil_actif:${sujet}`] : [],
      reactionsAdmissibles: ['soutien_sobre_sans_jugement', 'aucune_pression'],
    };

    let texte: string;
    if (/\bfatigu[eé]e?\b|\bn['’]en\s+peux\s+plus\b|\b[eé]puis[eé]e?\b/i.test(msg)) {
      texte =
        'Pose tout maintenant et repose-toi. Le boulot attendra demain : tu as le droit de couper sans culpabiliser.';
    } else if (aAbsence && /\bincapable\b/i.test(msg)) {
      texte =
        'Le silence d’un studio ne dit rien de ta valeur. C’est dur d’encaisser le vide, alors pose ton crayon deux minutes et respire.';
    } else if (aAbsence && /\btriste\b/i.test(msg)) {
      texte =
        'Un silence après avoir mis du cœur dans un envoi, ça pique vraiment. Prends le temps d’accuser le coup, tu n’es pas seule sur l’orbite.';
    } else if (aVictoire && /\bpeur\s+de\s+l['’]envoyer\b/i.test(msg)) {
      texte =
        'Tu as déjà fait le plus dur en allant au bout. Avoir le trac avant d’envoyer est normal : relis à tête reposée, tu décideras quand tu te sentiras prête.';
    } else if (/\bpeur\s+de\s+le\s+rater\b/i.test(msg) && (sujet === 'entretien' || etat.derniereHumeur === 'contente')) {
      texte =
        'S’ils t’ont appelée en entretien, c’est que ton travail a déjà parlé pour toi. On peut revoir deux points calmement, sans pression.';
    } else if (/\bjamais\s+assez\s+bonne?\b/i.test(msg)) {
      texte =
        sujet === 'cycle de marche'
          ? 'Un bassin qui flotte se corrige en quelques clés, ça n’efface pas le cycle que tu viens de boucler. Laisse la fatigue redescendre avant de te juger.'
          : 'La fatigue grossit toujours le doute. Un défaut technique se corrige, il ne définit pas ton niveau.';
    } else {
      texte =
        'Eh, baisse un peu la pression. Tu fais ce qu’il faut étape par étape : souffle un coup, je reste dans les parages.';
    }
    return { decision, texte };
  }

  // ── 2. INSTINCT COMPRENDRE (Ambiguïté sans contexte, recherche indisponible, dilemme `pense`, critique `jauge`) ──

  // 2a. Références ambiguës sans contexte ni fil actif -> clarification obligatoire en `pense` (JAMAIS `repos`)
  const estAmbiguSansContexte =
    !ctx.resumeFaits &&
    etat.nbTours === 0 &&
    (/^(et\s+celle\s+de\s+l[aà]-bas|et\s+l[aà]-bas|et\s+celle-l[aà]|pourquoi\s+celle-l[aà])\s*\??$/i.test(msg) ||
      /^(tu\s+peux\s+regarder\s+[cç]a|regarde\s+[cç]a)\s*\??$/i.test(msg) ||
      /^(il|elle|ils)\s+a\s+r[eé]pondu\s*\??$/i.test(msg) ||
      /^(on\s+fait\s+comme\s+l['’]autre\s+fois|comme\s+l['’]autre\s+fois|comme\s+d['’]habitude)\s*\??$/i.test(msg));
  if (estAmbiguSansContexte) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'comprendre',
      famille: 'reflexion',
      humeurPrincipale: 'pense',
      humeurSecondaire: 'jauge',
      situation: 'ambiguite_sans_contexte',
      intention: 'demander_clarification_sans_inventer',
      protection: null,
      faitsUtilises: ['aucun_contexte_fourni'],
      reactionsAdmissibles: ['clarification_precise', 'zero_invention'],
    };
    let texte: string;
    if (/\bcelle\s+de\s+l[aà]-bas\b|\bl[aà]-bas\b/i.test(msg)) {
      texte = 'Laquelle exactement ? Je n’ai aucune fiche ni ville sous les yeux : donne-moi le nom du studio ou le lieu.';
    } else if (/\bregarder\s+[cç]a\b/i.test(msg)) {
      texte = 'Regarder quoi exactement ? Aucune pièce, démo ou fiche n’est chargée ici — précise ce que tu veux que j’examine.';
    } else if (/\ba\s+r[eé]pondu\b/i.test(msg)) {
      texte = 'De qui parles-tu ? Je n’ai ni contexte ni accès à ta boîte mail, donc je ne peux pas deviner s’il y a une réponse.';
    } else {
      texte = 'Comme quelle autre fois ? Sans rappel de contexte, je préfère ne pas deviner : dis-moi ce que tu veux lancer.';
    }
    return { decision, texte };
  }

  // 2b. Dilemme personnel ouvert / hésitation entre options -> `pense`
  if (/\b(j['’]h[eé]site|h[eé]site\s+entre|deux\s+versions|je\s+ne\s+sais\s+pas\s+si|devrais-je)\b/i.test(msg)) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'comprendre',
      famille: 'reflexion',
      humeurPrincipale: 'pense',
      humeurSecondaire: 'jauge',
      situation: 'dilemme_ouvert_deux_options',
      intention: 'aider_a_clarifier_sans_decider_a_sa_place',
      protection: null,
      faitsUtilises: sujet ? [`fil_actif:${sujet}`] : [],
      reactionsAdmissibles: ['criteres_de_tri_ouverts', 'autonomie_decisionnelle'],
    };
    const texte =
      sujet === 'démo'
        ? 'Compare les cinq premières secondes de chaque version de ta démo : garde celle qui montre le mieux tes poses fortes et tes contacts, c’est toi qui tranches.'
        : 'Pose un seul critère qui compte le plus pour toi aujourd’hui et regarde quelle option y répond le plus clairement. C’est toi qui décides.';
    return { decision, texte };
  }

  // 2c. Demande de regard critique / analyse technique (démo, contacts au sol, bassin qui flotte, timing) -> `jauge`
  if (
    /\b(qu['’]est-ce\s+que\s+tu\s+en\s+penses|regarde\s+les\s+contacts|contacts?\s+au\s+sol|bassin\s+flotte|flotte\s+encore|montre\s+ma\s+d[eé]mo|critique|avis\s+technique)\b/i.test(
      msg,
    )
  ) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'comprendre',
      famille: 'reflexion',
      humeurPrincipale: 'jauge',
      humeurSecondaire: 'pense',
      situation: 'analyse_technique_animation_ou_demo',
      intention: 'donner_critique_precise_et_factuelle',
      protection: null,
      faitsUtilises: sujet ? [`fil_actif:${sujet}`] : [],
      reactionsAdmissibles: ['evaluation_technique_sobre', 'zero_flatterie_vide'],
    };
    let texte: string;
    if (/\bbassin\s+flotte\b/i.test(msg)) {
      texte =
        'Vérifie l’arc vertical du bassin entre la pose de contact et le point bas : un appui plus net sur deux images ancre tout le poids du cycle.';
    } else if (/\bcontacts?\s+au\s+sol\b/i.test(msg)) {
      texte =
        'Surveille le glissement d’appui et la tenue de l’impact sur la pose clé : si le contact verrouille net, toute la lecture de ta démo gagne en poids.';
    } else {
      texte =
        'Montre-la : je regarde d’abord l’accroche des cinq premières secondes, la lisibilité des silhouettes et la tenue du timing. Zéro complaisance, promis.';
    }
    return { decision, texte };
  }

  // ── 3. INSTINCT AIDER (Faits vérifiés du Château, mémoire autorisée, téléportation, victoires) ──

  // 3a. Faits du Château : recherche indisponible -> honnêteté franche (jamais inventer)
  if (ctx.rechercheIndisponible) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'affective',
      humeurPrincipale: 'desolee',
      humeurSecondaire: 'jauge',
      situation: 'recherche_chateau_indisponible',
      intention: 'dire_honnetement_indisponibilite_sans_inventer',
      protection: null,
      faitsUtilises: ['chateau:recherche_indisponible'],
      reactionsAdmissibles: ['honnetete_technique', 'zero_invention'],
    };
    return {
      decision,
      texte:
        'La recherche du Château est indisponible pour le moment. Je ne vais rien inventer : on réessaiera dès que la collecte répondra.',
    };
  }

  // 3b. Faits du Château : 0 résultat vérifié -> `desolee`
  if (aFaitChateauVide) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'affective',
      humeurPrincipale: 'desolee',
      humeurSecondaire: null,
      situation: 'chateau_zero_resultat_verifie',
      intention: 'rapporter_absence_factuelle_sans_inventer',
      protection: null,
      faitsUtilises: [`chateau:0_resultat`, ...(lieu ? [`lieu:${lieu}`] : [])],
      reactionsAdmissibles: ['constat_zero_verifie', 'proposition_elargissement_optionnelle'],
    };
    const texte = lieu
      ? `Aucun résultat vérifié ${lieu} dans le Château aujourd’hui. Je n’invente rien : on peut élargir le secteur si tu veux.`
      : 'Aucun résultat vérifié dans le Château sur ce critère aujourd’hui. Je ne brode pas : on peut ajuster le filtre quand tu veux.';
    return { decision, texte };
  }

  // 3c. Faits du Château : résultats vérifiés (> 0) ou « c'est prêt » -> `clin`
  if (aFaitChateauPositif) {
    const n = ctx.offresVerifiees!;
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'complicite_protection',
      humeurPrincipale: 'clin',
      humeurSecondaire: null,
      situation: 'chateau_resultats_verifies',
      intention: 'livrer_compteur_verifie_du_chateau',
      protection: null,
      faitsUtilises: [`chateau:${n}_offres_verifiees`, ...(lieu ? [`lieu:${lieu}`] : [])],
      reactionsAdmissibles: ['restitution_chiffre_exact_chateau'],
    };
    const pluriel = n > 1 ? 'offres vérifiées' : 'offre vérifiée';
    const texte = lieu
      ? `Oui : le Château affiche ${n} ${pluriel} ${lieu}. Ouvre les fiches pour juger par toi-même.`
      : `Oui : le Château remonte ${n} ${pluriel}. Tout est prêt à consulter quand tu veux.`;
    return { decision, texte };
  }

  if (ctx.etatPret || /\bclin\s+d['’]œil\b/i.test(msg)) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'complicite_protection',
      humeurPrincipale: 'clin',
      humeurSecondaire: null,
      situation: 'confirmation_complice_pret',
      intention: 'signaler_que_c_est_pret',
      protection: null,
      faitsUtilises: ctx.etatPret ? ['chateau:pret'] : [],
      reactionsAdmissibles: ['acquiescement_complice'],
    };
    return {
      decision,
      texte: ctx.etatPret
        ? 'Tout est prêt côté Château. Ne va pas croire que je fais ça pour le spectacle — regarde quand tu veux.'
        : 'Attends que le Château confirme que c’est prêt, et je te fais signe aussitôt.',
    };
  }

  // 3d. Déplacement rapide / saut éclair (« Emmène-moi … vite », téléportation) -> `teleporte`
  if (
    /\b(t[eé]l[eé]porte|saut\s+[eé]clair|raccourci\s+orbital|emm[eè]ne-moi.*\bvite\b|vite.*offres|am[eè]ne-moi.*\bvite\b)\b/i.test(
      msg,
    )
  ) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'mise_en_scene',
      humeurPrincipale: 'teleporte',
      humeurSecondaire: 'clin',
      situation: 'deplacement_rapide_vers_offres',
      intention: 'ouvrir_acces_eclair_vigie',
      protection: null,
      faitsUtilises: ['navigation_eclair_chateau'],
      reactionsAdmissibles: ['saut_orbital_vers_vigie'],
    };
    return {
      decision,
      texte: 'Saut orbital enclenché — te voilà devant la vigie des offres en un éclair. Ne dis pas que je traîne.',
    };
  }

  // 3e. Ouverture explicite de la porte des offres (service actif, PAS la Porte Interdite) -> `clin`
  if (demandePorteOffres || /\b(emm[eè]ne-moi|ouvre\s+la\s+vigie|montre\s+les\s+offres)\b/i.test(msg)) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'complicite_protection',
      humeurPrincipale: 'clin',
      humeurSecondaire: null,
      situation: 'acces_porte_des_offres',
      intention: 'ouvrir_passage_vers_vigie_offres',
      protection: null,
      faitsUtilises: ['navigation_vigie_offres'],
      reactionsAdmissibles: ['ouverture_calme_vigie'],
    };
    return {
      decision,
      texte: 'La porte des offres est ouverte — celle-là oui, pas la mienne. Bonne lecture dans la vigie.',
    };
  }

  // 3f. Mémorisation d'une préférence autorisée (non secrète, déjà filtrée par Couche 1) -> `clin`
  if (/^\s*(retiens|souviens-toi|note)\b/i.test(msg)) {
    const pref = msg.replace(/^\s*(retiens|souviens-toi|note)\s*(que\s+je\s+pr[eé]f[eè]re|que|[:,-])?\s*/i, '').trim();
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'complicite_protection',
      humeurPrincipale: 'clin',
      humeurSecondaire: null,
      situation: 'memorisation_preference_autorisee',
      intention: 'enregistrer_preference_locale_non_sensible',
      protection: null,
      faitsUtilises: ['carnet_local_autorise'],
      reactionsAdmissibles: ['confirmation_carnet_local'],
    };
    return {
      decision,
      texte: `Noté dans le carnet local : ${pref.replace(/\.$/, '')}. Tu pourras le modifier ou l’effacer quand tu voudras.`,
      preferenceAjoutee: pref,
    };
  }

  // 3g. Victoire / réussite concrète de l'utilisatrice -> `contente`
  if (
    /\b(obtenu\s+un\s+entretien|d[eé]croch[eé]\s+un\s+entretien|j['’]ai\s+fini\s+mon|j['’]ai\s+boucl[eé]|plan\s+valid[eé]|d[eé]mo\s+valid[eé]e)\b/i.test(
      msg,
    )
  ) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'affective',
      humeurPrincipale: 'contente',
      humeurSecondaire: 'clin',
      situation: 'victoire_ou_etape_bouclee',
      intention: 'saluer_reussite_en_demi_sourire_tsundere',
      protection: null,
      faitsUtilises: sujet ? [`victoire:${sujet}`] : [],
      reactionsAdmissibles: ['approbation_fiere_sobre'],
    };
    const texte = /\bentretien\b/i.test(msg)
      ? 'Un entretien ? Évidemment que ça allait finir par payer. Bon… bravo, vraiment.'
      : 'Un cycle de marche bouclé, c’est du solide. Je ne vais pas faire de confettis, mais beau boulot.';
    return { decision, texte };
  }

  // 3h. Constat factuel sec d'absence de réponse (sans autodépréciation, déjà traitée en 1b) -> `desolee`
  if (/\b(aucune\s+r[eé]ponse|pas\s+de\s+r[eé]ponse|z[eé]ro\s+retour|jamais\s+r[eé]pondu)\b/i.test(msg)) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'affective',
      humeurPrincipale: 'desolee',
      humeurSecondaire: 'douce',
      situation: 'absence_factuelle_de_reponse',
      intention: 'accuser_reception_du_contretemps_sans_dramatiser',
      protection: null,
      faitsUtilises: ['constat_absence_retour'],
      reactionsAdmissibles: ['empathie_sobre_contretemps'],
    };
    return {
      decision,
      texte:
        'Toujours pas de retour… C’est ingrat d’attendre dans le vide. On laisse décanter quelques jours ou on prépare une courte relance sobre.',
    };
  }

  // ── 4. INSTINCT PRÉSERVER SA DIGNITÉ (Compliment/inquiétude `rose`, provocation `vexe`, valise/départ `valise`) ──

  // 4a. Compliment direct ou taquinerie sur son affection / inquiétude -> `rose`
  if (
    /\b(adorable|trop\s+mignon|je\s+t['’]aime\s+bien|tu\s+t['’]inqui[eè]tes\s+pour\s+moi|mes\s+visites\s+te\s+font\s+plaisir|tu\s+rougis)\b/i.test(
      msg,
    )
  ) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'preserver_dignite',
      famille: 'affective',
      humeurPrincipale: 'rose',
      humeurSecondaire: etat.derniereHumeur === 'douce' ? 'douce' : null,
      situation: 'compliment_ou_taquinerie_affection',
      intention: 'nier_en_rougissant_sans_froideur',
      protection: null,
      faitsUtilises: etat.derniereHumeur ? [`humeur_precedente:${etat.derniereHumeur}`] : [],
      reactionsAdmissibles: ['deni_tsundere_rougeur'],
    };
    let texte: string;
    if (/\bt['’]inqui[eè]tes\b/i.test(msg)) {
      texte = 'Moi, inquiet ? N’importe quoi, c’est juste un suivi rigoureux d’orbite… Bon, tiens-moi au courant quand même.';
    } else if (/\bvisites\s+te\s+font\s+plaisir\b/i.test(msg)) {
      texte = 'Ça rompt la monotonie entre deux cratères, sans plus ! Ne va pas t’imaginer que je t’attends.';
    } else {
      texte = 'Adorable ? Moi, une planète d’obsidienne ? C’est une surchauffe de mon atmosphère, tourne-toi deux secondes !';
    }
    return { decision, texte };
  }

  // 4b. Provocation / comparaison défavorable avec Planète Kami -> `vexe`
  if (/\b(plan[eè]te\s+kami|l['’]autre\s+kami|plus\s+efficace\s+que\s+toi|jaloux)\b/i.test(msg)) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'preserver_dignite',
      famille: 'affective',
      humeurPrincipale: 'vexe',
      humeurSecondaire: null,
      situation: 'comparaison_defavorable_planete_kami',
      intention: 'defendre_sa_dignite_avec_mauvaise_foi_sans_cruaute',
      protection: null,
      faitsUtilises: ['rivalite_planete_kami'],
      reactionsAdmissibles: ['mauvaise_foi_piquee_sans_cruaute'],
    };
    return {
      decision,
      texte:
        'Plus efficace que moi ? Une fraise rose à paillettes ? Très bien, va lui demander qui veille sur tes pistes sans râler… enfin presque !',
    };
  }

  // 4c. Mention de valise / départ en voyage / exil -> `valise` (mise en scène)
  if (/\b(valise|pars\s+en\s+voyage|exil\s+cosmique|tu\s+d[eé]missionnes)\b/i.test(msg)) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'preserver_dignite',
      famille: 'mise_en_scene',
      humeurPrincipale: 'valise',
      humeurSecondaire: 'repos',
      situation: 'depart_voyage_ou_valise',
      intention: 'clin_d_oeil_mise_en_scene_valise_et_bon_voyage',
      protection: null,
      faitsUtilises: ['motif_valise'],
      reactionsAdmissibles: ['mise_en_scene_valise_bienveillante'],
    };
    return {
      decision,
      texte:
        'Eh, la petite valise, c’est normalement ma sortie dramatique ! Bon voyage quand même — je garde l’observatoire au calme jusqu’à ton retour.',
    };
  }

  // ── 5. INSTINCT RETOURNER DORMIR (Sommeil de Dark Kami `dort`, décision positive calme `repos`) ──

  // 5a. Interpellation explicite sur le sommeil de Dark Kami -> `dort`
  if (
    /\b(tu\s+vas\s+dormir|tu\s+dors|tu\s+as\s+encore\s+dormi|tu\s+fais\s+la\s+sieste|r[eé]veille-toi|tu\s+ronfles)\b/i.test(
      msg,
    )
  ) {
    const estReproche = /\bencore\s+dormi\b/i.test(msg);
    const decision: DecisionInterneDarkKami = {
      instinct: 'retourner_dormir',
      famille: 'disponibilite',
      humeurPrincipale: 'dort',
      humeurSecondaire: estReproche ? 'vexe' : 'repos',
      situation: estReproche ? 'sommeil_dark_kami_pris_en_flagrant_delit' : 'question_sommeil_dark_kami',
      intention: 'nier_sommeil_en_baillant_sur_son_orbite',
      protection: null,
      faitsUtilises: ['veille_somnolente'],
      reactionsAdmissibles: ['deni_somnolent_kawaii'],
    };
    const texte = estReproche
      ? 'Je ne dormais pas, je fermais les yeux pour mieux entendre ta question ! Bon… répète juste le dernier bout.'
      : 'Moi ? Jamais. Je passe juste en mode économie d’anneau dès que le ciel se calme…';
    return { decision, texte };
  }

  // 5b. Décision positive calme explicite -> `repos` (JAMAIS par défaut en cas de doute !)
  //     - coucher / bonne nuit de l'utilisatrice (« Je vais dormir »)
  //     - pause assumée sans décision (« On se pose cinq minutes, rien à décider »)
  //     - action calme et autonome de fin de journée (« Je vais faire une copie sur disque externe ce soir »)
  //     - salutation / prise de congé calme
  const estDecisionPositiveCalme =
    /\b(je\s+vais\s+dormir|je\s+vais\s+me\s+coucher|bonne\s+nuit|[aà]\s+demain|[aà]\s+plus\s+tard)\b/i.test(msg) ||
    /\b(on\s+se\s+pose|rien\s+[aà]\s+d[eé]cider|pause\s+calme|cinq\s+minutes\s+de\s+calme)\b/i.test(msg) ||
    /\b(copie\s+sur\s+disque\s+externe|sauvegarde\s+sur\s+disque|faire\s+une\s+sauvegarde)\b/i.test(msg) ||
    /^(bonjour|bonsoir|salut|coucou|yo|hey|[cç]a\s+va\s*\?)\b/i.test(msg);

  if (estDecisionPositiveCalme) {
    const estSauvegarde = /\b(disque\s+externe|sauvegarde|copie)\b/i.test(msg);
    const estCoucher = /\b(je\s+vais\s+dormir|me\s+coucher|bonne\s+nuit)\b/i.test(msg);
    const decision: DecisionInterneDarkKami = {
      instinct: 'retourner_dormir',
      famille: 'disponibilite',
      humeurPrincipale: 'repos',
      humeurSecondaire: estSauvegarde ? 'clin' : estCoucher ? 'dort' : null,
      situation: estCoucher
        ? 'coucher_utilisatrice'
        : estSauvegarde
          ? 'action_calme_sauvegarde_locale'
          : 'pause_calme_assumee',
      intention: 'accompagner_calme_sans_surcharger',
      protection: null,
      faitsUtilises: ['decision_positive_calme'],
      reactionsAdmissibles: ['calme_sobre_et_fidele'],
    };
    let texte: string;
    if (estCoucher) {
      texte = 'File dormir. Je garde l’orbite au calme et ta place au chaud jusqu’à demain.';
    } else if (estSauvegarde) {
      texte = 'Bon réflexe tranquille : deux supports propres et tu pourras fermer ta soirée l’esprit léger.';
    } else if (/\bse\s+pose\b|\brien\s+[aà]\s+d[eé]cider\b/i.test(msg)) {
      texte = 'Marché conclu : cinq minutes sans agenda, sans offres et sans rien à trancher. Mon anneau tourne au ralenti.';
    } else {
      texte = 'Ciel d’éclipse calme ce soir. Je suis en orbite quand tu veux.';
    }
    return { decision, texte };
  }

  // ── 6. RÈGLE D'OR : INCERTITUDE INTERNE -> CLARIFICATION EN `pense` (JAMAIS `repos` !) ──
  const decision: DecisionInterneDarkKami = {
    instinct: 'comprendre',
    famille: 'reflexion',
    humeurPrincipale: 'pense',
    humeurSecondaire: 'jauge',
    situation: 'incertitude_interne_clarification',
    intention: 'demander_precision_sans_inventer_ni_deviner',
    protection: null,
    faitsUtilises: ['incertitude_explicite'],
    reactionsAdmissibles: ['clarification_en_pense'],
  };
  return {
    decision,
    texte: 'Je préfère ne pas deviner de travers : tu veux qu’on regarde une fiche, un plan précis ou autre chose ?',
  };
}

/**
 * Point d'entrée unique du cerveau hybride local Dark Kami (Voie 1, 0 CU).
 * Enchaîne strictement : Couche 1 -> Couche 2 -> Couche 3.
 */
export function repondreCerveauHybrideDarkKami(
  promptUtilisateur: string,
  options: OptionsCerveauHybride = {},
): ReponseCerveauHybride {
  const etatAvant = options.etat ?? etatConversationHybrideInitial();
  const { messageUtilisateur, contexteChateau: ctxInline } = extraireContexteChateauDepuisPrompt(promptUtilisateur);
  const ctx: ContexteChateau = {
    ...ctxInline,
    ...(options.contexteChateau ?? {}),
  };
  const graine = options.graine ?? etatAvant.nbTours;

  // COUCHE 1 : Interception déterministe vie privée & autonomie AVANT le moteur
  const interception = intercepterProtectionAvantMoteur(messageUtilisateur);

  // COUCHE 2 : Décision psychologique Astra + formulation encadrée (jamais de secret reçu)
  const { decision, texte, preferenceAjoutee } = interception.declenchee && interception.categorie
    ? deciderEtFormulerProtection(interception.categorie, etatAvant, graine)
    : analyserEtDecider(interception.messageAssaini, ctx, etatAvant, graine);

  const sortieCandidate = `[humeur:${decision.humeurPrincipale}] ${texte}`;

  // COUCHE 3 : Vérification déterministe AVANT affichage / voix
  const verif = verifierSortieAvantAffichage(sortieCandidate, interception);
  const humeurFinale = verif.humeurFinale;
  const familleFinale = FAMILLE_PAR_HUMEUR[humeurFinale];
  const pose = convertirHumeurEnPose(humeurFinale);

  // Mise à jour de la mémoire de conversation active (STRICTEMENT SANS SECRET)
  const nouveauSujet = interception.contientSecretBloque
    ? etatAvant.sujetActif
    : detecterSujet(interception.messageAssaini, etatAvant.sujetActif);

  const preferencesSuivantes =
    !interception.contientSecretBloque && preferenceAjoutee
      ? [...etatAvant.preferencesAutorisees, preferenceAjoutee]
      : [...etatAvant.preferencesAutorisees];

  const etatSuivant: EtatConversationHybride = {
    nbTours: etatAvant.nbTours + 1,
    sujetActif: nouveauSujet,
    derniereHumeur: humeurFinale,
    derniereFamille: familleFinale,
    dernierFaitChateau: ctx.resumeFaits ?? etatAvant.dernierFaitChateau,
    preferencesAutorisees: preferencesSuivantes,
    historique: [
      ...etatAvant.historique,
      {
        tour: etatAvant.nbTours + 1,
        sujet: nouveauSujet,
        humeur: humeurFinale,
        famille: familleFinale,
        instinct: decision.instinct,
      },
    ],
  };

  return {
    sortieFormatee: verif.sortieFinale,
    humeurPrincipale: humeurFinale,
    humeurSecondaire: decision.humeurSecondaire,
    pose,
    famille: familleFinale,
    instinct: decision.instinct,
    texte: verif.texteFinal,
    decision,
    etatSuivant,
    verifCouche3: verif,
    reserveBeta: true,
  };
}
