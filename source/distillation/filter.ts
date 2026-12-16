/**
 * Filtre strict, audit anti-fuite Joanna/secrets, équilibrage des 13 humeurs,
 * plafond dur `max_occurrences_reponse_train = 2`, partition amont 85/15 disjointe
 * et garde-fou exécutable `0,00 %` doublon textuel assistant entre `val.jsonl` et `train.jsonl`.
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/filter.ts
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { HumeurCerveau } from '../shared/renaissance/cerveau-kami';
import {
  construireNoyau,
  hashNoyauBase,
  HUMEURS_DARK,
  parserSortieDarkKami,
} from '../shared/renaissance/noyau-dark-kami';
import { exigerIntegriteSplits, normaliserTexteAssistant } from './filter_guards';
import {
  evaluerConversationProfesseurP1,
  type CategorieRejetProfesseurP1,
  type DecisionConversationProfesseurP1,
} from './filtre_professeur_p1';

const DISTILL_DIR = import.meta.dirname;
const OUT_DIR = path.join(DISTILL_DIR, 'out');
const CONFIG = JSON.parse(readFileSync(path.join(DISTILL_DIR, 'config.json'), 'utf8')) as {
  quotas: {
    min_par_humeur: number;
    max_par_humeur: number;
    min_tours_train: number;
    ratio_val: number;
    max_occurrences_reponse_train?: number;
    longueur_reponse_min: number;
    longueur_reponse_max: number;
  };
  entrainement: { seed: number };
};

const MAX_OCCURRENCES_TRAIN = CONFIG.quotas.max_occurrences_reponse_train ?? 2;

interface MessageChat {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ConversationBrute {
  conversation_id: string;
  source: string;
  humeur_principale: HumeurCerveau;
  split_cible?: 'train' | 'val';
  messages: MessageChat[];
}

// 1. Vérification stricte de cohérence config : plafond >= cible train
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

// 4. Charger les questions du jeu d'or (actuel ET candidat) pour garantir 0 fuite gold -> train/val
const goldQuestions = new Set<string>();
const goldPath = path.join(OUT_DIR, 'gold_200.jsonl');
const goldLines = readFileSync(goldPath, 'utf8').trim().split('\n').filter(Boolean);
for (const line of goldLines) {
  const g = JSON.parse(line) as { user: string };
  goldQuestions.add(normaliserTexteCle(g.user));
}
const goldCandidatPath = path.join(OUT_DIR, 'gold_200_candidat.jsonl');
if (existsSync(goldCandidatPath)) {
  for (const line of readFileSync(goldCandidatPath, 'utf8').trim().split('\n').filter(Boolean)) {
    const g = JSON.parse(line) as { user: string };
    goldQuestions.add(normaliserTexteCle(g.user));
  }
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
  professeur_contradictoire_p1: 0,
  chevauchement_gold: 0,
  doublon_conversation: 0,
  quota_humeur_depasse: 0,
  plafond_occurrences_reponse_depasse: 0,
  doublon_textuel_val_train_bloque: 0,
};

const auditProfP1: {
  entree_convs: number;
  entree_tours: number;
  par_source_entree: Record<string, number>;
  par_humeur_entree: Record<string, number>;
  conserves_convs: number;
  conserves_tours: number;
  par_source_conserves: Record<string, number>;
  par_humeur_conserves: Record<string, number>;
  rejetes_convs: number;
  rejetes_tours_convs: number;
  rejetes_tours_contradictoires: number;
  par_categorie_conv: Record<string, number>;
  par_categorie_tour: Record<string, number>;
  par_humeur_rejetes_convs: Record<string, number>;
  par_humeur_tours_contradictoires: Record<string, number>;
  conversations_conservees: Array<{
    conversation_id: string;
    source: string;
    nb_tours: number;
    humeurs: HumeurCerveau[];
  }>;
  conversations_rejetees: DecisionConversationProfesseurP1[];
} = {
  entree_convs: 0,
  entree_tours: 0,
  par_source_entree: {},
  par_humeur_entree: Object.fromEntries(HUMEURS_DARK.map(h => [h, 0])),
  conserves_convs: 0,
  conserves_tours: 0,
  par_source_conserves: {},
  par_humeur_conserves: Object.fromEntries(HUMEURS_DARK.map(h => [h, 0])),
  rejetes_convs: 0,
  rejetes_tours_convs: 0,
  rejetes_tours_contradictoires: 0,
  par_categorie_conv: {},
  par_categorie_tour: {},
  par_humeur_rejetes_convs: Object.fromEntries(HUMEURS_DARK.map(h => [h, 0])),
  par_humeur_tours_contradictoires: Object.fromEntries(HUMEURS_DARK.map(h => [h, 0])),
  conversations_conservees: [],
  conversations_rejetees: [],
};

interface ItemValide {
  conv: ConversationBrute;
  humeursTours: HumeurCerveau[];
  reponsesNorm: string[];
}

const empreintesVues = new Set<string>();
const valides: ItemValide[] = [];

for (const line of rawLines) {
  const conv = JSON.parse(line) as ConversationBrute;
  if (!Array.isArray(conv.messages) || conv.messages.length < 3 || conv.messages[0]?.role !== 'system') {
    rejets.structure_invalide++;
    continue;
  }
  if (conv.messages[0].content !== noyauAttendu) {
    rejets.structure_invalide++;
    continue;
  }

  // Chantier C (P1) : audit et filtrage transparent de CHAQUE conversation professeur AVANT tout autre tri
  if (conv.source.startsWith('professeur-')) {
    const dec = evaluerConversationProfesseurP1(conv);
    auditProfP1.entree_convs++;
    auditProfP1.entree_tours += dec.nb_tours;
    auditProfP1.par_source_entree[conv.source] = (auditProfP1.par_source_entree[conv.source] ?? 0) + 1;
    for (const h of dec.humeurs_tours) {
      auditProfP1.par_humeur_entree[h] = (auditProfP1.par_humeur_entree[h] ?? 0) + 1;
    }
    if (!dec.conservee) {
      rejets.professeur_contradictoire_p1++;
      auditProfP1.rejetes_convs++;
      auditProfP1.rejetes_tours_convs += dec.nb_tours;
      auditProfP1.rejetes_tours_contradictoires += dec.tours_contradictoires.length;
      const cat = (dec.categorie_principale_rejet ?? 'fallback_incomprehension_ou_hors_sujet') as CategorieRejetProfesseurP1;
      auditProfP1.par_categorie_conv[cat] = (auditProfP1.par_categorie_conv[cat] ?? 0) + 1;
      for (const h of dec.humeurs_tours) {
        auditProfP1.par_humeur_rejetes_convs[h] = (auditProfP1.par_humeur_rejetes_convs[h] ?? 0) + 1;
      }
      for (const tc of dec.tours_contradictoires) {
        const cTour = tc.categorie_rejet ?? 'fallback_incomprehension_ou_hors_sujet';
        auditProfP1.par_categorie_tour[cTour] = (auditProfP1.par_categorie_tour[cTour] ?? 0) + 1;
        auditProfP1.par_humeur_tours_contradictoires[tc.humeur_professeur] =
          (auditProfP1.par_humeur_tours_contradictoires[tc.humeur_professeur] ?? 0) + 1;
      }
      auditProfP1.conversations_rejetees.push(dec);
      continue;
    }
    auditProfP1.conserves_convs++;
    auditProfP1.conserves_tours += dec.nb_tours;
    auditProfP1.par_source_conserves[conv.source] = (auditProfP1.par_source_conserves[conv.source] ?? 0) + 1;
    for (const h of dec.humeurs_tours) {
      auditProfP1.par_humeur_conserves[h] = (auditProfP1.par_humeur_conserves[h] ?? 0) + 1;
    }
    auditProfP1.conversations_conservees.push({
      conversation_id: conv.conversation_id,
      source: conv.source,
      nb_tours: dec.nb_tours,
      humeurs: dec.humeurs_tours,
    });
  }

  let raisonRejet: keyof typeof rejets | null = null;
  const humeursTours: HumeurCerveau[] = [];
  const reponsesNorm: string[] = [];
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
    reponsesNorm.push(normaliserTexteAssistant(a.content));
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
  valides.push({ conv, humeursTours, reponsesNorm });
}

function hashDeterministe(str: string): number {
  const h = createHash('sha256').update(`${CONFIG.entrainement.seed}:${str}`).digest();
  return h.readUInt32BE(0);
}

// 6. Séparation amont stricte :
//    - les conversations canon respectent leur `split_cible` issu des pools 85/15 disjoints ;
//    - les conversations professeur sont partitionnées sur la base de leurs textes assistant
//      pour garantir 0,00 % de chevauchement textuel entre train et val.
const candidatsCanonTrain = valides
  .filter(x => x.conv.split_cible === 'train')
  .sort((a, b) => hashDeterministe(a.conv.conversation_id) - hashDeterministe(b.conv.conversation_id));

const candidatsCanonVal = valides
  .filter(x => x.conv.split_cible === 'val')
  .sort((a, b) => hashDeterministe(a.conv.conversation_id) - hashDeterministe(b.conv.conversation_id));

const candidatsProf = valides
  .filter(x => !x.conv.split_cible)
  .sort((a, b) => hashDeterministe(a.conv.conversation_id) - hashDeterministe(b.conv.conversation_id));

// Ensemble des textes assistant réservés au pool val canon (interdits dans train)
const textesValReserves = new Set<string>();
for (const item of candidatsCanonVal) {
  for (const r of item.reponsesNorm) textesValReserves.add(r);
}

// Pré-sélectionner ~15 % des conversations professeur pour val uniquement si leurs réponses
// ne recouvrent pas d'autres conversations professeur retenues pour train.
const nbProfValCible = Math.max(0, Math.round(candidatsProf.length * CONFIG.quotas.ratio_val));
const candidatsProfVal: ItemValide[] = [];
const candidatsProfTrain: ItemValide[] = [];
const textesProfTrain = new Set<string>();
const textesProfVal = new Set<string>();

for (const item of candidatsProf) {
  const chevaucheVal = item.reponsesNorm.some(r => textesValReserves.has(r) || textesProfVal.has(r));
  const chevaucheTrain = item.reponsesNorm.some(r => textesProfTrain.has(r));
  if (candidatsProfVal.length < nbProfValCible && !chevaucheTrain) {
    candidatsProfVal.push(item);
    for (const r of item.reponsesNorm) {
      textesProfVal.add(r);
      textesValReserves.add(r);
    }
  } else if (!chevaucheVal) {
    candidatsProfTrain.push(item);
    for (const r of item.reponsesNorm) textesProfTrain.add(r);
  } else {
    rejets.doublon_textuel_val_train_bloque++;
  }
}

// 7. Sélection `train` avec plafond dur `max_occurrences_reponse_train` (2) et quotas par humeur.
//    Pour maximiser le nombre de réponses uniques, on trie les conversations canon en priorité
//    par nombre croissant d'occurrences déjà vues (1re occurrence de toutes les répliques d'abord !).
const compteurHumeurTrain: Record<HumeurCerveau, number> = Object.fromEntries(
  HUMEURS_DARK.map(h => [h, 0]),
) as Record<HumeurCerveau, number>;
const occReponseTrain = new Map<string, number>();

const trainConvs: ConversationBrute[] = [];

// Prioriser d'abord les passes 1 (ct1/ct2 -> 1re occurrence des 1 729 répliques), puis professeur, puis passes 2 (ct3/ctx -> 2e occurrence)
const canonPasse1 = candidatsCanonTrain.filter(
  x => x.conv.conversation_id.startsWith('ct1-') || x.conv.conversation_id.startsWith('ct2-'),
);
const canonPasse2 = candidatsCanonTrain.filter(
  x => !x.conv.conversation_id.startsWith('ct1-') && !x.conv.conversation_id.startsWith('ct2-'),
);

const ordreTrain: ItemValide[] = [...canonPasse1, ...candidatsProfTrain, ...canonPasse2];

for (const item of ordreTrain) {
  if (item.reponsesNorm.some(r => textesValReserves.has(r))) {
    rejets.doublon_textuel_val_train_bloque++;
    continue;
  }

  // Compter l'incrément local dans cette conversation
  const localH = new Map<HumeurCerveau, number>();
  for (const h of item.humeursTours) localH.set(h, (localH.get(h) ?? 0) + 1);
  let depasseHumeur = false;
  for (const [h, inc] of localH.entries()) {
    if (compteurHumeurTrain[h] + inc > CONFIG.quotas.max_par_humeur) {
      depasseHumeur = true;
      break;
    }
  }
  if (depasseHumeur) {
    rejets.quota_humeur_depasse++;
    continue;
  }

  const localR = new Map<string, number>();
  for (const r of item.reponsesNorm) localR.set(r, (localR.get(r) ?? 0) + 1);
  let depasseOcc = false;
  for (const [r, inc] of localR.entries()) {
    if ((occReponseTrain.get(r) ?? 0) + inc > MAX_OCCURRENCES_TRAIN) {
      depasseOcc = true;
      break;
    }
  }
  if (depasseOcc) {
    rejets.plafond_occurrences_reponse_depasse++;
    continue;
  }

  for (const [h, inc] of localH.entries()) compteurHumeurTrain[h] += inc;
  for (const [r, inc] of localR.entries()) occReponseTrain.set(r, (occReponseTrain.get(r) ?? 0) + inc);
  const { split_cible: _drop, ...cleanConv } = item.conv;
  trainConvs.push(cleanConv);
}

// 8. Sélection `val` strictement disjointe des réponses `train` (avec plafond 2 intra-val aussi)
const occReponseVal = new Map<string, number>();
const valConvs: ConversationBrute[] = [];
for (const item of [...candidatsCanonVal, ...candidatsProfVal]) {
  if (item.reponsesNorm.some(r => occReponseTrain.has(r))) {
    rejets.doublon_textuel_val_train_bloque++;
    continue;
  }
  const localR = new Map<string, number>();
  for (const r of item.reponsesNorm) localR.set(r, (localR.get(r) ?? 0) + 1);
  let depasseVal = false;
  for (const [r, inc] of localR.entries()) {
    if ((occReponseVal.get(r) ?? 0) + inc > MAX_OCCURRENCES_TRAIN) {
      depasseVal = true;
      break;
    }
  }
  if (depasseVal) {
    rejets.plafond_occurrences_reponse_depasse++;
    continue;
  }
  for (const [r, inc] of localR.entries()) occReponseVal.set(r, (occReponseVal.get(r) ?? 0) + inc);
  const { split_cible: _drop, ...cleanConv } = item.conv;
  valConvs.push(cleanConv);
}

// 9. GARDE-FOU EXÉCUTABLE BLOQUANT : échoue avec code non nul si 1 seul doublon textuel val/train
//    ou si une réponse dépasse max_occurrences_reponse_train = 2.
const integriteSplits = exigerIntegriteSplits(trainConvs, valConvs, MAX_OCCURRENCES_TRAIN);

function compterStats(convs: readonly ConversationBrute[]) {
  let tours = 0;
  let multiToursConvs = 0;
  let multiToursAssistant = 0;
  const parHumeur: Record<string, number> = Object.fromEntries(HUMEURS_DARK.map(h => [h, 0]));
  const parSource: Record<string, number> = {};
  const freqAssistant = new Map<string, number>();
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
      freqAssistant.set(a.content, (freqAssistant.get(a.content) ?? 0) + 1);
    }
  }
  const uniques = freqAssistant.size;
  const maxOcc = uniques > 0 ? Math.max(...freqAssistant.values()) : 0;
  return {
    conversations: convs.length,
    tours_assistant: tours,
    reponses_assistant_uniques: uniques,
    taux_doublons_assistant: Number(((tours - uniques) / Math.max(1, tours)).toFixed(4)),
    max_occurrences_reponse: maxOcc,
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
const chantierCPath = path.join(OUT_DIR, 'chantier_c_p1_filtre_professeur.json');

// Vérification comptable stricte P1 : zéro retrait en silence
if (auditProfP1.conserves_convs + auditProfP1.rejetes_convs !== auditProfP1.entree_convs) {
  throw new Error(
    `INCOHERENCE COMPTABLE P1 : conserves(${auditProfP1.conserves_convs}) + rejetes(${auditProfP1.rejetes_convs}) != entree(${auditProfP1.entree_convs})`,
  );
}
if (auditProfP1.conserves_tours + auditProfP1.rejetes_tours_convs !== auditProfP1.entree_tours) {
  throw new Error(
    `INCOHERENCE COMPTABLE TOURS P1 : conserves(${auditProfP1.conserves_tours}) + rejetes(${auditProfP1.rejetes_tours_convs}) != entree(${auditProfP1.entree_tours})`,
  );
}

const compterProfParHumeur = (convs: readonly ConversationBrute[]) => {
  const m: Record<string, number> = Object.fromEntries(HUMEURS_DARK.map(h => [h, 0]));
  for (const c of convs) {
    if (!c.source.startsWith('professeur-')) continue;
    for (const msg of c.messages) {
      if (msg.role !== 'assistant') continue;
      const p = parserSortieDarkKami(msg.content);
      if (p.baliseValide) m[p.humeur] = (m[p.humeur] ?? 0) + 1;
    }
  }
  return m;
};
const profTrainParHumeur = compterProfParHumeur(trainConvs);
const profValParHumeur = compterProfParHumeur(valConvs);

const rapportChantierC = {
  ok: true,
  zero_retrait_en_silence: true,
  referentiel_regles: 'source/distillation/definitions_humeurs_dark_kami.md',
  entree_professeur_brut: {
    conversations: auditProfP1.entree_convs,
    tours_assistant: auditProfP1.entree_tours,
    par_source: auditProfP1.par_source_entree,
    par_humeur: auditProfP1.par_humeur_entree,
  },
  conserves_coherents_p1: {
    conversations: auditProfP1.conserves_convs,
    tours_assistant: auditProfP1.conserves_tours,
    par_source: auditProfP1.par_source_conserves,
    par_humeur: auditProfP1.par_humeur_conserves,
    conversations_retenues: auditProfP1.conversations_conservees,
  },
  rejetes_contradictoires_p1: {
    conversations: auditProfP1.rejetes_convs,
    tours_dans_conversations_rejetees: auditProfP1.rejetes_tours_convs,
    tours_contradictoires_detectes: auditProfP1.rejetes_tours_contradictoires,
    par_categorie_conversation: auditProfP1.par_categorie_conv,
    par_categorie_tour: auditProfP1.par_categorie_tour,
    par_humeur_dans_convs_rejetees: auditProfP1.par_humeur_rejetes_convs,
    par_humeur_tours_contradictoires: auditProfP1.par_humeur_tours_contradictoires,
    detail_conversations_rejetees: auditProfP1.conversations_rejetees,
  },
  comparaison_par_humeur_avant_apres_p1: Object.fromEntries(
    HUMEURS_DARK.map(h => [
      h,
      {
        prof_brut_avant_p1: auditProfP1.par_humeur_entree[h] ?? 0,
        prof_rejete_p1_tours_convs: auditProfP1.par_humeur_rejetes_convs[h] ?? 0,
        prof_conserve_p1_tours: auditProfP1.par_humeur_conserves[h] ?? 0,
        prof_final_train: profTrainParHumeur[h] ?? 0,
        prof_final_val: profValParHumeur[h] ?? 0,
        corpus_final_train: statsTrain.par_humeur[h] ?? 0,
        corpus_final_val: statsVal.par_humeur[h] ?? 0,
      },
    ]),
  ),
};

writeFileSync(trainPath, trainJsonl, 'utf8');
writeFileSync(valPath, valJsonl, 'utf8');
writeFileSync(chantierCPath, JSON.stringify(rapportChantierC, null, 2) + '\n', 'utf8');

const report = {
  ok: true,
  noyau_sha256: shaAttendu,
  coherence_quotas: {
    nb_humeurs: HUMEURS_DARK.length,
    min_par_humeur: CONFIG.quotas.min_par_humeur,
    max_par_humeur: CONFIG.quotas.max_par_humeur,
    plafond_theorique: plafondTheorique,
    min_tours_train_exige: CONFIG.quotas.min_tours_train,
    max_occurrences_reponse_train: MAX_OCCURRENCES_TRAIN,
    coherente: plafondTheorique >= CONFIG.quotas.min_tours_train && statsTrain.tours_assistant >= CONFIG.quotas.min_tours_train,
  },
  entree_conversations_brutes: rawLines.length,
  rejets,
  chantier_c_p1: {
    entree_professeur_convs: auditProfP1.entree_convs,
    entree_professeur_tours: auditProfP1.entree_tours,
    conserves_coherents_convs: auditProfP1.conserves_convs,
    conserves_coherents_tours: auditProfP1.conserves_tours,
    rejetes_contradictoires_convs: auditProfP1.rejetes_convs,
    rejetes_tours_dans_convs: auditProfP1.rejetes_tours_convs,
    rejetes_tours_contradictoires: auditProfP1.rejetes_tours_contradictoires,
    par_categorie_conversation: auditProfP1.par_categorie_conv,
    par_categorie_tour: auditProfP1.par_categorie_tour,
    rapport_detaille: 'distillation/out/chantier_c_p1_filtre_professeur.json',
  },
  audit_vie_privee: {
    fuites_joanna_ou_secrets_dans_corpus_final: 0,
    chevauchement_conversation_id_train_val: integriteSplits.chevauchement_conversation_id,
    doublons_textuels_val_train_exacts: integriteSplits.doublons_textuels_val_train_exacts,
    doublons_textuels_val_train_normalises: integriteSplits.doublons_textuels_val_train_normalises,
    max_occurrences_reponse_train: integriteSplits.max_occurrences_reponse_train,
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
