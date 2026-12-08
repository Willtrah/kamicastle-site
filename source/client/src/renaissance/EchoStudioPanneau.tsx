import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import type { OffreAnalysee } from '../../../shared/types';
import { trouverAdnStudio } from '../../../shared/studios-adn';
import {
  construireLienAtelierSession,
  slugifierIdentifiantFil,
} from '../../../shared/renaissance/brief-offre';
import {
  BALISES_ECHO,
  basculerBaliseEcho,
  basculerEtapeEcho,
  enregistrerRepereEchoOffre,
  lireRepereEchoOffre,
  type BaliseEchoId,
  type RepereEchoOffre,
} from '../../../shared/renaissance/reperes-echo';
import {
  lancerOuReprendreSessionPourOffre,
  notifierMiseAJourFil,
  retrouverSessionActivePourOffre,
  type SessionV1,
} from './fil-client';
import './echo-studio.css';

export function IconePlume() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M11.8 2.2 13.8 4.2 5.4 12.6 2.2 13.4 3 10.2 11.8 2.2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function utiliserSessionOffre(offreId: string): SessionV1 | null {
  const [session, setSession] = useState<SessionV1 | null>(() => retrouverSessionActivePourOffre(offreId));

  useEffect(() => {
    const rafraichir = () => setSession(retrouverSessionActivePourOffre(offreId));
    rafraichir();
    window.addEventListener('kami:fil-carriere', rafraichir);
    window.addEventListener('storage', rafraichir);
    return () => {
      window.removeEventListener('kami:fil-carriere', rafraichir);
      window.removeEventListener('storage', rafraichir);
    };
  }, [offreId]);

  return session;
}

export function utiliserRepereEcho(offreId: string): [RepereEchoOffre, (prochain: RepereEchoOffre) => void] {
  const stockage = typeof window !== 'undefined' ? window.localStorage : null;
  const [repere, setRepere] = useState<RepereEchoOffre>(() => lireRepereEchoOffre(stockage, offreId));

  useEffect(() => {
    const sync = () => setRepere(lireRepereEchoOffre(stockage, offreId));
    sync();
    window.addEventListener('kami:reperes-echo', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('kami:reperes-echo', sync);
      window.removeEventListener('storage', sync);
    };
  }, [offreId, stockage]);

  const sauver = (prochain: RepereEchoOffre) => {
    try {
      setRepere(enregistrerRepereEchoOffre(stockage, prochain));
    } catch {
      setRepere(prochain);
    }
  };

  return [repere, sauver];
}

interface EchoStudioPanneauProps {
  offre: OffreAnalysee;
  onLettre?: () => void;
}

