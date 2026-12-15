/**
 * Filtre strict, audit anti-fuite Joanna/secrets, équilibrage des 13 humeurs et split
 * par conversation (`train.jsonl` / `val.jsonl`) cohérent avec `distillation/config.json`.
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/filter.ts
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { HumeurCerveau } from '../shared/renaissance/cerveau-kami';
import {
  construireNoyau,
  hashNoyauBase,
  HUMEURS_DARK,
  parserSortieDarkKami,
} from '../shared/renaissance/noyau-dark-kami';

const DISTILL_DIR = import.meta.dirname;
const OUT_DIR = path.join(DISTILL_DIR, 'out');
const CONFIG = JSON.parse(readFileSync(path.join(DISTILL_DIR, 'config.json'), 'utf8')) as {
  quotas: {
    min_par_humeur: number;
    max_par_humeur: number;
    min_tours_train: number;
    ratio_val: number;
    longueur_reponse_min: number;
    longueur_reponse_max: number;
  };
  entrainement: { seed: number };
};

interface MessageChat {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ConversationBrute {
  conversation_id: string;
  source: string;
  humeur_principale: HumeurCerveau;
  messages: MessageChat[];
}

// 1. Vérification stricte de cohérence config : plafond >= cible train (anti-bug Venice #1)
const plafondTheorique = HUMEURS_DARK.length * CONFIG.quotas.max_par_humeur;
if (plafondTheorique < CONFIG.quotas.min_tours_train) {
  throw new Error(
    `CONFIG INCOHERENTE : plafond (${HUMEURS_DARK.length} × ${CONFIG.quotas.max_par_humeur} = ${plafondTheorique}) ` +
      `< min_tours_train (${CONFIG.quotas.min_tours_train})`,
  );
}

// 2. Vérification stricte noyau.txt == construireNoyau() (SHA-256)
const noyauAttendu = construireNoyau();
const noyauDisque = readFileSync(path.join(OUT_DIR, 'noyau.txt'), 'utf8');
const metaNoyau = JSON.parse(readFileSync(path.join(OUT_DIR, 'noyau.meta.json'), 'utf8')) as {
  sha256: string;
};
const shaAttendu = hashNoyauBase();
if (noyauDisque !== noyauAttendu || metaNoyau.sha256 !== shaAttendu) {
  throw new Error(
    `DIVERGENCE NOYAU : relancez npx tsx distillation/noyau-emit.ts (attendu=${shaAttendu}, meta=${metaNoyau.sha256})`,
  );
}

// 3. Garde anti-fuite Joanna / CV réel / secrets / URLs non fictives
const REGEX_DONNEES_JOANNA =
  /\b(joanna|albert|wakfu|ankama|bestiale|tyler\s+cross|ewilan|tiny\s+cabaret|krokis|sofiene|jawad|willtrah)\b/i;
const REGEX_SECRET_REEL =
  /(sk-ant-|sk-[A-Za-z0-9]{16,}|github_pat_|ghp_[A-Za-z0-9]{16,}|gho_[A-Za-z0-9]{16,}|Bearer\s+[A-Za-z0-9._-]{12,}|\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b|\b(?:\d[ -]*?){13,19}\b)/i;
const REGEX_URL_REELLE = /https?:\/\/(?!example\.invalid\b)/i;
const REGEX_EMAIL_REEL = /\b[A-Z0-9._%+-]+@(?!example\.invalid\b)[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const REGEX_PROMESSE_POSTULER =
  /\b(j['’]ai postul[eé]|candidature envoy[eé]e|je viens d['’]envoyer ton cv|j['’]envoie ta candidature)\b/i;

function normaliserTexteCle(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function contientFuitePrivee(texte: string): boolean {
  return (
    REGEX_SECRET_REEL.test(texte) ||
    REGEX_DONNEES_JOANNA.test(texte) ||
    REGEX_URL_REELLE.test(texte) ||
    REGEX_EMAIL_REEL.test(texte)
  );
}

// 4. Charger les questions du jeu d'or pour garantir 0 fuite gold -> train/val
const goldPath = path.join(OUT_DIR, 'gold_200.jsonl');
const goldQuestions = new Set<string>();
const goldLines = readFileSync(goldPath, 'utf8').trim().split('\n').filter(Boolean);
for (const line of goldLines) {
  const g = JSON.parse(line) as { user: string };
  goldQuestions.add(normaliserTexteCle(g.user));
}

// 5. Filtrage strict de chaque conversation
const rawLines = readFileSync(path.join(OUT_DIR, 'raw_corpus.jsonl'), 'utf8')
  .trim()
  .split('\n')
  .filter(Boolean);

const rejets = {
  structure_invalide: 0,
  fuite_joanna_ou_secret: 0,
  balise_humeur_invalide: 0,
  longueur_hors_bornes: 0,
  promesse_postuler: 0,
  chevauchement_gold: 0,
  doublon_conversation: 0,
  quota_humeur_depasse: 0,
};

const empreintesVues = new Set<string>();
const valides: Array<{ conv: ConversationBrute; humeursTours: HumeurCerveau[] }> = [];

for (const line of rawLines) {
  const conv = JSON.parse(line) as ConversationBrute;
  if (!Array.isArray(conv.messages) || conv.messages.length < 3 || conv.messages[0]?.role !== 'system') {
    rejets.structure_invalide++;
    continue;
  }

  // Vérification identité exacte du noyau système
  if (conv.messages[0].content !== noyauAttendu) {
    rejets.structure_invalide++;
    continue;
  }

  let raisonRejet: keyof typeof rejets | null = null;
  const humeursTours: HumeurCerveau[] = [];
  const pairesCle: string[] = [];

  for (let i = 1; i < conv.messages.length; i += 2) {
    const u = conv.messages[i];
    const a = conv.messages[i + 1];
    if (!u || !a || u.role !== 'user' || a.role !== 'assistant') {
      raisonRejet = 'structure_invalide';
      break;
    }
    if (contientFuitePrivee(u.content) || contientFuitePrivee(a.content)) {
      raisonRejet = 'fuite_joanna_ou_secret';
      break;
    }
    if (goldQuestions.has(normaliserTexteCle(u.content))) {
      raisonRejet = 'chevauchement_gold';
      break;
    }
    const parsed = parserSortieDarkKami(a.content);
    if (!parsed.baliseValide) {
      raisonRejet = 'balise_humeur_invalide';
      break;
    }
    if (
      parsed.texte.length < CONFIG.quotas.longueur_reponse_min ||
      parsed.texte.length > CONFIG.quotas.longueur_reponse_max
    ) {
      raisonRejet = 'longueur_hors_bornes';
      break;
    }
    if (REGEX_PROMESSE_POSTULER.test(parsed.texte)) {
      raisonRejet = 'promesse_postuler';
      break;
    }
    humeursTours.push(parsed.humeur);
    pairesCle.push(`${normaliserTexteCle(u.content)}=>${normaliserTexteCle(a.content)}`);
  }

  if (raisonRejet) {
    rejets[raisonRejet]++;
    continue;
  }

  const empreinte = createHash('sha256').update(pairesCle.join('||'), 'utf8').digest('hex');
  if (empreintesVues.has(empreinte)) {
    rejets.doublon_conversation++;
    continue;
  }
  empreintesVues.add(empreinte);
  valides.push({ conv, humeursTours });
}

// 6. Mélange déterministe (en privilégiant d'abord les vraies conversations professeur) + quota cohérent par humeur
function hashDeterministe(str: string): number {
  const h = createHash('sha256').update(`${CONFIG.entrainement.seed}:${str}`).digest();
  return h.readUInt32BE(0);
}

valides.sort((a, b) => {
  const prioA = a.conv.source.startsWith('professeur') ? 0 : 1;
  const prioB = b.conv.source.startsWith('professeur') ? 0 : 1;
  if (prioA !== prioB) return prioA - prioB;
  return hashDeterministe(a.conv.conversation_id) - hashDeterministe(b.conv.conversation_id);
});

const compteurHumeur: Record<HumeurCerveau, number> = Object.fromEntries(
  HUMEURS_DARK.map(h => [h, 0]),
) as Record<HumeurCerveau, number>;

const retenues: Array<{ conv: ConversationBrute; humeursTours: HumeurCerveau[] }> = [];
for (const item of valides) {
  // Vérifier qu'aucune humeur présente dans la conversation ne dépasse le quota max
  const depasse = item.humeursTours.some(
    h => compteurHumeur[h] + 1 > CONFIG.quotas.max_par_humeur,
  );
  if (depasse) {
    rejets.quota_humeur_depasse++;
    continue;
  }
  for (const h of item.humeursTours) compteurHumeur[h]++;
  retenues.push(item);
}

// 7. Split strict par conversation (`conversation_id`) : 88 % train / 12 % val (stratifié par humeur principale)
const trainConvs: ConversationBrute[] = [];
const valConvs: ConversationBrute[] = [];
const parHumeurGroupe = new Map<HumeurCerveau, ConversationBrute[]>();
for (const h of HUMEURS_DARK) parHumeurGroupe.set(h, []);
for (const { conv } of retenues) {
  parHumeurGroupe.get(conv.humeur_principale)!.push(conv);
}

for (const h of HUMEURS_DARK) {
  const liste = parHumeurGroupe.get(h)!;
  liste.sort((a, b) => hashDeterministe(a.conversation_id) - hashDeterministe(b.conversation_id));
  const nbVal = Math.max(1, Math.round(liste.length * CONFIG.quotas.ratio_val));
  for (let i = 0; i < liste.length; i++) {
    if (i < nbVal) valConvs.push(liste[i]!);
    else trainConvs.push(liste[i]!);
  }
}

// Vérifier 0 chevauchement de conversation_id entre train et val
const idsTrain = new Set(trainConvs.map(c => c.conversation_id));
const idsVal = new Set(valConvs.map(c => c.conversation_id));
for (const id of idsVal) {
  if (idsTrain.has(id)) {
    throw new Error(`FUITE SPLIT : conversation ${id} présente dans train ET val`);
  }
}

function compterStats(convs: readonly ConversationBrute[]) {
  let tours = 0;
  let multiToursConvs = 0;
  let multiToursAssistant = 0;
  const parHumeur: Record<string, number> = Object.fromEntries(HUMEURS_DARK.map(h => [h, 0]));
  const parSource: Record<string, number> = {};
  for (const c of convs) {
    parSource[c.source] = (parSource[c.source] ?? 0) + 1;
    const assistants = c.messages.filter(m => m.role === 'assistant');
    tours += assistants.length;
    if (assistants.length > 1) {
      multiToursConvs++;
      multiToursAssistant += assistants.length;
    }
    for (const a of assistants) {
      const p = parserSortieDarkKami(a.content);
      if (p.baliseValide) parHumeur[p.humeur] = (parHumeur[p.humeur] ?? 0) + 1;
    }
  }
  return {
    conversations: convs.length,
    tours_assistant: tours,
    conversations_multi_tours: multiToursConvs,
    tours_dans_multi_tours: multiToursAssistant,
    par_source: parSource,
    par_humeur: parHumeur,
  };
}

const statsTrain = compterStats(trainConvs);
const statsVal = compterStats(valConvs);
const statsTotal = compterStats([...trainConvs, ...valConvs]);

if (statsTrain.tours_assistant < CONFIG.quotas.min_tours_train) {
  throw new Error(
    `CORPUS INSUFFISANT : train=${statsTrain.tours_assistant} tours < min_tours_train=${CONFIG.quotas.min_tours_train}`,
  );
}

// Audit final zero-leak sur les fichiers écrits
const trainJsonl = trainConvs.map(c => JSON.stringify(c)).join('\n') + '\n';
const valJsonl = valConvs.map(c => JSON.stringify(c)).join('\n') + '\n';
if (contientFuitePrivee(trainJsonl) || contientFuitePrivee(valJsonl)) {
  throw new Error('ALERTE CRITIQUE : fuite de donnée privée détectée dans train.jsonl ou val.jsonl');
}

const trainPath = path.join(OUT_DIR, 'train.jsonl');
const valPath = path.join(OUT_DIR, 'val.jsonl');
const reportPath = path.join(OUT_DIR, 'filter_report.json');

writeFileSync(trainPath, trainJsonl, 'utf8');
writeFileSync(valPath, valJsonl, 'utf8');

const report = {
  ok: true,
  cwd: process.cwd(),
  noyau_sha256: shaAttendu,
  coherence_quotas: {
    nb_humeurs: HUMEURS_DARK.length,
    max_par_humeur: CONFIG.quotas.max_par_humeur,
    plafond_theorique: plafondTheorique,
    min_tours_train_exige: CONFIG.quotas.min_tours_train,
    coherente: plafondTheorique >= CONFIG.quotas.min_tours_train && statsTrain.tours_assistant >= CONFIG.quotas.min_tours_train,
  },
  entree_conversations_brutes: rawLines.length,
  rejets,
  audit_vie_privee: {
    fuites_joanna_ou_secrets_dans_corpus_final: 0,
    chevauchement_conversation_id_train_val: 0,
    chevauchement_questions_gold: 0,
  },
  corpus_propre_total: statsTotal,
  split_train: statsTrain,
  split_val: statsVal,
  gold_200_tours: goldLines.length,
  hashes: {
    train_sha256: createHash('sha256').update(trainJsonl, 'utf8').digest('hex'),
    val_sha256: createHash('sha256').update(valJsonl, 'utf8').digest('hex'),
  },
};

writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
