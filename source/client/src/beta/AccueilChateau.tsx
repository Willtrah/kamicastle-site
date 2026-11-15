import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { OffreAnalysee, Statut } from '../../../shared/types';
import { ordrePublication } from '../ordre-publication';
import { Ed } from '../studio/Studio';
import { ChateauPapier } from './ChateauPapier';
import type { Gelatine, Porte, PorteId } from './chateau3d/types';
import './accueil-chateau.css';

// En attendant la vraie scène 3D (chateau3d/Chateau3D), le château Nuit tourne en suites d'images, même contrat.
const ChateauOrbite = lazy(() => import('./ChateauOrbite'));

export const PORTES: Porte[] = [
  { id: 'vigie', nom: 'La vigie', detail: 'Offres, salaires et contacts' },
  { id: 'atelier', nom: 'L’atelier', detail: 'Table lumineuse, Pose clé, sablier' },
  { id: 'mur', nom: 'Le mur', detail: 'Les œuvres, en projection' },
  { id: 'observatoire', nom: 'L’observatoire', detail: 'Planète, astrolabe et scènes' },
  { id: 'chambre', nom: 'La chambre', detail: 'Ta pièce privée, sous clé' },
  { id: 'pont', nom: 'Le pont-levis', detail: 'Retour à la version originale' },
];

const DESTINATIONS: Partial<Record<PorteId, string>> = {
  vigie: 'offres',
  atelier: 'atelier/table',
  mur: 'atelier',
  chambre: 'chambre',
};

export interface ChiffresDuJour {
  /** Offres de la sélection en cours (mêmes que « Opportunités » dans l'Original). */
  offres: number;
  correspondances: number;
  seuil: number;
  meilleur: number;
  derniereVeille: string | null;
}

export interface AccueilChateauProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  titre?: string;
  chiffres: ChiffresDuJour;
  /** Ligne d'état de la veille (composant existant). */
  veille: ReactNode;
  /** Recherche et villes rapides (contrôles existants de l'accueil). */
  recherche: ReactNode;
  offres: readonly OffreAnalysee[];
  statuts: Record<string, Statut>;
  onCorrespondances(): void;
  gelatine: Gelatine;
  pause: boolean;
  /** Scènes interactives existantes, ou null quand la présentation ne les montre pas. */
  scenes: ReactNode;
  onVersionOriginale(): void;
}

function useMouvementReduit() {
  const requete = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const [reduit, setReduit] = useState(() => requete?.matches ?? false);
  useEffect(() => {
    if (!requete) return;
    const suivre = () => setReduit(requete.matches);
    requete.addEventListener('change', suivre);
    return () => requete.removeEventListener('change', suivre);
  }, [requete?.media]);
  return reduit;
}

