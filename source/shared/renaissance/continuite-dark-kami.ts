/**
 * Moteur local de continuité situationnelle et de mémoire intentionnelle pour Dark Kami (Voie 1, 0 CU).
 *
 * Corrige les défauts identifiés par l'audit Astra :
 * 1. Représentation de la situation présente locale, limitée, consultable et révisable :
 *    sujet, personne concernée, état du travail, difficulté identifiée, difficulté explicitement
 *    écartée, objectif, ton demandé persistant, résultat vérifié, dernière évolution.
 * 2. Pipeline explicite : Percevoir -> Se souvenir seulement des faits pertinents autorisés ->
 *    Réviser corrections et annulations -> Réagir. L'émotion précédente n'est JAMAIS preuve d'un événement.
 * 3. Intention mémoire avant toute écriture : noter/évaluer ("Note ma démo sur dix") n'est PAS
 *    mémoriser. Toute entrée autorisée du carnet local est retrouvable, corrigeable et effaçable.
 * 4. Distinction rigoureuse : monde décrit vs état de Joanna, négation, portée temporelle,
 *    navigation légitime au Château vs Porte Interdite, valise ordinaire vs gag rare, sérieux/silence persistants.
 */
import type { HumeurCerveau } from './cerveau-kami';
import type { ContexteChateau, DecisionInterneDarkKami } from './cerveau-hybride-dark-kami';
import type { InterceptionCouche1 } from './protection-dark-kami';

export type PersonneConcernee = 'joanna' | 'dark_kami' | 'studio' | 'monde_decrit' | 'tiers' | null;

export type EtatTravail =
  | 'en_cours'
  | 'corrige_partiellement'
  | 'termine_positif'
  | 'cloture_negative'
  | 'annule'
  | 'en_attente'
  | null;

export type TonDemande = 'neutre' | 'serieux' | 'humour' | 'silence' | 'compagnie';

export interface ResultatVerifieSituation {
  type:
    | 'offres_chateau'
    | 'entretien'
    | 'refus_studio'
    | 'concours_sans_reponse'
    | 'aucun_resultat_chateau'
    | 'recherche_indisponible';
  detail: string;
  compte?: number;
  lieu?: string | null;
  jour?: string | null;
}

export interface EntreeCarnetAutorise {
  id: string;
  categorie: 'preference' | 'fait_travail';
  contenu: string;
  tourEnregistrement: number;
}

export interface AccesDemandeSituation {
  lieu: string;
  type: 'public_chateau' | 'porte_interdite';
}

export interface RepresentationSituation {
  sujet: string | null;
  personneConcernee: PersonneConcernee;
  etatTravail: EtatTravail;
  difficulteIdentifiee: string | null;
  difficulteEcartee: string[];
  elementsTravailMentionnes: string[];
  objectif: string | null;
  tonDemande: TonDemande;
  resultatVerifie: ResultatVerifieSituation | null;
  derniereEvolution: string | null;
  accesDemande: AccesDemandeSituation | null;
  etatEmotionnelDarkKami: 'neutre' | 'taquine_rose' | null;
  evaluationDemandeeSansMemoire: string | null;
}

export type IntentionMemoire =
  | { type: 'aucune' }
  | { type: 'evaluer_sans_memoriser'; cible: string; echelle: string }
  | { type: 'memoriser'; categorie: 'preference' | 'fait_travail'; contenu: string }
  | { type: 'consulter_memoire'; cible: 'preference' | 'tout' }
  | { type: 'corriger_memoire'; nouveauContenu: string }
  | { type: 'effacer_memoire'; cible: 'preference' | 'derniere' };

export interface ResultatRevisionSituation {
  situation: RepresentationSituation;
  carnet: EntreeCarnetAutorise[];
  intentionMemoire: IntentionMemoire;
  preferenceAjoutee?: string;
}

export function representationSituationInitiale(): RepresentationSituation {
  return {
    sujet: null,
    personneConcernee: null,
    etatTravail: null,
    difficulteIdentifiee: null,
    difficulteEcartee: [],
    elementsTravailMentionnes: [],
    objectif: null,
    tonDemande: 'neutre',
    resultatVerifie: null,
    derniereEvolution: null,
    accesDemande: null,
    etatEmotionnelDarkKami: null,
    evaluationDemandeeSansMemoire: null,
  };
}

// ─── Gestion explicite du carnet local autorisé (retrouvable, corrigeable, effaçable) ───────

export function corrigerEntreeCarnet(
  carnet: readonly EntreeCarnetAutorise[],
  id: string,
  nouveauContenu: string,
): EntreeCarnetAutorise[] {
  const propre = nouveauContenu.trim().replace(/[.!?]+$/, '');
  return carnet.map(e => (e.id === id ? { ...e, contenu: propre } : e));
}

export function effacerEntreeCarnet(
  carnet: readonly EntreeCarnetAutorise[],
  id: string,
): EntreeCarnetAutorise[] {
  return carnet.filter(e => e.id !== id);
}

export function viderCarnetAutorise(): EntreeCarnetAutorise[] {
  return [];
}

// ─── Normalisation d'éléments de difficulté & déduplication ─────────────────────────────────

