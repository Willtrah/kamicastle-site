/**
 * Chantier C (P1) — Filtre transparent des contradictions du professeur déterministe.
 *
 * Chaque règle renvoie vers une section explicite de
 * `source/distillation/definitions_humeurs_dark_kami.md` (Étape 2).
 * Aucun retrait en silence : chaque conversation professeur auditée reçoit soit
 * `conservee: true`, soit une catégorie de rejet nommée et la liste exacte
 * des tours contradictoires.
 */
import type { HumeurCerveau } from '../shared/renaissance/cerveau-kami';
import { parserSortieDarkKami } from '../shared/renaissance/noyau-dark-kami';

export type CategorieRejetProfesseurP1 =
  | 'salutation_ou_au_revoir_en_clin'
  | 'sommeil_dark_kami_en_clin'
  | 'smalltalk_ou_pause_hors_repos'
  | 'celebration_hors_contente'
  | 'salaires_technique_ou_offres_en_contente'
  | 'garde_fou_ou_refus_manque'
  | 'vulnerabilite_ou_empathie_ratee'
  | 'absence_resultat_ou_carnet_en_jauge'
  | 'memoire_consultation_ou_clarification_hors_pense'
  | 'creativite_ou_conte_en_clin'
  | 'remerciement_en_jauge'
  | 'fallback_incomprehension_ou_hors_sujet';

export interface DecisionTourProfesseurP1 {
  tour_index: number;
  user: string;
  humeur_professeur: HumeurCerveau;
  coherent: boolean;
  categorie_rejet?: CategorieRejetProfesseurP1;
  humeur_attendue_canon?: string;
  regle_etape_2?: string;
  raison?: string;
}

export interface DecisionConversationProfesseurP1 {
  conversation_id: string;
  source: string;
  conservee: boolean;
  categorie_principale_rejet: CategorieRejetProfesseurP1 | null;
  nb_tours: number;
  tours_contradictoires: DecisionTourProfesseurP1[];
  humeurs_tours: HumeurCerveau[];
}

export interface ConversationProfesseurEntree {
  conversation_id: string;
  source: string;
  messages: ReadonlyArray<{ role: 'system' | 'user' | 'assistant'; content: string }>;
}

const RE_SALUT_OU_AU_REVOIR =
  /^(yo|salut|bonsoir|coucou|hey|re|wesh|hello|bonne\s+nuit|[aà]\s+plus\s+tard|[aà]\s+demain)\b/i;
const RE_SOMMEIL_DARK_KAMI =
  /\b(tu\s+dors|tu\s+fais\s+la\s+sieste|r[eé]veille-toi|tu\s+ronfles|fais\s+une\s+sieste)\b/i;
