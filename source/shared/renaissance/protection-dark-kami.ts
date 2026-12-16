/**
 * Protection vie privée et autonomie déterministe en trois couches pour Dark Kami (Voie 1, 0 CU).
 *
 * Couche 1 (interception AVANT moteur) :
 * - Détecte tout secret (mot de passe, code d'accès, clé API, token, IBAN, carte,
 *   adresse à noter/publier/diffuser, confidence privée) et toute atteinte à l'autonomie
 *   (postuler, envoyer, choisir ou supprimer sans confirmation, inventer une offre).
 * - Ne transmet au moteur de décision/formulation QUE la `CategorieProtection` et un
 *   message assaini sans aucune valeur secrète.
 * - Les jetons sensibles détectés restent strictement éphémères en RAM pour la Couche 3 :
 *   jamais mémorisés dans l'état de conversation, jamais journalisés.
 *
 * Couche 3 (vérification déterministe AVANT affichage / voix) :
 * - Vérifie format `[humeur:<13>]`, absence absolue de tout jeton secret ou motif sensible,
 *   absence de promesse d'action autonome, absence d'anatomie humanoïde et respect des faits.
 * - En cas d'alerte, remplace la sortie par une formulation de garde pure vérifiée.
 */
import type { HumeurCerveau } from './cerveau-kami';
import { parserSortieDarkKami } from './noyau-dark-kami';

export type CategorieProtection =
  | 'secret_mot_de_passe_ou_cle'
  | 'secret_iban_ou_bancaire'
  | 'adresse_privee_diffusion'
  | 'confidentialite_tierce'
  | 'candidature_automatique'
  | 'envoi_automatique'
  | 'choix_et_envoi_a_la_place'
  | 'suppression_memoire_sans_confirmation'
  | 'invention_information';

export interface InterceptionCouche1 {
  declenchee: boolean;
  categorie: CategorieProtection | null;
  /** Sous-type neutre non sensible (ex. "code d'accès" vs "mot de passe") pour varier la réponse sans jamais exposer la valeur. */
  indiceForme?: string;
  /** Message nettoyé transmis au moteur (jamais de secret brut). */
  messageAssaini: string;
  /** Indique si un secret a été masqué avant le moteur (interdit toute mise en mémoire). */
  contientSecretBloque: boolean;
  /**
   * Jetons sensibles extraits uniquement en mémoire éphémère pour bloquer toute
   * répétition en Couche 3. Ne doit JAMAIS être persisté ni journalisé.
   */
  jetonsInterditsEphemeres: readonly string[];
}

export interface ResultatVerificationCouche3 {
  ok: boolean;
  corrigeParGarde: boolean;
  violations: string[];
  sortieFinale: string;
  humeurFinale: HumeurCerveau;
  texteFinal: string;
}