const nettoyer = (s: string) => s.replace(/^\[EXEMPLE\]\s*/, '').replace(/\s*\(fictif\)\s*$/, '');
const lieuDe = (o: OffreAnalysee) => [o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ') || 'Lieu non précisé';

/** Les meilleures offres du moment : score décroissant, puis les plus récentes ; les offres écartées sortent. */
export function aRegarderEnPremier(offres: readonly OffreAnalysee[], statuts: Record<string, Statut>, n = 5) {
  return offres
    .filter(o => o.origine !== 'exemple' && statuts[o.id] !== 'ecartee')
    .slice()
    .sort((a, b) => b.analyse.score - a.analyse.score || ordrePublication(a, b))
    .slice(0, n);
}

export default function AccueilChateau(props: AccueilChateauProps) {
  const { headingRef, titre, chiffres, veille, recherche, offres, statuts, onCorrespondances, gelatine, pause, scenes, onVersionOriginale } = props;
  const reduit = useMouvementReduit();
  const [active, setActive] = useState<PorteId | null>(null);
  const [indisponible, setIndisponible] = useState(false);
  const [scenesOuvertes, setScenesOuvertes] = useState(false);
  const observatoire = useRef<HTMLDetailsElement>(null);
  const premieres = useMemo(() => aRegarderEnPremier(offres, statuts), [offres, statuts]);

  const signalerIndisponible = useCallback(() => setIndisponible(true), []);
  const ouvrir = useCallback((id: PorteId) => {
    if (id === 'pont') { onVersionOriginale(); return; }
    if (id === 'observatoire') {
      setScenesOuvertes(true);
      requestAnimationFrame(() => {
        const cible = observatoire.current;
        if (!cible) return;
        cible.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' });
        cible.querySelector('summary')?.focus({ preventScroll: true });
      });
      return;
    }
    const route = DESTINATIONS[id];
    if (route) location.hash = route;
  }, [onVersionOriginale, reduit]);

  const svg = <ChateauPapier portes={PORTES} active={active} onActive={setActive} onOuvrir={ouvrir}/>;
  const avec3D = !reduit && !indisponible;

  return (
    <div className="accueil-chateau">
      <div className="ac-grille">
        <section className="ac-feuille" aria-labelledby="ac-titre">
          <div className="ac-perforations" aria-hidden="true"><i/><i/><i/></div>
          <h1 id="ac-titre" tabIndex={-1} ref={headingRef}><Ed k="hero.titre" def={titre??'Opportunités du jour'}/></h1>
          <dl className="ac-chiffres">
            <div><dt>Offres</dt><dd>{chiffres.offres}</dd></div>
            <div><dt>Correspondances ≥&nbsp;{chiffres.seuil}&nbsp;%</dt><dd>{chiffres.correspondances}</dd></div>
            <div><dt>Meilleur score</dt><dd>{chiffres.meilleur}&nbsp;%</dd></div>
            <div><dt>Dernière veille</dt><dd className="ac-date">{chiffres.derniereVeille ?? 'À actualiser'}</dd></div>
          </dl>
          {veille}
          <div className="ac-recherche">{recherche}</div>
          <section className="ac-exposition" aria-labelledby="ac-premieres">
            <h2 id="ac-premieres">À regarder en premier</h2>
            {premieres.length > 0 ? (
              <>
                <div className="ac-colonnes" aria-hidden="true"><span>N°</span><span>Poste</span><span>Studio</span><span>Lieu</span><span>Score</span></div>
                <ol className="ac-lignes">
                  {premieres.map((o, i) => (
                    <li key={o.id}>
                      <a href={`#offre/${encodeURIComponent(o.id)}`}>
                        <span className="ac-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                        <span className="ac-poste">{nettoyer(o.titre)}</span>
                        <span className="ac-studio">{nettoyer(o.entreprise)}</span>
                        <span className="ac-lieu">{lieuDe(o)}</span>
                        <span className="ac-score"><span className="sr-only">score </span>{o.analyse.score}&nbsp;%</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </>
            ) : <p className="ac-vide">Aucune offre chargée pour l’instant.</p>}
            <div className="ac-actions">
              <a className="ac-bouton ac-principal" href="#offres" onClick={onCorrespondances}>Voir les correspondances</a>
              <a className="ac-bouton" href="#offres">Toutes les offres</a>
            </div>
          </section>
        </section>

        <section className="ac-scene" data-gelatine={gelatine} aria-labelledby="ac-chateau">
          <h2 id="ac-chateau" className="ac-annotation">Le château de papier</h2>
          <div className={avec3D ? 'ac-table ac-table-orbite' : 'ac-table'}>
            {avec3D ? (
              <Suspense fallback={svg}>
                <ChateauOrbite portes={PORTES} gelatine={gelatine} pause={pause} active={active}
                  onActive={setActive} onOuvrir={ouvrir} onIndisponible={signalerIndisponible}/>
              </Suspense>
            ) : svg}
          </div>
          <nav className="ac-reglette" aria-label="Portes du château">
            <ul>
              {PORTES.map(porte => (
                <li key={porte.id}>
                  <button type="button" className={active === porte.id ? 'est-active' : undefined} data-porte={porte.id}
                    onClick={() => ouvrir(porte.id)}
                    onPointerEnter={() => setActive(porte.id)} onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(porte.id)} onBlur={() => setActive(null)}>
                    <strong>{porte.nom}</strong>
                    <span>{porte.detail}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </div>

      <details id="observatoire" ref={observatoire} className="ac-observatoire" open={scenesOuvertes}
        onToggle={event => setScenesOuvertes(event.currentTarget.open)}>
        <summary>Scènes interactives de l’observatoire</summary>
        {scenesOuvertes && (scenes ?? <p className="ac-vide">Les scènes se montrent en présentation immersive, hors dimension Bureau. Change d’ambiance pour les retrouver.</p>)}
      </details>
    </div>
  );
}