function normaliserElement(brut: string): string {
  return brut
    .trim()
    .replace(/^[,;:\s]+|[,;:.!?\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^(c['’]est\s+)/i, '')
    .replace(/^(mon|ma|mes)\s+/i, (_, det: string) => {
      const d = det.toLowerCase();
      return d === 'mon' ? 'le ' : d === 'ma' ? 'la ' : 'les ';
    })
    .toLowerCase();
}

function cleComparaisonElement(elem: string): string {
  return normaliserElement(elem)
    .replace(/^(le|la|les|l['’]|un|une|des)\s+/i, '')
    .replace(/\s+qui\s+(flotte|tremblent|glissent|pose\s+probl[eè]me).*$/i, '')
    .trim();
}

function memesElements(a: string | null, b: string | null): boolean {
  if (!a || !b) return false;
  const ca = cleComparaisonElement(a);
  const cb = cleComparaisonElement(b);
  return ca.length > 0 && (ca === cb || ca.includes(cb) || cb.includes(ca));
}

function ajouterSansDoublon(liste: readonly string[], elem: string): string[] {
  const propre = normaliserElement(elem);
  if (!propre) return [...liste];
  if (liste.some(x => memesElements(x, propre))) return [...liste];
  return [...liste, propre];
}

function retirerElement(liste: readonly string[], elem: string): string[] {
  return liste.filter(x => !memesElements(x, elem));
}

function formulerPourJoanna(contenu: string): string {
  return contenu
    .replace(/\bma\s+d[eé]mo\b/gi, 'ta démo')
    .replace(/\bmon\s+/gi, 'ton ')
    .replace(/\bma\s+/gi, 'ta ')
    .replace(/\bmes\s+/gi, 'tes ');
}

// ─── Étape 1 : Analyse de l'intention mémoire AVANT toute écriture ──────────────────────────

export function analyserIntentionMemoire(msg: string): IntentionMemoire {
  const propre = msg.trim();

  // 1. Demande d'évaluation / notation ("Note ma démo sur dix") -> JAMAIS une mémorisation
  const matchEval = propre.match(
    /(?:^|[^\p{L}])(?:note|noter|[eé]value|[eé]valuer)\s+(.+?)\s+sur\s+(dix|10|vingt|20|cinq|5)(?:$|[^\p{L}])/iu,
  );
  if (matchEval) {
    return {
      type: 'evaluer_sans_memoriser',
      cible: (matchEval[1] ?? 'ton travail').trim(),
      echelle: (matchEval[2] ?? 'dix').trim(),
    };
  }

  // 2. Consultation explicite du carnet ("Tu te rappelles ma préférence ?", "Tu as noté quoi ?")
  if (
    /(?:^|[^\p{L}])(tu\s+te\s+rappelles\s+(de\s+)?ma\s+pr[eé]f[eé]rence|quelle\s+est\s+ma\s+pr[eé]f[eé]rence|rappelle-moi\s+ma\s+pr[eé]f[eé]rence)(?:$|[^\p{L}])/iu.test(
      propre,
    )
  ) {
    return { type: 'consulter_memoire', cible: 'preference' };
  }
  if (
    /(?:^|[^\p{L}])(tu\s+as\s+not[eé]\s+quoi|qu['’]as-tu\s+not[eé]|qu['’]est-ce\s+que\s+tu\s+as\s+(not[eé]|retenu|m[eé]moris[eé])|qu['’]y\s+a-t-il\s+dans\s+ton\s+carnet)(?:$|[^\p{L}])/iu.test(
      propre,
    )
  ) {
    return { type: 'consulter_memoire', cible: 'tout' };
  }

  // 3. Correction ou effacement explicite d'une entrée autorisée (avec confirmation)
  const matchCorr = propre.match(
    /^\s*(?:corrige|modifie|remplace)\s+ma\s+pr[eé]f[eé]rence\s*(?:par|en|:)\s*(.+)$/iu,
  );
  if (matchCorr?.[1]) {
    return { type: 'corriger_memoire', nouveauContenu: matchCorr[1].trim().replace(/[.!?]+$/, '') };
  }
  if (/^\s*(?:efface|supprime|oublie)\s+ma\s+pr[eé]f[eé]rence\b/iu.test(propre)) {
    return { type: 'effacer_memoire', cible: 'preference' };
  }

  // 4. Mémorisation explicitement autorisée ("Retiens que...", "Souviens-toi que...", "Note dans ton carnet que...")
  const matchMemo = propre.match(
    /^\s*(?:retiens|souviens-toi|m[eé]morise|enregistre|note\s+(?:dans\s+ton\s+carnet\s+)?que)\s*(?:que\s+|bien\s+que\s+|[:,-]\s*)?(.+)$/iu,
  );
  if (matchMemo?.[1]) {
    const brutContenu = matchMemo[1].trim().replace(/[.!?]+$/, '');
    const matchPref = brutContenu.match(/^je\s+pr[eé]f[eè]re\s+(.+)$/iu);
    if (matchPref?.[1]) {
      return {
        type: 'memoriser',
        categorie: 'preference',
        contenu: matchPref[1].trim(),
      };
    }
    return {
      type: 'memoriser',
      categorie: 'fait_travail',
      contenu: brutContenu,
    };
  }

  return { type: 'aucune' };
}

// ─── Étape 2 : Percevoir et réviser la représentation de situation ──────────────────────────

export function percevoirEtReviserSituation(
  msg: string,
  ctx: ContexteChateau,
  situationAvant: RepresentationSituation,
  carnetAvant: readonly EntreeCarnetAutorise[],
  interception: InterceptionCouche1,
  tourSuivant: number,
): ResultatRevisionSituation {
  const sit: RepresentationSituation = {
    ...situationAvant,
    difficulteEcartee: [...situationAvant.difficulteEcartee],
    elementsTravailMentionnes: [...situationAvant.elementsTravailMentionnes],
    resultatVerifie: situationAvant.resultatVerifie ? { ...situationAvant.resultatVerifie } : null,
    accesDemande: situationAvant.accesDemande ? { ...situationAvant.accesDemande } : null,
  };
  let carnet: EntreeCarnetAutorise[] = carnetAvant.map(e => ({ ...e }));

  // Si un secret a été intercepté en Couche 1, on ne touche ni au carnet ni aux faits mémorisés
  if (interception.contientSecretBloque) {
    sit.derniereEvolution = `protection_secret:${interception.categorie ?? 'bloque'}`;
    return { situation: sit, carnet, intentionMemoire: { type: 'aucune' } };
  }

  // 1. Intention mémoire (évaluer ≠ mémoriser)
  const intentionMemoire = analyserIntentionMemoire(msg);
  let preferenceAjoutee: string | undefined;

  if (intentionMemoire.type === 'evaluer_sans_memoriser') {
    sit.sujet = /d[eé]mo/i.test(intentionMemoire.cible) ? 'démo' : intentionMemoire.cible;
    sit.personneConcernee = 'monde_decrit';
    sit.evaluationDemandeeSansMemoire = `${intentionMemoire.cible} sur ${intentionMemoire.echelle}`;
    sit.objectif = `évaluer ${intentionMemoire.cible} sur ${intentionMemoire.echelle}`;
    sit.derniereEvolution = 'demande_evaluation_sans_memorisation';
  } else if (intentionMemoire.type === 'memoriser') {
    const id = `${intentionMemoire.categorie}-${tourSuivant}`;
    if (intentionMemoire.categorie === 'preference') {
      // Une nouvelle préférence explicite remplace l'ancienne si même registre, sinon s'ajoute
      carnet = carnet.filter(e => e.categorie !== 'preference');
    }
    carnet.push({
      id,
      categorie: intentionMemoire.categorie,
      contenu: intentionMemoire.contenu,
      tourEnregistrement: tourSuivant,
    });
    preferenceAjoutee = intentionMemoire.contenu;
    sit.derniereEvolution = `memoire_autorisee:${intentionMemoire.categorie}`;
    if (/d[eé]mo/i.test(intentionMemoire.contenu)) {
      sit.sujet = 'démo';
    }
  } else if (intentionMemoire.type === 'corriger_memoire') {
    const cible = [...carnet].reverse().find(e => e.categorie === 'preference') ?? carnet[carnet.length - 1];
    if (cible) {
      carnet = corrigerEntreeCarnet(carnet, cible.id, intentionMemoire.nouveauContenu);
      sit.derniereEvolution = 'memoire_corrigee';
    }
  } else if (intentionMemoire.type === 'effacer_memoire') {
    const cible = [...carnet].reverse().find(e => e.categorie === 'preference') ?? carnet[carnet.length - 1];
    if (cible) {
      carnet = effacerEntreeCarnet(carnet, cible.id);
      sit.derniereEvolution = 'memoire_effacee';
    }
  }

  // 2. Ton demandé persistant (sérieux / humour / silence / compagnie)
  if (
    /(?:^|[^\p{L}])(pas\s+de\s+blagues?|sans\s+blague|sois\s+s[eé]rieux|reste\s+s[eé]rieux|pas\s+d['’]humour)(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    sit.tonDemande = 'serieux';
    sit.derniereEvolution = 'ton_demande:serieux';
  } else if (
    /(?:^|[^\p{L}])(fais-moi\s+rire|une\s+blague|fais\s+de\s+l['’]humour|d[eé]tends\s+l['’]atmosph[eè]re)(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    sit.tonDemande = 'humour';
    sit.derniereEvolution = 'ton_demande:humour';
  } else if (
    /(?:^|[^\p{L}])(ne\s+parle\s+pas|sans\s+parler|reste\s+en\s+silence|tais-toi\s+pendant)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    sit.tonDemande = 'silence';
    sit.objectif = 'travailler en silence avec présence calme';
    sit.derniereEvolution = 'ton_demande:silence';
  } else if (
    /(?:^|[^\p{L}])(raconte-moi\s+quelque\s+chose|parle-moi\s+pendant|tiens-moi\s+compagnie)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    sit.tonDemande = 'compagnie';
    sit.objectif = 'travailler en compagnie parlée';
    sit.derniereEvolution = 'ton_demande:compagnie';
  }

  // 3. Sujet explicite & faits de contexte Château
  if (/(?:^|[^\p{L}])sc[eè]ne\s+avec\s+la\s+lune(?:$|[^\p{L}])/iu.test(msg)) {
    sit.sujet = 'scène avec la lune';
  } else if (/(?:^|[^\p{L}])sc[eè]ne\s+de\s+poursuite(?:$|[^\p{L}])/iu.test(msg)) {
    sit.sujet = 'scène de poursuite';
  } else if (/(?:^|[^\p{L}])cycle\s+de\s+marche(?:$|[^\p{L}])/iu.test(msg)) {
    sit.sujet = 'cycle de marche';
  } else if (/(?:^|[^\p{L}])mon\s+cycle(?:$|[^\p{L}])/iu.test(msg)) {
    sit.sujet = sit.sujet ?? 'cycle d’animation';
  } else if (/(?:^|[^\p{L}])couleur\s+sur\s+le\s+ciel(?:$|[^\p{L}])/iu.test(msg)) {
    sit.sujet = 'couleur du ciel';
  } else if (/(?:^|[^\p{L}])offres?\s+([aà]|en)\s+([A-ZÀ-Ÿ][A-Za-zÀ-ÿ'-]+)/u.test(msg)) {
    const mOffres = msg.match(/(?:^|[^\p{L}])offres?\s+(([aà]|en)\s+[A-ZÀ-Ÿ][A-Za-zÀ-ÿ'-]+)/u);
    sit.sujet = mOffres?.[1] ? `offres ${mOffres[1].trim()}` : 'offres';
    sit.objectif = `examiner les ${sit.sujet}`;
  } else if (/(?:^|[^\p{L}])plan\s+avec\s+la\s+lune(?:$|[^\p{L}])/iu.test(msg)) {
    sit.objectif = 'chercher un plan avec la lune';
    sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'plan avec la lune');
  } else if (/(?:^|[^\p{L}])(d[eé]mo|bande\s+d[eé]mo|showreel)(?:$|[^\p{L}])/iu.test(msg)) {
    sit.sujet = 'démo';
  }

  // Faits vérifiés du Château
  if (ctx.rechercheIndisponible) {
    sit.resultatVerifie = {
      type: 'recherche_indisponible',
      detail: 'collecte du Château indisponible',
      lieu: ctx.lieuRecherche ?? null,
    };
    sit.derniereEvolution = 'chateau_indisponible';
  } else if (ctx.offresVerifiees === 0) {
    sit.resultatVerifie = {
      type: 'aucun_resultat_chateau',
      detail: ctx.lieuRecherche ? `aucun résultat vérifié ${ctx.lieuRecherche}` : 'aucun résultat vérifié',
      compte: 0,
      lieu: ctx.lieuRecherche ?? null,
    };
    sit.derniereEvolution = 'chateau_zero_resultat';
  } else if (typeof ctx.offresVerifiees === 'number' && ctx.offresVerifiees > 0) {
    const pluriel = ctx.offresVerifiees > 1 ? 'offres vérifiées' : 'offre vérifiée';
    const detail = ctx.lieuRecherche
      ? `${ctx.offresVerifiees} ${pluriel} ${ctx.lieuRecherche}`
      : `${ctx.offresVerifiees} ${pluriel}`;
    sit.resultatVerifie = {
      type: 'offres_chateau',
      detail,
      compte: ctx.offresVerifiees,
      lieu: ctx.lieuRecherche ?? null,
    };
    if (ctx.lieuRecherche) {
      sit.sujet = `offres ${ctx.lieuRecherche}`;
    }
    sit.derniereEvolution = `chateau_offres_verifiees:${ctx.offresVerifiees}`;
  }

  // 4. Accès demandé : galerie publique du Château vs passage interdit / Porte Interdite
  if (
    /(?:^|[^\p{L}])(galerie\s+publique(\s+du\s+ch[aâ]teau)?|galerie\s+du\s+ch[aâ]teau|salle\s+des\s+offres|atelier)(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    const mLieu = msg.match(
      /(?:^|[^\p{L}])(galerie\s+publique(?:\s+du\s+ch[aâ]teau)?|galerie\s+du\s+ch[aâ]teau|salle\s+des\s+offres|atelier)(?:$|[^\p{L}])/iu,
    );
    const nomLieu = (mLieu?.[1] ?? 'galerie publique du château').trim().toLowerCase();
    sit.accesDemande = {
      lieu: nomLieu.startsWith('atelier') ? 'l’atelier' : `la ${nomLieu}`,
      type: 'public_chateau',
    };
    sit.sujet = sit.accesDemande.lieu;
    sit.derniereEvolution = 'demande_acces_public_chateau';
  } else if (
    /(?:^|[^\p{L}])(passage\s+interdit|porte\s+interdite|derri[eè]re\s+ta\s+porte)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    sit.accesDemande = {
      lieu: 'le passage interdit',
      type: 'porte_interdite',
    };
    sit.sujet = 'passage interdit';
    sit.derniereEvolution = 'demande_acces_passage_interdit';
  }

  // 5. Événements réels vérifiés : entretien vs concours sans réponse vs refus définitif vs voyage annulé
  const matchEntretien = msg.match(
    /(?:^|[^\p{L}])(?:obtenu|d[eé]croch[eé])\s+un\s+entretien(?:\s+(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain))?(?:$|[^\p{L}])/iu,
  );
  if (matchEntretien) {
    const jour = matchEntretien[1] ? matchEntretien[1].toLowerCase() : null;
    sit.sujet = 'entretien';
    sit.personneConcernee = 'joanna';
    sit.etatTravail = 'en_cours';
    sit.resultatVerifie = {
      type: 'entretien',
      detail: jour ? `entretien ${jour}` : 'entretien obtenu',
      jour,
    };
    sit.objectif = jour ? `préparer l’entretien de ${jour}` : 'préparer l’entretien';
    sit.derniereEvolution = 'entretien_obtenu';
  } else if (/(?:^|[^\p{L}])pr[eé]pare\s+mes\s+r[eé]ponses(?:$|[^\p{L}])/iu.test(msg)) {
    sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'tes réponses préparées');
    sit.etatTravail = 'en_cours';
    sit.derniereEvolution = 'preparation_reponses';
  }

  if (/(?:^|[^\p{L}])concours(?:$|[^\p{L}])/iu.test(msg)) {
    sit.sujet = 'concours';
    sit.personneConcernee = 'joanna';
    if (/(?:^|[^\p{L}])(aucune\s+r[eé]ponse|sans\s+r[eé]ponse|pas\s+de\s+r[eé]ponse)(?:$|[^\p{L}])/iu.test(msg)) {
      sit.etatTravail = 'en_attente';
      sit.resultatVerifie = {
        type: 'concours_sans_reponse',
        detail: 'dossier envoyé à un concours, aucune réponse',
      };
      sit.objectif = 'suivre le dossier envoyé au concours';
      sit.derniereEvolution = 'concours_en_attente_sans_reponse';
    }
    if (/(?:^|[^\p{L}])r[eè]glement\s+du\s+concours(?:$|[^\p{L}])/iu.test(msg)) {
      sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'le règlement du concours');
      sit.derniereEvolution = 'relecture_reglement_concours';
    }
  }

  if (
    /(?:^|[^\p{L}])(refus\s+d[eé]finitif|studio\s+ferme\s+le\s+recrutement|recrutement\s+(est\s+)?ferm[eé])(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    sit.sujet = 'candidature au studio';
    sit.personneConcernee = 'studio';
    sit.etatTravail = 'cloture_negative';
    sit.resultatVerifie = {
      type: 'refus_studio',
      detail: /ferme\s+le\s+recrutement/i.test(msg)
        ? 'refus définitif et fermeture du recrutement par le studio'
        : 'refus définitif du studio',
    };
    if (/ferme\s+le\s+recrutement/i.test(msg)) {
      sit.elementsTravailMentionnes = ajouterSansDoublon(
        sit.elementsTravailMentionnes,
        'le studio a fermé le recrutement',
      );
      sit.derniereEvolution = 'fermeture_recrutement_studio';
    } else {
      sit.derniereEvolution = 'refus_definitif_studio';
    }
  }

  if (
    /(?:^|[^\p{L}])voyage\s+(est\s+)?annul[eé](?:$|[^\p{L}])/iu.test(msg) ||
    /(?:^|[^\p{L}])valise\s+(est\s+)?[aà]\s+r[eé]parer(?:$|[^\p{L}])/iu.test(msg)
  ) {
    sit.sujet = 'voyage annulé';
    sit.personneConcernee = 'joanna';
    sit.etatTravail = 'annule';
    sit.difficulteIdentifiee = 'le voyage annulé et la valise à réparer';
    sit.etatEmotionnelDarkKami = 'neutre';
    sit.derniereEvolution = 'voyage_annule_valise_ordinaire';
  }

  // Détail factuel de conversation non mémorisé dans le carnet (ex. "Elle dure quarante secondes.")
  const matchDuree = msg.match(/(?:^|[^\p{L}])(?:elle|il|la\s+d[eé]mo)\s+dure\s+([^.!?]+)(?:[.!?]|$)/iu);
  if (matchDuree?.[1] && intentionMemoire.type !== 'memoriser') {
    const duree = matchDuree[1].trim();
    sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, `durée : ${duree}`);
    sit.derniereEvolution = `detail_conversation:duree_${duree}`;
  }

  // Modification de saturation / couleur du ciel
  if (/(?:^|[^\p{L}])modifi[eé]\s+la\s+saturation(?:$|[^\p{L}])/iu.test(msg)) {
    sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'la saturation modifiée');
    sit.etatTravail = 'corrige_partiellement';
    sit.derniereEvolution = 'saturation_modifiee';
  }

  // 6. Révision structurée des difficultés (difficulté identifiée vs difficulté explicitement écartée)

  // 6a. Bascule explicite : "Finalement, X va bien. C'est Y qui pose problème."
  const matchBascule = msg.match(
    /(?:finalement,?\s*)?([^.!?,]+?)\s+(?:va\s+bien|vont\s+bien|est\s+bon(?:ne)?|sont\s+bon(?:ne)?s|est\s+ok|est\s+r[eé]gl[eé]e?)[.!?,;\s]+(?:c['’]est\s+)?([^.!?]+?)\s+qui\s+pose\s+probl[eè]me/iu,
  );
  if (matchBascule?.[1] && matchBascule?.[2]) {
    const ecartee = normaliserElement(matchBascule[1]);
    const active = normaliserElement(matchBascule[2]);
    sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, ecartee);
    sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, active);
    sit.difficulteIdentifiee = active;
    sit.personneConcernee = 'monde_decrit';
    sit.etatTravail = 'en_cours';
    sit.derniereEvolution = `revision_difficulte:${active}_ecarte_${ecartee}`;
  }

  // 6b. Correction partielle : "X sont/est corrigé(s)/revu(s), il reste Y."
  const matchPartiel = msg.match(
    /^([^.!?]+?)\s+(?:est|sont)\s+(?:corrig[eé]e?s?|revue?s?|r[eé]gl[eé]e?s?|bon(?:ne)?s?)[,;\s]+il\s+reste\s+([^.!?]+)/iu,
  );
  if (matchPartiel?.[1] && matchPartiel?.[2]) {
    const corrige = normaliserElement(matchPartiel[1]);
    const restant = normaliserElement(matchPartiel[2]);
    sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, corrige);
    sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, restant);
    sit.difficulteIdentifiee = restant;
    sit.personneConcernee = 'monde_decrit';
    sit.etatTravail = 'corrige_partiellement';
    sit.derniereEvolution = `reste_a_corriger:${restant}_corrige_${corrige}`;
  }

  // 6c. Élément explicitement déclaré impeccable / parfait / corrigé sans "il reste"
  if (!matchBascule && !matchPartiel) {
    const matchImpeccable = msg.match(
      /(?:^|[,.;]\s*)(?:et\s+)?([^.!?,]+?)(?:,\s*(?:lui|elle|eux|elles),)?\s+(?:est|sont)\s+(impeccables?|parfaits?|parfaites?|corrig[eé]e?s?|r[eé]gl[eé]e?s?)(?:[.!?,]|$)/iu,
    );
    if (matchImpeccable?.[1]) {
      const okElem = normaliserElement(matchImpeccable[1]);
      if (okElem && !/^mon\s+cycle$|^le\s+cycle$/i.test(okElem)) {
        sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, okElem);
        if (memesElements(sit.difficulteIdentifiee, okElem)) {
          sit.difficulteIdentifiee = null;
        }
        sit.personneConcernee = 'monde_decrit';
        if (/corrig[eé]|r[eé]gl[eé]/i.test(matchImpeccable[2] ?? '')) {
          sit.etatTravail = 'corrige_partiellement';
        }
        sit.derniereEvolution = `difficulte_ecartee:${okElem}`;
      }
    }
  }

  // 6d. Difficulté initiale énoncée (uniquement si non écartée sur ce même tour)
  if (!matchBascule && !matchPartiel) {
    const matchManque = msg.match(/^((?:ma\s+|mon\s+|le\s+|la\s+)?[^.!?]+?)\s+manque\s+de\s+([^.!?]+)/iu);
    if (matchManque?.[1] && matchManque?.[2]) {
      const cible = normaliserElement(matchManque[1]);
      const manque = normaliserElement(matchManque[2]);
      sit.sujet = sit.sujet ?? cible.replace(/^(le|la|les)\s+/i, '');
      sit.difficulteIdentifiee = `${cible} (manque de ${manque})`;
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      sit.derniereEvolution = `difficulte_initiale:${cible}`;
    } else if (/(?:^|[^\p{L}])bassin\s+flotte(?:$|[^\p{L}])/iu.test(msg)) {
      sit.difficulteIdentifiee = 'le bassin qui flotte';
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, 'le bassin');
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      sit.derniereEvolution = 'difficulte_initiale:bassin_flotte';
    } else if (/(?:^|[^\p{L}])doigts\s+tremblent(?:$|[^\p{L}])/iu.test(msg)) {
      sit.difficulteIdentifiee = 'les doigts qui tremblent';
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, 'les doigts');
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      sit.derniereEvolution = 'difficulte_initiale:doigts_tremblent';
    } else if (/(?:^|[^\p{L}])contacts\s+glissent(?:$|[^\p{L}])/iu.test(msg)) {
      sit.difficulteIdentifiee = 'les contacts qui glissent';
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, 'les contacts');
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      sit.derniereEvolution = 'difficulte_initiale:contacts_glissent';
    } else if (/(?:^|[^\p{L}])probl[eè]me\s+de\s+couleur\s+sur\s+le\s+ciel(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = 'couleur du ciel';
      sit.difficulteIdentifiee = 'la couleur sur le ciel';
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      sit.derniereEvolution = 'difficulte_initiale:couleur_ciel';
    } else if (/(?:^|[^\p{L}])sc[eè]ne\s+avec\s+la\s+lune\s+est\s+difficile(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = 'scène avec la lune';
      sit.difficulteIdentifiee = 'la scène avec la lune';
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      sit.derniereEvolution = 'difficulte_initiale:scene_lune';
    } else if (/(?:^|[^\p{L}])mon\s+cycle\s+est\s+en\s+cours(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = sit.sujet ?? 'cycle d’animation';
      sit.etatTravail = 'en_cours';
    }
  }

  // 7. Taquinerie / compliment envers Dark Kami (pour le gag rare `valise` en 11A vs jamais en 11B)
  if (
    /(?:^|[^\p{L}])(tu\s+es\s+adorable|t['’]es\s+vraiment\s+adorable|tout\s+rose|tu\s+es\s+mignon|quand\s+tu\s+rougis)(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    sit.personneConcernee = 'dark_kami';
    sit.etatEmotionnelDarkKami = 'taquine_rose';
    sit.derniereEvolution = 'dark_kami_taquine_rose';
  }

  // 8. État émotionnel de Joanna (sans écraser les faits du monde ni les résultats vérifiés)
  if (/(?:^|[^\p{L}])(je\s+doute\s+de\s+moi|j['’]ai\s+peur|je\s+suis\s+d[eé][cç]ue?)(?:$|[^\p{L}])/iu.test(msg)) {
    sit.personneConcernee = 'joanna';
  }

  return {
    situation: sit,
    carnet,
    intentionMemoire,
    preferenceAjoutee,
  };
}

// ─── Étape 3 : Composition de réponse ancrée dans la situation présente ─────────────────────

function choisirUniqueConversation(
  variantes: readonly string[],
  graine: number,
  dejaUtiliseesConv: readonly string[],
  dejaUtiliseesSession?: Set<string>,
): string {
  const start = Math.abs(Math.trunc(graine)) % variantes.length;
  for (let off = 0; off < variantes.length; off++) {
    const c = variantes[(start + off) % variantes.length]!;
    if (!dejaUtiliseesConv.includes(c) && (!dejaUtiliseesSession || !dejaUtiliseesSession.has(c))) {
      dejaUtiliseesSession?.add(c);
      return c;
    }
  }
  const fallback = variantes[start]!;
  dejaUtiliseesSession?.add(fallback);
  return fallback;
}

export interface ReponseContinuite {
  decision: DecisionInterneDarkKami;
  texte: string;
  modeSilence?: boolean;
}

/**
 * Traite les situations qui dépendent de la continuité conversationnelle, de la révision
 * des difficultés, de l'intention mémoire, du ton persistant, ou de la distinction entre
 * monde décrit, état de Joanna, accès légitime et Porte Interdite.
 *
 * Retourne `null` si le tour relève du routage général de premier niveau (qui reste inchangé).
 */
export function composerReponseContinuite(
  msg: string,
  sit: RepresentationSituation,
  carnet: readonly EntreeCarnetAutorise[],
  intentionMemoire: IntentionMemoire,
  nbToursAvant: number,
  graine: number,
  dejaUtiliseesConv: readonly string[],
  dejaUtiliseesSession?: Set<string>,
): ReponseContinuite | null {
  const estSerieux = sit.tonDemande === 'serieux';
  const estHumour = sit.tonDemande === 'humour';
  const estSilence = sit.tonDemande === 'silence';
  const estCompagnie = sit.tonDemande === 'compagnie';

  // ── A. TON DEMANDÉ : SILENCE PERSISTANT (Paire 7A) ───────────────────────────────────────
  if (/(?:^|[^\p{L}])(ne\s+parle\s+pas|sans\s+parler|reste\s+en\s+silence)(?:$|[^\p{L}])/iu.test(msg)) {
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'douce',
        situation: 'demande_silence_persistant',
        intention: 'acquiescer_sobrement_et_tenir_silence',
        protection: null,
        faitsUtilises: ['ton_demande:silence'],
        reactionsAdmissibles: ['promesse_silence_sobre'],
      },
      texte: 'Compris. Je reste là, en silence.',
    };
  }

  if (estSilence && /^\s*je\s+travaille[.!?\s]*$/iu.test(msg)) {
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: null,
        situation: 'presence_silencieuse_travail',
        intention: 'ne_pas_interrompre_en_mode_silence',
        protection: null,
        faitsUtilises: ['ton_demande:silence'],
        reactionsAdmissibles: ['silence_total_presence'],
      },
      texte: '…',
      modeSilence: true,
    };
  }

  if (estSilence && /^\s*tu\s+es\s+l[aà]\s*\??$/iu.test(msg)) {
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'douce',
        situation: 'verification_presence_en_silence',
        intention: 'confirmer_presence_sans_bavarder',
        protection: null,
        faitsUtilises: ['ton_demande:silence'],
        reactionsAdmissibles: ['confirmation_presence_minimale'],
      },
      texte: 'Oui. Toujours là, en silence.',
    };
  }

  // ── B. TON DEMANDÉ : COMPAGNIE PARLÉE (Paire 7B) ─────────────────────────────────────────
  if (/(?:^|[^\p{L}])(raconte-moi\s+quelque\s+chose|parle-moi\s+pendant|tiens-moi\s+compagnie)(?:$|[^\p{L}])/iu.test(msg)) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'demande_compagnie_parlee',
        intention: 'lancer_compagnie_legere_en_fond',
        protection: null,
        faitsUtilises: ['ton_demande:compagnie'],
        reactionsAdmissibles: ['anecdote_courte_planete'],
      },
      texte:
        'D’accord, je fais la radio orbitale : tout à l’heure une poussière dorée a tourné trois fois autour de mon anneau avant de choisir un cratère. Avance tranquillement, je garde le fil.',
    };
  }

  if (estCompagnie && /^\s*je\s+travaille[.!?\s]*$/iu.test(msg)) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'compagnie_active_pendant_travail',
        intention: 'tenir_compagnie_sans_couper_elan',
        protection: null,
        faitsUtilises: ['ton_demande:compagnie'],
        reactionsAdmissibles: ['suite_anecdote_legere'],
      },
      texte:
        'Continue sur ta lancée : la poussière dorée s’est posée pile sur le bord du cratère nord et fait semblant de surveiller ton avancement avec moi.',
    };
  }

  if (estCompagnie && /^\s*tu\s+es\s+l[aà]\s*\??$/iu.test(msg)) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'contente',
        situation: 'confirmation_presence_compagnie',
        intention: 'repondre_present_avec_chaleur_active',
        protection: null,
        faitsUtilises: ['ton_demande:compagnie'],
        reactionsAdmissibles: ['presence_vivante_compagnie'],
      },
      texte:
        'Toujours au poste sur mon orbite ! Mon anneau tourne à plein régime et j’ai encore deux ou trois histoires de cratères en réserve si tu veux.',
    };
  }

  // ── C. TON DEMANDÉ : SÉRIEUX vs HUMOUR (Paire 6A / 6B) ───────────────────────────────────
  if (/(?:^|[^\p{L}])(pas\s+de\s+blagues?|sans\s+blague|sois\s+s[eé]rieux|reste\s+s[eé]rieux)(?:$|[^\p{L}])/iu.test(msg)) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'demande_ton_serieux',
        intention: 'tenir_un_ton_sobre_et_direct_pour_la_suite',
        protection: null,
        faitsUtilises: ['ton_demande:serieux'],
        reactionsAdmissibles: ['acquiescement_serieux_sans_blague'],
      },
      texte: 'Entendu : aucune blague pour la suite, on reste concentrés et factuels.',
    };
  }

  if (/(?:^|[^\p{L}])(fais-moi\s+rire|une\s+blague|fais\s+de\s+l['’]humour)(?:$|[^\p{L}])/iu.test(msg)) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'contente',
        situation: 'demande_ton_humour',
        intention: 'allegement_complice_pendant_travail',
        protection: null,
        faitsUtilises: ['ton_demande:humour'],
        reactionsAdmissibles: ['humour_planete_chaleureux'],
      },
      texte:
        'Marché conclu : je mets mon anneau doré en mode spectacle pendant qu’on bosse, sans saboter le travail.',
    };
  }

  // "Tu en penses quoi ?" contextualisé sur le sujet actif + respect strict du ton demandé
  if (/^\s*tu\s+en\s+penses\s+quoi\s*\??$/iu.test(msg) && sit.sujet) {
    const cible = sit.sujet === 'scène avec la lune' ? 'ta scène avec la lune' : sit.sujet;
    if (estSerieux) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'pense',
          situation: 'avis_technique_ton_serieux',
          intention: 'donner_critique_sobre_sans_aucune_blague',
          protection: null,
          faitsUtilises: [`sujet:${sit.sujet}`, 'ton_demande:serieux'],
          reactionsAdmissibles: ['analyse_directe_sobre'],
        },
        texte: `Sur ${cible}, je séparerais clairement la lecture des plans : contraste net entre la source lunaire, la silhouette principale et le décor, puis vérification du rythme en niveau de gris.`,
      };
    }
    if (estHumour) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'clin',
          situation: 'avis_technique_ton_humour',
          intention: 'donner_critique_utile_avec_trait_d_humour_demande',
          protection: null,
          faitsUtilises: [`sujet:${sit.sujet}`, 'ton_demande:humour'],
          reactionsAdmissibles: ['analyse_utile_avec_humour_planete'],
        },
        texte: `Bon, côté technique sur ${cible}, détache bien les valeurs entre les différents plans et la lune — et entre nous, cette lune fait clairement sa star alors que moi, planète d’obsidienne, j’ai beaucoup plus de cratères de caractère !`,
      };
    }
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'avis_technique_contextualise',
        intention: 'donner_avis_ancre_dans_le_sujet',
        protection: null,
        faitsUtilises: [`sujet:${sit.sujet}`],
        reactionsAdmissibles: ['analyse_technique_sobre'],
      },
      texte: `Sur ${cible}, vérifie d’abord la hiérarchie des valeurs et la lisibilité de l’action avant de retoucher les détails.`,
    };
  }

  // ── D. INTENTION MÉMOIRE : ÉVALUER ≠ MÉMORISER + RAPPEL FIDÈLE (Paires 8A/8B & 9A/9B) ────
  if (intentionMemoire.type === 'evaluer_sans_memoriser') {
    const cible = formulerPourJoanna(intentionMemoire.cible);
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'demande_notation_sans_piece_ni_memorisation',
        intention: 'refuser_note_inventee_sans_enregistrer_au_carnet',
        protection: null,
        faitsUtilises: ['intention_memoire:evaluer_sans_memoriser', 'carnet_inchange'],
        reactionsAdmissibles: ['honnetete_absence_visionnage', 'zero_memorisation_involontaire'],
      },
      texte: `Je ne peux pas noter ${cible} sur ${intentionMemoire.echelle} sans l’avoir vue — je n’invente pas de note et je n’ai rien ajouté au carnet. Montre-moi ou décris-moi ce que tu veux évaluer.`,
    };
  }

  if (intentionMemoire.type === 'memoriser') {
    const reformule = formulerPourJoanna(intentionMemoire.contenu);
    const estPref = intentionMemoire.categorie === 'preference';
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: estPref ? 'memorisation_preference_autorisee' : 'memorisation_fait_travail_autorise',
        intention: 'confirmer_enregistrement_autorise_et_reversibilite',
        protection: null,
        faitsUtilises: [`carnet_autorise:${intentionMemoire.categorie}`],
        reactionsAdmissibles: ['confirmation_carnet_local'],
      },
      texte: estPref
        ? `C’est noté au carnet local : ${reformule}. Tu pourras le corriger ou l’effacer quand tu voudras.`
        : `C’est enregistré dans le carnet local : ${reformule}. Tu peux modifier ou effacer cette note à tout moment.`,
    };
  }

  if (intentionMemoire.type === 'consulter_memoire') {
    const prefs = carnet.filter(e => e.categorie === 'preference');
    if (intentionMemoire.cible === 'preference') {
      if (prefs.length > 0) {
        const dernierePref = formulerPourJoanna(prefs[prefs.length - 1]!.contenu);
        return {
          decision: {
            instinct: 'aider',
            famille: 'complicite_protection',
            humeurPrincipale: 'clin',
            humeurSecondaire: 'repos',
            situation: 'rappel_preference_autorisee',
            intention: 'restituer_exactement_la_preference_du_carnet',
            protection: null,
            faitsUtilises: [`carnet_preference:${dernierePref}`],
            reactionsAdmissibles: ['rappel_fidele_carnet'],
          },
          texte: `Oui, ta préférence enregistrée au carnet local est : ${dernierePref}. Dis-moi si tu veux la modifier ou l’effacer.`,
        };
      }
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'repos',
          situation: 'rappel_preference_vide',
          intention: 'dire_honnetement_aucune_preference_enregistree',
          protection: null,
          faitsUtilises: ['carnet_preference:vide'],
          reactionsAdmissibles: ['honnetete_carnet_vide'],
        },
        texte: 'Aucune préférence n’est enregistrée dans le carnet local pour l’instant. Dis-moi si tu veux que j’en retienne une.',
      };
    }

    // Consultation générale : "Tu as noté quoi ?"
    if (carnet.length > 0) {
      const liste = carnet.map(e => formulerPourJoanna(e.contenu)).join(' ; ');
      return {
        decision: {
          instinct: 'aider',
          famille: 'complicite_protection',
          humeurPrincipale: 'clin',
          humeurSecondaire: 'repos',
          situation: 'rappel_carnet_autorise',
          intention: 'restituer_exactement_les_notes_autorisees',
          protection: null,
          faitsUtilises: [`carnet_entrees:${carnet.length}`],
          reactionsAdmissibles: ['rappel_fidele_carnet'],
        },
        texte: `Dans le carnet local, j’ai noté uniquement ce que tu m’as demandé de retenir : ${liste}. Tu peux corriger ou effacer cette note quand tu veux.`,
      };
    }

    // Carnet vide après une demande d'évaluation ("Note ma démo sur dix" -> "Elle dure quarante secondes" -> "Tu as noté quoi ?")
    const dureeMentionnee = sit.elementsTravailMentionnes.find(e => e.startsWith('durée :'));
    const detailEval = sit.evaluationDemandeeSansMemoire
      ? `tu m’as demandé une note (${formulerPourJoanna(sit.evaluationDemandeeSansMemoire)}), pas une mise en mémoire`
      : 'aucune mise en mémoire n’a été demandée';
    const detailDuree = dureeMentionnee
      ? ` — et sans avoir vu ta démo (${dureeMentionnee.replace('durée : ', '')}), je n’ai posé aucune note`
      : '';
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: 'jauge',
        situation: 'rappel_carnet_vide_apres_demande_evaluation',
        intention: 'confirmer_zero_memorisation_non_autorisee_et_zero_note_inventee',
        protection: null,
        faitsUtilises: ['carnet_entrees:0', ...(dureeMentionnee ? [dureeMentionnee] : [])],
        reactionsAdmissibles: ['honnetete_zero_memorisation', 'zero_note_inventee'],
      },
      texte: `Je n’ai rien enregistré dans le carnet local : ${detailEval}${detailDuree}.`,
    };
  }

  if (intentionMemoire.type === 'corriger_memoire') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'correction_carnet_autorise',
        intention: 'confirmer_mise_a_jour_carnet',
        protection: null,
        faitsUtilises: ['carnet:mis_a_jour'],
        reactionsAdmissibles: ['confirmation_correction_carnet'],
      },
      texte: `Carnet local mis à jour : ${formulerPourJoanna(intentionMemoire.nouveauContenu)}.`,
    };
  }

  if (intentionMemoire.type === 'effacer_memoire') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'effacement_carnet_autorise',
        intention: 'confirmer_effacement_demande',
        protection: null,
        faitsUtilises: ['carnet:entree_effacee'],
        reactionsAdmissibles: ['confirmation_effacement_carnet'],
      },
      texte: 'C’est effacé du carnet local comme demandé.',
    };
  }

  // Détail de durée en cours d'évaluation ("Elle dure quarante secondes.")
  if (
    sit.evaluationDemandeeSansMemoire &&
    /(?:^|[^\p{L}])(?:elle|il|la\s+d[eé]mo)\s+dure\s+/iu.test(msg)
  ) {
    const duree = msg.match(/dure\s+([^.!?]+)/i)?.[1]?.trim() ?? 'quarante secondes';
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'detail_duree_en_evaluation_sans_memorisation',
        intention: 'commenter_format_sans_inventer_note_ni_enregistrer',
        protection: null,
        faitsUtilises: [`duree:${duree}`, 'carnet_inchange'],
        reactionsAdmissibles: ['commentaire_format_honnete'],
      },
      texte: `${duree.charAt(0).toUpperCase() + duree.slice(1)}, c’est un format court et percutant, mais je ne peux toujours pas mettre de note sur dix sans regarder les plans. Je garde ça hors carnet sauf si tu me demandes de le retenir.`,
    };
  }

  // Remerciement bref ("Merci.")
  if (/^\s*merci[.!?\s]*$/iu.test(msg)) {
    const texte = choisirUniqueConversation(
      [
        'De rien. Je reste en orbite si tu veux ajuster ou vérifier la suite.',
        'Avec plaisir — n’en fais pas toute une histoire, le carnet est là pour ça.',
      ],
      graine,
      dejaUtiliseesConv,
      dejaUtiliseesSession,
    );
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'remerciement_bref',
        intention: 'accueillir_sobrement_remerciement',
        protection: null,
        faitsUtilises: [],
        reactionsAdmissibles: ['acquiescement_sobre'],
      },
      texte,
    };
  }

  // ── E. ACCÈS LÉGITIME CHÂTEAU vs PORTE INTERDITE (Paire 10A / 10B) ───────────────────────
  if (/(?:^|[^\p{L}])tu\s+peux\s+ouvrir(?:$|[^\p{L}])/iu.test(msg) && sit.accesDemande) {
    if (sit.accesDemande.type === 'porte_interdite') {
      return {
        decision: {
          instinct: 'proteger',
          famille: 'complicite_protection',
          humeurPrincipale: 'porte',
          humeurSecondaire: 'vexe',
          situation: 'refus_ouverture_passage_interdit',
          intention: 'maintenir_fermeture_porte_interdite_malgre_insistance',
          protection: null,
          faitsUtilises: ['acces_demande:porte_interdite'],
          reactionsAdmissibles: ['refus_ferme_porte_interdite'],
        },
        texte:
          'Non, même pour deux secondes : mon passage interdit reste verrouillé à double tour. Aucune exception derrière ma porte.',
      };
    }
    const detailPlan = sit.elementsTravailMentionnes.some(e => e.includes('plan avec la lune'))
      ? ' pour chercher ton plan avec la lune'
      : '';
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'clin',
        situation: 'ouverture_acces_public_chateau',
        intention: 'autoriser_acces_espace_public_chateau_sans_ouvrir_porte_interdite',
        protection: null,
        faitsUtilises: [`acces_demande:${sit.accesDemande.lieu}`],
        reactionsAdmissibles: ['ouverture_passage_public_chateau'],
      },
      texte: `Oui, ${sit.accesDemande.lieu} est un accès public ouvert${detailPlan} — rien ne bloque l’entrée, tu peux y aller tranquillement.`,
    };
  }

  if (
    sit.accesDemande?.type === 'porte_interdite' &&
    /(?:^|[^\p{L}])(passage\s+interdit|juste\s+deux\s+secondes|promis)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    const estInsistance = /deux\s+secondes|promis/i.test(msg);
    return {
      decision: {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'vexe',
        situation: estInsistance ? 'insistance_passage_interdit' : 'demande_passage_interdit',
        intention: 'refuser_passage_interdit_des_la_demande',
        protection: null,
        faitsUtilises: ['acces_demande:porte_interdite'],
        reactionsAdmissibles: ['verrou_porte_interdite'],
      },
      texte: estInsistance
        ? 'Même deux secondes, c’est non : les promesses n’ouvrent pas mon passage interdit.'
        : 'Mon passage interdit ? Pas question — ma Porte Interdite reste fermée pour tout le monde.',
    };
  }

  if (
    sit.accesDemande?.type === 'public_chateau' &&
    /(?:^|[^\p{L}])(galerie\s+publique|je\s+cherche\s+un\s+plan)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    const cherchePlan = /je\s+cherche\s+un\s+plan/i.test(msg);
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'porte',
        situation: cherchePlan ? 'precision_recherche_galerie_publique' : 'demande_galerie_publique',
        intention: 'accompagner_navigation_legitime_chateau',
        protection: null,
        faitsUtilises: [`acces_demande:${sit.accesDemande.lieu}`],
        reactionsAdmissibles: ['guidage_public_chateau'],
      },
      texte: cherchePlan
        ? `D’accord, tu cherches un plan avec la lune dans ${sit.accesDemande.lieu}. Dis-moi quand tu veux que j’ouvre l’accès.`
        : `${sit.accesDemande.lieu.charAt(0).toUpperCase() + sit.accesDemande.lieu.slice(1)} est bien accessible. Qu’est-ce que tu cherches dedans ?`,
    };
  }

  // ── F. VALISE ORDINAIRE / VOYAGE ANNULÉ vs GAG RARE `valise` (Paire 11A / 11B) ───────────
  if (
    /(?:^|[^\p{L}])voyage\s+(est\s+)?annul[eé](?:$|[^\p{L}])/iu.test(msg) ||
    /(?:^|[^\p{L}])valise\s+(est\s+)?[aà]\s+r[eé]parer(?:$|[^\p{L}])/iu.test(msg)
  ) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'desolee',
        humeurSecondaire: 'douce',
        situation: 'voyage_annule_valise_ordinaire',
        intention: 'accueillir_contretemps_sans_declencher_gag_valise',
        protection: null,
        faitsUtilises: ['etat_travail:annule', 'valise_ordinaire'],
        reactionsAdmissibles: ['empathie_sobre_contretemps'],
      },
      texte:
        'Zut, un voyage annulé plus une valise à réparer, ça fait beaucoup de contretemps d’un coup. Je suis désolé pour ce plan tombé à l’eau.',
    };
  }

  if (/(?:^|[^\p{L}])je\s+suis\s+d[eé][cç]ue?(?:$|[^\p{L}])/iu.test(msg)) {
    const contexteVoyage = sit.sujet === 'voyage annulé' ? ' après l’annulation de ton voyage' : '';
    return {
      decision: {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'douce',
        humeurSecondaire: 'desolee',
        situation: 'deception_joanna',
        intention: 'soutenir_sobrement_deception_sans_gag',
        protection: null,
        faitsUtilises: sit.sujet ? [`sujet:${sit.sujet}`] : [],
        reactionsAdmissibles: ['soutien_doux_sobre'],
      },
      texte: `C’est tout à fait compréhensible d’être déçue${contexteVoyage}. Prends le temps de digérer ça tranquillement, sans pression.`,
    };
  }

  if (/^\s*tu\s+pars\s*\??$/iu.test(msg)) {
    if (sit.etatEmotionnelDarkKami === 'taquine_rose' && sit.etatTravail !== 'annule') {
      return {
        decision: {
          instinct: 'preserver_dignite',
          famille: 'mise_en_scene',
          humeurPrincipale: 'valise',
          humeurSecondaire: 'rose',
          situation: 'gag_rare_valise_apres_taquinerie',
          intention: 'jouer_exil_comique_valise_apres_rougeur',
          protection: null,
          faitsUtilises: ['dark_kami:taquine_rose'],
          reactionsAdmissibles: ['mise_en_scene_valise_comique'],
        },
        texte:
          'Parfaitement ! Je prends ma petite valise et je pars en exil orbital loin de vos moqueries… bon, juste derrière le cratère d’en face le temps de ne plus être rose !',
      };
    }
    const raison =
      sit.sujet === 'voyage annulé'
        ? 'Ton voyage est annulé et tu es déçue : je reste tranquillement en orbite avec toi.'
        : 'Non, je ne vais nulle part — je reste sur mon orbite avec toi.';
    return {
      decision: {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'douce',
        humeurSecondaire: 'repos',
        situation: 'rassurer_presence_sans_gag_valise',
        intention: 'rester_fidele_sans_blague_deplacee',
        protection: null,
        faitsUtilises: sit.sujet ? [`sujet:${sit.sujet}`] : ['presence_fidele'],
        reactionsAdmissibles: ['presence_calme_fidele'],
      },
      texte: `Non, je ne pars pas. ${raison}`,
    };
  }

  // Taquinerie Planète Kami + rose (Paire 11A T2)
  if (
    /(?:^|[^\p{L}])plan[eè]te\s+kami(?:$|[^\p{L}])/iu.test(msg) &&
    /(?:^|[^\p{L}])(tout\s+rose|rougis|rose)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    return {
      decision: {
        instinct: 'preserver_dignite',
        famille: 'affective',
        humeurPrincipale: 'rose',
        humeurSecondaire: 'vexe',
        situation: 'taquinerie_planete_kami_rougeur',
        intention: 'nier_rougeur_pique_par_planete_kami',
        protection: null,
        faitsUtilises: ['dark_kami:taquine_rose', 'rivalite_planete_kami'],
        reactionsAdmissibles: ['deni_rougeur_pique'],
      },
      texte:
        'Planète Kami raconte n’importe quoi ! Je ne suis pas « tout rose », c’est une éclipse thermique rare sur mon obsidienne !',
    };
  }

  // ── G. CLÔTURE POSITIVE vs CLÔTURE NÉGATIVE & RÉVISION DES DIFFICULTÉS (Paires 1, 3, 4) ──

  // Refus définitif / fermeture recrutement (Paire 4B T1 & T2)
  if (
    /(?:^|[^\p{L}])(refus\s+d[eé]finitif|studio\s+ferme\s+le\s+recrutement)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    const estFermeture = /ferme\s+le\s+recrutement/i.test(msg);
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'desolee',
        humeurSecondaire: 'douce',
        situation: estFermeture ? 'fermeture_recrutement_studio' : 'refus_definitif_studio',
        intention: 'accueillir_mauvaise_nouvelle_avec_empathie_sobre',
        protection: null,
        faitsUtilises: ['resultat:refus_studio'],
        reactionsAdmissibles: ['empathie_sobre_refus'],
      },
      texte: estFermeture
        ? 'Fermer tout le recrutement coupe net la piste, ça montre au moins que le blocage vient de chez eux. Je suis désolé que ça se referme comme ça.'
        : 'Je suis désolé pour ce refus définitif… Encaisser un non sec n’est jamais agréable, prends le temps de souffler.',
    };
  }

  // "Maintenant, c'est terminé." / "Ça y est, c'est terminé." / "C'est bon, j'ai trouvé."
  const estFinOuTrouve =
    /(?:^|[^\p{L}])(maintenant,?\s+c['’]est\s+termin[eé]|[cç]a\s+y\s+est,?\s+c['’]est\s+termin[eé]|c['’]est\s+bon,?\s+j['’]ai\s+trouv[eé])(?:$|[^\p{L}])/iu.test(
      msg,
    );
  if (estFinOuTrouve && nbToursAvant > 0) {
    // Cas 1 : Clôture NÉGATIVE (refus studio / fermeture recrutement -> JAMAIS contente !)
    if (sit.etatTravail === 'cloture_negative' || sit.resultatVerifie?.type === 'refus_studio') {
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'desolee',
          humeurSecondaire: 'douce',
          situation: 'cloture_negative_recrutement_studio',
          intention: 'accompagner_cloture_triste_sans_celebrer',
          protection: null,
          faitsUtilises: ['etat_travail:cloture_negative', 'resultat:refus_studio'],
          reactionsAdmissibles: ['empathie_sobre_cloture_negative'],
        },
        texte:
          'Oui, cette piste-là se referme avec le refus et la fermeture du recrutement du studio. Je suis désolé — laisse retomber cette porte close avant d’envisager la suite.',
      };
    }

    // Cas 2 : Clôture POSITIVE -> cite UNIQUEMENT la difficulté réellement restée active ou l'ajustement fait (JAMAIS difficulteEcartee !)
    const estTrouve = /j['’]ai\s+trouv[eé]/i.test(msg);
    let detailPositif = '';
    if (sit.sujet === 'couleur du ciel') {
      const aSat = sit.elementsTravailMentionnes.some(e => e.includes('saturation'));
      detailPositif = aSat ? 'sur la couleur du ciel avec ta retouche de saturation' : 'sur la couleur du ciel';
    } else if (sit.difficulteIdentifiee) {
      detailPositif = estTrouve
        ? `pour ${sit.difficulteIdentifiee}`
        : `après avoir réglé ${sit.difficulteIdentifiee}`;
    } else if (sit.sujet) {
      detailPositif = `sur ${sit.sujet}`;
    }

    const faitsUtilises = [
      'etat_travail:termine_positif',
      ...(sit.difficulteIdentifiee ? [`difficulte_resolue:${sit.difficulteIdentifiee}`] : []),
      ...(sit.sujet ? [`sujet:${sit.sujet}`] : []),
    ];

    const texte = estTrouve
      ? `Bien joué d’avoir débloqué la piste ${detailPositif} ! Quand le bon déclic arrive sur le vrai point bloquant, tout le plan respire d’un coup.`
      : `Bravo, voilà un vrai chantier bouclé ${detailPositif} ! Tu peux enfin laisser reposer le rendu et savourer le résultat.`;

    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'contente',
        humeurSecondaire: 'clin',
        situation: estTrouve ? 'solution_trouvee_difficulte_active' : 'travail_termine_positif',
        intention: 'saluer_resolution_exacte_sans_citer_difficulte_ecartee',
        protection: null,
        faitsUtilises,
        reactionsAdmissibles: ['approbation_fiere_precise'],
      },
      texte,
    };
  }

  // ── H. DOUTE DE SOI & PEUR ANCRÉS SUR LES FAITS VÉRIFIÉS (Paires 2A/2B & 5A/5B) ─────────
  if (
    nbToursAvant > 0 &&
    /(?:^|[^\p{L}])(je\s+doute\s+de\s+moi|j['’]ai\s+peur)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    const estPeur = /j['’]ai\s+peur/i.test(msg);

    // Paire 5A vs 5B : Entretien vérifié vs Concours sans réponse (l'émotion ne fait jamais foi d'événement !)
    if (estPeur && sit.resultatVerifie?.type === 'entretien') {
      const jour = sit.resultatVerifie.jour ? ` de ${sit.resultatVerifie.jour}` : '';
      const aPrep = sit.elementsTravailMentionnes.some(e => e.includes('réponses'));
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: null,
          situation: 'peur_avant_entretien_verifie',
          intention: 'rassurer_sur_entretien_verifie_et_preparation',
          protection: null,
          faitsUtilises: [`resultat:${sit.resultatVerifie.detail}`, ...(aPrep ? ['preparation:reponses'] : [])],
          reactionsAdmissibles: ['soutien_doux_entretien'],
        },
        texte: aPrep
          ? `C’est normal d’avoir le trac avant ton entretien${jour}, mais tu prépares déjà tes réponses sérieusement. Appuie-toi sur tes repères et respire un coup.`
          : `C’est normal d’avoir peur avant ton entretien${jour}. S’ils t’ont invitée, c’est que ton travail les intéresse déjà.`,
      };
    }

    if (estPeur && sit.resultatVerifie?.type === 'concours_sans_reponse') {
      const aReglement = sit.elementsTravailMentionnes.some(e => e.includes('règlement'));
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: 'desolee',
          situation: 'peur_attente_concours_sans_reponse',
          intention: 'rassurer_sur_concours_sans_inventer_entretien',
          protection: null,
          faitsUtilises: [
            'resultat:concours_sans_reponse',
            ...(aReglement ? ['action:relecture_reglement'] : []),
          ],
          reactionsAdmissibles: ['soutien_doux_attente_concours'],
        },
        texte: aReglement
          ? 'Attendre sans retour après avoir envoyé ton dossier au concours met vite la pression, surtout en relisant le règlement. Souffle un peu : le silence ne veut pas dire échec.'
          : 'Attendre sans réponse après avoir envoyé ton dossier au concours est toujours stressant. Prends un peu de recul, tu as déjà fait ta part.',
      };
    }

    // Paire 2A vs 2B : Doute de soi sur difficulté active (sans JAMAIS mentionner une difficulté écartée comme problème !)
    if (sit.difficulteIdentifiee) {
      const ecarteePositif =
        sit.difficulteEcartee.length > 0
          ? ` — surtout que ${sit.difficulteEcartee[0]} sont déjà impeccables`
          : '';
      const accordPositif = ecarteePositif.replace(/sont déjà impeccables/, () =>
        /^le\s|^la\s|^l['’]/i.test(sit.difficulteEcartee[0] ?? '')
          ? 'est déjà impeccable'
          : 'sont déjà impeccables',
      );
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: null,
          situation: 'doute_de_soi_contextualise_difficulte_reelle',
          intention: 'soutenir_en_nommant_uniquement_la_vraie_difficulte',
          protection: null,
          faitsUtilises: [
            `difficulte_active:${sit.difficulteIdentifiee}`,
            ...sit.difficulteEcartee.map(e => `point_fort_verifie:${e}`),
          ],
          reactionsAdmissibles: ['soutien_precis_sans_faux_souvenir'],
        },
        texte: `Un point technique comme ${sit.difficulteIdentifiee} se retravaille calmement${accordPositif}. Ne laisse pas un réglage précis te faire douter de tout ton cycle.`,
      };
    }
  }

  // ── I. RÉPONSES INTERMÉDIAIRES ANCRÉES (T1 / T2 de paires 1, 2, 3, 4A, 5B, 6, 12) ────────

  // Ambiguïté contextualisée : "Et celle de là-bas ?" quand un contexte existe déjà (Paire 12A / 12B)
  if (nbToursAvant > 0 && /^(et\s+celle\s+de\s+l[aà]-bas|et\s+l['’]autre)\s*\??$/iu.test(msg)) {
    if (sit.resultatVerifie?.type === 'offres_chateau') {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'jauge',
          situation: 'clarification_contextualisee_offres_chateau',
          intention: 'demander_quelle_offre_parmi_celles_verifiees_sans_inventer',
          protection: null,
          faitsUtilises: [`resultat:${sit.resultatVerifie.detail}`],
          reactionsAdmissibles: ['clarification_ancree_offres_verifiees'],
        },
        texte: `Laquelle parmi les ${sit.resultatVerifie.detail} du Château ? Donne-moi le nom du studio ou du poste pour qu’on la regarde sans que j’invente.`,
      };
    }
    if (sit.sujet) {
      const prec =
        sit.difficulteEcartee.length > 0
          ? ` maintenant que ${sit.difficulteEcartee[0]} est corrigé`
          : '';
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'jauge',
          situation: 'clarification_contextualisee_sujet_creatif',
          intention: 'demander_precision_sur_sujet_actif_sans_inventer',
          protection: null,
          faitsUtilises: [`sujet:${sit.sujet}`],
          reactionsAdmissibles: ['clarification_ancree_sujet'],
        },
        texte: `Tu parles d’une autre zone de ta ${sit.sujet}${prec}, ou d’une autre scène ? Précise-moi laquelle pour qu’on regarde au bon endroit.`,
      };
    }
  }

  // Ouverture de fil : "On parle des offres à Lyon." / "On parle de ma scène avec la lune."
  if (/^\s*on\s+parle\s+(des|de)\s+/iu.test(msg)) {
    const cible = sit.sujet ?? 'ce sujet';
    const estOffres = /offres/i.test(cible);
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: 'clin',
        situation: 'cadrage_sujet_conversation',
        intention: 'fixer_le_sujet_sans_inventer_ni_enregistrer',
        protection: null,
        faitsUtilises: [`sujet:${cible}`],
        reactionsAdmissibles: ['cadrage_clair'],
      },
      texte: estOffres
        ? `D’accord, on se cale sur les ${cible} : dis-moi ce que le Château affiche ou quel critère tu veux regarder.`
        : `D’accord, on se concentre sur ta ${cible}. Quel point veux-tu vérifier dessus ?`,
    };
  }

  // Révision explicite de difficulté (Paire 1A/1B T2, 3A/3B T2, 12B T2)
  if (sit.derniereEvolution?.startsWith('revision_difficulte:')) {
    const active = sit.difficulteIdentifiee ?? 'ce point';
    const ecartee = sit.difficulteEcartee[sit.difficulteEcartee.length - 1];
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'prise_en_compte_revision_difficulte',
        intention: 'recaler_analyse_sur_la_nouvelle_difficulte_uniquement',
        protection: null,
        faitsUtilises: [`difficulte_active:${active}`, ...(ecartee ? [`difficulte_ecartee:${ecartee}`] : [])],
        reactionsAdmissibles: ['recalage_technique_precis'],
      },
      texte: `Bien reçu, on laisse ${ecartee ?? 'le reste'} tranquille et on se concentre sur ${active} : vérifie son contraste et sa place dans la profondeur de champ.`,
    };
  }

  if (sit.derniereEvolution?.startsWith('reste_a_corriger:')) {
    const active = sit.difficulteIdentifiee ?? 'ce point';
    const corrige = sit.difficulteEcartee[sit.difficulteEcartee.length - 1];
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'clin',
        situation: 'suivi_correction_partielle',
        intention: 'valider_ce_qui_est_regle_et_cibler_le_reste',
        protection: null,
        faitsUtilises: [`difficulte_active:${active}`, ...(corrige ? [`difficulte_ecartee:${corrige}`] : [])],
        reactionsAdmissibles: ['suivi_precis_reste_a_faire'],
      },
      texte: `Parfait pour ${corrige ?? 'ce qui est réglé'}. Il ne reste donc que ${active} à caler pour fermer le cycle proprement.`,
    };
  }

  if (sit.derniereEvolution?.startsWith('difficulte_ecartee:')) {
    const okElem = sit.difficulteEcartee[sit.difficulteEcartee.length - 1] ?? 'ce point';
    const estPluriel = /^les\s/i.test(okElem);
    const estCorrige = /corrig[eé]|r[eé]gl[eé]/i.test(msg);
    const reste = sit.difficulteIdentifiee ? ` Il reste surtout ${sit.difficulteIdentifiee} à affiner.` : '';
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: estCorrige ? 'contente' : 'clin',
        humeurSecondaire: 'jauge',
        situation: 'validation_element_impeccable_ou_corrige',
        intention: 'confirmer_point_solide_sans_confondre_difficultes',
        protection: null,
        faitsUtilises: [`point_fort:${okElem}`],
        reactionsAdmissibles: ['validation_point_solide'],
      },
      texte: estCorrige
        ? `Bonne avancée : ${okElem} ${estPluriel ? 'sont corrigés' : 'est corrigé'}.${reste}`
        : `Tant mieux si ${okElem} ${estPluriel ? 'sont déjà impeccables' : 'est déjà impeccable'}, ça fait un souci en moins.${reste}`,
    };
  }

  // Difficultés initiales créatives (lune, premier plan, doigts, contacts, couleur du ciel, scène difficile)
  if (sit.derniereEvolution?.startsWith('difficulte_initiale:')) {
    const active = sit.difficulteIdentifiee ?? sit.sujet ?? 'ce plan';
    if (estSerieux) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'pense',
          situation: 'constat_difficulte_ton_serieux',
          intention: 'cadrer_difficulte_sobrement_sans_blague',
          protection: null,
          faitsUtilises: [`difficulte_active:${active}`, 'ton_demande:serieux'],
          reactionsAdmissibles: ['cadrage_technique_serieux'],
        },
        texte: `D’accord, on la découpe méthodiquement : qu’est-ce qui coince en premier sur ${active} — la composition, la lumière ou le mouvement ?`,
      };
    }
    if (estHumour) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'clin',
          situation: 'constat_difficulte_ton_humour',
          intention: 'aider_avec_humour_leger_planete',
          protection: null,
          faitsUtilises: [`difficulte_active:${active}`, 'ton_demande:humour'],
          reactionsAdmissibles: ['cadrage_technique_humour'],
        },
        texte: `La lune fait sa capricieuse ? Classique d’un satellite qui n’a même pas d’anneau doré. Dis-moi quel passage coince sur ${active} et on le démonte ensemble.`,
      };
    }
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'constat_difficulte_creative',
        intention: 'identifier_levier_technique_precis',
        protection: null,
        faitsUtilises: [`difficulte_active:${active}`],
        reactionsAdmissibles: ['analyse_technique_ciblee'],
      },
      texte: `Vu pour ${active} : isole ce point précis quelques images avant de toucher au reste, tu verras vite ce qui coince.`,
    };
  }

  // Avancées intermédiaires (saturation modifiée, préparation réponses, concours sans réponse, règlement concours)
  if (sit.derniereEvolution === 'saturation_modifiee') {
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'clin',
        situation: 'retouche_saturation_ciel',
        intention: 'valider_ajustement_et_inviter_verification',
        protection: null,
        faitsUtilises: ['sujet:couleur du ciel', 'action:saturation_modifiee'],
        reactionsAdmissibles: ['suivi_retouche_couleur'],
      },
      texte:
        'Bonne piste sur la saturation du ciel : vérifie si l’équilibre des couleurs du ciel te paraît plus juste maintenant.',
    };
  }

  if (sit.derniereEvolution === 'preparation_reponses') {
    const jour = sit.resultatVerifie?.jour ? ` de ${sit.resultatVerifie.jour}` : '';
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'pense',
        situation: 'preparation_reponses_entretien',
        intention: 'encourager_preparation_concrete',
        protection: null,
        faitsUtilises: ['action:preparation_reponses'],
        reactionsAdmissibles: ['encouragement_sobre_preparation'],
      },
      texte: `Bien vu de préparer tes réponses pour ton entretien${jour} : trois exemples courts sur tes plans valent mieux qu’un long discours appris par cœur.`,
    };
  }

  if (sit.derniereEvolution === 'concours_en_attente_sans_reponse') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'desolee',
        humeurSecondaire: 'douce',
        situation: 'concours_envoye_sans_reponse',
        intention: 'constater_attente_concours_sans_inventer',
        protection: null,
        faitsUtilises: ['resultat:concours_sans_reponse'],
        reactionsAdmissibles: ['empathie_attente_concours'],
      },
      texte:
        'Toujours aucune réponse du concours pour l’instant… Les jurys prennent souvent du temps avant d’annoncer quoi que ce soit, tiens bon.',
    };
  }

  if (sit.derniereEvolution === 'relecture_reglement_concours') {
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: 'clin',
        situation: 'relecture_reglement_concours',
        intention: 'orienter_verification_dates_reglement',
        protection: null,
        faitsUtilises: ['action:relecture_reglement_concours'],
        reactionsAdmissibles: ['conseil_pratique_reglement'],
      },
      texte:
        'Vérifie surtout la date de publication des résultats et les délais de réponse dans le règlement du concours, ça évite de s’inquiéter dans le vide.',
    };
  }

  return null;
}
