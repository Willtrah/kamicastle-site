export const ETAPES = Object.freeze({
  table: { nom: 'Table des marées', x: 0, z: 1.3 },
  forge: { nom: 'Forge des plis', x: 4.65, z: 1.3 },
  perchoir: { nom: 'Perchoir', x: -4.65, z: 1.3 },
})
export const NOMS = { pk: 'Planète Kami', dk: 'Dark Kami', jo: 'Joanna' }
export const ACTIONS = {
  conseil: 'a suivi la prévision',
  sonde: 'a comparé les trajectoires',
  accord: 'a adopté le cap',
  depart: 'a lancé la graine',
  retour: 'a rappelé la graine',
  porte: 'a traversé la porte',
  manque: 'a observé la fin du vol',
  pli: 'a forgé un pli',
  envol: 'a libéré une phalène',
  merci: 'a remercié son compagnon',
}
export const OBSTACLES = [
  { x: 0, z: -1.55, w: 2.98, h: 1.35 },
  { x: 4.88, z: -0.62, w: 0.96, h: 0.9 },
  { x: -4.8, z: -0.68, w: 0.9, h: 0.9 },
]
export function libre(x, z) {
  return (
    x >= -6.7 &&
    x <= 6.7 &&
    z >= -5.2 &&
    z <= 4.45 &&
    !OBSTACLES.some((o) => Math.abs(x - o.x) < o.w + 0.2 && Math.abs(z - o.z) < o.h + 0.2)
  )
}
export function stationProche(p) {
  return Object.keys(ETAPES).find((k) => Math.hypot(p.x - ETAPES[k].x, p.z - ETAPES[k].z) < 1.18) || null
}
function passage(a, b) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15))
  for (let i = 1; i <= n; i++)
    if (!libre(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false
  return true
}
export function chemin(origine, cible) {
  if (!libre(cible.x, cible.z)) return []
  if (passage(origine, cible)) return [cible]
  const cellule = (p) => ({ x: Math.round(p.x * 2) / 2, z: Math.round(p.z * 2) / 2 })
  const depart = cellule(origine),
    id = (p) => p.x + ',' + p.z
  const queue = [depart],
    parents = new Map([[id(depart), null]])
  for (let n = 0; n < queue.length; n++) {
    const p = queue[n]
    if (passage(p, cible)) {
      const points = [cible]
      for (let v = p; v; v = parents.get(id(v))) points.unshift(v)
      let dernier = origine
      return points.filter((v, i) => {
        if (i + 1 < points.length && passage(dernier, points[i + 1])) return false
        dernier = v
        return true
      })
    }
    for (const [dx, dz] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ]) {
      const v = { x: p.x + dx, z: p.z + dz }
      if (!parents.has(id(v)) && libre(v.x, v.z) && passage(p, v)) {
        parents.set(id(v), p)
        queue.push(v)
      }
    }
  }
  return []
}

