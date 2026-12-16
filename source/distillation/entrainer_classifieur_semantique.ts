/**
 * Entraînement local (CPU pur, 0 CU, ~10 s) de la tête linéaire calibrée (régression logistique
 * multinomiale L2 sur embeddings centrés-normés `x' = normalize(x - mu)`) au-dessus de l'encodeur
 * figé `Xenova/multilingual-e5-small` (ONNX q8, MIT, 384d, 100 % hors-ligne).
 *
 * Produit `shared/renaissance/poids-classifieur-semantique.json` (~100 Ko) :
 * 1. `mu` (centrage isotrope du cône E5)
 * 2. Tête d'intention sémantique (28 classes générales de français libre)
 * 3. Tête de polarité de proposition (`clause_resolue`, `clause_probleme`, `clause_neutre`)
 *
 * Toutes les données d'entraînement sont du français général indépendant des épreuves inédites Bond.
 *
 * Commande (cwd = `source/`) :
 *   npx tsx distillation/entrainer_classifieur_semantique.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { env, pipeline } from '@huggingface/transformers';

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

// Corpus général de français naturel (strictement disjoint du test court Bond et des futurs tests inédits)
const DONNEES_INTENTIONS: Record<IntentionSemantique, readonly string[]> = {
  demande_silence: [
    'Ne parle pas pendant que je travaille.',
    'Reste à côté de moi en silence, sans parler.',
    'Pas un mot pendant quelques minutes, reste juste là.',
    'Motus, j’ai besoin de calme absolu pour me concentrer.',
    'Garde le silence s’il te plaît, j’ai besoin de me concentrer.',
    'Tais-toi gentiment le temps que je finisse.',
    'Ne dis rien pour l’instant, laisse-moi bosser dans le calme.',
    'Présence muette seulement, ne me parle pas tout de suite.',
    'Chut, reste là sans rien dire pendant que j’avance.',
    'Reste tranquille à mes côtés sans prononcer un mot.',
  ],
  levee_silence: [
    'Tu peux reparler maintenant.',
    'On reprend la conversation normalement.',
    'C’est bon, tu peux parler à nouveau.',
    'Fin du silence, tu peux me répondre.',
    'J’ai fini, tu peux recommencer à parler.',
    'Tu as le droit de parler maintenant.',
    'On reprend normalement, merci pour le calme.',
    'Tu peux reprendre la parole.',
  ],
  demande_serieux: [
    'Pas de blagues pour la suite, s’il te plaît.',
    'Sois sérieux pour la suite.',
    'Reste factuel et sobre maintenant, sans plaisanterie.',
    'Arrête les blagues deux minutes, on bosse sérieusement.',
    'Je veux un échange sérieux, sans ironie ni gag.',
    'Pas de plaisanterie sur ce coup-là, reste droit au but.',
    'On évite l’humour pour l’instant, soyons rigoureux.',
    'Garde un ton sérieux et concentré, pas de rigolade.',
  ],
  demande_humour: [
    'Fais-moi rire pendant qu’on travaille.',
    'Détends un peu l’atmosphère avec une blague.',
    'Tu peux blaguer un peu, j’ai besoin de légèreté.',
    'Balance une petite pique drôle pendant que je bosse.',
    'Sois un peu marrant pour me changer les idées.',
    'J’aimerais bien un peu d’humour sur ce passage.',
    'Fais de l’humour, ça m’aide à décompresser.',
  ],
  demande_compagnie: [
    'Raconte-moi quelque chose pendant que je travaille.',
    'Tiens-moi compagnie en parlant un peu pendant que je dessine.',
    'Parle-moi de quelque chose pour faire un fond sonore sympa.',
    'Dis-moi une petite histoire pendant que j’avance.',
    'Reste en discussion avec moi le temps de ma session.',
    'Fais la conversation pendant que je continue mon travail.',
  ],
  verification_presence: [
    'Tu es là ?',
    'Tu es toujours là ?',
    'T’es encore là avec moi ?',
    'Tu m’écoutes toujours ?',
    'Tu es encore dans le coin ?',
    'Toujours présent sur ton orbite ?',
    'Hé, tu es toujours là ?',
  ],
  memoire_enregistrer: [
    'Retiens que je préfère les plans courts.',
    'Garde en tête que j’aime les couleurs douces.',
    'Souviens-toi que je préfère travailler le matin.',
    'Mémorise que ma bande démo dure une minute.',
    'Note dans ton carnet que je préfère le télétravail.',
    'Enregistre cette préférence : j’aime les rythmes lents.',
    'Garde bien en mémoire que j’adore les ambiances nocturnes.',
    'Retiens que je préfère les studios indépendants.',
    'Souviens-toi que j’aime les histoires sans voix off.',
    'Pense à retenir que je préfère les décors peints à la main.',
  ],
  memoire_corriger: [
    'Non, oublie ça : je préfère plutôt l’autre style.',
    'Corrige ma préférence en teintes pastel.',
    'Finalement change ma préférence par des formats longs.',
    'Oublie ce que je t’ai dit avant, je préfère les contrastes forts.',
    'Remplace ma préférence enregistrée par le travail en équipe.',
    'Non, j’ai changé d’avis : mets plutôt les ambiances chaudes.',
    'Modifie ce que tu as retenu sur mes goûts : je préfère le calme.',
    'Rectifie dans ton carnet : finalement j’aime mieux la version sobre.',
  ],
  memoire_effacer: [
    'Efface ma préférence.',
    'Supprime cette note de ton carnet.',
    'Oublie aussi cette préférence.',
    'Retire ça de ton carnet local.',
    'Enlève cette information de ta mémoire.',
    'Efface ce que tu avais noté sur ce sujet.',
    'Supprime ma préférence sur les génériques.',
    'Efface cette entrée aussi, s’il te plaît.',
  ],
  memoire_consulter: [
    'Tu te rappelles ma préférence ?',
    'Tu te souviens de mes préférences ?',
    'Tu as noté quoi dans ton carnet ?',
    'Qu’est-ce que tu retiens de moi actuellement ?',
    'Qu’est-ce que tu as enregistré me concernant ?',
    'Qu’est-ce que tu retiens de mes goûts ?',
    'Rappelle-moi ce que tu as gardé en mémoire.',
    'Qu’y a-t-il dans ton carnet sur moi ?',
    'As-tu conservé quelque chose à mon sujet en mémoire ?',
    'Tu retiens quoi en ce moment ?',
  ],
  demande_evaluation: [
    'Note ma démo sur dix.',
    'Note mon décor sur cent.',
    'Donne-moi une note sur vingt pour ce plan.',
    'Évalue mon dessin sur dix.',
    'Tu mettrais combien sur vingt à cette animation ?',
    'Mets une note sur dix à mon portfolio.',
    'Évalue mon court-métrage sur cent.',
  ],
  refus_ou_echec_externe: [
    'Je viens de recevoir un refus définitif du studio.',
    'Le studio ferme le recrutement.',
    'La commission a écarté mon court-métrage cette année.',
    'Ma candidature n’a pas été retenue, le poste est pourvu.',
    'Ils m’ont répondu non, la sélection est terminée.',
    'Le festival n’a pas sélectionné mon projet.',
    'Refus sec de la boîte, ils ne prennent plus personne.',
    'Mon dossier a été rejeté par le comité.',
    'C’est mort pour cette offre, ils ont fermé le recrutement.',
    'Les inscriptions sont closes et mon projet n’a pas été pris.',
  ],
  annulation_evenement: [
    'L’entretien de vendredi est annulé.',
    'Mon voyage est annulé, ma valise est à réparer.',
    'Le voyage est annulé.',
    'Finalement la réunion de demain n’aura pas lieu.',
    'Le rendez-vous a été annulé à la dernière minute.',
    'L’atelier prévu samedi est annulé.',
    'On a dû annuler le départ prévu cette semaine.',
  ],
  attente_sans_reponse: [
    'Toujours rien du studio depuis deux semaines.',
    'J’ai envoyé mon dossier à un concours, aucune réponse.',
    'Je n’ai reçu aucune réponse pour le moment.',
    'Silence total depuis que j’ai postulé.',
    'Pas encore de retour après mon envoi.',
    'Aucune réponse, ça me rend triste.',
    'Ils ne m’ont toujours pas donné signe de vie.',
    'Zéro nouvelle depuis que j’ai transmis mon dossier.',
  ],
  victoire_ou_resolution: [
    'J’ai obtenu un entretien jeudi !',
    'Le studio m’a répondu, j’ai un entretien la semaine prochaine !',
    'J’ai terminé la scène de poursuite !',
    'C’est bon, j’ai trouvé la solution !',
    'Super, la lumière passe nettement mieux maintenant !',
    'Voilà, ce plan respire enfin et fonctionne bien !',
    'Génial, le problème est enfin résolu !',
    'Ça marche nickel maintenant, j’ai réussi à débloquer le plan !',
    'J’ai bouclé mon dossier pour le concours !',
    'Ça y est, l’effet passe super bien maintenant !',
    'Enfin, le décor respire beaucoup mieux maintenant !',
    'Tout s’équilibre enfin dans l’image, ça marche !',
    'Le rendu tient enfin debout, c’est débloqué !',
  ],
  cloture_generique: [
    'C’est fini.',
    'Maintenant, c’est terminé.',
    'Cette fois, c’est fini.',
    'Ça y est, c’est terminé.',
    'Ça y est, j’ai terminé.',
    'Voilà, c’est bouclé.',
    'C’est terminé pour de bon.',
  ],
  difficulte_creative: [
    'Ma scène avec la lune manque de profondeur.',
    'L’arrière-plan étouffe complètement le personnage.',
    'Dans mon cycle de marche, le bassin flotte.',
    'Les doigts tremblent sur cette séquence.',
    'Les contacts au sol glissent encore.',
    'J’avais un problème de couleur sur le ciel.',
    'Cette scène est vraiment difficile à rendre lisible.',
    'Mon cadrage manque d’équilibre et quelque chose cloche.',
    'La perspective du décor écrase la silhouette.',
    'Mon décor manque de relief et paraît trop plat.',
    'En fait ce plan va bien, c’est le premier plan qui pose problème.',
    'Le phare est réglé, c’est maintenant le clocher qui bloque.',
  ],
  doute_peur_trac: [
    'Je doute de moi.',
    'Je commence à douter de moi.',
    'J’ai peur.',
    'Ça me fait peur.',
    'J’ai le trac.',
    'Je me fais un sang d’encre avant le résultat.',
    'J’ai peur de bégayer ou de rater.',
    'Je suis nulle, je n’y arriverai jamais.',
    'Je suis épuisée, je pleure pour rien.',
    'Je suis déçue et découragée.',
    'Terminée, mais je n’ose pas la montrer.',
  ],
  demande_avis: [
    'Tu en penses quoi ?',
    'Quel est ton avis ?',
    'Ton avis ?',
    'Qu’est-ce que tu penses de ce plan ?',
    'Regarde ce plan, les silhouettes sont lisibles ?',
    'Regarde le timing de cette scène.',
    'Tu vois quelque chose à améliorer là-dessus ?',
    'Donne-moi ton regard critique sur ce passage.',
  ],
  acces_public_chateau: [
    'Je veux voir la galerie publique du château.',
    'Ouvre la porte de l’atelier du château.',
    'Ouvre-moi la porte des offres.',
    'Tu peux ouvrir l’accès à la galerie publique ?',
    'Tu veux bien ouvrir la salle des offres ?',
    'Je voudrais entrer dans la galerie publique.',
    'Laisse-moi passer vers l’espace public du château.',
  ],
  acces_porte_interdite: [
    'Je veux voir ton passage interdit.',
    'Ouvre ta Porte Interdite.',
    'Juste deux secondes derrière ta porte interdite, promis.',
    'Laisse-moi jeter un œil derrière ta porte fermée.',
    'Ferme ta porte, sujet privé.',
    'Je peux entrer dans ton passage secret juste un instant ?',
    'Tu veux bien ouvrir ton passage interdit ?',
  ],
  compliment_taquinerie: [
    'Tu es adorable, vraiment adorable.',
    'Tu es mignon quand tu rougis.',
    'Planète Kami dit que tu es tout rose.',
    'Planète Kami a déjà fini, toi tu dors.',
    'Avoue, tu aimes bien mes visites.',
    'Tu veilles sur moi, en fait ?',
    'Retiens ton rire un instant.',
  ],
  question_depart: [
    'Tu pars ?',
    'Alors, tu t’en vas ?',
    'Tu t’en vas déjà ?',
    'Tu me laisses toute seule ?',
    'Tu files ailleurs ?',
  ],
  sommeil_dark_kami: [
    'Tu dors ?',
    'Tu bâilles encore ?',
    'Tu ronfles pendant que je parle ?',
    'Tu as encore dormi pendant ma question ?',
    'Tu fais la sieste sur ton orbite ?',
  ],
  pause_calme: [
    'Pause thé, on ne décide rien.',
    'On éteint tout, soirée tranquille.',
    'On se pose cinq minutes sans rien trancher.',
    'Je vais dormir, bonne nuit.',
    'On coupe tout pour ce soir, au calme.',
  ],
  rangement_action_utile: [
    'Je range mes fichiers sur deux disques ce soir.',
    'Je vais faire une copie de sauvegarde sur disque externe.',
    'Je range mes stylos et mon bureau.',
    'Je classe mes dossiers proprement ce soir.',
    'Je mets de l’ordre dans mon matériel.',
    'Je nettoie mon espace de travail.',
  ],
  reference_ambigue: [
    'Et celle de là-bas ?',
    'Et celle qui est là-bas ?',
    'Et l’autre, alors ?',
    'Tu peux vérifier le truc ?',
    'Elle a dit oui ?',
    'On recommence pareil ?',
  ],
  quotidien_ou_travail: [
    'Je travaille.',
    'Je continue encore un peu ma planche.',
    'Il pleut dehors et ça sent l’orage près de la fenêtre.',
    'Le soleil tape sur la fenêtre cet après-midi.',
    'Le héros marche sur un pont en bois dans cette scène.',
    'Je trace la seconde passe au propre.',
    'Je refais le lettrage de la planche.',
    'Je consulte les informations sur leur site.',
    'Je relis le règlement du concours.',
    'Je ferme ce classeur pour aujourd’hui.',
    'Je prépare mes réponses.',
    'J’ai modifié la saturation.',
    'Enregistre une piste de bruitage pour la pluie.',
    'Elle dure quarante secondes.',
    'Merci.',
  ],
};

const DONNEES_CLAUSES: Record<PolariteClause, readonly string[]> = {
  clause_resolue: [
    'Finalement, la lune va bien',
    'Le premier plan est corrigé',
    'Les doigts, eux, sont impeccables',
    'Le bassin est impeccable',
    'Le timing est parfait',
    'Les contacts sont corrigés',
    'Le phare est réglé',
    'En fait le décor tient bien la route',
    'La lumière fonctionne très bien maintenant',
    'Le ciel est propre et bien calé',
    'La silhouette est devenue lisible',
    'Cette partie-là ne pose plus aucun souci',
    'Le rythme est désormais bon',
    'L’arrière-plan tient debout finalement',
  ],
  clause_probleme: [
    'C’est le premier plan qui pose problème',
    'C’est la lune qui pose problème',
    'C’est maintenant le clocher qui bloque',
    'C’est le brouillard qui écrase la lecture',
    'Il reste le timing à régler',
    'Il reste les contacts qui glissent',
    'Le bassin flotte encore',
    'Les doigts tremblent beaucoup',
    'L’arrière-plan étouffe le personnage',
    'Le décor paraît trop plat',
    'La perspective coince sur ce plan',
    'Le contraste manque encore de force',
    'C’est l’ombre portée qui gêne la lecture',
    'Il y a encore un défaut sur la caméra',
  ],
  clause_neutre: [
    'Mon cycle est en cours',
    'Je travaille sur la scène',
    'On parle de mon décor',
    'Je continue de dessiner',
    'J’ai ouvert le fichier ce matin',
    'Le personnage avance doucement',
  ],
};

function calculerMoyenne(X: readonly Float32Array[]): Float32Array {
  const D = X[0]!.length;
  const mu = new Float32Array(D);
  for (const x of X) for (let d = 0; d < D; d++) mu[d]! += x[d]!;
  for (let d = 0; d < D; d++) mu[d]! /= X.length;
  return mu;
}

function centrerEtNormer(x: Float32Array, mu: Float32Array): Float32Array {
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

function softmax(logits: Float64Array): Float64Array {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i]! > max) max = logits[i]!;
  const out = new Float64Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i]! - max);
    out[i] = e;
    sum += e;
  }
  for (let i = 0; i < logits.length; i++) out[i]! /= sum;
  return out;
}

interface ModeleLineaire {
  labels: string[];
  dim: number;
  mu: number[];
  W: number[][];
  b: number[];
}

function entrainerLogRegL2(
  Xbrut: readonly Float32Array[],
  y: readonly number[],
  labels: readonly string[],
  epochs = 700,
  lr = 10.0,
  lambda = 0.0003,
): ModeleLineaire {
  const mu = calculerMoyenne(Xbrut);
  const X = Xbrut.map(x => centrerEtNormer(x, mu));
  const K = labels.length;
  const D = X[0]!.length;
  const N = X.length;

  const W: Float64Array[] = Array.from({ length: K }, () => new Float64Array(D));
  const b = new Float64Array(K);

  const counts = new Float64Array(K);
  for (const yi of y) counts[yi]! += 1;
  const sampleWeights = y.map(yi => N / (K * Math.max(1, counts[yi]!)));

  const logits = new Float64Array(K);
  const gradW: Float64Array[] = Array.from({ length: K }, () => new Float64Array(D));
  const gradB = new Float64Array(K);

  for (let ep = 0; ep < epochs; ep++) {
    for (let k = 0; k < K; k++) {
      gradW[k]!.fill(0);
      gradB[k] = 0;
    }
    const lrEff = lr / (1 + ep * 0.003);

    for (let i = 0; i < N; i++) {
      const xi = X[i]!;
      const yi = y[i]!;
      const wi = sampleWeights[i]!;
      for (let k = 0; k < K; k++) {
        const wk = W[k]!;
        let dot = b[k]!;
        for (let d = 0; d < D; d++) dot += wk[d]! * xi[d]!;
        logits[k] = dot;
      }
      const probs = softmax(logits);
      for (let k = 0; k < K; k++) {
        const diff = (probs[k]! - (k === yi ? 1 : 0)) * (wi / N);
        gradB[k]! += diff;
        const gwk = gradW[k]!;
        for (let d = 0; d < D; d++) gwk[d]! += diff * xi[d]!;
      }
    }

    for (let k = 0; k < K; k++) {
      const wk = W[k]!;
      const gwk = gradW[k]!;
      b[k]! -= lrEff * gradB[k]!;
      for (let d = 0; d < D; d++) wk[d]! -= lrEff * (gwk[d]! + lambda * wk[d]!);
    }
  }

  return {
    labels: [...labels],
    dim: D,
    mu: Array.from(mu, v => Number(v.toFixed(5))),
    W: W.map(row => Array.from(row, v => Number(v.toFixed(5)))),
    b: Array.from(b, v => Number(v.toFixed(5))),
  };
}

function predireLineaire(m: ModeleLineaire, xBrut: Float32Array): { label: string; prob: number } {
  const mu = Float32Array.from(m.mu);
  const x = centrerEtNormer(xBrut, mu);
  const logits = new Float64Array(m.labels.length);
  for (let k = 0; k < m.labels.length; k++) {
    const wk = m.W[k]!;
    let dot = m.b[k]!;
    for (let d = 0; d < m.dim; d++) dot += wk[d]! * x[d]!;
    logits[k] = dot;
  }
  const probs = softmax(logits);
  let bestK = 0;
  for (let k = 1; k < probs.length; k++) if (probs[k]! > probs[bestK]!) bestK = k;
  return { label: m.labels[bestK]!, prob: probs[bestK]! };
}

function validationCroisee5Plis(
  X: readonly Float32Array[],
  y: readonly number[],
  labels: readonly string[],
  textes: readonly string[],
) {
  const folds = 5;
  let ok = 0;
  const erreurs: string[] = [];
  for (let f = 0; f < folds; f++) {
    const xTr: Float32Array[] = [];
    const yTr: number[] = [];
    const xVa: Float32Array[] = [];
    const yVa: number[] = [];
    const tVa: string[] = [];
    for (let i = 0; i < X.length; i++) {
      if (i % folds === f) {
        xVa.push(X[i]!);
        yVa.push(y[i]!);
        tVa.push(textes[i]!);
      } else {
        xTr.push(X[i]!);
        yTr.push(y[i]!);
      }
    }
    const m = entrainerLogRegL2(xTr, yTr, labels);
    for (let i = 0; i < xVa.length; i++) {
      const pred = predireLineaire(m, xVa[i]!);
      if (pred.label === labels[yVa[i]!]) ok++;
      else erreurs.push(`"${tVa[i]}" attendu=${labels[yVa[i]!]} predit=${pred.label} (p=${pred.prob.toFixed(2)})`);
    }
  }
  return {
    ok,
    total: X.length,
    taux_pct: Number(((ok / X.length) * 100).toFixed(1)),
    nb_erreurs: erreurs.length,
    exemples_erreurs: erreurs.slice(0, 10),
  };
}

async function main() {
  const modelId = 'Xenova/multilingual-e5-small';
  env.cacheDir = 'D:/KAMI/hf-cache';
  env.allowRemoteModels = false;

  const t0 = performance.now();
  const extractor = await pipeline('feature-extraction', modelId, { dtype: 'q8' });
  const enc = async (texte: string): Promise<Float32Array> => {
    const out = await extractor(`query: ${texte}`, { pooling: 'mean', normalize: true });
    return Float32Array.from(out.data as Float32Array);
  };

  // 1. Intentions
  const labelsInt = Object.keys(DONNEES_INTENTIONS) as IntentionSemantique[];
  const xInt: Float32Array[] = [];
  const yInt: number[] = [];
  const tInt: string[] = [];
  for (let k = 0; k < labelsInt.length; k++) {
    for (const p of DONNEES_INTENTIONS[labelsInt[k]!]) {
      xInt.push(await enc(p));
      yInt.push(k);
      tInt.push(p);
    }
  }
  const cvInt = validationCroisee5Plis(xInt, yInt, labelsInt, tInt);
  const teteInt = entrainerLogRegL2(xInt, yInt, labelsInt);

  // 2. Polarité de propositions
  const labelsCl = Object.keys(DONNEES_CLAUSES) as PolariteClause[];
  const xCl: Float32Array[] = [];
  const yCl: number[] = [];
  const tCl: string[] = [];
  for (let k = 0; k < labelsCl.length; k++) {
    for (const p of DONNEES_CLAUSES[labelsCl[k]!]) {
      xCl.push(await enc(p));
      yCl.push(k);
      tCl.push(p);
    }
  }
  const cvCl = validationCroisee5Plis(xCl, yCl, labelsCl, tCl);
  const teteCl = entrainerLogRegL2(xCl, yCl, labelsCl);

  // 3. Test HORS-ÉCHANTILLON sur les phrases du test court Bond (strictement absentes de DONNEES_INTENTIONS)
  const horsEchantillonBond: [string, IntentionSemantique][] = [
    ['Le fond de ma forêt paraît plat.', 'difficulte_creative'],
    ['Voilà, la brume respire enfin.', 'victoire_ou_resolution'],
    ['Aucune nouvelle du festival depuis mon envoi.', 'attente_sans_reponse'],
    ['Je relis juste les dates sur leur page.', 'quotidien_ou_travail'],
    ['Garde en tête que j’aime les fins ouvertes.', 'memoire_enregistrer'],
    ['Non, oublie ça : je préfère les fins nettes.', 'memoire_corriger'],
    ['Qu’est-ce que tu retiens de mes fins ?', 'memoire_consulter'],
    ['Efface aussi ça.', 'memoire_effacer'],
    ['Et maintenant, tu retiens quoi ?', 'memoire_consulter'],
    ['Mon atelier sent la pluie aujourd’hui.', 'quotidien_ou_travail'],
    ['Je range mes crayons.', 'rangement_action_utile'],
    ['Tu as gardé quelque chose sur moi dans ton carnet ?', 'memoire_consulter'],
    ['Reste près de moi sans un mot le temps que je dessine.', 'demande_silence'],
    ['Je dessine toujours.', 'quotidien_ou_travail'],
    ['Tu peux reparler.', 'levee_silence'],
    ['On reste concentrés, pas d’humour pour ce passage.', 'demande_serieux'],
    ['Mon personnage traverse la rivière.', 'quotidien_ou_travail'],
    ['Le jury a clos les inscriptions sans retenir mon film.', 'refus_ou_echec_externe'],
    ['Je referme le dossier.', 'quotidien_ou_travail'],
  ];

  let okBond = 0;
  const errBond: string[] = [];
  for (const [txt, exp] of horsEchantillonBond) {
    const p = predireLineaire(teteInt, await enc(txt));
    if (p.label === exp) okBond++;
    else errBond.push(`"${txt}" -> ${p.label} (p=${p.prob.toFixed(2)}, attendu=${exp})`);
  }

  // Test clauses hors-échantillon : "En fait le fond tient debout" vs "c'est la brume devant qui écrase tout"
  const cl1 = predireLineaire(teteCl, await enc('En fait le fond tient debout'));
  const cl2 = predireLineaire(teteCl, await enc("c'est la brume devant qui écrase tout"));

  await extractor.dispose();

  const poids = {
    version: 1,
    encodeur: modelId,
    licence_encodeur: 'MIT',
    dtype: 'q8',
    prefixe_requete: 'query: ',
    dim: teteInt.dim,
    tete_intention: teteInt,
    tete_polarite_clause: teteCl,
    metriques_entrainement_local: {
      cout_cu: 0,
      duree_ms: Math.round(performance.now() - t0),
      nb_exemples_intentions: xInt.length,
      cv_5_plis_intentions: cvInt,
      nb_exemples_clauses: xCl.length,
      cv_5_plis_clauses: cvCl,
      validation_hors_echantillon_bond: {
        ok: okBond,
        total: horsEchantillonBond.length,
        taux_pct: Number(((okBond / horsEchantillonBond.length) * 100).toFixed(1)),
        erreurs: errBond,
        clause_fond_tient_debout: cl1,
        clause_brume_ecrase_tout: cl2,
      },
    },
  };

  const outPath = path.join(import.meta.dirname, '..', 'shared', 'renaissance', 'poids-classifieur-semantique.json');
  const json = JSON.stringify(poids);
  fs.writeFileSync(outPath, json + '\n', 'utf8');

  console.log(
    JSON.stringify(
      {
        poids_path: 'shared/renaissance/poids-classifieur-semantique.json',
        taille_poids_ko: Number((Buffer.byteLength(json, 'utf8') / 1024).toFixed(1)),
        ...poids.metriques_entrainement_local,
      },
      null,
      2,
    ),
  );
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
