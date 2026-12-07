import { z } from 'zod';
import { briefV1Schema, identifiantFil } from './brief';

const referenceProjet = z.uuidv4();
const choixProjet = z.strictObject({ confirme: z.literal(true), projetRef: referenceProjet });
export type ChoixProjet = z.infer<typeof choixProjet>;

export const sessionV1Schema = z.strictObject({
  version: z.literal(1),
  id: identifiantFil,
  brief: briefV1Schema,
  etat: z.enum(['brouillon', 'en_cours', 'termine', 'archive']),
  etapesCochees: z.array(identifiantFil).max(24).readonly(),
  projetRef: referenceProjet.nullable(),
  revision: z.int().nonnegative(),
  modifieLe: z.iso.datetime(),
}).refine(s => {
  const ids = new Set(s.brief.etapes.map(e => e.id));
  const coches = new Set(s.etapesCochees);
  return coches.size === s.etapesCochees.length && s.etapesCochees.every(id => ids.has(id))
    && (s.etat !== 'brouillon' || coches.size === 0)
    && (s.etat !== 'termine' || coches.size === ids.size);
}, 'Progression incohérente').readonly();

export type SessionV1 = z.infer<typeof sessionV1Schema>;
export type ActionSession =
  | { type: 'reprendre' | 'terminer' | 'rouvrir' | 'archiver' }
  | { type: 'cocher'; etapeId: string; coche: boolean }
  | { type: 'associer'; choix: ChoixProjet };

type CodeErreurSession = 'id-invalide' | 'brief-invalide' | 'session-existante' | 'session-absente'
  | 'revision-obsolete' | 'transition-invalide' | 'etape-invalide' | 'brief-incomplet'
  | 'association-invalide' | 'lecture-impossible' | 'session-illisible' | 'ecriture-impossible'
  | 'ecriture-en-attente' | 'aucune-attente';

export class ErreurSession extends Error {
  constructor(readonly code: CodeErreurSession) {
    super(code);
    this.name = 'ErreurSession';
  }
}

export function nouvelleSession(id: string, brief: unknown, maintenant: string): SessionV1 {
  if (!identifiantFil.safeParse(id).success) throw new ErreurSession('id-invalide');
  const valide = briefV1Schema.safeParse(brief);
  if (!valide.success) throw new ErreurSession('brief-invalide');
  return sessionV1Schema.parse({
    version: 1, id, brief: valide.data, etat: 'brouillon',
    etapesCochees: [], projetRef: null, revision: 0, modifieLe: maintenant,
  });
}

/** Uniquement la progression de l'exercice. Les outils gardent la maîtrise de leur projet. */
export function transition(s: SessionV1, revision: number, action: ActionSession, maintenant: string): SessionV1 {
  if (s.revision !== revision) throw new ErreurSession('revision-obsolete');
  if (s.etat === 'archive') throw new ErreurSession('transition-invalide');

  let etat: SessionV1['etat'] = s.etat;
  let etapesCochees = s.etapesCochees;
  let projetRef = s.projetRef;
  switch (action.type) {
    case 'reprendre':
      if (etat === 'en_cours') return s;
      if (etat !== 'brouillon') throw new ErreurSession('transition-invalide');
      etat = 'en_cours';
      break;
    case 'cocher':
      if (etat !== 'en_cours') throw new ErreurSession('transition-invalide');
      if (typeof action.coche !== 'boolean' || !s.brief.etapes.some(e => e.id === action.etapeId))
        throw new ErreurSession('etape-invalide');
      etapesCochees = s.brief.etapes.map(e => e.id)
        .filter(id => id === action.etapeId ? action.coche : s.etapesCochees.includes(id));
      break;
    case 'terminer':
      if (etat !== 'en_cours') throw new ErreurSession('transition-invalide');
      if (etapesCochees.length !== s.brief.etapes.length) throw new ErreurSession('brief-incomplet');
      etat = 'termine';
      break;
    case 'rouvrir':
      if (etat !== 'termine') throw new ErreurSession('transition-invalide');
      etat = 'en_cours';
      break;
    case 'archiver':
      etat = 'archive';
      break;
    case 'associer': {
      const choix = choixProjet.safeParse(action.choix);
      if (!choix.success) throw new ErreurSession('association-invalide');
      projetRef = choix.data.projetRef;
      break;
    }
    default:
      throw new ErreurSession('transition-invalide');
  }
  return sessionV1Schema.parse({ ...s, etat, etapesCochees, projetRef, revision: revision + 1, modifieLe: maintenant });
}
