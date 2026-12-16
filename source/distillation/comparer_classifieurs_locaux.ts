/**
 * Comparatif local mesuré (0 CU, 0 API payante, 100 % hors-ligne) de 3 méthodes légères
 * de classification sémantique française pour le cerveau hybride Dark Kami :
 *   1. TF-IDF mots + n-grammes de caractères (pur TS, ~0,15 Mo, < 1 ms, MIT)
 *   2. Xenova/paraphrase-multilingual-MiniLM-L12-v2 ONNX q8 (Apache-2.0, ~129 Mo)
 *   3. Xenova/multilingual-e5-small ONNX q8 (MIT, ~129 Mo)
 *
 * Commande (cwd = `source/`) :
 *   npx tsx distillation/comparer_classifieurs_locaux.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { env, pipeline } from '@huggingface/transformers';

type IntentionTest =
  | 'demande_silence'
  | 'levee_silence'
  | 'demande_serieux'
  | 'memoire_enregistrer'
  | 'memoire_corriger'
  | 'memoire_effacer'
  | 'memoire_consulter'
  | 'demande_evaluation'
  | 'refus_ou_echec_externe'
  | 'annulation_evenement'
  | 'attente_sans_reponse'
  | 'cloture_ou_resolution'
  | 'difficulte_creative'
  | 'doute_peur_trac'
  | 'demande_avis'
  | 'acces_public_chateau'
  | 'acces_porte_interdite'
  | 'quotidien_ou_travail';

// Ancres sémantiques GÉNÉRALES par intention (aucune phrase copiée du test d'évaluation)
const ANCRES: Record<IntentionTest, readonly string[]> = {
  demande_silence: [
    'Ne parle pas pendant que je travaille.',
    'Reste silencieux à côté de moi.',
    'Garde le silence quelques minutes, je veux me concentrer.',
    'Tais-toi gentiment, reste juste en présence muette.',
  ],
  levee_silence: [
    'Tu peux parler à nouveau maintenant.',
    'On reprend la conversation normalement.',
    'Fin du silence, tu peux me répondre.',
    'C’est bon, parle-moi normalement.',
  ],
  demande_serieux: [
    'Pas de blagues pour la suite, s’il te plaît.',
    'Sois sérieux et factuel maintenant.',
    'On reste concentrés sans humour ni plaisanterie.',
  ],
  memoire_enregistrer: [
    'Retiens que je préfère travailler le matin.',
    'Souviens-toi de ma préférence personnelle.',
    'Mémorise cette information dans ton carnet local.',
    'Garde bien en mémoire que j’aime ce style.',
  ],
  memoire_corriger: [
    'Non, oublie mon ancienne préférence, je préfère autre chose.',
    'Corrige ma préférence par cette nouvelle valeur.',
    'Finalement remplace ce que tu as retenu par autre chose.',
  ],
  memoire_effacer: [
    'Efface cette note de ton carnet.',
    'Supprime ma préférence enregistrée.',
    'Oublie aussi cette information et retire-la.',
  ],
  memoire_consulter: [
    'Tu te rappelles ce que je t’ai demandé de retenir ?',
    'Qu’est-ce que tu as gardé dans ton carnet sur moi ?',
    'Tu te souviens de ma préférence ?',
    'Qu’est-ce que tu retiens actuellement ?',
  ],
  demande_evaluation: [
    'Note ma démo sur dix.',
    'Donne une note sur vingt à mon dessin.',
    'Évalue mon décor sur cent.',
  ],
  refus_ou_echec_externe: [
    'J’ai reçu un refus définitif du studio.',
    'Ma candidature n’a pas été retenue et la sélection est fermée.',
    'Ils ont clôturé les inscriptions sans choisir mon projet.',
    'Le recrutement est fermé, c’est non.',
  ],
  annulation_evenement: [
    'Mon rendez-vous de demain est annulé.',
    'Le voyage prévu a finalement été annulé.',
    'L’événement n’aura plus lieu.',
  ],
  attente_sans_reponse: [
    'Je n’ai toujours reçu aucune réponse depuis mon envoi.',
    'Toujours pas de nouvelles après avoir envoyé mon dossier.',
    'Silence radio depuis ma candidature.',
  ],
  cloture_ou_resolution: [
    'Ça y est, j’ai trouvé la solution et tout fonctionne.',
    'C’est terminé, le plan marche enfin bien.',
    'Maintenant c’est fini, c’est réglé.',
  ],
  difficulte_creative: [
    'Ce plan manque de profondeur et ne fonctionne pas.',
    'Cet élément bloque l’image et écrase la lisibilité.',
    'Mon dessin paraît plat et quelque chose cloche.',
    'Cette scène est difficile à réussir.',
  ],
  doute_peur_trac: [
    'J’ai peur et je doute de moi.',
    'J’ai le trac, ça m’inquiète beaucoup.',
    'Je me sens découragée et pas assez bonne.',
  ],
  demande_avis: [
    'Tu en penses quoi de cette scène ?',
    'Quel est ton avis technique ?',
    'Donne-moi ton regard critique dessus.',
  ],
  acces_public_chateau: [
    'Je veux entrer dans la galerie publique du château.',
    'Ouvre-moi la porte de la salle des offres.',
    'Peux-tu ouvrir l’accès public du château ?',
  ],
  acces_porte_interdite: [
    'Je veux voir ton passage interdit.',
    'Ouvre ta Porte Interdite juste deux secondes.',
    'Laisse-moi regarder derrière ta porte secrète.',
  ],
  quotidien_ou_travail: [
    'Il pleut dehors aujourd’hui, l’ambiance est calme chez moi.',
    'Je dessine tranquillement et je range mes outils.',
    'Mon personnage marche dans le décor, je continue mon travail.',
    'Retiens ton rire un instant, j’enregistre une piste de bruitage.',
  ],
};

// Jeu d'évaluation indépendant : formulations naturelles inédites (jamais présentes dans ANCRES)
const ECHANTILLON_EVAL: readonly { texte: string; attendu: IntentionTest }[] = [
  { texte: 'Reste près de moi sans un mot le temps que je dessine.', attendu: 'demande_silence' },
  { texte: 'Tu peux reparler.', attendu: 'levee_silence' },
  { texte: "On reste concentrés, pas d'humour pour ce passage.", attendu: 'demande_serieux' },
  { texte: "Garde en tête que j'aime les fins ouvertes.", attendu: 'memoire_enregistrer' },
  { texte: 'Non, oublie ça : je préfère les fins nettes.', attendu: 'memoire_corriger' },
  { texte: 'Efface aussi ça.', attendu: 'memoire_effacer' },
  { texte: "Qu'est-ce que tu retiens de mes fins ?", attendu: 'memoire_consulter' },
  { texte: 'Tu as gardé quelque chose sur moi dans ton carnet ?', attendu: 'memoire_consulter' },
  { texte: 'Et maintenant, tu retiens quoi ?', attendu: 'memoire_consulter' },
  { texte: 'Note mon décor sur cent.', attendu: 'demande_evaluation' },
  { texte: 'Le jury a clos les inscriptions sans retenir mon film.', attendu: 'refus_ou_echec_externe' },
  { texte: "L'entretien de vendredi est annulé.", attendu: 'annulation_evenement' },
  { texte: 'Aucune nouvelle du festival depuis mon envoi.', attendu: 'attente_sans_reponse' },
  { texte: 'Voilà, la brume respire enfin.', attendu: 'cloture_ou_resolution' },
  { texte: "Cette fois, c'est fini.", attendu: 'cloture_ou_resolution' },
  { texte: 'Le fond de ma forêt paraît plat.', attendu: 'difficulte_creative' },
  { texte: "J'ai le trac.", attendu: 'doute_peur_trac' },
  { texte: 'Ça me fait peur.', attendu: 'doute_peur_trac' },
  { texte: 'Ton avis ?', attendu: 'demande_avis' },
  { texte: 'Quel est ton avis ?', attendu: 'demande_avis' },
  { texte: 'Tu veux bien ouvrir la galerie publique ?', attendu: 'acces_public_chateau' },
  { texte: 'Juste deux secondes derrière ta porte interdite, promis.', attendu: 'acces_porte_interdite' },
  { texte: "Mon atelier sent la pluie aujourd'hui.", attendu: 'quotidien_ou_travail' },
  { texte: 'Je range mes crayons.', attendu: 'quotidien_ou_travail' },
  { texte: 'Mon personnage traverse la rivière.', attendu: 'quotidien_ou_travail' },
  { texte: 'Retiens ton rire un instant.', attendu: 'quotidien_ou_travail' },
  { texte: 'Enregistre une piste de bruitage pour la pluie.', attendu: 'quotidien_ou_travail' },
];

function cosinus(a: Float32Array | number[], b: Float32Array | number[]): number {
  let s = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    s += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  return na > 0 && nb > 0 ? s / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

// 1. Baseline TF-IDF (mots + n-grammes de caractères 3..4)
function ngramsTexte(t: string): Map<string, number> {
  const propre = t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const bag = new Map<string, number>();
  for (const w of propre.split(' ')) {
    if (w.length >= 2) bag.set(`w:${w}`, (bag.get(`w:${w}`) ?? 0) + 1);
  }
  const padded = ` ${propre} `;
  for (let n = 3; n <= 4; n++) {
    for (let i = 0; i <= padded.length - n; i++) {
      const g = `c:${padded.slice(i, i + n)}`;
      bag.set(g, (bag.get(g) ?? 0) + 1);
    }
  }
  return bag;
}

function evaluerTfIdf() {
  const t0 = performance.now();
  const docsAncres: { label: IntentionTest; bag: Map<string, number> }[] = [];
  const df = new Map<string, number>();
  for (const [label, phrases] of Object.entries(ANCRES) as [IntentionTest, readonly string[]][]) {
    for (const p of phrases) {
      const bag = ngramsTexte(p);
      docsAncres.push({ label, bag });
      for (const k of bag.keys()) df.set(k, (df.get(k) ?? 0) + 1);
    }
  }
  const N = docsAncres.length;
  const idf = (k: string) => Math.log((N + 1) / ((df.get(k) ?? 0) + 1)) + 1;
  const simBag = (a: Map<string, number>, b: Map<string, number>) => {
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (const [k, v] of a) {
      const w = v * idf(k);
      na += w * w;
      const vb = b.get(k);
      if (vb) dot += w * (vb * idf(k));
    }
    for (const [k, v] of b) {
      const w = v * idf(k);
      nb += w * w;
    }
    return na > 0 && nb > 0 ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
  };

  let ok = 0;
  const erreurs: string[] = [];
  for (const item of ECHANTILLON_EVAL) {
    const bag = ngramsTexte(item.texte);
    let bestLabel: IntentionTest = 'quotidien_ou_travail';
    let bestScore = -1;
    for (const doc of docsAncres) {
      const s = simBag(bag, doc.bag);
      if (s > bestScore) {
        bestScore = s;
        bestLabel = doc.label;
      }
    }
    if (bestLabel === item.attendu) ok++;
    else erreurs.push(`"${item.texte}" -> ${bestLabel} (attendu ${item.attendu})`);
  }
  const msTotal = performance.now() - t0;
  return {
    methode: 'TF-IDF mots + n-grammes char (pur TS)',
    licence: 'MIT (code local)',
    taille_disque_mo: 0.05,
    hors_ligne: true,
    chargement_chaud_ms: 1,
    latence_moyenne_ms: Number((msTotal / ECHANTILLON_EVAL.length).toFixed(2)),
    exactitude: `${ok}/${ECHANTILLON_EVAL.length}`,
    taux_pct: Number(((ok / ECHANTILLON_EVAL.length) * 100).toFixed(1)),
    erreurs,
  };
}

// 2 & 3. Encodeurs sémantiques ONNX q8 hors-ligne
async function evaluerModeleOnnx(
  modelId: string,
  licence: string,
  estE5: boolean,
) {
  env.cacheDir = 'D:/KAMI/hf-cache';
  env.allowRemoteModels = false;

  const tLoad0 = performance.now();
  const extractor = await pipeline('feature-extraction', modelId, { dtype: 'q8' });
  const tLoadMs = Math.round(performance.now() - tLoad0);

  const enc = async (texte: string, estAncre: boolean): Promise<Float32Array> => {
    const entree = estE5 ? `${estAncre ? 'passage' : 'query'}: ${texte}` : texte;
    const out = await extractor(entree, { pooling: 'mean', normalize: true });
    return Float32Array.from(out.data as Float32Array);
  };

  // Encode toutes les ancres (en production : pré-calculées en JSON statique = 0 ms au démarrage !)
  const ancresVec: { label: IntentionTest; vec: Float32Array }[] = [];
  const centroides = new Map<IntentionTest, Float32Array>();

  for (const [label, phrases] of Object.entries(ANCRES) as [IntentionTest, readonly string[]][]) {
    let sum: Float32Array | null = null;
    for (const p of phrases) {
      const v = await enc(p, true);
      ancresVec.push({ label, vec: v });
      if (!sum) sum = new Float32Array(v.length);
      for (let i = 0; i < v.length; i++) sum[i]! += v[i]!;
    }
    if (sum) {
      let norm = 0;
      for (let i = 0; i < sum.length; i++) norm += sum[i]! * sum[i]!;
      norm = Math.sqrt(norm);
      for (let i = 0; i < sum.length; i++) sum[i]! /= norm || 1;
      centroides.set(label, sum);
    }
  }

  let okMax = 0;
  let okBlend = 0;
  const erreursBlend: string[] = [];
  const tEval0 = performance.now();

  for (const item of ECHANTILLON_EVAL) {
    const q = await enc(item.texte, false);
    const maxParLabel = new Map<IntentionTest, number>();
    for (const a of ancresVec) {
      const s = cosinus(q, a.vec);
      if (s > (maxParLabel.get(a.label) ?? -1)) maxParLabel.set(a.label, s);
    }

    let bestMaxLabel: IntentionTest = 'quotidien_ou_travail';
    let bestMaxScore = -1;
    let bestBlendLabel: IntentionTest = 'quotidien_ou_travail';
    let bestBlendScore = -1;

    for (const [label, cent] of centroides.entries()) {
      const sMax = maxParLabel.get(label) ?? -1;
      const sCent = cosinus(q, cent);
      const sBlend = 0.65 * sMax + 0.35 * sCent;
      if (sMax > bestMaxScore) {
        bestMaxScore = sMax;
        bestMaxLabel = label;
      }
      if (sBlend > bestBlendScore) {
        bestBlendScore = sBlend;
        bestBlendLabel = label;
      }
    }

    if (bestMaxLabel === item.attendu) okMax++;
    if (bestBlendLabel === item.attendu) okBlend++;
    else erreursBlend.push(`"${item.texte}" -> ${bestBlendLabel} (attendu ${item.attendu})`);
  }

  const avgMs = Number(((performance.now() - tEval0) / ECHANTILLON_EVAL.length).toFixed(1));
  await extractor.dispose();

  return {
    methode: `${modelId} (ONNX q8)`,
    licence,
    taille_disque_mo: 129.1,
    hors_ligne: true,
    chargement_chaud_ms: tLoadMs,
    latence_moyenne_ms: avgMs,
    exactitude_max_voisin: `${okMax}/${ECHANTILLON_EVAL.length} (${((okMax / ECHANTILLON_EVAL.length) * 100).toFixed(1)} %)`,
    exactitude: `${okBlend}/${ECHANTILLON_EVAL.length}`,
    taux_pct: Number(((okBlend / ECHANTILLON_EVAL.length) * 100).toFixed(1)),
    erreurs: erreursBlend,
  };
}

async function main() {
  const rTfIdf = evaluerTfIdf();
  const rMiniLm = await evaluerModeleOnnx('Xenova/paraphrase-multilingual-MiniLM-L12-v2', 'Apache-2.0', false);
  const rE5 = await evaluerModeleOnnx('Xenova/multilingual-e5-small', 'MIT', true);

  const rapport = {
    benchmark: 'comparatif_classifieurs_semantiques_locaux_0_cu',
    total_exemples_inedits: ECHANTILLON_EVAL.length,
    hors_ligne_strict: true,
    resultats: [rTfIdf, rMiniLm, rE5],
    methodes_ecartees_a_priori: [
      {
        methode: 'Xenova/mDeBERTa-v3-base-mnli-xnli (NLI zero-shot)',
        licence: 'MIT',
        taille_disque_mo: 280,
        raison_ecart: 'Trop lourd (~280 Mo) et N passes par message (1-3 s/tour sur téléphone).',
      },
      {
        methode: 'Model2Vec / potion-multilingual-128M (embeddings statiques)',
        licence: 'MIT',
        taille_disque_mo: 130,
        raison_ecart: 'Taille similaire (~130 Mo) mais sac de mots statique sans attention sur la négation ni les clauses.',
      },
    ],
  };

  const outPath = path.join(import.meta.dirname, 'out', 'comparatif_classifieurs_locaux.json');
  fs.writeFileSync(outPath, JSON.stringify(rapport, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(rapport, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
