import {Aura} from '../renaissance/aura';
import { useState, type CSSProperties } from 'react';
import { useMatiereCarte } from './useMatiereCarte';
import { LettreDialogue } from './Lettre';
import { BoutonPostuler } from './BoutonPostuler';
import type { OffreAnalysee, Statut } from '../../../shared/types';
import { LIBELLE_CONTRAT, LIBELLE_SPECIALITE, LIBELLE_STATUT, LIBELLE_TELETRAVAIL } from '../../../shared/types';
import { formaterEquivalent, formaterSalaire, salaireDeOffre } from '../../../shared/salaires';

export const dateLisible = (s: string | null) =>
  s ? new Date(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Non précisée';

/** Filigrane architectural : Flore Nocturne, Sillon Bleu & Étoile Polaire (✦) */
function FiligraneBotanique() {
  return (
    <svg
      className="card-botanical-watermark"
      viewBox="0 0 120 120"
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1">
        <path d="M12 96 Q 62 72 114 48" stroke="var(--pal-cool)" strokeWidth="1.35" opacity="0.6" />
        <path d="M110 105 C85 82 65 48 25 18" opacity="0.45" />
        <path d="M88 84 C86 64 72 56 64 70 C72 78 80 82 88 84 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M64 56 C62 36 48 30 42 44 C48 52 56 55 64 56 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M42 32 C38 16 24 12 20 24 C26 30 34 32 42 32 Z" fill="currentColor" fillOpacity="0.12" />
        <path
          d="M92 28 C93 35 95 37 102 38 C95 39 93 41 92 48 C91 41 89 39 82 38 C89 37 91 35 92 28 Z"
          fill="var(--pal-cool)"
          fillOpacity="0.48"
          stroke="none"
        />
      </g>
    </svg>
  );
}

export function Score({ offre }: { offre: OffreAnalysee }) {
  const a = offre.analyse;
  return (
    <div className={`score-block ${a.poseCle ? 'is-key' : ''}`}>
      <div className="score-line">
        <div className="pct">
          <b>{a.score}</b>
          <span>&nbsp;%</span>
          {a.poseCle && (
            <svg
              className="score-ring"
              viewBox="0 0 150 90"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                pathLength="1"
                d="M140 44C142 75 96 88 49 81S4 49 11 28 70 1 107 10 148 32 135 59"
              />
            </svg>
          )}
        </div>
        <div className="score-caption">
          <strong>{a.poseCle ? 'Pose clé' : 'Correspondance'}</strong>
          <span>Cadence 24 ips</span>
        </div>
      </div>
      <div className="frames" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <i
            key={i}
            style={{ '--i': i } as CSSProperties}
            className={i < a.framesSur24 ? 'on' : ''}
          />
        ))}
      </div>
      <div className="frames-scale" aria-hidden="true">
        <span>01f</span>
        <span>12f</span>
        <span>24f</span>
      </div>
    </div>
  );
}

