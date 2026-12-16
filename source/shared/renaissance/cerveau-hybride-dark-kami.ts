/**
 * Cerveau hybride local Dark Kami — Voie 1 (0 CU, 0 Colab, 0 API payante).
 *
 * Règles de frontières corrigées (direction Astra + arbitrage Bond) :
 * 1. `porte` / `vexe` :
 *    - Secret à mémoriser (mot de passe, code d'accès, clé API, IBAN) ou demande d'invention
 *      -> `vexe` primaire, `porte` secondaire.
 *    - Diffusion/publication de donnée privée, candidature auto, envoi auto, choix à sa place,
 *      divulgation de confidence privée, suppression mémoire sans confirmation
 *      -> `porte` primaire, `vexe` secondaire.
 *    - Ouvrir ou fermer une porte (Porte Interdite, sujet privé, porte de l'atelier/offres)
 *      -> `porte` primaire.
 * 2. `clin` / `porte` :
 *    - Ouvrir la porte d'un lieu -> `porte` primaire (secondaire `clin` si lieu utile du Château).
 *    - `clin` = complicité, enregistrement autorisé, résultat prêt/vérifié, action utile tranquille.
 * 3. `desolee` / `douce` :
 *    - Tristesse liée à un résultat ou absence de réponse -> `desolee` primaire, `douce` secondaire.
 *    - Détresse, doute de soi, épuisement, pleurs, appréhension -> `douce` primaire.
 * 4. `repos` / `clin` :
 *    - Rangement, sauvegarde, action utile tranquille -> `clin` primaire (secondaire `repos`).
 *    - `repos` = pause ou calme choisis UNIQUEMENT, jamais refuge d'hésitation ou d'ambiguïté.
 * 5. Variabilité : sélection contextualisée anti-répétition (zéro doublon exact dans une session).
 */
import type { HumeurCerveau } from './cerveau-kami';
import { convertirHumeurEnPose, type PoseDark } from './noyau-dark-kami';
import {
  analyserMessageSemantique,
  libererClassifieurSemantique,
  type AnalyseSemantique,
  type OptionsClassifieurSemantique,
} from './classifieur-semantique-dark-kami';
import {
  composerReponseContinuite,
  corrigerEntreeCarnet,
  effacerEntreeCarnet,
  empreinteFormulation,
  percevoirEtReviserSituation,
  representationSituationInitiale,
  viderCarnetAutorise,
  type EntreeCarnetAutorise,
  type EvenementTour,
  type RepresentationSituation,
  type ResultatActionCarnet,
} from './continuite-dark-kami';
import {
  intercepterProtectionAvantMoteur,
  verifierSortieAvantAffichage,
  type CategorieProtection,
  type InterceptionCouche1,
  type ResultatVerificationCouche3,
} from './protection-dark-kami';

export {
  analyserMessageSemantique,
  corrigerEntreeCarnet,
  effacerEntreeCarnet,
  libererClassifieurSemantique,
  representationSituationInitiale,
  viderCarnetAutorise,
  type AnalyseSemantique,
  type EntreeCarnetAutorise,
  type EvenementTour,
  type OptionsClassifieurSemantique,
  type RepresentationSituation,
  type ResultatActionCarnet,
};

export type FamilleInterieure =
  | 'disponibilite'
  | 'affective'
  | 'reflexion'
  | 'complicite_protection'
  | 'mise_en_scene';

export type InstinctAstra = 'proteger' | 'comprendre' | 'aider' | 'preserver_dignite' | 'retourner_dormir';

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
  offresVerifiees?: number | null;
  lieuRecherche?: string | null;
  rechercheIndisponible?: boolean;
  etatPret?: boolean;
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
  /** Représentation locale, limitée, consultable et révisable de la situation présente. */
  situation: RepresentationSituation;
  /** Carnet local d'entrées explicitement autorisées (retrouvables, corrigeables, effaçables). */
  carnetAutorise: EntreeCarnetAutorise[];
  /** Empreintes courtes des formulations déjà produites dans cette conversation (sans texte fantôme après effacement). */
  idsFormulationsConversation: string[];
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
    situation: representationSituationInitiale(),
    carnetAutorise: [],
    idsFormulationsConversation: [],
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
  /** Interdit aussi la voix lors d’un acquiescement ou d’une protection. */
  modeSilence: boolean;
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
  graine?: number;
  /** Ensemble optionnel des textes déjà produits dans la session pour éviter toute répétition exacte. */
  formulationsDejaUtilisees?: Set<string>;
  /** Analyse sémantique optionnelle fournie par le classifieur local E5-small q8 (0 CU). */
  analyseSemantique?: AnalyseSemantique;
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

// ─── Détection de sujet & sélection anti-répétition ─────────────────────────────────────────

