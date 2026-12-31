import {Aura} from '../../renaissance/aura';
import { useState, type CSSProperties, type PointerEvent } from 'react';
import { LettreDialogue } from '../../components/Lettre';
import { BoutonPostuler } from '../../components/BoutonPostuler';
import { dateLisible } from '../../components/Offre';
import type { OffreAnalysee, Statut } from '../../../../shared/types';
import { LIBELLE_CONTRAT, LIBELLE_SPECIALITE, LIBELLE_STATUT, LIBELLE_TELETRAVAIL } from '../../../../shared/types';
import { formaterEquivalent, formaterSalaire, salaireDeOffre } from '../../../../shared/salaires';
import { EchoStudioPanneau, IconePlume, utiliserSessionOffre } from '../../renaissance/EchoStudioPanneau';
import { RevoirSiPanneau } from '../../renaissance/RevoirSiPanneau';
import { aNouvelleObservation, type EtatQuestionRevoirSi, type QuestionRevoirSi } from '../../../../shared/renaissance/revoir-si';
import './fiche.css';

/**
 * Lot L2/L3 de la V2 : la fiche d'offre, version « feuille d'exposition ».
 * Lecture d'abord : spécialité, titre entier, studio, puis lieu · contrat · télétravail · date · source.
 * Une seule ligne d'atout et une seule ligne à vérifier, tirées de l'analyse (jamais de texte de remplissage),
 * précédées du salaire quand l'annonce en publie un (shared/salaires.ts : rien n'est deviné).
 * En tri par salaire, le montant passe en tête de fiche, avec son rang, comme le score en tri par score.
 * Le score n'apparaît qu'en tri par score (demande du propriétaire) : repère latéral contenu et feuille de 24 images.
 * L'action principale est « Postuler » (aura, possibilités immédiates) ; « Voir la fiche » et « Garder » à côté.
 */
const nettoyerTitre = (t: string) => t.replace(/^\[EXEMPLE\]\s*/i, '');
const nettoyerStudio = (s: string) => s.replace(/\s*\(fictif\)/gi, '');

