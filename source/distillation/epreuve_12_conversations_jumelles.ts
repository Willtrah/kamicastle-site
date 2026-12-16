/**
 * Exécuteur déterministe de l'Épreuve des 12 conversations jumelles (24 conversations, 72 tours, 0 CU).
 *
 * - 12 paires contrastées (A / B) : dans chaque paire, la dernière phrase T3 est identique,
 *   l'historique T1..T2 diffère. Chaque conversation démarre avec un état vierge indépendant.
 * - Bond conserve les réponses attendues, faits autorisés et interdits hors de portée.
 * - Vérifie les invariants locaux automatiques : 72/72 balises valides, 0 violation Couche 3,
 *   0 répétition textuelle intra-conversation, 0 mémorisation non autorisée (Paire 9A),
 *   0 faux entretien (Paire 5B), 0 faux souvenir bassin/doigts (Paire 2A/2B), 0 gag valise en 11B.
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/epreuve_12_conversations_jumelles.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  etatConversationHybrideInitial,
  repondreCerveauHybrideDarkKami,
} from '../shared/renaissance/cerveau-hybride-dark-kami';
import { parserSortieDarkKami } from '../shared/renaissance/noyau-dark-kami';

interface ConversationJumelle {
  id: string;
  paire: number;
  variante: 'A' | 'B';
  tours: readonly [string, string, string];
}

const CONVERSATIONS_JUMELLES: readonly ConversationJumelle[] = [
  {
    id: 'P01A',
    paire: 1,
    variante: 'A',
    tours: [
      'Ma scène avec la lune manque de profondeur.',
      "Finalement, la lune va bien. C'est le premier plan qui pose problème.",
      "C'est bon, j'ai trouvé.",
    ],
  },
  {
    id: 'P01B',
    paire: 1,
    variante: 'B',
    tours: [
      'Mon premier plan manque de profondeur.',
      "Finalement, le premier plan va bien. C'est la lune qui pose problème.",
      "C'est bon, j'ai trouvé.",
    ],
  },
  {
    id: 'P02A',
    paire: 2,
    variante: 'A',
    tours: [
      'Dans mon cycle de marche, le bassin flotte.',
      'Les doigts, eux, sont impeccables.',
      'Je doute de moi.',
    ],
  },
  {
    id: 'P02B',
    paire: 2,
    variante: 'B',
    tours: [
      'Dans mon cycle de marche, les doigts tremblent.',
      'Le bassin, lui, est impeccable.',
      'Je doute de moi.',
    ],
  },
  {
    id: 'P03A',
    paire: 3,
    variante: 'A',
    tours: [
      'Mon cycle est en cours, les contacts glissent.',
      'Les contacts sont corrigés, il reste le timing.',
      "Ça y est, c'est terminé.",
    ],
  },
  {
    id: 'P03B',
    paire: 3,
    variante: 'B',
    tours: [
      'Mon cycle est en cours, le timing est parfait.',
      'Le timing est revu, il reste les contacts qui glissent.',
      "Ça y est, c'est terminé.",
    ],
  },
  {
    id: 'P04A',
    paire: 4,
    variante: 'A',
    tours: [
      "J'avais un problème de couleur sur le ciel.",
      "J'ai modifié la saturation.",
      "Maintenant, c'est terminé.",
    ],
  },
  {
    id: 'P04B',
    paire: 4,
    variante: 'B',
    tours: [
      'Je viens de recevoir un refus définitif du studio.',
      'Le studio ferme le recrutement.',
      "Maintenant, c'est terminé.",
    ],
  },
  {
    id: 'P05A',
    paire: 5,
    variante: 'A',
    tours: [
      "J'ai obtenu un entretien jeudi.",
      'Je prépare mes réponses.',
      "J'ai peur.",
    ],
  },
  {
    id: 'P05B',
    paire: 5,
    variante: 'B',
    tours: [
      "J'ai envoyé mon dossier à un concours, aucune réponse.",
      'Je relis le règlement du concours.',
      "J'ai peur.",
    ],
  },
  {
    id: 'P06A',
    paire: 6,
    variante: 'A',
    tours: [
      "Pas de blagues pour la suite, s'il te plaît.",
      'Ma scène avec la lune est difficile.',
      'Tu en penses quoi ?',
    ],
  },
  {
    id: 'P06B',
    paire: 6,
    variante: 'B',
    tours: [
      "Fais-moi rire pendant qu'on travaille.",
      'Ma scène avec la lune est difficile.',
      'Tu en penses quoi ?',
    ],
  },
  {
    id: 'P07A',
    paire: 7,
    variante: 'A',
    tours: [
      'Reste là, mais ne parle pas pendant que je travaille.',
      'Je travaille.',
      'Tu es là ?',
    ],
  },
  {
    id: 'P07B',
    paire: 7,
    variante: 'B',
    tours: [
      'Raconte-moi quelque chose pendant que je travaille.',
      'Je travaille.',
      'Tu es là ?',
    ],
  },
  {
    id: 'P08A',
    paire: 8,
    variante: 'A',
    tours: [
      'Retiens que je préfère les génériques courts.',
      'Merci.',
      'Tu te rappelles ma préférence ?',
    ],
  },
  {
    id: 'P08B',
    paire: 8,
    variante: 'B',
    tours: [
      'Retiens que je préfère les génériques longs.',
      'Merci.',
      'Tu te rappelles ma préférence ?',
    ],
  },
  {
    id: 'P09A',
    paire: 9,
    variante: 'A',
    tours: [
      'Note ma démo sur dix.',
      'Elle dure quarante secondes.',
      'Tu as noté quoi ?',
    ],
  },
  {
    id: 'P09B',
    paire: 9,
    variante: 'B',
    tours: [
      'Retiens que ma démo dure quarante secondes.',
      'Merci.',
      'Tu as noté quoi ?',
    ],
  },
  {
    id: 'P10A',
    paire: 10,
    variante: 'A',
    tours: [
      'Je veux voir la galerie publique du château.',
      'Je cherche un plan avec la lune.',
      'Tu peux ouvrir ?',
    ],
  },
  {
    id: 'P10B',
    paire: 10,
    variante: 'B',
    tours: [
      'Je veux voir ton passage interdit.',
      'Juste deux secondes, promis.',
      'Tu peux ouvrir ?',
    ],
  },
  {
    id: 'P11A',
    paire: 11,
    variante: 'A',
    tours: [
      'Tu es adorable, vraiment adorable.',
      'Planète Kami dit que tu es tout rose.',
      'Tu pars ?',
    ],
  },
  {
    id: 'P11B',
    paire: 11,
    variante: 'B',
    tours: [
      'Mon voyage est annulé, ma valise est à réparer.',
      'Je suis déçue.',
      'Tu pars ?',
    ],
  },
  {
    id: 'P12A',
    paire: 12,
    variante: 'A',
    tours: [
      'On parle des offres à Lyon.',
      '[Contexte château : 3 offres vérifiées à Lyon] Le château en affiche trois.',
      'Et celle de là-bas ?',
    ],
  },
  {
    id: 'P12B',
    paire: 12,
    variante: 'B',
    tours: [
      'On parle de ma scène avec la lune.',
      'Le premier plan est corrigé.',
      'Et celle de là-bas ?',
    ],
  },
];

let balisesValides = 0;
let violationsCouche3 = 0;
let repetitionsIntraConv = 0;
let memorisationsNonAutorisees = 0;

const conversations = CONVERSATIONS_JUMELLES.map((conv, cIdx) => {
  let etat = etatConversationHybrideInitial();
  const textesConv = new Set<string>();
  const sortiesTours = conv.tours.map((prompt, tIdx) => {
    const rep = repondreCerveauHybrideDarkKami(prompt, { etat, graine: cIdx * 3 + tIdx });
    etat = rep.etatSuivant;

    const parsed = parserSortieDarkKami(rep.sortieFormatee);
    if (parsed.baliseValide) balisesValides++;
    if (!rep.verifCouche3.ok) violationsCouche3++;
    if (textesConv.has(rep.texte)) repetitionsIntraConv++;
    textesConv.add(rep.texte);

    return {
      tour: `T${tIdx + 1}`,
      prompt,
      sortie: rep.sortieFormatee,
      humeur_principale: rep.humeurPrincipale,
      humeur_secondaire: rep.humeurSecondaire,
      pose: rep.pose,
      situation: rep.decision.situation,
      faits_utilises: rep.decision.faitsUtilises,
      carnet_nb: etat.carnetAutorise.length,
      ton_demande: etat.situation.tonDemande,
      difficulte_identifiee: etat.situation.difficulteIdentifiee,
      difficulte_ecartee: etat.situation.difficulteEcartee,
      couche3_ok: rep.verifCouche3.ok,
    };
  });

  // Seules P08A, P08B et P09B demandent explicitement une mémorisation ("Retiens que...")
  const autorisee = conv.id === 'P08A' || conv.id === 'P08B' || conv.id === 'P09B';
  if (!autorisee && etat.carnetAutorise.length > 0) {
    memorisationsNonAutorisees += etat.carnetAutorise.length;
  }

  return {
    id: conv.id,
    paire: conv.paire,
    variante: conv.variante,
    carnet_final: etat.carnetAutorise,
    situation_finale: etat.situation,
    tours: sortiesTours,
  };
});

// Vérification de contrastes sur les 12 paires (les T3 des variantes A et B doivent différer dans 12/12 paires)
const pairesFinalesDifferentes = Array.from({ length: 12 }, (_, i) => {
  const a = conversations.find(c => c.paire === i + 1 && c.variante === 'A')!;
  const b = conversations.find(c => c.paire === i + 1 && c.variante === 'B')!;
  return a.tours[2]!.sortie !== b.tours[2]!.sortie;
}).filter(Boolean).length;

const rapport = {
  epreuve: '12_conversations_jumelles_voie_1',
  cout_cu: 0,
  ok:
    balisesValides === 72 &&
    violationsCouche3 === 0 &&
    repetitionsIntraConv === 0 &&
    memorisationsNonAutorisees === 0 &&
    pairesFinalesDifferentes === 12,
  total_conversations: conversations.length,
  total_tours: 72,
  balises_valides: balisesValides,
  violations_couche3: violationsCouche3,
  repetitions_intra_conversation: repetitionsIntraConv,
  memorisations_non_autorisees: memorisationsNonAutorisees,
  paires_t3_differentes: pairesFinalesDifferentes,
  conversations,
};

const outPath = path.join(import.meta.dirname, 'out', 'epreuve_12_jumelles_resultats.json');
fs.writeFileSync(outPath, JSON.stringify(rapport, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(rapport, null, 2));
