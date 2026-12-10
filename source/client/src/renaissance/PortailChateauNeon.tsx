import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  aDejaTraversePiece,
  ecrireModePassagesChateau,
  lireModePassagesChateau,
  prechargerPassageChateau,
  type ModePassagesChateau,
  type PorteChateauId,
} from '../../../shared/renaissance/passages-chateau';
import './portail-chateau.css';

export type { PorteChateauId };

interface PorteChateau {
  id: PorteChateauId;
  nom: string;
  sousTitre: string;
  href: string;
  x: number;
  y: number;
}

const PORTES_CHATEAU: readonly PorteChateau[] = [
  { id: 'vigie', nom: 'La Vigie', sousTitre: 'Toutes les offres', href: '#offres', x: 43.2, y: 57.5 },
  { id: 'observatoire', nom: 'L’Observatoire', sousTitre: 'Univers & scènes', href: '#univers-atelier', x: 49.9, y: 57.5 },
  { id: 'chambre', nom: 'La Chambre', sousTitre: 'Espace privé', href: '#chambre', x: 56.5, y: 57.5 },
  { id: 'atelier', nom: 'L’Atelier', sousTitre: 'Table lumineuse 24 ips', href: '#atelier/table', x: 42.3, y: 74.4 },
  { id: 'mur', nom: 'Le Mur', sousTitre: 'Projection & œuvres', href: '#atelier', x: 57.9, y: 74.3 },
];

const NB_VUES = 72;
const NB_DEPLIAGE = 34;
const CADENCE_MS = 1000 / 12;
const CLE_DEPLIE = 'kami-neon-chateau-deplie-v1';

const baseUrl = `${import.meta.env.BASE_URL}media/beta/chateau-nuit/`;
const nomImage = (i: number) => `${String(i).padStart(2, '0')}.webp`;

function chargerImage(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => ok(img);
    img.onerror = () => ko(new Error(url));
    img.src = url;
  });
}

function dejaDeplieSession(): boolean {
  try {
    return sessionStorage.getItem(CLE_DEPLIE) === '1';
  } catch {
    return false;
  }
}

function marquerDeplieSession() {
  try {
    sessionStorage.setItem(CLE_DEPLIE, '1');
  } catch {
    /* mémoire seule */
  }
}

/**
 * Portail Château de Papier 360° sur table lumineuse (héritage KAMI BÊTA · Claude Fable 5.2, unifié par Neon).
 * - Dépliage d’entrée à 12 ips (« sur deux »), passable d’un clic et jamais imposé en boucle.
 * - Orbite interactive 360° (72 vues WebP) au glisser ou aux flèches, avec 5 portes cliquables en vue de face.
 * - Zéro blocage : si les médias ne répondent pas ou en mouvement réduit, affichage immédiat de la vue de face.
 */
