/**
 * Moteur d'inférence locale navigateur pour Dark Kami (100 % local, zéro API payante,
 * zéro sortie réseau vers Hugging Face ou CDN tiers).
 *
 * - Import dynamique uniquement (`@huggingface/transformers`) : 0 octet ajouté au bundle initial.
 * - Charge strictement `manifest.json` puis `onnx/model_q4f16.onnx` + `onnx/model_q4f16.onnx_data`
 *   (`dtype: 'q4f16'`, `use_external_data_format: true`).
 * - Vérifie que `manifest.noyau_sha256 === hashNoyauBase()` avant de charger les poids.
 * - Secours JAMAIS silencieux : tout échec (manifest absent, SHA divergent, WASM absent, OOM,
 *   sortie hors format `[humeur:…]`) remonte une `raison` explicite affichée dans la scène.
 */

import type { HumeurCerveau } from '../../../shared/renaissance/cerveau-kami';
import {
  construireNoyau,
  hashNoyauBase,
  parserSortieDarkKami,
} from '../../../shared/renaissance/noyau-dark-kami';

export interface ManifestModeleDarkKami {
  schema_version: number;
  model_id: string;
  base_model: string;
  dtype: 'q4f16';
  training_mode: 'smoke-cpu' | 'colab-full' | string;
  training_steps?: number | null;
  training_loss?: number | null;
  adapter_sha256?: string;
  noyau_version: string;
  noyau_sha256: string;
  onnx_file: string;
  external_data_file: string;
  use_external_data_format: boolean;
  onnx_bytes: number;
  external_data_bytes: number;
  tokenizer_config_bytes?: number;
  total_bytes: number;
  total_mib: number;
  onnx_sha256?: string;
  external_data_sha256?: string;
}

export type StatutMoteurDark =
  | 'inactif'
  | 'chargement'
  | 'pret'
  | 'repli';

export interface EtatMoteurDark {
  statut: StatutMoteurDark;
  raison: string;
  modeleCharge: boolean;
  peripherique: 'webgpu' | 'wasm' | null;
  manifest: ManifestModeleDarkKami | null;
  tempsChargementMs: number | null;
  dernierPremierMotMs: number | null;
  derniereDureeMs: number | null;
}

export interface TourHistoriqueDark {
  role: 'user' | 'assistant';
  content: string;
}

export interface OptionsGenerationDarkLocale {
  question: string;
  historique?: readonly TourHistoriqueDark[];
  resumeSession?: string;
  contexteMemoire?: string;
  maxNewTokens?: number;
  baseUrl?: string;
  wasmBaseUrl?: string;
  onStatut?: (etat: EtatMoteurDark) => void;
  onToken?: (textePartiel: string, premierMotMs: number) => void;
}

export type ResultatGenerationDarkLocale =
  | {
      ok: true;
      source: 'onnx-local';
      humeur: HumeurCerveau;
      texte: string;
      brut: string;
      premierMotMs: number;
      dureeTotaleMs: number;
      tempsChargementMs: number;
      peripherique: 'webgpu' | 'wasm';
      manifest: ManifestModeleDarkKami;
    }
  | {
      ok: false;
      source: 'repli-deterministe';
      raison: string;
      modeleCharge: boolean;
      brut?: string;
      premierMotMs?: number;
      dureeTotaleMs?: number;
      tempsChargementMs?: number;
      manifest?: ManifestModeleDarkKami | null;
    };

interface RuntimeCharge {
  // Types internes dynamiques du module `@huggingface/transformers` (chargé paresseusement)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tokenizer: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TextStreamer: any;
  manifest: ManifestModeleDarkKami;
  peripherique: 'webgpu' | 'wasm';
  tempsChargementMs: number;
  baseUrl: string;
}

let runtimeCache: RuntimeCharge | null = null;
let promesseChargement: Promise<RuntimeCharge> | null = null;

let etatCourant: EtatMoteurDark = {
  statut: 'inactif',
  raison: 'Prêt à démarrer au premier message libre.',
  modeleCharge: false,
  peripherique: null,
  manifest: null,
  tempsChargementMs: null,
  dernierPremierMotMs: null,
  derniereDureeMs: null,
};

function majEtat(partiel: Partial<EtatMoteurDark>, onStatut?: (e: EtatMoteurDark) => void): EtatMoteurDark {
  etatCourant = { ...etatCourant, ...partiel };
  onStatut?.(etatCourant);
  return etatCourant;
}

