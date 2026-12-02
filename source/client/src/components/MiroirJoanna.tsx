import { useEffect, useRef, useState } from 'react';
import './miroir-joanna.css';

export interface MiroirJoannaProps {
  ambiance: string;
  onAmbiance?: (ambiance: any) => void;
}

export function MiroirJoanna({ ambiance, onAmbiance }: MiroirJoannaProps) {
  const [ouvert, setOuvert] = useState(false);
  const conteneurRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);

  // Fermeture à l'appui sur Échap ou au clic extérieur
  useEffect(() => {
    if (!ouvert) return;
    const gererTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOuvert(false);
        boutonRef.current?.focus();
      }
    };
    const gererClicExterieur = (e: MouseEvent) => {
      if (conteneurRef.current && !conteneurRef.current.contains(e.target as Node)) {
        setOuvert(false);
      }
    };
    document.addEventListener('keydown', gererTouche);
    document.addEventListener('mousedown', gererClicExterieur);
    return () => {
      document.removeEventListener('keydown', gererTouche);
      document.removeEventListener('mousedown', gererClicExterieur);
    };
  }, [ouvert]);

  const dimensionLabel =
    ambiance === 'glace'
      ? 'Dimension de Glace'
      : ambiance === 'sakura'
        ? 'Sanctuaire Sakura'
        : ambiance === 'nexus'
          ? 'Dimension Nexus'
          : ambiance === 'bureau'
            ? 'Atelier Bureau'
            : 'Nuit & Atelier Cut-out';

  return (
    <div className="miroir-joanna-wrap" ref={conteneurRef}>
      <button
        ref={boutonRef}
        type="button"
        className={`miroir-joanna-btn${ouvert ? ' est-actif' : ''}`}
        aria-expanded={ouvert}
        aria-haspopup="dialog"
        aria-label={`Miroir des 4 Dimensions de Joanna Albert (${dimensionLabel})`}
        onClick={() => setOuvert(v => !v)}
      >
        <svg className="miroir-joanna-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          {/* Cadre ovale argenté façon camée */}
          <ellipse cx="12" cy="12" rx="9" ry="11" stroke="currentColor" strokeWidth="1.3" />
          <ellipse cx="12" cy="12" rx="7.4" ry="9.4" stroke="currentColor" strokeWidth="0.8" strokeDasharray="1.5 2" opacity="0.6" />
          {/* Silhouette stylisée de Joanna Albert : cheveux mi-longs, yeux vifs et pendentif cœur noir */}
          <path d="M9.5 8.5C9.5 6.5 10.6 5 12 5s2.5 1.5 2.5 3.5c0 1.2-.4 2.2-1 2.8v1.2h-3v-1.2c-.6-.6-1-1.6-1-2.8Z" fill="currentColor" opacity="0.85" />
          <path d="M8 10c0 2.5 1.5 4.5 4 4.5s4-2 4-4.5c0-1.2-.5-2.2-1.2-2.8" stroke="currentColor" strokeWidth="0.8" />
          {/* Pendentif cœur noir fétiche */}
          <path d="M12 15.6c-.8-.9-2-.6-2 .4 0 .9 2 2 2 2s2-1.1 2-2c0-1-1.2-1.3-2-.4Z" fill="currentColor" />
          {/* Ornement végétal discret aux bords */}
          <path d="M4 12c1.5-1 2-3 1.5-4.5M20 12c-1.5-1-2-3-1.5-4.5" stroke="currentColor" strokeWidth="0.7" opacity="0.5" />
        </svg>
        <span className="miroir-joanna-pastille" aria-hidden="true" />
      </button>

      {ouvert && (
        <div className="miroir-joanna-popover" role="dialog" aria-label="Miroir des 4 Dimensions · Joanna Albert">
          <div className="miroir-tete">
            <span className="miroir-kicker">Miroir de Transmutation</span>
            <h3 className="miroir-titre">Joanna Albert</h3>
            <p className="miroir-sub">Animatrice 2D Cut-out · Layout Posing · Vidéo Mapping</p>
          </div>

          <div className="miroir-dimensions">
            <div className={`miroir-dim-card${ambiance !== 'nexus' && ambiance !== 'glace' && ambiance !== 'sakura' ? ' est-courante' : ''}`}>
              <div className="miroir-dim-tete">
                <span className="miroir-dim-badge">Original</span>
                <strong>L’Atelier Cut-out</strong>
              </div>
              <p>Silhouette fidèle, traits d’animation Harmony, encrage artisanal et poses clés Wakfu &amp; Tyler Cross.</p>
            </div>

            <div className="miroir-dim-card">
              <div className="miroir-dim-tete">
                <span className="miroir-dim-badge">Genesis</span>
                <strong>L’Exploratrice 3D</strong>
              </div>
              <p>Protagoniste 3D du Château explorable, marche procédurale et regards vers les allures d’émeraude.</p>
            </div>

            <div className="miroir-dim-card">
              <div className="miroir-dim-tete">
                <span className="miroir-dim-badge">Paper</span>
                <strong>Le Pantin Washi</strong>
              </div>
              <p>Pantin articulé découpé à la main, attaches parisiennes, vol de l’hirondelle et rythme 12&nbsp;ips.</p>
            </div>

            <div className={`miroir-dim-card${ambiance === 'nexus' ? ' est-courante' : ''}`}>
              <div className="miroir-dim-tete">
                <span className="miroir-dim-badge">Nexus</span>
                <strong>L’Avatar Quantique</strong>
              </div>
              <p>Éther, résonance de cristal, constellations et géométrie sacrée des 833 opportunités.</p>
            </div>
          </div>

          <div className="miroir-credits">
            <span className="miroir-credits-label">Productions au générique</span>
            <p className="miroir-credits-liste">Wakfu · Tyler Cross · Bestiale · La Quête d’Ewilan · Putain de Chat</p>
          </div>

          <div className="miroir-actions">
            <a className="btn miroir-btn-lien" href="#profil" onClick={() => setOuvert(false)}>Voir le profil complet ↗</a>
            <a className="btn miroir-btn-lien" href="#atelier/table" onClick={() => setOuvert(false)}>Table lumineuse ✎</a>
          </div>
        </div>
      )}
    </div>
  );
}
