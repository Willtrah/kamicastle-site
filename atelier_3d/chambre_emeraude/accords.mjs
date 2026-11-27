export const anneaux = [
  { nom: 'Lune', signe: '☾', depart: 5, rayon: 1.96, couleur: 0x87dbc6 },
  { nom: 'Plume', signe: '❧', depart: 2, rayon: 1.58, couleur: 0xf0c080 },
  { nom: 'Étoile', signe: '✧', depart: 4, rayon: 1.21, couleur: 0xd3b5e8 }
];
export const guides = ['planete', 'dark'];
export const modulo = n => (n % 8 + 8) % 8;

export function ouvrir(valeur) {
  const donnees = valeur && typeof valeur === 'object' ? valeur : {};
  const positions = donnees.positions;
  return {
    positions: Array.isArray(positions) && positions.length === 3 &&
      positions.every(n => Number.isInteger(n) && n >= 0 && n < 8)
      ? [...positions] : anneaux.map(a => a.depart),
    guide: guides.includes(donnees.guide) ? donnees.guide : null,
    souvenirs: Object.fromEntries(guides.map(g => [g,
      Number.isSafeInteger(donnees.souvenirs?.[g]) && donnees.souvenirs[g] >= 0
        ? donnees.souvenirs[g] : 0])),
    visites: Number.isSafeInteger(donnees.visites) && donnees.visites >= 0 ? donnees.visites : 0
  };
}
export const total = etat => etat.positions.filter(n => n === 0).length;
export const cibleSuivante = etat => Math.max(0, etat.positions.findIndex(n => n !== 0));
export function tourner(etat, index, sens) {
  if (!anneaux[index] || ![-1, 1].includes(sens) || etat.positions[index] === 0) return 'immobile';
  etat.positions[index] = modulo(etat.positions[index] + sens);
  if (etat.positions[index] !== 0) return 'tour';
  if (total(etat) < 3) return 'accord';
  etat.visites++;
  if (etat.guide) etat.souvenirs[etat.guide]++;
  return 'envol';
}
export function indice(etat, index) {
  const position = etat.positions[index];
  if (!position) return 'Cet éclat est déjà sous l’aiguille.';
  const droite = 8 - position < position;
  const pas = droite ? 8 - position : position;
  return `${anneaux[index].nom} demande ${pas} cran${pas === 1 ? '' : 's'} à ${droite ? 'droite' : 'gauche'}.`;
}
