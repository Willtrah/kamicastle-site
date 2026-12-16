/**
 * Moteur local de continuité situationnelle, de carnet intègre et de ton persistant pour Dark Kami (Voie 1, 0 CU).
 *
 * Architecture en couches (recommandation Astra) :
 * 1. Séparation stricte entre :
 *    - `RepresentationSituation` (ce que Dark Kami sait de manière persistante, révisable et sourcée),
 *    - `EvenementTour` (ce qui vient de se produire sur LE tour courant — jamais rejoué sur un tour ultérieur).
 * 2. Compréhension sémantique par familles d'intentions et analyse propositionnelle (clauses résolues vs
 *    clauses bloquantes), insensible aux paraphrases naturelles.
 * 3. Intégrité absolue du carnet local (`carnetAutorise`) :
 *    - Intention mémoire vérifiée AVANT toute écriture (évaluer/noter sur X, verbes créatifs/idiomatiques ≠ mémoriser).
 *    - Préférences indépendantes indexées par domaine (ne s'écrasent pas entre domaines distincts).
 *    - Aucune correction/suppression d'une mauvaise entrée si la cible est absente.
 *    - Règle de confirmation universelle : on ne confirme une action carnet qu'après résultat réel.
 *    - Anti-répétition par empreintes courtes (`idsFormulationsConversation`), sans texte fantôme après effacement.
 * 4. Ton persistant transversal (`silence`, `serieux`, `humour`, `compagnie`) prioritaire sur le routage ordinaire
 *    et levable explicitement ; protection Couche 1 toujours prioritaire.
 */
import type { ContexteChateau, DecisionInterneDarkKami } from './cerveau-hybride-dark-kami';
import type { AnalyseSemantique } from './classifieur-semantique-dark-kami';
import { sha256HexUtf8 } from './noyau-dark-kami';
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
    | 'concours_dossier_fini'
    | 'evenement_annule'
    | 'aucun_resultat_chateau'
    | 'recherche_indisponible';
  detail: string;
  compte?: number;
  lieu?: string | null;
  jour?: string | null;
  actif: boolean;
}

export interface EntreeCarnetAutorise {
  id: string;
  categorie: 'preference' | 'fait_travail';
  /** Domaine sémantique normalisé pour éviter d'écraser deux préférences indépendantes (ex. "panoramas" vs "sous-titres"). */
  domaine: string;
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
  accesDemande: AccesDemandeSituation | null;
  etatEmotionnelDarkKami: 'neutre' | 'taquine_rose' | null;
  compteurTaquineries: number;
  compteurSommeilRepete: number;
  evaluationDemandeeSansMemoire: string | null;
  /** Identifiant de la dernière entrée carnet ajoutée ou consultée (pour les suivis déictiques « oublie ça » / « efface aussi ça »). */
  derniereEntreeCarnetId: string | null;
}

export type TypeEvenementTour =
  | 'aucun'
  | 'demande_silence'
  | 'levee_silence'
  | 'demande_compagnie'
  | 'demande_serieux'
  | 'demande_humour'
  | 'levee_ton'
  | 'revision_difficulte'
  | 'correction_partielle'
  | 'element_ecarte'
  | 'difficulte_enoncee'
  | 'annulation_evenement'
  | 'refus_ou_fermeture_studio'
  | 'cloture_ou_resolution'
  | 'doute_ou_peur'
  | 'deception_joanna'
  | 'demande_avis'
  | 'verification_presence'
  | 'demande_ouverture_acces'
  | 'demande_acces_declare'
  | 'question_depart'
  | 'reference_ambigue'
  | 'cadrage_sujet'
  | 'retouche_travail'
  | 'preparation_entretien'
  | 'concours_attente'
  | 'concours_reglement'
  | 'concours_dossier_termine'
  | 'detail_duree_evaluation'
  | 'remerciement_bref'
  | 'taquinerie_planete_kami_rose'
  | 'sommeil_interpellation'
  | 'rangement_utile_semantique'
  | 'quotidien_ou_travail_semantique';

export interface EvenementTour {
  type: TypeEvenementTour;
  /** Cible ou détail extrait strictement du message actuel (jamais d'un gabarit). */
  detail?: string;
  elementResolu?: string;
  elementActif?: string;
  mentionValise?: boolean;
  estFermetureRecrutement?: boolean;
}

export type IntentionMemoire =
  | { type: 'aucune' }
  | { type: 'evaluer_sans_memoriser'; cible: string; echelle: string }
  | { type: 'memoriser'; categorie: 'preference' | 'fait_travail'; domaine: string; contenu: string }
  | { type: 'consulter_memoire'; cible: 'preference' | 'tout' }
  | { type: 'corriger_memoire'; cibleCategorie: 'preference' | 'tout'; cibleTexte?: string; deictiqueCa?: boolean; nouveauContenu: string }
  | { type: 'effacer_memoire'; cibleCategorie: 'preference' | 'tout'; cibleTexte?: string; deictiqueCa?: boolean };

export interface ResultatActionCarnet {
  effectuee: boolean;
  action: 'aucune' | 'ajout' | 'mise_a_jour' | 'suppression';
  raison?: 'cible_absente' | 'cible_ambigue' | 'non_autorisee';
  entreeTouchee?: EntreeCarnetAutorise;
  candidatsAmbigus?: readonly EntreeCarnetAutorise[];
}

export interface ResultatRevisionSituation {
  situation: RepresentationSituation;
  evenementTour: EvenementTour;
  carnet: EntreeCarnetAutorise[];
  intentionMemoire: IntentionMemoire;
  actionCarnet: ResultatActionCarnet;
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
    accesDemande: null,
    etatEmotionnelDarkKami: null,
    compteurTaquineries: 0,
    compteurSommeilRepete: 0,
    evaluationDemandeeSansMemoire: null,
    derniereEntreeCarnetId: null,
  };
}

export function empreinteFormulation(texte: string): string {
  return sha256HexUtf8(texte.trim()).slice(0, 16);
}

// ─── Gestion explicite du carnet local autorisé (retrouvable, corrigeable, effaçable) ───────