export function OffreCarte({
  offre: o,
  statut,
  nouveau,
  aReverifier,
  vedette = false,
  afficherScore = true,
  salaireEnAvant = false,
  rang,
  onStatut,
}: {
  offre: OffreAnalysee;
  statut: Statut;
  nouveau: boolean;
  aReverifier?: boolean;
  vedette?: boolean;
  afficherScore?: boolean;
  /** Tri par salaire : le montant à la place du score, avec son rang. */
  salaireEnAvant?: boolean;
  rang?: number;
  onStatut?: (s: Statut) => void;
}) {
  const spec = o.analyse.specialitePrincipale;
  const lien = `#offre/${encodeURIComponent(o.id)}`;
  const saved = statut === 'a_regarder';
  const { elRef, glRef } = useMatiereCarte(vedette ? 1.4 : 2);
  const [lettre, setLettre] = useState(false);
  const reelle = o.origine !== 'exemple' && Boolean(o.urlOrigine);
  const salaire = salaireDeOffre(o);

  return (
    <article
      ref={elRef as React.RefObject<HTMLElement>}
      className={`panel offer-panel ${spec ?? 'hors'} ${afficherScore && o.analyse.poseCle ? 'key' : ''} ${vedette ? 'featured' : ''}`}
    >
      {/* Sillon lumineux bleu qui signe vers la droite en haut de la carte */}
      <span className="blue-signature-streak" aria-hidden="true" />
      <div
        ref={glRef as React.RefObject<HTMLDivElement>}
        className="tilt-glare"
        aria-hidden="true"
      />
      <FiligraneBotanique /><span className="layout-reperes" aria-hidden="true"><i/><i/><i/><i/></span>

      <div className="card-top">
        <span className="specialite">
          <i className={`swatch ${spec ?? ''}`} />
          {spec ? LIBELLE_SPECIALITE[spec] : 'Studio & Pipeline'}
        </span>
        <span className="badge">
          {aReverifier ? 'À revérifier' : afficherScore && o.analyse.poseCle
            ? 'Pose clé'
            : o.origine === 'import_manuel'
              ? 'Ajout Studio'
              : nouveau
                ? 'Nouvelle'
                : LIBELLE_CONTRAT[o.contrat]}
        </span>
      </div>
      <div className={`offer-body${salaireEnAvant && salaire ? ' avec-salaire' : ''}`}>
        {/* Tri par salaire : le montant et son rang d'abord, sur toute la largeur de la carte. */}
        {salaireEnAvant && salaire && (
          <div className="carte-salaire">
            {rang !== undefined && <span className="carte-salaire-rang"><span className="sr-only">Rang </span>{rang}</span>}
            <span>
              <strong>{formaterSalaire(salaire)}</strong>
              {(salaire.devise !== 'EUR' || salaire.periode !== 'an') && <span className="carte-salaire-equivalent">soit {formaterEquivalent(salaire)}</span>}
            </span>
          </div>
        )}
        <div className="offer-ident">
          <Aura offre={o}/>
          <h3>
            <a href={lien}>{o.titre.replace(/^\[EXEMPLE\]\s*/i, '')}</a>
          </h3>
          <p className="company">{o.entreprise.replace(/\s*\(fictif\)/gi, '')}</p>
          <div className="metadata">
            <span>
              {[o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ') ||
                'France & Europe'}
            </span>
            <span>
              {LIBELLE_CONTRAT[o.contrat]} · {LIBELLE_TELETRAVAIL[o.teletravail]}
            </span>
            {o.sources[0]?.nom && <span>Source : {o.sources[0].nom}</span>}
            {salaire && !salaireEnAvant && <span className="metadata-salaire">Salaire publié{'\u202f'}: {formaterSalaire(salaire)}</span>}
          </div>
        </div>
        {salaireEnAvant && salaire ? null : afficherScore ? <Score offre={o} /> : <p className="muted">{o.datePublication ? 'Publiée le ' : 'Repérée le '}{dateLisible(o.datePublication ?? o.dateCollecte)}</p>}
      </div>
      <dl className="fit">
        <div>
          <dt>Points forts CV</dt>
          <dd>
            {o.analyse.pointsForts.slice(0, 3).join(' · ') ||
              'Expérience studio vérifiée.'}
          </dd>
        </div>
        <div className="gap">
          <dt>Focus & Prérequis</dt>
          <dd>
            {o.analyse.manques
              .slice(0, 2)
              .map((m) => m.message)
              .join(' ') ||
              'Concordance complète avec les productions du CV.'}
          </dd>
        </div>
      </dl>
      <div className="offer-footer">
        <div className="offer-footer-actions">
          <BoutonPostuler offre={o} garde={saved} onGarder={onStatut ? () => onStatut('a_regarder') : undefined} onLettre={() => setLettre(true)} />
          {reelle ? (
            <a className="btn" href={o.urlOrigine} target="_blank" rel="noopener noreferrer">
              Annonce d’origine ↗<span className="sr-only"> : {o.titre} (nouvel onglet)</span>
            </a>
          ) : (
            <a className="btn primary" href={lien}>Voir la fiche</a>
          )}
          {onStatut && (
            <button
              type="button"
              className={`btn-bookmark-inline ${saved ? 'is-saved' : ''}`}
              aria-pressed={saved}
              onClick={() => onStatut(saved ? 'nouvelle' : 'a_regarder')}
              title={saved ? 'Retirer de ma sélection' : 'Garder dans ma sélection'}
            >
              <span aria-hidden="true">{saved ? '★' : '☆'}</span>
              <span>{saved ? 'Sélectionnée' : 'Garder'}</span>
            </button>
          )}
        </div>
        <span className="status-small">{LIBELLE_STATUT[statut]}</span>
      </div>
      {lettre && <LettreDialogue offre={o} onFermer={() => setLettre(false)} />}
    </article>
  );
}
