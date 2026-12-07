import { identifiantFil } from '@shared/renaissance/brief';
import {
  ErreurSession, nouvelleSession, sessionV1Schema, transition,
  type ActionSession, type ChoixProjet, type SessionV1,
} from '@shared/renaissance/session';

export { ErreurSession, type ChoixProjet, type SessionV1 } from '@shared/renaissance/session';
export const PREFIXE_SESSIONS = 'kami-fil-carriere-v1:';
export type StockageFil = Pick<Storage, 'getItem' | 'setItem' | 'key' | 'length'>;

function cle(id: string): string {
  if (!identifiantFil.safeParse(id).success) throw new ErreurSession('id-invalide');
  return PREFIXE_SESSIONS + id;
}

/** Une instance par parcours. L'accès au localStorage est différé jusqu'au geste de lecture/écriture. */
export function creerStockageSessions(stockage?: StockageFil) {
  const support = () => stockage ?? globalThis.localStorage;
  const dernieresLues = new Map<string, SessionV1>();
  const attentes = new Map<string, { proposition: SessionV1; revisionBase: number | null }>();

  function retrouver(id: string): SessionV1 | null {
    const nom = cle(id);
    let brut: string | null;
    try {
      brut = support().getItem(nom);
    } catch {
      throw new ErreurSession('lecture-impossible');
    }
    if (brut === null) {
      dernieresLues.delete(id);
      return null;
    }
    let session: SessionV1;
    try {
      session = sessionV1Schema.parse(JSON.parse(brut));
      if (session.id !== id) throw new Error();
    } catch {
      throw new ErreurSession('session-illisible');
    }
    dernieresLues.set(id, session);
    return session;
  }

  function lister(offreId?: string): readonly SessionV1[] {
    const ids: string[] = [];
    try {
      const local = support();
      const longueur = local.length;
      for (let i = 0; i < longueur; i++) {
        const nom = local.key(i);
        if (nom?.startsWith(PREFIXE_SESSIONS)) ids.push(nom.slice(PREFIXE_SESSIONS.length));
      }
    } catch {
      throw new ErreurSession('lecture-impossible');
    }
    const sessions: SessionV1[] = [];
    for (const id of new Set(ids)) {
      const s = retrouver(id);
      if (s && (offreId === undefined || s.brief.offreId === offreId)) sessions.push(s);
    }
    return Object.freeze(sessions.sort((a, b) => b.modifieLe.localeCompare(a.modifieLe) || a.id.localeCompare(b.id)));
  }

  function ecrire(proposition: SessionV1, revisionBase: number | null): SessionV1 {
    try {
      support().setItem(cle(proposition.id), JSON.stringify(proposition));
    } catch {
      attentes.set(proposition.id, { proposition, revisionBase });
      throw new ErreurSession('ecriture-impossible');
    }
    attentes.delete(proposition.id);
    dernieresLues.set(proposition.id, proposition);
    return proposition;
  }

  function verifierSansAttente(id: string) {
    if (attentes.has(id)) throw new ErreurSession('ecriture-en-attente');
  }

  function creer(id: string, brief: unknown): SessionV1 {
    verifierSansAttente(id);
    const session = nouvelleSession(id, brief, new Date().toISOString());
    if (retrouver(id)) throw new ErreurSession('session-existante');
    return ecrire(session, null);
  }

  function modifier(id: string, revision: number, action: ActionSession): SessionV1 {
    verifierSansAttente(id);
    const courante = retrouver(id);
    if (!courante) throw new ErreurSession('session-absente');
    const suivante = transition(courante, revision, action, new Date().toISOString());
    return suivante === courante ? courante : ecrire(suivante, courante.revision);
  }

  function reessayer(id: string): SessionV1 {
    const attente = attentes.get(id);
    if (!attente) throw new ErreurSession('aucune-attente');
    const courante = retrouver(id);
    if ((courante?.revision ?? null) !== attente.revisionBase) throw new ErreurSession('revision-obsolete');
    return ecrire(attente.proposition, attente.revisionBase);
  }

  return {
    creer, retrouver, lister,
    reprendre: (id: string, revision: number) => modifier(id, revision, { type: 'reprendre' }),
    cocher: (id: string, revision: number, etapeId: string, coche: boolean) =>
      modifier(id, revision, { type: 'cocher', etapeId, coche }),
    terminer: (id: string, revision: number) => modifier(id, revision, { type: 'terminer' }),
    rouvrir: (id: string, revision: number) => modifier(id, revision, { type: 'rouvrir' }),
    archiver: (id: string, revision: number) => modifier(id, revision, { type: 'archiver' }),
    associer: (id: string, revision: number, choix: ChoixProjet) => modifier(id, revision, { type: 'associer', choix }),
    copieLocale: (id: string): SessionV1 | null => attentes.get(id)?.proposition ?? dernieresLues.get(id) ?? null,
    reessayer,
    abandonnerAttente: (id: string): boolean => attentes.delete(id),
  };
}

export type StockageSessions = ReturnType<typeof creerStockageSessions>;