export function etatMoteurDarkKami(): EtatMoteurDark {
  return { ...etatCourant };
}

export function reinitialiserMoteurDarkKami(): void {
  runtimeCache = null;
  promesseChargement = null;
  etatCourant = {
    statut: 'inactif',
    raison: 'Prêt à démarrer au premier message libre.',
    modeleCharge: false,
    peripherique: null,
    manifest: null,
    tempsChargementMs: null,
    dernierPremierMotMs: null,
    derniereDureeMs: null,
  };
}

function resoudreUrlLocale(cheminRelatif: string): string {
  if (/^https?:\/\//i.test(cheminRelatif)) {
    return cheminRelatif.endsWith('/') ? cheminRelatif : `${cheminRelatif}/`;
  }
  const baseHref =
    typeof window !== 'undefined' && window.location?.href
      ? window.location.href
      : 'http://127.0.0.1/';
  const resolu = new URL(cheminRelatif, baseHref).href;
  return resolu.endsWith('/') ? resolu : `${resolu}/`;
}

function defaultModelBaseUrl(): string {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  const normalise = base.endsWith('/') ? base : `${base}/`;
  return resoudreUrlLocale(`${normalise}modeles/dark-kami-q4f16/`);
}

function defaultWasmBaseUrl(): string {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  const normalise = base.endsWith('/') ? base : `${base}/`;
  return resoudreUrlLocale(`${normalise}ort-wasm/`);
}

async function verifierFichierBinairePresent(url: string, etiquette: string): Promise<void> {
  let rep: Response;
  try {
    rep = await fetch(url, { method: 'HEAD', cache: 'no-store' });
  } catch {
    throw new Error(`Fichier ${etiquette} inaccessible (${url}).`);
  }
  if (!rep.ok) {
    throw new Error(`Fichier ${etiquette} absent (HTTP ${rep.status}).`);
  }
  const ct = (rep.headers.get('content-type') ?? '').toLowerCase();
  // Évite les faux positifs 200 OK de repli SPA HTML sur un serveur statique
  if (ct.includes('text/html')) {
    throw new Error(`Fichier ${etiquette} absent (le serveur a renvoyé une page HTML de repli).`);
  }
}

export async function verifierManifestLocal(baseUrlOverride?: string): Promise<ManifestModeleDarkKami> {
  const baseUrl = baseUrlOverride ? resoudreUrlLocale(baseUrlOverride) : defaultModelBaseUrl();
  const manifestUrl = `${baseUrl}manifest.json`;

  let rep: Response;
  try {
    rep = await fetch(manifestUrl, { cache: 'no-store' });
  } catch {
    throw new Error('Modèle local indisponible (manifest.json inaccessible).');
  }
  if (!rep.ok) {
    throw new Error(`Modèle local non installé sur cet appareil (manifest.json HTTP ${rep.status}).`);
  }
  const ct = (rep.headers.get('content-type') ?? '').toLowerCase();
  if (ct.includes('text/html')) {
    throw new Error('Modèle local non installé sur cet appareil (manifest.json absent).');
  }

  let manifest: ManifestModeleDarkKami;
  try {
    manifest = (await rep.json()) as ManifestModeleDarkKami;
  } catch {
    throw new Error('manifest.json du modèle local illisible (JSON invalide).');
  }

  if (manifest.onnx_file !== 'onnx/model_q4f16.onnx' || manifest.external_data_file !== 'onnx/model_q4f16.onnx_data') {
    throw new Error(
      `Format ONNX inattendu dans manifest.json (${manifest.onnx_file} / ${manifest.external_data_file}).`,
    );
  }
  if (manifest.use_external_data_format !== true) {
    throw new Error('manifest.json doit déclarer use_external_data_format: true.');
  }

  const shaAttendu = hashNoyauBase();
  if (manifest.noyau_sha256 !== shaAttendu) {
    throw new Error(
      `Noyau canonique divergent (modèle ${manifest.noyau_sha256?.slice(0, 10) ?? 'inconnu'} ≠ code ${shaAttendu.slice(0, 10)}).`,
    );
  }

  await verifierFichierBinairePresent(`${baseUrl}${manifest.onnx_file}`, manifest.onnx_file);
  await verifierFichierBinairePresent(`${baseUrl}${manifest.external_data_file}`, manifest.external_data_file);

  return manifest;
}

