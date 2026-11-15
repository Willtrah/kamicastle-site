import { useState } from 'react';
import './villes-france.css';

export interface VilleFrance {
  ville: string;
  cle: string;
  nombre: number;
}

/** Navigation de ville : de vrais liens partageables, et des compteurs issus de la collecte, jamais de chiffres d'exemple. */
export function VillesFrance({ villes, sansVille, selection }: {
  villes: VilleFrance[];
  sansVille: number;
  selection: string | null;
}) {
  const [toutesVisibles, setToutesVisibles] = useState(false);
  const selectionCourante = villes.find(v => v.cle === selection);
  const principales = villes.slice(0, 6);
  const visibles = toutesVisibles ? villes : selectionCourante && !principales.includes(selectionCourante)
    ? [...principales, selectionCourante]
    : principales;
  return (
    <section className="villes-france-panel" aria-labelledby="villes-france-titre">
      <div className="villes-france-entete">
        <span className="villes-france-picto" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 10c0 5.25-8 12-8 12S4 15.25 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>
          </svg>
        </span>
        <div className="villes-france-titres">
          <h2 id="villes-france-titre">Villes en France</h2>
          <p>Offres créatives par ville</p>
        </div>
        {villes.length > 6 && <button type="button" className="villes-france-voir-toutes" onClick={() => setToutesVisibles(v => !v)} aria-expanded={toutesVisibles}>
          {toutesVisibles ? 'Réduire' : 'Voir toutes'} <span aria-hidden="true">{toutesVisibles ? '↑' : '→'}</span>
        </button>}
      </div>
      {visibles.length > 0 ? (
        <div className="villes-france-liste" aria-label="Choisir une ville française">
          {visibles.map(v => {
            const actif = v.cle === selection;
            return (
              <a key={v.cle} className={`villes-france-ville${actif ? ' est-active' : ''}`}
                href={`#offres/france/${encodeURIComponent(v.ville)}`}
                aria-current={actif ? 'page' : undefined}
                aria-label={`${v.ville}, ${v.nombre} ${v.nombre > 1 ? 'offres' : 'offre'} — voir les annonces`}>
                <svg className="villes-france-ville-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 10c0 5.25-8 12-8 12S4 15.25 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>
                </svg>
                <span className="villes-france-nom">{v.ville}</span>
                <strong className="villes-france-nombre">{v.nombre.toLocaleString('fr-FR')}</strong>
              </a>
            );
          })}
        </div>
      ) : <p className="villes-france-vide">Aucune ville précisée dans les offres françaises actuelles.</p>}
      {sansVille > 0 && <p className="villes-france-inconnues">
        <a href="#offres/france/sans-ville" aria-current={selection === '__sans_ville__' ? 'page' : undefined}>
          {sansVille.toLocaleString('fr-FR')} {sansVille > 1 ? 'offres en France sans ville précisée' : 'offre en France sans ville précisée'} <span aria-hidden="true">↗</span>
        </a>
      </p>}
      {selection && <a className="villes-france-retour" href="#offres/france">Toutes les offres françaises</a>}
    </section>
  );
}
