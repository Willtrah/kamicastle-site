export const stations = [
  { x: -0.6, z: -1, allure: 'walk', secondes: 0.22, couleur: 0xe6b983, nom: 'ambre' },
  { x: 1.25, z: -9.2, allure: 'run', secondes: 0.19, couleur: 0x97d8cc, nom: 'jade' },
  { x: -0.6, z: -17.1, allure: 'idle', secondes: 0.9, couleur: 0xeab3c6, nom: 'rose' }
];

// Le moteur ne dépend d'aucun rendu. Une scène peut fournir son propre tracé et ses allures.
export class Parcours {
  constructor(etapes = stations) {
    this.etapes = etapes;
    this.indice = 0;
    this.temps = 0;
  }
  avancer(x, z, allure, delta) {
    const cible = this.etapes[this.indice];
    if (!cible) return null;
    const proche = Math.hypot(x - cible.x, z - cible.z) < 2.15;
    this.temps = proche && allure === cible.allure ? this.temps + Math.min(delta, 0.1) : 0;
    if (this.temps < cible.secondes) return null;
    this.temps = 0;
    this.indice++;
    return { type: 'accord', station: cible, total: this.indice, termine: this.indice === this.etapes.length };
  }
}
