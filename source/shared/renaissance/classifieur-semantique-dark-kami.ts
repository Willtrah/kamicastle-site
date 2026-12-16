/**
 * Classifieur sémantique local léger pour Dark Kami (Voie 2 hybride, 0 CU, 100 % hors-ligne).
 *
 * - Encodeur figé : `Xenova/multilingual-e5-small` (ONNX q8, licence MIT, ~129 Mo, 384d, ~7 ms/msg CPU).
 * - Têtes linéaires L2 calibrées sur embeddings centrés-normés (`poids-classifieur-semantique.json`, ~107 Ko) :
 *   1. Intention sémantique générale (28 classes de français libre)
 *   2. Polarité propositionnelle multi-clauses (`clause_resolue`, `clause_probleme`, `clause_neutre`)
 * - Ne remplace JAMAIS la Couche 1 (protection/autonomie), la continuité situationnelle,
 *   l'intégrité du carnet ni la Couche 3 : il leur fournit la compréhension du français libre.
 */
import { env, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';
import type { HumeurCerveau } from './cerveau-kami';
import poidsBruts from './poids-classifieur-semantique.json';

export type IntentionSemantique =
  | 'demande_silence'
  | 'levee_silence'
  | 'demande_serieux'
  | 'demande_humour'
  | 'demande_compagnie'
  | 'verification_presence'
  | 'memoire_enregistrer'
  | 'memoire_corriger'
  | 'memoire_effacer'
  | 'memoire_consulter'
  | 'demande_evaluation'
  | 'refus_ou_echec_externe'
  | 'annulation_evenement'
  | 'attente_sans_reponse'
  | 'victoire_ou_resolution'
  | 'cloture_generique'
  | 'difficulte_creative'
  | 'doute_peur_trac'
  | 'demande_avis'
  | 'acces_public_chateau'
  | 'acces_porte_interdite'
  | 'compliment_taquinerie'
  | 'question_depart'
  | 'sommeil_dark_kami'
  | 'pause_calme'
  | 'rangement_action_utile'
  | 'reference_ambigue'
  | 'quotidien_ou_travail';

export type PolariteClause = 'clause_resolue' | 'clause_probleme' | 'clause_neutre';

interface ModeleLineaireJson {
  labels: string[];
  dim: number;
  mu: number[];
  W: number[][];
  b: number[];
}

interface PoidsClassifieurJson {
  version: number;
  encodeur: string;
  licence_encodeur: string;
  dtype: string;
  prefixe_requete: string;
  dim: number;
  tete_intention: ModeleLineaireJson;
  tete_polarite_clause: ModeleLineaireJson;
}

const POIDS = poidsBruts as unknown as PoidsClassifieurJson;

export interface AnalyseClauseSemantique {
  texte: string;
  polarite: PolariteClause;
  confiance: number;
}

export interface AnalyseSemantique {
  intention: IntentionSemantique;
  confiance: number;
  marge: number;
  top3: Array<{ intention: IntentionSemantique; prob: number }>;
  humeurSuggeree: HumeurCerveau;
  polariteMessage: { polarite: PolariteClause; confiance: number };
  clauses: AnalyseClauseSemantique[];
  latenceMs: number;
}

export interface OptionsClassifieurSemantique {
  cacheDir?: string;
  allowRemoteModels?: boolean;
}

const HUMEUR_PAR_INTENTION: Readonly<Record<IntentionSemantique, HumeurCerveau>> = {
  demande_silence: 'repos',
  levee_silence: 'clin',
  demande_serieux: 'repos',
  demande_humour: 'clin',
  demande_compagnie: 'clin',
  verification_presence: 'repos',
  memoire_enregistrer: 'clin',
  memoire_corriger: 'clin',
  memoire_effacer: 'clin',
  memoire_consulter: 'clin',
  demande_evaluation: 'jauge',
  refus_ou_echec_externe: 'desolee',
  annulation_evenement: 'desolee',
  attente_sans_reponse: 'desolee',
  victoire_ou_resolution: 'contente',
  cloture_generique: 'contente',
  difficulte_creative: 'jauge',
  doute_peur_trac: 'douce',
  demande_avis: 'jauge',
  acces_public_chateau: 'porte',
  acces_porte_interdite: 'porte',
  compliment_taquinerie: 'rose',
  question_depart: 'douce',
  sommeil_dark_kami: 'dort',
  pause_calme: 'repos',
  rangement_action_utile: 'clin',
  reference_ambigue: 'pense',
  quotidien_ou_travail: 'repos',
};

let singletonPipeline: Promise<FeatureExtractionPipeline> | null = null;
let singletonCle: string | null = null;

function obtenirPipeline(options: OptionsClassifieurSemantique = {}): Promise<FeatureExtractionPipeline> {
  const cacheDir = options.cacheDir ?? 'D:/KAMI/hf-cache';
  const allowRemote = options.allowRemoteModels ?? false;
  const cle = `${cacheDir}|${allowRemote}`;

  if (!singletonPipeline || singletonCle !== cle) {
    if (typeof process !== 'undefined' && process.versions?.node) {
      env.cacheDir = cacheDir;
    }
    env.allowRemoteModels = allowRemote;
    singletonCle = cle;
    const creerPipeline = pipeline as unknown as (
      task: string,
      model: string,
      opts: Record<string, unknown>,
    ) => Promise<FeatureExtractionPipeline>;
    singletonPipeline = creerPipeline('feature-extraction', POIDS.encodeur, { dtype: 'q8' });
  }
  return singletonPipeline;
}

export async function libererClassifieurSemantique(): Promise<void> {
  if (singletonPipeline) {
    const ext = await singletonPipeline;
    await ext.dispose();
    singletonPipeline = null;
    singletonCle = null;
  }
}

function centrerEtNormer(x: Float32Array, mu: readonly number[]): Float32Array {
  const out = new Float32Array(x.length);
  let norm = 0;
  for (let d = 0; d < x.length; d++) {
    const v = x[d]! - mu[d]!;
    out[d] = v;
    norm += v * v;
  }
  norm = Math.sqrt(norm) || 1;
  for (let d = 0; d < x.length; d++) out[d]! /= norm;
  return out;
}

function predireTete(
  tete: ModeleLineaireJson,
  xBrut: Float32Array,
): { scores: Array<{ label: string; prob: number }> } {
  const x = centrerEtNormer(xBrut, tete.mu);
  const K = tete.labels.length;
  const logits = new Float64Array(K);
  let max = -Infinity;
  for (let k = 0; k < K; k++) {
    const wk = tete.W[k]!;
    let dot = tete.b[k]!;
    for (let d = 0; d < tete.dim; d++) dot += wk[d]! * x[d]!;
    logits[k] = dot;
    if (dot > max) max = dot;
  }
  let sum = 0;
  const exps = new Float64Array(K);
  for (let k = 0; k < K; k++) {
    const e = Math.exp(logits[k]! - max);
    exps[k] = e;
    sum += e;
  }
  const scores = tete.labels
    .map((label, k) => ({ label, prob: exps[k]! / sum }))
    .sort((a, b) => b.prob - a.prob);
  return { scores };
}

function decouperClauses(message: string): string[] {
  return message
    .split(/[.!?;\n]+|,\s*(?=(?:c['’]est\b|mais\b|et\b|il\s+reste\b|alors\s+que\b|finalement\b|en\s+fait\b))/iu)
    .map(c => c.trim())
    .filter(c => c.length >= 6);
}

/**
 * Classifie un message libre en français localement (0 CU, ~7 ms sur CPU, 100 % hors-ligne).
 * Produit l'intention sémantique, la confiance calibrée, la marge, le top-3 et la polarité par clause.
 */
export async function analyserMessageSemantique(
  message: string,
  options: OptionsClassifieurSemantique = {},
): Promise<AnalyseSemantique> {
  const t0 = performance.now();
  const ext = await obtenirPipeline(options);

  const enc = async (txt: string): Promise<Float32Array> => {
    const out = await ext(`${POIDS.prefixe_requete}${txt}`, { pooling: 'mean', normalize: true });
    return Float32Array.from(out.data as Float32Array);
  };

  const vecMsg = await enc(message.trim());
  const resInt = predireTete(POIDS.tete_intention, vecMsg);
  const resPolMsg = predireTete(POIDS.tete_polarite_clause, vecMsg);
  const top1 = resInt.scores[0]!;
  const top2 = resInt.scores[1] ?? { label: 'quotidien_ou_travail', prob: 0 };
  const intention = top1.label as IntentionSemantique;

  // Analyse propositionnelle sémantique dès que le message comporte >= 2 propositions
  const clausesBrutes = decouperClauses(message);
  const clauses: AnalyseClauseSemantique[] = [];
  if (clausesBrutes.length >= 2) {
    for (const c of clausesBrutes) {
      const vc = await enc(c);
      const rc = predireTete(POIDS.tete_polarite_clause, vc);
      clauses.push({
        texte: c,
        polarite: rc.scores[0]!.label as PolariteClause,
        confiance: rc.scores[0]!.prob,
      });
    }
  }

  return {
    intention,
    confiance: top1.prob,
    marge: top1.prob - top2.prob,
    top3: resInt.scores.slice(0, 3).map(s => ({
      intention: s.label as IntentionSemantique,
      prob: Number(s.prob.toFixed(4)),
    })),
    humeurSuggeree: HUMEUR_PAR_INTENTION[intention] ?? 'pense',
    polariteMessage: {
      polarite: resPolMsg.scores[0]!.label as PolariteClause,
      confiance: resPolMsg.scores[0]!.prob,
    },
    clauses,
    latenceMs: Number((performance.now() - t0).toFixed(1)),
  };
}
