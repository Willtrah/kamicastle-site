import { useState, type FormEvent } from 'react';
import {
  reponse,
  type Critere,
  type Demande,
  type Recherche,
} from '../../../shared/dialogue-planete';
import './recherche-kami.css';

interface RechercheKamiBarreProps {
  ouvert: boolean;
  onBasculer: (ouvert: boolean) => void;
  demande: Demande | null;
  resultat: Recherche | null;
  onSoumettre: (texte: string) => void;
  onRetirerCritere: (cle: string) => void;
  onReinitialiser: () => void;
}

const EXEMPLES_KAMI = [
  'jeu vidéo et manga',
  'storyboard à Paris',
  'Harmony en télétravail',
  'sans 3D en France',
] as const;

/**
 * Barre de recherche contextuelle « Demander à Kami » intégrée aux Offres.
 * - S'appuie sur le moteur déterministe local `shared/dialogue-planete.ts` (zéro appel réseau, zéro invention) ;
 * - Prend en charge l'affinement en plusieurs tours (« storyboard à Paris » puis « Et en Suisse ? ») ;
 * - Affiche les critères retenus en pastilles retirables et distingue correspondances directes et pistes approchantes.
 */
export function RechercheKamiBarre({
  ouvert,
  onBasculer,
  demande,
  resultat,
  onSoumettre,
  onRetirerCritere,
  onReinitialiser,
}: RechercheKamiBarreProps) {
  const [saisie, setSaisie] = useState('');

  const actif = Boolean(demande && !demande.tout && demande.criteres.length > 0);
  const phrase = resultat ? reponse(resultat, false) : '';

  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    const propre = saisie.trim();
    if (!propre) return;
    onSoumettre(propre);
    setSaisie('');
  };

  const cliquerExemple = (texte: string) => {
    onSoumettre(texte);
    setSaisie('');
  };

  if (!ouvert && !actif) {
    return null;
  }

  return (
    <section
      className="recherche-kami-panneau"
      aria-label="Recherche contextuelle avec Kami"
    >
      <div className="recherche-kami-tete">
        <span className="recherche-kami-titre">Demander à Kami</span>
        <div className="recherche-kami-actions-tete">
          {actif && (
            <button
              type="button"
              className="recherche-kami-reset"
              onClick={onReinitialiser}
            >
              Toutes les offres
            </button>
          )}
          <button
            type="button"
            className="recherche-kami-fermer"
            onClick={() => onBasculer(false)}
            aria-label="Fermer la recherche Kami"
          >
            Fermer
          </button>
        </div>
      </div>

      <form className="recherche-kami-form" onSubmit={envoyer}>
        <label className="sr-only" htmlFor="recherche-kami-input">
          Décris ce que tu cherches en français naturel
        </label>
        <input
          id="recherche-kami-input"
          type="search"
          value={saisie}
          onChange={e => setSaisie(e.target.value)}
          placeholder={
            actif
              ? 'Affiner : « Et en Suisse ? », « plutôt en CDI », « sans 3D »…'
              : 'Ex. « jeu vidéo et manga », « layout à Paris », « Harmony à distance »…'
          }
        />
        <button type="submit" className="recherche-kami-envoyer" disabled={!saisie.trim()}>
          Chercher
        </button>
      </form>

      {!actif && (
        <div className="recherche-kami-exemples" role="group" aria-label="Exemples de demandes">
          {EXEMPLES_KAMI.map(ex => (
            <button
              key={ex}
              type="button"
              className="recherche-kami-exemple"
              onClick={() => cliquerExemple(ex)}
            >
              «&nbsp;{ex}&nbsp;»
            </button>
          ))}
        </div>
      )}

      {demande && demande.criteres.length > 0 && (
        <div className="recherche-kami-criteres" role="list" aria-label="Critères actifs">
          {demande.criteres.map((c: Critere) => (
            <span key={c.cle} role="listitem" className={`recherche-kami-chip${c.negatif ? ' est-negatif' : ''}`}>
              <span>{c.negatif ? `sans ${c.libelle}` : c.libelle}</span>
              <button
                type="button"
                aria-label={`Retirer le critère ${c.libelle}`}
                onClick={() => onRetirerCritere(c.cle)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {phrase && (
        <p className="recherche-kami-reponse" role="status" aria-live="polite">
          {phrase}
          {resultat && resultat.complets.length === 0 && resultat.proches.length > 0 && (
            <span className="recherche-kami-proches-note">
              {' '}
              Critères manquants indiqués sur chaque piste approchante.
            </span>
          )}
        </p>
      )}
    </section>
  );
}