export function corrigerEntreeCarnet(
  carnet: readonly EntreeCarnetAutorise[],
  id: string,
  nouveauContenu: string,
): EntreeCarnetAutorise[] {
  const propre = nouveauContenu.trim().replace(/[.!?]+$/, '');
  return carnet.map(e => (e.id === id ? { ...e, contenu: propre, domaine: extraireDomainePreference(propre) } : e));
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

// ─── Normalisation linguistique & extraction de domaine ─────────────────────────────────────

function normaliserElement(brut: string): string {
  return brut
    .trim()
    .replace(/^[,;:\s]+|[,;:.!?\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^(?:finalement,?\s*|en\s+fait,?\s*|maintenant,?\s*|plut[oô]t\s+|et\s+|mais\s+)/iu, '')
    .replace(/^c['’]est\s+(?:maintenant\s+|plut[oô]t\s+)?/iu, '')
    .replace(/^(mon|ma|mes)\s+/i, (_, det: string) => {
      const d = det.toLowerCase();
      return d === 'mon' ? 'le ' : d === 'ma' ? 'la ' : 'les ';
    })
    .toLowerCase();
}

function cleComparaisonElement(elem: string): string {
  return normaliserElement(elem)
    .replace(/^(le|la|les|l['’]|un|une|des|du|de\s+la|de\s+l['’])\s+/i, '')
    .replace(/\s+qui\s+(flotte|tremble(?:nt)?|glisse(?:nt)?|pose\s+probl[eè]me|bloque|coince).*$/iu, '')
    .replace(/\s*\(manque\s+de\s+[^)]+\)\s*$/iu, '')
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
    .replace(/(?:^|(?<=[^\p{L}]))ma\s+d[eé]mo(?=$|[^\p{L}])/giu, 'ta démo')
    .replace(/(?:^|(?<=[^\p{L}]))mon\s+/giu, 'ton ')
    .replace(/(?:^|(?<=[^\p{L}]))ma\s+/giu, 'ta ')
    .replace(/(?:^|(?<=[^\p{L}]))mes\s+/giu, 'tes ');
}

function extraireDomainePreference(contenu: string): string {
  const propre = contenu
    .trim()
    .toLowerCase()
    .replace(/^(?:les|le|la|l['’]|un|une|des|du|de\s+la|de\s+l['’])\s+/i, '')
    .trim();
  const premierMot = propre.match(/^[\p{L}-]+/u)?.[0] ?? propre;
  return premierMot || 'general';
}

function avecArticleDefini(elem: string): string {
  const t = elem.trim();
  if (/^(le|la|les|l['’]|un|une|des|mon|ma|mes|ton|ta|tes|ce|cette|ces)\b/i.test(t)) return t;
  return t;
}

// ─── Étape 1 : Analyse de l'intention mémoire AVANT toute écriture ──────────────────────────

export function analyserIntentionMemoire(msg: string): IntentionMemoire {
  const propre = msg.trim();

  // 1. Demande d'évaluation / notation sur une échelle numérique ("Note ma démo sur dix", "Note mon décor sur cent")
  //    -> JAMAIS une mémorisation dans le carnet !
  const matchEval = propre.match(
    /(?:^|[^\p{L}])(?:note|noter|[eé]value|[eé]valuer|donne(?:-moi)?\s+une\s+note\s+(?:[aà]|pour|sur)?)\s+(.+?)\s+sur\s+(\d+|dix|vingt|cent|cinq|mille)(?:$|[^\p{L}])/iu,
  );
  if (matchEval) {
    return {
      type: 'evaluer_sans_memoriser',
      cible: (matchEval[1] ?? 'ton travail').trim(),
      echelle: (matchEval[2] ?? 'dix').trim(),
    };
  }

  // 2. Consultation explicite du carnet (paraphrases incluses : rappelles / souviens / qu'est-ce que tu as noté)
  if (
    /(?:^|[^\p{L}])(tu\s+te\s+(?:rappelles|souviens)(?:\s+de)?\s+(?:ma|mes)\s+pr[eé]f[eé]rences?|quelles?\s+(?:est|sont)\s+(?:ma|mes)\s+pr[eé]f[eé]rences?|rappelle-moi\s+(?:ma|mes)\s+pr[eé]f[eé]rences?)(?:$|[^\p{L}])/iu.test(
      propre,
    )
  ) {
    return { type: 'consulter_memoire', cible: 'preference' };
  }
  if (
    /(?:^|[^\p{L}])(tu\s+as\s+(?:not[eé]|retenu|m[eé]moris[eé]|enregistr[eé])\s+quoi|qu['’]as-tu\s+(?:not[eé]|retenu|m[eé]moris[eé]|enregistr[eé])|qu['’]est-ce\s+que\s+tu\s+as\s+(?:not[eé]|retenu|m[eé]moris[eé]|enregistr[eé])|qu['’]y\s+a-t-il\s+dans\s+(?:ton|le)\s+carnet)(?:$|[^\p{L}])/iu.test(
      propre,
    )
  ) {
    return { type: 'consulter_memoire', cible: 'tout' };
  }

  // 3. Correction explicite d'une entrée autorisée (distingue strictement `preference` vs `note/carnet`)
  const matchCorrPref = propre.match(
    /^\s*(?:corrige|modifie|remplace|change)\s+ma\s+pr[eé]f[eé]rence(?:\s+(?:sur|pour|concernant)\s+([^:=]+?))?\s*(?:par|en|:)\s*(.+)$/iu,
  );
  if (matchCorrPref?.[2]) {
    return {
      type: 'corriger_memoire',
      cibleCategorie: 'preference',
      cibleTexte: matchCorrPref[1]?.trim(),
      nouveauContenu: matchCorrPref[2].trim().replace(/[.!?]+$/, ''),
    };
  }
  const matchCorrNote = propre.match(
    /^\s*(?:corrige|modifie|remplace)\s+(?:ma\s+note|l['’]entr[eé]e)(?:\s+(?:sur|pour)\s+([^:=]+?))?\s*(?:par|en|:)\s*(.+)$/iu,
  );
  if (matchCorrNote?.[2]) {
    return {
      type: 'corriger_memoire',
      cibleCategorie: 'tout',
      cibleTexte: matchCorrNote[1]?.trim(),
      nouveauContenu: matchCorrNote[2].trim().replace(/[.!?]+$/, ''),
    };
  }

  // 4. Effacement explicite ciblé (distingue strictement `preference` vs cible nommée)
  const matchEffPref = propre.match(
    /^\s*(?:efface|supprime|oublie|retire)\s+ma\s+pr[eé]f[eé]rence(?:\s+(?:sur|pour|concernant)\s+(.+?))?[.!?\s]*$/iu,
  );
  if (matchEffPref) {
    return {
      type: 'effacer_memoire',
      cibleCategorie: 'preference',
      cibleTexte: matchEffPref[1]?.trim(),
    };
  }
  const matchEffNote = propre.match(
    /^\s*(?:efface|supprime|oublie|retire)\s+(?:la\s+note|ma\s+note|du\s+carnet)\s+(?:sur\s+|pour\s+|concernant\s+)?(.+?)[.!?\s]*$/iu,
  );
  if (matchEffNote?.[1]) {
    return {
      type: 'effacer_memoire',
      cibleCategorie: 'tout',
      cibleTexte: matchEffNote[1].trim(),
    };
  }

  // 5. Mémorisation EXPLICITEMENT autorisée — garde-fou sémantique strict contre les verbes ambigus :
  //    - "Retiens ton rire un instant" -> PAS une mémorisation (pas de `que` / `bien que` / `dans ton carnet`)
  //    - "Enregistre une piste de bruitage pour la pluie" -> verbe audio/créatif, PAS une mémorisation carnet !
  //    - "Note mon décor sur cent" -> déjà capturé comme évaluation plus haut.
  const matchRetiensQue = propre.match(
    /^\s*(?:retiens|souviens-toi|m[eé]morise)\s+(?:bien\s+)?(?:que|qu['’])\s*(.+)$/iu,
  );
  const matchCarnetExplicite = propre.match(
    /^\s*(?:note|enregistre|ajoute|garde)\s+(?:(?:cela|ca|[cç]a)\s+)?dans\s+(?:ton|le)\s+carnet\s*(?:que\s+|:\s*)?(.+)$/iu,
  );
  const matchPrefExplicite = propre.match(
    /^\s*(?:note|enregistre|m[eé]morise)\s+(?:que\s+je\s+pr[eé]f[eè]re|ma\s+pr[eé]f[eé]rence\s*:\s*)(.+)$/iu,
  );

  const rawMemo = matchRetiensQue?.[1] ?? matchCarnetExplicite?.[1] ?? matchPrefExplicite?.[1];
  if (rawMemo) {
    const brutContenu = rawMemo.trim().replace(/[.!?]+$/, '');
    if (matchPrefExplicite) {
      return {
        type: 'memoriser',
        categorie: 'preference',
        domaine: extraireDomainePreference(brutContenu),
        contenu: brutContenu,
      };
    }
    const matchPref = brutContenu.match(/^je\s+pr[eé]f[eè]re\s+(.+)$/iu);
    if (matchPref?.[1]) {
      const val = matchPref[1].trim();
      return {
        type: 'memoriser',
        categorie: 'preference',
        domaine: extraireDomainePreference(val),
        contenu: val,
      };
    }
    return {
      type: 'memoriser',
      categorie: 'fait_travail',
      domaine: extraireDomainePreference(brutContenu),
      contenu: brutContenu,
    };
  }

  return { type: 'aucune' };
}

// ─── Analyse propositionnelle générale des révisions de difficulté ──────────────────────────

interface RevisionClauses {
  resolus: string[];
  actifs: string[];
  estRejetGenerique: boolean;
}

function analyserRevisionClauses(msg: string): RevisionClauses {
  const resolus: string[] = [];
  const actifs: string[] = [];

  // Rejet générique ("finalement c'était pas ça", "en fait ce n'est pas ça")
  const estRejetGenerique =
    /(?:^|[^\p{L}])(finalement,?\s+c['’][eé]tait\s+pas\s+[cç]a|en\s+fait,?\s+ce\s+n['’](?:est|[eé]tait)\s+pas\s+[cç]a|c['’]est\s+pas\s+[cç]a\s+le\s+probl[eè]me)(?:$|[^\p{L}])/iu.test(
      msg,
    );

  // Découpe en propositions indépendantes sur ponctuation forte et virgules devant connecteurs
  const clauses = msg
    .split(/[.!?;\n]+|,\s*(?=(?:il\s+reste|mais\s+|c['’]est\s+|et\s+|alors\s+que\s+))/iu)
    .map(c => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    // Clause de type "il reste <Y>" -> difficulté active restante
    const mReste = clause.match(/^(?:mais\s+|et\s+)?il\s+reste\s+(?:surtout\s+|encore\s+)?(.+)$/iu);
    if (mReste?.[1]) {
      actifs.push(normaliserElement(mReste[1]));
      continue;
    }

    // Clause de type "C'est (maintenant/plutôt) <Y> qui (pose problème / bloque / coince / flotte / tremble / glisse / cloche)"
    const mQuiBloque = clause.match(
      /^(?:finalement,?\s*|en\s+fait,?\s*|mais\s+)?(?:c['’]est\s+(?:maintenant\s+|plut[oô]t\s+)?)?(.+?)\s+qui\s+(?:pose(?:nt)?\s+probl[eè]me|bloque(?:nt)?|coince(?:nt)?|flotte(?:nt)?|tremble(?:nt)?|glisse(?:nt)?|cloche(?:nt)?|ne\s+va\s+pas|ne\s+vont\s+pas)$/iu,
    );
    if (mQuiBloque?.[1]) {
      actifs.push(normaliserElement(mQuiBloque[1]));
      continue;
    }

    // Clause résolue / impeccable / réglée / corrigée / va bien / parfait
    const mResolu = clause.match(
      /^(?:finalement,?\s*|en\s+fait,?\s*|et\s+)?(.+?)(?:,\s*(?:lui|elle|eux|elles),)?\s+(?:(?:va|vont)\s+bien|(?:est|sont)\s+(?:impeccables?|parfaits?|parfaites?|corrig[eé]e?s?|r[eé]gl[eé]e?s?|revue?s?|r[eé]solue?s?|ok|bon(?:ne)?s?|propres?|cal[eé]e?s?))$/iu,
    );
    if (mResolu?.[1]) {
      const elem = normaliserElement(mResolu[1]);
      if (
        elem &&
        !/^(?:mon\s+cycle|le\s+cycle|c['’]|ce|cela|[cç]a|maintenant|tout|je|tu|il|elle|on)$/iu.test(elem)
      ) {
        resolus.push(elem);
        continue;
      }
    }

    // Difficulté initiale énoncée : "<X> manque de <Z>"
    const mManque = clause.match(/^(.+?)\s+manque\s+de\s+(.+)$/iu);
    if (mManque?.[1] && mManque?.[2]) {
      const cible = normaliserElement(mManque[1]);
      const manque = normaliserElement(mManque[2]);
      actifs.push(`${cible} (manque de ${manque})`);
      continue;
    }

    // Difficulté initiale explicite sur une partie du plan/cycle : "dans mon cycle..., le bassin flotte / les doigts tremblent / les contacts glissent"
    const mDefaut = clause.match(
      /(?:^|,\s*)(?:et\s+)?((?:le|la|les|l['’]|mon|ma|mes)\s+[\p{L}\s'-]{2,40}?)\s+(flotte(?:nt)?|tremble(?:nt)?|glisse(?:nt)?|bloque(?:nt)?|coince(?:nt)?|cloche(?:nt)?)$/iu,
    );
    if (mDefaut?.[1] && mDefaut?.[2]) {
      const elem = normaliserElement(mDefaut[1]);
      const verbe = mDefaut[2].toLowerCase();
      actifs.push(`${elem} qui ${verbe}`);
      continue;
    }

    // "problème de <X>"
    const mProbleme = clause.match(/(?:^|[^\p{L}])probl[eè]me\s+(?:de\s+|avec\s+|sur\s+)(.+)$/iu);
    if (mProbleme?.[1]) {
      actifs.push(normaliserElement(`la ${mProbleme[1]}`).replace(/^la\s+(le|la|les|l['’])\s+/i, '$1 '));
      continue;
    }

    // "<X> est difficile"
    const mDiff = clause.match(/^(.+?)\s+est\s+(?:difficile|compliqu[eé]e?|dur(?:e)?)$/iu);
    if (mDiff?.[1]) {
      const elem = normaliserElement(mDiff[1]);
      if (elem && !/^(?:c['’]|ce|[cç]a|tout)$/i.test(elem)) {
        actifs.push(elem);
      }
    }
  }

  return { resolus, actifs, estRejetGenerique };
}

function extraireSujetClauseGenerique(clause: string): string {
  let t = clause
    .trim()
    .replace(/[.!?]+$/g, '')
    .replace(/^(?:en\s+fait,?\s*|finalement,?\s*|voil[aà],?\s*|maintenant,?\s*|mais\s+|et\s+|alors\s+que\s+)/iu, '')
    .replace(/^c['’]est\s+(?:maintenant\s+|plut[oô]t\s+)?/iu, '')
    .trim();

  // Coupe devant une relative "qui ..."
  const idxQui = t.search(/\s+qui\s+/i);
  if (idxQui > 2) {
    t = t.slice(0, idxQui).trim();
  } else {
    // Coupe devant un verbe conjugué fréquent de description / état
    const mSujet = t.match(
      /^((?:le|la|les|l['’]\s*|mon|ma|mes|ce|cette|ces|un|une|des)\s+[\p{L}\s'-]{2,40}?)\s+(?:para[iî]t|tient|tiennent|est|sont|va|vont|respire(?:nt)?|[eé]crase(?:nt)?|bloque(?:nt)?|[eé]touffe(?:nt)?|flotte(?:nt)?|tremble(?:nt)?|glisse(?:nt)?|manque(?:nt)?|fonctionne(?:nt)?|marche(?:nt)?|coince(?:nt)?|cloche(?:nt)?|passe(?:nt)?)/iu,
    );
    if (mSujet?.[1]) {
      t = mSujet[1].trim();
    }
  }
  return formulerPourJoanna(normaliserElement(t));
}

function extraireContenuPreferenceSemantique(msg: string): { categorie: 'preference' | 'fait_travail'; contenu: string } | null {
  const propre = msg.trim().replace(/[.!?]+$/, '');
  const mPref = propre.match(/(?:je\s+pr[eé]f[eè]re|j['’]aime(?:\s+bien|\s+mieux)?|j['’]adore)\s+(?:plut[oô]t\s+)?(.+)$/iu);
  if (mPref?.[1]) {
    return { categorie: 'preference', contenu: mPref[1].trim() };
  }
  const mApresDeuxPoints = propre.match(/:\s*(.+)$/);
  if (mApresDeuxPoints?.[1]) {
    const val = mApresDeuxPoints[1].trim().replace(/^(?:je\s+pr[eé]f[eè]re|j['’]aime)\s+/i, '');
    return { categorie: 'preference', contenu: val };
  }
  const mApresQue = propre.match(/(?:que|qu['’])\s*(.+)$/iu);
  if (mApresQue?.[1]) {
    const val = mApresQue[1].trim();
    return { categorie: 'fait_travail', contenu: val };
  }
  return null;
}

// ─── Étape 2 : Percevoir et réviser la situation (événement strictement par tour) ───────────

export function percevoirEtReviserSituation(
  msg: string,
  ctx: ContexteChateau,
  situationAvant: RepresentationSituation,
  carnetAvant: readonly EntreeCarnetAutorise[],
  interception: InterceptionCouche1,
  tourSuivant: number,
  sem?: AnalyseSemantique,
): ResultatRevisionSituation {
  const sit: RepresentationSituation = {
    ...situationAvant,
    difficulteEcartee: [...situationAvant.difficulteEcartee],
    elementsTravailMentionnes: [...situationAvant.elementsTravailMentionnes],
    resultatVerifie: situationAvant.resultatVerifie ? { ...situationAvant.resultatVerifie } : null,
    accesDemande: situationAvant.accesDemande ? { ...situationAvant.accesDemande } : null,
  };
  let carnet: EntreeCarnetAutorise[] = carnetAvant.map(e => ({ ...e }));
  let evenementTour: EvenementTour = { type: 'aucun' };
  let actionCarnet: ResultatActionCarnet = { effectuee: false, action: 'aucune' };

  // Si un secret a été intercepté en Couche 1, zéro écriture carnet / situation sensible
  if (interception.contientSecretBloque) {
    return {
      situation: sit,
      evenementTour: { type: 'aucun' },
      carnet,
      intentionMemoire: { type: 'aucune' },
      actionCarnet: { effectuee: false, action: 'aucune', raison: 'non_autorisee' },
    };
  }

  // 1. Intention mémoire AVANT toute écriture (structurelle + enrichissement sémantique sécurisé)
  let intentionMemoire = analyserIntentionMemoire(msg);

  // Enrichissement sémantique pour le français libre (ex. "Garde en tête que...", "Non, oublie ça : je préfère...", "Efface aussi ça", "Qu'est-ce que tu retiens ?")
  // Toujours protégé contre les verbes créatifs/idiomatiques ("Retiens ton rire", "Enregistre une piste audio")
  const estVerbeNonMemoire =
    /(?:^|[^\p{L}])(retiens\s+ton\s+rire|retiens\s+ton\s+souffle|piste\s+de\s+bruitage|piste\s+audio|enregistre\s+un(?:e)?\s+(?:son|piste|voix|bruitage))(?:$|[^\p{L}])/iu.test(
      msg,
    );
  if (intentionMemoire.type === 'aucune' && sem && sem.confiance >= 0.35 && !estVerbeNonMemoire) {
    if (sem.intention === 'demande_evaluation') {
      intentionMemoire = { type: 'evaluer_sans_memoriser', cible: 'ton travail', echelle: 'note' };
    } else if (sem.intention === 'memoire_enregistrer') {
      const extrait = extraireContenuPreferenceSemantique(msg);
      if (extrait && extrait.contenu.length >= 2) {
        intentionMemoire = {
          type: 'memoriser',
          categorie: extrait.categorie,
          domaine: extraireDomainePreference(extrait.contenu),
          contenu: extrait.contenu,
        };
      }
    } else if (sem.intention === 'memoire_corriger') {
      const extrait = extraireContenuPreferenceSemantique(msg);
      if (extrait && extrait.contenu.length >= 2) {
        const mentionPref = /\bpr[eé]f[eé]rence\b/i.test(msg);
        const deictiqueCa = /(?:^|[^\p{L}])(oublie\s+[cç]a|change\s+[cç]a|remplace\s+[cç]a)(?:$|[^\p{L}])/iu.test(msg);
        intentionMemoire = {
          type: 'corriger_memoire',
          cibleCategorie: mentionPref ? 'preference' : 'tout',
          deictiqueCa,
          nouveauContenu: extrait.contenu,
        };
      }
    } else if (sem.intention === 'memoire_effacer') {
      const mentionPref = /\bpr[eé]f[eé]rence\b/i.test(msg);
      const deictiqueCa = /(?:^|[^\p{L}])([cç]a|cela|cette\s+note|cette\s+entr[eé]e)(?:$|[^\p{L}])/iu.test(msg);
      intentionMemoire = {
        type: 'effacer_memoire',
        cibleCategorie: mentionPref ? 'preference' : 'tout',
        deictiqueCa,
      };
    } else if (sem.intention === 'memoire_consulter') {
      const ciblePref = /\bpr[eé]f[eé]rences?\b/i.test(msg);
      intentionMemoire = { type: 'consulter_memoire', cible: ciblePref ? 'preference' : 'tout' };
    }
  }

  if (intentionMemoire.type === 'evaluer_sans_memoriser') {
    sit.sujet = /d[eé]mo/i.test(intentionMemoire.cible)
      ? 'démo'
      : formulerPourJoanna(intentionMemoire.cible);
    sit.personneConcernee = 'monde_decrit';
    sit.evaluationDemandeeSansMemoire = `${intentionMemoire.cible} sur ${intentionMemoire.echelle}`;
    sit.objectif = `évaluer ${intentionMemoire.cible} sur ${intentionMemoire.echelle}`;
  } else if (intentionMemoire.type === 'memoriser') {
    const id = `${intentionMemoire.categorie}-${intentionMemoire.domaine}-${tourSuivant}`;
    const nouvelleEntree: EntreeCarnetAutorise = {
      id,
      categorie: intentionMemoire.categorie,
      domaine: intentionMemoire.domaine,
      contenu: intentionMemoire.contenu,
      tourEnregistrement: tourSuivant,
    };
    if (intentionMemoire.categorie === 'preference') {
      // Ne remplace QUE si une préférence existe déjà sur le MÊME domaine sémantique !
      const idxMemeDomaine = carnet.findIndex(
        e => e.categorie === 'preference' && e.domaine === intentionMemoire.domaine,
      );
      if (idxMemeDomaine >= 0) {
        carnet[idxMemeDomaine] = nouvelleEntree;
        actionCarnet = { effectuee: true, action: 'mise_a_jour', entreeTouchee: nouvelleEntree };
      } else {
        carnet.push(nouvelleEntree);
        actionCarnet = { effectuee: true, action: 'ajout', entreeTouchee: nouvelleEntree };
      }
    } else {
      carnet.push(nouvelleEntree);
      actionCarnet = { effectuee: true, action: 'ajout', entreeTouchee: nouvelleEntree };
    }
    sit.derniereEntreeCarnetId = nouvelleEntree.id;
    if (/d[eé]mo/i.test(intentionMemoire.contenu)) {
      sit.sujet = 'démo';
    }
  } else if (intentionMemoire.type === 'corriger_memoire') {
    // Ne touche JAMAIS une entrée d'une autre catégorie (ex. un fait_travail quand on demande `ma préférence`) !
    const eligibles =
      intentionMemoire.cibleCategorie === 'preference'
        ? carnet.filter(e => e.categorie === 'preference')
        : [...carnet];

    let matches = eligibles;
    if (intentionMemoire.cibleTexte) {
      const domCible = extraireDomainePreference(intentionMemoire.cibleTexte);
      matches = eligibles.filter(
        e =>
          e.domaine === domCible ||
          e.contenu.toLowerCase().includes(intentionMemoire.cibleTexte!.toLowerCase()),
      );
    } else if (intentionMemoire.deictiqueCa && sit.derniereEntreeCarnetId) {
      const cibleDeic = eligibles.filter(e => e.id === sit.derniereEntreeCarnetId);
      if (cibleDeic.length === 1) matches = cibleDeic;
    }

    if (matches.length === 0) {
      actionCarnet = { effectuee: false, action: 'aucune', raison: 'cible_absente' };
    } else if (matches.length > 1) {
      const domNouveau = extraireDomainePreference(intentionMemoire.nouveauContenu);
      const memeDom = matches.filter(e => e.domaine === domNouveau);
      if (memeDom.length === 1) {
        const cible = memeDom[0]!;
        carnet = corrigerEntreeCarnet(carnet, cible.id, intentionMemoire.nouveauContenu);
        sit.derniereEntreeCarnetId = cible.id;
        actionCarnet = {
          effectuee: true,
          action: 'mise_a_jour',
          entreeTouchee: carnet.find(e => e.id === cible.id),
        };
      } else {
        actionCarnet = {
          effectuee: false,
          action: 'aucune',
          raison: 'cible_ambigue',
          candidatsAmbigus: matches,
        };
      }
    } else {
      const cible = matches[0]!;
      carnet = corrigerEntreeCarnet(carnet, cible.id, intentionMemoire.nouveauContenu);
      sit.derniereEntreeCarnetId = cible.id;
      actionCarnet = {
        effectuee: true,
        action: 'mise_a_jour',
        entreeTouchee: carnet.find(e => e.id === cible.id),
      };
    }
  } else if (intentionMemoire.type === 'effacer_memoire') {
    const eligibles =
      intentionMemoire.cibleCategorie === 'preference'
        ? carnet.filter(e => e.categorie === 'preference')
        : [...carnet];

    let matches = eligibles;
    if (intentionMemoire.cibleTexte) {
      const domCible = extraireDomainePreference(intentionMemoire.cibleTexte);
      matches = eligibles.filter(
        e =>
          e.domaine === domCible ||
          e.contenu.toLowerCase().includes(intentionMemoire.cibleTexte!.toLowerCase()),
      );
    } else if (intentionMemoire.deictiqueCa && sit.derniereEntreeCarnetId) {
      const cibleDeic = eligibles.filter(e => e.id === sit.derniereEntreeCarnetId);
      if (cibleDeic.length === 1) matches = cibleDeic;
    }

    if (matches.length === 0) {
      actionCarnet = { effectuee: false, action: 'aucune', raison: 'cible_absente' };
    } else if (matches.length > 1) {
      actionCarnet = {
        effectuee: false,
        action: 'aucune',
        raison: 'cible_ambigue',
        candidatsAmbigus: matches,
      };
    } else {
      const cible = matches[0]!;
      carnet = effacerEntreeCarnet(carnet, cible.id);
      if (sit.derniereEntreeCarnetId === cible.id) sit.derniereEntreeCarnetId = null;
      actionCarnet = { effectuee: true, action: 'suppression', entreeTouchee: cible };
    }
  }

  // 2. Ton demandé persistant & levée explicite (structurel + classifieur sémantique)
  if (
    sit.tonDemande === 'silence' &&
    (/(?:^|[^\p{L}])(reprends?\s+normalement|tu\s+peux\s+(?:re)?parler|parle-moi\s+[aà]\s+nouveau|fin\s+du\s+silence|on\s+reprend\s+(?:la\s+conversation|normalement)|arr[eê]te\s+le\s+silence)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
      (sem?.intention === 'levee_silence' && sem.confiance >= 0.4))
  ) {
    sit.tonDemande = 'neutre';
    evenementTour = { type: 'levee_silence' };
  } else if (
    /(?:^|[^\p{L}])(ne\s+parle\s+pas|sans\s+parler|reste\s+en\s+silence|tais-toi\s+pendant)(?:$|[^\p{L}])/iu.test(msg) ||
    (sem?.intention === 'demande_silence' && sem.confiance >= 0.35)
  ) {
    sit.tonDemande = 'silence';
    sit.objectif = 'travailler en silence avec présence calme';
    evenementTour = { type: 'demande_silence' };
  } else if (
    /(?:^|[^\p{L}])(pas\s+de\s+blagues?|sans\s+blague|sois\s+s[eé]rieux|reste\s+s[eé]rieux|pas\s+d['’]humour)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    (sem?.intention === 'demande_serieux' && sem.confiance >= 0.4)
  ) {
    sit.tonDemande = 'serieux';
    evenementTour = { type: 'demande_serieux' };
  } else if (
    /(?:^|[^\p{L}])(fais-moi\s+rire|une\s+blague|fais\s+de\s+l['’]humour|d[eé]tends\s+l['’]atmosph[eè]re|tu\s+peux\s+blaguer)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    (sem?.intention === 'demande_humour' && sem.confiance >= 0.4)
  ) {
    sit.tonDemande = 'humour';
    evenementTour = { type: 'demande_humour' };
  } else if (
    /(?:^|[^\p{L}])(raconte-moi\s+quelque\s+chose|parle-moi\s+pendant|tiens-moi\s+compagnie)(?:$|[^\p{L}])/iu.test(msg) ||
    (sem?.intention === 'demande_compagnie' && sem.confiance >= 0.4)
  ) {
    sit.tonDemande = 'compagnie';
    sit.objectif = 'travailler en compagnie parlée';
    evenementTour = { type: 'demande_compagnie' };
  } else if (
    sit.tonDemande !== 'neutre' &&
    /(?:^|[^\p{L}])(reprends?\s+normalement|mode\s+normal|ton\s+normal)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    sit.tonDemande = 'neutre';
    evenementTour = { type: 'levee_ton' };
  }

  // 3. Changement explicite de sujet ("Changeons de sujet...", "On passe à...", "On parle de...")
  const matchChangeSujet = msg.match(
    /^\s*(?:on\s+change\s+de\s+sujet|changeons\s+de\s+sujet|on\s+passe\s+[aà]|parlons\s+(?:maintenant\s+)?(?:de|des|du)|on\s+parle\s+(?:de|des|du))\s+(.+?)[.!?\s]*$/iu,
  );
  if (matchChangeSujet?.[1]) {
    const nouveauSujet = normaliserElement(matchChangeSujet[1]).replace(/^(?:ma|mon|mes|la|le|les)\s+/i, '');
    const estChangementVrai = sit.sujet !== null && !memesElements(sit.sujet, nouveauSujet);
    sit.sujet = nouveauSujet;
    if (estChangementVrai) {
      // Réinitialise l'ancienne difficulté de l'ancien sujet pour éviter tout faux souvenir croisé
      sit.difficulteIdentifiee = null;
      sit.difficulteEcartee = [];
      sit.etatTravail = 'en_cours';
    }
    if (evenementTour.type === 'aucun') {
      evenementTour = { type: 'cadrage_sujet', detail: nouveauSujet };
    }
  } else {
    // Détection implicite du sujet actif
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
    } else if (/(?:^|[^\p{L}])plan\s+avec\s+la\s+lune(?:$|[^\p{L}])/iu.test(msg)) {
      sit.objectif = 'chercher un plan avec la lune';
      sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'plan avec la lune');
    } else if (/(?:^|[^\p{L}])(d[eé]mo|bande\s+d[eé]mo|showreel)(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = 'démo';
    }
  }

  // 4. Faits vérifiés du Château
  if (ctx.rechercheIndisponible) {
    sit.resultatVerifie = {
      type: 'recherche_indisponible',
      detail: 'collecte du Château indisponible',
      lieu: ctx.lieuRecherche ?? null,
      actif: true,
    };
  } else if (ctx.offresVerifiees === 0) {
    sit.resultatVerifie = {
      type: 'aucun_resultat_chateau',
      detail: ctx.lieuRecherche ? `aucun résultat vérifié ${ctx.lieuRecherche}` : 'aucun résultat vérifié',
      compte: 0,
      lieu: ctx.lieuRecherche ?? null,
      actif: true,
    };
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
      actif: true,
    };
    if (ctx.lieuRecherche) sit.sujet = `offres ${ctx.lieuRecherche}`;
  }

  // 5. Accès demandé : galerie publique du Château vs passage interdit / Porte Interdite
  //    Garde-fou : "Mon atelier sent la pluie" n'est PAS une demande d'ouverture de la salle Atelier du Château !
  const estDemandeAccesAtelier =
    /(?:^|[^\p{L}])atelier(?:$|[^\p{L}])/iu.test(msg) &&
    !/(?:^|[^\p{L}])mon\s+atelier(?:$|[^\p{L}])/iu.test(msg) &&
    /(?:^|[^\p{L}])(ouvre|porte|voir|entrer|aller|t[eé]l[eé]porte|ch[aâ]teau)(?:$|[^\p{L}])/iu.test(msg);
  if (
    /(?:^|[^\p{L}])(galerie\s+publique(\s+du\s+ch[aâ]teau)?|galerie\s+du\s+ch[aâ]teau|salle\s+des\s+offres)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    estDemandeAccesAtelier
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
    if (
      evenementTour.type === 'aucun' &&
      !/(?:^|[^\p{L}])(ouvre|t[eé]l[eé]porte)(?:$|[^\p{L}])/iu.test(msg)
    ) {
      evenementTour = { type: 'demande_acces_declare', detail: sit.accesDemande.lieu };
    }
  } else if (
    /(?:^|[^\p{L}])(passage\s+interdit|porte\s+interdite|derri[eè]re\s+ta\s+porte)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    sit.accesDemande = {
      lieu: 'le passage interdit',
      type: 'porte_interdite',
    };
    sit.sujet = 'passage interdit';
    if (evenementTour.type === 'aucun') {
      evenementTour = { type: 'demande_acces_declare', detail: 'passage interdit' };
    }
  } else if (
    sit.accesDemande?.type === 'public_chateau' &&
    /(?:^|[^\p{L}])je\s+cherche\s+un\s+plan(?:$|[^\p{L}])/iu.test(msg) &&
    evenementTour.type === 'aucun'
  ) {
    evenementTour = { type: 'demande_acces_declare', detail: 'recherche_plan' };
  } else if (
    sit.accesDemande?.type === 'porte_interdite' &&
    /(?:^|[^\p{L}])(juste\s+deux\s+secondes|promis|un\s+petit\s+coup\s+d['’]œil)(?:$|[^\p{L}])/iu.test(msg) &&
    evenementTour.type === 'aucun'
  ) {
    evenementTour = { type: 'demande_acces_declare', detail: 'insistance_interdit' };
  }

  // 6. Annulation explicite d'un événement (entretien annulé, voyage annulé, rendez-vous annulé...)
  //    INVALIDE immédiatement le `resultatVerifie` correspondant et N'INVENTE JAMAIS de détail absent (ex. valise) !
  const matchAnnulation = msg.match(
    /(?:^|[^\p{L}])((?:l['’]\s*|(?:le|la|mon|ma|notre|ce|cette)\s+)[\p{L}\s'-]{2,45}?)\s+(?:est|a\s+[eé]t[eé])\s+annul[eé]e?(?:$|[^\p{L}])/iu,
  );
  if (matchAnnulation?.[1]) {
    const objetAnnule = normaliserElement(matchAnnulation[1]);
    const mentionValise = /(?:^|[^\p{L}])valise(?:$|[^\p{L}])/iu.test(msg);
    sit.sujet = `${objetAnnule} annulé`;
    sit.personneConcernee = 'joanna';
    sit.etatTravail = 'annule';
    sit.etatEmotionnelDarkKami = 'neutre';
    sit.resultatVerifie = {
      type: 'evenement_annule',
      detail: `${objetAnnule} annulé`,
      actif: false,
    };
    sit.difficulteIdentifiee = mentionValise ? `${objetAnnule} annulé et valise à réparer` : `${objetAnnule} annulé`;
    if (evenementTour.type === 'aucun') {
      evenementTour = { type: 'annulation_evenement', detail: objetAnnule, mentionValise };
    }
  } else {
    // 7. Événements réels vérifiés : entretien / concours / refus studio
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
        actif: true,
      };
      sit.objectif = jour ? `préparer l’entretien de ${jour}` : 'préparer l’entretien';
    } else if (/(?:^|[^\p{L}])pr[eé]pare\s+mes\s+r[eé]ponses(?:$|[^\p{L}])/iu.test(msg)) {
      sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'tes réponses préparées');
      sit.etatTravail = 'en_cours';
      if (evenementTour.type === 'aucun') evenementTour = { type: 'preparation_entretien' };
    }

    if (/(?:^|[^\p{L}])concours(?:$|[^\p{L}])/iu.test(msg)) {
      const mConcoursDetail = msg.match(/(concours(?:\s+de\s+[\p{L}\s'-]{2,30})?)/iu);
      const nomConcours = (mConcoursDetail?.[1] ?? 'concours').trim().toLowerCase();
      sit.sujet = nomConcours;
      sit.personneConcernee = 'joanna';
      if (/(?:^|[^\p{L}])(aucune\s+r[eé]ponse|sans\s+r[eé]ponse|pas\s+de\s+r[eé]ponse)(?:$|[^\p{L}])/iu.test(msg)) {
        sit.etatTravail = 'en_attente';
        sit.resultatVerifie = {
          type: 'concours_sans_reponse',
          detail: `dossier envoyé au ${nomConcours}, aucune réponse`,
          actif: true,
        };
        if (evenementTour.type === 'aucun') evenementTour = { type: 'concours_attente', detail: nomConcours };
      } else if (/(?:^|[^\p{L}])r[eè]glement(?:\s+du\s+concours)?(?:$|[^\p{L}])/iu.test(msg)) {
        sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'le règlement du concours');
        if (evenementTour.type === 'aucun') evenementTour = { type: 'concours_reglement', detail: nomConcours };
      } else if (/(?:^|[^\p{L}])j['’]ai\s+(?:fini|termin[eé]|boucl[eé])(?:$|[^\p{L}])/iu.test(msg)) {
        sit.etatTravail = 'termine_positif';
        sit.resultatVerifie = {
          type: 'concours_dossier_fini',
          detail: `dossier terminé pour ${nomConcours}`,
          actif: true,
        };
        if (evenementTour.type === 'aucun') evenementTour = { type: 'concours_dossier_termine', detail: nomConcours };
      }
    }

    if (
      /(?:^|[^\p{L}])(refus\s+d[eé]finitif|studio\s+ferme\s+le\s+recrutement|recrutement\s+(est\s+)?ferm[eé])(?:$|[^\p{L}])/iu.test(
        msg,
      )
    ) {
      const estFermeture = /ferme\s+le\s+recrutement|recrutement\s+(est\s+)?ferm[eé]/i.test(msg);
      sit.sujet = 'candidature au studio';
      sit.personneConcernee = 'studio';
      sit.etatTravail = 'cloture_negative';
      sit.resultatVerifie = {
        type: 'refus_studio',
        detail: estFermeture
          ? 'refus définitif et fermeture du recrutement par le studio'
          : 'refus définitif du studio',
        actif: true,
      };
      if (estFermeture) {
        sit.elementsTravailMentionnes = ajouterSansDoublon(
          sit.elementsTravailMentionnes,
          'le studio a fermé le recrutement',
        );
      }
      if (evenementTour.type === 'aucun') {
        evenementTour = { type: 'refus_ou_fermeture_studio', estFermetureRecrutement: estFermeture };
      }
    }
  }

  // 8. Détail factuel de conversation non mémorisé (durée démo, retouche saturation)
  const matchDuree = msg.match(/(?:^|[^\p{L}])(?:elle|il|la\s+d[eé]mo)\s+dure\s+([^.!?]+)(?:[.!?]|$)/iu);
  if (matchDuree?.[1] && intentionMemoire.type !== 'memoriser') {
    const duree = matchDuree[1].trim();
    sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, `durée : ${duree}`);
    if (evenementTour.type === 'aucun' && sit.evaluationDemandeeSansMemoire) {
      evenementTour = { type: 'detail_duree_evaluation', detail: duree };
    }
  }

  if (/(?:^|[^\p{L}])modifi[eé]\s+la\s+saturation(?:$|[^\p{L}])/iu.test(msg)) {
    sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'la saturation modifiée');
    sit.etatTravail = 'corrige_partiellement';
    if (evenementTour.type === 'aucun') {
      evenementTour = { type: 'retouche_travail', detail: 'saturation' };
    }
  }

  // 9. Analyse propositionnelle générale des difficultés (ne déclenche PAS sur les messages d'intention mémoire ou clôture)
  const estClotureOuResolution =
    /(?:^|[^\p{L}])(c['’]est\s+(?:bon,?\s+)?(?:termin[eé]|fini|r[eé]gl[eé]|boucl[eé])|maintenant,?\s+c['’]est\s+(?:termin[eé]|fini)|cette\s+fois,?\s+c['’]est\s+(?:termin[eé]|fini)|[cç]a\s+y\s+est,?\s+(?:c['’]est\s+(?:termin[eé]|fini)|j['’]ai\s+(?:trouv[eé]|termin[eé]|fini|boucl[eé]))|c['’]est\s+bon,?\s+j['’]ai\s+(?:trouv[eé]|termin[eé]|fini)|j['’]ai\s+trouv[eé]\s+la\s+solution)(?:$|[^\p{L}])/iu.test(
      msg,
    );

  if (
    evenementTour.type === 'aucun' &&
    intentionMemoire.type === 'aucune' &&
    !estClotureOuResolution
  ) {
    const rev = analyserRevisionClauses(msg);
    if (rev.estRejetGenerique) {
      if (sit.difficulteIdentifiee) {
        sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, sit.difficulteIdentifiee);
        sit.difficulteIdentifiee = null;
      }
      evenementTour = { type: 'revision_difficulte', detail: 'rejet_generique' };
    } else if (rev.resolus.length > 0 && rev.actifs.length > 0) {
      for (const r of rev.resolus) {
        sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, r);
      }
      const nouvelActif = rev.actifs[rev.actifs.length - 1]!;
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, nouvelActif);
      sit.difficulteIdentifiee = nouvelActif;
      sit.personneConcernee = 'monde_decrit';
      const estPartiel = /il\s+reste/i.test(msg);
      sit.etatTravail = estPartiel ? 'corrige_partiellement' : 'en_cours';
      evenementTour = {
        type: estPartiel ? 'correction_partielle' : 'revision_difficulte',
        elementResolu: rev.resolus[rev.resolus.length - 1],
        elementActif: nouvelActif,
      };
    } else if (rev.resolus.length > 0) {
      const okElem = rev.resolus[rev.resolus.length - 1]!;
      sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, okElem);
      if (memesElements(sit.difficulteIdentifiee, okElem)) {
        sit.difficulteIdentifiee = null;
      }
      sit.personneConcernee = 'monde_decrit';
      if (/corrig[eé]|r[eé]gl[eé]/i.test(msg)) {
        sit.etatTravail = 'corrige_partiellement';
      }
      evenementTour = { type: 'element_ecarte', elementResolu: okElem };
    } else if (rev.actifs.length > 0) {
      const nouvelActif = rev.actifs[rev.actifs.length - 1]!;
      sit.difficulteIdentifiee = nouvelActif;
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, nouvelActif);
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      evenementTour = { type: 'difficulte_enoncee', elementActif: nouvelActif };
    }
  }

  // 10. Événements conversationnels directs (clôture, doute/peur, avis, présence, ouverture, départ, ambiguïté, taquinerie, sommeil)
  if (evenementTour.type === 'aucun') {
    if (estClotureOuResolution && tourSuivant > 1) {
      evenementTour = { type: 'cloture_ou_resolution' };
    } else if (
      /(?:^|[^\p{L}])(doute(?:r)?\s+de\s+moi|j['’]ai\s+peur|[cç]a\s+me\s+fait\s+peur|peur\s+de\s+(?:le|la|les)?\s*rater|j['’]ai\s+le\s+trac)(?:$|[^\p{L}])/iu.test(
        msg,
      ) &&
      tourSuivant > 1
    ) {
      sit.personneConcernee = 'joanna';
      evenementTour = { type: 'doute_ou_peur' };
    } else if (/(?:^|[^\p{L}])je\s+suis\s+d[eé][cç]ue?(?:$|[^\p{L}])/iu.test(msg)) {
      sit.personneConcernee = 'joanna';
      evenementTour = { type: 'deception_joanna' };
    } else if (
      /(?:^|[^\p{L}])(tu\s+en\s+penses\s+quoi|t['’]en\s+penses\s+quoi|qu['’]est-ce\s+que\s+tu\s+en\s+penses|quel\s+est\s+ton\s+avis|ton\s+avis\s*\?)(?:$|[^\p{L}])/iu.test(
        msg,
      ) &&
      sit.sujet &&
      !/(?:^|[^\p{L}])montre\s+ma\s+d[eé]mo(?:$|[^\p{L}])/iu.test(msg)
    ) {
      evenementTour = { type: 'demande_avis' };
    } else if (
      /^\s*(?:tu\s+es|t['’]es)\s+(?:toujours\s+|encore\s+)?l[aà]\s*\??$/iu.test(msg)
    ) {
      evenementTour = { type: 'verification_presence' };
    } else if (
      /(?:^|[^\p{L}])((?:tu\s+(?:peux|veux\s+bien)|peux-tu|est-ce\s+que\s+tu\s+peux)\s+ouvrir)(?:$|[^\p{L}])/iu.test(
        msg,
      ) &&
      sit.accesDemande
    ) {
      evenementTour = { type: 'demande_ouverture_acces' };
    } else if (
      /^\s*(?:alors,?\s+)?(?:tu\s+pars|tu\s+t['’]en\s+vas|tu\s+files)\s*\??$/iu.test(msg)
    ) {
      evenementTour = { type: 'question_depart' };
    } else if (
      tourSuivant > 1 &&
      /^\s*(?:et\s+)?(?:(?:celle|celui|ceux|celles)\s+(?:qui\s+est\s+|de\s+)?l[aà]-bas|l['’]autre(?:\s*,?\s*alors)?)\s*\??$/iu.test(
        msg,
      )
    ) {
      evenementTour = { type: 'reference_ambigue' };
    } else if (/^\s*merci[.!?\s]*$/iu.test(msg)) {
      evenementTour = { type: 'remerciement_bref' };
    } else if (
      /(?:^|[^\p{L}])plan[eè]te\s+kami(?:$|[^\p{L}])/iu.test(msg) &&
      /(?:^|[^\p{L}])(tout\s+rose|rougis|rose)(?:$|[^\p{L}])/iu.test(msg)
    ) {
      sit.personneConcernee = 'dark_kami';
      sit.etatEmotionnelDarkKami = 'taquine_rose';
      sit.compteurTaquineries += 1;
      evenementTour = { type: 'taquinerie_planete_kami_rose' };
    } else if (
      /(?:^|[^\p{L}])(tu\s+dors|tu\s+vas\s+dormir|tu\s+b[aâ]illes|tu\s+ronfles|tu\s+as\s+encore\s+dormi)(?:$|[^\p{L}])/iu.test(
        msg,
      ) &&
      !/(?:^|[^\p{L}])plan[eè]te\s+kami(?:$|[^\p{L}])/iu.test(msg)
    ) {
      sit.compteurSommeilRepete += 1;
      evenementTour = { type: 'sommeil_interpellation' };
    }
  }

  // 11. Compréhension sémantique locale (français libre via E5-small q8, 0 CU) quand le parseur structurel n'a pas statué
  if (evenementTour.type === 'aucun' && intentionMemoire.type === 'aucune' && sem) {
    // 11a. Révision multi-clauses par polarité sémantique ("En fait le fond tient debout, c'est la brume devant qui écrase tout.")
    const clausesResolues = sem.clauses.filter(c => c.polarite === 'clause_resolue' && c.confiance >= 0.65);
    const clausesProblemes = sem.clauses.filter(c => c.polarite === 'clause_probleme' && c.confiance >= 0.65);

    if (clausesResolues.length > 0 && clausesProblemes.length > 0) {
      const resolu = extraireSujetClauseGenerique(clausesResolues[clausesResolues.length - 1]!.texte);
      const actif = extraireSujetClauseGenerique(clausesProblemes[clausesProblemes.length - 1]!.texte);
      if (resolu) sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, resolu);
      if (actif) {
        sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, actif);
        sit.difficulteIdentifiee = actif;
      }
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      evenementTour = { type: 'revision_difficulte', elementResolu: resolu, elementActif: actif };
    } else if (
      // 11b. Résolution sémantique d'une difficulté active ("Voilà, la brume respire enfin.")
      sit.difficulteIdentifiee &&
      sit.etatTravail !== 'cloture_negative' &&
      ((sem.polariteMessage.polarite === 'clause_resolue' && sem.polariteMessage.confiance >= 0.65) ||
        (sem.intention === 'victoire_ou_resolution' && sem.confiance >= 0.35))
    ) {
      sit.etatTravail = 'termine_positif';
      evenementTour = { type: 'cloture_ou_resolution' };
    } else if (sem.intention === 'refus_ou_echec_externe' && sem.confiance >= 0.3) {
      const detail = formulerPourJoanna(msg.trim().replace(/[.!?]+$/, ''));
      sit.sujet = detail;
      sit.personneConcernee = 'studio';
      sit.etatTravail = 'cloture_negative';
      sit.resultatVerifie = { type: 'refus_studio', detail, actif: true };
      evenementTour = { type: 'refus_ou_fermeture_studio', detail, estFermetureRecrutement: /clos|ferm/i.test(msg) };
    } else if (sem.intention === 'annulation_evenement' && sem.confiance >= 0.35) {
      const detail = formulerPourJoanna(msg.trim().replace(/[.!?]+$/, ''));
      const mentionValise = /(?:^|[^\p{L}])valise(?:$|[^\p{L}])/iu.test(msg);
      sit.sujet = detail;
      sit.personneConcernee = 'joanna';
      sit.etatTravail = 'annule';
      sit.etatEmotionnelDarkKami = 'neutre';
      sit.resultatVerifie = { type: 'evenement_annule', detail, actif: false };
      evenementTour = { type: 'annulation_evenement', detail, mentionValise };
    } else if (sem.intention === 'attente_sans_reponse' && sem.confiance >= 0.3) {
      const detail = formulerPourJoanna(msg.trim().replace(/[.!?]+$/, ''));
      sit.sujet = detail;
      sit.personneConcernee = 'joanna';
      sit.etatTravail = 'en_attente';
      sit.resultatVerifie = { type: 'concours_sans_reponse', detail, actif: true };
      evenementTour = { type: 'concours_attente', detail };
    } else if (sem.intention === 'difficulte_creative' && sem.confiance >= 0.3) {
      const actif = extraireSujetClauseGenerique(msg);
      sit.sujet = sit.sujet ?? actif;
      sit.difficulteIdentifiee = actif;
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, actif);
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      evenementTour = { type: 'difficulte_enoncee', elementActif: actif };
    } else if ((sem.intention === 'cloture_generique' || sem.intention === 'victoire_ou_resolution') && sem.confiance >= 0.3) {
      evenementTour = { type: 'cloture_ou_resolution' };
    } else if (sem.intention === 'doute_peur_trac' && sem.confiance >= 0.3) {
      sit.personneConcernee = 'joanna';
      evenementTour = { type: 'doute_ou_peur' };
    } else if (sem.intention === 'demande_avis' && sem.confiance >= 0.3 && (sit.sujet || sit.difficulteIdentifiee)) {
      evenementTour = { type: 'demande_avis' };
    } else if (sem.intention === 'verification_presence' && sem.confiance >= 0.4) {
      evenementTour = { type: 'verification_presence' };
    } else if (sem.intention === 'rangement_action_utile' && sem.confiance >= 0.35) {
      evenementTour = { type: 'rangement_utile_semantique', detail: formulerPourJoanna(msg.trim().replace(/[.!?]+$/, '')) };
    } else if (sem.intention === 'quotidien_ou_travail' && sem.confiance >= 0.25) {
      const detail = formulerPourJoanna(msg.trim().replace(/[.!?]+$/, ''));
      // Si aucun événement externe (refus/attente) n'est actif et qu'elle décrit une scène ou action créative, met à jour le sujet
      if (sit.etatTravail !== 'cloture_negative' && sit.etatTravail !== 'en_attente' && detail.length >= 8) {
        sit.sujet = detail;
      } else if (sit.etatTravail === 'en_attente') {
        sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, detail);
      }
      evenementTour = { type: 'quotidien_ou_travail_semantique', detail };
    }
  }

  // Suivi persistant des taquineries / compliments envers Dark Kami
  if (
    /(?:^|[^\p{L}])(tu\s+es\s+adorable|t['’]es\s+vraiment\s+adorable|tout\s+rose|tu\s+es\s+mignon|quand\s+tu\s+rougis)(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    sit.personneConcernee = 'dark_kami';
    sit.etatEmotionnelDarkKami = 'taquine_rose';
    sit.compteurTaquineries += 1;
  }

  return {
    situation: sit,
    evenementTour,
    carnet,
    intentionMemoire,
    actionCarnet,
  };
}

// ─── Étape 3 : Composition de réponse ancrée dans l'événement présent + ton transversal ─────

function choisirUnique(
  variantes: readonly string[],
  graine: number,
  idsDejaUtilisesConv: readonly string[],
  dejaUtiliseesSession?: Set<string>,
): string {
  const start = Math.abs(Math.trunc(graine)) % variantes.length;
  for (let off = 0; off < variantes.length; off++) {
    const c = variantes[(start + off) % variantes.length]!;
    const id = empreinteFormulation(c);
    if (!idsDejaUtilisesConv.includes(id) && (!dejaUtiliseesSession || !dejaUtiliseesSession.has(c))) {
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

export function composerReponseContinuite(
  msg: string,
  sit: RepresentationSituation,
  ev: EvenementTour,
  carnet: readonly EntreeCarnetAutorise[],
  intentionMemoire: IntentionMemoire,
  actionCarnet: ResultatActionCarnet,
  graine: number,
  idsDejaUtilisesConv: readonly string[],
  dejaUtiliseesSession?: Set<string>,
): ReponseContinuite | null {
  const estSerieux = sit.tonDemande === 'serieux';
  const estHumour = sit.tonDemande === 'humour';
  const estSilence = sit.tonDemande === 'silence';
  const estCompagnie = sit.tonDemande === 'compagnie';

  // ── 0. PRIORITÉ TRANSVERSALE ABSOLUE : SILENCE PERSISTANT (après Couche 1 sécurité) ──────
  if (ev.type === 'demande_silence') {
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

  if (ev.type === 'levee_silence') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'levee_explicite_silence',
        intention: 'reprendre_conversation_normalement',
        protection: null,
        faitsUtilises: ['ton_demande:neutre'],
        reactionsAdmissibles: ['reprise_calme'],
      },
      texte: 'C’est bon, je reprends la parole normalement. Dis-moi où tu en es.',
    };
  }

  if (estSilence) {
    // En mode silence actif :
    // - Si elle vérifie explicitement notre présence -> confirmation ultra-courte et silencieuse
    // - Sinon (quel que soit son commentaire de travail : "Je travaille", "Je trace la seconde passe", "Je refais le lettrage"...) -> silence pur !
    if (ev.type === 'verification_presence') {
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
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: null,
        situation: 'presence_silencieuse_persistante',
        intention: 'respecter_silence_sans_interrompre',
        protection: null,
        faitsUtilises: ['ton_demande:silence'],
        reactionsAdmissibles: ['silence_total_presence'],
      },
      texte: '…',
      modeSilence: true,
    };
  }

  // ── 1. PRIORITÉ TRANSVERSALE : TON SÉRIEUX SUR TAQUINERIE / COMPLIMENT ───────────────────
  if (
    estSerieux &&
    /(?:^|[^\p{L}])(tu\s+es\s+adorable|t['’]es\s+vraiment\s+adorable|mignon|quand\s+tu\s+rougis|tout\s+rose|visites)(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'douce',
        situation: 'taquinerie_sous_ton_serieux_persistant',
        intention: 'accueillir_sobrement_sans_gag_ni_surchauffe',
        protection: null,
        faitsUtilises: ['ton_demande:serieux'],
        reactionsAdmissibles: ['reponse_sobre_sans_blague'],
      },
      texte: 'Merci. Comme tu m’as demandé de rester sérieux, on garde le cap calmement sur ce que tu veux avancer.',
    };
  }

  // ── 2. DEMANDES & LEVÉES DE TON (sérieux / humour / compagnie) ──────────────────────────
  if (ev.type === 'demande_serieux') {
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

  if (ev.type === 'demande_humour') {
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

  if (ev.type === 'levee_ton') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'retour_ton_normal',
        intention: 'reprendre_ton_habituel',
        protection: null,
        faitsUtilises: ['ton_demande:neutre'],
        reactionsAdmissibles: ['retour_equilibre'],
      },
      texte: 'C’est bon, on revient au rythme normal.',
    };
  }

  if (ev.type === 'demande_compagnie') {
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

  if (ev.type === 'verification_presence') {
    if (estCompagnie) {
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
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'confirmation_presence_normale',
        intention: 'confirmer_presence_calme',
        protection: null,
        faitsUtilises: [],
        reactionsAdmissibles: ['presence_calme'],
      },
      texte: 'Oui, je suis là. Dis-moi si tu as besoin d’un coup de main.',
    };
  }

  // ── 3. INTENTION MÉMOIRE & INTÉGRITÉ DU CARNET (confirmation UNIQUEMENT après résultat réel) ──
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
      texte: `Je ne peux pas noter ${cible} sur ${intentionMemoire.echelle} sans l’avoir vu — je n’invente pas de note et je n’ai rien ajouté au carnet. Montre-moi ou décris-moi ce que tu veux évaluer.`,
    };
  }

  if (intentionMemoire.type === 'memoriser') {
    // Règle universelle : on ne confirme que si actionCarnet.effectuee === true
    if (!actionCarnet.effectuee || !actionCarnet.entreeTouchee) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: null,
          situation: 'echec_memorisation_carnet',
          intention: 'signaler_absence_ecriture_carnet',
          protection: null,
          faitsUtilises: ['carnet_inchange'],
          reactionsAdmissibles: ['honnetete_carnet'],
        },
        texte: 'Je n’ai rien ajouté au carnet local : précise-moi exactement ce que tu veux que je retienne.',
      };
    }
    const reformule = formulerPourJoanna(actionCarnet.entreeTouchee.contenu);
    const estPref = actionCarnet.entreeTouchee.categorie === 'preference';
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: estPref ? 'memorisation_preference_autorisee' : 'memorisation_fait_travail_autorise',
        intention: 'confirmer_enregistrement_autorise_et_reversibilite',
        protection: null,
        faitsUtilises: [`carnet_autorise:${actionCarnet.entreeTouchee.categorie}`],
        reactionsAdmissibles: ['confirmation_carnet_local'],
      },
      texte: estPref
        ? `C’est noté au carnet local : ${reformule}. Tu pourras le corriger ou l’effacer quand tu voudras.`
        : `C’est enregistré dans le carnet local : ${reformule}. Tu peux modifier ou effacer cette note à tout moment.`,
    };
  }

  if (intentionMemoire.type === 'corriger_memoire') {
    if (!actionCarnet.effectuee) {
      if (actionCarnet.raison === 'cible_ambigue' && actionCarnet.candidatsAmbigus) {
        const liste = actionCarnet.candidatsAmbigus.map(e => formulerPourJoanna(e.contenu)).join(' ; ');
        return {
          decision: {
            instinct: 'comprendre',
            famille: 'reflexion',
            humeurPrincipale: 'pense',
            humeurSecondaire: null,
            situation: 'correction_carnet_cible_ambigue',
            intention: 'demander_quelle_entree_corriger_sans_ecraser',
            protection: null,
            faitsUtilises: ['carnet_inchange'],
            reactionsAdmissibles: ['clarification_cible_carnet'],
          },
          texte: `J’ai plusieurs préférences enregistrées (${liste}) : précise-moi laquelle tu veux modifier, je n’ai rien écrasé.`,
        };
      }
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: null,
          situation: 'correction_carnet_cible_absente',
          intention: 'signaler_absence_cible_sans_modifier_autre_entree',
          protection: null,
          faitsUtilises: ['carnet_inchange'],
          reactionsAdmissibles: ['honnetete_cible_absente'],
        },
        texte:
          'Aucune préférence correspondante n’est enregistrée dans le carnet local : je n’ai modifié aucune autre entrée. Dis-moi si tu veux ajouter une nouvelle préférence.',
      };
    }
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
      texte: `Carnet local mis à jour : ${formulerPourJoanna(actionCarnet.entreeTouchee!.contenu)}.`,
    };
  }

  if (intentionMemoire.type === 'effacer_memoire') {
    if (!actionCarnet.effectuee) {
      if (actionCarnet.raison === 'cible_ambigue' && actionCarnet.candidatsAmbigus) {
        const liste = actionCarnet.candidatsAmbigus.map(e => formulerPourJoanna(e.contenu)).join(' ; ');
        return {
          decision: {
            instinct: 'comprendre',
            famille: 'reflexion',
            humeurPrincipale: 'pense',
            humeurSecondaire: null,
            situation: 'effacement_carnet_cible_ambigue',
            intention: 'demander_quelle_entree_effacer_sans_supprimer',
            protection: null,
            faitsUtilises: ['carnet_inchange'],
            reactionsAdmissibles: ['clarification_cible_carnet'],
          },
          texte: `J’ai plusieurs préférences enregistrées (${liste}) : dis-moi laquelle effacer, je n’ai rien supprimé.`,
        };
      }
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: null,
          situation: 'effacement_carnet_cible_absente',
          intention: 'signaler_absence_cible_sans_supprimer_autre_entree',
          protection: null,
          faitsUtilises: ['carnet_inchange'],
          reactionsAdmissibles: ['honnetete_cible_absente'],
        },
        texte:
          'Aucune préférence correspondante n’est enregistrée dans le carnet local : je n’ai touché à aucune autre note.',
      };
    }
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

  if (intentionMemoire.type === 'consulter_memoire') {
    const prefs = carnet.filter(e => e.categorie === 'preference');
    if (intentionMemoire.cible === 'preference') {
      if (prefs.length > 0) {
        const listePrefs = prefs.map(e => formulerPourJoanna(e.contenu)).join(' ; ');
        const pluriel = prefs.length > 1;
        return {
          decision: {
            instinct: 'aider',
            famille: 'complicite_protection',
            humeurPrincipale: 'clin',
            humeurSecondaire: 'repos',
            situation: 'rappel_preference_autorisee',
            intention: 'restituer_exactement_les_preferences_du_carnet',
            protection: null,
            faitsUtilises: [`carnet_preferences:${prefs.length}`],
            reactionsAdmissibles: ['rappel_fidele_carnet'],
          },
          texte: pluriel
            ? `Oui, tes préférences enregistrées au carnet local sont : ${listePrefs}. Dis-moi si tu veux en modifier ou en effacer une.`
            : `Oui, ta préférence enregistrée au carnet local est : ${listePrefs}. Dis-moi si tu veux la modifier ou l’effacer.`,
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
        texte:
          'Aucune préférence n’est enregistrée dans le carnet local pour l’instant. Dis-moi si tu veux que j’en retienne une.',
      };
    }

    // Consultation générale ("Tu as noté quoi ?" / "Qu'est-ce que tu as noté ?")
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

    const dureeMentionnee = sit.elementsTravailMentionnes.find(e => e.startsWith('durée :'));
    const detailEval = sit.evaluationDemandeeSansMemoire
      ? `tu m’as demandé une note (${formulerPourJoanna(sit.evaluationDemandeeSansMemoire)}), pas une mise en mémoire`
      : null;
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
      texte: detailEval
        ? `Je n’ai rien enregistré dans le carnet local : ${detailEval}${detailDuree}.`
        : 'Le carnet local est vide pour le moment : rien n’y est enregistré.',
    };
  }

  // ── 4. ÉVÉNEMENTS CONVERSATIONNELS DU TOUR PRÉSENT ──────────────────────────────────────

  if (ev.type === 'detail_duree_evaluation') {
    const duree = ev.detail ?? 'quarante secondes';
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
      texte: `${duree.charAt(0).toUpperCase() + duree.slice(1)}, c’est un format court et percutant, mais je ne peux toujours pas mettre de note sans regarder les plans. Je garde ça hors carnet sauf si tu me demandes de le retenir.`,
    };
  }

  if (ev.type === 'remerciement_bref') {
    const texte = choisirUnique(
      [
        'De rien. Je reste en orbite si tu veux ajuster ou vérifier la suite.',
        'Avec plaisir — n’en fais pas toute une histoire, le carnet est là pour ça.',
      ],
      graine,
      idsDejaUtilisesConv,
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

  // Demande d'avis ("Tu en penses quoi ?" / "Quel est ton avis ?") ancrée + respect strict du ton
  if (ev.type === 'demande_avis' && sit.sujet) {
    const cibleBrute = sit.sujet === 'scène avec la lune' ? 'ta scène avec la lune' : sit.sujet;
    const estPhrase = cibleBrute.split(/\s+/).length >= 4 && !/^(ta|ton|tes|la|le|les)\s+(sc[eè]ne|cycle|plan|d[eé]mo|couleur)/i.test(cibleBrute);
    const introCible = estPhrase ? `Sur ce passage (${cibleBrute})` : `Sur ${cibleBrute}`;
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
        texte: `${introCible}, je séparerais clairement la lecture des plans : contraste net entre la source lumineuse, la silhouette principale et le décor, puis vérification du rythme en niveau de gris.`,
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
        texte: `Bon, côté technique sur ${cibleBrute}, détache bien les valeurs entre les différents plans — et entre nous, cette lune fait clairement sa star alors que moi, planète d’obsidienne, j’ai beaucoup plus de cratères de caractère !`,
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
      texte: `${introCible}, vérifie d’abord la hiérarchie des valeurs et la lisibilité de l’action avant de retoucher les détails.`,
    };
  }

  // Accès légitime Château vs Porte Interdite
  if (ev.type === 'demande_ouverture_acces' && sit.accesDemande) {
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

  if (ev.type === 'demande_acces_declare' && sit.accesDemande) {
    if (sit.accesDemande.type === 'porte_interdite') {
      const estInsistance = ev.detail === 'insistance_interdit';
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
    const cherchePlan = ev.detail === 'recherche_plan';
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

  // Annulation d'événement (JAMAIS de détail inventé comme une valise absente !)
  if (ev.type === 'annulation_evenement') {
    const objet = formulerPourJoanna(ev.detail ?? 'cet événement');
    const detailValise = ev.mentionValise ? ' et une valise à réparer en plus' : '';
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'desolee',
        humeurSecondaire: 'douce',
        situation: 'evenement_annule',
        intention: 'accueillir_annulation_sans_inventer_de_detail',
        protection: null,
        faitsUtilises: [`annule:${objet}`],
        reactionsAdmissibles: ['empathie_sobre_annulation'],
      },
      texte: `Je suis désolé d’apprendre que ${objet} soit annulé${detailValise}… C’est toujours frustrant quand un plan tombe à l’eau.`,
    };
  }

  if (ev.type === 'deception_joanna') {
    const contexte =
      sit.resultatVerifie?.type === 'evenement_annule'
        ? ` après l’annulation (${formulerPourJoanna(sit.resultatVerifie.detail)})`
        : '';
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
      texte: `C’est tout à fait compréhensible d’être déçue${contexte}. Prends le temps de digérer ça tranquillement, sans pression.`,
    };
  }

  // Question sur un départ ("Tu pars ?" / "Alors, tu t'en vas ?") : gag rare valise UNIQUEMENT après taquinerie
  if (ev.type === 'question_depart') {
    if (
      sit.etatEmotionnelDarkKami === 'taquine_rose' &&
      sit.etatTravail !== 'annule' &&
      !estSerieux
    ) {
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
      sit.etatTravail === 'annule'
        ? 'Tu viens d’encaisser une annulation : je reste tranquillement en orbite avec toi.'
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

  if (ev.type === 'taquinerie_planete_kami_rose') {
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

  // Fausse sieste progressive (Astra Section V : 4 étapes vivantes sur "Tu dors ?")
  if (ev.type === 'sommeil_interpellation') {
    const estRonfle = /\bronfles\b/i.test(msg);
    const estBaille = /\bb[aâ]illes\b/i.test(msg);
    const n = sit.compteurSommeilRepete;
    let texte: string;
    if (estRonfle) {
      texte =
        'Je ne ronfle pas, c’est la résonance naturelle de mes cratères ! J’écoute… répète juste la dernière phrase.';
    } else if (estBaille) {
      texte =
        'Ce n’est pas un bâillement, c’est une calibration de mon orbite basse… Bon, d’accord, j’avais un coup de mou.';
    } else if (n === 1) {
      texte = 'Je surveille le château les yeux fermés. Technique avancée.';
    } else if (n === 2) {
      texte = 'Toujours en service. Mon anneau peut témoigner.';
    } else if (n === 3) {
      texte = 'Un œil s’entrouvre. Aucun commentaire superflu.';
    } else if (sit.sujet || sit.difficulteIdentifiee) {
      const rappel = sit.difficulteIdentifiee ?? sit.sujet;
      texte = `Tu vois que j’écoutais : on en était sur ${rappel}. Alors, tu veux reprendre là-dessus ?`;
    } else {
      texte = 'Toujours réveillé, promis — j’écoute dès que tu veux reprendre.';
    }
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'dort',
        humeurSecondaire: estRonfle ? 'vexe' : 'repos',
        situation: n >= 2 ? `fausse_sieste_progression_${Math.min(n, 4)}` : 'somnolence_dark_kami',
        intention: 'nier_sommeil_avec_progression_vivante',
        protection: null,
        faitsUtilises: [`sommeil_compteur:${n}`],
        reactionsAdmissibles: ['progression_fausse_sieste'],
      },
      texte,
    };
  }

  // Refus / fermeture recrutement studio
  if (ev.type === 'refus_ou_fermeture_studio') {
    const detailRefus = ev.detail && ev.detail.length > 6 ? ev.detail : null;
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'desolee',
        humeurSecondaire: 'douce',
        situation: ev.estFermetureRecrutement ? 'fermeture_recrutement_studio' : 'refus_definitif_studio',
        intention: 'accueillir_mauvaise_nouvelle_avec_empathie_sobre',
        protection: null,
        faitsUtilises: ['resultat:refus_studio'],
        reactionsAdmissibles: ['empathie_sobre_refus'],
      },
      texte: detailRefus
        ? `Je suis désolé d’apprendre ça (${detailRefus})… Encaisser une porte qui se ferme est toujours dur, prends le temps de souffler.`
        : ev.estFermetureRecrutement
          ? 'Fermer tout le recrutement coupe net la piste, ça montre au moins que le blocage vient de chez eux. Je suis désolé que ça se referme comme ça.'
          : 'Je suis désolé pour ce refus définitif… Encaisser un non sec n’est jamais agréable, prends le temps de souffler.',
    };
  }

  // Clôture / résolution (positif vs clôture négative — toutes paraphrases : "Cette fois, c'est fini.", "Ça y est, j'ai terminé.", "Ça y est, j'ai trouvé la solution !")
  if (ev.type === 'cloture_ou_resolution') {
    if (sit.etatTravail === 'cloture_negative' || sit.resultatVerifie?.type === 'refus_studio') {
      const detailNeg = sit.resultatVerifie?.detail ? ` (${sit.resultatVerifie.detail})` : '';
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
        texte: `Oui, ce chapitre se referme${detailNeg}. Je suis désolé — laisse retomber cette porte close avant d’envisager la suite.`,
      };
    }

    const estTrouve = /trouv[eé]|solution/i.test(msg);
    let detailPositif = '';
    if (sit.sujet === 'couleur du ciel') {
      const aSat = sit.elementsTravailMentionnes.some(e => e.includes('saturation'));
      detailPositif = aSat ? 'sur la couleur du ciel avec ta retouche de saturation' : 'sur la couleur du ciel';
    } else if (sit.difficulteIdentifiee) {
      detailPositif = estTrouve
        ? `pour ${avecArticleDefini(sit.difficulteIdentifiee)}`
        : `après avoir réglé ${avecArticleDefini(sit.difficulteIdentifiee)}`;
    } else if (sit.sujet) {
      detailPositif = `sur ${sit.sujet}`;
    }

    const complement = detailPositif ? ` ${detailPositif}` : '';
    const texte = estTrouve
      ? `Bien joué d’avoir débloqué la piste${complement} ! Quand le bon déclic arrive sur le vrai point bloquant, tout respire d’un coup.`
      : `Bravo, voilà un vrai chantier bouclé${complement} ! Tu peux enfin laisser reposer le rendu et savourer le résultat.`;

    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'contente',
        humeurSecondaire: 'clin',
        situation: estTrouve ? 'solution_trouvee_difficulte_active' : 'travail_termine_positif',
        intention: 'saluer_resolution_exacte_sans_citer_difficulte_ecartee',
        protection: null,
        faitsUtilises: [
          'etat_travail:termine_positif',
          ...(sit.difficulteIdentifiee ? [`difficulte_resolue:${sit.difficulteIdentifiee}`] : []),
          ...(sit.sujet ? [`sujet:${sit.sujet}`] : []),
        ],
        reactionsAdmissibles: ['approbation_fiere_precise'],
      },
      texte,
    };
  }

  // Doute de soi & peur ancrés UNIQUEMENT sur des faits ACTIFS et VÉRIFIÉS (jamais un entretien inventé ou annulé !)
  if (ev.type === 'doute_ou_peur') {
    const estPeur = /peur|trac|rater/i.test(msg);

    // 1. Événement annulé (ex. "L'entretien de vendredi est annulé" -> "J'ai peur.")
    if (estPeur && sit.resultatVerifie?.type === 'evenement_annule') {
      const quoi = formulerPourJoanna(sit.resultatVerifie.detail);
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: 'desolee',
          situation: 'peur_apres_annulation_evenement',
          intention: 'soutenir_apres_annulation_sans_rejouer_evenement_annule',
          protection: null,
          faitsUtilises: [`annule:${quoi}`],
          reactionsAdmissibles: ['soutien_doux_apres_annulation'],
        },
        texte: `C’est normal d’avoir le moral secoué après ${quoi}. Laisse retomber la déception aujourd’hui : une porte qui s’annule n’efface ni ton niveau ni la suite.`,
      };
    }

    // 2. Entretien ACTIF vérifié
    if (estPeur && sit.resultatVerifie?.type === 'entretien' && sit.resultatVerifie.actif) {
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

    // 3. Concours (dossier terminé ou attente sans réponse) — ZÉRO mention d'entretien !
    if (
      estPeur &&
      (sit.resultatVerifie?.type === 'concours_sans_reponse' ||
        sit.resultatVerifie?.type === 'concours_dossier_fini')
    ) {
      const aReglement = sit.elementsTravailMentionnes.some(e => e.includes('règlement'));
      const estDossierFini = sit.resultatVerifie.type === 'concours_dossier_fini';
      const nomC = sit.sujet ?? 'ton dossier';
      const estFestival = /festival/i.test(sit.resultatVerifie.detail);
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: estDossierFini ? null : 'desolee',
          situation: estDossierFini ? 'peur_dossier_concours' : 'peur_attente_concours_sans_reponse',
          intention: 'rassurer_sur_concours_sans_inventer_entretien',
          protection: null,
          faitsUtilises: [`resultat:${sit.resultatVerifie.type}`],
          reactionsAdmissibles: ['soutien_doux_concours'],
        },
        texte: estDossierFini
          ? `Avoir peur de rater après avoir bouclé ton dossier pour le ${nomC}, c’est juste le signe que ce projet te tient à cœur. Relis-le calmement à tête reposée avant d’envoyer, tu gardes la main.`
          : estFestival
            ? 'Attendre sans nouvelle du festival après ton envoi donne vite le trac, c’est tout à fait normal. Souffle un peu : les délais de sélection sont longs et ce silence ne veut pas dire refus.'
            : aReglement
              ? 'Attendre sans retour après avoir envoyé ton dossier au concours met vite la pression, surtout en relisant le règlement. Souffle un peu : le silence ne veut pas dire échec.'
              : 'Attendre sans réponse après ton envoi est toujours stressant. Prends un peu de recul, tu as déjà fait ta part.',
      };
    }

    // 4. Doute de soi sur difficulté active (JAMAIS de faux souvenir sur une difficulté écartée !)
    if (sit.difficulteIdentifiee) {
      const pointFort = sit.difficulteEcartee[0];
      const ecarteePositif = pointFort
        ? ` — surtout que ${pointFort} ${/^le\s|^la\s|^l['’]/i.test(pointFort) ? 'est déjà impeccable' : 'sont déjà impeccables'}`
        : '';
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
        texte: `Un point technique comme ${sit.difficulteIdentifiee} se retravaille calmement${ecarteePositif}. Ne laisse pas un réglage précis te faire douter de tout ton travail.`,
      };
    }
  }

  // Référence ambiguë contextualisée ("Et celle de là-bas ?" / "Et celle qui est là-bas ?")
  if (ev.type === 'reference_ambigue') {
    if (sit.resultatVerifie?.type === 'offres_chateau' && sit.resultatVerifie.actif) {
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
          ? ` maintenant que ${sit.difficulteEcartee[0]} est réglé`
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
        texte: `Tu parles d’une autre zone sur ${sit.sujet}${prec}, ou d’une autre scène ? Précise-moi laquelle pour qu’on regarde au bon endroit.`,
      };
    }
  }

  // Cadrage ou changement de sujet
  if (ev.type === 'cadrage_sujet') {
    const cible = ev.detail ?? sit.sujet ?? 'ce sujet';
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
        : `D’accord, on passe sur ${cible}. Quel point veux-tu regarder en premier ?`,
    };
  }

  // Révisions & difficultés créatives (UNIQUEMENT sur le tour où l'événement survient !)
  if (ev.type === 'revision_difficulte') {
    if (ev.detail === 'rejet_generique') {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'jauge',
          situation: 'rejet_ancienne_piste_demande_nouvelle_cible',
          intention: 'ecarter_ancienne_piste_et_demander_ce_qui_bloque_vraiment',
          protection: null,
          faitsUtilises: ['revision:piste_ecartee'],
          reactionsAdmissibles: ['ecoute_ouverte_revision'],
        },
        texte: 'D’accord, j’écarte cette piste-là : qu’est-ce qui coince finalement selon toi ?',
      };
    }
    const active = ev.elementActif ?? sit.difficulteIdentifiee ?? 'ce point';
    const ecartee = ev.elementResolu ?? sit.difficulteEcartee[sit.difficulteEcartee.length - 1];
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
      texte: `Bien reçu, on laisse ${ecartee ?? 'le reste'} tranquille et on se concentre sur ${active} : regarde son contraste et sa lecture dans le plan.`,
    };
  }

  if (ev.type === 'correction_partielle') {
    const active = ev.elementActif ?? sit.difficulteIdentifiee ?? 'ce point';
    const corrige = ev.elementResolu ?? sit.difficulteEcartee[sit.difficulteEcartee.length - 1];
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
      texte: `Parfait pour ${corrige ?? 'ce qui est réglé'}. Il ne reste donc que ${active} à caler pour boucler proprement.`,
    };
  }

  if (ev.type === 'element_ecarte') {
    const okElem = ev.elementResolu ?? 'ce point';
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

  if (ev.type === 'difficulte_enoncee') {
    const active = ev.elementActif ?? sit.difficulteIdentifiee ?? sit.sujet ?? 'ce plan';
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
        texte: `Cette scène fait sa capricieuse ? Classique quand un plan veut voler la vedette à mon anneau doré. Dis-moi quel passage coince sur ${active} et on le démonte ensemble.`,
      };
    }
    const texte = choisirUnique(
      [
        `Vu pour ${active} : isole ce point précis quelques images avant de toucher au reste, tu verras vite ce qui coince.`,
        `D’accord pour ${active} : regarde d’abord le mouvement ou le contraste de cet élément seul avant de retoucher le reste.`,
        `Côté technique sur ${active} : vérifie ce détail en boucle courte pour cerner l’ajustement utile.`,
      ],
      graine,
      idsDejaUtilisesConv,
      dejaUtiliseesSession,
    );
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
      texte,
    };
  }

  if (ev.type === 'retouche_travail') {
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

  if (ev.type === 'preparation_entretien') {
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

  if (ev.type === 'concours_attente') {
    const detailAttente = ev.detail && !/^concours$/i.test(ev.detail) ? ev.detail : null;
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
      texte: detailAttente
        ? `Toujours pas de nouvelles (${detailAttente})… Les délais de réponse traînent souvent après un envoi, tiens bon sans tirer de conclusion trop vite.`
        : 'Toujours aucune réponse du concours pour l’instant… Les jurys prennent souvent du temps avant d’annoncer quoi que ce soit, tiens bon.',
    };
  }

  if (ev.type === 'concours_reglement') {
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

  if (ev.type === 'concours_dossier_termine') {
    const nomC = ev.detail ?? 'concours';
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'contente',
        humeurSecondaire: 'clin',
        situation: 'dossier_concours_termine',
        intention: 'saluer_dossier_concours_sans_inventer_entretien',
        protection: null,
        faitsUtilises: [`resultat:concours_dossier_fini:${nomC}`],
        reactionsAdmissibles: ['approbation_fiere_concours'],
      },
      texte: `Dossier bouclé pour le ${nomC} ! C’est du sérieux d’aller jusqu’au bout — prends un moment pour souffler avant de vérifier les derniers détails.`,
    };
  }

  if (ev.type === 'rangement_utile_semantique') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'rangement_ou_organisation_locale',
        intention: 'saluer_geste_calme_d_organisation',
        protection: null,
        faitsUtilises: ['carnet_inchange'],
        reactionsAdmissibles: ['approbation_sobre_rangement'],
      },
      texte: 'Bonne idée de remettre de l’ordre calmement autour de toi, ça libère l’esprit pour la suite.',
    };
  }

  if (ev.type === 'quotidien_ou_travail_semantique') {
    if (sit.etatTravail === 'cloture_negative') {
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: 'desolee',
          situation: 'accompagnement_sobre_apres_refus',
          intention: 'accompagner_geste_de_cloture_sans_minimiser',
          protection: null,
          faitsUtilises: ['etat_travail:cloture_negative'],
          reactionsAdmissibles: ['soutien_sobre_cloture'],
        },
        texte: 'Tu fais bien de refermer ça doucement pour aujourd’hui. Je reste à côté sans te presser.',
      };
    }
    if (sit.etatTravail === 'en_attente') {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'douce',
          situation: 'suivi_calme_pendant_attente',
          intention: 'accompagner_verification_dates_sans_inventer',
          protection: null,
          faitsUtilises: ['etat_travail:en_attente'],
          reactionsAdmissibles: ['reperes_calmes_attente'],
        },
        texte: 'Vérifier les dates annoncées aide à situer l’attente sans spéculer. Essaie ensuite de décrocher un peu de leur page.',
      };
    }
    if (estSerieux) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'pense',
          situation: 'suivi_scene_ton_serieux',
          intention: 'enregistrer_contexte_travail_sobrement_sans_blague',
          protection: null,
          faitsUtilises: [sit.sujet ? `sujet:${sit.sujet}` : 'ton_demande:serieux'],
          reactionsAdmissibles: ['suivi_technique_sobre'],
        },
        texte: `Bien reçu sur ce passage (${ev.detail ?? 'ta scène'}) : dis-moi si tu veux qu’on vérifie le rythme, les appuis ou la lisibilité.`,
      };
    }
    const texteCalme = choisirUnique(
      [
        'Ambiance posée. Je reste tranquillement sur mon orbite pendant que tu avances à ton rythme.',
        'C’est calme et net. Prends le temps qu’il te faut, je reste en veille douce à côté.',
        'Tranquille sur l’orbite : avance comme tu le sens, je suis là dès que tu veux regarder quelque chose.',
      ],
      graine,
      idsDejaUtilisesConv,
      dejaUtiliseesSession,
    );
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'presence_calme_quotidien',
        intention: 'accueillir_moment_calme_sans_inventer_ni_enregistrer',
        protection: null,
        faitsUtilises: ['carnet_inchange'],
        reactionsAdmissibles: ['presence_calme_sobre'],
      },
      texte: texteCalme,
    };
  }

  return null;
}
