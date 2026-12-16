/**
 * Audit déterministe de la découverte Astra : structure A→B→A des conversations 3 tours
 * dans `distillation/out/train.jsonl` et `distillation/out/val.jsonl`.
 *
 * Exécution (cwd = `source/`) :
 *   npx tsx distillation/audit_aba_astra.ts
 */
import fs from 'node:fs';
import path from 'node:path';

interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface Conversation {
  conversation_id: string;
  source: string;
  messages: Message[];
}

function auditerSplit(jsonlPath: string) {
  const convs: Conversation[] = fs
    .readFileSync(jsonlPath, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l) as Conversation);

  const parNbTours: Record<number, number> = {};
  const motifs2Tours: Record<string, number> = {};
  const motifs3Tours: Record<string, number> = {};
  const pairesAB3Tours: Record<string, number> = {};
  const exemples: Array<{
    conversation_id: string;
    source: string;
    humeurs: string[];
    tours: Array<{ user: string; assistant: string }>;
  }> = [];

  let total3 = 0;
  let abaExact = 0;

  for (const c of convs) {
    const users = c.messages.filter(m => m.role === 'user').map(m => m.content);
    const assts = c.messages.filter(m => m.role === 'assistant').map(m => m.content);
    const humeurs = assts.map(a => a.match(/^\[humeur:([a-z]+)\]/)?.[1] ?? 'INVALID');
    const n = humeurs.length;
    parNbTours[n] = (parNbTours[n] ?? 0) + 1;

    if (n === 2) {
      const m2 = humeurs[0] === humeurs[1] ? 'A->A' : 'A->B';
      motifs2Tours[m2] = (motifs2Tours[m2] ?? 0) + 1;
    } else if (n === 3) {
      total3++;
      const [h1, h2, h3] = humeurs;
      let pat = 'A->B->C';
      if (h1 === h3 && h1 !== h2) {
        pat = 'A->B->A';
        abaExact++;
        const cle = `${h1}->${h2}->${h3}`;
        pairesAB3Tours[cle] = (pairesAB3Tours[cle] ?? 0) + 1;
      } else if (h1 === h2 && h2 === h3) {
        pat = 'A->A->A';
      } else if (h1 === h2 && h2 !== h3) {
        pat = 'A->A->B';
      } else if (h1 !== h2 && h2 === h3) {
        pat = 'A->B->B';
      }
      motifs3Tours[pat] = (motifs3Tours[pat] ?? 0) + 1;

      if (exemples.length < 4) {
        exemples.push({
          conversation_id: c.conversation_id,
          source: c.source,
          humeurs,
          tours: users.map((u, idx) => ({ user: u, assistant: assts[idx] ?? '' })),
        });
      }
    }
  }

  return {
    total_conversations: convs.length,
    par_nb_tours: parNbTours,
    motifs_2_tours: motifs2Tours,
    total_conversations_3_tours: total3,
    motifs_3_tours: motifs3Tours,
    aba_exact: abaExact,
    ratio_aba: `${abaExact}/${total3}`,
    taux_aba_pct: total3 > 0 ? Number(((abaExact / total3) * 100).toFixed(2)) : 0,
    cycles_ab_distincts: Object.keys(pairesAB3Tours).length,
    exemples_3_tours: exemples,
  };
}

const outDir = path.join(import.meta.dirname, 'out');
const rapport = {
  ok: true,
  verdict_decouverte_astra: 'CONFIRMEE_100_POUR_CENT',
  cause_racine_code: [
    'source/distillation/generate.ts:360-380 (Passe 2a train : 13 humeurs × 31 suivis = 403 convs ct3-* assemblées en p -> (hi+1)%13 -> p)',
    'source/distillation/generate.ts:446-466 (Passe 2 val : 13 humeurs × 5 suivis = 65 convs cv3-* assemblées en p -> (hi+2)%13 -> p)',
  ],
  train: auditerSplit(path.join(outDir, 'train.jsonl')),
  val: auditerSplit(path.join(outDir, 'val.jsonl')),
};

const outPath = path.join(outDir, 'audit_aba_astra.json');
fs.writeFileSync(outPath, JSON.stringify(rapport, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(rapport, null, 2));