async function detecterWebGpu(): Promise<boolean> {
  try {
    const nav = typeof navigator !== 'undefined'
      ? (navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<unknown> } })
      : null;
    if (!nav?.gpu?.requestAdapter) return false;
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function chargerRuntimeLocal(
  baseUrlOverride?: string,
  wasmBaseUrlOverride?: string,
  onStatut?: (e: EtatMoteurDark) => void,
): Promise<RuntimeCharge> {
  const baseUrl = baseUrlOverride ? resoudreUrlLocale(baseUrlOverride) : defaultModelBaseUrl();
  if (runtimeCache && runtimeCache.baseUrl === baseUrl) {
    return runtimeCache;
  }
  if (promesseChargement) {
    return promesseChargement;
  }

  promesseChargement = (async () => {
    const t0 = performance.now();
    majEtat(
      {
        statut: 'chargement',
        raison: 'Vérification du modèle ONNX q4f16 local…',
      },
      onStatut,
    );

    const manifest = await verifierManifestLocal(baseUrl);
    const wasmBaseUrl = wasmBaseUrlOverride ? resoudreUrlLocale(wasmBaseUrlOverride) : defaultWasmBaseUrl();
    await verifierFichierBinairePresent(
      `${wasmBaseUrl}ort-wasm-simd-threaded.jsep.wasm`,
      'ort-wasm-simd-threaded.jsep.wasm',
    );

    majEtat(
      {
        statut: 'chargement',
        manifest,
        raison: `Chargement local Dark Kami q4f16 (${manifest.total_mib} Mio)…`,
      },
      onStatut,
    );

    const parsedModelUrl = new URL(baseUrl);
    const segments = parsedModelUrl.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
    const modelId = segments.pop() ?? 'dark-kami-q4f16';
    const localModelRoot = `/${segments.join('/')}${segments.length > 0 ? '/' : ''}`;

    const tf = await import('@huggingface/transformers');
    tf.env.allowLocalModels = true;
    tf.env.allowRemoteModels = false;
    tf.env.useBrowserCache = false;
    tf.env.localModelPath = localModelRoot;
    if (tf.env.backends?.onnx?.wasm) {
      tf.env.backends.onnx.wasm.wasmPaths = wasmBaseUrl;
      tf.env.backends.onnx.wasm.numThreads =
        typeof globalThis !== 'undefined' && globalThis.crossOriginIsolated ? 2 : 1;
    }

    const webgpuDispo = await detecterWebGpu();
    const peripherique: 'webgpu' | 'wasm' = webgpuDispo ? 'webgpu' : 'wasm';

    const tokenizer = await tf.AutoTokenizer.from_pretrained(modelId, {
      local_files_only: true,
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let model: any;
    let deviceEffectif: 'webgpu' | 'wasm' = peripherique;
    const loadOpts = (device: 'webgpu' | 'wasm') => ({
      local_files_only: true,
      dtype: 'q4f16' as const,
      device,
      use_external_data_format: true,
    });

    try {
      model = await tf.AutoModelForCausalLM.from_pretrained(modelId, loadOpts(deviceEffectif));
    } catch (errWebGpu) {
      if (deviceEffectif === 'webgpu') {
        deviceEffectif = 'wasm';
        model = await tf.AutoModelForCausalLM.from_pretrained(modelId, loadOpts('wasm'));
      } else {
        throw errWebGpu;
      }
    }

    const tempsChargementMs = Math.round(performance.now() - t0);
    const charge: RuntimeCharge = {
      tokenizer,
      model,
      TextStreamer: tf.TextStreamer,
      manifest,
      peripherique: deviceEffectif,
      tempsChargementMs,
      baseUrl,
    };
    runtimeCache = charge;
    majEtat(
      {
        statut: 'pret',
        modeleCharge: true,
        peripherique: deviceEffectif,
        manifest,
        tempsChargementMs,
        raison: `Modèle local ONNX q4f16 chargé (${manifest.total_mib} Mio · ${deviceEffectif} · ${tempsChargementMs} ms).`,
      },
      onStatut,
    );
    return charge;
  })().finally(() => {
    promesseChargement = null;
  });

  return promesseChargement;
}

export async function prechargerDarkKamiLocal(
  options?: { baseUrl?: string; wasmBaseUrl?: string; onStatut?: (e: EtatMoteurDark) => void },
): Promise<EtatMoteurDark> {
  try {
    await chargerRuntimeLocal(options?.baseUrl, options?.wasmBaseUrl, options?.onStatut);
    return etatMoteurDarkKami();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return majEtat(
      {
        statut: 'repli',
        modeleCharge: false,
        raison: msg,
      },
      options?.onStatut,
    );
  }
}

export async function genererReponseLocaleDarkKami(
  options: OptionsGenerationDarkLocale,
): Promise<ResultatGenerationDarkLocale> {
  let runtime: RuntimeCharge;
  try {
    runtime = await chargerRuntimeLocal(options.baseUrl, options.wasmBaseUrl, options.onStatut);
  } catch (err) {
    const raison = err instanceof Error ? err.message : String(err);
    majEtat(
      {
        statut: 'repli',
        modeleCharge: false,
        raison,
      },
      options.onStatut,
    );
    return {
      ok: false,
      source: 'repli-deterministe',
      raison,
      modeleCharge: false,
      manifest: etatCourant.manifest,
    };
  }

  const tGen0 = performance.now();
  let premierMotMs: number | null = null;
  let textePartiel = '';

  try {
    const noyau = construireNoyau({
      resumeSession: options.resumeSession,
      contexteMemoire: options.contexteMemoire,
    });
    const histoBorne = (options.historique ?? []).slice(-6);
    const messages = [
      { role: 'system', content: noyau },
      ...histoBorne,
      { role: 'user', content: options.question.trim() },
    ];

    const inputs = runtime.tokenizer.apply_chat_template(messages, {
      add_generation_prompt: true,
      return_dict: true,
    });

    const streamer = new runtime.TextStreamer(runtime.tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (morceau: string) => {
        if (!morceau) return;
        textePartiel += morceau;
        if (premierMotMs === null && textePartiel.trim().length > 0) {
          premierMotMs = Math.round(performance.now() - tGen0);
        }
        options.onToken?.(textePartiel, premierMotMs ?? Math.round(performance.now() - tGen0));
      },
    });

    const output = await runtime.model.generate({
      ...inputs,
      max_new_tokens: options.maxNewTokens ?? 36,
      do_sample: false,
      repetition_penalty: 1.12,
      streamer,
    });

    const dureeTotaleMs = Math.round(performance.now() - tGen0);
    const promptLen = inputs.input_ids?.dims?.[1] ?? 0;
    const decodedList = runtime.tokenizer.batch_decode(
      output.slice(null, [promptLen, null]),
      { skip_special_tokens: true },
    ) as string[];
    const brut = (decodedList[0] ?? textePartiel).trim();
    const ttft = premierMotMs ?? dureeTotaleMs;

    majEtat(
      {
        dernierPremierMotMs: ttft,
        derniereDureeMs: dureeTotaleMs,
      },
      options.onStatut,
    );

    const parse = parserSortieDarkKami(brut);
    if (!parse.baliseValide || parse.texte.length < 2) {
      const raison =
        runtime.manifest.training_mode === 'smoke-cpu'
          ? `Modèle local ONNX q4f16 chargé (1er mot ${ttft} ms, poids smoke-cpu non convergés) : sortie hors format [humeur:…] — repli déterministe affiché.`
          : `Modèle local ONNX q4f16 chargé (1er mot ${ttft} ms) : sortie hors format canonique [humeur:…] — repli déterministe affiché.`;
      majEtat(
        {
          statut: 'repli',
          modeleCharge: true,
          raison,
        },
        options.onStatut,
      );
      return {
        ok: false,
        source: 'repli-deterministe',
        raison,
        modeleCharge: true,
        brut,
        premierMotMs: ttft,
        dureeTotaleMs,
        tempsChargementMs: runtime.tempsChargementMs,
        manifest: runtime.manifest,
      };
    }

    majEtat(
      {
        statut: 'pret',
        modeleCharge: true,
        raison: `Modèle local ONNX q4f16 (${runtime.peripherique}) · 1er mot ${ttft} ms · total ${dureeTotaleMs} ms.`,
      },
      options.onStatut,
    );

    return {
      ok: true,
      source: 'onnx-local',
      humeur: parse.humeur,
      texte: parse.texte,
      brut,
      premierMotMs: ttft,
      dureeTotaleMs,
      tempsChargementMs: runtime.tempsChargementMs,
      peripherique: runtime.peripherique,
      manifest: runtime.manifest,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const raison = `Échec génération ONNX locale (${msg}) — repli déterministe actif.`;
    majEtat(
      {
        statut: 'repli',
        modeleCharge: Boolean(runtimeCache),
        raison,
      },
      options.onStatut,
    );
    return {
      ok: false,
      source: 'repli-deterministe',
      raison,
      modeleCharge: Boolean(runtimeCache),
      manifest: runtime.manifest,
    };
  }
}