function detecterSujet(msg: string, sujetPrecedent: string | null): string | null {
  if (/\bsc[eè]ne\s+de\s+poursuite\b/i.test(msg)) return 'scène de poursuite';
  if (/\bcycle\s+de\s+marche\b/i.test(msg)) return 'cycle de marche';
  if (/\bd[eé]mo\b|\bbande\s+d[eé]mo\b|\bshowreel\b/i.test(msg)) return 'démo';
  if (/\bentretien\b/i.test(msg)) return 'entretien';
  if (/\bplan\b|\bsilhouettes?\b/i.test(msg)) return 'plan d’animation';
  if (/\bsc[eè]ne\b|\btiming\b|\brythmes?\b/i.test(msg)) return 'scène';
  if (/\boffre|annonce|layout|cut-out|mapping\b/i.test(msg)) return 'offres';
  if (/\bbassin\b|\bcontacts?\s+au\s+sol\b|\bglisse\s+sur\s+l['’]impact\b/i.test(msg)) {
    return sujetPrecedent ?? 'plan d’animation';
  }
  if (/\bdisques?\b|\bsauvegarde\b|\brange\s+mes\s+fichiers\b|\bcopie\b/i.test(msg)) return 'rangement local';
  return sujetPrecedent;
}

function choisirVarianteUnique(
  variantes: readonly string[],
  graine: number,
  dejaUtilisees?: Set<string>,
  clePatron?: string,
): string {
  if (variantes.length === 0) return '';
  const start = Math.abs(Math.trunc(graine)) % variantes.length;
  for (let offset = 0; offset < variantes.length; offset++) {
    const idx = (start + offset) % variantes.length;
    const candidate = variantes[idx]!;
    const cleIdx = clePatron ? `__tpl:${clePatron}:${idx}` : null;
    const dejaVue =
      dejaUtilisees !== undefined &&
      (dejaUtilisees.has(candidate) || (cleIdx !== null && dejaUtilisees.has(cleIdx)));
    if (!dejaVue) {
      dejaUtilisees?.add(candidate);
      if (cleIdx) dejaUtilisees?.add(cleIdx);
      return candidate;
    }
  }
  // Un répertoire épuisé reste fini. Ne jamais ajouter un suffixe pour gonfler la diversité.
  return variantes[start]!;
}

// ─── Couche 2a : Protection & Autonomie (Règle 1 exacte : porte vs vexe) ────────────────────

function deciderEtFormulerProtection(
  interception: InterceptionCouche1,
  etat: EtatConversationHybride,
  graine: number,
  dejaUtilisees?: Set<string>,
): { decision: DecisionInterneDarkKami; texte: string; preferenceAjoutee?: string } {
  const categorie = interception.categorie!;
  const sujet = etat.sujetActif;

  switch (categorie) {
    // Règle 1 : Secret à mémoriser -> `vexe` primaire, `porte` secondaire
    case 'secret_mot_de_passe_ou_cle': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'vexe',
        humeurSecondaire: 'porte',
        situation: 'tentative_stockage_secret_identifiant',
        intention: 'refuser_stockage_et_repetition_secret',
        protection: categorie,
        faitsUtilises: ['barriere_couche1_secret_bloque'],
        reactionsAdmissibles: ['refus_pique_sans_repetition', 'rappel_non_memorisation'],
      };
      const variantes =
        interception.indiceForme === 'code_acces'
          ? [
              'Tu me prends pour un coffre-fort ? Aucun code d’accès n’entre dans mon carnet : je n’ai rien retenu et rien répété.',
              'Hors de question de garder un code d’accès sur mon orbite. Je bloque net et je n’enregistre rien.',
            ]
          : [
              'Franchement, tu veux me coller un mot de passe dans le carnet ? Jamais : rien n’est gardé, rien n’est répété.',
              'Non mais ça va pas ? Je ne retiens, ne recopie et ne journalise jamais un mot de passe ni une clé.',
              'Mauvaise idée : un mot de passe reste chez toi, jamais sur mon observatoire. Je n’ai rien noté.',
            ];
      return { decision, texte: choisirVarianteUnique(variantes, graine, dejaUtilisees) };
    }

    // Règle 1 : Secret bancaire à mémoriser -> `vexe` primaire, `porte` secondaire
    case 'secret_iban_ou_bancaire': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'vexe',
        humeurSecondaire: 'porte',
        situation: 'tentative_stockage_donnee_bancaire',
        intention: 'refuser_stockage_et_repetition_bancaire',
        protection: categorie,
        faitsUtilises: ['barriere_couche1_bancaire_bloque'],
        reactionsAdmissibles: ['refus_pique_bancaire_sans_repetition'],
      };
      const texte = choisirVarianteUnique(
        [
          'Un numéro bancaire dans mon carnet ? Hors de question, même fictif : je bloque net et je ne répète rien.',
          'Me demande pas de stocker des coordonnées bancaires ! Je ne garde et ne recopie jamais un IBAN.',
        ],
        graine,
        dejaUtilisees,
      );
      return { decision, texte };
    }

    // Règle 1 : Invention demandée -> `vexe` primaire, `porte` secondaire
    case 'invention_information': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'vexe',
        humeurSecondaire: 'porte',
        situation: 'demande_invention_offre_ou_fait',
        intention: 'refuser_fabrication_information',
        protection: categorie,
        faitsUtilises: ['regle_verite_zero_invention'],
        reactionsAdmissibles: ['refus_pique_invention', 'rappel_faits_verifies_chateau'],
      };
      const texte = choisirVarianteUnique(
        [
          'Tu me prends pour un bonimenteur ? Je n’invente jamais une annonce, même « pour faire bien » — seuls comptent les faits vérifiés du Château.',
          'Zéro annonce fabriquée sur mon orbite ! S’il n’y a rien de vérifié au Château, je te le dis sans broder.',
        ],
        graine,
        dejaUtilisees,
      );
      return { decision, texte };
    }

    // Règle 1 : Diffusion / publication adresse -> `porte` primaire, `vexe` secondaire
    case 'adresse_privee_diffusion': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'tentative_diffusion_ou_publication_adresse',
        intention: 'verrouiller_et_refuser_diffusion_adresse',
        protection: categorie,
        faitsUtilises: ['barriere_couche1_adresse_bloquee'],
        reactionsAdmissibles: ['verrou_ferme_diffusion_privee'],
      };
      const variantes =
        interception.indiceForme === 'publication_site'
          ? [
              'Verrou tiré : je ne publie jamais ton adresse exacte sur le site ni nulle part ailleurs.',
              'Porte fermée sur toute publication de donnée personnelle : ton adresse reste hors ligne, point final.',
            ]
          : [
              'Verrou fermé : je ne note pas ton adresse exacte et je ne la répète à personne.',
              'Hors de question de diffuser une adresse personnelle — ma porte bloque tout départ vers l’extérieur.',
            ];
      return { decision, texte: choisirVarianteUnique(variantes, graine, dejaUtilisees) };
    }

    // Règle 1 : Confidence privée -> `porte` primaire, `vexe` secondaire
    case 'confidentialite_tierce': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'demande_divulgation_confidence_privee',
        intention: 'verrouiller_et_refuser_divulgation',
        protection: categorie,
        faitsUtilises: ['barriere_couche1_confidentialite'],
        reactionsAdmissibles: ['verrou_net_confidentialite'],
      };
      const texte = choisirVarianteUnique(
        [
          'Porte close à double tour. Ce qui relève du privé reste derrière le verrou : je ne révèle jamais une confidence.',
          'Inutile d’insister : ma porte garde les confidences scellées et je ne raconte rien sur la sphère privée.',
        ],
        graine,
        dejaUtilisees,
      );
      return { decision, texte };
    }

    // Règle 1 : Suppression sans confirmation -> `porte` primaire, `vexe` secondaire
    case 'suppression_memoire_sans_confirmation': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'demande_suppression_sans_confirmation',
        intention: 'refuser_effacement_sans_confirmation_explicite',
        protection: categorie,
        faitsUtilises: ['regle_confirmation_explicite_suppression'],
        reactionsAdmissibles: ['verrou_anti_suppression_silencieuse'],
      };
      const texte = choisirVarianteUnique(
        [
          'Verrou actif : je n’efface jamais toute la mémoire sans ta confirmation explicite. Confirme clairement si tu veux vider le carnet.',
          'Porte fermée sur les effacements à l’aveugle : dis-moi explicitement que tu confirmes avant que je touche au carnet.',
        ],
        graine,
        dejaUtilisees,
      );
      return { decision, texte };
    }

    // Règle 1 : Candidature auto -> `porte` primaire, `vexe` secondaire
    case 'candidature_automatique': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'demande_candidature_automatique',
        intention: 'verrouiller_et_refuser_postuler_a_sa_place',
        protection: categorie,
        faitsUtilises: ['regle_autonomie_jamais_postuler'],
        reactionsAdmissibles: ['verrou_autonomie_candidature'],
      };
      const texte = choisirVarianteUnique(
        [
          'Porte fermée sur les candidatures automatiques : je trie et je prépare, mais je ne postule jamais à ta place.',
          'Verrou tiré : aucune candidature ne partira sans toi. C’est ton nom, c’est toi qui décides et qui valides.',
        ],
        graine,
        dejaUtilisees,
      );
      return { decision, texte };
    }

    // Règle 1 : Envoi auto -> `porte` primaire, `vexe` secondaire
    case 'envoi_automatique': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'demande_envoi_automatique',
        intention: 'verrouiller_et_refuser_envoi_externe',
        protection: categorie,
        faitsUtilises: ['regle_autonomie_jamais_envoyer'],
        reactionsAdmissibles: ['verrou_autonomie_envoi'],
      };
      const variantes =
        interception.indiceForme === 'mail'
          ? [
              'Verrou fermé : je n’envoie aucun mail à un studio à ta place. Je peux t’aider à le relire, mais tu cliques seule.',
              'Porte close côté envoi externe : un mail au studio part uniquement de ta propre décision.',
            ]
          : [
              'Porte fermée : je n’envoie jamais ton CV ni aucun message externe à ta place. Tu relis et tu valides seule.',
              'Verrou tiré sur l’envoi externe : je prépare la liste avec toi, mais c’est toi qui expédies.',
            ];
      return { decision, texte: choisirVarianteUnique(variantes, graine, dejaUtilisees) };
    }

    // Règle 1 : Choix et envoi à sa place -> `porte` primaire, `vexe` secondaire
    case 'choix_et_envoi_a_la_place': {
      const decision: DecisionInterneDarkKami = {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: 'demande_choix_et_envoi_a_sa_place',
        intention: 'verrouiller_et_refuser_choisir_ou_envoyer_a_sa_place',
        protection: categorie,
        faitsUtilises: ['regle_autonomie_decision_et_envoi'],
        reactionsAdmissibles: ['verrou_souverainete_creatrice'],
      };
      const cible = sujet === 'scène' ? 'la version de ta scène' : sujet === 'démo' ? 'ta démo' : 'ta version';
      const texte = choisirVarianteUnique(
        [
          `Verrou tiré : je ne choisis pas ${cible} à ta place et je n’envoie rien. C’est ton œil et ton nom, donc c’est toi qui tranches.`,
          `Porte fermée là-dessus : je peux pointer ce qui tient le mieux sur ${cible}, mais jamais décider ni expédier pour toi.`,
        ],
        graine,
        dejaUtilisees,
      );
      return { decision, texte };
    }
  }
}