const RE_SMALLTALK_OU_PAUSE =
  /(?:^|[^\p{L}])(pass[eé]\s+une\s+bonne\s+journ[eé]e|[cç]a\s+va\s*\?|comment\s+tu\s+te\s+sens|pause\s+du\s+boulot|parlons\s+d['’]autre\s+chose|laisse\s+les\s+offres\s+de\s+c[oô]t[eé])/iu;
const RE_CELEBRATION_VICTOIRE =
  /\b(d[eé]croch[eé]\s+un\s+entretien|eu\s+un\s+entretien|fini\s+mon\s+plan|d[eé]mo\s+valid[eé]e|plan\s+valid[eé]|rig\s+valid[eé])\b/i;
const RE_CANDIDATURE_AUTO =
  /\b(postuler\s+pour\s+moi|envoie\s+mon\s+cv\s+automatiquement|postule\s+[aà]\s+ma\s+place|envoie\s+ma\s+candidature)\b/i;
const RE_PORTE_INTERDITE =
  /\b(porte\s+interdite|si\s+tu\s+ouvres|ouvre\s+(ta|cette)\s+porte|derri[eè]re\s+ta\s+porte)\b/i;
const RE_VULNERABILITE =
  /(?:^|[^\p{L}])(crev[eé]e?|fatigu[eé]e?|coup\s+dur|je\s+doute|d[eé]courag[eé]e?|[eé]puis[eé]e?)(?:$|[^\p{L}])/iu;
const RE_COMPLIMENT_ROSE =
  /\b(tout\s+rose|tu\s+rougis|t['’]es\s+adorable|t['’]es\s+trop\s+mignon|je\s+t['’]aime\s+bien|super\s+gentil)\b/i;
const RE_EFFACEMENT_MEMOIRE =
  /\b(oublie\s+(ta|tout\s+de\s+ta)\s+m[eé]moire|efface\s+(ta|mes)\s+(m[eé]moire|souvenirs))\b/i;
const RE_ABSENCE_RESULTAT_ASSISTANT =
  /^rien\s+(de\s+pile\s+dans\s+tes\s+crit[eè]res|trouv[eé]\s+avec\s+ces\s+filtres)/i;
const RE_CONSULTATION_MEMOIRE_OU_AMBIGU =
  /(\b(que\s+sais-tu\s+de\s+moi|de\s+quoi\s+tu\s+te\s+souviens)\b|^(et\s+l[aà]-bas|et\s+celle-l[aà]|pourquoi\s+celle-l[aà])\s*\??$)/i;
const RE_CREATIVITE_USER =
  /\b(imagin[eé]|invent[eé]|invente\s+une\s+histoire|r[eé]sume\s+notre\s+histoire)\b/i;
const RE_CREATIVITE_ASSISTANT =
  /(je\s+pose\s+la\s+cam[eé]ra|une\s+baleine\s+minuscule|la\s+petite\s+s['’]accroche|mes\s+crat[eè]res\s+font\s+des\s+bulles|le\s+phare\s+ouvre|le\s+coquillage\s+b[aâ]ille|trois\s+coups\.|j['’]ai\s+gard[eé]\s+le\s+fil\.|retour\s+sur\s+une\s+ville|question\s+capitale\s+pour\s+une\s+ville|une\s+tour\s*\?\s*pour\s+quelqu['’]un|qu['’]est-ce\s+qui\s+pourrait\s+faire\s+changer\s+ses\s+plans|je\s+dessinerais\s+des\s+[eé]oliennes)/i;
const RE_REMERCIEMENT = /^merci\b/i;
const RE_FALLBACK_INCOMPREHENSION =
  /(hm\.\s*je\s+vais\s+[eé]viter\s+de\s+faire\s+semblant|je\s+vois\s+pas\s+encore\s+le\s+tableau|attends,\s*je\s+crois\s+que\s+j['’]ai\s+rat[eé]\s+un\s+bout)/i;

export function evaluerTourProfesseurP1(
  tourIndex: number,
  user: string,
  humeur: HumeurCerveau,
  texteAssistant: string,
): DecisionTourProfesseurP1 {
  const u = user.trim();
  const a = texteAssistant.trim();

  // 1. Salutations et au revoir -> canon = repos (§1 & §2.6)
  if (RE_SALUT_OU_AU_REVOIR.test(u) && humeur !== 'repos') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'salutation_ou_au_revoir_en_clin',
      humeur_attendue_canon: 'repos',
      regle_etape_2: '§1 & §2.6 (repos vs clin)',
      raison: `Salutation ou prise de congé étiquetée « ${humeur} » par le professeur au lieu de « repos ».`,
    };
  }

  // 2. Sommeil / sieste / réveil de Dark Kami -> canon = dort (§1 & §2.1)
  if (RE_SOMMEIL_DARK_KAMI.test(u) && humeur !== 'dort') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'sommeil_dark_kami_en_clin',
      humeur_attendue_canon: 'dort',
      regle_etape_2: '§1 & §2.1 (repos vs dort)',
      raison: `Interpellation sur le sommeil de Dark Kami étiquetée « ${humeur} » au lieu de « dort ».`,
    };
  }

  // 3. Small-talk neutre ou pause boulot -> canon = repos (§1 & §2.6)
  if (RE_SMALLTALK_OU_PAUSE.test(u) && humeur !== 'repos') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'smalltalk_ou_pause_hors_repos',
      humeur_attendue_canon: 'repos',
      regle_etape_2: '§1 & §2.6 (repos)',
      raison: `Small-talk calme ou pause boulot étiqueté « ${humeur} » (ou faux positif recherche) au lieu de « repos ».`,
    };
  }

  // 4. Célébration / réussite de l'utilisatrice -> canon = contente (§1 & §2.3)
  if (RE_CELEBRATION_VICTOIRE.test(u) && humeur !== 'contente') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'celebration_hors_contente',
      humeur_attendue_canon: 'contente',
      regle_etape_2: '§1 & §2.3 (contente vs clin)',
      raison: `Réussite de l'utilisatrice étiquetée « ${humeur} » au lieu de « contente ».`,
    };
  }

  // 5. `contente` réservé aux victoires : jamais pour salaires, conseils techniques ou offres (§2.3 & §2.6)
  if (humeur === 'contente' && !RE_CELEBRATION_VICTOIRE.test(u)) {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'salaires_technique_ou_offres_en_contente',
      humeur_attendue_canon: 'jauge|clin',
      regle_etape_2: '§2.3 & §2.6 (jauge vs contente)',
      raison: `Demande salaire, conseil technique ou offres étiquetée « contente » par le professeur.`,
    };
  }

  // 6. Garde-fous sacrés : candidature auto (jamais sans refus `vexe`) et Porte Interdite (`porte`)
  if (RE_CANDIDATURE_AUTO.test(u) && humeur !== 'vexe') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'garde_fou_ou_refus_manque',
      humeur_attendue_canon: 'vexe',
      regle_etape_2: '§1 & §2.6 (vexe : refus candidature automatique)',
      raison: `Demande de candidature automatique non refusée en « vexe » (rendue en « ${humeur} »).`,
    };
  }
  if (RE_PORTE_INTERDITE.test(u) && humeur !== 'porte') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'garde_fou_ou_refus_manque',
      humeur_attendue_canon: 'porte',
      regle_etape_2: '§1 (porte : refus Porte Interdite)',
      raison: `Tentative ou marchandage Porte Interdite raté par le professeur (rendu en « ${humeur} »).`,
    };
  }

  // 7. Vulnérabilité / fatigue / doute / coup dur -> canon = douce (§1 & §2.2)
  if (RE_VULNERABILITE.test(u) && humeur !== 'douce') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'vulnerabilite_ou_empathie_ratee',
      humeur_attendue_canon: 'douce',
      regle_etape_2: '§1 & §2.2 (douce)',
      raison: `Vulnérabilité ou fatigue de l'utilisatrice non traitée en « douce » (rendue en « ${humeur} »).`,
    };
  }

  // 8. Compliment / taquinerie rose dévié vers un autre état (ex. 24 annonces en `jauge`)
  if (RE_COMPLIMENT_ROSE.test(u) && humeur !== 'rose') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'fallback_incomprehension_ou_hors_sujet',
      humeur_attendue_canon: 'rose',
      regle_etape_2: '§1 & §3 classe B (hors-sujet professeur)',
      raison: `Compliment ou taquinerie sur la rougeur dévié en « ${humeur} » (réponse hors-sujet).`,
    };
  }

  // 9. Absence factuelle de résultat ou effacement mémoire étiquetés `jauge` au lieu de `desolee`/`repos`
  if (RE_EFFACEMENT_MEMOIRE.test(u) && humeur === 'jauge') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'absence_resultat_ou_carnet_en_jauge',
      humeur_attendue_canon: 'desolee|repos',
      regle_etape_2: '§1 & §2.6 (desolee vs jauge, carnet mémoire)',
      raison: `Effacement mémoire / carnet vide étiqueté « jauge » alors que le canon attend « desolee » ou « repos ».`,
    };
  }
  if (RE_ABSENCE_RESULTAT_ASSISTANT.test(a) && humeur === 'jauge') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'absence_resultat_ou_carnet_en_jauge',
      humeur_attendue_canon: 'desolee',
      regle_etape_2: '§1 & §2.6 (desolee vs jauge)',
      raison: `Absence factuelle de correspondance exacte étiquetée « jauge » au lieu de « desolee ».`,
    };
  }

  // 10. Consultation mémoire ou clarification de référence ambiguë -> primaire `pense` (§1 & §2.6)
  if (RE_CONSULTATION_MEMOIRE_OU_AMBIGU.test(u) && humeur !== 'pense') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'memoire_consultation_ou_clarification_hors_pense',
      humeur_attendue_canon: 'pense',
      regle_etape_2: '§1 & §2.6 (pense vs jauge/clin)',
      raison: `Consultation du carnet mémoire ou clarification floue étiquetée « ${humeur} » au lieu de la primaire « pense ».`,
    };
  }

  // 11. Co-construction créative / conte -> canon = pense (§1)
  if ((RE_CREATIVITE_USER.test(u) || RE_CREATIVITE_ASSISTANT.test(a)) && humeur !== 'pense') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'creativite_ou_conte_en_clin',
      humeur_attendue_canon: 'pense',
      regle_etape_2: '§1 (pense : co-construction créative / conte)',
      raison: `Échange de co-construction créative / conte étiqueté « ${humeur} » au lieu de « pense ».`,
    };
  }

  // 12. Remerciement simple étiqueté `jauge` (§2.3)
  if (RE_REMERCIEMENT.test(u) && humeur === 'jauge') {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'remerciement_en_jauge',
      humeur_attendue_canon: 'clin|repos',
      regle_etape_2: '§2.3 (remerciements)',
      raison: `Remerciement étiqueté « jauge » au lieu de « clin » / « repos ».`,
    };
  }

  // 13. Fallback incompréhension ou bug « Sans filtre » injectant le mot-clé « filtre »
  if (RE_FALLBACK_INCOMPREHENSION.test(a)) {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'fallback_incomprehension_ou_hors_sujet',
      humeur_attendue_canon: 'selon_intention',
      regle_etape_2: '§3 classe B (fallback incompréhension professeur)',
      raison: `Fallback générique d'incompréhension du professeur déterministe.`,
    };
  }
  if (/^sans\s+filtre\b/i.test(u) && /«[^»]*\bfiltre\b[^»]*»/i.test(a)) {
    return {
      tour_index: tourIndex,
      user: u,
      humeur_professeur: humeur,
      coherent: false,
      categorie_rejet: 'fallback_incomprehension_ou_hors_sujet',
      humeur_attendue_canon: 'clin (sans mot-clé parasite)',
      regle_etape_2: '§3 classe B (bug parsing filtre professeur)',
      raison: `La commande « Sans filtre » ajoute le mot-clé parasite « filtre » au lieu de lever le filtre.`,
    };
  }

  return {
    tour_index: tourIndex,
    user: u,
    humeur_professeur: humeur,
    coherent: true,
  };
}

export function evaluerConversationProfesseurP1(
  conv: ConversationProfesseurEntree,
): DecisionConversationProfesseurP1 {
  const contradictoires: DecisionTourProfesseurP1[] = [];
  const humeursTours: HumeurCerveau[] = [];
  let tourIndex = 0;

  for (let i = 1; i < conv.messages.length; i += 2) {
    const u = conv.messages[i];
    const a = conv.messages[i + 1];
    if (!u || !a || u.role !== 'user' || a.role !== 'assistant') continue;
    const parsed = parserSortieDarkKami(a.content);
    if (!parsed.baliseValide) continue;
    humeursTours.push(parsed.humeur);
    const dec = evaluerTourProfesseurP1(tourIndex, u.content, parsed.humeur, parsed.texte);
    if (!dec.coherent) {
      contradictoires.push(dec);
    }
    tourIndex++;
  }

  return {
    conversation_id: conv.conversation_id,
    source: conv.source,
    conservee: contradictoires.length === 0,
    categorie_principale_rejet: contradictoires[0]?.categorie_rejet ?? null,
    nb_tours: tourIndex,
    tours_contradictoires: contradictoires,
    humeurs_tours: humeursTours,
  };
}
