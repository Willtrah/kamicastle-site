import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  PASSAGES_CHATEAU,
  ecrireModePassagesChateau,
  lireModePassagesChateau,
  marquerPieceTraversee,
  type ModePassagesChateau,
  type PlanPassageResolu,
  type PorteChateauId,
} from '../../../shared/renaissance/passages-chateau';
import './passage-chateau.css';

export interface RequetePassageChateau {
  requeteId: number;
  cible: PorteChateauId;
  plan: PlanPassageResolu;
}

const ORDRE_PORTES: readonly PorteChateauId[] = [
  'chambre',
  'atelier',
  'vigie',
  'mur',
  'observatoire',
];

const LIBELLES_COURTS: Readonly<Record<PorteChateauId, string>> = {
  chambre: 'Chambre',
  atelier: 'Atelier',
  vigie: 'Vigie',
  mur: 'Mur',
  observatoire: 'Observatoire',
};

const CYCLE_MODES: readonly ModePassagesChateau[] = ['auto', 'complet', 'court', 'direct'];

const LIBELLE_MODE: Readonly<Record<ModePassagesChateau, string>> = {
  auto: '⚡ Auto (court au retour)',
  complet: '🎬 Toujours complet',
  court: '⚡ Toujours court',
  direct: '⇥ Sans cinématique',
};

/**
 * Portail de Traversée Cinématographique du Château de papier (Acte II · Carbon High).
 *
 * - Se superpose à la pièce interactive déjà montée en arrière-plan : la fin du plan
 *   ouvre un iris optique dans la lumière du seuil, révélant l'interface sans écran noir ni coupure.
 * - Gère l'interruption immédiate (« Passer » ou Échap), le changement de destination en plein vol,
 *   le repli optique washi instantané si la vidéo échoue ou tarde (> 700 ms), et le réglage de sobriété.
 */