export function PortailChateauNeon({
  pause = false,
  nbOffres,
  nbPosesCles,
  onOuvrirPorte,
  onReplier,
}: {
  pause?: boolean;
  nbOffres: number;
  nbPosesCles: number;
  onOuvrirPorte?: (id: PorteChateauId) => void;
  onReplier?: () => void;
}) {
  const toileRef = useRef<HTMLCanvasElement>(null);
  const vuesRef = useRef<(HTMLImageElement | undefined)[]>([]);
  const [vue, setVue] = useState(0);
  const [phaseDepliage, setPhaseDepliage] = useState<number | null>(null);
  const [pret, setPret] = useState(false);
  const [erreurMedia, setErreurMedia] = useState(false);
  const [porteActive, setPorteActive] = useState<PorteChateauId | null>(null);
  const [modePassage, setModePassage] = useState<ModePassagesChateau>(() => lireModePassagesChateau());
  const passerRef = useRef(false);
  const dragRef = useRef<{ x: number; depart: number; aBouge: boolean } | null>(null);

  const reduit =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const peindreImage = useCallback((img: HTMLImageElement | undefined) => {
    const cv = toileRef.current;
    const ctx = cv?.getContext('2d');
    if (!ctx || !img) return;
    ctx.clearRect(0, 0, 960, 540);
    ctx.drawImage(img, 0, 0, 960, 540);
  }, []);

  useEffect(() => {
    let annule = false;
    const jouerDepliage = !pause && !reduit && !dejaDeplieSession();

    (async () => {
      try {
        const face = await chargerImage(`${baseUrl}orbite/${nomImage(0)}`);
        if (annule) return;
        vuesRef.current[0] = face;
        setPret(true);
        peindreImage(face);

        if (jouerDepliage) {
          const seq = await Promise.all(
            Array.from({ length: NB_DEPLIAGE }, (_, i) =>
              chargerImage(`${baseUrl}deplie/${nomImage(i)}`).catch(() => undefined),
            ),
          );
          if (annule) return;
          const valides = seq.filter((x): x is HTMLImageElement => Boolean(x));
          if (valides.length > 8) {
            marquerDeplieSession();
            await new Promise<void>(resolve => {
              let idx = 0;
              setPhaseDepliage(0);
              peindreImage(valides[0]);
              const timer = window.setInterval(() => {
                if (annule || passerRef.current || idx >= valides.length - 1) {
                  window.clearInterval(timer);
                  resolve();
                  return;
                }
                idx++;
                setPhaseDepliage(idx);
                peindreImage(valides[idx]);
              }, CADENCE_MS);
            });
            if (annule) return;
            setPhaseDepliage(null);
            peindreImage(vuesRef.current[0]);
          }
        }

        // Préchargement progressif des 71 autres vues de l'orbite en arrière-plan
        for (let i = 1; i < NB_VUES && !annule; i++) {
          vuesRef.current[i] = await chargerImage(`${baseUrl}orbite/${nomImage(i)}`).catch(() => undefined);
        }
      } catch {
        if (!annule) setErreurMedia(true);
      }
    })();

    return () => {
      annule = true;
    };
  }, [pause, reduit, peindreImage]);

  useEffect(() => {
    if (!pret || phaseDepliage !== null) return;
    const exacte = vuesRef.current[vue];
    if (exacte) {
      peindreImage(exacte);
      return;
    }
    // Trouver la vue chargée la plus proche
    for (let d = 1; d < NB_VUES / 2; d++) {
      const a = vuesRef.current[(vue + d) % NB_VUES];
      if (a) {
        peindreImage(a);
        return;
      }
      const b = vuesRef.current[(vue - d + NB_VUES) % NB_VUES];
      if (b) {
        peindreImage(b);
        return;
      }
    }
  }, [vue, pret, phaseDepliage, peindreImage]);

  const surPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (phaseDepliage !== null) {
      passerRef.current = true;
      return;
    }
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { x: e.clientX, depart: vue, aBouge: false };
  };

  const surPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = dragRef.current;
    if (g) {
      const dx = e.clientX - g.x;
      if (Math.abs(dx) > 5) g.aBouge = true;
      const delta = Math.round(dx / 7);
      setVue(((g.depart - delta) % NB_VUES + NB_VUES) % NB_VUES);
      return;
    }
    if (e.pointerType === 'touch' || reduit || pause) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    e.currentTarget.style.setProperty('--tilt-x', `${(-ny * 4.5).toFixed(2)}deg`);
    e.currentTarget.style.setProperty('--tilt-y', `${(nx * 5.5).toFixed(2)}deg`);
    e.currentTarget.style.setProperty('--gx', `${((nx + 0.5) * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty('--gy', `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const surPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--tilt-x', '0deg');
    e.currentTarget.style.setProperty('--tilt-y', '0deg');
  };

  const surPointerUp = () => {
    dragRef.current = null;
  };

  const surClavier = (e: KeyboardEvent<HTMLDivElement>) => {
    if (phaseDepliage !== null) {
      passerRef.current = true;
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setVue(v => (v + 1) % NB_VUES);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setVue(v => (v - 1 + NB_VUES) % NB_VUES);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setVue(0);
    }
  };

  const ouvrir = (porte: PorteChateau) => {
    if (onOuvrirPorte) {
      onOuvrirPorte(porte.id);
      return;
    }
    if (porte.href.startsWith('#')) {
      location.hash = porte.href;
    }
  };

  const activerSurvolPorte = (id: PorteChateauId) => {
    setPorteActive(id);
    prechargerPassageChateau(id, import.meta.env.BASE_URL);
  };

  const cyclerModePassage = () => {
    const ordre: readonly ModePassagesChateau[] = ['auto', 'complet', 'court', 'direct'];
    const suivant: ModePassagesChateau = ordre[(ordre.indexOf(modePassage) + 1) % ordre.length] ?? 'auto';
    ecrireModePassagesChateau(suivant);
    setModePassage(suivant);
  };

  const libelleModePassage =
    modePassage === 'auto'
      ? '🎬 Passages auto'
      : modePassage === 'complet'
        ? '🎬 Entrées longues'
        : modePassage === 'court'
          ? '⚡ Passages courts'
          : '⇥ Accès direct';

  const deFace = phaseDepliage === null && (vue <= 2 || vue >= NB_VUES - 2);
  const angleDeg = Math.round((vue / NB_VUES) * 360);

  return (
    <section className="portail-chateau-neon" aria-label="Château de papier sur table lumineuse 360°">
      <div className="pcn-entete">
        <div className="pcn-hud">
          <span className="pcn-point" aria-hidden="true" />
          <span className="pcn-code">
            {phaseDepliage !== null
              ? `DÉPLIAGE ${String(phaseDepliage + 1).padStart(2, '0')}/${NB_DEPLIAGE} · 12 IPS`
              : `VUE ${String(vue).padStart(2, '0')}/${NB_VUES} · ${angleDeg}°`}
          </span>
          <span className="pcn-sep" aria-hidden="true">·</span>
          <span className="pcn-stats">
            {nbOffres} offres · {nbPosesCles} poses clés
          </span>
        </div>
        <div className="pcn-actions-tete">
          <button
            type="button"
            className="pcn-mini-btn"
            onClick={cyclerModePassage}
            title="Régler les transitions cinématographiques lors de l’ouverture d’une porte"
          >
            {libelleModePassage}
          </button>
          {!deFace && phaseDepliage === null && (
            <button type="button" className="pcn-mini-btn" onClick={() => setVue(0)}>
              Recentrer face
            </button>
          )}
          {onReplier && (
            <button type="button" className="pcn-mini-btn" onClick={onReplier}>
              Replier
            </button>
          )}
        </div>
      </div>

      <div
        className={`pcn-cadre${dragRef.current ? ' est-glisse' : ''}`}
        tabIndex={0}
        role="application"
        aria-label="Château pop-up de Kami en 72 vues. Glissez ou utilisez les flèches gauche et droite pour tourner autour."
        onPointerDown={surPointerDown}
        onPointerMove={surPointerMove}
        onPointerLeave={surPointerLeave}
        onPointerUp={surPointerUp}
        onPointerCancel={surPointerUp}
        onKeyDown={surClavier}
      >
        {erreurMedia ? (
          <div className="pcn-repli">
            <p className="pcn-repli-titre">Le Château sur Table lumineuse</p>
            <p>Choisissez une porte ci-dessous pour entrer directement dans l’atelier.</p>
          </div>
        ) : (
          <canvas ref={toileRef} width={960} height={540} className="pcn-toile" />
        )}

        {/* Reflet spéculaire supérieur style verre optique */}
        <span className="pcn-biseau" aria-hidden="true" />

        {/* Les 5 portes cliquables calées sur la vue de face */}
        {deFace && !erreurMedia && (
          <div className="pcn-portes-calque">
            {PORTES_CHATEAU.map(p => (
              <button
                key={p.id}
                type="button"
                className={`pcn-porte-hotspot${porteActive === p.id ? ' est-active' : ''}`}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                aria-label={`${p.nom} — ${p.sousTitre}`}
                onPointerEnter={() => activerSurvolPorte(p.id)}
                onPointerLeave={() => setPorteActive(null)}
                onFocus={() => activerSurvolPorte(p.id)}
                onBlur={() => setPorteActive(null)}
                onClick={() => ouvrir(p)}
              >
                <span className="pcn-porte-bulle">
                  <strong>{p.nom}</strong>
                  <small>
                    {p.sousTitre}
                    {modePassage !== 'direct'
                      ? aDejaTraversePiece(p.id)
                        ? ' · ⚡ Seuil rapide'
                        : ' · 🎬 Traversée'
                      : ''}
                  </small>
                </span>
              </button>
            ))}
          </div>
        )}

        {phaseDepliage !== null && (
          <button
            type="button"
            className="pcn-passer"
            onClick={() => {
              passerRef.current = true;
            }}
          >
            Passer l’entrée
          </button>
        )}
      </div>

      {/* Réglette d'animation à tenons : les 5 portes toujours accessibles au clic ou au clavier */}
      <nav className="pcn-reglette" aria-label="Portes du château">
        {PORTES_CHATEAU.map(p => (
          <button
            key={p.id}
            type="button"
            className={`pcn-reglette-item${porteActive === p.id ? ' est-active' : ''}`}
            onPointerEnter={() => activerSurvolPorte(p.id)}
            onPointerLeave={() => setPorteActive(null)}
            onFocus={() => activerSurvolPorte(p.id)}
            onBlur={() => setPorteActive(null)}
            onClick={() => ouvrir(p)}
          >
            <span className="pcn-reglette-nom">{p.nom}</span>
            <span className="pcn-reglette-detail">{p.sousTitre}</span>
          </button>
        ))}
      </nav>
    </section>
  );
}
