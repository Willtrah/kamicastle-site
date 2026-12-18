/** Miniature mécanique du Nexus, en unités de simulation.
 * 100 unités de large, 76 de haut. Masses égales. Les deux familles
 * sont liées à deux puits mobiles. Aucune conversion en degrés physiques.
 */
export interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  camp: 1 | -1;
}

export const RAYON = 1.38;
const DIAMETRE = RAYON * 2;
export const SEUIL = 50;
export const PAS_D_UNE_REPLIQUE = 48;
export const MAX_GRAINS = 48;

export class Plasma {
  readonly grains: Grain[] = [];
  private contacts = new Uint8Array(MAX_GRAINS ** 2);
  private efforts = 0;
  private dernierInstant = -Infinity;
  private impulsions = 0;
  private releves: { t: number; n: number }[] = [];
  private cadence: number[] = [];
  private derniereAdaptation = -Infinity;
  collisions = 0;
  hz = 0;
  agitation = 0;
  fusion = false;
  choc = 0;
  dureeImage = 0;
  get pression() {
    return Math.min(1, this.efforts / SEUIL);
  }
  get masse() {
    return this.grains.length;
  }
  get pousse() {
    return this.impulsions > 0;
  }

  constructor(alea = Math.random) {
    // Spirale d'or, en commençant par l'intérieur. Les paires de
    // particules extérieures peuvent être retirées sur appareil lent.
    for (let i = 0; i < MAX_GRAINS / 2; i++) {
      const r = 18 * Math.sqrt((i + 1) / (MAX_GRAINS / 2));
      for (const camp of [-1, 1] as const) {
        const a = i * 2.399963 + camp * 0.72;
        const b = alea() * Math.PI * 2;
        this.grains.push({
          camp,
          x: camp * 25 + Math.cos(a) * r,
          y: Math.sin(a) * r,
          vx: 0.19 * Math.cos(b),
          vy: 0.19 * Math.sin(b),
        });
      }
    }
  }

  relancer() {
    this.impulsions = Math.min(2 * PAS_D_UNE_REPLIQUE, this.impulsions + PAS_D_UNE_REPLIQUE);
  }

  suspendre() {
    this.impulsions = this.hz = this.dureeImage = this.choc = 0;
    this.releves.length = this.cadence.length = 0;
    this.dernierInstant = -Infinity;
  }

  /** Une image manquée ne génère ni simulation de rattrapage ni crédit. */
  avancer(t: number, maintien: boolean) {
    const dt = t - this.dernierInstant;
    if (this.fusion || dt < 15) return false;
    this.dernierInstant = t;
    if (Number.isFinite(dt)) {
      this.cadence.push(dt);
      if (this.cadence.length > 20) this.cadence.shift();
      this.dureeImage = this.cadence.reduce((s, d) => s + d, 0) / this.cadence.length;
      if (
        this.cadence.length >= 16 &&
        this.dureeImage > 29 &&
        this.masse > (this.dureeImage > 43 ? 24 : 36) &&
        t - this.derniereAdaptation > 850
      ) {
        this.grains.length -= 12;
        this.derniereAdaptation = t;
        this.cadence.length = 0;
      }
    }
    const chauffe = maintien || this.pousse;
    if (this.impulsions > 0) this.impulsions--;
    const p = this.pression;
    const entreAxe = 25 * (1 - p);
    const rayon = 20 - 7 * p;
    const avant = this.collisions;
    this.choc *= 0.72;
    let energie = 0;

    // Deux demi-pas, assez petits pour garder le déplacement sous le rayon.
    for (let pas = 0; pas < 2; pas++) {
      for (let i = 0; i < this.masse; i++) {
        const a = this.grains[i]!;
        for (let j = i + 1; j < this.masse; j++) {
          const b = this.grains[j]!;
          const dx = b.x - a.x,
            dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          const d = Math.sqrt(d2);
          const ux = d ? dx / d : 1,
            uy = d ? dy / d : 0;
          const k = i * MAX_GRAINS + j;
          if (d < DIAMETRE) {
            // Vitesses projetées sur la normale : un contact persistant
            // ou deux particules en train de s'écarter ne valent aucun Hz.
            const v = (a.vx - b.vx) * ux + (a.vy - b.vy) * uy;
            if (v > 0) {
              a.vx -= v * ux;
              a.vy -= v * uy;
              b.vx += v * ux;
              b.vy += v * uy;
              if (!this.contacts[k]) {
                this.collisions++;
                this.choc = Math.max(this.choc, Math.min(1, v / 2));
                if (chauffe) {
                  this.efforts += v / this.masse;
                  if (maintien && this.pression === 1 && a.camp !== b.camp && entreAxe < RAYON) this.fusion = true;
                }
              }
            }
            const ecart = (DIAMETRE - d) / 2;
            a.x -= ux * ecart;
            a.y -= uy * ecart;
            b.x += ux * ecart;
            b.y += uy * ecart;
            this.contacts[k] = 1;
          } else this.contacts[k] = 0;
          // Répulsion symétrique, bornée même à distance nulle.
          const force = 0.075 / (1 + d2);
          a.vx -= force * ux;
          a.vy -= force * uy;
          b.vx += force * ux;
          b.vy += force * uy;
        }
      }
      for (const a of this.grains) {
        const centre = entreAxe * a.camp;
        const dx = a.x - centre,
          dy = a.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        // Accélération et confinement durant un appui ou une impulsion.
        const gain = chauffe ? 1.026 : 0.946;
        const rappel = chauffe ? 0.003 : 0.00024;
        a.vx = a.vx * gain - rappel * dx;
        a.vy = a.vy * gain - rappel * dy;
        const vmax = 1.36 + 0.36 * p;
        const v2 = a.vx * a.vx + a.vy * a.vy;
        if (v2 > vmax * vmax) {
          const facteur = vmax / Math.sqrt(v2);
          a.vx *= facteur;
          a.vy *= facteur;
        }
        if (d > rayon) {
          const ux = dx / d,
            uy = dy / d;
          const v = Math.max(0, a.vx * ux + a.vy * uy);
          // La paroi réfléchit mais n'entre jamais au compteur.
          a.vx -= 2 * ux * v;
          a.vy -= 2 * uy * v;
          a.x = centre + rayon * ux;
          a.y = rayon * uy;
        }
        a.x += a.vx * 0.5;
        a.y += a.vy * 0.5;
        if (pas === 1) energie += (a.vx * a.vx + a.vy * a.vy) / 2;
      }
    }
    this.agitation = energie / this.masse;
    const n = this.collisions - avant;
    if (n) {
      this.releves.push({ t, n });
      this.hz += n;
    }
    // Fenêtre murale exacte ]t − 1000 ms, t], initialisée au silence.
    while (this.releves.length && this.releves[0]!.t <= t - 1000) {
      this.hz -= this.releves.shift()!.n;
    }
    return true;
  }
}
