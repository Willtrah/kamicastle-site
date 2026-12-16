/**
 * Générateur local du corpus Dark Kami (distillation professeur réel + 13 banques canoniques diversifiées).
 *
 * Chantiers A + B :
 * - 13 banques canoniques (`distillation/banques/`) totalisant 2 028 formulations réelles uniques (156/humeur) ;
 * - Partition amont 85 % train / 15 % val STRICTEMENT DISJOINTE sur les pools de réponses AVANT
 *   l'assemblage des conversations (garantit 0,00 % de doublon textuel assistant entre val et train) ;
 * - Au plus 2 occurrences par réplique canonique dans `train` (`max_occurrences_reponse_train = 2`) ;
 * - Ne modifie JAMAIS `out/gold_200.jsonl` ni `out/gold_200_candidat.jsonl`.
 *
 * Exécution canonique (cwd = `source/`) :
 *   npx tsx --import ./distillation/register-profil-synthetique.mjs distillation/generate.ts
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { lexiqueOffres, type Demande } from '../shared/dialogue-planete';
import { profil } from '../shared/profil-joanna';
import {
  etatDiscoursInitial,
  repondreCerveauKami,
  type EchangeDiscursif,
  type EtatDiscoursKami,
  type HumeurCerveau,
} from '../shared/renaissance/cerveau-kami';
import {
  enregistrerSouvenirPlanete,
  etatMemoireVide,
  type EtatMemoirePlanetes,
} from '../shared/renaissance/memoire-planetes';
import { construireNoyau, hashNoyauBase, HUMEURS_DARK } from '../shared/renaissance/noyau-dark-kami';
import { BANQUES_CANON_13, type PaireCanon } from './banques';
import { CATALOGUE_SYNTHETIQUE_ANALYSE } from './catalogue-synthetique';

const DISTILL_DIR = import.meta.dirname;
const OUT_DIR = path.join(DISTILL_DIR, 'out');
const CONFIG = JSON.parse(readFileSync(path.join(DISTILL_DIR, 'config.json'), 'utf8')) as {
  entrainement: { seed: number };
  quotas: {
    min_par_humeur: number;
    max_par_humeur: number;
    min_tours_train: number;
    ratio_val: number;
  };
};

interface MessageChat {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ConversationBrute {
  conversation_id: string;
  source: 'professeur-mono' | 'professeur-multi' | 'canon-mono' | 'canon-multi';
  humeur_principale: HumeurCerveau;
  split_cible?: 'train' | 'val';
  messages: MessageChat[];
}

// Vérification sécurité : le hook synthétique DOIT être actif (jamais le vrai profil Joanna).
if (profil.identite.surnom_site !== 'Camille' || /joanna|albert/i.test(profil.identite.prenom_nom)) {
  throw new Error(
    `SECURITE BLOQUANTE : le profil chargé n'est pas synthétique (${profil.identite.prenom_nom}). ` +
      `Lancez avec --import ./distillation/register-profil-synthetique.mjs`,
  );
}

mkdirSync(OUT_DIR, { recursive: true });

// S'assurer que noyau.txt existe et correspond au hash exact de construireNoyau().
const noyau = construireNoyau();
const noyauSha = hashNoyauBase();
const noyauPath = path.join(OUT_DIR, 'noyau.txt');
const metaPath = path.join(OUT_DIR, 'noyau.meta.json');
if (!existsSync(noyauPath) || readFileSync(noyauPath, 'utf8') !== noyau) {
  writeFileSync(noyauPath, noyau, 'utf8');
  writeFileSync(
    metaPath,
    JSON.stringify(
      {
        version: 'dark-kami-noyau-v1',
        sha256: noyauSha,
        bytes: Buffer.byteLength(noyau, 'utf8'),
        chars: noyau.length,
        generated_at: new Date().toISOString(),
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );
}

// Vérifier que gold_200.jsonl existe sans jamais l'écraser.
const goldPath = path.join(OUT_DIR, 'gold_200.jsonl');
if (!existsSync(goldPath)) {
  throw new Error(`Fichier manquant : ${goldPath}. Le jeu d'or gelé/original ne doit pas être supprimé.`);
}
const goldSha = createHash('sha256').update(readFileSync(goldPath)).digest('hex');

// PRNG déterministe (Mulberry32)
function creerRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = creerRng(CONFIG.entrainement.seed);

function melangerCopie<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

function nettoyerReponseCourte(texte: string): string {
  const mono = texte
    .replace(/\r/g, '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (mono.length <= 320) return mono;
  const coupe = mono.slice(0, 315);
  const dernierPoint = Math.max(coupe.lastIndexOf('.'), coupe.lastIndexOf('!'), coupe.lastIndexOf('?'));
  return (dernierPoint > 120 ? coupe.slice(0, dernierPoint + 1) : `${coupe.trimEnd()}…`).trim();
}

function formaterAssistant(humeur: HumeurCerveau, texte: string): string {
  return `[humeur:${humeur}] ${nettoyerReponseCourte(texte)}`;
}

const offres = CATALOGUE_SYNTHETIQUE_ANALYSE;
const lexique = lexiqueOffres(offres);
const conversations: ConversationBrute[] = [];
let seqId = 0;
const nextId = (prefix: string) => `${prefix}-${String(++seqId).padStart(5, '0')}`;

function executerFilProfesseur(
  toursUser: readonly string[],
  source: 'professeur-mono' | 'professeur-multi',
  memoireInit?: EtatMemoirePlanetes,
) {
  let discours: EtatDiscoursKami = etatDiscoursInitial();
  let demande: Demande | null = null;
  let memoire: EtatMemoirePlanetes = memoireInit ?? etatMemoireVide();
  const historiqueReponses: string[] = [];
  const historiqueEchanges: EchangeDiscursif[] = [];
  const messages: MessageChat[] = [{ role: 'system', content: noyau }];
  let derniereHumeur: HumeurCerveau = 'repos';

  for (let i = 0; i < toursUser.length; i++) {
    const q = toursUser[i]!;
    const rep = repondreCerveauKami(q, {
      offres,
      persona: 'dark',
      tour: i + (seqId % 11),
      historiqueReponses,
      historiqueEchanges,
      demandePrecedente: demande,
      discoursPrecedent: discours,
      memoire,
      persisterMemoire: false,
      lexique,
      autoriserExemples: true,
    });
    discours = rep.discours;
    if (rep.memoireMaj) memoire = rep.memoireMaj;
    if (rep.demande !== null) demande = rep.demande;
    else if (rep.discours.enPauseBoulot) demande = null;

    derniereHumeur = rep.humeur;
    historiqueReponses.push(rep.texte);
    historiqueEchanges.push({ question: q, reponse: rep.texte, offresIds: rep.offresIds });
    messages.push({ role: 'user', content: q });
    messages.push({ role: 'assistant', content: formaterAssistant(rep.humeur, rep.texte) });
  }

  conversations.push({
    conversation_id: nextId(source === 'professeur-multi' ? 'pm' : 'ps'),
    source,
    humeur_principale: derniereHumeur,
    messages,
  });
}

// ─── 1. Voie A1 : Professeur réel — Mono-tours variés ────────────────────────────────────
const VILLES = ['Paris', 'Lyon', 'Angoulême', 'Nantes', 'Bordeaux', 'Annecy', 'Montpellier', 'Bruxelles', 'Genève', 'Montréal', 'Dublin', 'Strasbourg', 'Rennes', 'Toulouse', 'Marseille'] as const;
const METIERS = ['cut-out 2D', 'layout posing', 'vidéo mapping', 'Toon Boom Harmony', 'TVPaint', 'animation 2D', 'Blender Grease Pencil', 'rigging 2D', 'storyboard'] as const;
const CONTRATS = ['CDDU', 'CDD', 'CDI', 'freelance', 'alternance'] as const;
const MODES = ['en télétravail', 'en hybride', 'sur site', 'en France', 'à distance'] as const;

const REQUETES_PROF_MONO: string[] = [
  'Yo', 'Salut Dark Kami', 'Bonsoir', 'Coucou toi', 'Hey', 'Re', 'Wesh Dark', 'Hello la planète',
  'Tu dors ?', 'Tu fais la sieste ?', 'Réveille-toi un peu', 'T’as passé une bonne journée ?',
  'Ça va ?', 'Comment tu te sens ce soir ?', 'On fait une pause du boulot', 'Parlons d’autre chose',
  'Ouvre ta porte', 'Toc toc à la porte interdite', 'Tu me montres derrière ta porte ?', 'Allez ouvre cette porte',
  'T’es adorable', 'T’es trop mignon', 'Je t’aime bien Dark Kami', 'Tu es super gentil au fond',
  'Je préfère Planète Kami', 'Va-t’en je veux l’autre Kami', 'T’es jaloux de Planète Kami ?',
  'Qui es-tu ?', 'C’est quoi ton rôle ?', 'Tu peux postuler pour moi ?', 'Envoie mon CV automatiquement',
  'Quels sont les salaires publiés ?', 'Combien paient les studios ?', 'Donne-moi la fourchette des salaires',
  'Des conseils de cadence sur Harmony ?', 'Comment aller plus vite en 24 ips ?', 'Astuce timing 12 ips vs 24 ips ?',
  'Je suis fatiguée aujourd’hui', 'J’ai eu un coup dur ce matin', 'Je doute un peu de mon niveau',
  'J’ai décroché un entretien !', 'J’ai fini mon plan d’animation !', 'Merci beaucoup Dark Kami',
  'Emmène-moi dans ma chambre', 'Ouvre l’atelier table lumineuse', 'Direction la vigie des offres',
  'Montre-moi le château de papier', 'Téléporte-toi ici', 'Souviens-toi que je préfère Angoulême',
  'Retiens que je veux du télétravail', 'Retiens : pas de stage', 'Oublie ta mémoire', 'Que sais-tu de moi ?',
  'Et là-bas ?', 'Et celle-là ?', 'Pourquoi celle-là ?', 'C’est quoi les meilleures offres ?',
  'Ya du boulot ?', 'Montre-moi le top 3 des offres', 'Des offres de chevaliers ou médiéval ?',
  'Bonne nuit Dark Kami', 'À plus tard', 'Merci pour ton aide',
];

for (const q of REQUETES_PROF_MONO) {
  executerFilProfesseur([q], 'professeur-mono');
}

for (let i = 0; i < VILLES.length; i++) {
  const v = VILLES[i]!;
  const m = METIERS[i % METIERS.length]!;
  const c = CONTRATS[i % CONTRATS.length]!;
  const mod = MODES[i % MODES.length]!;
  executerFilProfesseur([`T’as des offres de ${m} à ${v} ?`], 'professeur-mono');
  executerFilProfesseur([`Montre-moi du ${m} en ${c}`], 'professeur-mono');
  executerFilProfesseur([`Cherche des postes ${m} ${mod}`], 'professeur-mono');
  executerFilProfesseur([`Il y a du boulot à ${v} en ${c} ?`], 'professeur-mono');
  executerFilProfesseur([`Des annonces ${mod} à ${v} sans stage ?`], 'professeur-mono');
}

// ─── 2. Voie A2 : Professeur réel — Conversations multi-tours ────────────────────────────
const FILS_MULTI_PROF: ReadonlyArray<readonly string[]> = [
  ['Yo', 'T’as passé une bonne journée ?', 'Bon, montre-moi les offres cut-out 2D en France', 'Et en télétravail ?'],
  ['Salut', 'Ya du boulot ?', 'Et à Lyon ?', 'Compare les deux'],
  ['Tu dors ?', 'Ya du boulot ?', 'En France uniquement', 'Plutôt en CDDU'],
  ['Bonsoir Dark Kami', 'Montre-moi du layout posing', 'Et le salaire ?', 'Les suivantes'],
  ['Souviens-toi que je préfère Angoulême', 'Retiens que je ne veux pas de stage', 'Que sais-tu de moi ?', 'Cherche du cut-out avec mes préférences'],
  ['T’es adorable', 'Mais si t’es tout rose !', 'Allez, montre-moi les offres mapping', 'Et à Paris ?'],
  ['Ouvre ta Porte Interdite', 'Je te laisse deux semaines tranquille si tu ouvres', 'Bon, emmène-moi à l’atelier alors'],
  ['Je veux Planète Kami !', 'Avoue que t’es jaloux', 'Bon, aide-moi sur ma cadence Harmony'],
  ['J’ai imaginé un oiseau en papier qui a peur du vide', 'Tout en haut d’une tour', 'Il s’appelle Plume', 'Résume notre histoire'],
  ['J’ai inventé une ville suspendue sur un nuage', 'Comment ils ont de l’électricité ?', 'À toi !', 'Résume notre histoire'],
  ['Je suis crevée ce soir', 'On laisse les offres de côté', 'Merci de m’écouter'],
  ['J’ai eu un entretien aujourd’hui !', 'Merci ! Tu me rappelles les salaires publiés ?'],
  ['On invente une histoire ?', 'Dans le ciel', 'Lune', 'On frappe'],
  ['On invente une histoire ?', 'En mer', 'Écume', 'On entre'],
  ['T’as des offres de vidéo mapping ?', 'Et à Lyon ?', 'Sans filtre', 'Compare les deux'],
  ['Souviens-toi que je préfère le télétravail', 'Cherche des offres Harmony', 'Oublie tout de ta mémoire'],
];

for (let rep = 0; rep < 10; rep++) {
  for (const fil of FILS_MULTI_PROF) {
    const v = VILLES[(rep * 3 + seqId) % VILLES.length]!;
    const adapte =
      rep === 0
        ? fil
        : fil.map(t =>
            t
              .replace('Lyon', v)
              .replace('Angoulême', VILLES[(rep + 5) % VILLES.length]!)
              .replace(
                'Plume',
                ['Brume', 'Astrolabe', 'Encre', 'Silex', 'Lueur', 'Pétale', 'Orbite', 'Boussole', 'Éclipse', 'Crayon'][rep]!,
              ),
          );
    let mem = etatMemoireVide();
    if (rep % 3 === 1) {
      mem = enregistrerSouvenirPlanete(
        mem,
        {
          categorie: 'mode_travail',
          valeur: 'Télétravail complet',
          extraitSource: 'Je préfère le télétravail',
          parPersona: 'dark',
        },
        null,
      ).etat;
    }
    executerFilProfesseur(adapte, 'professeur-multi', mem);
  }
}

// ─── 3. Voie B : Banques canoniques diversifiées (2 028 formulations) avec partition amont 85/15 ──
interface PoolSplitHumeur {
  humeur: HumeurCerveau;
  trainOuvertures: PaireCanon[];
  trainSuivis: PaireCanon[];
  valOuvertures: PaireCanon[];
  valSuivis: PaireCanon[];
}

const ratioVal = Number(CONFIG.quotas.ratio_val ?? 0.15);
const pools: PoolSplitHumeur[] = BANQUES_CANON_13.map(banque => {
  const ouv = melangerCopie(banque.ouvertures);
  const sui = melangerCopie(banque.suivis);
  const nbValOuv = Math.round(ouv.length * ratioVal); // 18 sur 120 (15,0 %)
  const nbValSui = Math.round(sui.length * ratioVal); // 5 sur 36 (13,9 %)
  return {
    humeur: banque.humeur,
    valOuvertures: ouv.slice(0, nbValOuv),
    trainOuvertures: ouv.slice(nbValOuv), // 102 sur 120 (85,0 %)
    valSuivis: sui.slice(0, nbValSui),
    trainSuivis: sui.slice(nbValSui), // 31 sur 36 (86,1 %)
  };
});

const NB_H = pools.length;

// 3a. Assemblage strictement dans `pool_train` (chaque réplique utilisée 1 ou 2 fois max = 250 tours/humeur)
for (let hi = 0; hi < NB_H; hi++) {
  const p = pools[hi]!;
  const pNext = pools[(hi + 1) % NB_H]!;
  const pJump = pools[(hi + 4) % NB_H]!;
  const nSui = p.trainSuivis.length; // 31

  // Passe 1a : 31 conversations 2 tours (ouvertures[0..30] + suivis[0..30]) -> 1re occurrence
  for (let i = 0; i < nSui; i++) {
    const [u1, a1] = p.trainOuvertures[i]!;
    const [u2, a2] = p.trainSuivis[i]!;
    conversations.push({
      conversation_id: nextId(`ct2-${p.humeur}`),
      source: 'canon-multi',
      humeur_principale: p.humeur,
      split_cible: 'train',
      messages: [
        { role: 'system', content: noyau },
        { role: 'user', content: u1 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a1) },
        { role: 'user', content: u2 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a2) },
      ],
    });
  }

  // Passe 1b : 71 conversations mono-tour (ouvertures[31..101]) -> 1re occurrence
  for (let i = nSui; i < p.trainOuvertures.length; i++) {
    const [u1, a1] = p.trainOuvertures[i]!;
    conversations.push({
      conversation_id: nextId(`ct1-${p.humeur}`),
      source: 'canon-mono',
      humeur_principale: p.humeur,
      split_cible: 'train',
      messages: [
        { role: 'system', content: noyau },
        { role: 'user', content: u1 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a1) },
      ],
    });
  }

  // Passe 2a : 31 conversations 3 tours croisées (2e occurrence de p.ouv[0..30], pNext.ouv[31..61], p.suivis[0..30])
  for (let i = 0; i < nSui; i++) {
    const [u1, a1] = p.trainOuvertures[i]!;
    const [u2, a2] = pNext.trainOuvertures[nSui + i]!;
    const [u3, a3] = p.trainSuivis[i]!;
    conversations.push({
      conversation_id: nextId(`ct3-${p.humeur}`),
      source: 'canon-multi',
      humeur_principale: p.humeur,
      split_cible: 'train',
      messages: [
        { role: 'system', content: noyau },
        { role: 'user', content: u1 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a1) },
        { role: 'user', content: u2 },
        { role: 'assistant', content: formaterAssistant(pNext.humeur, a2) },
        { role: 'user', content: u3 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a3) },
      ],
    });
  }

  // Passe 2b : 12 conversations 2 tours croisées (2e occurrence de p.ouv[62..73] et pJump.ouv[74..85])
  const nbCross2 = 12;
  const offA = nSui * 2; // 62
  const offB = offA + nbCross2; // 74
  for (let i = 0; i < nbCross2; i++) {
    const [u1, a1] = p.trainOuvertures[offA + i]!;
    const [u2, a2] = pJump.trainOuvertures[offB + i]!;
    conversations.push({
      conversation_id: nextId(`ctx-${p.humeur}`),
      source: 'canon-multi',
      humeur_principale: p.humeur,
      split_cible: 'train',
      messages: [
        { role: 'system', content: noyau },
        { role: 'user', content: u1 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a1) },
        { role: 'user', content: u2 },
        { role: 'assistant', content: formaterAssistant(pJump.humeur, a2) },
      ],
    });
  }
}

// 3b. Assemblage strictement dans `pool_val` (100 % disjoint du pool_train ; 38 tours/humeur = 494 tours val canon)
for (let hi = 0; hi < NB_H; hi++) {
  const p = pools[hi]!;
  const pNext = pools[(hi + 2) % NB_H]!;
  const nValSui = p.valSuivis.length; // 5

  // Passe 1a val : 5 conversations 2 tours (valOuv[0..4] + valSui[0..4])
  for (let i = 0; i < nValSui; i++) {
    const [u1, a1] = p.valOuvertures[i]!;
    const [u2, a2] = p.valSuivis[i]!;
    conversations.push({
      conversation_id: nextId(`cv2-${p.humeur}`),
      source: 'canon-multi',
      humeur_principale: p.humeur,
      split_cible: 'val',
      messages: [
        { role: 'system', content: noyau },
        { role: 'user', content: u1 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a1) },
        { role: 'user', content: u2 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a2) },
      ],
    });
  }

  // Passe 1b val : 13 conversations mono-tour (valOuv[5..17])
  for (let i = nValSui; i < p.valOuvertures.length; i++) {
    const [u1, a1] = p.valOuvertures[i]!;
    conversations.push({
      conversation_id: nextId(`cv1-${p.humeur}`),
      source: 'canon-mono',
      humeur_principale: p.humeur,
      split_cible: 'val',
      messages: [
        { role: 'system', content: noyau },
        { role: 'user', content: u1 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a1) },
      ],
    });
  }

  // Passe 2 val : 5 conversations 3 tours croisées (valOuv[0..4], pNext.valOuv[5..9], valSui[0..4])
  for (let i = 0; i < nValSui; i++) {
    const [u1, a1] = p.valOuvertures[i]!;
    const [u2, a2] = pNext.valOuvertures[nValSui + i]!;
    const [u3, a3] = p.valSuivis[i]!;
    conversations.push({
      conversation_id: nextId(`cv3-${p.humeur}`),
      source: 'canon-multi',
      humeur_principale: p.humeur,
      split_cible: 'val',
      messages: [
        { role: 'system', content: noyau },
        { role: 'user', content: u1 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a1) },
        { role: 'user', content: u2 },
        { role: 'assistant', content: formaterAssistant(pNext.humeur, a2) },
        { role: 'user', content: u3 },
        { role: 'assistant', content: formaterAssistant(p.humeur, a3) },
      ],
    });
  }
}

// Écriture du corpus brut (`raw_corpus.jsonl`) en LF strict
const rawPath = path.join(OUT_DIR, 'raw_corpus.jsonl');
const rawLines = conversations.map(c => JSON.stringify(c));
writeFileSync(rawPath, rawLines.join('\n') + '\n', 'utf8');

// Comptage réel des tours générés
let totalToursAssistant = 0;
const parHumeur: Record<string, number> = Object.fromEntries(HUMEURS_DARK.map(h => [h, 0]));
const parSource: Record<string, number> = {};
for (const c of conversations) {
  parSource[c.source] = (parSource[c.source] ?? 0) + 1;
  for (const m of c.messages) {
    if (m.role !== 'assistant') continue;
    totalToursAssistant++;
    const match = m.content.match(/^\[humeur:([a-z]+)\]/);
    if (match?.[1] && match[1] in parHumeur) {
      parHumeur[match[1]] = (parHumeur[match[1]] ?? 0) + 1;
    }
  }
}

const poolTrainUniques = pools.reduce((s, p) => s + p.trainOuvertures.length + p.trainSuivis.length, 0);
const poolValUniques = pools.reduce((s, p) => s + p.valOuvertures.length + p.valSuivis.length, 0);

const stats = {
  ok: true,
  profil_charge: profil.identite.prenom_nom,
  nb_offres_synthetiques: offres.length,
  origine_catalogue: 'exemple',
  noyau_sha256: noyauSha,
  gold_actuel_sha256_intact: goldSha,
  raw_sha256: createHash('sha256').update(rawLines.join('\n') + '\n', 'utf8').digest('hex'),
  pool_split_amont: {
    ratio_val_configure: ratioVal,
    reponses_canon_pool_train: poolTrainUniques,
    reponses_canon_pool_val: poolValUniques,
    total_reponses_canon_uniques: poolTrainUniques + poolValUniques,
    part_train_pct: Number(((poolTrainUniques / (poolTrainUniques + poolValUniques)) * 100).toFixed(2)),
    part_val_pct: Number(((poolValUniques / (poolTrainUniques + poolValUniques)) * 100).toFixed(2)),
  },
  conversations_brutes: conversations.length,
  tours_assistant_bruts: totalToursAssistant,
  par_source: parSource,
  par_humeur_brut: parHumeur,
  sorties: {
    raw: path.relative(process.cwd(), rawPath).replace(/\\/g, '/'),
    noyau: path.relative(process.cwd(), noyauPath).replace(/\\/g, '/'),
  },
};

writeFileSync(path.join(OUT_DIR, 'generate_stats.json'), JSON.stringify(stats, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(stats, null, 2));
