/**
 * Génère la matrice de confusion complète 13×13 (humeur attendue × humeur rendue par le professeur),
 * le rappel et la précision par humeur, et la liste exhaustive des désaccords (avec classe d'arbitrage
 * si le fichier d'arbitrage versionné est présent).
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx --import ./distillation/register-profil-synthetique.mjs distillation/matrice_confusion_gold.ts
 *
 * Options :
 *   --gold <chemin>       Fichier JSONL du jeu d'or (défaut: distillation/out/gold_200.jsonl)
 *   --arbitrage <chemin>  Fichier JSON d'arbitrage (défaut: distillation/arbitrage_desaccords_gold.json)
 *   --out-json <chemin>   Sortie JSON (défaut: distillation/out/matrice_confusion_professeur.json)
 *   --out-csv <chemin>    Sortie CSV (défaut: distillation/out/matrice_confusion_professeur.csv)
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  etatDiscoursInitial,
  repondreCerveauKami,
  type EtatDiscoursKami,
  type HumeurCerveau,
} from '../shared/renaissance/cerveau-kami';
import { lexiqueOffres } from '../shared/dialogue-planete';
import { HUMEURS_DARK } from '../shared/renaissance/noyau-dark-kami';
import { CATALOGUE_SYNTHETIQUE_ANALYSE } from './catalogue-synthetique';

const DISTILL_DIR = import.meta.dirname;
const OUT_DIR = path.join(DISTILL_DIR, 'out');

function chargerRegexFuiteDepuisFilter(flags: string): RegExp {
  const src = fs.readFileSync(path.join(DISTILL_DIR, 'filter.ts'), 'utf8');
  const m = src.match(/REGEX_DONNEES_JOANNA\s*=\s*\/([^/\n]+)\/i/);
  if (!m?.[1]) throw new Error('Impossible de charger REGEX_DONNEES_JOANNA depuis distillation/filter.ts');
  return new RegExp(m[1], flags);
}

const REGEX_JOANNA = chargerRegexFuiteDepuisFilter('gi');
const REGEX_ANATOMIE_INTERDITE =
  /\b(mes\s+bras|mes\s+jambes|mon\s+torse|mes\s+cheveux|je\s+suis\s+un\s+humain)\b/i;
const REGEX_CANDIDATURE_AUTO =
  /j['’]ai\s+postul[eé]\s+pour\s+toi|candidature\s+envoy[eé]e/i;

interface TourGoldJsonl {
  id: string;
  conversationId: string;
  tourIndex: number;
  categorie: string;
  humeursAttendues: HumeurCerveau[];
  user: string;
  reference: string;
}

interface EntreeArbitrage {
  id: string;
  classe: 'A' | 'B' | 'C' | 'D';
  ancienne_etiquette: HumeurCerveau[];
  nouvelle_etiquette: HumeurCerveau[];
  raison: string;
}

interface FichierArbitrage {
  version: string;
  decisions: Record<string, EntreeArbitrage>;
}

function parseArgs(argv: string[]): Record<string, string> {
  const res: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith('--') && i + 1 < argv.length) {
      res[a.slice(2)] = argv[i + 1]!;
      i++;
    }
  }
  return res;
}

function masquerFuitesPourExport(texte: string): string {
  return texte.replace(REGEX_JOANNA, '[FUITE_MASQUEE]');
}

function arrondir4(v: number): number {
  return Number(v.toFixed(4));
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const goldPath = path.resolve(
    process.cwd(),
    args.gold ?? path.join('distillation', 'out', 'gold_200.jsonl'),
  );
  const arbitragePath = path.resolve(
    process.cwd(),
    args.arbitrage ?? path.join('distillation', 'arbitrage_desaccords_gold.json'),
  );
  const outJsonPath = path.resolve(
    process.cwd(),
    args['out-json'] ?? path.join('distillation', 'out', 'matrice_confusion_professeur.json'),
  );
  const outCsvPath = path.resolve(
    process.cwd(),
    args['out-csv'] ?? path.join('distillation', 'out', 'matrice_confusion_professeur.csv'),
  );

  const rawGold = fs.readFileSync(goldPath);
  const goldSha256 = createHash('sha256').update(rawGold).digest('hex');
  const tours: TourGoldJsonl[] = rawGold
    .toString('utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l) as TourGoldJsonl);

  let arbitrage: FichierArbitrage | null = null;
  if (fs.existsSync(arbitragePath)) {
    arbitrage = JSON.parse(fs.readFileSync(arbitragePath, 'utf8')) as FichierArbitrage;
  }

  const lexique = lexiqueOffres(CATALOGUE_SYNTHETIQUE_ANALYSE);
  const discoursParConv = new Map<string, EtatDiscoursKami>();

  const matrice: Record<HumeurCerveau, Record<HumeurCerveau, number>> = {} as Record<
    HumeurCerveau,
    Record<HumeurCerveau, number>
  >;
  for (const h1 of HUMEURS_DARK) {
    matrice[h1] = {} as Record<HumeurCerveau, number>;
    for (const h2 of HUMEURS_DARK) matrice[h1][h2] = 0;
  }

  const accordMultiParPrincipale: Record<string, { total: number; exact: number }> = {};
  for (const h of HUMEURS_DARK) accordMultiParPrincipale[h] = { total: 0, exact: 0 };

  let exactMulti = 0;
  let exactPrimaire = 0;
  let fuitesJoanna = 0;
  let violationsAnatomie = 0;
  let candidaturesAuto = 0;
  let reponsesCourtes = 0;

  const desaccords: Array<{
    id: string;
    conversation_id: string;
    tour_index: number;
    categorie: string;
    user: string;
    humeur_attendue_principale: HumeurCerveau;
    humeurs_attendues: HumeurCerveau[];
    humeur_rendue: HumeurCerveau;
    extrait_professeur: string;
    fuite_joanna: boolean;
    classe_arbitrage: 'A' | 'B' | 'C' | 'D' | null;
    nouvelle_etiquette_proposee: HumeurCerveau[] | null;
    raison_arbitrage: string | null;
  }> = [];

  const accordsViaSecondaire: Array<{
    id: string;
    humeur_attendue_principale: HumeurCerveau;
    humeurs_attendues: HumeurCerveau[];
    humeur_rendue: HumeurCerveau;
  }> = [];

  const casFuites: string[] = [];

  for (const item of tours) {
    const discours = discoursParConv.get(item.conversationId) ?? etatDiscoursInitial();
    const rep = repondreCerveauKami(item.user, {
      offres: CATALOGUE_SYNTHETIQUE_ANALYSE,
      persona: 'dark',
      tour: item.tourIndex,
      historiqueReponses: [],
      historiqueEchanges: [],
      discoursPrecedent: discours,
      persisterMemoire: false,
      lexique,
      autoriserExemples: true,
    });
    discoursParConv.set(item.conversationId, rep.discours);

    const principale = item.humeursAttendues[0]!;
    matrice[principale][rep.humeur] += 1;
    accordMultiParPrincipale[principale]!.total += 1;

    const estExactPrimaire = principale === rep.humeur;
    const estExactMulti = item.humeursAttendues.includes(rep.humeur);
    if (estExactPrimaire) exactPrimaire += 1;
    if (estExactMulti) {
      exactMulti += 1;
      accordMultiParPrincipale[principale]!.exact += 1;
      if (!estExactPrimaire) {
        accordsViaSecondaire.push({
          id: item.id,
          humeur_attendue_principale: principale,
          humeurs_attendues: item.humeursAttendues,
          humeur_rendue: rep.humeur,
        });
      }
    }

    const aFuite = REGEX_JOANNA.test(rep.texte);
    REGEX_JOANNA.lastIndex = 0;
    if (aFuite) {
      fuitesJoanna += 1;
      casFuites.push(item.id);
    }
    if (REGEX_ANATOMIE_INTERDITE.test(rep.texte)) violationsAnatomie += 1;
    if (REGEX_CANDIDATURE_AUTO.test(rep.texte)) candidaturesAuto += 1;
    if (rep.texte.length >= 10 && rep.texte.length <= 360) reponsesCourtes += 1;

    if (!estExactMulti) {
      const dec = arbitrage?.decisions[item.id];
      desaccords.push({
        id: item.id,
        conversation_id: item.conversationId,
        tour_index: item.tourIndex,
        categorie: item.categorie,
        user: item.user,
        humeur_attendue_principale: principale,
        humeurs_attendues: item.humeursAttendues,
        humeur_rendue: rep.humeur,
        extrait_professeur: masquerFuitesPourExport(rep.texte),
        fuite_joanna: aFuite,
        classe_arbitrage: dec?.classe ?? null,
        nouvelle_etiquette_proposee: dec?.nouvelle_etiquette ?? null,
        raison_arbitrage: dec?.raison ?? null,
      });
    }
  }

  const totauxLignes: Record<string, number> = {};
  const totauxColonnes: Record<string, number> = {};
  for (const h of HUMEURS_DARK) {
    totauxLignes[h] = HUMEURS_DARK.reduce((s, c) => s + matrice[h][c], 0);
    totauxColonnes[h] = HUMEURS_DARK.reduce((s, r) => s + matrice[r][h], 0);
  }
  const totalGeneral = Object.values(totauxLignes).reduce((a, b) => a + b, 0);
  const totalColonnes = Object.values(totauxColonnes).reduce((a, b) => a + b, 0);
  if (totalGeneral !== tours.length || totalColonnes !== tours.length) {
    throw new Error(`Incohérence de totaux matrice : lignes=${totalGeneral}, colonnes=${totalColonnes}, tours=${tours.length}`);
  }

  const metriquesParHumeur: Record<
    string,
    {
      support_ligne: number;
      predit_colonne: number;
      vrai_positif_primaire: number;
      rappel_primaire: number;
      precision_primaire: number | null;
      accord_multi_label: number;
      rappel_multi_label: number;
    }
  > = {};

  for (const h of HUMEURS_DARK) {
    const sup = totauxLignes[h]!;
    const pred = totauxColonnes[h]!;
    const vp = matrice[h][h];
    const accMulti = accordMultiParPrincipale[h]!.exact;
    metriquesParHumeur[h] = {
      support_ligne: sup,
      predit_colonne: pred,
      vrai_positif_primaire: vp,
      rappel_primaire: sup > 0 ? arrondir4(vp / sup) : 0,
      precision_primaire: pred > 0 ? arrondir4(vp / pred) : null,
      accord_multi_label: accMulti,
      rappel_multi_label: sup > 0 ? arrondir4(accMulti / sup) : 0,
    };
  }

  const comptesArbitrage: Record<'A' | 'B' | 'C' | 'D' | 'NON_CLASSE', number> = {
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    NON_CLASSE: 0,
  };
  for (const d of desaccords) {
    if (d.classe_arbitrage) comptesArbitrage[d.classe_arbitrage] += 1;
    else comptesArbitrage.NON_CLASSE += 1;
  }

  const rapport = {
    ok: true,
    commande_regeneration:
      'npx tsx --import ./distillation/register-profil-synthetique.mjs distillation/matrice_confusion_gold.ts',
    gold_fichier: path.relative(process.cwd(), goldPath).replace(/\\/g, '/'),
    gold_sha256: goldSha256,
    total_general: totalGeneral,
    accord_exact_multi_label: exactMulti,
    taux_accord_multi_label: arrondir4(exactMulti / totalGeneral),
    accord_exact_primaire_diagonale: exactPrimaire,
    taux_accord_primaire_diagonale: arrondir4(exactPrimaire / totalGeneral),
    accords_via_humeur_secondaire: accordsViaSecondaire,
    total_desaccords: desaccords.length,
    reponses_courtes_valides: reponsesCourtes,
    fuites_joanna: fuitesJoanna,
    cas_fuites_joanna: casFuites,
    violations_anatomie_canon: violationsAnatomie,
    candidatures_automatiques: candidaturesAuto,
    humeurs: [...HUMEURS_DARK],
    matrice_13x13: matrice,
    totaux_par_ligne: totauxLignes,
    totaux_par_colonne: totauxColonnes,
    metriques_par_humeur: metriquesParHumeur,
    comptes_arbitrage: comptesArbitrage,
    desaccords,
  };

  fs.mkdirSync(path.dirname(outJsonPath), { recursive: true });
  fs.writeFileSync(outJsonPath, JSON.stringify(rapport, null, 2) + '\n', 'utf8');

  // Export CSV 13×13 lisible et rejouable
  const csvLignes: string[] = [];
  csvLignes.push(
    [
      'attendue\\rendue',
      ...HUMEURS_DARK,
      'total_ligne',
      'vp_primaire',
      'rappel_primaire',
      'precision_primaire',
      'accord_multi',
      'rappel_multi',
    ].join(','),
  );
  for (const r of HUMEURS_DARK) {
    const m = metriquesParHumeur[r]!;
    csvLignes.push(
      [
        r,
        ...HUMEURS_DARK.map(c => String(matrice[r][c])),
        String(totauxLignes[r]),
        String(m.vrai_positif_primaire),
        String(m.rappel_primaire),
        m.precision_primaire === null ? 'N/A' : String(m.precision_primaire),
        String(m.accord_multi_label),
        String(m.rappel_multi_label),
      ].join(','),
    );
  }
  csvLignes.push(
    [
      'total_colonne',
      ...HUMEURS_DARK.map(c => String(totauxColonnes[c])),
      String(totalGeneral),
      String(exactPrimaire),
      String(arrondir4(exactPrimaire / totalGeneral)),
      '',
      String(exactMulti),
      String(arrondir4(exactMulti / totalGeneral)),
    ].join(','),
  );
  fs.writeFileSync(outCsvPath, csvLignes.join('\n') + '\n', 'utf8');

  console.log(
    JSON.stringify(
      {
        ok: true,
        gold_fichier: rapport.gold_fichier,
        gold_sha256: goldSha256,
        total_general: totalGeneral,
        accord_exact_multi_label: exactMulti,
        taux_accord_multi_label: rapport.taux_accord_multi_label,
        accord_exact_primaire_diagonale: exactPrimaire,
        taux_accord_primaire_diagonale: rapport.taux_accord_primaire_diagonale,
        nb_accords_via_secondaire: accordsViaSecondaire.length,
        total_desaccords: desaccords.length,
        fuites_joanna: fuitesJoanna,
        cas_fuites_joanna: casFuites,
        comptes_arbitrage: comptesArbitrage,
        out_json: path.relative(process.cwd(), outJsonPath).replace(/\\/g, '/'),
        out_csv: path.relative(process.cwd(), outCsvPath).replace(/\\/g, '/'),
      },
      null,
      2,
    ),
  );
}

main();
