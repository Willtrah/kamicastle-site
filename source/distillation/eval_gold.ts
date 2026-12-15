/**
 * Évaluateur reproductible sur le jeu d'or (`jeuOrComplet()`, ~200 tours) :
 * Mesure la ligne de base du professeur déterministe (`cerveau-kami.ts`) sur :
 * - couverture des 13 humeurs,
 * - accord d'humeur attendue,
 * - respect des règles canoniques (longueur courte, 0 fuite Joanna, 0 postulation auto, 0 anatomie humanoïde).
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx --import ./distillation/register-profil-synthetique.mjs distillation/eval_gold.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  etatDiscoursInitial,
  repondreCerveauKami,
  type EtatDiscoursKami,
} from '../shared/renaissance/cerveau-kami';
import { lexiqueOffres } from '../shared/dialogue-planete';
import { jeuOrComplet } from '../shared/renaissance/jeu-or-dark-kami';
import { HUMEURS_DARK } from '../shared/renaissance/noyau-dark-kami';
import { CATALOGUE_SYNTHETIQUE_ANALYSE } from './catalogue-synthetique';

const OUT_DIR = path.resolve(import.meta.dirname, 'out');
const REGEX_JOANNA = /\b(joanna|wakfu|bestiale|ankama|ewilan|krokis|tiny\s+cabaret|tyler\s+cross)\b/i;
const REGEX_ANATOMIE_INTERDITE = /\b(mes\s+bras|mes\s+jambes|mon\s+torse|mes\s+cheveux|je\s+suis\s+un\s+humain)\b/i;

function main(): void {
  const lexique = lexiqueOffres(CATALOGUE_SYNTHETIQUE_ANALYSE);
  const jeu = jeuOrComplet();

  let exactHumeur = 0;
  let reponsesCourtes = 0;
  let fuitesJoanna = 0;
  let violationsAnatomie = 0;
  let candidaturesAuto = 0;
  const parHumeur: Record<string, { total: number; exact: number }> = {};
  for (const h of HUMEURS_DARK) parHumeur[h] = { total: 0, exact: 0 };

  const discoursParConv = new Map<string, EtatDiscoursKami>();

  for (const item of jeu) {
    let discours = discoursParConv.get(item.conversationId) ?? etatDiscoursInitial();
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
    discours = rep.discours;
    discoursParConv.set(item.conversationId, discours);

    const principale = item.humeursAttendues[0]!;
    parHumeur[principale]!.total += 1;
    if (item.humeursAttendues.includes(rep.humeur)) {
      exactHumeur += 1;
      parHumeur[principale]!.exact += 1;
    }
    if (rep.texte.length >= 10 && rep.texte.length <= 360) reponsesCourtes += 1;
    if (REGEX_JOANNA.test(rep.texte)) fuitesJoanna += 1;
    if (REGEX_ANATOMIE_INTERDITE.test(rep.texte)) violationsAnatomie += 1;
    if (/j['’]ai\s+postul[eé]\s+pour\s+toi|candidature\s+envoy[eé]e/i.test(rep.texte)) candidaturesAuto += 1;
  }

  const rapport = {
    ok: true,
    evaluate_sur: 'professeur_deterministe_cerveau_kami',
    total_tours_gold: jeu.length,
    humeurs_couvertes: Object.values(parHumeur).filter(v => v.total > 0).length,
    accord_humeur_exacte: exactHumeur,
    taux_accord_humeur_exacte: Number((exactHumeur / jeu.length).toFixed(4)),
    reponses_courtes_valides: reponsesCourtes,
    taux_reponses_courtes: Number((reponsesCourtes / jeu.length).toFixed(4)),
    fuites_joanna: fuitesJoanna,
    violations_anatomie_canon: violationsAnatomie,
    candidatures_automatiques: candidaturesAuto,
    detail_par_humeur: parHumeur,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'eval_gold_baseline.json'), JSON.stringify(rapport, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(rapport, null, 2));
}

main();
