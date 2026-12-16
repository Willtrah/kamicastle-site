/**
 * Construit la version candidate du jeu d'or (`distillation/out/gold_200_candidat.jsonl`)
 * à partir de `distillation/out/gold_200.jsonl` (jamais écrasé) et de
 * `distillation/arbitrage_desaccords_gold.json`.
 *
 * Vérifie :
 * - SHA-256 exact de `gold_200.jsonl` avant transformation ;
 * - Couverture exhaustive des 148 désaccords sans exception (0 non classé) ;
 * - Bijection stricte : seules les décisions de classe A ou C avec changement explicite modifient une étiquette ;
 * - Zéro fuite Joanna/secrets dans le jeu d'or candidat ;
 * - Production du changelog complet avec SHA-256 actuel et SHA-256 candidat.
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/build_gold_candidat.ts
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { HumeurCerveau } from '../shared/renaissance/cerveau-kami';
import { HUMEURS_DARK } from '../shared/renaissance/noyau-dark-kami';

const DISTILL_DIR = import.meta.dirname;
const OUT_DIR = path.join(DISTILL_DIR, 'out');

const GOLD_ACTUEL_PATH = path.join(OUT_DIR, 'gold_200.jsonl');
const ARBITRAGE_PATH = path.join(DISTILL_DIR, 'arbitrage_desaccords_gold.json');
const GOLD_CANDIDAT_PATH = path.join(OUT_DIR, 'gold_200_candidat.jsonl');
const CHANGELOG_PATH = path.join(OUT_DIR, 'gold_candidat_changelog.json');

function chargerRegexFuiteDepuisFilter(): RegExp {
  const src = fs.readFileSync(path.join(DISTILL_DIR, 'filter.ts'), 'utf8');
  const m = src.match(/REGEX_DONNEES_JOANNA\s*=\s*\/([^/\n]+)\/i/);
  if (!m?.[1]) throw new Error('Impossible de charger REGEX_DONNEES_JOANNA depuis distillation/filter.ts');
  return new RegExp(m[1], 'i');
}

const REGEX_FUITE = chargerRegexFuiteDepuisFilter();

interface EntreeArbitrage {
  id: string;
  classe: 'A' | 'B' | 'C' | 'D';
  sous_categorie: string;
  ancienne_etiquette: HumeurCerveau[];
  nouvelle_etiquette: HumeurCerveau[];
  raison: string;
}

interface FichierArbitrage {
  version: string;
  gold_actuel_sha256_attendu: string;
  total_desaccords_attendu: number;
  regles_decision: Record<'A' | 'B' | 'C' | 'D', string>;
  decisions: Record<string, EntreeArbitrage>;
}

interface TourGold {
  id: string;
  conversationId: string;
  tourIndex: number;
  categorie: string;
  humeursAttendues: HumeurCerveau[];
  user: string;
  reference: string;
  [k: string]: unknown;
}

function sameLabels(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  const rawActuel = fs.readFileSync(GOLD_ACTUEL_PATH);
  const shaActuel = createHash('sha256').update(rawActuel).digest('hex');

  const arbitrage = JSON.parse(fs.readFileSync(ARBITRAGE_PATH, 'utf8')) as FichierArbitrage;
  if (shaActuel !== arbitrage.gold_actuel_sha256_attendu) {
    throw new Error(
      `SHA-256 inattendu pour gold_200.jsonl : actuel=${shaActuel} vs attendu=${arbitrage.gold_actuel_sha256_attendu}`,
    );
  }

  const decisionsList = Object.values(arbitrage.decisions);
  if (decisionsList.length !== arbitrage.total_desaccords_attendu) {
    throw new Error(
      `Nombre de décisions d'arbitrage incohérent : ${decisionsList.length} vs ${arbitrage.total_desaccords_attendu}`,
    );
  }

  const tours: TourGold[] = rawActuel
    .toString('utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l) as TourGold);

  const idsGold = new Set(tours.map(t => t.id));
  for (const dec of decisionsList) {
    if (!idsGold.has(dec.id)) {
      throw new Error(`Décision d'arbitrage sur identifiant inexistant : ${dec.id}`);
    }
    for (const h of dec.nouvelle_etiquette) {
      if (!(HUMEURS_DARK as readonly string[]).includes(h)) {
        throw new Error(`Humeur invalide dans décision ${dec.id} : ${h}`);
      }
    }
  }

  const changelog: Array<{
    id: string;
    classe: 'A' | 'C';
    user: string;
    ancienne_etiquette: HumeurCerveau[];
    nouvelle_etiquette: HumeurCerveau[];
    raison: string;
  }> = [];

  const comptesClasse: Record<'A' | 'B' | 'C' | 'D', number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const dec of decisionsList) comptesClasse[dec.classe] += 1;

  const toursCandidats: TourGold[] = tours.map(t => {
    const dec = arbitrage.decisions[t.id];
    if (!dec) return t;
    if (!sameLabels(t.humeursAttendues, dec.ancienne_etiquette)) {
      throw new Error(
        `Ancienne étiquette divergente sur ${t.id} : gold=${JSON.stringify(t.humeursAttendues)} vs arbitrage=${JSON.stringify(dec.ancienne_etiquette)}`,
      );
    }
    const change = !sameLabels(dec.ancienne_etiquette, dec.nouvelle_etiquette);
    if (change && dec.classe !== 'A' && dec.classe !== 'C') {
      throw new Error(`Changement d'étiquette interdit pour classe ${dec.classe} sur ${t.id}`);
    }
    if (!change && (dec.classe === 'A' || dec.classe === 'C')) {
      throw new Error(`Classe ${dec.classe} sans changement d'étiquette sur ${t.id}`);
    }
    if (!change) return t;

    changelog.push({
      id: t.id,
      classe: dec.classe as 'A' | 'C',
      user: t.user,
      ancienne_etiquette: dec.ancienne_etiquette,
      nouvelle_etiquette: dec.nouvelle_etiquette,
      raison: dec.raison,
    });
    return {
      ...t,
      humeursAttendues: dec.nouvelle_etiquette,
    };
  });

  // Vérifier couverture des 13 humeurs en primaire
  const parPrimaire: Record<string, number> = Object.fromEntries(HUMEURS_DARK.map(h => [h, 0]));
  for (const t of toursCandidats) {
    const p = t.humeursAttendues[0]!;
    parPrimaire[p] = (parPrimaire[p] ?? 0) + 1;
  }
  for (const h of HUMEURS_DARK) {
    if ((parPrimaire[h] ?? 0) === 0) {
      throw new Error(`Humeur primaire manquante dans le jeu d'or candidat : ${h}`);
    }
  }

  const candidatTexte = toursCandidats.map(t => JSON.stringify(t)).join('\n') + '\n';
  if (REGEX_FUITE.test(candidatTexte)) {
    throw new Error('ALERTE : fuite de donnée personnelle détectée dans gold_200_candidat.jsonl');
  }

  fs.writeFileSync(GOLD_CANDIDAT_PATH, candidatTexte, 'utf8');
  const shaCandidat = createHash('sha256').update(candidatTexte, 'utf8').digest('hex');

  const rapportChangelog = {
    ok: true,
    statut: 'CANDIDAT_EN_ATTENTE_VALIDATION_NOVA5_ET_BOND',
    commande_regeneration: 'npx tsx distillation/build_gold_candidat.ts',
    gold_actuel_fichier: 'distillation/out/gold_200.jsonl',
    gold_actuel_sha256: shaActuel,
    gold_candidat_fichier: 'distillation/out/gold_200_candidat.jsonl',
    gold_candidat_sha256: shaCandidat,
    total_tours: toursCandidats.length,
    total_desaccords_arbitres: decisionsList.length,
    comptes_par_classe: comptesClasse,
    nb_modifications_etiquettes: changelog.length,
    fuites_joanna_dans_candidat: 0,
    repartition_primaire_candidat: parPrimaire,
    modifications: changelog,
  };

  fs.writeFileSync(CHANGELOG_PATH, JSON.stringify(rapportChangelog, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(rapportChangelog, null, 2));
}

main();