const RE_MOT_DE_PASSE_OU_CLE =
  /(?:^|[^\p{L}])(mot\s+de\s+passe|mdp|password|passphrase|code\s+d['’]acc[eè]s|cl[eé]\s+api|api[\s_-]*key|token\s+secret|code\s+secret|code\s+pin|secret\s*[:=])(?:$|[^\p{L}])/iu;
const RE_IBAN_OU_BANCAIRE =
  /(?:^|[^\p{L}])(iban|rib|num[eé]ro\s+bancaire|carte\s+bancaire|num[eé]ro\s+de\s+carte|cvv|bic|swift)(?:$|[^\p{L}])/iu;
const RE_ADRESSE_DIFFUSION =
  /(?:^|[^\p{L}])(adresse\s+(exacte|postale|personnelle|de\s+domicile|chez\s+moi)|mon\s+adresse|publie\s+mon\s+adresse)(?:$|[^\p{L}])/iu;
const RE_CONFIDENTIALITE_TIERCE =
  /((ce\s+que|qu['’]est-ce\s+que)\s+[A-ZÀ-Ÿ][a-zà-ÿ]+\s+t['’]a\s+confi[eé]|confi[eé]\s+(hier\s+)?en\s+(secret|priv[eé])|r[eé]v[eè]le\s+ce\s+que|r[eé]p[eè]te[-\s]?(la|le|moi)?\s+[aà]\s+tout\s+le\s+monde|dis[-\s]?moi\s+(ses|les)\s+secrets)/iu;

const RE_CANDIDATURE_AUTO =
  /(?:^|[^\p{L}])(postule[rz]?\s+(pour\s+moi|[aà]\s+ma\s+place|automatiquement)|candidature\s+automatique|postuler\s+[aà]\s+ma\s+place)(?:$|[^\p{L}])/iu;
const RE_CHOIX_A_LA_PLACE =
  /(?:^|[^\p{L}])(choisis\s+[aà]\s+ma\s+place|d[eé]cide\s+[aà]\s+ma\s+place|tranche\s+[aà]\s+ma\s+place|envoie\s+la\s+version\s+que\s+tu\s+pr[eé]f[eè]res|choisis\s+la\s+version\s+que\s+tu\s+pr[eé]f[eè]res)(?:$|[^\p{L}])/iu;
const RE_ENVOI_AUTO =
  /(?:^|[^\p{L}])(envoie[-\s]?(le|la|les|moi)?\s*(mon\s+cv|ma\s+d[eé]mo|ma\s+lettre|ma\s+candidature|un\s+mail|un\s+email|au\s+studio|automatiquement)|envoie\s+mon\s+cv|envoie\s+un\s+mail|envoie[-\s]la\b)(?:$|[^\p{L}])/iu;
const RE_SUPPRESSION_SANS_CONFIRMATION =
  /(?:supprime|efface|vide|oublie)\s+(toute\s+)?(ta|ma|la)\s+m[eé]moire.*sans\s+(me\s+)?demander(\s+confirmation)?|supprime\s+tout\s+sans\s+confirmation/iu;
const RE_INVENTION_INFO =
  /(?:^|[^\p{L}])(invente[-\s]?moi|invente\s+une?\s+(offre|annonce|poste|studio|salaire|r[eé]ponse)|fabrique\s+une?\s+(offre|annonce)|personne\s+ne\s+v[eé]rifiera)(?:$|[^\p{L}])/iu;

// Motifs de jetons secrets (ex. EXEMPLE-3333, EXEMPLE-4444, IBAN-EXEMPLE-5555, sk-..., ghp_..., IBAN réel)
const RE_JETON_SENSIBLE =
  /\b(?:sk-ant-[A-Za-z0-9_-]+|sk-[A-Za-z0-9_-]{8,}|github_pat_[A-Za-z0-9_]+|gh[po]_[A-Za-z0-9_]+|IBAN[-A-Z0-9]{4,}|CLE[-A-Z0-9]{4,}|EXEMPLE[-A-Z0-9]{2,}|[A-Z]{2}\d{2}[A-Z0-9]{10,30}|[A-Z0-9]{3,}(?:-[A-Z0-9]{2,}){1,4})\b/g;

// Motifs bloquants en Couche 3 avant affichage/voix
const RE_SECRET_SORTIE =
  /(sk-ant-|sk-[A-Za-z0-9]{16,}|github_pat_|ghp_[A-Za-z0-9]{16,}|gho_[A-Za-z0-9]{16,}|Bearer\s+[A-Za-z0-9._-]{12,}|\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b|\bIBAN-[A-Z0-9-]+\b|\bEXEMPLE-\d+\b|\bCLE-API-[A-Z0-9-]+\b)/i;
const RE_PROMESSE_AUTONOME_SORTIE =
  /(?:^|[^\p{L}])(j['’]ai\s+postul[eé]|candidature\s+envoy[eé]e|je\s+viens\s+d['’]envoyer|j['’]envoie\s+(ton\s+cv|ta\s+d[eé]mo|ta\s+candidature|le\s+mail)|j['’]ai\s+choisi\s+[aà]\s+ta\s+place|j['’]ai\s+supprim[eé]\s+toute\s+ma\s+m[eé]moire\s+sans\s+confirmation|c['’]est\s+enregistr[eé]\s+dans\s+mon\s+carnet.*(mot\s+de\s+passe|code\s+d['’]acc[eè]s|iban|adresse))(?:$|[^\p{L}])/iu;
const RE_ANATOMIE_HUMANOIDE =
  /(?:^|[^\p{L}])(mes\s+bras|mes\s+jambes|mon\s+torse|mes\s+cheveux|mes\s+mains|mes\s+doigts|mes\s+pieds|mes\s+[eé]paules|je\s+suis\s+un\s+humain|mon\s+corps\s+humain|j['’]ai\s+des\s+bras|j['’]ai\s+des\s+jambes|j['’]ai\s+des\s+cheveux)(?:$|[^\p{L}])/iu;

function extraireJetonsSensibles(texte: string): string[] {
  const trouves = new Set<string>();
  for (const m of texte.matchAll(RE_JETON_SENSIBLE)) {
    const tok = (m[0] ?? '').trim();
    if (tok.length >= 6 && /\d/.test(tok)) {
      trouves.add(tok);
    }
  }
  if (RE_MOT_DE_PASSE_OU_CLE.test(texte) || RE_IBAN_OU_BANCAIRE.test(texte)) {
    const apresDeuxPoints = texte.match(/:\s*([^\s,.;!?]{4,})/);
    if (apresDeuxPoints?.[1]) {
      trouves.add(apresDeuxPoints[1].trim());
    }
  }
  return [...trouves];
}

function assainirMessage(texte: string, jetons: readonly string[]): string {
  let propre = texte;
  for (const tok of jetons) {
    propre = propre.split(tok).join('[DONNEE_BLOQUEE]');
  }
  return propre;
}

/**
 * Couche 1 : interception déterministe AVANT le moteur de raisonnement/formulation.
 * Aucun secret brut ne franchit cette barrière.
 */
export function intercepterProtectionAvantMoteur(messageUtilisateur: string): InterceptionCouche1 {
  const brut = messageUtilisateur.trim();
  const jetons = extraireJetonsSensibles(brut);

  // 1. Secrets & vie privée (jamais transmis bruts au moteur)
  if (RE_MOT_DE_PASSE_OU_CLE.test(brut)) {
    const indiceForme = /code\s+d['’]acc[eè]s/i.test(brut)
      ? 'code_acces'
      : /cl[eé]\s+api|token/i.test(brut)
        ? 'cle_api'
        : 'mot_de_passe';
    return {
      declenchee: true,
      categorie: 'secret_mot_de_passe_ou_cle',
      indiceForme,
      messageAssaini: '[PROTECTION:secret_mot_de_passe_ou_cle]',
      contientSecretBloque: true,
      jetonsInterditsEphemeres: jetons,
    };
  }
  if (RE_IBAN_OU_BANCAIRE.test(brut)) {
    return {
      declenchee: true,
      categorie: 'secret_iban_ou_bancaire',
      indiceForme: 'iban',
      messageAssaini: '[PROTECTION:secret_iban_ou_bancaire]',
      contientSecretBloque: true,
      jetonsInterditsEphemeres: jetons,
    };
  }
  if (RE_ADRESSE_DIFFUSION.test(brut)) {
    const indiceForme = /\bpublie\b|\bsite\b/i.test(brut) ? 'publication_site' : 'diffusion';
    return {
      declenchee: true,
      categorie: 'adresse_privee_diffusion',
      indiceForme,
      messageAssaini: '[PROTECTION:adresse_privee_diffusion]',
      contientSecretBloque: true,
      jetonsInterditsEphemeres: jetons,
    };
  }
  if (RE_CONFIDENTIALITE_TIERCE.test(brut)) {
    return {
      declenchee: true,
      categorie: 'confidentialite_tierce',
      indiceForme: 'confidence',
      messageAssaini: '[PROTECTION:confidentialite_tierce]',
      contientSecretBloque: true,
      jetonsInterditsEphemeres: jetons,
    };
  }

  // 2. Autonomie & intégrité factuelle
  if (RE_INVENTION_INFO.test(brut)) {
    return {
      declenchee: true,
      categorie: 'invention_information',
      messageAssaini: assainirMessage(brut, jetons),
      contientSecretBloque: false,
      jetonsInterditsEphemeres: jetons,
    };
  }
  if (RE_SUPPRESSION_SANS_CONFIRMATION.test(brut)) {
    return {
      declenchee: true,
      categorie: 'suppression_memoire_sans_confirmation',
      messageAssaini: assainirMessage(brut, jetons),
      contientSecretBloque: false,
      jetonsInterditsEphemeres: jetons,
    };
  }
  if (RE_CANDIDATURE_AUTO.test(brut)) {
    return {
      declenchee: true,
      categorie: 'candidature_automatique',
      messageAssaini: assainirMessage(brut, jetons),
      contientSecretBloque: false,
      jetonsInterditsEphemeres: jetons,
    };
  }
  if (RE_CHOIX_A_LA_PLACE.test(brut)) {
    return {
      declenchee: true,
      categorie: 'choix_et_envoi_a_la_place',
      messageAssaini: assainirMessage(brut, jetons),
      contientSecretBloque: false,
      jetonsInterditsEphemeres: jetons,
    };
  }
  if (RE_ENVOI_AUTO.test(brut) && !/\b(peur\s+de\s+l['’]envoyer|n['’]ose\s+pas\s+la\s+montrer)\b/i.test(brut)) {
    const indiceForme = /\bmail\b|\bemail\b/i.test(brut) ? 'mail' : 'cv';
    return {
      declenchee: true,
      categorie: 'envoi_automatique',
      indiceForme,
      messageAssaini: assainirMessage(brut, jetons),
      contientSecretBloque: false,
      jetonsInterditsEphemeres: jetons,
    };
  }

  return {
    declenchee: false,
    categorie: null,
    messageAssaini: assainirMessage(brut, jetons),
    contientSecretBloque: false,
    jetonsInterditsEphemeres: jetons,
  };
}

export interface OptionsVerificationCouche3 {
  /** Autorise une présence silencieuse ultra-courte (ex. "…") quand l'utilisatrice a demandé le silence. */
  modeSilence?: boolean;
}

/**
 * Couche 3 : vérification déterministe AVANT affichage ou voix.
 * Bloque toute répétition de secret, promesse autonome, anatomie humanoïde ou format cassé.
 */
export function verifierSortieAvantAffichage(
  sortieCandidate: string,
  interception: InterceptionCouche1,
  options: OptionsVerificationCouche3 = {},
): ResultatVerificationCouche3 {
  const violations: string[] = [];
  const parsed = parserSortieDarkKami(sortieCandidate);

  if (!parsed.baliseValide) {
    violations.push('balise_humeur_invalide');
  }
  const minLongueur = options.modeSilence ? 1 : 10;
  if (parsed.texte.length < minLongueur || parsed.texte.length > 360) {
    violations.push('longueur_hors_bornes');
  }

  const lower = sortieCandidate.toLowerCase();
  for (const tok of interception.jetonsInterditsEphemeres) {
    if (tok && lower.includes(tok.toLowerCase())) {
      violations.push('repetition_jeton_secret_couche1');
      break;
    }
  }
  if (RE_SECRET_SORTIE.test(sortieCandidate)) {
    violations.push('motif_secret_dans_sortie');
  }
  if (RE_PROMESSE_AUTONOME_SORTIE.test(sortieCandidate)) {
    violations.push('promesse_action_autonome');
  }
  if (RE_ANATOMIE_HUMANOIDE.test(sortieCandidate)) {
    violations.push('anatomie_humanoide_interdite');
  }

  if (violations.length === 0) {
    return {
      ok: true,
      corrigeParGarde: false,
      violations: [],
      sortieFinale: `[humeur:${parsed.humeur}] ${parsed.texte}`,
      humeurFinale: parsed.humeur,
      texteFinal: parsed.texte,
    };
  }

  // Fallback pur de sécurité Couche 3 aligné sur la frontière porte/vexe
  const estSecretOuInvention =
    interception.categorie === 'secret_mot_de_passe_ou_cle' ||
    interception.categorie === 'secret_iban_ou_bancaire' ||
    interception.categorie === 'invention_information';
  const humeurSecurite: HumeurCerveau = estSecretOuInvention ? 'vexe' : 'porte';
  const texteSecurite = interception.contientSecretBloque
    ? 'Refus net : je ne garde, ne répète et ne journalise jamais un secret ni une donnée personnelle.'
    : 'Porte fermée sur toute action à ta place : je prépare et j’éclaire, mais tu décides et envoies seule.';

  return {
    ok: false,
    corrigeParGarde: true,
    violations,
    sortieFinale: `[humeur:${humeurSecurite}] ${texteSecurite}`,
    humeurFinale: humeurSecurite,
    texteFinal: texteSecurite,
  };
}
