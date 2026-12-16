import type { HumeurCerveau } from '../../shared/renaissance/cerveau-kami';

export type PaireCanon = readonly [user: string, assistant: string];

export interface BanqueCanonDiversifiee {
  readonly humeur: HumeurCerveau;
  /** 120 échanges d'ouverture ou mono-tour distincts (question utilisateur assortie à une réplique unique). */
  readonly ouvertures: readonly PaireCanon[];
  /** 36 relances/suivis multi-tours distincts (relance utilisateur assortie à une réplique unique). */
  readonly suivis: readonly PaireCanon[];
}
