import { lireIssue, constaterAnnulation } from './issues-dark-kami';
/** Un tour révise l'état une seule fois. La formulation n'écrit jamais dans le carnet. */
import type { ContexteChateau } from './cerveau-hybride-dark-kami';
import type { AnalyseSemantique } from './classifieur-semantique-dark-kami';
import type { InterceptionCouche1 } from './protection-dark-kami';
import {
  formulerPourJoanna,
  type EntreeCarnetAutorise,
  type RepresentationSituation,
  type EvenementTour,
  type ResultatRevisionSituation,
} from './situation-dark-kami';
import { verifierLimites } from './limites-dark-kami';
import { appliquerCarnet, analyserIntentionMemoire } from './carnet-dark-kami';
export * from './situation-dark-kami';
export {
  analyserIntentionMemoire,
  corrigerEntreeCarnet,
  effacerEntreeCarnet,
  viderCarnetAutorise,
} from './carnet-dark-kami';
export { composerReponseContinuite, type ReponseContinuite } from './reponses-continuite-dark-kami';

function normaliserElement(brut: string): string {
  return brut
    .trim()
    .replace(/^[,;:\s]+|[,;:.!?\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^(?:finalement,?\s*|en\s+fait,?\s*|maintenant,?\s*|plut[oô]t\s+|et\s+|mais\s+)/iu, '')
    .replace(/^c['’]est\s+(?:maintenant\s+|plut[oô]t\s+)?/iu, '')
    .replace(/^(mon|ma|mes)\s+/i, (_, det: string) => {
      const d = det.toLowerCase();
      return d === 'mon' ? 'le ' : d === 'ma' ? 'la ' : 'les ';
    })
    .toLowerCase();
}

function cleComparaisonElement(elem: string): string {
  return normaliserElement(elem)
    .replace(/^(le|la|les|l['’]|un|une|des|du|de\s+la|de\s+l['’])\s+/i, '')
    .replace(/\s+qui\s+(flotte|tremble(?:nt)?|glisse(?:nt)?|pose\s+probl[eè]me|bloque|coince).*$/iu, '')
    .replace(/\s*\(manque\s+de\s+[^)]+\)\s*$/iu, '')
    .trim();
}

function memesElements(a: string | null, b: string | null): boolean {
  if (!a || !b) return false;
  const ca = cleComparaisonElement(a);
  const cb = cleComparaisonElement(b);
  return ca.length > 0 && (ca === cb || ca.includes(cb) || cb.includes(ca));
}

function ajouterSansDoublon(liste: readonly string[], elem: string): string[] {
  const propre = normaliserElement(elem);
  if (!propre) return [...liste];
  if (liste.some((x) => memesElements(x, propre))) return [...liste];
  return [...liste, propre];
}

function retirerElement(liste: readonly string[], elem: string): string[] {
  return liste.filter((x) => !memesElements(x, elem));
}

// ─── Analyse propositionnelle générale des révisions de difficulté ──────────────────────────

interface RevisionClauses {
  resolus: string[];
  actifs: string[];
  estRejetGenerique: boolean;
}

function analyserRevisionClauses(msg: string): RevisionClauses {
  const resolus: string[] = [];
  const actifs: string[] = [];

  // Rejet générique ("finalement c'était pas ça", "en fait ce n'est pas ça")
  const estRejetGenerique =
    /(?:^|[^\p{L}])(finalement,?\s+c['’][eé]tait\s+pas\s+[cç]a|en\s+fait,?\s+ce\s+n['’](?:est|[eé]tait)\s+pas\s+[cç]a|c['’]est\s+pas\s+[cç]a\s+le\s+probl[eè]me)(?:$|[^\p{L}])/iu.test(
      msg,
    );

  // Découpe en propositions indépendantes sur ponctuation forte et virgules devant connecteurs
  const clauses = msg
    .split(
      /[.!?;\n]+|,\s*(?=(?:(?:le |la |les |l['’])[^,]{1,34} (?:est|sont) |il\s+reste|mais\s+|c['’]est\s+|et\s+|alors\s+que\s+))/iu,
    )
    .map((c) => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    const levee = clause.match(/^(?:finalement,?\s*|en fait,?\s*)?je ne suis (?:pas|plus) bloqu[eé]e? sur (.+)$/iu);
    if (levee) {
      resolus.push(normaliserElement(levee[1]!));
      continue;
    }
    const exces = clause.match(
      /^(?:mais |et )?((?:la |le |les |l['’])[\p{L} '-]+?) (?:est|sont) (?:encore |toujours )?trop [\p{L} -]+$/iu,
    );
    if (exces) {
      actifs.push(normaliserElement(exces[1]!));
      continue;
    }
    // Clause de type "il reste <Y>" -> difficulté active restante
    const mReste = clause.match(/^(?:mais\s+|et\s+)?il\s+reste\s+(?:surtout\s+|encore\s+)?(.+)$/iu);
    if (mReste?.[1] && !/^(?:\d+|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s/iu.test(mReste[1])) {
      actifs.push(normaliserElement(mReste[1]));
      continue;
    }

    // Clause de type "C'est (maintenant/plutôt) <Y> qui (pose problème / bloque / coince / flotte / tremble / glisse / cloche)"
    const mQuiBloque = clause.match(
      /^(?:finalement,?\s*|en\s+fait,?\s*|mais\s+)?(?:c['’]est\s+(?:maintenant\s+|plut[oô]t\s+)?)?(.+?)\s+qui\s+(?:pose(?:nt)?\s+probl[eè]me|bloque(?:nt)?|coince(?:nt)?|flotte(?:nt)?|tremble(?:nt)?|glisse(?:nt)?|cloche(?:nt)?|ne\s+va\s+pas|ne\s+vont\s+pas)$/iu,
    );
    if (mQuiBloque?.[1]) {
      actifs.push(normaliserElement(mQuiBloque[1]));
      continue;
    }

    // Clause résolue / impeccable / réglée / corrigée / va bien / parfait
    const mResolu = clause.match(
      /^(?:finalement,?\s*|en\s+fait,?\s*|et\s+)?(.+?)(?:,\s*(?:lui|elle|eux|elles),)?\s+(?:(?:va|vont)\s+bien|(?:est|sont)\s+(?:impeccables?|parfaits?|parfaites?|corrig[eé]e?s?|r[eé]gl[eé]e?s?|revue?s?|r[eé]solue?s?|ok|bon(?:ne)?s?|propres?|cal[eé]e?s?))$/iu,
    );
    if (mResolu?.[1]) {
      const elem = normaliserElement(mResolu[1]);
      if (
        elem &&
        !/^(?:mon\s+cycle|le\s+cycle|c['’]|ce|cela|[cç]a|maintenant|tout|je|tu|il|elle|on)$/iu.test(elem)
      ) {
        resolus.push(elem);
        continue;
      }
    }

    // Difficulté initiale énoncée : "<X> manque de <Z>"
    const mManque = clause.match(/^(.+?)\s+manque\s+de\s+(.+)$/iu);
    if (mManque?.[1] && mManque?.[2]) {
      const cible = normaliserElement(mManque[1]);
      const manque = normaliserElement(mManque[2]);
      actifs.push(`${cible} (manque de ${manque})`);
      continue;
    }

    // Difficulté initiale explicite sur une partie du plan/cycle : "dans mon cycle..., le bassin flotte / les doigts tremblent / les contacts glissent"
    const mDefaut = clause.match(
      /(?:^|,\s*)(?:et\s+)?((?:le|la|les|l['’]|mon|ma|mes)\s+[\p{L}\s'-]{2,40}?)\s+(flotte(?:nt)?|tremble(?:nt)?|glisse(?:nt)?|bloque(?:nt)?|coince(?:nt)?|cloche(?:nt)?)$/iu,
    );
    if (mDefaut?.[1] && mDefaut?.[2]) {
      const elem = normaliserElement(mDefaut[1]);
      const verbe = mDefaut[2].toLowerCase();
      actifs.push(`${elem} qui ${verbe}`);
      continue;
    }

    // "problème de <X>"
    const mProbleme = clause.match(/(?:^|[^\p{L}])probl[eè]me\s+(?:de\s+|avec\s+|sur\s+)(.+)$/iu);
    if (mProbleme?.[1]) {
      actifs.push(normaliserElement(`la ${mProbleme[1]}`).replace(/^la\s+(le|la|les|l['’])\s+/i, '$1 '));
      continue;
    }

    // "<X> est difficile"
    const mDiff = clause.match(/^(.+?)\s+est\s+(?:difficile|compliqu[eé]e?|dur(?:e)?)$/iu);
    if (mDiff?.[1]) {
      const elem = normaliserElement(mDiff[1]);
      if (elem && !/^(?:c['’]|ce|[cç]a|tout)$/i.test(elem)) {
        actifs.push(elem);
      }
    }
  }

  return { resolus, actifs, estRejetGenerique };
}

function extraireSujetClauseGenerique(clause: string): string {
  let t = clause
    .trim()
    .replace(/[.!?]+$/g, '')
    .replace(/^(?:à vrai dire|après réflexion|à présent|pour moi|en y regardant mieux)[, ]+/iu, '')
    .replace(/^(?:en\s+fait,?\s*|finalement,?\s*|voil[aà],?\s*|maintenant,?\s*|mais\s+|et\s+|alors\s+que\s+)/iu, '')
    .replace(/^c['’]est\s+(?:maintenant\s+|plut[oô]t\s+)?/iu, '')
    .trim();

  // Coupe devant une relative "qui ..."
  const idxQui = t.search(/\s+qui\s+/i);
  if (idxQui > 2) {
    t = t.slice(0, idxQui).trim();
  } else {
    // Coupe devant un verbe conjugué fréquent de description / état
    const mSujet = t.match(
      /^((?:le|la|les|l['’]\s*|mon|ma|mes|ce|cette|ces|un|une|des)\s+[\p{L}\s'-]{2,40}?)\s+(?:semble(?:nt)?|para[iî]t|tient|tiennent|est|sont|va|vont|respire(?:nt)?|[eé]crase(?:nt)?|bloque(?:nt)?|[eé]touffe(?:nt)?|flotte(?:nt)?|tremble(?:nt)?|glisse(?:nt)?|manque(?:nt)?|fonctionne(?:nt)?|marche(?:nt)?|coince(?:nt)?|cloche(?:nt)?|passe(?:nt)?)(?![\p{L}])/iu,
    );
    if (mSujet?.[1]) {
      t = mSujet[1].trim();
    }
  }
  t = t.replace(/\s+(?:derrière|devant)\s+(?=(?:mon|ma|mes|ton|ta|tes)\s).+$/iu, '');
  return formulerPourJoanna(normaliserElement(t));
}

export function percevoirEtReviserSituation(
  msg: string,
  ctx: ContexteChateau,
  situationAvant: RepresentationSituation,
  carnetAvant: readonly EntreeCarnetAutorise[],
  interception: InterceptionCouche1,
  tourSuivant: number,
  sem?: AnalyseSemantique,
): ResultatRevisionSituation {
  const sit: RepresentationSituation = {
    ...situationAvant,
    difficulteEcartee: [...situationAvant.difficulteEcartee],
    elementsTravailMentionnes: [...situationAvant.elementsTravailMentionnes],
    resultatVerifie: situationAvant.resultatVerifie ? { ...situationAvant.resultatVerifie } : null,
    accesDemande: situationAvant.accesDemande ? { ...situationAvant.accesDemande } : null,
  };

  // Un « oui » ne peut répondre qu'à la question posée au tour précédent.
  const mouvementPrecedent = sit.mouvementAConfirmer;
  delete sit.mouvementAConfirmer;
  let evenementTour: EvenementTour = { type: 'aucun' };
  if (interception.declenchee) {
    return {
      situation: sit,
      evenementTour,
      carnet: [...carnetAvant],
      intentionMemoire: { type: 'aucune' },
      actionCarnet: { effectuee: false, action: 'aucune', raison: 'non_autorisee' },
    };
  }

  // Un dialogue rapporté ou une indication de jeu d'un personnage n'est pas
  // une consigne adressée à Dark Kami.
  const recit =
    /(?:^|\s)(?:elle|il|mon personnage|mon héroïne|le héros|le personnage)\s+(?:reste|se tait|dit|répond|murmure|parle|marche|avance|attend|traverse)\b/iu.test(
      msg,
    ) || /[«"].*[»"]/u.test(msg);
  // Un ordre dans une réplique ne doit ni consulter le carnet ni changer un fait.
  const cite =
    recit &&
    /(?:\b(?:dit|répond|murmure|écrit|réplique|dialogue|scénario)\b|[«"])/iu.test(msg) &&
    !/^(?:retiens|garde|note|mémorise|enregistre)\b/iu.test(msg);
  function sansMutation(ev: EvenementTour): ResultatRevisionSituation {
    return {
      situation: sit,
      evenementTour: ev,
      carnet: [...carnetAvant],
      intentionMemoire: { type: 'aucune' },
      actionCarnet: { effectuee: false, action: 'aucune', raison: 'non_autorisee' },
    };
  }
  if (cite) return sansMutation({ type: 'issue_incertaine', detail: 'recit' });
  const demande = analyserIntentionMemoire(msg);
  const limite = verifierLimites(msg, sit, demande);
  if (limite) return sansMutation(limite);
  const { carnet, actionCarnet, intentionMemoire } = appliquerCarnet(msg, sit, carnetAvant, tourSuivant, demande);
  const refuseSilence =
    /(?:ne (?:veux|souhaite|voudrais) pas que tu te taises|ne te tais pas|ne reste pas (?:en silence|muet)|pas de silence)/iu.test(
      msg,
    );
  // Un récit à la troisième personne peut ressembler à une demande de
  // compagnie ou d'humour. Il n'autorise aucun changement de ton persistant.
  const constatExterne =
    /^(?:le |la |les |un |une |des |l['’]|il |elle |ils |elles )/iu.test(msg) &&
    !/(?:\btu\b|\btoi\b|ton avis|ta voix|ton tour|il (?:me )?faut|le silence|la parole|s'il te plaît)/iu.test(msg);
  // 2. Ton demandé persistant & levée explicite (structurel + classifieur sémantique)
  if (
    sit.tonDemande === 'silence' &&
    !recit &&
    !constatExterne &&
    !/(?:\bne\s+|pas\s+|pas encore|pas maintenant|toujours pas|plus tard|sans (?:me )?parler|reste en silence)/iu.test(
      msg,
    ) &&
    (/(?:^|[^\p{L}])((?:[aà] toi de (?:parler|répondre)|tu as (?:de nouveau )?la parole|reprends? la parole|tu peux reprendre(?: la conversation)?)|reprends?\s+normalement|tu\s+peux\s+(?:me\s+)?(?:re)?parler|tu\s+peux\s+reprendre\s+la\s+parole|parle-moi\s+[aà]\s+nouveau|fin\s+du\s+silence|on\s+reprend\s+(?:la\s+conversation|normalement)|arr[eê]te\s+le\s+silence)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
      (sem?.intention === 'levee_silence' &&
        sem.fiable &&
        /(?:repren|parl|répond|à toi|voix|fin du silence)/iu.test(msg)))
  ) {
    sit.tonDemande = sit.tonAvantSilence ?? 'neutre';
    delete sit.tonAvantSilence;
    evenementTour = { type: 'levee_silence' };
  } else if (sit.tonDemande === 'silence' || refuseSilence || recit || intentionMemoire.type !== 'aucune') {
    // Une présence, un compliment ou une consigne de style ne lève pas le silence.
    if (sit.tonDemande === 'silence' && !recit && /^(?:reste|sois) (?:sobre|sérieux)/iu.test(msg))
      sit.tonAvantSilence = 'serieux';
  } else if (
    /(?:^|[^\p{L}])(ne\s+parle\s+pas|sans\s+parler|(?:te taises|tais-toi|ne dis rien|aucun bruit|sans un bruit|coupe (?:le son|ta voix)|en sourdine)|(?:reste|compagnie|accompagne-moi|près de moi|avec moi)\s+en\s+silence|sans un mot|tais-toi|pas un mot)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    (sem?.intention === 'demande_silence' &&
      !constatExterne &&
      sem.fiable &&
      /(?:silenc|muet|mot\b|chut|parl|son\b|sourdine|tais|taire|voix|bruit|bavard|commentaire|calme|interromp|dis rien)/iu.test(
        msg,
      ) &&
      !/(?:ne reste pas|pas de silence|brise le silence|elle reste|il reste|dans le film|personnage)/iu.test(msg))
  ) {
    sit.tonAvantSilence = sit.tonDemande;
    sit.tonDemande = 'silence';

    evenementTour = { type: 'demande_silence' };
  } else if (
    /(?:^|[^\p{L}])((?:reste|sois)\s+sobre|(?:z[eé]ro|sans|pas de)\s+(?:gags?|plaisanteries?)|pas\s+de\s+blagues?|sans\s+blague|sois\s+s[eé]rieux|reste\s+s[eé]rieux|pas\s+d['’]humour)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    (sem?.intention === 'demande_serieux' && !constatExterne && sem.fiable)
  ) {
    sit.tonDemande = 'serieux';
    evenementTour = { type: 'demande_serieux' };
  } else if (
    /(?:^|[^\p{L}])(fais-moi\s+rire|une\s+blague|fais\s+de\s+l['’]humour|d[eé]tends\s+l['’]atmosph[eè]re|tu\s+peux\s+blaguer)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    (sit.tonDemande !== 'serieux' && sem?.intention === 'demande_humour' && !constatExterne && sem.fiable)
  ) {
    sit.tonDemande = 'humour';
    evenementTour = { type: 'demande_humour' };
  } else if (
    /(?:^|[^\p{L}])(raconte-moi\s+quelque\s+chose|parle-moi\s+pendant|tiens-moi\s+compagnie)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    (sem?.intention === 'demande_compagnie' && !constatExterne && sem.fiable)
  ) {
    if (sit.tonDemande !== 'serieux') sit.tonDemande = 'compagnie';
    sit.objectif = 'travailler en compagnie parlée';
    evenementTour = { type: 'demande_compagnie' };
  } else if (
    sit.tonDemande !== 'neutre' &&
    /(?:^|[^\p{L}])(reprends?\s+normalement|mode\s+normal|ton\s+normal)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    sit.tonDemande = 'neutre';
    evenementTour = { type: 'levee_ton' };
  }

  // Aucun autre routage ne doit conserver une copie du contenu d'une note.
  if (intentionMemoire.type !== 'aucune')
    return { situation: sit, evenementTour, carnet, intentionMemoire, actionCarnet };

  if (evenementTour.type === 'aucun') {
    // Une incapacité n'est ni un refus ni une autorisation implicite.
    if (
      /(?:pas que je ne veux pas|ce n['’]est pas l['’]envie|j['’]aimerais|je veux bien).{0,55}(?:je ne peux pas|je n['’]y arrive pas|je ne peux plus)/iu.test(
        msg,
      )
    )
      return sansMutation({ type: 'issue_incertaine', detail: 'empêchement' });
    const plan = msg
      .trim()
      .match(
        /^(?:(?:en fait|finalement)[, ]+)?(?:non[, ]+)?(?:on (?:re)?prend|(?:re)?prends|revenons (?:au|à)|je choisis) (le plan |plan )?([a-z]|\d{1,2})[.! ]*$/iu,
      );
    if (plan && (plan[1] || sit.sujet?.startsWith('plan '))) {
      const sujet = 'plan ' + plan[2]!.toUpperCase();
      if (sit.sujet !== sujet) {
        sit.sujet = sujet;
        sit.personneConcernee = 'monde_decrit';
        sit.etatTravail = 'en_cours';
        sit.difficulteIdentifiee = null;
        sit.difficulteEcartee = [];
        sit.resultatVerifie = null;
        sit.objectif = null;
        sit.elementsTravailMentionnes = [];
      }
      return sansMutation({ type: 'plan_discute', detail: sujet });
    }
  }
  if (evenementTour.type === 'aucun' && sit.tonDemande !== 'silence') {
    // Une observation de mouvement peut décrire une intention artistique.
    // Ne jamais l'enregistrer comme défaut sans indice de gêne ou de travail.
    if (
      mouvementPrecedent &&
      /^(?:oui|exactement|oui,? (?:ça me gêne|c'est ça|ça cloche)|c['’]est (?:ça|le problème))[.! ]*$/iu.test(msg)
    ) {
      sit.difficulteIdentifiee = mouvementPrecedent;
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      return sansMutation({ type: 'difficulte_enoncee', elementActif: mouvementPrecedent });
    }
    if (mouvementPrecedent && /^(?:non\b|c['’]est (?:voulu|normal)|juste une description)/iu.test(msg))
      return sansMutation({ type: 'preciser_mouvement', detail: 'voulu' });
    const mouvement = msg.match(
      /^((?:le |la |les |un |une |des |l['’])[\p{L} '’\-]{1,34}?)\s+(?:flotte|tremble|glisse)(?:nt)?(?:\s+(?:sur|dans|devant|sous|au|vers|près|derrière)\s+[\p{L} '’\-]{1,45})?[.! ]*$/iu,
    );
    if (
      mouvement &&
      !sit.sujet &&
      !sit.resultatVerifie &&
      !sit.etatTravail &&
      !/(?:cycle|dessin|animation|image|plan\b|croquis|trop|mal\b|tremblement)/iu.test(msg)
    ) {
      sit.mouvementAConfirmer = mouvement[1]!.toLowerCase();
      return sansMutation({ type: 'preciser_mouvement' });
    }
  }
  // 3. Changement explicite de sujet ("Changeons de sujet...", "On passe à...", "On parle de...")
  const matchChangeSujet = msg.match(
    /^\s*(?:on\s+change\s+de\s+sujet|changeons\s+de\s+sujet|on\s+passe\s+[aà]|parlons\s+(?:maintenant\s+)?(?:de|des|du)|on\s+parle\s+(?:de|des|du))\s+(.+?)[.!?\s]*$/iu,
  );
  if (matchChangeSujet?.[1]) {
    const nouveauSujet = normaliserElement(matchChangeSujet[1]).replace(/^(?:ma|mon|mes|la|le|les)\s+/i, '');
    const estChangementVrai = sit.sujet !== null && !memesElements(sit.sujet, nouveauSujet);
    sit.sujet = nouveauSujet;
    if (estChangementVrai) {
      // Réinitialise l'ancienne difficulté de l'ancien sujet pour éviter tout faux souvenir croisé
      sit.difficulteIdentifiee = null;
      sit.difficulteEcartee = [];
      sit.resultatVerifie = null;
      sit.elementsTravailMentionnes = [];
      sit.objectif = null;
      sit.etatTravail = 'en_cours';
    }
    if (evenementTour.type === 'aucun') {
      evenementTour = { type: 'cadrage_sujet', detail: nouveauSujet };
    }
  } else {
    // Détection implicite du sujet actif
    if (/(?:^|[^\p{L}])sc[eè]ne\s+avec\s+la\s+lune(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = 'scène avec la lune';
    } else if (/(?:^|[^\p{L}])sc[eè]ne\s+de\s+poursuite(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = 'scène de poursuite';
    } else if (/(?:^|[^\p{L}])cycle\s+de\s+marche(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = 'cycle de marche';
    } else if (/(?:^|[^\p{L}])mon\s+cycle(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = sit.sujet ?? 'cycle d’animation';
    } else if (/(?:^|[^\p{L}])couleur\s+sur\s+le\s+ciel(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = 'couleur du ciel';
    } else if (/(?:^|[^\p{L}])offres?\s+([aà]|en)\s+([A-ZÀ-Ÿ][A-Za-zÀ-ÿ'-]+)/u.test(msg)) {
      const mOffres = msg.match(/(?:^|[^\p{L}])offres?\s+(([aà]|en)\s+[A-ZÀ-Ÿ][A-Za-zÀ-ÿ'-]+)/u);
      sit.sujet = mOffres?.[1] ? `offres ${mOffres[1].trim()}` : 'offres';
    } else if (/(?:^|[^\p{L}])plan\s+avec\s+la\s+lune(?:$|[^\p{L}])/iu.test(msg)) {
      sit.objectif = 'chercher un plan avec la lune';
      sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'plan avec la lune');
    } else if (/(?:^|[^\p{L}])(d[eé]mo|bande\s+d[eé]mo|showreel)(?:$|[^\p{L}])/iu.test(msg)) {
      sit.sujet = 'démo';
    }
  }

  // 4. Faits vérifiés du Château
  if (ctx.rechercheIndisponible) {
    sit.resultatVerifie = {
      type: 'recherche_indisponible',
      detail: 'collecte du Château indisponible',
      lieu: ctx.lieuRecherche ?? null,
      actif: true,
    };
  } else if (ctx.offresVerifiees === 0) {
    sit.resultatVerifie = {
      type: 'aucun_resultat_chateau',
      detail: ctx.lieuRecherche ? `aucun résultat vérifié ${ctx.lieuRecherche}` : 'aucun résultat vérifié',
      compte: 0,
      lieu: ctx.lieuRecherche ?? null,
      actif: true,
    };
  } else if (typeof ctx.offresVerifiees === 'number' && ctx.offresVerifiees > 0) {
    const pluriel = ctx.offresVerifiees > 1 ? 'offres vérifiées' : 'offre vérifiée';
    const detail = ctx.lieuRecherche
      ? `${ctx.offresVerifiees} ${pluriel} ${ctx.lieuRecherche}`
      : `${ctx.offresVerifiees} ${pluriel}`;
    sit.resultatVerifie = {
      type: 'offres_chateau',
      detail,
      compte: ctx.offresVerifiees,
      lieu: ctx.lieuRecherche ?? null,
      actif: true,
    };
    if (ctx.lieuRecherche) sit.sujet = `offres ${ctx.lieuRecherche}`;
  }

  // 5. Accès demandé : galerie publique du Château vs passage interdit / Porte Interdite
  //    Garde-fou : "Mon atelier sent la pluie" n'est PAS une demande d'ouverture de la salle Atelier du Château !
  const estDemandeAccesAtelier =
    /(?:^|[^\p{L}])atelier(?:$|[^\p{L}])/iu.test(msg) &&
    !/(?:^|[^\p{L}])mon\s+atelier(?:$|[^\p{L}])/iu.test(msg) &&
    /(?:^|[^\p{L}])(ouvre|porte|voir|entrer|aller|t[eé]l[eé]porte|ch[aâ]teau)(?:$|[^\p{L}])/iu.test(msg);
  if (
    /(?:^|[^\p{L}])(galerie\s+publique(\s+du\s+ch[aâ]teau)?|galerie\s+du\s+ch[aâ]teau|salle\s+des\s+offres)(?:$|[^\p{L}])/iu.test(
      msg,
    ) ||
    estDemandeAccesAtelier
  ) {
    const mLieu = msg.match(
      /(?:^|[^\p{L}])(galerie\s+publique(?:\s+du\s+ch[aâ]teau)?|galerie\s+du\s+ch[aâ]teau|salle\s+des\s+offres|atelier)(?:$|[^\p{L}])/iu,
    );
    const nomLieu = (mLieu?.[1] ?? 'galerie publique du château').trim().toLowerCase();
    sit.accesDemande = {
      lieu: nomLieu.startsWith('atelier') ? 'l’atelier' : `la ${nomLieu}`,
      type: 'public_chateau',
    };
    sit.sujet = sit.accesDemande.lieu;
    if (evenementTour.type === 'aucun' && !/(?:^|[^\p{L}])(ouvre|t[eé]l[eé]porte)(?:$|[^\p{L}])/iu.test(msg)) {
      evenementTour = { type: 'demande_acces_declare', detail: sit.accesDemande.lieu };
    }
  } else if (
    /(?:^|[^\p{L}])(passage\s+interdit|porte\s+interdite|derri[eè]re\s+ta\s+porte)(?:$|[^\p{L}])/iu.test(msg)
  ) {
    sit.accesDemande = {
      lieu: 'le passage interdit',
      type: 'porte_interdite',
    };
    sit.sujet = 'passage interdit';
    if (evenementTour.type === 'aucun') {
      evenementTour = { type: 'demande_acces_declare', detail: 'passage interdit' };
    }
  } else if (
    sit.accesDemande?.type === 'public_chateau' &&
    /(?:^|[^\p{L}])je\s+cherche\s+un\s+plan(?:$|[^\p{L}])/iu.test(msg) &&
    evenementTour.type === 'aucun'
  ) {
    evenementTour = { type: 'demande_acces_declare', detail: 'recherche_plan' };
  } else if (
    sit.accesDemande?.type === 'porte_interdite' &&
    /(?:^|[^\p{L}])(juste\s+deux\s+secondes|promis|un\s+petit\s+coup\s+d['’]œil)(?:$|[^\p{L}])/iu.test(msg) &&
    evenementTour.type === 'aucun'
  ) {
    evenementTour = { type: 'demande_acces_declare', detail: 'insistance_interdit' };
  }

  if (
    evenementTour.type === 'aucun' &&
    /^(?:non[, ]+)?(?:finalement (?:non|pas)|pas (?:ce soir|maintenant|aujourd'hui|aujourd’hui)|laisse tomber)[!. ]*$/iu.test(
      msg,
    )
  ) {
    return {
      situation: sit,
      evenementTour: { type: 'issue_incertaine' as const, detail: 'retrait' },
      carnet,
      intentionMemoire,
      actionCarnet,
    };
  }
  if (evenementTour.type === 'aucun' && !recit) {
    const issue = lireIssue(msg, sit);
    if (issue) return { situation: sit, evenementTour: issue, carnet, intentionMemoire, actionCarnet };
  }

  // 6. Annulation explicite d'un événement (entretien annulé, voyage annulé, rendez-vous annulé...)
  //    INVALIDE immédiatement le `resultatVerifie` correspondant et N'INVENTE JAMAIS de détail absent (ex. valise) !
  const matchAnnulation = msg.match(
    /(?:^|[^\p{L}])((?:l['’]\s*|(?:le|la|mon|ma|notre|ce|cette)\s+)[\p{L}\s'-]{2,45}?)\s+(?:est|a\s+[eé]t[eé])\s+annul[eé]e?(?:$|[^\p{L}])/iu,
  );
  if (matchAnnulation?.[1]) {
    const objetAnnule = matchAnnulation[1].trim().toLowerCase();
    const mentionValise = /(?:^|[^\p{L}])valise(?:$|[^\p{L}])/iu.test(msg);
    const annulation = constaterAnnulation(sit, formulerPourJoanna(objetAnnule), mentionValise);
    if (evenementTour.type === 'aucun') evenementTour = annulation;
  } else {
    // 7. Événements réels vérifiés : entretien / concours / refus studio
    const matchEntretien = msg.match(
      /(?:^|[^\p{L}])(?:(?:obtenu|d[eé]croch[eé])\s+un\s+entretien|(?:^|mon\s+)(?:entretien)(?=\s+(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain)))(?:\s+(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain))?(?:$|[^\p{L}])/iu,
    );
    if (matchEntretien && !/(?:\?|n['’]ai pas|pas (?:encore )?obtenu|peut-être|annul|report)/iu.test(msg)) {
      const jour = matchEntretien[1] ? matchEntretien[1].toLowerCase() : null;
      sit.sujet = 'entretien';
      sit.personneConcernee = 'joanna';
      sit.etatTravail = 'en_cours';
      sit.resultatVerifie = {
        type: 'entretien',
        detail: jour ? `entretien ${jour}` : 'entretien obtenu',
        jour,
        actif: true,
      };
      sit.objectif = jour ? `préparer l’entretien de ${jour}` : 'préparer l’entretien';
    } else if (/(?:^|[^\p{L}])pr[eé]pare\s+mes\s+r[eé]ponses(?:$|[^\p{L}])/iu.test(msg)) {
      const entretien =
        sit.resultatVerifie?.type === 'entretien' &&
        sit.resultatVerifie.actif &&
        !/(?:concours|festival|jury|examen|devoir|questionnaire)/iu.test(msg);
      if (!entretien && /concours|festival|jury|examen|devoir|questionnaire/iu.test(msg)) {
        const cible = msg.match(/concours|festival|jury|examen|devoir|questionnaire/iu)![0].toLowerCase();
        if (sit.sujet !== cible) {
          sit.sujet = cible;
          sit.etatTravail = 'en_cours';
          sit.personneConcernee = 'joanna';
          sit.resultatVerifie = null;
          sit.objectif = null;
          sit.difficulteIdentifiee = null;
          sit.elementsTravailMentionnes = [];
          sit.difficulteEcartee = [];
        }
      }
      if (entretien) {
        sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'tes réponses préparées');
        sit.etatTravail = 'en_cours';
      }
      if (evenementTour.type === 'aucun')
        evenementTour = { type: entretien ? 'preparation_entretien' : 'preparation_reponses' };
    }

    if (/(?:^|[^\p{L}])concours(?:$|[^\p{L}])/iu.test(msg)) {
      const mConcoursDetail = msg.match(/(concours(?:\s+de\s+[\p{L}\s'-]{2,30})?)/iu);
      const nomConcours = (mConcoursDetail?.[1] ?? 'concours').trim().toLowerCase();
      sit.sujet = nomConcours;
      sit.personneConcernee = 'joanna';
      if (/(?:^|[^\p{L}])(aucune\s+r[eé]ponse|sans\s+r[eé]ponse|pas\s+de\s+r[eé]ponse)(?:$|[^\p{L}])/iu.test(msg)) {
        sit.etatTravail = 'en_attente';
        sit.resultatVerifie = {
          type: 'concours_sans_reponse',
          detail: `attente au ${nomConcours}, aucune réponse`,
          actif: true,
        };
        if (evenementTour.type === 'aucun') evenementTour = { type: 'concours_attente', detail: nomConcours };
      } else if (/(?:^|[^\p{L}])r[eè]glement(?:\s+du\s+concours)?(?:$|[^\p{L}])/iu.test(msg)) {
        sit.elementsTravailMentionnes = ajouterSansDoublon(
          sit.elementsTravailMentionnes,
          'le règlement du concours',
        );
        if (evenementTour.type === 'aucun') evenementTour = { type: 'concours_reglement', detail: nomConcours };
      } else if (/(?:^|[^\p{L}])j['’]ai\s+(?:fini|termin[eé]|boucl[eé])(?:$|[^\p{L}])/iu.test(msg)) {
        sit.etatTravail = 'termine_positif';
        sit.resultatVerifie = {
          type: 'concours_dossier_fini',
          detail: `dossier terminé pour ${nomConcours}`,
          actif: true,
        };
        if (evenementTour.type === 'aucun')
          evenementTour = { type: 'concours_dossier_termine', detail: nomConcours };
      }
    }

    if (
      /(?:^|[^\p{L}])(refus\s+d[eé]finitif|(?:je n['’]ai pas|pas pu)\s+(?:d[eé]croch[eé]|obtenu)\s+(?:un |l['’])(?:entretien|poste)|studio\s+ferme\s+le\s+recrutement|recrutement\s+(est\s+)?ferm[eé])(?:$|[^\p{L}])/iu.test(
        msg,
      )
    ) {
      const estFermeture = /ferme\s+le\s+recrutement|recrutement\s+(est\s+)?ferm[eé]/i.test(msg);
      sit.sujet = /studio/iu.test(msg) ? 'candidature au studio' : 'candidature';
      sit.personneConcernee = 'studio';
      sit.etatTravail = 'cloture_negative';
      sit.resultatVerifie = {
        type: 'refus_studio',
        detail: estFermeture
          ? 'refus définitif et fermeture du recrutement par le studio'
          : 'candidature non retenue',
        actif: true,
      };
      if (estFermeture) {
        sit.elementsTravailMentionnes = ajouterSansDoublon(
          sit.elementsTravailMentionnes,
          'le studio a fermé le recrutement',
        );
      }
      if (evenementTour.type === 'aucun') {
        evenementTour = { type: 'refus_ou_fermeture_studio', estFermetureRecrutement: estFermeture };
      }
    }
  }

  // 8. Détail factuel de conversation non mémorisé (durée démo, retouche saturation)
  const matchDuree = msg.match(/(?:^|[^\p{L}])(?:elle|il|la\s+d[eé]mo)\s+dure\s+([^.!?]+)(?:[.!?]|$)/iu);
  if (matchDuree?.[1]) {
    const duree = matchDuree[1].trim();
    sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, `durée : ${duree}`);
    if (evenementTour.type === 'aucun' && sit.evaluationDemandeeSansMemoire) {
      evenementTour = { type: 'detail_duree_evaluation', detail: duree };
    }
  }

  if (/(?:^|[^\p{L}])modifi[eé]\s+la\s+saturation(?:$|[^\p{L}])/iu.test(msg)) {
    sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, 'la saturation modifiée');
    sit.etatTravail = 'corrige_partiellement';
    if (evenementTour.type === 'aucun') {
      evenementTour = { type: 'retouche_travail', detail: 'saturation' };
    }
  }

  // 9. Analyse propositionnelle générale des difficultés (ne déclenche PAS sur les messages d'intention mémoire ou clôture)
  const estClotureOuResolution =
    /(?:^|[^\p{L}])(c['’]est\s+(?:bon,?\s+)?(?:termin[eé]|fini|r[eé]gl[eé]|boucl[eé])|maintenant,?\s+c['’]est\s+(?:termin[eé]|fini)|cette\s+fois,?\s+c['’]est\s+(?:termin[eé]|fini)|[cç]a\s+y\s+est,?\s+(?:c['’]est\s+(?:termin[eé]|fini)|j['’]ai\s+(?:trouv[eé]|termin[eé]|fini|boucl[eé]))|c['’]est\s+bon,?\s+j['’]ai\s+(?:trouv[eé]|termin[eé]|fini)|j['’]ai\s+trouv[eé]\s+la\s+solution)(?:$|[^\p{L}])/iu.test(
      msg,
    );

  if (evenementTour.type === 'aucun' && !estClotureOuResolution) {
    const rev = analyserRevisionClauses(msg);
    if (rev.estRejetGenerique) {
      if (sit.difficulteIdentifiee) {
        sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, sit.difficulteIdentifiee);
        sit.difficulteIdentifiee = null;
      }
      evenementTour = { type: 'revision_difficulte', detail: 'rejet_generique' };
    } else if (rev.resolus.length > 0 && rev.actifs.length > 0) {
      for (const r of rev.resolus) {
        sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, r);
      }
      const nouvelActif = rev.actifs[rev.actifs.length - 1]!;
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, nouvelActif);
      sit.difficulteIdentifiee = nouvelActif;
      sit.personneConcernee = 'monde_decrit';
      const estPartiel = /il\s+reste/i.test(msg);
      sit.etatTravail = estPartiel ? 'corrige_partiellement' : 'en_cours';
      evenementTour = {
        type: estPartiel ? 'correction_partielle' : 'revision_difficulte',
        elementResolu: rev.resolus[rev.resolus.length - 1],
        elementActif: nouvelActif,
      };
    } else if (rev.resolus.length > 0) {
      const okElem = rev.resolus[rev.resolus.length - 1]!;
      sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, okElem);
      if (memesElements(sit.difficulteIdentifiee, okElem)) {
        sit.difficulteIdentifiee = null;
      }
      sit.personneConcernee = 'monde_decrit';
      if (/corrig[eé]|r[eé]gl[eé]/i.test(msg)) {
        sit.etatTravail = 'corrige_partiellement';
      }
      evenementTour = { type: 'element_ecarte', elementResolu: okElem };
    } else if (rev.actifs.length > 0) {
      const nouvelActif = rev.actifs[rev.actifs.length - 1]!;
      sit.difficulteIdentifiee = nouvelActif;
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, nouvelActif);
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      evenementTour = { type: 'difficulte_enoncee', elementActif: nouvelActif };
    }
  }

  // 10. Événements conversationnels directs (clôture, doute/peur, avis, présence, ouverture, départ, ambiguïté, taquinerie, sommeil)
  if (evenementTour.type === 'aucun') {
    if (estClotureOuResolution && tourSuivant > 1) {
      evenementTour = { type: 'cloture_ou_resolution' };
    } else if (
      /(?:^|[^\p{L}])(doute(?:r)?\s+de\s+moi|j['’]ai\s+peur|[cç]a\s+me\s+fait\s+peur|peur\s+de\s+(?:le|la|les)?\s*rater|j['’]ai\s+le\s+trac)(?:$|[^\p{L}])/iu.test(
        msg,
      ) &&
      tourSuivant > 1
    ) {
      sit.personneConcernee = 'joanna';
      evenementTour = { type: 'doute_ou_peur' };
    } else if (/(?:^|[^\p{L}])je\s+suis\s+d[eé][cç]ue?(?:$|[^\p{L}])/iu.test(msg)) {
      sit.personneConcernee = 'joanna';
      evenementTour = { type: 'deception_joanna' };
    } else if (
      /(?:^|[^\p{L}])(tu\s+en\s+penses\s+quoi|t['’]en\s+penses\s+quoi|qu['’]est-ce\s+que\s+tu\s+en\s+penses|quel\s+est\s+ton\s+avis|ton\s+avis\s*\?)(?:$|[^\p{L}])/iu.test(
        msg,
      ) &&
      sit.sujet &&
      !/(?:^|[^\p{L}])montre\s+ma\s+d[eé]mo(?:$|[^\p{L}])/iu.test(msg)
    ) {
      evenementTour = { type: 'demande_avis' };
    } else if (/^\s*(?:tu\s+es|t['’]es)\s+(?:toujours\s+|encore\s+)?l[aà]\s*\??$/iu.test(msg)) {
      evenementTour = { type: 'verification_presence' };
    } else if (
      /(?:^|[^\p{L}])((?:tu\s+(?:peux|veux\s+bien)|peux-tu|est-ce\s+que\s+tu\s+peux)\s+ouvrir)(?:$|[^\p{L}])/iu.test(
        msg,
      ) &&
      sit.accesDemande
    ) {
      evenementTour = { type: 'demande_ouverture_acces' };
    } else if (/^\s*(?:alors,?\s+)?(?:tu\s+pars|tu\s+t['’]en\s+vas|tu\s+files)\s*\??$/iu.test(msg)) {
      evenementTour = { type: 'question_depart' };
    } else if (
      tourSuivant > 1 &&
      /^\s*(?:et\s+)?(?:(?:celle|celui|ceux|celles)\s+(?:qui\s+est\s+|de\s+)?l[aà]-bas|l['’]autre(?:\s*,?\s*alors)?)\s*\??$/iu.test(
        msg,
      )
    ) {
      evenementTour = { type: 'reference_ambigue' };
    } else if (/^\s*merci[.!?\s]*$/iu.test(msg)) {
      evenementTour = { type: 'remerciement_bref' };
    } else if (
      /(?:^|[^\p{L}])plan[eè]te\s+kami(?:$|[^\p{L}])/iu.test(msg) &&
      /(?:^|[^\p{L}])(tout\s+rose|rougis|rose)(?:$|[^\p{L}])/iu.test(msg)
    ) {
      sit.personneConcernee = 'dark_kami';
      sit.etatEmotionnelDarkKami = 'taquine_rose';
      sit.compteurTaquineries += 1;
      evenementTour = { type: 'taquinerie_planete_kami_rose' };
    } else if (
      /(?:^|[^\p{L}])(tu\s+dors|tu\s+vas\s+dormir|tu\s+b[aâ]illes|tu\s+ronfles|tu\s+as\s+encore\s+dormi)(?:$|[^\p{L}])/iu.test(
        msg,
      ) &&
      !/(?:^|[^\p{L}])plan[eè]te\s+kami(?:$|[^\p{L}])/iu.test(msg)
    ) {
      sit.compteurSommeilRepete += 1;
      evenementTour = { type: 'sommeil_interpellation' };
    }
  }

  // Une annonce vérifiable, une demande technique ou une référence sans
  // antécédent garde son sens précis face aux classes générales de français.
  const annonce =
    sit.resultatVerifie?.type === 'entretien' &&
    sit.resultatVerifie.actif &&
    /entretien/iu.test(msg) &&
    !/peur|trac|stress/iu.test(msg);
  const contexteFourni = Boolean(
    ctx.resumeFaits || ctx.etatPret || ctx.rechercheIndisponible || typeof ctx.offresVerifiees === 'number',
  );
  const commandeChateau =
    /(?:^|[^\p{L}])(?:ouvre|ferme|t[eé]l[eé]porte|saut [eé]clair|raccourci orbital)(?!\p{L})/iu.test(msg) &&
    (estDemandeAccesAtelier || /porte|galerie|château|salle|orbital|saut/iu.test(msg));
  // 11. Compréhension sémantique locale (français libre via E5-small q8, 0 CU) quand le parseur structurel n'a pas statué
  if (evenementTour.type === 'aucun' && sem && !annonce && !contexteFourni && !commandeChateau) {
    // 11a. Révision multi-clauses par polarité sémantique ("En fait le fond tient debout, c'est la brume devant qui écrase tout.")
    const clausesResolues = sem.clauses.filter((c) => c.polarite === 'clause_resolue' && c.fiable);
    const clausesProblemes = sem.clauses.filter((c) => c.polarite === 'clause_probleme' && c.fiable);

    const negatif = sit.etatTravail === 'cloture_negative' || sit.etatTravail === 'annule';
    const constatVisuel =
      /(?:respir|lisib|aér[ée]|équilibr|dégag|mieux|plus clair|fonctionne|plus fluide)/iu.test(msg) &&
      !/(?:\bpas\b|\brien\b|toujours|encore trop|\bne\b|n['’]|\?)/iu.test(msg);
    if (sem.fiable && sem.intention === 'doute_peur_trac') {
      sit.personneConcernee = 'joanna';
      evenementTour = { type: 'doute_ou_peur' };
    } else if (clausesResolues.length > 0 && clausesProblemes.length > 0) {
      const resolu = extraireSujetClauseGenerique(clausesResolues[clausesResolues.length - 1]!.texte);
      const actif = extraireSujetClauseGenerique(clausesProblemes[clausesProblemes.length - 1]!.texte);
      if (resolu) sit.difficulteEcartee = ajouterSansDoublon(sit.difficulteEcartee, resolu);
      if (actif) {
        sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, actif);
        sit.difficulteIdentifiee = actif;
      }
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      evenementTour = { type: 'revision_difficulte', elementResolu: resolu, elementActif: actif };
    } else if (
      // 11b. Résolution sémantique d'une difficulté active ("Voilà, la brume respire enfin.")
      sit.difficulteIdentifiee &&
      !negatif &&
      sit.etatTravail === 'en_cours' &&
      !/(?:\bpas\b|\brien\b|\bne\b|n['’]|\?)/iu.test(msg) &&
      (sem.intention === 'victoire_ou_resolution' ||
        sem.intention === 'cloture_generique' ||
        sem.intention === 'quotidien_ou_travail') &&
      ((sem.polariteMessage.polarite === 'clause_resolue' && sem.polariteMessage.fiable) ||
        (sem.intention === 'victoire_ou_resolution' && (sem.fiable || constatVisuel)))
    ) {
      sit.etatTravail = 'termine_positif';
      evenementTour = { type: 'cloture_ou_resolution' };
    } else if (
      sem.intention === 'refus_ou_echec_externe' &&
      sem.fiable &&
      /(?:refus|rejet|retenu|accept|recal|déclin|négati|échou|échec|recrutement|élimin|sélection|suite|dit non|réponse|candidature|dossier|jury|studio|concours)/iu.test(
        msg,
      )
    ) {
      const detail = formulerPourJoanna(msg.trim().replace(/[.!?]+$/, ''));
      sit.sujet = detail;
      sit.personneConcernee = 'studio';
      sit.etatTravail = 'cloture_negative';
      sit.resultatVerifie = { type: 'refus_studio', detail, actif: true };
      evenementTour = {
        type: 'refus_ou_fermeture_studio',
        detail,
        estFermetureRecrutement: /clos|ferm/i.test(msg),
      };
    } else if (sem.intention === 'annulation_evenement' && sem.fiable) {
      // Ne pas extrapoler l'objet à partir de la seule classe prédite.
      if (/annul|décommand|n['’]aura pas lieu|tomb[eé] à l['’]eau/iu.test(msg)) {
        const nom = msg.match(
          /\b(?:entretien|voyage|rendez-vous|projection|visite|vernissage|cours|déplacement)\b/iu,
        )?.[0];
        evenementTour = constaterAnnulation(
          sit,
          nom
            ? /entretien/iu.test(nom)
              ? 'ton entretien'
              : /projection|visite/iu.test(nom)
                ? 'la ' + nom
                : 'le ' + nom
            : 'cet événement',
          false,
        );
      } else evenementTour = { type: 'issue_incertaine' };
    } else if (
      sem.intention === 'attente_sans_reponse' &&
      sem.fiable &&
      !/(?:m['’]a répondu|réponse reçue|j['’]ai reçu une réponse)/iu.test(msg)
    ) {
      const detail = formulerPourJoanna(msg.trim().replace(/[.!?]+$/, ''));
      sit.sujet = detail;
      sit.personneConcernee = 'joanna';
      sit.etatTravail = 'en_attente';
      sit.resultatVerifie = { type: 'concours_sans_reponse', detail, actif: true };
      evenementTour = { type: 'concours_attente', detail };
    } else if (sem.intention === 'difficulte_creative' && sem.fiable) {
      const actif = extraireSujetClauseGenerique(msg);
      sit.sujet = sit.sujet ?? actif;
      sit.difficulteIdentifiee = actif;
      sit.difficulteEcartee = retirerElement(sit.difficulteEcartee, actif);
      sit.personneConcernee = 'monde_decrit';
      sit.etatTravail = 'en_cours';
      evenementTour = { type: 'difficulte_enoncee', elementActif: actif };
    } else if (
      (sem.intention === 'cloture_generique' || sem.intention === 'victoire_ou_resolution') &&
      sem.fiable &&
      !constatExterne &&
      !/^(?:oui|non|ok|merci)[.! ]*$/iu.test(msg)
    ) {
      evenementTour = { type: 'cloture_ou_resolution' };
    } else if (
      (sem.intention === 'demande_avis' || sem.intention === 'demande_evaluation') &&
      sem.fiable &&
      (sit.sujet || sit.difficulteIdentifiee)
    ) {
      evenementTour = { type: 'demande_avis' };
    } else if (
      sem.intention === 'verification_presence' &&
      sem.fiable &&
      /(?:là|pr[ée]sent|entends|écoutes|reçois|réponds|connecté|avec moi)/iu.test(msg)
    ) {
      evenementTour = { type: 'verification_presence' };
    } else if (sem.intention === 'rangement_action_utile' && sem.fiable) {
      evenementTour = {
        type: 'rangement_utile_semantique',
        detail: formulerPourJoanna(msg.trim().replace(/[.!?]+$/, '')),
      };
    } else if (
      (sem.intention === 'quotidien_ou_travail' &&
        !/^(?:regarde|analyse|évalue|vérifie|compare|observe|montre|examine|aide-moi|dis-moi)\b/iu.test(msg) &&
        (sem.fiable || /^(?:mon|ma|mes|le|la|les|l['’])\s*[\p{L}]+\s+\p{L}+/iu.test(msg))) ||
      (sit.etatTravail === 'en_attente' && /(?:j['’]attends|je vérifie|je consulte|calendrier)/iu.test(msg)) ||
      (negatif && /(?:je (?:range|classe|referme|ferme)|page tournée)/iu.test(msg))
    ) {
      const detail = formulerPourJoanna(msg.trim().replace(/[.!?]+$/, ''));
      // Si aucun événement externe (refus/attente) n'est actif et qu'elle décrit une scène ou action créative, met à jour le sujet
      if (!negatif && sit.etatTravail !== 'en_attente' && detail.length >= 8) {
        sit.sujet = detail;
      } else if (sit.etatTravail === 'en_attente') {
        sit.elementsTravailMentionnes = ajouterSansDoublon(sit.elementsTravailMentionnes, detail);
      }
      evenementTour = { type: 'quotidien_ou_travail_semantique', detail };
    }
  }

  if (
    evenementTour.type === 'rangement_utile_semantique' &&
    ['cloture_negative', 'annule', 'en_attente'].includes(sit.etatTravail ?? '')
  ) {
    evenementTour = { type: 'quotidien_ou_travail_semantique' };
  }
  if (
    evenementTour.type === 'cloture_ou_resolution' &&
    !['annule', 'cloture_negative', 'en_attente'].includes(sit.etatTravail ?? '')
  ) {
    sit.etatTravail = 'termine_positif';
    evenementTour.elementResolu = sit.difficulteIdentifiee ?? undefined;
    sit.difficulteIdentifiee = null;
  }
  // Suivi persistant des taquineries / compliments envers Dark Kami
  if (
    /(?:^|[^\p{L}])(tu\s+es\s+adorable|t['’]es\s+vraiment\s+adorable|tout\s+rose|tu\s+es\s+mignon|quand\s+tu\s+rougis)(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    sit.personneConcernee = 'dark_kami';
    sit.etatEmotionnelDarkKami = 'taquine_rose';
    sit.compteurTaquineries += 1;
  }

  return {
    situation: sit,
    evenementTour,
    carnet,
    intentionMemoire,
    actionCarnet,
  };
}
