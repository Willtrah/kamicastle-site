import { useEffect, useState } from 'react';
import type { OffreAnalysee } from '../../../shared/types';
import { trouverAdnStudio } from '../../../shared/studios-adn';
import {
  construireLienRetourBrief,
  type OutilAtelier,
} from '../../../shared/renaissance/brief-offre';
import {
  ErreurSession,
  lancerOuReprendreSessionPourOffre,
  notifierMiseAJourFil,
  obtenirStockageFil,
  retrouverSessionPourAtelier,
  type SessionV1,
} from './fil-client';
import './brief-dock.css';

interface BriefDockProps {
  outil: OutilAtelier;
  sessionIdParam: string | null;
  offreIdParam: string | null;
  offresConnues: readonly OffreAnalysee[];
  catalogueCharge?: boolean;
}

function HirondelleSvg() {
  return (
    <svg
      className="brief-dock-hirondelle"
      viewBox="0 0 36 28"
      width="28"
      height="22"
      aria-hidden="true"
    >
      <path
        d="M3 16 L17 11 L33 5 L22 15 L29 22 L17 17 L9 24 L13 16 Z"
        fill="currentColor"
        opacity="0.22"
      />
      <path
        d="M3 16 L17 11 L33 5 L22 15 L29 22 L17 17 L9 24 L13 16 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M13 16 L22 15" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.7" />
    </svg>
  );
}

/**
 * Bandeau de brief contextualisé du Fil de carrière (Renaissance II — raccord R0).
 * - Utilise exclusivement `creerStockageSessions()` (`kami-fil-carriere-v1:<id>`) sans stockage concurrent ;
 * - Affiche le brief fictif / pédagogique sans recouvrir la table lumineuse ni Pose clé ;
 * - Gère proprement la reprise après rechargement, la perte de l'offre source et les erreurs R0 (`ecriture-impossible`, `revision-obsolete`).
 */