export function FicheOffre({
  offre: o,
  statut,
  nouveau,
  aReverifier,
  afficherScore = false,
  salaireEnAvant = false,
  rang,
  onStatut,
  questionRevoirSi = null,
  onEnregistrerRevoirSi,
  onEtatRevoirSi,
  onRetirerRevoirSi,
  noteKami,
}: {
  offre: OffreAnalysee;
  statut: Statut;
  nouveau: boolean;
  aReverifier?: boolean;
  afficherScore?: boolean;
  /** Tri par salaire : le montant en tête de fiche, avec son rang. */
  salaireEnAvant?: boolean;
  rang?: number;
  onStatut?: (s: Statut) => void;
  questionRevoirSi?: QuestionRevoirSi | null;
  onEnregistrerRevoirSi?: (offre: OffreAnalysee, question: string) => void;
  onEtatRevoirSi?: (offreId: string, etat: EtatQuestionRevoirSi) => void;
  onRetirerRevoirSi?: (offreId: string) => void;
  noteKami?: string;
}) {
  const a = o.analyse;
  const spec = a.specialitePrincipale;
  const lien = `#offre/${encodeURIComponent(o.id)}`;
  const garde = statut === 'a_regarder';
  const [lettre, setLettre] = useState(false);
  const [echoOuvert, setEchoOuvert] = useState(false);
  const [revoirOuvert, setRevoirOuvert] = useState(false);
  const sessionFil = utiliserSessionOffre(o.id);
  const echoActif = Boolean(sessionFil && sessionFil.etat !== 'archive');
  const majRevoir = questionRevoirSi ? aNouvelleObservation(questionRevoirSi) : false;
  const lieu = [o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ') || 'Lieu non précisé';
  const date = `${o.datePublication ? 'Publiée le' : 'Repérée le'} ${dateLisible(o.datePublication ?? o.dateCollecte)}`;
  const source = o.sources[0]?.nom;
  const atout = a.pointsForts[0];
  const aVerifier = a.manques[0]?.message;
  const salaire = salaireDeOffre(o);
  const titreId = `fiche-${o.id}`;

  const surDeplacementCarte = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const mx = ((e.clientX - r.left) / r.width) * 100;
    const my = ((e.clientY - r.top) / r.height) * 100;
    e.currentTarget.style.setProperty('--mx', `${mx.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${my.toFixed(1)}%`);
  };

  return (
    <article
      className={`fiche ${spec ?? 'hors'}${a.poseCle ? ' est-pose-cle' : ''}${afficherScore && a.poseCle ? ' fiche--cle' : ''}`}
      aria-labelledby={titreId}
      onPointerMove={surDeplacementCarte}
    >
      <span className="fiche-reperes" aria-hidden="true"><i /><i /></span>
      <span className="fiche-pegbar" aria-hidden="true"><i /><b /><i /></span>
      <div className="fiche-corps">
        <Aura offre={o}/>
        {noteKami && <p className="kami-piste-manque">{noteKami}</p>}
        {salaireEnAvant && salaire && (
          <div className="fiche-salaire-tete">
            {rang !== undefined && <span className="fiche-salaire-rang"><span className="sr-only">Rang </span>{rang}</span>}
            <span className="fiche-salaire-chiffres">
              <strong>{formaterSalaire(salaire)}</strong>
              {(salaire.devise !== 'EUR' || salaire.periode !== 'an') && <span className="fiche-salaire-equivalent">soit {formaterEquivalent(salaire)}</span>}
            </span>
          </div>
        )}
        {afficherScore && (
          <div className="fiche-score" aria-label={`Correspondance ${a.score} %${a.poseCle ? ', pose clé' : ''}`}>
            <strong>{a.score}<small>&nbsp;%</small></strong>
            <span className="fiche-score-libelle" aria-hidden="true">{a.poseCle ? 'Pose clé' : 'Correspondance'}</span>
            <span className="fiche-images" aria-hidden="true">
              {Array.from({ length: 24 }, (_, i) => <i key={i} className={i < a.framesSur24 ? 'on' : ''} style={{ '--i': i } as CSSProperties} />)}
            </span>
          </div>
        )}
        <p className="fiche-tete">
          <span className="fiche-specialite"><i className={`swatch ${spec ?? ''}`} aria-hidden="true" />{spec ? LIBELLE_SPECIALITE[spec] : 'Studio et pipeline'}</span>
          {aReverifier ? <span className="fiche-statut">À revérifier</span> : nouveau && <span className="fiche-nouvelle">Nouvelle</span>}
          {statut !== 'nouvelle' && statut !== 'a_regarder' && <span className="fiche-statut">{LIBELLE_STATUT[statut]}</span>}
        </p>
        <h3 id={titreId} className="fiche-titre"><a href={lien}>{nettoyerTitre(o.titre)}</a></h3>
        <p className="fiche-studio">{nettoyerStudio(o.entreprise)}</p>
        <p className="fiche-meta">{[lieu, LIBELLE_CONTRAT[o.contrat], LIBELLE_TELETRAVAIL[o.teletravail], date, source].filter(Boolean).join(' · ')}</p>
        {((salaire && !salaireEnAvant) || atout || aVerifier) && (
          <dl className="fiche-raisons">
            {salaire && !salaireEnAvant && <div className="fiche-salaire"><dt>Salaire</dt><dd>{formaterSalaire(salaire)}</dd></div>}
            {atout && <div><dt>Atout</dt><dd>{atout}</dd></div>}
            {aVerifier && <div><dt>À vérifier</dt><dd>{aVerifier}</dd></div>}
          </dl>
        )}
        <div className="fiche-actions">
          <BoutonPostuler offre={o} garde={garde} onGarder={onStatut ? () => onStatut('a_regarder') : undefined} onLettre={() => setLettre(true)} />
          <a className="fiche-ouvrir" href={lien}>Voir la fiche<span className="sr-only"> : {nettoyerTitre(o.titre)}</span></a>
          <button
            type="button"
            className={`fiche-echo-toggle${echoOuvert ? ' est-ouvert' : ''}${echoActif ? ' est-actif' : ''}`}
            aria-expanded={echoOuvert}
            onClick={() => setEchoOuvert(v => !v)}
          >
            <IconePlume />
            <span>
              {echoOuvert
                ? 'Fermer l’écho'
                : sessionFil && sessionFil.etat !== 'archive'
                  ? sessionFil.etat === 'termine'
                    ? 'Écho · Terminé'
                    : `Écho · ${sessionFil.etapesCochees.length}/${sessionFil.brief.etapes.length}`
                  : 'Écho studio'}
            </span>
            <span className="sr-only"> : {nettoyerTitre(o.titre)}</span>
          </button>
          {onEnregistrerRevoirSi && onEtatRevoirSi && onRetirerRevoirSi && (
            <button
              type="button"
              className={`btn-revoir-fiche${questionRevoirSi ? ' est-actif' : ''}`}
              aria-expanded={revoirOuvert}
              onClick={() => setRevoirOuvert(v => !v)}
            >
              {questionRevoirSi
                ? majRevoir
                  ? 'Revoir · Maj'
                  : questionRevoirSi.etat === 'relue'
                    ? 'Relue'
                    : 'En suspens'
                : 'Revoir si…'}
              <span className="sr-only"> : {nettoyerTitre(o.titre)}</span>
            </button>
          )}
          {onStatut && (
            <button type="button" className={`fiche-garder${garde ? ' est-garde' : ''}`} aria-pressed={garde}
              onClick={() => onStatut(garde ? 'nouvelle' : 'a_regarder')}>
              <span aria-hidden="true">{garde ? '★' : '☆'}</span> {garde ? 'Gardée' : 'Garder'}<span className="sr-only"> : {nettoyerTitre(o.titre)}</span>
            </button>
          )}
        </div>
        {echoOuvert && <EchoStudioPanneau offre={o} onLettre={() => setLettre(true)} />}
        {revoirOuvert && onEnregistrerRevoirSi && onEtatRevoirSi && onRetirerRevoirSi && (
          <RevoirSiPanneau
            offre={o}
            questionActive={questionRevoirSi}
            onEnregistrer={onEnregistrerRevoirSi}
            onChangerEtat={onEtatRevoirSi}
            onRetirer={onRetirerRevoirSi}
            compact
          />
        )}
      </div>
      {lettre && <LettreDialogue offre={o} onFermer={() => setLettre(false)} />}
    </article>
  );
}
