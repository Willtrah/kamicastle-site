import { useEffect, useState } from 'react';
import './signature-kami.css';

export interface SignatureKamiProps {
  poseCle: boolean;
  animation?: boolean;
  className?: string;
}

const DUREE = 2000;

/**
 * Signature en papier articulé, distincte de l'astrolabe et des scènes fonctionnelles.
 * L'animation se joue une fois par jour local, sans bloquer aucun contrôle. Un geste
 * quelconque la termine : le SVG n'ajoute donc ni faux bouton ni arrêt de tabulation.
 * Le ref de réservation survit au double montage des effets de React StrictMode.
 */
export function SignatureKami({ poseCle, animation = true, className = '' }: SignatureKamiProps) {
  const [joue, setJoue] = useState(animation);

  useEffect(() => {
    if (!animation) {
      setJoue(false);
      return;
    }
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches || document.hidden) {
      setJoue(false);
      return;
    }

    setJoue(true);
    let minuterie = window.setTimeout(() => setJoue(false), DUREE);
    // Rejoue périodiquement la marionnette en papier découpé 24 poses pour qu'elle reste vivante
    const boucle = window.setInterval(() => {
      if (!document.hidden && !media.matches) {
        setJoue(true);
        window.clearTimeout(minuterie);
        minuterie = window.setTimeout(() => setJoue(false), DUREE);
      }
    }, 6800);

    const preference = () => { if (media.matches) setJoue(false); };
    const visibilite = () => { if (document.hidden) setJoue(false); };
    document.addEventListener('visibilitychange', visibilite);
    media.addEventListener('change', preference);
    return () => {
      window.clearTimeout(minuterie);
      window.clearInterval(boucle);
      document.removeEventListener('visibilitychange', visibilite);
      media.removeEventListener('change', preference);
    };
  }, [animation]);

  return (
    <span
      className={`signature-kami ${poseCle ? 'signature-kami--cle' : 'signature-kami--attente'}${joue ? ' signature-kami--joue' : ''} ${className}`}
      onPointerEnter={() => { if (animation) setJoue(true); }}
    >
      <svg viewBox="0 0 316 112" role="img" aria-label="Kami" focusable="false">
        <defs>
          {/* Grain artisanal Washi japonais */}
          <filter id="kami-washi-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise" />
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.14 0" in="noise" result="grain" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
        </defs>

        {/* Les articulations sont en coordonnées de viewBox : pièces échangeables. */}
        <g className="signature-kami__lettre signature-kami__k">
          <path className="signature-kami__papier" d="M14 19 29 17 31 94 15 96Z" />
          <g className="signature-kami__bras-pose">
            <g className="signature-kami__bras">
              <path className="signature-kami__accent" d="M23 52 65 19 76 30 34 65Z" />
              <path className="signature-kami__pli" d="m32 56 32-25" />
            </g>
          </g>
          <path className="signature-kami__papier" d="m25 51 54 39-11 12-47-38Z" />
          <circle className="signature-kami__attache" cx="27" cy="58" r="3.1" />
          <path className="signature-kami__fente" d="m25.5 57 3 2" />
        </g>
        <g className="signature-kami__lettre signature-kami__a">
          <path className="signature-kami__papier" fillRule="evenodd" d="M113 42Q96 42 90 55Q84 67 90 82Q96 96 112 95Q124 95 131 86L132 94 146 92 144 43 130 44 130 50Q123 42 113 42ZM114 55Q104 55 102 64Q99 76 107 81Q115 87 124 79Q131 71 126 61Q123 55 114 55Z" />
          <circle className="signature-kami__attache" cx="137" cy="50" r="2.5" />
        </g>
        <g className="signature-kami__lettre signature-kami__m">
          <path className="signature-kami__papier" d="m162 44 14-1 1 6q7-8 17-8 13 0 18 10 9-11 21-10 18 0 19 23l1 29-15 1-1-29q0-11-8-11-11 0-11 12l1 27-15 1-1-30q0-10-8-10-9 0-13 10l1 29-15 1Z" />
          <path className="signature-kami__pli" d="m208 63 1 22" />
          <circle className="signature-kami__attache" cx="171" cy="50" r="2.5" />
        </g>
        <g className="signature-kami__i-pose">
          <g className="signature-kami__lettre signature-kami__i">
            <path className="signature-kami__papier" d="m269 44 15-2 2 51-15 1Z" />
            <path className="signature-kami__accent" d="m269 17 16 1-1 15-16-1Z" />
            <circle className="signature-kami__attache" cx="277" cy="50" r="2.5" />
          </g>
        </g>

        {/* L'Hirondelle d'Origami de Claude, Astra & Joanna */}
        <g className="signature-kami__hirondelle" aria-hidden="true">
          <polygon className="signature-kami__origami-aile" points="296,16 308,6 303,24" />
          <polygon className="signature-kami__origami-corps" points="296,16 303,24 294,30 290,22" />
          <polygon className="signature-kami__origami-aile-ombre" points="290,22 281,14 294,30" />
          <polygon className="signature-kami__origami-queue" points="294,30 287,39 292,34 296,40" />
          <path className="signature-kami__pli" d="m296 16-2 14" />
        </g>
      </svg>
    </span>
  );
}
