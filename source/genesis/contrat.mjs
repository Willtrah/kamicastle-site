// Ce module fonctionne également dans le lecteur hors ligne, sans Git ni DOM.
export function eprouver(dessin, style) {
  const racine = dessin.racine;
  if (!racine || style.incomplet) {
    return { etat: 'inconnu', temoin: racine, raison: 'Le composant ou la feuille sort du contrat statique lisible.' };
  }
  if (!style.cibles.includes(racine)) {
    return { etat: 'incompatible', temoin: racine, raison: 'La feuille ne cible pas la classe racine requise.' };
  }
  return { etat: 'raccorde', temoin: racine, raison: 'La feuille contient un sélecteur qui cible la classe racine.' };
}
export function matrice(a, b) {
  const editions = [a, b];
  return editions.flatMap((dessin, i) => editions.map((style, j) => ({
    dessin: i, style: j, ...eprouver(dessin.dessin, style.style),
  })));
}

export function canonique(v) {
  if (Array.isArray(v)) return '[' + v.map(canonique).join(',') + ']';
  if (v !== null && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonique(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
