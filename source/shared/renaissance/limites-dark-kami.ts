import type { EvenementTour, IntentionMemoire, LimiteLocale, RepresentationSituation } from './situation-dark-kami';

// Une limite ne stocke ni l'ordre bloqué, ni un brouillon d'opération.
// Sa levée est circonscrite à une seule action et ne rejoue jamais l'ordre.
const formes: Record<LimiteLocale, { interdit: RegExp; libere: RegExp }> = {
  ecriture: {
    interdit:
      /\b(?:ne (?:note|retiens|garde|mémorise|consigne|modifie|corrige)|n'enregistre|ne pas (?:noter|retenir|mémoriser|enregistrer|modifier)) (?:plus )?(?:rien|pas de (?:note|nouvelle note)|aucune? (?:note|préférence|information))|(?:ne touche pas|pas de changement) (?:au|dans le) carnet\b/u,
    libere:
      /^(?:tu peux (?:à nouveau |de nouveau )?(?:noter|mémoriser|écrire dans le carnet)|j'autorise (?:les notes|la mémorisation|l'écriture dans le carnet))$/u,
  },
  suppression: {
    interdit:
      /\b(?:ne (?:supprime|retire)|n'(?:efface|oublie)|ne pas (?:effacer|supprimer|retirer)) (?:plus )?(?:rien|aucune? (?:note|préférence|information))|(?:ne touche pas|pas de changement) (?:au|dans le) carnet\b/u,
    libere:
      /^(?:tu peux (?:à nouveau |de nouveau )?(?:effacer|supprimer) (?:des |les )?notes|j'autorise (?:l'effacement|la suppression) (?:des |de )?notes)$/u,
  },
  rangement: {
    interdit: /\b(?:ne (?:range|trie|classe)|n'archive|ne pas (?:ranger|classer)) (?:plus )?rien\b/u,
    libere: /^(?:tu peux (?:à nouveau |de nouveau )?ranger|j'autorise le rangement)$/u,
  },
};
export function verifierLimites(
  msg: string,
  sit: RepresentationSituation,
  intention: IntentionMemoire,
): EvenementTour | null {
  const t = msg
    .trim()
    .normalize('NFC')
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[.! ]+$/u, '');
  const limites = new Set(sit.limites);
  const cles = Object.keys(formes) as LimiteLocale[];
  const imposees = cles.filter((k) => formes[k].interdit.test(t));
  // Interdiction conditionnelle, même quand « rien » est sous-entendu.
  if (
    /(?:sans (?:mon (?:oui|accord|feu vert|autorisation)|ma (?:permission|confirmation))|avant (?:mon (?:oui|accord|feu vert)|que je (?:confirme|dise oui)))/u.test(
      t,
    )
  ) {
    if (/^(?:ne (?:note|garde|mémorise|retiens|modifie|corrige)|n'enregistre)/u.test(t)) imposees.push('ecriture');
    if (/^(?:ne (?:supprime|retire)|n'efface)/u.test(t)) imposees.push('suppression');
    if (/^(?:ne (?:range|trie|classe)|n'archive)/u.test(t)) imposees.push('rangement');
  }
  if (imposees.length) {
    sit.limites = [...new Set([...limites, ...imposees])];
    sit.derniereEntreeCarnetId = null;
    return { type: 'limite_posee', detail: new Set(imposees).size > 1 ? 'carnet' : imposees[0] };
  }
  if (!limites.size) return null;
  const accord = t.replace(/^(?:oui|d'accord),? +/u, '');
  const liberee = cles.find((k) => limites.has(k) && formes[k].libere.test(accord));
  if (liberee) {
    limites.delete(liberee);
    sit.limites = [...limites];
    sit.derniereEntreeCarnetId = null;
    return { type: 'limite_levee', detail: liberee };
  }
  const cible =
    intention.type === 'effacer_memoire'
      ? 'suppression'
      : intention.type === 'memoriser' || intention.type === 'corriger_memoire'
        ? 'ecriture'
        : /^(?:range|trie|classe|archive|peux-tu ranger|tu peux ranger)\b/u.test(t)
          ? 'rangement'
          : null;
  if (cible && limites.has(cible)) {
    sit.derniereEntreeCarnetId = null;
    return { type: 'limite_maintenue', detail: cible };
  }
  if (/^(?:oui|d'accord|vas-y|c'est bon|ok|je confirme)$/u.test(t))
    return { type: 'limite_maintenue', detail: 'accord_incomplet' };
  return null;
}
