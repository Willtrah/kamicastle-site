import type { BanqueCanonDiversifiee } from './types';
import { BANQUE_REPOS } from './repos';
import { BANQUE_CONTENTE } from './contente';
import { BANQUE_JAUGE } from './jauge';
import { BANQUE_PENSE } from './pense';
import { BANQUE_DESOLEE } from './desolee';
import { BANQUE_ROSE } from './rose';
import { BANQUE_PORTE } from './porte';
import { BANQUE_VEXE } from './vexe';
import { BANQUE_CLIN } from './clin';
import { BANQUE_DORT } from './dort';
import { BANQUE_TELEPORTE } from './teleporte';
import { BANQUE_VALISE } from './valise';
import { BANQUE_DOUCE } from './douce';

export type { BanqueCanonDiversifiee, PaireCanon } from './types';

export const BANQUES_CANON_13: readonly BanqueCanonDiversifiee[] = [
  BANQUE_REPOS,
  BANQUE_CONTENTE,
  BANQUE_JAUGE,
  BANQUE_PENSE,
  BANQUE_DESOLEE,
  BANQUE_ROSE,
  BANQUE_PORTE,
  BANQUE_VEXE,
  BANQUE_CLIN,
  BANQUE_DORT,
  BANQUE_TELEPORTE,
  BANQUE_VALISE,
  BANQUE_DOUCE,
];
