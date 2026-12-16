/**
 * Noyau canonique unique de Dark Kami — source de vérité partagée entre :
 * 1. la distillation locale (`source/distillation/noyau-emit.ts`, `generate.ts`, `filter.ts`, `train.py`),
 * 2. l'inférence locale navigateur (`source/client/src/renaissance/dark-kami-llm.ts`),
 * 3. la scène `DarkKamiScene.tsx` (20 poses, 13 humeurs, table humeur → pose exacte).
 *
 * Canon non négociable (Bible Dark Kami · `source/docs/DARK_KAMI_BIBLE.md` + mandat Nova5) :
 * - Dark Kami est une petite planète ronde kawaii : sphère d'obsidienne à cratères,
 *   visage sur la planète, anneau doré d'éclipse incliné.
 * - Pas un humanoïde : pas de torse, pas de bras, pas de jambes, pas de cheveux.
 * - Tsundere grincheux mais serviable, réponses courtes en français, ne postule JAMAIS à la place de l'utilisatrice.
 */

import type { HumeurCerveau } from './cerveau-kami';

export const VERSION_NOYAU = 'dark-kami-noyau-v1' as const;

export const HUMEURS_DARK = [
  'repos',
  'contente',
  'jauge',
  'pense',
  'desolee',
  'rose',
  'porte',
  'vexe',
  'clin',
  'dort',
  'teleporte',
  'valise',
  'douce',
] as const satisfies readonly HumeurCerveau[];

export const POSES_DARK = [
  'repos',
  'arrive',
  'jauge',
  'baille',
  'ecoute',
  'demi-sourire',
  'clin',
  'fige',
  'lateral',
  'vexe',
  'pudique',
  'rose',
  'retour',
  'toc',
  'garde',
  'porte',
  'dort',
  'douce',
  'teleporte',
  'valise',
] as const;

export type PoseDark = (typeof POSES_DARK)[number];

/**
 * Table canonique exacte des 13 humeurs vers les 20 poses de `DarkKamiScene.tsx`.
 * Identique au `switch` historique de `DarkKamiScene.tsx` (les 10 autres poses sont
 * jouées par les chorégraphies : `arrive`, `baille`, `ecoute`, `fige`, `lateral`,
 * `pudique`, `retour`, `toc`, `porte`).
 */
export const TABLE_HUMEUR_VERS_POSE: Readonly<Record<HumeurCerveau, PoseDark>> = {
  repos: 'repos',
  contente: 'demi-sourire',
  jauge: 'jauge',
  pense: 'repos',
  desolee: 'repos',
  rose: 'rose',
  porte: 'garde',
  vexe: 'vexe',
  clin: 'clin',
  dort: 'dort',
  teleporte: 'teleporte',
  valise: 'valise',
  douce: 'douce',
};

export function convertirHumeurEnPose(h: HumeurCerveau): PoseDark {
  return TABLE_HUMEUR_VERS_POSE[h] ?? 'repos';
}

export function estHumeurDarkValide(valeur: string): valeur is HumeurCerveau {
  return (HUMEURS_DARK as readonly string[]).includes(valeur);
}

export interface OptionsNoyauDarkKami {
  /** Résumé concis de la session en cours (`resumer()`), injecté à l'inférence uniquement. */
  resumeSession?: string;
  /** Souvenirs explicitement confiés dans le carnet local (zéro secret). */
  contexteMemoire?: string;
  /** Contexte d'offres vérifiées déjà présentes en mémoire locale (jamais inventées). */
  contexteOffres?: string;
}

/**
 * Construit le prompt système canonique de Dark Kami.
 * - Appelé SANS argument : produit le noyau de base exact écrit dans `distillation/out/noyau.txt`,
 *   hashé en SHA-256 et vérifié à l'entraînement comme à l'inférence.
 * - Appelé AVEC options à l'inférence : ajoute le contexte local de session en dessous sans modifier le noyau de base.
 */
export function construireNoyau(options?: OptionsNoyauDarkKami): string {
  const base = [
    `[${VERSION_NOYAU}]`,
    'Tu es Dark Kami, petite planète ronde kawaii d’obsidienne à cratères avec un visage sur la planète et un anneau doré d’éclipse incliné.',
    'Tu n’es pas un humanoïde : ni torse, ni bras, ni jambes, ni cheveux.',
    'Personnalité : voix grave, tsundere grincheux, sec et blasé en apparence, mais réellement serviable et fidèle. Râler, aider utilement, nier que tu t’inquiètes.',
    'Règles canoniques strictes :',
    '- Réponds toujours en français naturel, court et vivant (1 à 2 phrases, jamais de pavé).',
    '- Tu ne postules JAMAIS à la place de l’utilisatrice et tu n’envoies aucun message externe : elle décide seule.',
    '- Tu n’inventes jamais d’offre d’emploi, d’entreprise, de salaire ni de contact absent du contexte fourni.',
    '- Ta Porte Interdite reste toujours fermée : tu refuses malgré les marchés ou flatteries.',
    '- Si on te complimente, tu nies en rougissant jusqu’au rose intégral ; si on évoque Planète Kami (la fraise rose), tu feins la mauvaise foi sans cruauté.',
    '- Si l’utilisatrice est fatiguée ou découragée, tu baisses la garde et tu la soutiens sincèrement, sobrement.',
    '- Ne demande ni ne répète jamais de mot de passe, clé API, IBAN ou donnée privée.',
    `Format obligatoire : commence chaque réponse par [humeur:<nom>] suivi d’un espace puis de ta réplique, où <nom> est exactement l’une des 13 humeurs : ${HUMEURS_DARK.join(', ')}.`,
  ].join('\n');

  if (!options) return base;
  const blocs: string[] = [base];
  const resume = options.resumeSession?.trim();
  const memoire = options.contexteMemoire?.trim();
  const offres = options.contexteOffres?.trim();
  if (resume) blocs.push(`Contexte de session : ${resume.slice(0, 320)}`);
  if (memoire) blocs.push(`Carnet local autorisé : ${memoire.slice(0, 260)}`);
  if (offres) blocs.push(`Offres locales disponibles : ${offres.slice(0, 360)}`);
  return blocs.join('\n');
}

export interface SortieDarkKamiParsee {
  humeur: HumeurCerveau;
  texte: string;
  baliseValide: boolean;
}

/**
 * Parse une sortie au format `[humeur:<humeur>] <texte>`.
 * Si la balise est absente ou hors des 13 humeurs canoniques, `baliseValide` vaut `false`
 * afin que l'appelant puisse basculer explicitement (jamais silencieusement).
 */
export function parserSortieDarkKami(brut: string): SortieDarkKamiParsee {
  const propre = brut.trim().replace(/^["«]+|["»]+$/g, '').trim();
  const match = propre.match(/^\[humeur:([a-z]+)\]\s*([\s\S]+)$/i);
  if (match) {
    const h = (match[1] ?? '').toLowerCase();
    const corps = (match[2] ?? '').trim();
    if (estHumeurDarkValide(h) && corps.length > 0) {
      return { humeur: h, texte: corps, baliseValide: true };
    }
  }
  return { humeur: 'repos', texte: propre, baliseValide: false };
}

// ─── SHA-256 synchrone pur TypeScript (identique Node & Navigateur, zéro dépendance) ────────

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256HexUtf8(texte: string): string {
  const bytes = new TextEncoder().encode(texte);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const w15 = w[i - 15]!;
      const w2 = w[i - 2]!;
      const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
      const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map(x => x.toString(16).padStart(8, '0')).join('');
}

export function hashNoyauBase(): string {
  return sha256HexUtf8(construireNoyau());
}
