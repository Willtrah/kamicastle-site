/**
 * Audit complet et rejouable du corpus Dark Kami (`train.jsonl` / `val.jsonl`) :
 * - répartition exacte par source (professeur vs canon) et par humeur (13 humeurs) ;
 * - mesure chiffrée du risque perroquet (réponses assistant uniques, taux de doublons, top gabarits,
 *   recouvrement de réponses identiques entre train et val) ;
 * - audit anti-fuite Joanna/secrets et absence de chevauchement avec `gold_200.jsonl` et `gold_200_candidat.jsonl`.
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/audit_corpus.ts
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { HUMEURS_DARK, parserSortieDarkKami } from '../shared/renaissance/noyau-dark-kami';

const DISTILL_DIR = import.meta.dirname;
const OUT_DIR = path.join(DISTILL_DIR, 'out');

function chargerRegexFuiteDepuisFilter(): RegExp {
  const src = fs.readFileSync(path.join(DISTILL_DIR, 'filter.ts'), 'utf8');
  const m = src.match(/REGEX_DONNEES_JOANNA\s*=\s*\/([^/\n]+)\/i/);
  if (!m?.[1]) throw new Error('Impossible de charger REGEX_DONNEES_JOANNA depuis distillation/filter.ts');
  return new RegExp(m[1], 'i');
}

const REGEX_DONNEES_JOANNA = chargerRegexFuiteDepuisFilter();
const REGEX_SECRET_REEL =
  /(sk-ant-|sk-[A-Za-z0-9]{16,}|github_pat_|ghp_[A-Za-z0-9]{16,}|gho_[A-Za-z0-9]{16,}|Bearer\s+[A-Za-z0-9._-]{12,}|\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b|\b(?:\d[ -]*?){13,19}\b)/i;
const REGEX_URL_REELLE = /https?:\/\/(?!example\.invalid\b)/i;
const REGEX_EMAIL_REEL = /\b[A-Z0-9._%+-]+@(?!example\.invalid\b)[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

interface MessageChat {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface Conversation {
  conversation_id: string;
  source: string;
  humeur_principale: string;
  messages: MessageChat[];
}

function normCle(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function sha256File(p: string): string {
  return createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function contientFuite(texte: string): boolean {
  return (
    REGEX_DONNEES_JOANNA.test(texte) ||
    REGEX_SECRET_REEL.test(texte) ||
    REGEX_URL_REELLE.test(texte) ||
    REGEX_EMAIL_REEL.test(texte)
  );
}

function analyserSplit(convs: readonly Conversation[]) {
  let totalTours = 0;
  let fuites = 0;
  const parSourceConvs: Record<string, number> = {};
  const parSourceTours: Record<string, number> = {};
  const parHumeurEtSource: Record<string, Record<string, number>> = {};
  for (const h of HUMEURS_DARK) {
    parHumeurEtSource[h] = {
      'professeur-mono': 0,
      'professeur-multi': 0,
      'canon-mono': 0,
      'canon-multi': 0,
      total: 0,
    };
  }

  const freqAssistantComplet = new Map<string, number>();
  const freqAssistantTexte = new Map<string, number>();
  const freqUser = new Map<string, number>();
  const freqParFamille: Record<'professeur' | 'canon', Map<string, number>> = {
    professeur: new Map(),
    canon: new Map(),
  };
  let toursProf = 0;
  let toursCanon = 0;

  for (const c of convs) {
    parSourceConvs[c.source] = (parSourceConvs[c.source] ?? 0) + 1;
    const famille: 'professeur' | 'canon' = c.source.startsWith('professeur') ? 'professeur' : 'canon';
    for (const m of c.messages) {
      if (contientFuite(m.content)) fuites++;
      if (m.role === 'user') {
        freqUser.set(m.content, (freqUser.get(m.content) ?? 0) + 1);
      } else if (m.role === 'assistant') {
        totalTours++;
        parSourceTours[c.source] = (parSourceTours[c.source] ?? 0) + 1;
        if (famille === 'professeur') toursProf++;
        else toursCanon++;
        const parsed = parserSortieDarkKami(m.content);
        if (parsed.baliseValide && parHumeurEtSource[parsed.humeur]) {
          parHumeurEtSource[parsed.humeur]![c.source] = (parHumeurEtSource[parsed.humeur]![c.source] ?? 0) + 1;
          parHumeurEtSource[parsed.humeur]!.total = (parHumeurEtSource[parsed.humeur]!.total ?? 0) + 1;
        }
        freqAssistantComplet.set(m.content, (freqAssistantComplet.get(m.content) ?? 0) + 1);
        freqAssistantTexte.set(parsed.texte, (freqAssistantTexte.get(parsed.texte) ?? 0) + 1);
        freqParFamille[famille].set(m.content, (freqParFamille[famille].get(m.content) ?? 0) + 1);
      }
    }
  }

  const topGabarits = [...freqAssistantComplet.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 20)
    .map(([reponse, count]) => ({
      reponse,
      occurrences: count,
      part_pct: Number(((count / Math.max(1, totalTours)) * 100).toFixed(2)),
    }));

  const uniquesComplet = freqAssistantComplet.size;
  const uniquesTexte = freqAssistantTexte.size;

  return {
    conversations: convs.length,
    tours_assistant: totalTours,
    fuites_joanna_ou_secret: fuites,
    conversations_par_source: parSourceConvs,
    tours_par_source: parSourceTours,
    part_tours_professeur_pct: Number(((toursProf / Math.max(1, totalTours)) * 100).toFixed(2)),
    part_tours_canon_pct: Number(((toursCanon / Math.max(1, totalTours)) * 100).toFixed(2)),
    repartition_humeur_par_source: parHumeurEtSource,
    risque_perroquet: {
      tours_assistant_total: totalTours,
      reponses_assistant_uniques_avec_balise: uniquesComplet,
      reponses_assistant_uniques_sans_balise: uniquesTexte,
      taux_doublons_assistant: Number(((totalTours - uniquesComplet) / Math.max(1, totalTours)).toFixed(4)),
      repetitions_moyennes_par_reponse_unique: Number((totalTours / Math.max(1, uniquesComplet)).toFixed(2)),
      professeur_tours: toursProf,
      professeur_reponses_uniques: freqParFamille.professeur.size,
      canon_tours: toursCanon,
      canon_reponses_uniques: freqParFamille.canon.size,
      questions_user_uniques: freqUser.size,
      top_20_gabarits: topGabarits,
    },
    _assistantSet: new Set(freqAssistantComplet.keys()),
    _userNormSet: new Set([...freqUser.keys()].map(normCle)),
  };
}

function main(): void {
  const trainPath = path.join(OUT_DIR, 'train.jsonl');
  const valPath = path.join(OUT_DIR, 'val.jsonl');
  const goldActuelPath = path.join(OUT_DIR, 'gold_200.jsonl');
  const goldCandidatPath = path.join(OUT_DIR, 'gold_200_candidat.jsonl');
  const noyauPath = path.join(OUT_DIR, 'noyau.txt');

  const trainConvs = fs
    .readFileSync(trainPath, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l) as Conversation);
  const valConvs = fs
    .readFileSync(valPath, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l) as Conversation);

  const trainStats = analyserSplit(trainConvs);
  const valStats = analyserSplit(valConvs);

  const trainIds = new Set(trainConvs.map(c => c.conversation_id));
  const valIds = new Set(valConvs.map(c => c.conversation_id));
  let overlapConvIds = 0;
  for (const id of valIds) if (trainIds.has(id)) overlapConvIds++;

  let valToursDejaDansTrain = 0;
  for (const c of valConvs) {
    for (const m of c.messages) {
      if (m.role === 'assistant' && trainStats._assistantSet.has(m.content)) {
        valToursDejaDansTrain++;
      }
    }
  }

  const checkGoldOverlap = (p: string) => {
    if (!fs.existsSync(p)) return null;
    const lines = fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean);
    const qSet = new Set(lines.map(l => normCle((JSON.parse(l) as { user: string }).user)));
    let inTrain = 0;
    let inVal = 0;
    for (const q of qSet) {
      if (trainStats._userNormSet.has(q)) inTrain++;
      if (valStats._userNormSet.has(q)) inVal++;
    }
    return { tours_gold: lines.length, chevauchement_train: inTrain, chevauchement_val: inVal };
  };

  const { _assistantSet: _a1, _userNormSet: _u1, ...trainPublic } = trainStats;
  const { _assistantSet: _a2, _userNormSet: _u2, ...valPublic } = valStats;

  const rapport = {
    ok: true,
    commande_regeneration: 'npx tsx distillation/audit_corpus.ts',
    hashes: {
      train_sha256: sha256File(trainPath),
      val_sha256: sha256File(valPath),
      noyau_sha256: sha256File(noyauPath),
      gold_actuel_sha256: sha256File(goldActuelPath),
      gold_candidat_sha256: fs.existsSync(goldCandidatPath) ? sha256File(goldCandidatPath) : null,
    },
    integrite_splits: {
      chevauchement_conversation_id_train_val: overlapConvIds,
      tours_assistant_val_identiques_a_train: valToursDejaDansTrain,
      taux_tours_val_identiques_a_train: Number(
        (valToursDejaDansTrain / Math.max(1, valPublic.tours_assistant)).toFixed(4),
      ),
      gold_actuel: checkGoldOverlap(goldActuelPath),
      gold_candidat: checkGoldOverlap(goldCandidatPath),
    },
    train: trainPublic,
    val: valPublic,
  };

  const outPath = path.join(OUT_DIR, 'audit_corpus_rapport.json');
  fs.writeFileSync(outPath, JSON.stringify(rapport, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(rapport, null, 2));
}

main();