function entier(n, min, max) {
  return Number.isInteger(n) && n >= min && n <= max
}
export function faconner(moteur, angle, force, trame) {
  const vol = moteur.simuler(angle, force)
  if (!entier(trame, 1, vol.points.length - 1)) throw Error('Trame de vol inconnue')
  const marques = [0.18, 0.52, 0.86].map((t) => vol.points[Math.min(trame, Math.round(t * trame))])
  const [a, b, c] = marques
  const arc = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x)
  const envergure = 0.5 + Math.min(1.05, Math.hypot(c.x - a.x, c.y - a.y) / 450)
  const teinte = ((Math.round(b.y * 0.7 + c.x * 0.23 + angle * 2) % 360) + 360) % 360
  return {
    angle,
    force,
    trame,
    marques,
    envergure,
    teinte,
    pli: Math.max(-0.46, Math.min(0.46, arc)),
    nom: teinte < 120 ? 'Phalène d’ambre' : teinte < 240 ? 'Phalène de marée' : 'Phalène de brume',
  }
}
const AUTH = {
  conseil: ['pk'],
  sonde: ['dk'],
  accord: ['jo'],
  depart: ['jo'],
  retour: ['jo'],
  porte: ['jo'],
  manque: ['jo'],
  pli: ['jo'],
  envol: ['jo'],
  merci: ['jo'],
}
function mesuresValides(o) {
  return o && entier(o.angle, -26, 30) && entier(o.force, 150, 245) && entier(o.trame, 1, 720)
}
export class Memoire {
  constructor() {
    this.faits = []
    this.galerie = []
    this.ouvrage = null
  }
  noter(type, auteur, temoins, mesure = null, essais = null) {
    const f = {
      n: (this.faits.at(-1)?.n ?? 0) + 1,
      date: new Date().toISOString(),
      type,
      auteur,
      temoins: [...new Set(['jo', ...temoins])],
      mesure: mesure ? { angle: mesure.angle, force: mesure.force, trame: mesure.trame } : null,
      essais,
    }
    if (!this.valide(f)) throw Error('Événement de serre invalide')
    this.faits.push(f)
    this.faits = this.faits.slice(-64)
    if (type === 'retour' || type === 'porte' || type === 'pli')
      this.ouvrage = { etat: type === 'pli' ? 'pli' : 'graine', ...f.mesure }
    if (type === 'envol') {
      this.accrocher(f.mesure, f.n)
      this.ouvrage = null
    }
    return f
  }
  valide(f) {
    return (
      f &&
      Object.hasOwn(AUTH, f.type) &&
      AUTH[f.type].includes(f.auteur) &&
      entier(f.n, 1, Number.MAX_SAFE_INTEGER) &&
      typeof f.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(f.date) &&
      Number.isFinite(Date.parse(f.date)) &&
      Array.isArray(f.temoins) &&
      f.temoins.length <= 3 &&
      f.temoins.includes('jo') &&
      f.temoins.includes(f.auteur) &&
      new Set(f.temoins).size === f.temoins.length &&
      f.temoins.every((t) => Object.hasOwn(NOMS, t)) &&
      (['retour', 'porte', 'pli', 'envol', 'manque'].includes(f.type)
        ? mesuresValides(f.mesure)
        : f.mesure === null) &&
      (f.type === 'sonde' ? entier(f.essais, 1, 10000) : f.essais === null)
    )
  }
  vusPar(t) {
    return this.faits.filter((f) => f.temoins.includes(t))
  }
  accrocher(pli, id) {
    this.galerie.push({ id, angle: pli.angle, force: pli.force, trame: pli.trame })
    this.galerie = this.galerie.slice(-6)
  }
  exporter() {
    return JSON.stringify({
      format: 'kami.serre',
      version: 1,
      faits: this.faits,
      galerie: this.galerie,
      ouvrage: this.ouvrage,
    })
  }
  static relire(texte, moteur) {
    if (typeof texte !== 'string' || texte.length > 42000) throw Error('Carnet trop volumineux')
    const o = JSON.parse(texte),
      m = new Memoire()
    if (
      !o ||
      o.format !== 'kami.serre' ||
      o.version !== 1 ||
      !Array.isArray(o.faits) ||
      o.faits.length > 64 ||
      !Array.isArray(o.galerie) ||
      o.galerie.length > 6 ||
      o.faits.some((f, i) => !m.valide(f) || (i && o.faits[i - 1].n >= f.n))
    )
      throw Error('Carnet invalide')
    const verifier = (v) => {
      if (v) faconner(moteur, v.angle, v.force, v.trame)
    }
    for (const f of o.faits) {
      verifier(f.mesure)
      const { n, date, type, auteur, temoins, mesure, essais } = f
      m.faits.push({ n, date, type, auteur, temoins, mesure, essais })
    }
    for (const g of o.galerie) {
      if (
        !mesuresValides(g) ||
        !entier(g.id, 1, m.faits.at(-1)?.n ?? 0) ||
        m.galerie.some((a) => a.id === g.id)
      )
        throw Error('Pli invalide')
      const temoin = m.faits.find((f) => f.n === g.id)
      if (
        temoin &&
        (temoin.type !== 'envol' ||
          !temoin.mesure ||
          ['angle', 'force', 'trame'].some((k) => g[k] !== temoin.mesure[k]))
      )
        throw Error('Pli différent du souvenir')
      verifier(g)
      m.galerie.push({ id: g.id, angle: g.angle, force: g.force, trame: g.trame })
    }
    const dernier = [...m.faits].reverse().find((f) => ['retour', 'porte', 'pli', 'envol'].includes(f.type))
    const derive =
      dernier && dernier.type !== 'envol'
        ? { etat: dernier.type === 'pli' ? 'pli' : 'graine', ...dernier.mesure }
        : null
    const ouvrage = o.ouvrage === undefined ? derive : o.ouvrage
    if (ouvrage !== null) {
      if (!mesuresValides(ouvrage) || !['pli', 'graine'].includes(ouvrage.etat))
        throw Error('Ouvrage invalide')
      verifier(ouvrage)
      m.ouvrage = { etat: ouvrage.etat, angle: ouvrage.angle, force: ouvrage.force, trame: ouvrage.trame }
    }
    if (dernier && ['etat', 'angle', 'force', 'trame'].some((k) => derive?.[k] !== m.ouvrage?.[k]))
      throw Error('Ouvrage incohérent')
    return m
  }
}
