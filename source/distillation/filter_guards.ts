/**
 * Garde-fous exécutables d'intégrité des splits `train.jsonl` / `val.jsonl` (Chantier B) :
 * - 0 chevauchement de `conversation_id` entre train et val ;
 * - 0,00 % de doublon textuel assistant (exact ou normalisé, avec ou sans balise [humeur:…]) entre val et train ;
 * - Plafond dur `max_occurrences_reponse_train` (2) sur chaque réponse assistant dans `train`.
 *
 * Peut être appelé en module (par `filter.ts` et les tests Vitest) ou en CLI autonome :
 *   npx tsx distillation/filter_guards.ts --train distillation/out/train.jsonl --val distillation/out/val.jsonl --max-occ 2
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parserSortieDarkKami } from '../shared/renaissance/noyau-dark-kami';

export interface MessageSplit {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ConversationSplit {
  conversation_id: string;
  source: string;
  messages: MessageSplit[];
}

export interface ResultatIntegriteSplits {
  ok: boolean;
  chevauchement_conversation_id: number;
  doublons_textuels_val_train_exacts: number;
  doublons_textuels_val_train_normalises: number;
  exemples_doublons_val_train: string[];
  max_occurrences_reponse_train: number;
  reponses_train_hors_plafond: Array<{ reponse: string; occurrences: number }>;
}

export function normaliserTexteAssistant(s: string): string {
  const parsed = parserSortieDarkKami(s);
  const corps = parsed.baliseValide ? parsed.texte : s;
  return corps
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function verifierIntegriteSplits(
  trainConvs: readonly ConversationSplit[],
  valConvs: readonly ConversationSplit[],
  maxOccurrencesTrain = 2,
): ResultatIntegriteSplits {
  const trainIds = new Set(trainConvs.map(c => c.conversation_id));
  let overlapIds = 0;
  for (const c of valConvs) {
    if (trainIds.has(c.conversation_id)) overlapIds++;
  }

  const trainExact = new Set<string>();
  const trainNorm = new Map<string, { exemple: string; count: number }>();

  for (const c of trainConvs) {
    for (const m of c.messages) {
      if (m.role !== 'assistant') continue;
      trainExact.add(m.content);
      const cle = normaliserTexteAssistant(m.content);
      const cur = trainNorm.get(cle);
      if (cur) cur.count++;
      else trainNorm.set(cle, { exemple: m.content, count: 1 });
    }
  }

  let doublonsExacts = 0;
  let doublonsNorm = 0;
  const exemplesDoublons: string[] = [];

  for (const c of valConvs) {
    for (const m of c.messages) {
      if (m.role !== 'assistant') continue;
      if (trainExact.has(m.content)) doublonsExacts++;
      const cle = normaliserTexteAssistant(m.content);
      if (trainNorm.has(cle)) {
        doublonsNorm++;
        if (exemplesDoublons.length < 5) exemplesDoublons.push(m.content);
      }
    }
  }

  let maxOcc = 0;
  const horsPlafond: Array<{ reponse: string; occurrences: number }> = [];
  for (const { exemple, count } of trainNorm.values()) {
    if (count > maxOcc) maxOcc = count;
    if (count > maxOccurrencesTrain) {
      horsPlafond.push({ reponse: exemple, occurrences: count });
    }
  }

  const ok = overlapIds === 0 && doublonsExacts === 0 && doublonsNorm === 0 && horsPlafond.length === 0;
  return {
    ok,
    chevauchement_conversation_id: overlapIds,
    doublons_textuels_val_train_exacts: doublonsExacts,
    doublons_textuels_val_train_normalises: doublonsNorm,
    exemples_doublons_val_train: exemplesDoublons,
    max_occurrences_reponse_train: maxOcc,
    reponses_train_hors_plafond: horsPlafond.slice(0, 10),
  };
}

export function exigerIntegriteSplits(
  trainConvs: readonly ConversationSplit[],
  valConvs: readonly ConversationSplit[],
  maxOccurrencesTrain = 2,
): ResultatIntegriteSplits {
  const res = verifierIntegriteSplits(trainConvs, valConvs, maxOccurrencesTrain);
  if (!res.ok) {
    const raisons: string[] = [];
    if (res.chevauchement_conversation_id > 0) {
      raisons.push(`conversation_id communs=${res.chevauchement_conversation_id}`);
    }
    if (res.doublons_textuels_val_train_normalises > 0 || res.doublons_textuels_val_train_exacts > 0) {
      raisons.push(
        `doublons textuels assistant val/train (exacts=${res.doublons_textuels_val_train_exacts}, normalises=${res.doublons_textuels_val_train_normalises})`,
      );
    }
    if (res.reponses_train_hors_plafond.length > 0) {
      raisons.push(
        `plafond train depasse (max=${res.max_occurrences_reponse_train} > ${maxOccurrencesTrain}, nb_reponses=${res.reponses_train_hors_plafond.length})`,
      );
    }
    throw new Error(`GARDE-FOU INTEGRITE SPLITS ECHOUE : ${raisons.join(' ; ')}`);
  }
  return res;
}

function lireJsonl(p: string): ConversationSplit[] {
  return fs
    .readFileSync(p, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l) as ConversationSplit);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = new Map<string, string>();
  for (let i = 2; i < process.argv.length; i += 2) {
    const k = process.argv[i];
    const v = process.argv[i + 1];
    if (k?.startsWith('--') && v !== undefined) args.set(k.slice(2), v);
  }
  const trainPath = path.resolve(process.cwd(), args.get('train') ?? 'distillation/out/train.jsonl');
  const valPath = path.resolve(process.cwd(), args.get('val') ?? 'distillation/out/val.jsonl');
  const maxOcc = Number(args.get('max-occ') ?? '2');

  try {
    const res = exigerIntegriteSplits(lireJsonl(trainPath), lireJsonl(valPath), maxOcc);
    console.log(JSON.stringify(res, null, 2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