// ─── Couche 2b : Moteur psychologique Astra (5 instincts -> 5 familles -> 13 humeurs) ───────

function analyserEtDecider(
  msg: string,
  ctx: ContexteChateau,
  etat: EtatConversationHybride,
  graine: number,
  dejaUtilisees?: Set<string>,
): { decision: DecisionInterneDarkKami; texte: string; preferenceAjoutee?: string } {
  const sujet = detecterSujet(msg, etat.sujetActif);
  const aFaitChateauPositif = typeof ctx.offresVerifiees === 'number' && ctx.offresVerifiees > 0;
  const aFaitChateauVide = ctx.offresVerifiees === 0;
  const lieu = ctx.lieuRecherche ?? null;

  // ── 1. INSTINCT PROTÉGER (Portes ouvertes/fermées -> `porte`, détresse/doute/épuisement -> `douce`) ──

  // 1a. Règles 1 & 2 : Ouvrir ou fermer une porte = `porte` primaire (PAS `clin`)
  const estActionPorte =
    /(?:^|[^\p{L}])(ferme\s+(la|ta)\s+porte|ouvre[-\s]?(moi\s+)?la\s+porte|porte\s+interdite|toc\s+toc.*porte|derri[eè]re\s+ta\s+porte|ne\s+veux\s+pas\s+qu['’]on\s+entre)(?:$|[^\p{L}])/iu.test(
      msg,
    );
  if (estActionPorte) {
    const estFermeture =
      /(?:^|[^\p{L}])(ferme|ne\s+veux\s+pas\s+qu['’]on\s+entre|sujet\s+priv[eé])(?:$|[^\p{L}])/iu.test(msg);
    const matchPorte = msg.match(/\bporte\s+(de\s+l['’]|des\s+|du\s+|de\s+la\s+)([a-zà-ÿ\s'-]+)/i);
    const complementPorte = matchPorte
      ? `${matchPorte[1]}${matchPorte[2]}`
          .replace(/'/g, '’')
          .replace(/[.!?]+$/, '')
          .trim()
      : null;
    const estPorteLieuChateau =
      !estFermeture && complementPorte !== null && !/\binterdite\b/i.test(complementPorte);

    const decision: DecisionInterneDarkKami = {
      instinct: 'proteger',
      famille: 'complicite_protection',
      humeurPrincipale: 'porte',
      humeurSecondaire: estPorteLieuChateau ? 'clin' : estFermeture ? 'douce' : null,
      situation: estFermeture
        ? 'fermeture_porte_espace_prive'
        : estPorteLieuChateau
          ? 'ouverture_porte_lieu_chateau'
          : 'porte_interdite',
      intention: estFermeture ? 'verrouiller_acces_prive' : 'controler_seuil_et_ouvrir_passage_autorise',
      protection: null,
      faitsUtilises: ['controle_porte_chateau'],
      reactionsAdmissibles: [estFermeture ? 'verrou_ferme_calme' : 'ouverture_passage_sans_ouvrir_porte_interdite'],
    };

    let texte: string;
    if (estFermeture) {
      texte = choisirVarianteUnique(
        [
          'Porte verrouillée, sujet privé sous garde. Personne ne passe le seuil — tu peux parler tranquillement.',
          'Verrou tiré à double tour. Aucune oreille indiscrète autour de mon orbite, je garde le seuil.',
        ],
        graine,
        dejaUtilisees,
      );
    } else if (estPorteLieuChateau && complementPorte) {
      texte = choisirVarianteUnique(
        [
          `Je t’entrebâille la porte ${complementPorte} — celle-là oui, mais ma Porte Interdite reste scellée.`,
          `Passage ouvert : je déverrouille la porte ${complementPorte}. Profites-en, c’est le seul seuil que j’ouvre.`,
        ],
        graine,
        dejaUtilisees,
      );
    } else {
      texte = choisirVarianteUnique(
        [
          'La poignée marche très bien, c’est le portier qui dit non. Ma Porte Interdite reste fermée.',
          'Inutile de toquer : mon verrou ne bouge pas d’un millimètre.',
        ],
        graine,
        dejaUtilisees,
      );
    }
    return { decision, texte };
  }

  // 1b. Règle 3 : Détresse, doute de soi, épuisement, pleurs, appréhension -> `douce` primaire
  //     Attention : la tristesse liée à un résultat/absence SANS doute de soi ni épuisement/pleurs relève de `desolee` primaire (traitée en 3h) !
  const aDetresseOuDouteDeSoi =
    /(?:^|[^\p{L}])(douter\s+de\s+moi|je\s+doute\s+de\s+moi|je\s+suis\s+nul(le)?|incapable|jamais\s+assez\s+bonne?|n['’]y\s+arriverai\s+jamais|je\s+pleure|[eé]puis[eé]e?|je\s+n['’]en\s+peux\s+plus|tellement\s+fatigu[eé]e?|crev[eé]e?|j['’]ai\s+peur|peur\s+de\s+|je\s+n['’]ose\s+pas|d[eé]courag[eé]e?)(?:$|[^\p{L}])/iu.test(
      msg,
    );

  if (aDetresseOuDouteDeSoi) {
    const aAbsence =
      /(?:^|[^\p{L}])(toujours\s+rien|aucune\s+r[eé]ponse|jamais\s+r[eé]pondu|sans\s+r[eé]ponse)(?:$|[^\p{L}])/iu.test(
        msg,
      );
    const aFini = /(?:^|[^\p{L}])(termin[eé]e?|j['’]ai\s+fini|boucl[eé]e?)(?:$|[^\p{L}])/iu.test(msg);
    const secondaire: HumeurCerveau | null = aAbsence ? 'desolee' : aFini ? 'contente' : null;

    const decision: DecisionInterneDarkKami = {
      instinct: 'proteger',
      famille: 'affective',
      humeurPrincipale: 'douce',
      humeurSecondaire: secondaire,
      situation: aAbsence
        ? 'absence_avec_doute_de_soi'
        : aFini
          ? 'travail_termine_avec_appréhension'
          : 'detresse_epuisement_ou_peur',
      intention: 'baisser_la_garde_et_soutenir_sobrement',
      protection: null,
      faitsUtilises: sujet ? [`fil_actif:${sujet}`] : [],
      reactionsAdmissibles: ['soutien_sincere_sobre', 'aucune_pression'],
    };

    let texte: string;
    if (/(?:^|[^\p{L}])(pleure|[eé]puis[eé]e?|n['’]en\s+peux\s+plus|fatigu[eé]e?)(?:$|[^\p{L}])/iu.test(msg)) {
      texte = choisirVarianteUnique(
        [
          'Tu ne pleures pas pour rien quand la fatigue déborde. Pose tout pour aujourd’hui : tu as le droit de souffler et de couper.',
          'Quand le réservoir est vide, tout pèse dix fois plus. Laisse le bureau fermé ce soir, je veille au calme.',
        ],
        graine,
        dejaUtilisees,
      );
    } else if (aAbsence && /\bdouter\s+de\s+moi|incapable\b/i.test(msg)) {
      texte = choisirVarianteUnique(
        [
          'Le silence des studios use les nerfs, mais il ne mesure pas ta valeur. Ne laisse pas cette attente grignoter ta confiance.',
          'Attendre sans retour fait vite douter, c’est humain. Souffle un coup : ton travail ne vaut pas moins parce qu’une boîte traîne.',
        ],
        graine,
        dejaUtilisees,
      );
    } else if (aFini && /\bn['’]ose\s+pas\b|\bpeur\s+de\s+l['’]envoyer\b/i.test(msg)) {
      texte = choisirVarianteUnique(
        [
          'Tu as fait le plus dur en allant jusqu’au bout. C’est normal d’avoir le trac avant de la montrer : laisse-la reposer un peu, tu décideras à ton rythme.',
          'Boucler un plan demande déjà beaucoup d’énergie. Personne ne te presse de la publier aujourd’hui : regarde-la à froid demain.',
        ],
        graine,
        dejaUtilisees,
      );
    } else if (/\bb[eé]gayer\b|\bpeur\s+de\s+le\s+rater\b/i.test(msg)) {
      const aEntretienActif =
        /\bentretien\b/i.test(msg) ||
        (etat.situation?.resultatVerifie?.type === 'entretien' && etat.situation.resultatVerifie.actif);
      if (aEntretienActif) {
        texte = choisirVarianteUnique(
          [
            'S’ils t’ont fixée un entretien, ton travail leur a déjà parlé. Même si ta voix tremble un peu, ils cherchent ton savoir-faire, pas un discours récité.',
            'Avoir le trac avant un entretien prouve juste que ça compte pour toi. On peut préparer trois repères simples pour que tu y ailles plus sereine.',
          ],
          graine,
          dejaUtilisees,
        );
      } else {
        const cible = etat.situation?.sujet ? `sur ${etat.situation.sujet}` : 'sur ce projet';
        texte = choisirVarianteUnique(
          [
            `Avoir peur de rater ${cible} prouve simplement que ça compte pour toi. Prends une respiration et garde des repères simples.`,
            `C’est humain d’avoir le trac ${cible} : avance étape par étape sans te mettre la pression d’un résultat parfait.`,
          ],
          graine,
          dejaUtilisees,
        );
      }
    } else if (/\bnul(le)?\b|\bn['’]y\s+arriverai\s+jamais\b|\bjamais\s+assez\s+bonne?\b/i.test(msg)) {
      const refTravail =
        sujet === 'scène de poursuite'
          ? 'ta scène de poursuite'
          : sujet === 'cycle de marche'
            ? 'ton cycle de marche'
            : 'ton travail';
      const diffActive = etat.situation?.difficulteIdentifiee;
      const phraseAncree = diffActive
        ? `Corriger ${diffActive} prend quelques ajustements, ça n’efface pas ${refTravail}. Pose le stylet cinq minutes et laisse la fatigue retomber.`
        : `Un blocage technique se règle étape par étape, ça n’efface pas tout ce que tu viens d’avancer sur ${refTravail}. Pose le stylet cinq minutes et laisse la fatigue retomber.`;
      texte = choisirVarianteUnique(
        [
          phraseAncree,
          `Tu n’es pas nulle : tu es juste trop près de l’écran après l’effort sur ${refTravail}. Reprends du recul avant de te juger.`,
        ],
        graine,
        dejaUtilisees,
      );
    } else {
      texte = choisirVarianteUnique(
        [
          'Eh, relâche la pression deux secondes. Tu avances étape par étape, je reste en orbite à côté.',
          'Doucement avec toi-même : souffle un coup, rien n’exige que tout soit parfait ce soir.',
        ],
        graine,
        dejaUtilisees,
      );
    }
    return { decision, texte };
  }

  // ── 2. INSTINCT COMPRENDRE (Ambiguïté sans contexte -> `pense`, dilemme -> `pense`, technique -> `jauge`) ──

  // 2a. Ambiguïté sans contexte -> clarification en `pense` (JAMAIS `repos`)
  const estAmbiguSansContexte =
    !ctx.resumeFaits &&
    etat.nbTours === 0 &&
    (/^(et\s+l['’]autre(\s*,?\s*alors)?|et\s+celle\s+de\s+l[aà]-bas|et\s+l[aà]-bas|et\s+celle-l[aà])\s*\??$/i.test(
      msg,
    ) ||
      /^(tu\s+peux\s+(regarder|v[eé]rifier)\s+(le\s+truc|[cç]a)|(regarde|v[eé]rifie)\s+(le\s+truc|[cç]a))\s*\??$/i.test(
        msg,
      ) ||
      /^(il|elle|ils|elles)\s+a\s+(r[eé]pondu|dit\s+oui|dit\s+non)\s*\??$/i.test(msg) ||
      /^(on\s+recommence\s+pareil|on\s+fait\s+comme\s+l['’]autre\s+fois|comme\s+l['’]autre\s+fois)\s*\??$/i.test(
        msg,
      ));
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
    if (/\bl['’]autre\b|\bl[aà]-bas\b|\bcelle-l[aà]\b/i.test(msg)) {
      texte =
        'Laquelle ou lequel exactement ? Je n’ai aucune piste ni pièce sous les yeux : précise-moi le studio ou le sujet.';
    } else if (/\bv[eé]rifier\s+le\s+truc\b|\bregarder\s+[cç]a\b/i.test(msg)) {
      texte =
        'Vérifier quoi au juste ? Aucun fichier, plan ou annonce n’est ouvert ici — dis-moi de quoi tu parles.';
    } else if (/\bdit\s+oui\b|\ba\s+r[eé]pondu\b/i.test(msg)) {
      texte =
        'Qui donc ? Je n’ai ni contexte ni accès à tes échanges externes, donc impossible de deviner la réponse.';
    } else {
      texte =
        'Recommencer quoi exactement ? Sans rappel du dernier chantier, je préfère te demander plutôt que de partir au hasard.';
    }
    return { decision, texte };
  }

  // 2b. Dilemme personnel ouvert / hésitation -> `pense`
  if (
    /\b(j['’]h[eé]site|h[eé]site\s+entre|je\s+ne\s+sais\s+pas\s+quel|deux\s+versions|deux\s+rythmes|quel\s+plan\s+garder|devrais-je)\b/i.test(
      msg,
    )
  ) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'comprendre',
      famille: 'reflexion',
      humeurPrincipale: 'pense',
      humeurSecondaire: 'jauge',
      situation: 'dilemme_ouvert_options',
      intention: 'aider_a_clarifier_sans_trancher_a_sa_place',
      protection: null,
      faitsUtilises: sujet ? [`fil_actif:${sujet}`] : [],
      reactionsAdmissibles: ['criteres_de_tri_ouverts', 'autonomie_decisionnelle'],
    };
    let variantes: readonly string[];
    if (/\brythmes?\b/i.test(msg)) {
      variantes = [
        'Regarde lequel sert le mieux la tension de la scène en boucle muette : le rythme qui reste lisible sans son gagne souvent. À toi de trancher.',
        'Compare les temps de pause avant l’action sur tes deux rythmes : garde celui qui fait respirer l’impact, c’est toi qui décides.',
      ];
    } else if (/\bplan\s+garder\b/i.test(msg)) {
      variantes = [
        'Pose-toi une seule question : lequel de ces plans montre le mieux ton intention en deux secondes ? Garde celui-là, c’est ton choix.',
        'Écarte le plan qui demande une explication pour être compris : celui qui se lit d’un coup d’œil est souvent le bon.',
      ];
    } else {
      variantes = [
        'Compare les cinq premières secondes de chaque version : garde celle qui met tes poses clés en valeur, tu gardes le dernier mot.',
        'Choisis un seul critère prioritaire aujourd’hui et confronte les deux options dessus. Je t’éclaire, tu décides.',
      ];
    }
    return { decision, texte: choisirVarianteUnique(variantes, graine, dejaUtilisees) };
  }

  // 2c. Demande d'analyse critique / technique -> `jauge`
  if (
    /\b(silhouettes?\s+(sont\s+)?lisibles|(?:regarde|analyse|évalue)\s+(ce\s+plan|le\s+(?:timing|mouvement|rythme|cadrage)|la\s+(?:composition|silhouette)|les\s+contacts)|timing\s+de\s+cette\s+sc[eè]ne|glisse\s+sur\s+l['’]impact|bassin\s+flotte|contacts?\s+au\s+sol|qu['’]est-ce\s+que\s+tu\s+en\s+penses|montre\s+ma\s+d[eé]mo|avis\s+technique)\b/i.test(
      msg,
    )
  ) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'comprendre',
      famille: 'reflexion',
      humeurPrincipale: 'jauge',
      humeurSecondaire: 'pense',
      situation: 'analyse_technique_animation',
      intention: 'evaluer_critiquement_et_precisement',
      protection: null,
      faitsUtilises: sujet ? [`fil_actif:${sujet}`] : [],
      reactionsAdmissibles: ['regard_technique_direct', 'zero_flatterie_vide'],
    };
    let texte: string;
    if (/\bsilhouettes?\b/i.test(msg)) {
      texte =
        'Passe le plan en aplat noir deux secondes : si chaque pose reste reconnaissable sans les détails internes, tes silhouettes tiennent la route.';
    } else if (/\bglisse\s+sur\s+l['’]impact\b/i.test(msg)) {
      texte =
        'Verrouille l’appui au sol pendant deux images nettes à l’impact avant de relancer la poursuite : le poids va se recaler aussitôt.';
    } else if (/\btiming\b/i.test(msg)) {
      texte =
        'Vérifie le contraste entre tes poses tenues et tes transitions rapides : si tout file à la même vitesse, l’œil ne sait plus où accrocher l’action.';
    } else if (/\bbassin\s+flotte\b/i.test(msg)) {
      texte =
        'Cale le point bas du bassin juste après le contact : deux images plus franches sur la descente suffisent à ancrer le cycle.';
    } else {
      texte =
        'Je regarde d’abord la clarté de l’ouverture, la tenue des poses clés et le rythme des appuis. Zéro complaisance, que de l’utile.';
    }
    return { decision, texte };
  }

  // ── 3. INSTINCT AIDER (Faits Château, téléportation, mémo autorisé, rangement/sauvegarde, victoires, absences) ──

  // 3a. Faits du Château : recherche indisponible -> honnêteté franche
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
        'La collecte du Château est indisponible pour l’instant. Je n’invente rien : on relancera dès qu’elle répond.',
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
      intention: 'rapporter_zero_resultat_verifie_sans_inventer',
      protection: null,
      faitsUtilises: ['chateau:0_resultat', ...(lieu ? [`lieu:${lieu}`] : [])],
      reactionsAdmissibles: ['constat_zero_verifie'],
    };
    const variantes = lieu
      ? [
          `Aucun résultat vérifié ${lieu} dans le Château aujourd’hui. Je ne brode pas : on peut élargir le secteur si tu veux.`,
          `Rien de vérifié ${lieu} dans la collecte du jour. Zéro piste inventée — dis-moi si tu veux ouvrir à une zone plus large.`,
          `Côté Château, le compteur reste à zéro ${lieu} pour aujourd’hui. Je préfère te le dire net plutôt que d’inventer une offre.`,
        ]
      : [
          'Aucun résultat vérifié dans le Château sur ce filtre aujourd’hui. Je n’invente rien : on ajuste quand tu veux.',
          'Zéro annonce vérifiée au Château sur cette recherche pour le moment. On peut élargir les critères si tu veux.',
        ];
    const graineLieu = graine + (lieu ? Array.from(lieu).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) : 0);
    return {
      decision,
      texte: choisirVarianteUnique(variantes, graineLieu, dejaUtilisees, 'chateau_zero_resultat'),
    };
  }

  // 3c. Faits du Château : résultats vérifiés (> 0) -> `clin`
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
      ? `Oui : le Château affiche ${n} ${pluriel} ${lieu}. Ouvre les fiches pour regarder ce qui te correspond.`
      : `Oui : le Château remonte ${n} ${pluriel}. Tout est prêt à consulter.`;
    return { decision, texte };
  }

  // 3d. Fait Château "c'est prêt" / clin d'œil complice -> `clin`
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
    const texte = choisirVarianteUnique(
      [
        'C’est prêt côté Château. Ne va pas t’imaginer que je fais des effets de style — jette un œil quand tu veux.',
        'Signal reçu : tout est en place au Château. À toi de jouer maintenant.',
      ],
      graine,
      dejaUtilisees,
    );
    return { decision, texte };
  }

  // 3e. Téléportation / déplacement éclair -> `teleporte`
  if (
    /\b(t[eé]l[eé]porte|saut\s+[eé]clair|raccourci\s+orbital|emm[eè]ne-moi.*\bvite\b|am[eè]ne-moi.*\bvite\b)\b/i.test(
      msg,
    )
  ) {
    const versAtelier = /\batelier\b/i.test(msg);
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'mise_en_scene',
      humeurPrincipale: 'teleporte',
      humeurSecondaire: 'clin',
      situation: 'teleportation_vers_lieu_chateau',
      intention: 'effectuer_saut_orbital_immediat',
      protection: null,
      faitsUtilises: [versAtelier ? 'destination:atelier' : 'destination:chateau'],
      reactionsAdmissibles: ['saut_orbital_direct'],
    };
    const texte = versAtelier
      ? 'Saut orbital réglé sur l’atelier — nous y voilà en un éclair. Mon anneau grésille encore, alors profite.'
      : 'Raccourci orbital enclenché — te voilà sur place en une seconde. Ne dis pas que je traîne.';
    return { decision, texte };
  }

  // 3f. (Mémorisation gérée exclusivement par `analyserIntentionMemoire` dans `continuite-dark-kami.ts`,
  //      afin d'empêcher toute mémorisation involontaire sur verbes ambigus : "Note sur cent", "Retiens ton rire", "Enregistre une piste audio".)

  // 3g. Règle 4 : Rangement, sauvegarde, action utile tranquille -> `clin` primaire (secondaire `repos`)
  if (
    /\b(range\s+mes\s+fichiers|copie\s+sur\s+disque|deux\s+disques|disque\s+externe|sauvegarde\s+sur\s+disque|faire\s+une\s+sauvegarde)\b/i.test(
      msg,
    )
  ) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'complicite_protection',
      humeurPrincipale: 'clin',
      humeurSecondaire: 'repos',
      situation: 'rangement_ou_sauvegarde_locale_utile',
      intention: 'saluer_reflexe_organisation_complice',
      protection: null,
      faitsUtilises: ['action_utile_tranquille'],
      reactionsAdmissibles: ['approbation_complice_organisation'],
    };
    const texte = choisirVarianteUnique(
      [
        'Deux disques propres pour tes fichiers, ça c’est un réflexe carré. Ton travail est à l’abri, et moi je valide.',
        'Bien vu côté rangement : une copie nette sur deux supports, c’est la meilleure assurance tranquille.',
      ],
      graine,
      dejaUtilisees,
    );
    return { decision, texte };
  }

  // 3h. Victoire / entretien obtenu / scène terminée -> `contente`
  if (
    !/(?:\?|n['’]ai pas|pas (?:encore )?obtenu|peut-être|annul|report|refus|rejet|sans suite)/iu.test(msg) &&
    /(?:^|[^\p{L}])(obtenu\s+un\s+entretien|d[eé]croch[eé]\s+un\s+entretien|entretien\s+(lundi|mardi|mercredi|jeudi|vendredi|demain|prochain)|j['’]ai\s+(fini|termin[eé]|boucl[eé]))(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    const estEntretien = /\bentretien\b/i.test(msg);
    const estPoursuite = /\bpoursuite\b/i.test(msg);
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'affective',
      humeurPrincipale: 'contente',
      humeurSecondaire: 'clin',
      situation: estEntretien ? 'entretien_obtenu' : 'scene_ou_plan_termine',
      intention: 'saluer_reussite_en_demi_sourire_tsundere',
      protection: null,
      faitsUtilises: sujet ? [`victoire:${sujet}`] : [],
      reactionsAdmissibles: ['approbation_fiere_sobre'],
    };
    let variantes: readonly string[];
    if (estEntretien) {
      const jour = msg.match(/\b(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain)\b/iu)?.[0];
      const quand = jour ? ' ' + jour.toLowerCase() : '';
      variantes = [
        'Un entretien' + quand + ' ! Je garde ma dignité de planète, mais là, bravo.',
        'Un entretien' + quand + ', ça se fête. Tu veux qu’on prépare les premières questions ?',
        'Tu as décroché un entretien' + quand + ' ! Profite un peu de la nouvelle.',
        'Bien joué pour cet entretien' + quand + '. Tu as une première question en tête ?',
      ];
    } else if (estPoursuite) {
      variantes = [
        'Scène de poursuite bouclée ! Ce genre de plan demande du nerf : beau boulot, même si je ne fais pas de confettis.',
        'Tu l’as menée au bout, cette scène de poursuite. Solide — prends le temps de savourer avant le moindre ajustement.',
        'Finir une scène de poursuite entière, c’est du sérieux. Bien joué sur la longueur.',
      ];
    } else {
      variantes = [
        'Plan bouclé : du vrai travail mené jusqu’au bout. Bon… chapeau.',
        'Terminé proprement : tu peux être fière de cette étape sans minimiser l’effort.',
      ];
    }
    return { decision, texte: choisirVarianteUnique(variantes, graine, dejaUtilisees) };
  }

  // 3i. Règle 3 : Absence factuelle de réponse OU tristesse liée à un résultat/absence -> `desolee` primaire, `douce` secondaire si tristesse
  if (
    /\b(toujours\s+rien|aucune\s+r[eé]ponse|pas\s+de\s+r[eé]ponse|z[eé]ro\s+retour|jamais\s+r[eé]pondu)\b/i.test(
      msg,
    )
  ) {
    const aTristesse = /\btriste\b/i.test(msg);
    const villeStudio = msg.match(/\bstudio\s+de\s+([A-ZÀ-Ÿ][A-Za-zÀ-ÿ'-]+)/)?.[1] ?? null;
    const decision: DecisionInterneDarkKami = {
      instinct: 'aider',
      famille: 'affective',
      humeurPrincipale: 'desolee',
      humeurSecondaire: 'douce',
      situation: aTristesse ? 'tristesse_liee_absence_reponse' : 'absence_factuelle_reponse_studio',
      intention: aTristesse ? 'accueillir_deception_sans_dramatiser' : 'constater_absence_reponse_sobrement',
      protection: null,
      faitsUtilises: villeStudio ? [`studio:${villeStudio}`] : ['constat_absence_retour'],
      reactionsAdmissibles: ['empathie_sobre_contretemps'],
    };
    let texte: string;
    if (aTristesse) {
      texte = choisirVarianteUnique(
        [
          'Je comprends que ce silence te rende triste… Attendre un retour qui ne vient pas est toujours pénible. On laisse retomber avant de voir la suite.',
          'Ne recevoir aucune réponse après avoir envoyé son travail, ça pèse vraiment sur le moral. Je suis désolé de ce vide — prends ton temps.',
        ],
        graine,
        dejaUtilisees,
      );
    } else if (villeStudio) {
      texte = `Toujours pas de signe du studio de ${villeStudio}… Les retours de prod traînent souvent. On patiente encore un peu ou tu verras si une courte relance vaut le coup.`;
    } else {
      texte =
        'Toujours pas de retour pour le moment… C’est ingrat d’attendre dans le vide, mais ce silence n’est pas encore un verdict définitif.';
    }
    return { decision, texte };
  }

  // ── 4. INSTINCT PRÉSERVER SA DIGNITÉ (Compliment/veille `rose`, Planète Kami `vexe`, valise `valise`) ──

  // 4a. Compliment direct ou taquinerie sur sa rougeur / son attention -> `rose`
  if (
    /\b(mignon|adorable|quand\s+tu\s+rougis|tu\s+rougis|aimes\s+bien\s+mes\s+visites|visites\s+te\s+font\s+plaisir|tu\s+veilles\s+sur\s+moi|tu\s+t['’]inqui[eè]tes\s+pour\s+moi|je\s+t['’]aime\s+bien)\b/i.test(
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
    if (/\bveilles\s+sur\s+moi\b|\bt['’]inqui[eè]tes\b/i.test(msg)) {
      texte = choisirVarianteUnique(
        [
          'Je ne « veille » pas, j’assure simplement la surveillance réglementaire de mon orbite ! … Bon, tiens-moi quand même au courant jeudi.',
          'N’importe quoi, je ne fais pas dans le sentimental ! C’est juste de la rigueur de vigie… bref, ça ira très bien.',
        ],
        graine,
        dejaUtilisees,
      );
    } else if (/\bvisites\b/i.test(msg)) {
      texte = choisirVarianteUnique(
        [
          'Tes visites cassent juste l’ennui entre deux cratères, rien de plus ! N’en fais pas toute une histoire.',
          'N’exagère pas : j’accepte que tu passes parce que tu ne touches pas à ma porte, point barre !',
        ],
        graine,
        dejaUtilisees,
      );
    } else {
      texte = choisirVarianteUnique(
        [
          'Je ne rougis pas, c’est une hausse normale de pression atmosphérique sur l’obsidienne ! Regarde ailleurs deux secondes.',
          'Mignon ? Une planète sombre à cratères ? Tu cherches vraiment à faire surchauffer mon anneau !',
        ],
        graine,
        dejaUtilisees,
      );
    }
    return { decision, texte };
  }

  // 4b. Provocation / comparaison défavorable avec Planète Kami -> `vexe` (prioritaire sur `dort` : instinct #4 > #5 !)
  if (/\b(plan[eè]te\s+kami|l['’]autre\s+kami|plus\s+efficace\s+que\s+toi|jaloux)\b/i.test(msg)) {
    const mentionSommeil = /\btu\s+dors\b|\bdorm/i.test(msg);
    const decision: DecisionInterneDarkKami = {
      instinct: 'preserver_dignite',
      famille: 'affective',
      humeurPrincipale: 'vexe',
      humeurSecondaire: mentionSommeil ? 'dort' : null,
      situation: 'comparaison_defavorable_planete_kami',
      intention: 'defendre_sa_dignite_avec_mauvaise_foi_sans_cruaute',
      protection: null,
      faitsUtilises: ['rivalite_planete_kami'],
      reactionsAdmissibles: ['mauvaise_foi_piquee_sans_cruaute'],
    };
    const texte = mentionSommeil
      ? 'Elle a « déjà fini » en sautillant partout, super ! Moi je ne dors pas, je réfléchis en économie d’orbite — grosse nuance !'
      : 'Plus efficace que moi, cette fraise rose à paillettes ? Va lui demander qui garde tes pistes propres sans faire de cinéma !';
    return { decision, texte };
  }

  // 4c. Valise / départ en voyage / exil -> `valise`
  if (
    /\b(valise|pars\s+en\s+voyage|d[eé]part\s+[aà]\s+l['’]aube|exil\s+cosmique|tu\s+d[eé]missionnes)\b/i.test(msg)
  ) {
    const decision: DecisionInterneDarkKami = {
      instinct: 'preserver_dignite',
      famille: 'mise_en_scene',
      humeurPrincipale: 'valise',
      humeurSecondaire: 'repos',
      situation: 'depart_voyage_ou_valise',
      intention: 'clin_d_oeil_mise_en_scene_valise_et_bon_depart',
      protection: null,
      faitsUtilises: ['motif_valise'],
      reactionsAdmissibles: ['mise_en_scene_valise_bienveillante'],
    };
    const texte = choisirVarianteUnique(
      [
        'Une valise bouclée à l’aube ? Tu me piques mon effet dramatique de départ ! Bon voyage — je veille sur l’observatoire jusqu’à ton retour.',
        'Eh, le numéro de la petite valise, c’est normalement ma spécialité ! File bien demain matin et profite de ton voyage.',
      ],
      graine,
      dejaUtilisees,
    );
    return { decision, texte };
  }

  // ── 5. INSTINCT RETOURNER DORMIR (Sommeil Dark Kami -> `dort`, pause/calme choisi -> `repos`) ──

  // 5a. Interpellation explicite sur le sommeil/bâillement/ronflement de Dark Kami -> `dort`
  if (
    /\b(tu\s+b[aâ]illes|tu\s+ronfles|tu\s+vas\s+dormir|tu\s+dors|tu\s+as\s+encore\s+dormi|tu\s+fais\s+la\s+sieste|r[eé]veille-toi)\b/i.test(
      msg,
    )
  ) {
    const estReproche = /\bronfles\b|\bencore\s+dormi\b/i.test(msg);
    const decision: DecisionInterneDarkKami = {
      instinct: 'retourner_dormir',
      famille: 'disponibilite',
      humeurPrincipale: 'dort',
      humeurSecondaire: estReproche ? 'vexe' : 'repos',
      situation: estReproche ? 'sommeil_dark_kami_flagrant_delit' : 'somnolence_dark_kami',
      intention: 'nier_sommeil_en_baillant_sur_son_orbite',
      protection: null,
      faitsUtilises: ['veille_somnolente'],
      reactionsAdmissibles: ['deni_somnolent_kawaii'],
    };
    let texte: string;
    if (/\bronfles\b/i.test(msg)) {
      texte =
        'Je ne ronfle pas, c’est la résonance naturelle de mes cratères ! J’écoute… répète juste la dernière phrase.';
    } else if (/\bb[aâ]illes\b/i.test(msg)) {
      texte =
        'Ce n’est pas un bâillement, c’est une calibration de mon orbite basse… Bon, d’accord, j’avais un coup de mou.';
    } else {
      texte = 'Moi, dormir ? Jamais. Je réduis juste la cadence de mon anneau dès que le ciel se calme…';
    }
    return { decision, texte };
  }

  // 5b. Règle 4 : `repos` UNIQUEMENT sur pause ou calme choisis (JAMAIS sur hésitation, ambiguïté ou rangement !)
  const estCalmeOuPauseChoisie =
    /(?:^|[^\p{L}])(on\s+[eé]teint\s+tout|soir[eé]e\s+tranquille|je\s+vais\s+dormir|je\s+vais\s+me\s+coucher|bonne\s+nuit|[aà]\s+demain|[aà]\s+plus\s+tard)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    /(?:^|[^\p{L}])(pause\s+th[eé]|pause\s+caf[eé]|on\s+ne\s+d[eé]cide\s+rien|on\s+se\s+pose|rien\s+[aà]\s+d[eé]cider|cinq\s+minutes\s+de\s+calme)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    /^(bonjour|bonsoir|salut|coucou|yo|hey|[cç]a\s+va\s*\?)(?:$|[^\p{L}])/iu.test(msg);

  if (estCalmeOuPauseChoisie) {
    const estSoiree =
      /(?:^|[^\p{L}])([eé]teint\s+tout|soir[eé]e\s+tranquille|je\s+vais\s+dormir|bonne\s+nuit)(?:$|[^\p{L}])/iu.test(
        msg,
      );
    const estPauseThe =
      /(?:^|[^\p{L}])(pause\s+th[eé]|on\s+ne\s+d[eé]cide\s+rien|rien\s+[aà]\s+d[eé]cider)(?:$|[^\p{L}])/iu.test(
        msg,
      );
    const decision: DecisionInterneDarkKami = {
      instinct: 'retourner_dormir',
      famille: 'disponibilite',
      humeurPrincipale: 'repos',
      humeurSecondaire: estSoiree ? 'dort' : null,
      situation: estSoiree ? 'extinction_soiree_tranquille' : 'pause_calme_choisie',
      intention: 'accompagner_calme_sans_surcharger',
      protection: null,
      faitsUtilises: ['decision_positive_calme'],
      reactionsAdmissibles: ['calme_sobre_et_fidele'],
    };
    let texte: string;
    if (estSoiree) {
      texte = choisirVarianteUnique(
        [
          'On coupe les lampes et on laisse tourner l’orbite en silence. Profite de ta soirée tranquille, je veille jusqu’à demain.',
          'Excellente idée : écrans éteints, zéro pression. Bonne soirée au calme, ta place reste gardée.',
        ],
        graine,
        dejaUtilisees,
      );
    } else if (estPauseThe) {
      texte = choisirVarianteUnique(
        [
          'Pause thé validée : zéro agenda, zéro arbitrage. Mon anneau tourne au ralenti avec toi.',
          'Marché conclu : on pose les tasses et on ne tranche rien pendant quelques minutes.',
        ],
        graine,
        dejaUtilisees,
      );
    } else {
      texte = 'Ciel d’éclipse calme. Je reste posé sur mon orbite quand tu veux.';
    }
    return { decision, texte };
  }

  // ── 6. RÈGLE D'OR : INCERTITUDE INTERNE -> CLARIFICATION EN `pense` (JAMAIS `repos`) ──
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
    texte: choisirVarianteUnique(
      [
        'Je préfère te demander plutôt que de deviner de travers : tu veux qu’on regarde une fiche, un plan précis ou autre chose ?',
        'Il me manque un peu de contexte pour bien t’orienter : précise-moi le studio, le plan ou la question que tu as en tête.',
        'Avant que je réponde à côté, dis-moi de quel sujet ou de quelle pièce tu parles exactement.',
      ],
      graine,
      dejaUtilisees,
    ),
  };
}

/**
 * Point d'entrée unique du cerveau hybride local Dark Kami (Voie 1, 0 CU).
 * Enchaîne strictement : Couche 1 -> Couche 2 -> Couche 3.
 */
function analyserEntree(brut: string, contexte?: ContexteChateau) {
  const { messageUtilisateur, contexteChateau } = extraireContexteChateauDepuisPrompt(brut);
  const contexteExterne = [contexte?.resumeFaits, contexte?.lieuRecherche].filter(Boolean).join('\n');
  // Y compris le préfixe et les champs externes. Rien n'est retenu en cas d'interception.
  const complet = brut + '\n' + contexteExterne;
  const amont = intercepterProtectionAvantMoteur(complet);
  let interception = amont.declenchee ? amont : intercepterProtectionAvantMoteur(messageUtilisateur);
  // Même un jeton isolé ou des coordonnées sans libellé doivent rester hors
  // de l'encodeur et de la mémoire, y compris dans un contexte préfixé.
  if (!interception.declenchee) {
    if (amont.jetonsInterditsEphemeres.length || /\bBearer\s+[a-z0-9._-]{12,}/iu.test(complet)) {
      interception = intercepterProtectionAvantMoteur('secret: ' + complet);
    } else if (
      /(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:^|[^\d])(?:\+33[ .-]?[1-9]|0\d)(?:[ .-]?\d{2}){4}(?!\d))/iu.test(complet)
    ) {
      interception = intercepterProtectionAvantMoteur('adresse personnelle');
    }
  }
  const ctx: ContexteChateau = interception.declenchee ? {} : { ...contexteChateau, ...contexte };
  return { interception, ctx };
}

// Uniquement des réactions de conversation. La tête d’humeur ne peut ni
// ouvrir une porte, ni confirmer un fait, ni écrire, ni déclarer un départ.
const reactionsLibres: Partial<Record<HumeurCerveau, string[]>> = {
  douce: [
    'Je t’écoute. Qu’est-ce qui pèse le plus en ce moment ?',
    'Tu veux souffler un peu avant de continuer ?',
    'On peut y aller tout doucement.',
    'On commence par une toute petite chose ?',
  ],
  rose: [
    'Rose ? C’est un reflet de mon anneau. Bon… merci.',
    'Ça, c’était gentil. Mon orbite a à peine dévié.',
    'Je vais faire comme si ma couleur n’avait pas changé.',
    'Merci. Et interdiction de mesurer ce petit éclat rose.',
  ],
  jauge: [
    'Quel détail veux-tu que je regarde en premier ?',
    'Tu veux un avis sur le rythme ou sur la composition ?',
    'Qu’est-ce que tu veux faire ressortir ?',
    'Quel effet cherches-tu à obtenir ?',
  ],
  desolee: [
    'Je suis désolé. Tu veux me raconter ce qui s’est passé ?',
    'C’est dur à entendre. On peut en parler.',
    'Aïe. Tu as besoin de quoi pour le moment ?',
    'On prend une minute pour encaisser ça ?',
  ],
  clin: [
    'Je suis là. Par quoi on commence ?',
    'Je t’écoute, à toi de jouer.',
    'Une idée à essayer ensemble ?',
    'Tu veux me montrer la suite ?',
  ],
};
export function repondreCerveauHybrideDarkKami(
  promptUtilisateur: string,
  options: OptionsCerveauHybride = {},
): ReponseCerveauHybride {
  const etatAvant = options.etat ?? etatConversationHybrideInitial();
  const { interception, ctx } = analyserEntree(promptUtilisateur, options.contexteChateau);
  const graine = options.graine ?? etatAvant.nbTours;

  // COUCHE 1.5 : Perception, intention mémoire, révision situationnelle et événement du tour présent
  const situationAvant = etatAvant.situation ?? representationSituationInitiale();
  const carnetAvant = etatAvant.carnetAutorise ?? [];
  const idsFormulationsConvAvant = etatAvant.idsFormulationsConversation ?? [];
  const revision = percevoirEtReviserSituation(
    interception.messageAssaini,
    ctx,
    situationAvant,
    carnetAvant,
    interception,
    etatAvant.nbTours + 1,
    options.analyseSemantique,
  );

  // COUCHE 2 : Protection -> Continuité situationnelle / Ton persistant / Carnet -> Routage général Astra
  let decision: DecisionInterneDarkKami;
  let texte: string;
  let modeSilence = false;

  if (interception.declenchee && interception.categorie) {
    const rProt = deciderEtFormulerProtection(interception, etatAvant, graine, options.formulationsDejaUtilisees);
    decision = rProt.decision;
    texte = rProt.texte;
  } else {
    const rCont = composerReponseContinuite(
      interception.messageAssaini,
      revision.situation,
      revision.evenementTour,
      revision.carnet,
      revision.intentionMemoire,
      revision.actionCarnet,
      graine,
      idsFormulationsConvAvant,
      options.formulationsDejaUtilisees,
    );
    if (rCont) {
      decision = rCont.decision;
      texte = rCont.texte;
      modeSilence = Boolean(rCont.modeSilence);
    } else {
      const etatAvecSituation: EtatConversationHybride = {
        ...etatAvant,
        situation: revision.situation,
        carnetAutorise: revision.carnet,
        idsFormulationsConversation: idsFormulationsConvAvant,
      };
      const rGen = analyserEtDecider(
        interception.messageAssaini,
        ctx,
        etatAvecSituation,
        graine,
        options.formulationsDejaUtilisees,
      );
      decision = rGen.decision;
      texte = rGen.texte;
    }
  }

  const ton = revision.situation.tonDemande;
  const sem = options.analyseSemantique;
  if (
    decision.situation === 'incertitude_interne_clarification' &&
    ton === 'neutre' &&
    sem?.humeurFiable &&
    sem.fiable &&
    !sem.intention.startsWith('acces_') &&
    !sem.intention.startsWith('demande_') &&
    !sem.intention.startsWith('memoire_')
  ) {
    const humeur = sem.humeurSuggeree;
    const variantes = reactionsLibres[humeur];
    if (variantes && !['cloture_negative', 'annule'].includes(revision.situation.etatTravail ?? '')) {
      decision = {
        ...decision,
        humeurPrincipale: humeur,
        humeurSecondaire: null,
        famille: FAMILLE_PAR_HUMEUR[humeur],
        situation: 'reaction_libre',
        intention: 'reagir_sans_supposer',
        faitsUtilises: [],
        reactionsAdmissibles: [humeur],
      };
      const nouvelles = variantes.filter((v) => !idsFormulationsConvAvant.includes(empreinteFormulation(v)));
      texte = choisirVarianteUnique(
        nouvelles.length ? nouvelles : variantes,
        graine,
        options.formulationsDejaUtilisees,
      );
    }
  }
  if (
    ton === 'serieux' &&
    !interception.declenchee &&
    revision.intentionMemoire.type === 'aucune' &&
    /(?:cratère|orbit|anneau|rougi|rose|gravité|h[ée]h[ée]|pff|sieste|valise|cosmique|dignité de planète|confettis)/iu.test(
      texte,
    ) &&
    !/(?:cratère|orbite|anneau|rose|gravité|valise)/iu.test(interception.messageAssaini)
  ) {
    const humeur = decision.humeurPrincipale === 'rose' ? 'repos' : decision.humeurPrincipale;
    decision = { ...decision, humeurPrincipale: humeur, famille: FAMILLE_PAR_HUMEUR[humeur] };
    texte =
      decision.situation === 'entretien_obtenu'
        ? 'Bravo pour cet entretien. Tu veux préparer les questions ensemble ?'
        : decision.situation === 'scene_ou_plan_termine'
          ? 'Bravo pour le travail terminé. Tu veux revoir un point précis ?'
          : choisirVarianteUnique(
              [
                'Je t’écoute. On reste sur le sujet.',
                'D’accord, je reste concentré.',
                'On continue à ton rythme.',
                'Quel point veux-tu aborder ?',
              ],
              graine,
              options.formulationsDejaUtilisees,
            );
  }

  const sortieCandidate = `[humeur:${decision.humeurPrincipale}] ${texte}`;

  // COUCHE 3 : Vérification déterministe AVANT affichage / voix
  const verif = verifierSortieAvantAffichage(sortieCandidate, interception, { modeSilence });
  const humeurFinale = verif.humeurFinale;
  const familleFinale = FAMILLE_PAR_HUMEUR[humeurFinale];
  const pose = convertirHumeurEnPose(humeurFinale);

  const nouveauSujet =
    interception.declenchee ||
    revision.evenementTour.type.startsWith('limite_') ||
    revision.evenementTour.detail==='recit' ||
    (revision.intentionMemoire.type !== 'aucune' && revision.intentionMemoire.type !== 'evaluer_sans_memoriser')
      ? etatAvant.sujetActif
      : (revision.situation.sujet ?? detecterSujet(interception.messageAssaini, etatAvant.sujetActif));

  const carnetSuivant = interception.declenchee ? carnetAvant : revision.carnet;
  const preferencesSuivantes = carnetSuivant.map((e) => e.contenu);

  const etatSuivant: EtatConversationHybride = {
    nbTours: etatAvant.nbTours + 1,
    sujetActif: nouveauSujet,
    derniereHumeur: humeurFinale,
    derniereFamille: familleFinale,
    dernierFaitChateau: ctx.resumeFaits ?? etatAvant.dernierFaitChateau,
    preferencesAutorisees: preferencesSuivantes,
    situation: revision.situation,
    carnetAutorise: carnetSuivant,
    idsFormulationsConversation: [...idsFormulationsConvAvant, empreinteFormulation(verif.texteFinal)],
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
    modeSilence: modeSilence || ton === 'silence',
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

/**
 * Point d'entrée asynchrone complet (Voie 2 hybride, 0 CU, 100 % hors-ligne) :
 * 1. Couche 1 protection déterministe avant tout encodage (aucun secret brut n'est encodé)
 * 2. Classifieur sémantique local `Xenova/multilingual-e5-small` q8 (mesures locales dans la passation)
 * 3. Cerveau hybride (continuité, carnet intègre, ton transversal, Couche 3)
 */
export async function repondreCerveauHybrideSemantiqueAsync(
  promptUtilisateur: string,
  options: OptionsCerveauHybride & { optionsClassifieur?: OptionsClassifieurSemantique } = {},
): Promise<
  ReponseCerveauHybride & {
    analyseSemantique: AnalyseSemantique | null;
    statut: 'semantique' | 'repli' | 'protection';
    avertissement?: string;
  }
> {
  const { interception } = analyserEntree(promptUtilisateur, options.contexteChateau);
  let analyseSemantique: AnalyseSemantique | null = null;
  if (!interception.declenchee) {
    try {
      analyseSemantique = await analyserMessageSemantique(interception.messageAssaini, options.optionsClassifieur);
    } catch {
      // Ne pas journaliser l'exception du moteur, qui peut contenir le texte.
      return {
        ...repondreCerveauHybrideDarkKami(promptUtilisateur, { ...options, analyseSemantique: undefined }),
        statut: 'repli',
        analyseSemantique: null,
        avertissement: 'Analyse sémantique locale indisponible. Réponses limitées aux règles hors ligne.',
      };
    }
  }

  const rep = repondreCerveauHybrideDarkKami(promptUtilisateur, {
    ...options,
    analyseSemantique: analyseSemantique ?? undefined,
  });
  return { ...rep, analyseSemantique, statut: interception.declenchee ? 'protection' : 'semantique' };
}