export function EchoStudioPanneau({ offre, onLettre }: EchoStudioPanneauProps) {
  const studioAdn = useMemo(
    () => trouverAdnStudio(offre.entreprise, offre.titre, offre.description, offre.analyse.specialitePrincipale),
    [offre.entreprise, offre.titre, offre.description, offre.analyse.specialitePrincipale],
  );
  const session = utiliserSessionOffre(offre.id);
  const [repere, sauverRepere] = utiliserRepereEcho(offre.id);
  const outil = session?.brief.outil ?? studioAdn.exerciceVirtuo.outil;
  const sessionIdPrevisible = session?.id ?? slugifierIdentifiantFil(`sess-${offre.id}-${outil}`, 'sess-atelier');
  const hrefAtelier = construireLienAtelierSession(sessionIdPrevisible, outil);
  const [erreurDemarrage, setErreurDemarrage] = useState<string>('');

  const nbMarquages =
    repere.balises.length + repere.etapesMarquees.length + (repere.notePersonnelle.trim() ? 1 : 0);

  const labelOuvrirAtelier = (() => {
    const nomOutil = outil === 'pose-cle' ? 'Pose clé' : 'la table lumineuse';
    if (session && session.etat !== 'archive') {
      if (session.etat === 'termine') return `Revoir l’exercice terminé (${nomOutil})`;
      return `Reprendre dans ${nomOutil} (${session.etapesCochees.length}/${session.brief.etapes.length})`;
    }
    return `Ouvrir l’exercice sur ${nomOutil}`;
  })();

  const lancerDansAtelier = (e: MouseEvent<HTMLAnchorElement>) => {
    setErreurDemarrage('');
    try {
      const lancee = lancerOuReprendreSessionPourOffre(offre, studioAdn, outil);
      notifierMiseAJourFil();
      const lienExact = construireLienAtelierSession(lancee.id, lancee.brief.outil);
      if (location.hash !== lienExact) {
        e.preventDefault();
        location.hash = lienExact;
      }
    } catch {
      e.preventDefault();
      setErreurDemarrage('Impossible d’enregistrer le démarrage local du brief sur ce navigateur.');
    }
  };

  const surToggleBalise = (id: BaliseEchoId) => {
    sauverRepere(basculerBaliseEcho(repere, id));
  };

  const surToggleEtape = (index: number) => {
    sauverRepere(basculerEtapeEcho(repere, index));
  };

  return (
    <div
      className="echo-panneau"
      role="region"
      aria-label={`Écho studio et exercice pédagogique pour ${studioAdn.nomStudio}`}
    >
      <div className="echo-tete">
        <div className="echo-badges">
          <span className={`echo-badge${studioAdn.identifie ? ' echo-badge--source' : ''}`}>
            {studioAdn.identifie ? 'Studio identifié par alias entreprise' : 'Profil par spécialité (hypothèse)'}
          </span>
          {session && session.etat !== 'archive' && (
            <span className="echo-badge echo-badge--progression">
              {session.etat === 'termine'
                ? 'Exercice terminé'
                : `En cours${'\u202f'}: ${session.etapesCochees.length}/${session.brief.etapes.length}`}
            </span>
          )}
          {nbMarquages > 0 && (
            <span className="echo-badge echo-badge--perso">
              {nbMarquages} repère{nbMarquages > 1 ? 's' : ''} personnel{nbMarquages > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <h4 className="echo-nom">{studioAdn.nomStudio}</h4>
        <p className="echo-mention">{studioAdn.mentionIdentite}</p>
        <p className="echo-signature">{studioAdn.signature}</p>
      </div>

      <div className="echo-grille">
        <div className="echo-bloc">
          <span className="echo-etiquette">
            {studioAdn.pipelineDetail.niveau === 'source_publique'
              ? 'Pipeline · source publique'
              : 'Pipeline · hypothèse pédagogique'}
          </span>
          <p>{studioAdn.pipelineDetail.texte}</p>
          {studioAdn.pipelineDetail.attribution && (
            <p className="echo-attribution">{studioAdn.pipelineDetail.attribution}</p>
          )}
        </div>
        <div className="echo-bloc">
          <span className="echo-etiquette">
            {studioAdn.recrutementDetail.niveau === 'source_publique'
              ? 'Recrutement · source publique'
              : 'Recrutement · hypothèse pédagogique'}
          </span>
          <p>{studioAdn.recrutementDetail.texte}</p>
          {studioAdn.recrutementDetail.attribution && (
            <p className="echo-attribution">{studioAdn.recrutementDetail.attribution}</p>
          )}
        </div>
      </div>

      {studioAdn.sourcesPubliques.length > 0 && (
        <details className="echo-sources">
          <summary>Sources publiques datées ({studioAdn.sourcesPubliques.length})</summary>
          <ul>
            {studioAdn.sourcesPubliques.map(src => (
              <li key={src.url}>
                <a href={src.url} target="_blank" rel="noopener noreferrer">
                  {src.titre}
                </a>{' '}
                ({src.editeur}, {src.date}) — {src.extraitFactuel}
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="echo-exercice">
        <p className="echo-exercice-avert">{studioAdn.exerciceVirtuo.etiquette}</p>
        <div className="echo-exercice-tete">
          <span className="echo-chrono">{studioAdn.exerciceVirtuo.duree}</span>
          <h5 className="echo-exercice-titre">{studioAdn.exerciceVirtuo.titre}</h5>
        </div>
        <p className="echo-exercice-obj">{studioAdn.exerciceVirtuo.objectif}</p>
        <ol className="echo-etapes echo-etapes--marquables">
          {studioAdn.exerciceVirtuo.etapes.map((etape, i) => {
            const cochee = repere.etapesMarquees.includes(i);
            return (
              <li key={i} className={cochee ? 'est-marquee' : ''}>
                <button
                  type="button"
                  className="echo-etape-toggle"
                  aria-pressed={cochee}
                  onClick={() => surToggleEtape(i)}
                  title="Marquer cette étape dans mes repères personnels"
                >
                  <span className="echo-etape-case" aria-hidden="true">
                    {cochee ? '✓' : i + 1}
                  </span>
                  <span className="echo-etape-texte">{etape}</span>
                </button>
              </li>
            );
          })}
        </ol>
        {erreurDemarrage && (
          <p className="echo-exercice-avert" role="alert">
            {erreurDemarrage}
          </p>
        )}
        <div className="echo-actions">
          <a
            className="echo-btn-atelier"
            href={hrefAtelier}
            onClick={lancerDansAtelier}
          >
            <IconePlume />
            <span>{labelOuvrirAtelier}</span>
          </a>
          {onLettre && (
            <button type="button" className="echo-btn-candidature" onClick={onLettre}>
              Préparer une candidature manuelle
            </button>
          )}
        </div>
      </div>

      {/* Bloc personnel explicitement séparé des indications du studio / hypothèses pédagogiques */}
      <div
        className="echo-reperes-perso"
        role="group"
        aria-label={`Mes repères personnels pour ${studioAdn.nomStudio}`}
      >
        <div className="echo-reperes-tete">
          <span className="echo-reperes-titre">Mes repères personnels (Joanna)</span>
          <span className="echo-reperes-statut">
            Personnel · gardé sur cet appareil (distinct des sources du studio)
          </span>
        </div>

        <div className="echo-balises-grille">
          {BALISES_ECHO.map(b => {
            const actif = repere.balises.includes(b.id);
            return (
              <button
                key={b.id}
                type="button"
                className={`echo-balise-btn${actif ? ' est-active' : ''}`}
                aria-pressed={actif}
                onClick={() => surToggleBalise(b.id)}
              >
                {b.libelle}
              </button>
            );
          })}
        </div>

        <label className="echo-note-label" htmlFor={`echo-note-${offre.id}`}>
          <span>Note ou marquage personnel sur ce studio / cet exercice</span>
          <textarea
            id={`echo-note-${offre.id}`}
            rows={2}
            value={repere.notePersonnelle}
            onChange={e =>
              sauverRepere({
                ...repere,
                notePersonnelle: e.target.value,
              })
            }
            placeholder="Ex. : Ressortir mon plan acting Wakfu 04, vérifier leur cadence cut-out Harmony en entretien…"
          />
        </label>
      </div>
    </div>
  );
}
