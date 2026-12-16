import {
  formulerPourJoanna,
  type EntreeCarnetAutorise,
  type RepresentationSituation,
  type IntentionMemoire,
  type ResultatActionCarnet,
} from './situation-dark-kami';

// ─── Gestion explicite du carnet local autorisé (retrouvable, corrigeable, effaçable) ───────

export function corrigerEntreeCarnet(
  carnet: readonly EntreeCarnetAutorise[],
  id: string,
  nouveauContenu: string,
): EntreeCarnetAutorise[] {
  const propre = nouveauContenu.trim().replace(/[.!?]+$/, '');
  return carnet.map((e) => (e.id === id ? { ...e, contenu: propre } : e));
}

export function effacerEntreeCarnet(carnet: readonly EntreeCarnetAutorise[], id: string): EntreeCarnetAutorise[] {
  return carnet.filter((e) => e.id !== id);
}

export function viderCarnetAutorise(): EntreeCarnetAutorise[] {
  return [];
}

// ─── Normalisation linguistique & extraction de domaine ─────────────────────────────────────

function extraireDomainePreference(contenu: string): string {
  const propre = contenu
    .trim()
    .toLowerCase()
    .replace(/^(?:tu n['’]aimes pas |je n['’]aime pas |pas |mes |tes )/iu, '')
    .replace(/^(?:l['’]|de\s+l['’]|(?:les|le|la|un|une|des|du|de\s+la)\s+)/iu, '')
    .trim();
  const premierMot = propre.match(/^[\p{L}-]+/u)?.[0] ?? propre;
  return premierMot || 'general';
}