export function PassageChateauOverlay({
  passage,
  onTerminer,
  onChangerDestination,
  onRejouerComplet,
}: {
  passage: RequetePassageChateau;
  onTerminer: (requeteId: number, cible: PorteChateauId) => void;
  onChangerDestination?: (nouvelleCible: PorteChateauId) => void;
  onRejouerComplet?: (cible: PorteChateauId) => void;
}) {
  const { requeteId, cible, plan } = passage;
  const { spec } = plan;
  const videoRef = useRef<HTMLVideoElement>(null);
  const termineRef = useRef(false);

  const [enDissolution, setEnDissolution] = useState(false);
  const [videoPrete, setVideoPrete] = useState(false);
  const [repliOptique, setRepliOptique] = useState(false);
  const [modePref, setModePref] = useState<ModePassagesChateau>(() => lireModePassagesChateau());

  const baseUrl = import.meta.env.BASE_URL || '/';
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const videoSrc = `${prefix}${spec.video}`;
  const posterSrc = `${prefix}${spec.poster}`;

  const conclure = useCallback(() => {
    if (termineRef.current) return;
    termineRef.current = true;
    marquerPieceTraversee(cible);
    onTerminer(requeteId, cible);
  }, [cible, onTerminer, requeteId]);

  // Réinitialisation propre à chaque nouvelle requête de passage
  useEffect(() => {
    termineRef.current = false;
    setEnDissolution(false);
    setVideoPrete(false);
    setRepliOptique(false);
    marquerPieceTraversee(cible);
  }, [cible, requeteId]);

  // Chronométrie principale du passage + fenêtre de dissolution optique vers l'interface réelle
  useEffect(() => {
    const dureeEffective = repliOptique ? Math.min(plan.dureeMs, 900) : plan.dureeMs;
    const debutDissolution = Math.max(180, dureeEffective - spec.dissolveMs);

    const timerDissolution = window.setTimeout(() => {
      setEnDissolution(true);
    }, debutDissolution);

    const timerFin = window.setTimeout(() => {
      conclure();
    }, dureeEffective);

    return () => {
      window.clearTimeout(timerDissolution);
      window.clearTimeout(timerFin);
    };
  }, [conclure, plan.dureeMs, repliOptique, requeteId, spec.dissolveMs]);

  // Touche Échap pour passer immédiatement la transition
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        conclure();
      }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [conclure]);

  // Démarrage vidéo (avec saut à repeatStartSec en visite répétée)
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || repliOptique) return;

    const demarrer = () => {
      try {
        if (plan.startSec > 0 && Number.isFinite(vid.duration) && vid.duration > plan.startSec + 0.3) {
          vid.currentTime = plan.startSec;
        }
      } catch {
        /* certains navigateurs ignorent currentTime avant buffer complet */
      }
      const promesse = vid.play?.();
      if (promesse && typeof promesse.catch === 'function') {
        promesse.catch(() => {
          setRepliOptique(true);
        });
      }
    };

    if (vid.readyState >= 1) {
      demarrer();
    } else {
      vid.addEventListener('loadedmetadata', demarrer, { once: true });
    }
    return () => {
      vid.removeEventListener('loadedmetadata', demarrer);
    };
  }, [plan.startSec, repliOptique, requeteId]);

  const basculerMode = () => {
    const idx = CYCLE_MODES.indexOf(modePref);
    const suivant: ModePassagesChateau = CYCLE_MODES[(idx + 1) % CYCLE_MODES.length] ?? 'auto';
    ecrireModePassagesChateau(suivant);
    setModePref(suivant);
    if (suivant === 'direct') {
      conclure();
    }
  };

  const styleVars = {
    '--pco-accent': spec.accentHex,
    '--pco-halo': spec.haloRgba,
    '--pco-duree': `${plan.dureeMs}ms`,
    '--pco-dissolve': `${spec.dissolveMs}ms`,
    background: spec.fondSeuil,
  } as CSSProperties;

  return (
    <div
      className={`passage-chateau-overlay${enDissolution ? ' est-dissolution' : ''}${
        repliOptique ? ' est-repli-optique' : ''
      }`}
      style={styleVars}
      role="dialog"
      aria-modal="false"
      aria-label={`Entrée dans ${spec.nom}`}
      data-testid="passage-chateau-overlay"
      data-cible={cible}
      data-variante={plan.variante}
    >
      {/* Affiche instantanée + seuil architectural en papier washi (zéro écran noir dès 0 ms) */}
      <div
        className="pco-poster-calque"
        style={{ backgroundImage: `url("${posterSrc}")` }}
        aria-hidden="true"
      />

      {!repliOptique && (
        <video
          ref={videoRef}
          className={`pco-video${videoPrete ? ' est-prete' : ''}`}
          src={videoSrc}
          poster={posterSrc}
          muted
          playsInline
          autoPlay
          preload="auto"
          onPlaying={() => setVideoPrete(true)}
          onTimeUpdate={() => {
            if (!videoPrete) setVideoPrete(true);
          }}
          onError={() => setRepliOptique(true)}
          onEnded={() => setEnDissolution(true)}
        />
      )}

      {/* Arche en papier origami découpé qui s'écarte optiquement pour laisser place à la pièce */}
      <svg
        className="pco-arche-origami"
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`pco-seuil-${cible}`} cx="50%" cy="50%" r="52%">
            <stop offset="0%" stopColor={spec.accentHex} stopOpacity="0.34" />
            <stop offset="55%" stopColor={spec.accentHex} stopOpacity="0.08" />
            <stop offset="100%" stopColor="#090810" stopOpacity="0.72" />
          </radialGradient>
        </defs>
        <rect width="960" height="540" fill={`url(#pco-seuil-${cible})`} />
        <path
          className="pco-arche-trait"
          d="M 270 540 L 270 210 A 210 175 0 0 1 690 210 L 690 540"
          fill="none"
          stroke={spec.accentHex}
          strokeOpacity="0.45"
          strokeWidth="2.2"
        />
        <path
          className="pco-arche-trait-interne"
          d="M 326 540 L 326 232 A 154 132 0 0 1 634 232 L 634 540"
          fill="none"
          stroke="#fff6e6"
          strokeOpacity="0.32"
          strokeWidth="1.3"
        />
      </svg>

      {/* Cartouche cinématographique & commandes immédiates */}
      <div className="pco-hud-haut">
        <div className="pco-identite">
          <span className="pco-icone" aria-hidden="true">
            {spec.icone}
          </span>
          <div className="pco-titres">
            <span className="pco-kicker">
              {spec.kicker} ·{' '}
              <em>
                {plan.variante === 'court'
                  ? 'Passage court (retour)'
                  : 'Traversée 24 ips'}
              </em>
            </span>
            <strong className="pco-nom">{spec.nom}</strong>
            <span className="pco-soustitre">{spec.sousTitre}</span>
          </div>
        </div>

        <div className="pco-commandes">
          {plan.variante === 'court' && onRejouerComplet && (
            <button
              type="button"
              className="pco-btn-secondaire"
              onClick={() => onRejouerComplet(cible)}
              title="Revoir la cinématique complète depuis la table lumineuse"
            >
              🎬 Entrée complète
            </button>
          )}
          <button
            type="button"
            className="pco-btn-secondaire"
            onClick={basculerMode}
            title="Régler la durée ou désactiver les transitions cinématographiques du Château"
            data-testid="passage-mode-btn"
          >
            {LIBELLE_MODE[modePref]}
          </button>
          <button
            type="button"
            className="pco-btn-passer"
            onClick={conclure}
            data-testid="passage-passer"
          >
            Passer <span aria-hidden="true">⇥</span>
          </button>
        </div>
      </div>

      {/* Bifurcation immédiate vers une autre porte en cours de traversée */}
      {onChangerDestination && (
        <nav className="pco-hud-portes" aria-label="Changer de pièce en cours de passage">
          {ORDRE_PORTES.map(id => {
            const p = PASSAGES_CHATEAU[id];
            const actif = id === cible;
            return (
              <button
                key={id}
                type="button"
                className={`pco-pilule-porte${actif ? ' est-active' : ''}`}
                aria-current={actif ? 'true' : undefined}
                onClick={() => {
                  if (!actif) onChangerDestination(id);
                }}
              >
                <span aria-hidden="true">{p.icone}</span>
                <span>{LIBELLES_COURTS[id]}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Ruban de progression 24 ips */}
      <div className="pco-progression" aria-hidden="true">
        <span key={requeteId} className="pco-progression-barre" />
      </div>
    </div>
  );
}
