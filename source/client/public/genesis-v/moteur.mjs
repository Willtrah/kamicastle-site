export const DEPART = Object.freeze({ x: 82, y: 273 });
export const PORTE = Object.freeze({ x: 801, y: 142, rayon: 19 });
export const ASTRES = Object.freeze([
  { nom: 'Planète Kami', x: 337, y: 116, rayon: 44, masse: 920000 },
  { nom: 'Dark Kami', x: 583, y: 280, rayon: 54, masse: 1060000 }
]);

const PAS = 1 / 60;
export const LIMITES = Object.freeze({ angle: [-26, 30], force: [150, 245] });

export function simuler(angle, force) {
  if (!Number.isInteger(angle) || angle < -26 || angle > 30 ||
      !Number.isInteger(force) || force < 150 || force > 245) {
    throw new RangeError('Réglage hors limites');
  }
  const radians = angle * Math.PI / 180;
  let { x, y } = DEPART;
  let vx = Math.cos(radians) * force;
  let vy = -Math.sin(radians) * force;
  let plusProche = Infinity;
  const points = [{ x, y }];
  let fin = 'temps';
  for (let i = 1; i <= 720; i++) {
    for (const astre of ASTRES) {
      const dx = astre.x - x;
      const dy = astre.y - y;
      const gravite = astre.masse / Math.pow(dx * dx + dy * dy + 55 * 55, 1.5);
      vx += dx * gravite * PAS;
      vy += dy * gravite * PAS;
    }
    x += vx * PAS;
    y += vy * PAS;
    points.push({ x, y });
    const distance = Math.hypot(x - PORTE.x, y - PORTE.y);
    plusProche = Math.min(plusProche, distance);
    if (distance <= PORTE.rayon) { fin = 'porte'; break; }
    const contact = ASTRES.find(a => Math.hypot(x - a.x, y - a.y) <= a.rayon + 3);
    if (contact) { fin = contact.nom; break; }
    if (x < 0 || x > 880 || y < 0 || y > 366) { fin = 'bord'; break; }
  }
  return { angle, force, points, fin, plusProche, duree: (points.length - 1) * PAS };
}

export function sonder(angleInitial, forceInitiale) {
  // Dark privilégie une correction proche du geste proposé par Joanna.
  let meilleur = null;
  let essais = 0;
  for (let angle = LIMITES.angle[0]; angle <= LIMITES.angle[1]; angle += 2) {
    for (let force = LIMITES.force[0]; force <= LIMITES.force[1]; force += 5) {
      const vol = simuler(angle, force);
      essais++;
      const cout = (vol.fin === 'porte' ? 0 : 10000 + vol.plusProche) +
        Math.abs(angleInitial - angle) + Math.abs(forceInitiale - force) / 5;
      if (!meilleur || cout < meilleur.cout) meilleur = { angle, force, cout, fin: vol.fin };
    }
  }
  return { ...meilleur, essais };
}

export const TYPES = Object.freeze({
  avis: { auteur: 'Planète Kami', temoins: ['Joanna', 'Planète Kami'] },
  calcul: { auteur: 'Dark Kami', temoins: ['Joanna', 'Dark Kami'] },
  adoption: { auteur: 'Joanna', temoins: ['Joanna', 'Dark Kami'] },
  depart: { auteur: 'Joanna', temoins: ['Joanna', 'Planète Kami', 'Dark Kami'] },
  arrivee: { auteur: 'Nexus', temoins: ['Joanna', 'Planète Kami', 'Dark Kami'] },
  rappel: { auteur: 'Joanna', temoins: ['Joanna', 'Planète Kami', 'Dark Kami'] }
});
const FINS = ['porte', 'Planète Kami', 'Dark Kami', 'temps', 'bord'];
export const MAX_FAITS = 64;

function valide(f) {
  if (!f || !Object.hasOwn(TYPES, f.type) || !Number.isSafeInteger(f.id) || f.id < 1 ||
      !Number.isInteger(f.angle) || f.angle < -26 || f.angle > 30 ||
      !Number.isInteger(f.force) || f.force < 150 || f.force > 245 ||
      typeof f.date !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(f.date) ||
      !Number.isFinite(Date.parse(f.date))) return false;
  if (f.essais !== undefined && (f.type !== 'calcul' || !Number.isInteger(f.essais) || f.essais < 1 || f.essais > 10000)) return false;
  return f.type === 'arrivee' ? FINS.includes(f.fin) : f.fin === null;
}

export class Chronique {
  constructor(faits = []) { this.faits = faits.slice(-MAX_FAITS); }
  inscrire(type, angle, force, fin = null, essais) {
    const id = (this.faits.at(-1)?.id ?? 0) + 1;
    const fait = { id, date: new Date().toISOString(), type, angle, force, fin };
    if (essais !== undefined) fait.essais = essais;
    if (!valide(fait)) throw new RangeError('Événement invalide');
    this.faits.push(fait);
    this.faits = this.faits.slice(-MAX_FAITS);
    return fait;
  }
  pour(temoin) { return this.faits.filter(f => TYPES[f.type].temoins.includes(temoin)); }
  exporter() { return JSON.stringify({ format: 'kami.marees', version: 1, faits: this.faits }, null, 2); }
  static restaurer(texte) {
    if (typeof texte !== 'string' || texte.length > 32768) throw new Error('Archive trop grande');
    const o = JSON.parse(texte);
    if (!o || o.format !== 'kami.marees' || o.version !== 1 ||
        !Array.isArray(o.faits) || o.faits.length > MAX_FAITS ||
        o.faits.some((f, i) => !valide(f) || (i > 0 && f.id <= o.faits[i - 1].id))) {
      throw new Error('Format de chronique incompatible');
    }
    return new Chronique(o.faits.map(({ id, date, type, angle, force, fin, essais }) => ({ id, date, type, angle, force, fin, ...(essais === undefined ? {} : { essais }) })));
  }
}