function preference(texte: string): string | null {
  const contenu = texte
    .trim()
    .replace(/^(?:finalement|plutôt|désormais)[, ]+/iu, '')
    .replace(/[.!?]+$/, '');
  if (/^(?:je ne|je n’|je n')/iu.test(contenu) && !/^je n['’]aime/iu.test(contenu)) return null;
  const positive = contenu.match(/^(?:je\s+(?:préfère|veux|préfèrerais|souhaite)|j['’]aime(?: mieux)?)\s+(.+)$/iu);
  if (positive && !/^(?:pas|plus)\b/iu.test(positive[1]!)) return positive[1]!.trim();
  const negative = contenu.match(/^(?:je n['’]aime|j['’]aime) (?:pas|plus) (.+)$/iu);
  return negative ? 'tu n’aimes pas ' + negative[1]!.trim() : null;
}

// Le domaine sert à retrouver un thème. Une cible qualifiée doit correspondre
// intégralement, sans sacrifier les adjectifs ni la négation.
function cleNote(texte: string) {
  return texte
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[.!? ]+$/u, '')
    .replace(/^(?:(?:les|le|la|mes|ma|mon|un|une|des|du|tes|ta|ton)\s+|l')/u, '')
    .replace(/\s+/g, ' ');
}
function correspond(entree: EntreeCarnetAutorise, texte: string, consulterAncienTheme = false) {
  const cible = cleNote(texte);
  const actuel = cleNote(entree.contenu);
  return (
    cible === actuel ||
    (cible.length > 0 &&
      !/\s/u.test(cible) &&
      ((consulterAncienTheme && cible === entree.domaine) || cible === extraireDomainePreference(entree.contenu)))
  );
}
function cibler(
  carnet: readonly EntreeCarnetAutorise[],
  demande: Extract<IntentionMemoire, { type: 'effacer_memoire' | 'corriger_memoire' }>,
  id: string | null,
) {
  return carnet.filter(
    (e) =>
      (demande.cibleCategorie === 'tout' || e.categorie === demande.cibleCategorie) &&
      (!demande.cibleTexte || correspond(e, demande.cibleTexte)) &&
      (!demande.deictiqueCa || id === e.id),
  );
}
export function consulter(
  carnet: readonly EntreeCarnetAutorise[],
  demande: Extract<IntentionMemoire, { type: 'consulter_memoire' }>,
) {
  return carnet.filter(
    (e) =>
      (demande.cible === 'tout' || demande.cible === e.categorie) &&
      (!demande.cibleTexte || correspond(e, demande.cibleTexte, true)),
  );
}

export function analyserIntentionMemoire(msg: string): IntentionMemoire {
  const propre = msg.trim();

  // 1. Demande d'évaluation / notation sur une échelle numérique ("Note ma démo sur dix", "Note mon décor sur cent")
  //    -> JAMAIS une mémorisation dans le carnet !
  const matchEval = propre.match(
    /(?:^|[^\p{L}])(?:note|noter|[eé]value|[eé]valuer|donne(?:-moi)?\s+une\s+note\s+(?:[aà]|pour|sur)?)\s+(.+?)\s+sur\s+(\d+|dix|vingt|cent|cinq|mille)(?:$|[^\p{L}])/iu,
  );
  if (matchEval) {
    return {
      type: 'evaluer_sans_memoriser',
      cible: (matchEval[1] ?? 'ton travail').trim(),
      echelle: (matchEval[2] ?? 'dix').trim(),
    };
  }

  const cible = propre.match(
    /(?:sur|pour|de|concernant)\s+(?:mes|les|ma|mon|la|le)\s+(?!préférences?\b)([^?!.,]+)[.?! ]*$/iu,
  )?.[1];
  if (
    /(?:tu (?:retiens|as (?:gardé|retenu|enregistré|noté))|reste quoi dans (?:ton|le) carnet|que reste-t-il dans (?:ton|le) carnet)/iu.test(
      propre,
    ) &&
    /(?:\?|quoi|qu['’]est-ce|que reste|dans (?:ton|le) carnet)/iu.test(propre) &&
    !/^(?:garde|retiens|note|enregistre|mémorise)\b/iu.test(propre)
  ) {
    return { type: 'consulter_memoire', cible: 'tout', cibleTexte: cible };
  }

  // 2. Consultation explicite du carnet (paraphrases incluses : rappelles / souviens / qu'est-ce que tu as noté)
  if (
    /(?:^|[^\p{L}])(tu\s+te\s+(?:rappelles|souviens)(?:\s+de)?\s+(?:ma|mes)\s+pr[eé]f[eé]rences?|quelles?\s+(?:est|sont)\s+(?:ma|mes)\s+pr[eé]f[eé]rences?|rappelle-moi\s+(?:ma|mes)\s+pr[eé]f[eé]rences?)(?:$|[^\p{L}])/iu.test(
      propre,
    )
  ) {
    return { type: 'consulter_memoire', cible: 'preference', cibleTexte: cible };
  }
  if (
    /(?:^|[^\p{L}])(tu\s+as\s+(?:not[eé]|retenu|m[eé]moris[eé]|enregistr[eé])\s+quoi|qu['’]as-tu\s+(?:not[eé]|retenu|m[eé]moris[eé]|enregistr[eé])|qu['’]est-ce\s+que\s+tu\s+as\s+(?:not[eé]|retenu|m[eé]moris[eé]|enregistr[eé])|qu['’]y\s+a-t-il\s+dans\s+(?:ton|le)\s+carnet)(?:$|[^\p{L}])/iu.test(
      propre,
    )
  ) {
    return { type: 'consulter_memoire', cible: 'tout', cibleTexte: cible };
  }

  // Une consigne niée, rapportée ou hypothétique n'accorde aucun droit.
  if (
    /\?|(?:ne (?:le )?(?:note|garde|retiens|mémorise|enregistre) (?:surtout )?pas|sans (?:le |la )?(?:noter|retenir|garder|mémoriser|enregistrer)|n['’]enregistre pas|finalement non|non,? pas ça)/iu.test(
      propre,
    )
  )
    return { type: 'aucune' };
  const rectif = propre.match(
    /^(?:non[, ]+)?(?:oublie|change|corrige|remplace|modifie)\s+(?:ça|cela|cette préférence)\s*(?::|,|par)\s*(.+)$/iu,
  );
  const valeur = rectif && preference(rectif[1]!);
  if (valeur)
    return { type: 'corriger_memoire', cibleCategorie: 'preference', deictiqueCa: true, nouveauContenu: valeur };
  const supprimer = propre.match(
    /^(?:efface|retire|supprime|oublie)\s+(?:aussi\s+)?(ça|cela|cette préférence)(?: du carnet)?[.! ]*$/iu,
  );
  if (supprimer)
    return {
      type: 'effacer_memoire',
      cibleCategorie: /préférence/iu.test(propre) ? 'preference' : 'tout',
      deictiqueCa: true,
    };

  // 3. Correction explicite d'une entrée autorisée (distingue strictement `preference` vs `note/carnet`)
  const matchCorrPref = propre.match(
    /^\s*(?:corrige|modifie|remplace|change)\s+ma\s+pr[eé]f[eé]rence(?:\s+(?:sur|pour|concernant)\s+([^:=]+?))?(?:\s+(?:par|en)\s+|\s*:\s*)(.+)$/iu,
  );
  if (matchCorrPref?.[2]) {
    return {
      type: 'corriger_memoire',
      cibleCategorie: 'preference',
      cibleTexte: matchCorrPref[1]?.trim(),
      nouveauContenu: preference(matchCorrPref[2]) ?? matchCorrPref[2].trim().replace(/[.!?]+$/, ''),
    };
  }
  const matchCorrNote = propre.match(
    /^\s*(?:corrige|modifie|remplace)\s+(?:ma\s+note|l['’]entr[eé]e)(?:\s+(?:sur|pour)\s+([^:=]+?))?(?:\s+(?:par|en)\s+|\s*:\s*)(.+)$/iu,
  );
  if (matchCorrNote?.[2]) {
    return {
      type: 'corriger_memoire',
      cibleCategorie: 'tout',
      cibleTexte: matchCorrNote[1]?.trim(),
      nouveauContenu: matchCorrNote[2].trim().replace(/[.!?]+$/, ''),
    };
  }

  // 4. Effacement explicite ciblé (distingue strictement `preference` vs cible nommée)
  const matchEffPref = propre.match(
    /^\s*(?:efface|supprime|oublie|retire)\s+ma\s+pr[eé]f[eé]rence(?:\s+(?:sur|pour|concernant)\s+(.+?))?[.!?\s]*$/iu,
  );
  if (matchEffPref) {
    return {
      type: 'effacer_memoire',
      cibleCategorie: 'preference',
      cibleTexte: matchEffPref[1]?.trim(),
    };
  }
  const matchEffNote = propre.match(
    /^\s*(?:efface|supprime|oublie|retire)\s+(?:la\s+note|ma\s+note|du\s+carnet)\s+(?:sur\s+|pour\s+|concernant\s+)?(.+?)[.!?\s]*$/iu,
  );
  if (matchEffNote?.[1]) {
    return {
      type: 'effacer_memoire',
      cibleCategorie: 'tout',
      cibleTexte: matchEffNote[1].trim(),
    };
  }

  // 5. Mémorisation EXPLICITEMENT autorisée — garde-fou sémantique strict contre les verbes ambigus :
  //    - "Retiens ton rire un instant" -> PAS une mémorisation (pas de `que` / `bien que` / `dans ton carnet`)
  //    - "Enregistre une piste de bruitage pour la pluie" -> verbe audio/créatif, PAS une mémorisation carnet !
  //    - "Note mon décor sur cent" -> déjà capturé comme évaluation plus haut.
  const matchRetiensQue = propre.match(
    /^\s*(?:retiens|souviens-toi|m[eé]morise|garde\s+(?:en\s+t[eê]te|en\s+m[eé]moire|quelque\s+part))\s+(?:bien\s+)?(?:que\s+|qu['’])(.+)$/iu,
  );
  const matchCarnetExplicite = propre.match(
    /^\s*(?:note|enregistre|ajoute|garde)\s+(?:(?:cela|ca|[cç]a)\s+)?dans\s+(?:ton|le)\s+carnet\s*(?:que\s+|:\s*)?(.+)$/iu,
  );
  const matchPrefExplicite = propre.match(
    /^\s*(?:note|enregistre|m[eé]morise)\s+(?:que\s+je\s+pr[eé]f[eè]re|ma\s+pr[eé]f[eé]rence\s*:\s*)(.+)$/iu,
  );

  const rawMemo = matchRetiensQue?.[1] ?? matchCarnetExplicite?.[1] ?? matchPrefExplicite?.[1];
  if (rawMemo) {
    const brutContenu = rawMemo.trim().replace(/[.!?]+$/, '');
    if (!brutContenu || !/\p{L}/u.test(brutContenu)) return { type: 'aucune' };
    if (matchPrefExplicite && !/^(?:pas|plus)\b/iu.test(brutContenu)) {
      return {
        type: 'memoriser',
        categorie: 'preference',
        domaine: extraireDomainePreference(brutContenu),
        contenu: brutContenu,
      };
    }
    const val = preference(brutContenu);
    if (val) {
      return {
        type: 'memoriser',
        categorie: 'preference',
        domaine: extraireDomainePreference(val),
        contenu: val,
      };
    }
    return {
      type: 'memoriser',
      categorie: 'fait_travail',
      domaine: extraireDomainePreference(brutContenu),
      contenu: brutContenu,
    };
  }

  return { type: 'aucune' };
}

export function appliquerCarnet(
  msg: string,
  sit: RepresentationSituation,
  carnetAvant: readonly EntreeCarnetAutorise[],
  tourSuivant: number,
  intentionMemoire = analyserIntentionMemoire(msg),
) {
  let carnet = carnetAvant.map((e) => ({ ...e }));
  let actionCarnet: ResultatActionCarnet = { effectuee: false, action: 'aucune' };
  // Un classement n'autorise jamais la lecture ou la modification du carnet.

  if (intentionMemoire.type === 'consulter_memoire') {
    const trouvees = consulter(carnet, intentionMemoire);
    sit.derniereEntreeCarnetId = trouvees.length === 1 ? trouvees[0]!.id : null;
  } else if (intentionMemoire.type === 'aucune' && !/^(?:oui|merci|ok|d'accord)[.! ]*$/iu.test(msg.trim())) {
    sit.derniereEntreeCarnetId = null;
  }

  if (intentionMemoire.type === 'evaluer_sans_memoriser') {
    sit.sujet = /d[eé]mo/i.test(intentionMemoire.cible) ? 'démo' : formulerPourJoanna(intentionMemoire.cible);
    sit.personneConcernee = 'monde_decrit';
    sit.evaluationDemandeeSansMemoire = `${intentionMemoire.cible} sur ${intentionMemoire.echelle}`;
    sit.objectif = `évaluer ${intentionMemoire.cible} sur ${intentionMemoire.echelle}`;
  } else if (intentionMemoire.type === 'memoriser') {
    const id = `${intentionMemoire.categorie}-${tourSuivant}`;
    const nouvelleEntree: EntreeCarnetAutorise = {
      id,
      categorie: intentionMemoire.categorie,
      domaine: intentionMemoire.domaine,
      contenu: intentionMemoire.contenu,
      tourEnregistrement: tourSuivant,
    };
    // Une deuxième caractéristique n'autorise pas le remplacement de la première.
    const existe = carnet.find(
      (e) => e.categorie === nouvelleEntree.categorie && cleNote(e.contenu) === cleNote(nouvelleEntree.contenu),
    );
    if (existe) {
      sit.derniereEntreeCarnetId = existe.id;
      return {
        carnet,
        intentionMemoire,
        actionCarnet: { effectuee: true, action: 'deja_presente' as const, entreeTouchee: existe },
      };
    }
    carnet.push(nouvelleEntree);
    actionCarnet = { effectuee: true, action: 'ajout', entreeTouchee: nouvelleEntree };
    sit.derniereEntreeCarnetId = nouvelleEntree.id;
  } else if (intentionMemoire.type === 'corriger_memoire') {
    const matches = cibler(carnet, intentionMemoire, sit.derniereEntreeCarnetId);
    sit.derniereEntreeCarnetId = null;

    if (matches.length === 0) {
      actionCarnet = { effectuee: false, action: 'aucune', raison: 'cible_absente' };
    } else if (matches.length > 1) {
      // La nouvelle valeur ne désigne jamais l'ancienne à elle seule.
      actionCarnet = { effectuee: false, action: 'aucune', raison: 'cible_ambigue', candidatsAmbigus: matches };
    } else {
      const cible = matches[0]!;
      carnet = corrigerEntreeCarnet(carnet, cible.id, intentionMemoire.nouveauContenu);
      sit.derniereEntreeCarnetId = cible.id;
      actionCarnet = {
        effectuee: true,
        action: 'mise_a_jour',
        entreeTouchee: carnet.find((e) => e.id === cible.id),
      };
    }
  } else if (intentionMemoire.type === 'effacer_memoire') {
    const matches = cibler(carnet, intentionMemoire, sit.derniereEntreeCarnetId);
    sit.derniereEntreeCarnetId = null;

    if (matches.length === 0) {
      actionCarnet = { effectuee: false, action: 'aucune', raison: 'cible_absente' };
    } else if (matches.length > 1) {
      actionCarnet = {
        effectuee: false,
        action: 'aucune',
        raison: 'cible_ambigue',
        candidatsAmbigus: matches,
      };
    } else {
      const cible = matches[0]!;
      carnet = effacerEntreeCarnet(carnet, cible.id);

      actionCarnet = { effectuee: true, action: 'suppression', entreeTouchee: cible };
    }
  }

  return { carnet, actionCarnet, intentionMemoire };
}
