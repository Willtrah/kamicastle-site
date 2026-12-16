import type { EvenementTour, RepresentationSituation } from './situation-dark-kami';

// Seuls les résultats exprimés peuvent remplacer le dossier actif. Une question
// ou une hypothèse laisse intacts le dernier fait et son statut.
export function lireIssue(msg: string, sit: RepresentationSituation): EvenementTour | null {
  const t = msg.toLowerCase().replace(/’/g, "'").normalize('NFC');
  const emploiNonSelectif =
    /(?:retenue? (?:par |dans |au |à la |chez |contre )(?![^.!?]{0,40}(?:jury|festival|sélection|concours|studio|résidence|casting|école|programme|projet))|pris(?:e)? (?:dans |par |au piège|de |en |au dépourvu)|acceptée? (?:comme |telle ))/iu.test(
      t,
    );
  if (emploiNonSelectif) return { type: 'issue_incertaine', detail: 'sens' };
  const selection =
    /(?:je suis|j'ai été|mon (?:film|projet|dossier|travail) (?:est|a été)|ma (?:série|proposition|candidature) (?:est|a été)) (?:enfin |bien )?(?:retenu|sélectionné|accepté|pris|admis)e?(?!\p{L})/iu.test(
      t,
    ) ||
    /(?:m'ont|m'a) (?:retenu|sélectionné|accepté|pris)e?(?!\p{L})|(?:j'ai|je viens de|on a|nous avons) (?:enfin )?(?:gagné|gagner|remporté|remporter) (?:le|la|un|une|ce|cette) (?:prix|concours|compétition|sélection|bourse)/iu.test(
      t,
    );
  const refus =
    /(?:je n'ai pas été|je ne suis pas|n'a pas été|n'est pas) (?:retenu|sélectionné|accepté|pris|admis)e?(?!\p{L})/iu.test(
      t,
    );
  const negation =
    /(?:\bpas (?:été |encore )?(?:annulé|refusé|rejeté)|aucun refus|n'est (?:plus |pas )?annulée?)/iu.test(t);
  const doute =
    /(?:\?|(?:^|\s)(?:si |peut-être|imagine|imaginons|supposons|je rêve|je me demande|je crois|j'espère|je ne sais|je voudrais|j'aimerais|je souhaite|il paraît|on dirait|admettons)|au cas où)/iu.test(
      t,
    );
  const signal =
    /(?:annul|refus|rejet|retenu|sélectionn|accepté|entretien|décroch|gagné|remporté|reporté|recalé)/iu.test(t);
  if (doute && (signal || selection || refus)) {
    if (/peur|angoiss|trac|panique/iu.test(t)) return { type: 'doute_ou_peur' };
    return { type: 'issue_incertaine', detail: 'hypothese' };
  }
  if (refus) {
    sit.sujet = 'la sélection';
    sit.etatTravail = 'cloture_negative';
    sit.objectif = null;
    sit.difficulteIdentifiee = null;
    sit.resultatVerifie = { type: 'refus_studio', detail: 'sélection non obtenue', actif: true };
    return { type: 'refus_ou_fermeture_studio', estFermetureRecrutement: false };
  }
  if (negation) {
    if (
      /(?:en attente|attends|pas encore de réponse|réponse (?:arrive|demain|prévue)|pas encore de résultat)/iu.test(
        t,
      )
    ) {
      sit.etatTravail = 'en_attente';
      sit.resultatVerifie = null;
      sit.sujet = 'la réponse attendue';
    } else if (
      (sit.resultatVerifie?.type === 'evenement_annule' && /annul/iu.test(t)) ||
      (sit.resultatVerifie?.type === 'refus_studio' && /refus|rejet/iu.test(t))
    ) {
      sit.resultatVerifie = null;
      sit.sujet = null;
      sit.etatTravail = null;
      sit.difficulteIdentifiee = null;
    }
    return { type: 'issue_incertaine', detail: 'rectification' };
  }
  if (selection && !doute && !/(?:\bpas\b|\brien\b|refus|annul|mais |malheureusement)/iu.test(t)) {
    const detail = /gagn|remport/iu.test(t) ? 'victoire' : 'sélection';
    sit.resultatVerifie = { type: 'selection_positive', actif: true, detail };
    sit.sujet = detail === 'victoire' ? 'la victoire' : 'la sélection';
    sit.etatTravail = 'termine_positif';
    sit.personneConcernee = 'joanna';
    sit.difficulteIdentifiee = null;
    sit.difficulteEcartee = [];
    sit.objectif = null;
    sit.elementsTravailMentionnes = [];
    return { type: 'resultat_positif', detail };
  }
  if (
    /(?:on vient de l'annuler|(?:ils|elles|on) (?:l'ont|l'a) annulé|ça vient d'être annulé|il est annulé|elle est annulée)/iu.test(
      t,
    ) &&
    !doute
  ) {
    const precedent = sit.resultatVerifie;
    if (incidentSansCible(sit)) return { type: 'annulation_evenement', detail: 'cet événement' };
    const detail = 'ton entretien' + (precedent?.jour ? ' de ' + precedent.jour : '');
    return constaterAnnulation(sit, detail, false);
  }
  return null;
}

function incidentSansCible(sit: RepresentationSituation) {
  return sit.resultatVerifie?.type !== 'entretien' || !sit.resultatVerifie.actif || sit.sujet !== 'entretien';
}

export function constaterAnnulation(
  sit: RepresentationSituation,
  objet: string,
  mentionValise: boolean,
): EvenementTour {
  sit.sujet = objet;
  sit.etatTravail = 'annule';
  sit.personneConcernee = 'joanna';
  sit.etatEmotionnelDarkKami = 'neutre';
  sit.difficulteIdentifiee = null;
  sit.difficulteEcartee = [];
  sit.objectif = null;
  sit.elementsTravailMentionnes = [];
  sit.resultatVerifie = { type: 'evenement_annule', actif: false, detail: objet };
  return { type: 'annulation_evenement', detail: objet, mentionValise };
}
