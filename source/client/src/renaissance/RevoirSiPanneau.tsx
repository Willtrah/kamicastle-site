import { useState, type FormEvent } from 'react';
import type { OffreAnalysee } from '../../../shared/types';
import {
  PRESETS_REVOIR_SI,
  aNouvelleObservation,
  type EtatQuestionRevoirSi,
  type QuestionRevoirSi,
} from '../../../shared/renaissance/revoir-si';
import './revoir-si.css';

interface RevoirSiPanneauProps {
  offre: OffreAnalysee;
  questionActive: QuestionRevoirSi | null;
  onEnregistrer: (offre: OffreAnalysee, question: string) => void;
  onChangerEtat: (offreId: string, etat: EtatQuestionRevoirSi) => void;
  onRetirer: (offreId: string) => void;
  compact?: boolean;
}

function formaterDateObs(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/**
 * Panneau « Revoir si… » — La décision que Joanna a le droit de laisser en suspens.
 * - Séparé de « Garder » (favori) et de « Postulé à la main » (candidature manuelle) ;
 * - Conserve les passages verbatim datés et attribués à la source ;
 * - Aucune alerte ni intrusion pendant le dessin dans l'Atelier.
 */
export function RevoirSiPanneau({
  offre,
  questionActive,
  onEnregistrer,
  onChangerEtat,
  onRetirer,
  compact = false,
}: RevoirSiPanneauProps) {
  const [edition, setEdition] = useState(false);
  const [texte, setTexte] = useState(questionActive?.question ?? '');

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    const q = texte.trim();
    if (q.length < 4) return;
    onEnregistrer(offre, q);
    setEdition(false);
  };

  const choisirPreset = (question: string) => {
    setTexte(question);
    onEnregistrer(offre, question);
    setEdition(false);
  };

  if (questionActive && !edition) {
    const maj = aNouvelleObservation(questionActive);
    return (
      <section
        className={`revoir-si-panneau est-actif${compact ? ' est-compact' : ''}${maj ? ' est-maj' : ''}`}
        aria-label="Question en suspens sur cette offre"
      >
        <div className="revoir-si-tete">
          <div className="revoir-si-titre-groupe">
            <span className="revoir-si-badge">
              {questionActive.etat === 'relue'
                ? 'Question relue'
                : maj
                  ? 'Nouvelle version observée'
                  : 'Revoir si…'}
            </span>
            <p className="revoir-si-question">«&nbsp;{questionActive.question}&nbsp;»</p>
          </div>
          <div className="revoir-si-actions-tete">
            <button
              type="button"
              className="revoir-si-btn"
              onClick={() =>
                onChangerEtat(
                  offre.id,
                  questionActive.etat === 'relue' ? 'ouverte' : 'relue',
                )
              }
            >
              {questionActive.etat === 'relue' ? 'Rouvrir' : 'Marquer relue'}
            </button>
            <button
              type="button"
              className="revoir-si-btn revoir-si-btn-discret"
              onClick={() => {
                setTexte(questionActive.question);
                setEdition(true);
              }}
            >
              Modifier
            </button>
            <button
              type="button"
              className="revoir-si-btn revoir-si-btn-retirer"
              onClick={() => onRetirer(offre.id)}
            >
              Retirer
            </button>
          </div>
        </div>

        <ol className="revoir-si-observations" aria-label="Passages observés datés">
          {questionActive.observations.map((obs, idx) => (
            <li
              key={`${obs.observeLe}-${idx}`}
              className={idx === questionActive.observations.length - 1 ? 'est-derniere' : ''}
            >
              <div className="revoir-si-obs-meta">
                <strong>{obs.source}</strong>
                <span>Version consultée le {formaterDateObs(obs.observeLe)}</span>
              </div>
              <blockquote>«&nbsp;{obs.extrait}&nbsp;»</blockquote>
            </li>
          ))}
        </ol>

        <p className="revoir-si-note">
          Comparaison locale à la réouverture de cette fiche. Aucune alerte pendant le dessin,
          aucune candidature envoyée.
        </p>
      </section>
    );
  }

  return (
    <section
      className={`revoir-si-panneau${compact ? ' est-compact' : ''}`}
      aria-label="Enregistrer une condition de relecture"
    >
      <div className="revoir-si-tete">
        <div>
          <span className="revoir-si-badge">Revoir si…</span>
          <p className="revoir-si-intro">
            Laisse une question en suspens sur cette offre, retourne dessiner, puis relis le passage
            daté quand tu décides d’y revenir.
          </p>
        </div>
        {edition && questionActive && (
          <button
            type="button"
            className="revoir-si-btn revoir-si-btn-discret"
            onClick={() => setEdition(false)}
          >
            Annuler
          </button>
        )}
      </div>

      <div className="revoir-si-presets" role="group" aria-label="Questions fréquentes">
        {PRESETS_REVOIR_SI.map(p => (
          <button
            key={p.id}
            type="button"
            className="revoir-si-preset"
            onClick={() => choisirPreset(p.question)}
          >
            {p.libelleCourt}
          </button>
        ))}
      </div>

      <form className="revoir-si-form" onSubmit={soumettre}>
        <label className="sr-only" htmlFor={`revoir-si-champ-${offre.id}`}>
          Ta question à relire plus tard
        </label>
        <input
          id={`revoir-si-champ-${offre.id}`}
          type="text"
          value={texte}
          onChange={e => setTexte(e.target.value)}
          placeholder="Ou écris ta propre condition (ex. durée du contrat, test demandé…)"
          maxLength={180}
        />
        <button type="submit" className="revoir-si-btn revoir-si-btn-primaire" disabled={texte.trim().length < 4}>
          Garder la question
        </button>
      </form>
    </section>
  );
}
