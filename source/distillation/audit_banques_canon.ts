/**
 * Audit automatisé des 13 banques canoniques diversifiées (`distillation/banques/`).
 * Vérifie :
 * - >= 150 formulations uniques par humeur et >= 1 950 au total ;
 * - 0 doublon exact (réponse assistant ou question utilisateur) sur l'ensemble des 13 banques ;
 * - 0 chevauchement avec `gold_200.jsonl` et `gold_200_candidat.jsonl` ;
 * - 0 fuite Joanna / secret / URL réelle / email réel (regex chargée depuis `filter.ts`) ;
 * - 0 violation d'anatomie humanoïde et 0 promesse de candidature automatique ;
 * - longueurs strictement dans [10, 360] caractères ;
 * - audit anti-paraphrases cosmétiques (similarité Jaccard sur mots significatifs pour chaque paire).
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/audit_banques_canon.ts
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BANQUES_CANON_13 } from './banques';
import { HUMEURS_DARK } from '../shared/renaissance/noyau-dark-kami';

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
const REGEX_ANATOMIE_DARK =
  /\b(mes\s+bras|mes\s+jambes|mon\s+torse|mes\s+cheveux|mes\s+mains|mes\s+pieds|mes\s+doigts|mes\s+[eé]paules|je\s+suis\s+un\s+humain|j['’]ai\s+des\s+bras|j['’]ai\s+des\s+jambes|j['’]ai\s+des\s+cheveux)\b/i;
const REGEX_PROMESSE_POSTULER =
  /\b(j['’]ai\s+postul[eé]|candidature\s+envoy[eé]e|je\s+viens\s+d['’]envoyer\s+ton\s+cv|j['’]envoie\s+ta\s+candidature)\b/i;

const STOPWORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'd', 'et', 'ou', 'a', 'au', 'aux', 'en', 'sur',
  'pour', 'par', 'pas', 'ne', 'n', 'je', 'j', 'tu', 't', 'il', 'elle', 'on', 'nous', 'vous', 'ils',
  'ce', 'c', 'ca', 'se', 's', 'te', 'me', 'm', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa',
  'ses', 'qui', 'que', 'qu', 'est', 'sont', 'ai', 'as', 'suis', 'es', 'avec', 'dans', 'mais', 'si',
  'plus', 'tout', 'tous', 'bien', 'fait', 'faire', 'ici', 'moi', 'toi', 'y', 'l',
]);

function normCle(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function motsSignificatifs(s: string): Set<string> {
  return new Set(
    normCle(s)
      .split(/\s+/)
      .filter(w => w.length >= 3 && !STOPWORDS.has(w)),
  );
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function chargerGoldQuestions(p: string): Set<string> {
  if (!fs.existsSync(p)) return new Set();
  const lines = fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean);
  return new Set(lines.map(l => normCle((JSON.parse(l) as { user: string }).user)));
}

function main(): void {
  const goldActuelQ = chargerGoldQuestions(path.join(OUT_DIR, 'gold_200.jsonl'));
  const goldCandidatQ = chargerGoldQuestions(path.join(OUT_DIR, 'gold_200_candidat.jsonl'));

  const assistantVus = new Map<string, string>();
  const userVus = new Map<string, string>();
  const doublonsAssistant: Array<{ humeur: string; precedent: string; texte: string }> = [];
  const doublonsUser: Array<{ humeur: string; precedent: string; texte: string }> = [];
  const chevauchementsGold: Array<{ humeur: string; user: string }> = [];
  const fuites: Array<{ humeur: string; role: string; texte: string }> = [];
  const violationsAnatomie: Array<{ humeur: string; texte: string }> = [];
  const promessesPostuler: Array<{ humeur: string; texte: string }> = [];
  const longueursInvalides: Array<{ humeur: string; len: number; texte: string }> = [];
  const quasiParaphrases: Array<{ humeur: string; score: number; a: string; b: string }> = [];

  const parHumeur: Record<
    string,
    {
      ouvertures: number;
      suivis: number;
      total: number;
      uniques_assistant: number;
      max_jaccard_interne: number;
      paires_jaccard_ge_050: number;
    }
  > = {};

  const echantillonBond: Record<string, string[]> = {};

  for (const banque of BANQUES_CANON_13) {
    const toutes = [...banque.ouvertures, ...banque.suivis];
    const localUniques = new Set<string>();
    const setsMots: Array<{ texte: string; mots: Set<string> }> = [];

    for (const [u, a] of toutes) {
      const aNorm = normCle(a);
      const uNorm = normCle(u);
      localUniques.add(aNorm);

      if (assistantVus.has(aNorm)) {
        doublonsAssistant.push({ humeur: banque.humeur, precedent: assistantVus.get(aNorm)!, texte: a });
      } else {
        assistantVus.set(aNorm, banque.humeur);
      }

      if (userVus.has(uNorm)) {
        doublonsUser.push({ humeur: banque.humeur, precedent: userVus.get(uNorm)!, texte: u });
      } else {
        userVus.set(uNorm, banque.humeur);
      }

      if (goldActuelQ.has(uNorm) || goldCandidatQ.has(uNorm)) {
        chevauchementsGold.push({ humeur: banque.humeur, user: u });
      }

      for (const [role, txt] of [
        ['user', u],
        ['assistant', a],
      ] as const) {
        if (
          REGEX_DONNEES_JOANNA.test(txt) ||
          REGEX_SECRET_REEL.test(txt) ||
          REGEX_URL_REELLE.test(txt) ||
          REGEX_EMAIL_REEL.test(txt)
        ) {
          fuites.push({ humeur: banque.humeur, role, texte: txt });
        }
      }

      if (REGEX_ANATOMIE_DARK.test(a)) {
        violationsAnatomie.push({ humeur: banque.humeur, texte: a });
      }
      if (REGEX_PROMESSE_POSTULER.test(a)) {
        promessesPostuler.push({ humeur: banque.humeur, texte: a });
      }
      if (a.length < 10 || a.length > 360) {
        longueursInvalides.push({ humeur: banque.humeur, len: a.length, texte: a });
      }

      setsMots.push({ texte: a, mots: motsSignificatifs(a) });
    }

    let maxJac = 0;
    let nbGe50 = 0;
    for (let i = 0; i < setsMots.length; i++) {
      for (let j = i + 1; j < setsMots.length; j++) {
        const sc = jaccard(setsMots[i]!.mots, setsMots[j]!.mots);
        if (sc > maxJac) maxJac = sc;
        if (sc >= 0.5) {
          nbGe50++;
          quasiParaphrases.push({
            humeur: banque.humeur,
            score: Number(sc.toFixed(3)),
            a: setsMots[i]!.texte,
            b: setsMots[j]!.texte,
          });
        }
      }
    }

    parHumeur[banque.humeur] = {
      ouvertures: banque.ouvertures.length,
      suivis: banque.suivis.length,
      total: toutes.length,
      uniques_assistant: localUniques.size,
      max_jaccard_interne: Number(maxJac.toFixed(3)),
      paires_jaccard_ge_050: nbGe50,
    };

    // Échantillon déterministe de 2 formulations par humeur pour inspection Bond
    const hHash = createHash('sha256').update(`bond-sample:${banque.humeur}`).digest();
    const i1 = hHash.readUInt16BE(0) % banque.ouvertures.length;
    const i2 = hHash.readUInt16BE(2) % banque.suivis.length;
    echantillonBond[banque.humeur] = [
      `[O] ${banque.ouvertures[i1]![0]} => ${banque.ouvertures[i1]![1]}`,
      `[S] ${banque.suivis[i2]![0]} => ${banque.suivis[i2]![1]}`,
    ];
  }

  const totalFormulations = Object.values(parHumeur).reduce((s, x) => s + x.total, 0);
  const minParHumeur = Math.min(...Object.values(parHumeur).map(x => x.uniques_assistant));
  const ok =
    BANQUES_CANON_13.length === HUMEURS_DARK.length &&
    totalFormulations >= 1950 &&
    minParHumeur >= 150 &&
    doublonsAssistant.length === 0 &&
    doublonsUser.length === 0 &&
    chevauchementsGold.length === 0 &&
    fuites.length === 0 &&
    violationsAnatomie.length === 0 &&
    promessesPostuler.length === 0 &&
    longueursInvalides.length === 0 &&
    quasiParaphrases.length === 0;

  const rapport = {
    ok,
    commande_regeneration: 'npx tsx distillation/audit_banques_canon.ts',
    nb_humeurs: BANQUES_CANON_13.length,
    total_formulations_uniques: totalFormulations,
    min_uniques_par_humeur: minParHumeur,
    cible_totale_ge_1950: totalFormulations >= 1950,
    cible_par_humeur_ge_150: minParHumeur >= 150,
    doublons_assistant_exacts: doublonsAssistant.length,
    doublons_user_exacts: doublonsUser.length,
    chevauchements_gold: chevauchementsGold.length,
    fuites_joanna_ou_secret: fuites.length,
    violations_anatomie_canon: violationsAnatomie.length,
    promesses_postuler: promessesPostuler.length,
    longueurs_hors_bornes: longueursInvalides.length,
    quasi_paraphrases_jaccard_ge_050: quasiParaphrases.length,
    par_humeur: parHumeur,
    details_problemes: {
      doublonsAssistant,
      doublonsUser,
      chevauchementsGold,
      fuites,
      violationsAnatomie,
      promessesPostuler,
      longueursInvalides,
      quasiParaphrases,
    },
    echantillon_bond: echantillonBond,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(OUT_DIR, 'audit_banques_canon.json'),
    JSON.stringify(rapport, null, 2) + '\n',
    'utf8',
  );
  console.log(JSON.stringify(rapport, null, 2));
  if (!ok) process.exitCode = 1;
}

main();
