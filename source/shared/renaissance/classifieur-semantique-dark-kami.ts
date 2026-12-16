import { completerE5 } from './indices-francais-dark-kami';
/** E5 q8 local. Trois têtes calibrées indépendamment. Aucune prédiction
 * ne constitue un consentement, un fait vérifié ou un droit d’accès. */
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

const POIDS = poidsBruts;
type ModeleLineaireJson = typeof POIDS.tete_intention;

export interface AnalyseClauseSemantique {
  texte: string;
  polarite: PolariteClause;
  fiable: boolean;
  confiance: number;
}

export interface AnalyseSemantique {
  intention: IntentionSemantique;
  fiable: boolean;
  confiance: number;
  marge: number;
  top3: Array<{ intention: IntentionSemantique; prob: number }>;
  humeurSuggeree: HumeurCerveau;
  humeurFiable: boolean;
  polariteMessage: { fiable: boolean; polarite: PolariteClause; confiance: number };
  clauses: AnalyseClauseSemantique[];
  latenceMs: number;
}

export interface OptionsClassifieurSemantique {
  cacheDir?: string;
}

let singletonPipeline: Promise<FeatureExtractionPipeline> | null = null;
let singletonCle: string | null = null;

function obtenirPipeline(options: OptionsClassifieurSemantique = {}): Promise<FeatureExtractionPipeline> {
  const node = typeof process !== 'undefined' && !!process.versions?.node;
  const cle = node
    ? (options.cacheDir ??
      process.env.KAMI_HF_CACHE ??
      process.getBuiltinModule('path').resolve(import.meta.dirname, '../../../../hf-cache'))
    : '/modeles/';
  if (!singletonPipeline || singletonCle !== cle) {
    if (singletonPipeline) throw new Error('Libérer le moteur avant de changer de cache.');
    env.allowRemoteModels = false;
    env.allowLocalModels = true;
    if (node) env.cacheDir = cle;
    else {
      env.localModelPath = cle;
      // Le banc hors ligne fournit lui-même les ressources versionnées.
      // Aucun second cache capable de masquer un modèle absent ou périmé.
      env.useBrowserCache = false;
      if (env.backends.onnx.wasm) {
        env.backends.onnx.wasm.wasmPaths = new URL(cle + 'wasm/', globalThis.location.href).href;
        env.backends.onnx.wasm.numThreads = 1;
      }
    }
    singletonCle = cle;
    const creerPipeline = pipeline as unknown as (
      task: string,
      model: string,
      opts: Record<string, unknown>,
    ) => Promise<FeatureExtractionPipeline>;
    singletonPipeline = creerPipeline('feature-extraction', POIDS.encodeur, {
      dtype: 'q8',
      local_files_only: true,
    }).catch((err) => {
      singletonPipeline = null;
      singletonCle = null;
      throw err;
    });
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

function predireTete(tete: ModeleLineaireJson, xBrut: Float32Array) {
  const x = centrerEtNormer(xBrut, tete.mu);
  const K = tete.labels.length;
  const logits = new Float64Array(K);
  let max = -Infinity;
  for (let k = 0; k < K; k++) {
    const wk = tete.W[k]!;
    let dot = tete.b[k]!;
    for (let d = 0; d < tete.dim; d++) dot += wk[d]! * x[d]!;
    dot /= tete.temperature;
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
  const scores = tete.labels.map((label, k) => ({ label, prob: exps[k]! / sum })).sort((a, b) => b.prob - a.prob);
  const premier = scores[0]!.prob;
  return { scores, fiable: premier >= tete.minProb && premier >= tete.minRatio * (scores[1]?.prob ?? 0) };
}

// La confiance est celle de la famille. Le plus proche centroïde ne fait
// que proposer une nuance et ne peut déclencher une écriture dans le carnet.
function nuancer(groupe: string, vecteur: Float32Array): IntentionSemantique {
  const mu = POIDS.tete_intention.mu;
  const x = centrerEtNormer(vecteur, mu);
  let max = -Infinity,
    choix = groupe;
  for (const candidat of POIDS.groupesFins) {
    if (candidat.groupe !== groupe) continue;
    const c = centrerEtNormer(Float32Array.from(candidat.centre), mu);
    const produit = c.reduce((acc, v, i) => acc + v * x[i]!, 0);
    if (produit > max) {
      max = produit;
      choix = candidat.label;
    }
  }
  return choix as IntentionSemantique;
}

function decouperClauses(message: string): string[] {
  return message
    .split(/[.!?;\n]+|,\s*(?=(?:c['’]est\b|mais\b|et\b|il\s+reste\b|alors\s+que\b|finalement\b|en\s+fait\b))/iu)
    .map((c) => c.trim())
    .filter((c) => c.length >= 6);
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

  const brut = await enc(message.trim());
  const vecMsg = completerE5(brut, message);
  const resInt = predireTete(POIDS.tete_intention, vecMsg);
  const resPolMsg = predireTete(POIDS.tete_polarite_clause, brut);
  const top1 = resInt.scores[0]!;
  const top2 = resInt.scores[1] ?? { label: 'quotidien_ou_travail', prob: 0 };
  const intention = nuancer(top1.label, vecMsg);
  const humeur = predireTete(POIDS.tete_humeur, vecMsg);

  // Analyse propositionnelle sémantique dès que le message comporte >= 2 propositions
  const clausesBrutes = decouperClauses(message).slice(-6);
  const clauses: AnalyseClauseSemantique[] = [];
  if (clausesBrutes.length >= 2) {
    for (const c of clausesBrutes) {
      const vc = await enc(c);
      const rc = predireTete(POIDS.tete_polarite_clause, vc);
      clauses.push({
        texte: c,
        fiable: rc.fiable,
        polarite: rc.scores[0]!.label as PolariteClause,
        confiance: rc.scores[0]!.prob,
      });
    }
  }

  return {
    intention,
    fiable: resInt.fiable,
    confiance: top1.prob,
    marge: top1.prob - top2.prob,
    top3: resInt.scores.slice(0, 3).map((s) => ({
      intention: nuancer(s.label, vecMsg),
      prob: Number(s.prob.toFixed(4)),
    })),
    humeurSuggeree: humeur.scores[0]!.label as HumeurCerveau,
    humeurFiable: humeur.fiable,
    polariteMessage: {
      fiable: resPolMsg.fiable,
      polarite: resPolMsg.scores[0]!.label as PolariteClause,
      confiance: resPolMsg.scores[0]!.prob,
    },
    clauses,
    latenceMs: Number((performance.now() - t0).toFixed(1)),
  };
}