export function BriefDock({
  outil,
  sessionIdParam,
  offreIdParam,
  offresConnues,
  catalogueCharge = true,
}: BriefDockProps) {
  const [session, setSession] = useState<SessionV1 | null>(null);
  const [plie, setPlie] = useState(false);
  const [erreurCode, setErreurCode] = useState<string | null>(null);
  const [messageAction, setMessageAction] = useState<string>('');

  const store = obtenirStockageFil();

  useEffect(() => {
    setErreurCode(null);
    const { session: trouvee, erreur } = retrouverSessionPourAtelier(
      sessionIdParam,
      offreIdParam,
      outil,
      store,
    );

    if (trouvee) {
      setSession(trouvee);
      if (erreur) setErreurCode(erreur.code);
      return;
    }

    if (erreur) {
      setSession(null);
      setErreurCode(erreur.code);
      return;
    }

    // Fallback direct uniquement si une offre valide est passée explicitement dans l'URL sans session créée au préalable
    if (offreIdParam) {
      const cible = offresConnues.find(o => o.id === offreIdParam);
      if (cible) {
        try {
          const adn = trouverAdnStudio(
            cible.entreprise,
            cible.titre,
            cible.description,
            cible.analyse.specialitePrincipale,
          );
          const creee = lancerOuReprendreSessionPourOffre(cible, adn, outil, store);
          notifierMiseAJourFil();
          setSession(creee);
          return;
        } catch (err) {
          setErreurCode(err instanceof ErreurSession ? err.code : 'lecture-impossible');
        }
      }
    }

    setSession(null);
  }, [sessionIdParam, offreIdParam, outil, offresConnues, store]);

  if (!session && !erreurCode) return null;

  if (!session && erreurCode) {
    return (
      <section className="brief-dock" role="alert" data-testid="brief-dock-erreur">
        <p className="brief-dock-avertissement">
          Impossible de relire la session locale du brief ({erreurCode}). Aucun octet existant n’a été écrasé.
        </p>
        <div className="brief-dock-actions">
          <a className="brief-dock-retour" href="#offres">
            Retour aux offres
          </a>
        </div>
      </section>
    );
  }

  if (!session) return null;

  const offreExiste =
    !catalogueCharge || offresConnues.some(o => o.id === session.brief.offreId);
  const lienRetour = construireLienRetourBrief(session.brief, offreExiste);
  const totalEtapes = session.brief.etapes.length;
  const faites = session.etapesCochees.length;
  const toutFait = faites === totalEtapes;

  const executerAction = (fn: () => SessionV1, confirmation?: string) => {
    setErreurCode(null);
    setMessageAction('');
    try {
      const maj = fn();
      notifierMiseAJourFil();
      setSession(maj);
      if (confirmation) setMessageAction(confirmation);
    } catch (err) {
      if (err instanceof ErreurSession) {
        setErreurCode(err.code);
        const copie = store.copieLocale(session.id);
        if (copie) setSession(copie);
      } else {
        setErreurCode('ecriture-impossible');
      }
    }
  };

  const basculerEtape = (etapeId: string, coche: boolean) => {
    executerAction(() => {
      let cur = session;
      if (cur.etat === 'termine') {
        cur = store.rouvrir(cur.id, cur.revision);
      } else if (cur.etat === 'brouillon') {
        cur = store.reprendre(cur.id, cur.revision);
      }
      return store.cocher(cur.id, cur.revision, etapeId, coche);
    });
  };

  const basculerTermine = () => {
    if (session.etat === 'termine') {
      executerAction(() => store.rouvrir(session.id, session.revision), 'Exercice rouvert.');
    } else if (toutFait) {
      executerAction(() => store.terminer(session.id, session.revision), 'Exercice marqué comme terminé.');
    }
  };

  const reessayerEcriture = () => {
    executerAction(() => store.reessayer(session.id), 'Sauvegarde rétablie.');
  };

  const abandonnerAttente = () => {
    store.abandonnerAttente(session.id);
    setErreurCode(null);
    setMessageAction('Modification non sauvegardée abandonnée.');
    try {
      const relue = store.retrouver(session.id);
      if (relue) setSession(relue);
    } catch (err) {
      if (err instanceof ErreurSession) setErreurCode(err.code);
    }
  };

  const provenanceLibelle =
    session.brief.provenance.type === 'source-verifiee'
      ? `Source publique (${session.brief.provenance.date})`
      : 'Hypothèse pédagogique';

  return (
    <section
      className={`brief-dock${plie ? ' est-plie' : ''}`}
      aria-label={`Brief d’atelier pour ${session.brief.studio ?? 'le studio'}`}
      data-testid="brief-dock"
    >
      <div className="brief-dock-tete">
        <div className="brief-dock-id">
          <HirondelleSvg />
          <div>
            <p className="brief-dock-sur">
              <span className="brief-dock-pilule">{provenanceLibelle}</span>
              <span
                className={`brief-dock-pilule${
                  session.etat === 'termine' ? ' brief-dock-pilule--termine' : ''
                }`}
              >
                {session.etat === 'termine'
                  ? 'Terminé'
                  : `${faites}${'\u202f'}/${'\u202f'}${totalEtapes} étapes`}
              </span>
              <span>
                {session.brief.studio ?? 'Studio'}
                {session.brief.dureeMinutes ? ` · ${session.brief.dureeMinutes} min` : ''}
              </span>
            </p>
            <h2 className="brief-dock-titre">{session.brief.titre}</h2>
          </div>
        </div>
        <div className="brief-dock-nav">
          <a className="brief-dock-retour" href={lienRetour}>
            {offreExiste ? 'Retour à la fiche' : 'Retour aux offres'}
          </a>
          <button
            type="button"
            className="brief-dock-pli"
            aria-expanded={!plie}
            onClick={() => setPlie(v => !v)}
          >
            {plie ? 'Déplier le brief' : 'Plier le brief'}
          </button>
        </div>
      </div>

      {!plie && (
        <div className="brief-dock-corps">
          {!offreExiste && (
            <p className="brief-dock-avertissement" role="status">
              Cette offre ne figure plus dans la liste actuelle{'\u202f'}: le brief reste lisible ci-dessous et le retour pointe vers toutes les offres.
            </p>
          )}
          {erreurCode && (
            <div className="brief-dock-avertissement" role="alert">
              <p style={{ margin: '0 0 8px' }}>
                {erreurCode === 'ecriture-impossible'
                  ? 'La sauvegarde locale a échoué (stockage plein ou bloqué). Ta proposition reste affichée ici sans perte.'
                  : erreurCode === 'revision-obsolete'
                    ? 'Une version plus récente de cette session existe dans ce navigateur.'
                    : `Incident local de stockage (${erreurCode}).`}
              </p>
              <div className="brief-dock-actions">
                {erreurCode === 'ecriture-impossible' && (
                  <>
                    <button type="button" className="brief-dock-btn" onClick={reessayerEcriture}>
                      Réessayer la sauvegarde
                    </button>
                    <button type="button" className="brief-dock-btn" onClick={abandonnerAttente}>
                      Revenir à l’état enregistré
                    </button>
                  </>
                )}
                {erreurCode === 'revision-obsolete' && (
                  <button type="button" className="brief-dock-btn" onClick={abandonnerAttente}>
                    Recharger la version récente
                  </button>
                )}
              </div>
            </div>
          )}
          <p className="brief-dock-obj">
            <strong>Exercice fictif et pédagogique — aucun brief interne de studio.</strong>{' '}
            {session.brief.objectif}
          </p>
          <ul className="brief-dock-etapes">
            {session.brief.etapes.map(etape => {
              const coche = session.etapesCochees.includes(etape.id);
              return (
                <li key={etape.id}>
                  <label className={`brief-dock-etape-label${coche ? ' est-faite' : ''}`}>
                    <input
                      type="checkbox"
                      checked={coche}
                      onChange={e => basculerEtape(etape.id, e.target.checked)}
                    />
                    <span>{etape.libelle}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="brief-dock-pied">
            <p className="brief-dock-meta">
              Progression v1 enregistrée séparément (dessin ouvert conservé intact)
              {session.projetRef ? ` · Projet${'\u00a0'}: ${session.projetRef}` : ''}
              {messageAction ? ` · ${messageAction}` : ''}
            </p>
            <div className="brief-dock-actions">
              <button
                type="button"
                className="brief-dock-btn brief-dock-btn--principal"
                disabled={session.etat !== 'termine' && !toutFait}
                onClick={basculerTermine}
              >
                {session.etat === 'termine' ? 'Rouvrir l’exercice' : 'Terminer le brief'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
