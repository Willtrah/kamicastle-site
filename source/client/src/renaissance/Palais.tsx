import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { noms, plan, type Monde, type Seuil } from './dimensions';
import { Signe } from './Boussole';
import type { Visite } from './visite';
import { GLYPHES } from '../v2/ambiance/RaccourcisDimensions';
import './palais.css';
import { useCompagnon } from './nexus/compagnon';
import { NexusReacteurHz } from './NexusReacteurHz';
import { CielPrive } from './CielPrive';
import { carillon, Embleme } from './Passerelle';
import { useMasse } from './nexus/naissance';
import './passerelle.css';
import { playSouffleNuageSound } from '../utils/sound';
import { DUREE_ENTREE_EMERAUDE_MS, doitAnimerEntreeEmeraude, projectArchToContainer, type ArchTarget } from './entree-emeraude';

const portes = {
  vigie: 'Vigie',
  atelier: 'Atelier',
  observatoire: 'Univers',
  mur: 'Galerie',
  chambre: 'Chambre',
  pont: 'Tableau de bord',
};
const usages = {
  vigie: 'Parcourir les offres',
  atelier: 'Dessiner sur la table lumineuse',
  observatoire: 'Explorer les univers créatifs',
  mur: 'Découvrir les œuvres',
  chambre: 'Retrouver le courrier et les lettres',
  pont: 'Revenir à la veille du jour',
};
const titres = {
  nuit: 'Le château des étoiles',
  glace: 'Le palais des aurores',
  sakura: 'Le temple des cerisiers',
  nexus: 'La citadelle des signes',
  bureau: 'La maison des plans',
};
const mondes = Object.keys(noms) as Monde[];
export function Palais({
  monde,
  changer,
  ouvrir,
  pause,
  habiter,
  dialoguer,
  second,
  associer,
}: {
  monde: Monde;
  changer: (m: Monde) => void;
  ouvrir: (id: Seuil) => void;
  pause: boolean;
  habiter: () => void;
  dialoguer: (q: 'kami' | 'dark') => void;
  second: Monde | null;
  associer: (m: Monde | null) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    moteur = useRef<Visite | null>(null),
    cible = useRef(ouvrir);
  cible.current = ouvrir;
  const masse = useMasse();
  const compagnon = useCompagnon();
  const astre = monde === 'nexus' ? (masse ? 'super' : compagnon) : null;
  const retrouver = useRef(habiter);
  retrouver.current = () => {
    agrandir(false);
    if (astre && astre !== 'super') dialoguer(astre);
    else habiter();
  };
  const [passage, reveler] = useState<Monde | null>(null);
  const delai = useRef(0),
    sortie = useRef(0),
    entreeDelai = useRef(0);
  const [entreeEmeraude, setEntreeEmeraude] = useState(false);
  const horizonRef = useRef<HTMLDivElement>(null);
  const [cibleArche, setCibleArche] = useState<ArchTarget | null>(null);
  useEffect(
    () => () => {
      clearTimeout(delai.current);
      clearTimeout(sortie.current);
      clearTimeout(entreeDelai.current);
    },
    [],
  );
  const prechargerEmeraude = () => {
    void import('./Genesis').catch(() => undefined);
  };
  const viserArche = () => {
    const horizon = horizonRef.current;
    if (!horizon) return null;
    const r = horizon.getBoundingClientRect();
    const cible = projectArchToContainer({
      containerWidth: r.width,
      containerHeight: r.height,
      containerLeft: r.left,
      containerTop: r.top,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    });
    setCibleArche(cible);
    return cible;
  };
  const toucherEmeraude = () => {
    // Préchargement dès le premier contact, avant même le click.
    prechargerEmeraude();
    viserArche();
  };
  const ouvrirEmeraude = () => {
    clearTimeout(entreeDelai.current);
    window.location.hash = 'emeraude';
  };
  const entrerEmeraude = (e: React.MouseEvent<HTMLElement>) => {
    if (!doitAnimerEntreeEmeraude({
      pause,
      mouvementReduit: matchMedia('(prefers-reduced-motion: reduce)').matches,
      modificateur: e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0,
    })) return;
    e.preventDefault();
    if (entreeEmeraude) return;
    prechargerEmeraude();
    viserArche();
    try { navigator.vibrate?.(12); } catch { /* haptique optionnelle */ }
    if (monde !== 'bureau') playSouffleNuageSound();
    // Laisser les variables d'arche se poser avant de lancer la plongée.
    requestAnimationFrame(() => requestAnimationFrame(() => setEntreeEmeraude(true)));
    entreeDelai.current = window.setTimeout(ouvrirEmeraude, DUREE_ENTREE_EMERAUDE_MS);
  };
  useEffect(() => {
    if (!entreeEmeraude) return;
    const passer = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ouvrirEmeraude();
    };
    window.addEventListener('keydown', passer);
    return () => window.removeEventListener('keydown', passer);
  }, [entreeEmeraude]);
  const calme = () => pause || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const franchir = (destination: Monde, action: () => void) => {
    if (passage) return;
    const fixe = calme() || destination === 'bureau';
    if (fixe) {
      action();
      return;
    }
    carillon(destination, false);
    reveler(destination);
    delai.current = window.setTimeout(() => {
      action();
      sortie.current = window.setTimeout(() => reveler(null), 125);
    }, 85);
  };
  const [vol, setVol] = useState<Seuil | null>(null);
  const [repli, setRepli] = useState(false),
    [pret, setPret] = useState(false);
  const [composition, composer] = useState(false);
  const [ouvert, deployer] = useState(false);
  const ouvertRef = useRef(ouvert);
  ouvertRef.current = ouvert;
  const [large, agrandir] = useState(false);
  const [papier, plier] = useState(() => {
    try {
      return localStorage.getItem('kami-papier-3d') === '1';
    } catch {
      return false;
    }
  });
  const cadre = useRef<HTMLDivElement>(null);
  const immerge = large || !!vol;
  useLayoutEffect(() => {
    const region = cadre.current;
    if (!immerge || !region) return;
    // Le même canevas passe au premier plan. La caméra, le contexte GL et
    // le point de vue choisi au doigt restent vivants pendant le passage.
    if (typeof region.showPopover === 'function') {
      region.setAttribute('popover', 'manual');
      region.showPopover();
    }
    const horsScene: HTMLElement[] = [];
    for (let n: HTMLElement | null = region; n && n !== document.body; n = n.parentElement) {
      for (const autre of Array.from(n.parentElement?.children ?? [])) {
        if (
          autre !== n &&
          autre instanceof HTMLElement &&
          !autre.inert &&
          !autre.matches('script,style,link')
        ) {
          autre.inert = true;
          horsScene.push(autre);
        }
      }
    }
    return () => {
      for (const autre of horsScene) autre.inert = false;
      if (region.hasAttribute('popover')) {
        if (region.isConnected && region.matches(':popover-open')) region.hidePopover();
        region.removeAttribute('popover');
      }
    };
  }, [immerge]);
  const [survol, surligner] = useState<Seuil | null>(null);
  useEffect(() => {
    moteur.current?.eclairer(survol);
  }, [survol]);
  useEffect(() => {
    moteur.current?.deployer(ouvert);
  }, [ouvert]);
  const stop = useRef(pause);
  stop.current = pause;
  const choisir = (id: Seuil) => {
    if (vol) return;
    if (!moteur.current || pause || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      agrandir(false);
      ouvrir(id);
      return;
    }
    moteur.current.franchir(id);
  };
  useEffect(() => {
    const chargement = new AbortController();
    let fini = false;
    setVol(null);
    surligner(null);
    setPret(false);
    setRepli(false);
    const replier = () => {
      if (!fini) {
        setRepli(true);
        setVol(null);
        setPret(false);
      }
    };
    if (papier) {
      import('./ancien-papier')
        .then(async ({ installerAncienPapier }) => {
          if (fini || !ref.current) return;
          const visite = await installerAncienPapier(
            ref.current,
            () => stop.current || monde === 'bureau',
            surligner,
            (id) => {
              setVol(id);
              carillon(id, monde === 'bureau' || stop.current);
            },
            (id) => {
              if (fini) return;
              setVol(null);
              agrandir(false);
              cible.current(id);
            },
            replier,
            chargement.signal,
          );
          if (fini) {
            visite.detruire();
            return;
          }
          moteur.current = visite;
          setPret(true);
        })
        .catch(replier);
      return () => {
        fini = true;
        chargement.abort();
        moteur.current?.detruire();
        moteur.current = null;
      };
    }
    // Laisse le navigateur peindre le ciel et les liens avant de réserver le contexte 3D.
    const preparer = window.requestAnimationFrame(() => {
      if (fini) return;
      // Le même canevas gardera ce contexte pour Three.js. Sans WebGL 2,
      // les cinq portes du décor peint sont utilisables sans charger le moteur.
      try {
        if (
          !ref.current?.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
        ) {
          replier();
          return;
        }
      } catch {
        replier();
        return;
      }
      import('./visite')
        .then(async ({ installer }) => {
          if (fini || !ref.current) return;
          const visite = await installer(
            ref.current,
            monde,
            second,
            () => stop.current || monde === 'bureau',
            surligner,
            (id) => {
              setVol(id);
              carillon(id, monde === 'bureau' || stop.current);
            },
            (id) => {
              if (fini) return;
              setVol(null);
              agrandir(false);
              cible.current(id);
            },
            replier,
            false,
            chargement.signal,
            astre,
            () => retrouver.current(),
          );
          if (fini) {
            visite.detruire();
            return;
          }
          moteur.current = visite;
          moteur.current.deployer(ouvertRef.current);
          setPret(true);
        })
        .catch(replier);
    });
    return () => {
      cancelAnimationFrame(preparer);
      fini = true;
      chargement.abort();
      moteur.current?.detruire();
      moteur.current = null;
    };
  }, [monde, second, papier, astre]);
  useEffect(() => {
    if (!large && !vol) return;
    const echap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (vol) moteur.current?.passer();
        else agrandir(false);
      }
    };
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [large, vol]);
  const nom = second ? noms[monde] + ' × ' + noms[second] : titres[monde];
  const indication = survol
    ? portes[survol]
    : repli
      ? 'Choisir une porte'
      : large
        ? papier ? 'Tourner à 360°' : 'Glisse · Pince'
        : 'Glisse à 360°';
  // Le bouton Papier ouvre directement les vues Higgsfield du château de nuit.
  function choisirPapier(actif: boolean) {
    plier(actif);
    try {
      localStorage.setItem('kami-papier-3d', actif ? '1' : '0');
    } catch {
      /* session */
    }
  }

  const livre = (
    <button
      type="button"
      className="pc-papier"
      aria-pressed={papier}
      aria-label="Château de papier 3D"
      onClick={() => {
        composer(false);
        associer(null);
        choisirPapier(!papier);
        if (!pause && monde !== 'bureau') playSouffleNuageSound();
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15" />
      </svg>
      <span>Papier</span>
    </button>
  );
  return (
    <div
      ref={cadre}
      className="pc-palais"
      data-ouvert={ouvert}
      data-fusion={!!second}
      data-papier={papier}
      data-immersif={immerge}
      data-traversee={!!vol}
      data-entree-emeraude={entreeEmeraude}
      data-monde={monde}
      data-pause={pause || monde === 'bureau'}
      style={cibleArche ? {
        '--arche-x': cibleArche.x + 'px',
        '--arche-y': cibleArche.y + 'px',
        '--arche-x-pct': cibleArche.xPct + '%',
        '--arche-y-pct': cibleArche.yPct + '%',
        '--arche-dx': cibleArche.dxEnd + 'px',
        '--arche-dy': cibleArche.dyEnd + 'px',
      } as React.CSSProperties : undefined}
    >
      <div className="pc-dimensions" role="group" aria-label="Dimensions du château">
        {mondes.map((m) => (
          <button
            type="button"
            key={m}
            data-monde={m}
            aria-pressed={monde === m}
            onClick={() => {
              if (m !== monde)
                franchir(m, () => {
                  changer(m);
                  associer(null);
                  composer(false);
                  choisirPapier(false);
                });
            }}
          >
            {GLYPHES[m]}
            {noms[m]}
          </button>
        ))}
      </div>
      <div ref={horizonRef} className="pc-horizon" data-etendu={large} data-envol={!!vol} data-pret={pret} data-repli={repli}>
        {!vol && pret && !repli && !papier && (
          <button
            type="button"
            className="pc-deployer"
            aria-pressed={ouvert}
            onClick={() => deployer(!ouvert)}
            title="Séparer ou réunir les cinq tours"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5" />
            </svg>
            {ouvert ? 'Réunir' : 'Déployer'}
          </button>
        )}
        {survol && !vol && !repli && (
          <div className="pc-guide" aria-hidden="true">
            <strong>{portes[survol]}</strong> · {usages[survol]}
          </div>
        )}
        <div className="pc-voile" aria-hidden="true" />
        <div className="pc-poussiere" aria-hidden="true">
          {Array.from({ length: monde === 'bureau' ? 0 : 36 }, (_, k) => (
            <i
              key={k}
              style={{
                left: ((k * 37.7) % 100) + '%',
                top: ((k * 17.67) % 99) + '%',
                animationDelay: -k * 0.83 + 's',
                animationDuration: 4 + (k % 8) + 's',
              }}
            >
              {monde === 'nexus' ? '✧◇∑カミΨ⌘✴'[k % 8] : ''}
            </i>
          ))}
        </div>
        <canvas
          key={papier ? 'papier' : 'palais'}
          ref={ref}
          className="pc-maquette"
          tabIndex={papier ? -1 : 0}
          onKeyDown={(e) => {
            if (papier || vol) return;
            const m = moteur.current;
            switch (e.key) {
              case 'ArrowLeft': m?.tourner(-1); break;
              case 'ArrowRight': m?.tourner(1); break;
              case 'ArrowUp': m?.incliner?.(1); break;
              case 'ArrowDown': m?.incliner?.(-1); break;
              case '+': case '=': m?.zoom?.(1); break;
              case '-': m?.zoom?.(-1); break;
              case 'Home': m?.tourner(0); break;
              default: return;
            }
            e.preventDefault();
          }}
          aria-label={
            nom +
            '. Glisse pour tourner, touche une tour pour entrer. Les portes sont aussi accessibles juste après.' +
            (papier ? '' : ' Utilise les flèches, plus et moins pour le zoom, Début pour recentrer.')
          }
        />
        {repli && <div className="pc-repli" aria-hidden />}
        {!vol && !large && (
          <button
            type="button"
            className="pc-arche-emeraude"
            aria-label="Entrer dans la Chambre d’Émeraude par la grande arche du château"
            onPointerDown={toucherEmeraude}
            onPointerEnter={prechargerEmeraude}
            onFocus={prechargerEmeraude}
            onClick={entrerEmeraude}
          />
        )}
        {!vol && (
          <nav className="kc-portes" aria-label="Portes du château">
            {plan.slice(0, 5).map(([id, , , c]) => (
              <button
                type="button"
                key={id}
                data-porte={id}
                data-visible={survol === id}
                title={usages[id]}
                style={{ color: c }}
                aria-label={portes[id]}
                onFocus={() => surligner(id)}
                onBlur={() => surligner(null)}
                onPointerEnter={() => surligner(id)}
                onPointerLeave={() => surligner(null)}
                onClick={() => choisir(id)}
              >
                <b>{portes[id]}</b>
              </button>
            ))}
          </nav>
        )}
        {!vol && <CielPrive />}
        <div className="pc-cartouche">
          <span>{papier ? 'Château de papier' : nom}</span>
          {large && !vol && livre}
        </div>
        {!vol && (
          <button
            type="button"
            className="pc-agrandir"
            aria-label={large ? 'Quitter le mode immersif' : 'Mode immersif · agrandir le château'}
            aria-pressed={large}
            onClick={() => {
              composer(false);
              agrandir(!large);
            }}
          >
            <span>{large ? 'Quitter' : 'Immersif'}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path
                d={large ? 'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6' : 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5'}
              />
            </svg>
          </button>
        )}
        {!vol && (
          <div className="pc-pilote">
            {!papier && <button type="button" aria-label="Éloigner le château" onClick={() => moteur.current?.zoom?.(-1)}>−</button>}
            <button type="button" aria-label="Tourner à gauche" onClick={() => moteur.current?.tourner(-1)}>
              <Signe nom="aller" />
            </button>
            <button
              type="button"
              onClick={() => moteur.current?.tourner(0)}
              aria-label={indication + ' · Recentrer la maquette'}
            >
              {indication}
            </button>
            <button type="button" aria-label="Tourner à droite" onClick={() => moteur.current?.tourner(1)}>
              <Signe nom="aller" />
            </button>
            {!papier && <button type="button" aria-label="Rapprocher le château" onClick={() => moteur.current?.zoom?.(1)}>+</button>}
          </div>
        )}
        {vol && (
          <>
            <div className="pc-lumiere" style={{ background: 'radial-gradient(closest-side, #fffdf1, ' + plan.find(([id]) => id === vol)?.[3] + ')' }} />
            <button autoFocus className="pc-passer" type="button" onClick={() => moteur.current?.passer()}>
              Entrer · {portes[vol]} <Signe nom="aller" />
            </button>
          </>
        )}
      </div>
      {passage && (
        <div aria-hidden className="pc-seuil" data-destination={passage}>
          <Embleme monde={passage} />
        </div>
      )}
      <div className="pc-commandes">
        <button
          type="button"
          className="pc-special"
          onClick={() => franchir(monde, habiter)}
          onPointerMove={(e) => {
            const b = e.currentTarget;
            e.currentTarget.style.setProperty('--doigt', e.clientX - b.getBoundingClientRect().left + 'px');
          }}
        >
          <Embleme monde={monde} />
          <strong>
            {
              {
                nuit: 'Mes offres du jour',
                glace: 'Entrer dans l’igloo',
                sakura: 'Éveiller l’arbre',
                nexus: masse ? 'Super Kami' : 'Choisir une planète',
                bureau: 'Ouvrir mon bureau',
              }[monde]
            }{' '}
          </strong>
          <Signe nom="aller" />
        </button>
        {!large && livre}
        <button type="button" aria-expanded={composition} onClick={() => composer(!composition)}>
          <Signe nom="scenes" />
          {second ? 'Délier' : 'Fusion'}
        </button>
      </div>
      {composition && (
        <div className="pc-allier" role="group" aria-label="Architecture secondaire">
          <strong>Architecture</strong>
          {mondes
            .filter((m) => m !== monde)
            .map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === second}
                onClick={() => {
                  choisirPapier(false);
                  associer(m === second ? null : m);
                  composer(false);
                }}
              >
                {noms[m]}
              </button>
            ))}
          {second && (
            <button
              type="button"
              onClick={() => {
                associer(null);
                composer(false);
              }}
            >
              Séparer
            </button>
          )}
        </div>
      )}
      <div className="pc-decouvrir">
        <a
          href="#emeraude"
          className="pc-entree-emeraude"
          aria-label="Entrer dans la Chambre d’Émeraude, explorer en 3D"
          onClick={entrerEmeraude}
          onPointerDown={toucherEmeraude}
          onPointerEnter={prechargerEmeraude}
          onFocus={prechargerEmeraude}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path d="M2 9l5-6h10l5 6-10 12zM2 9h20M12 21 8 9l4-6 4 6z" />
          </svg>
          Chambre d’Émeraude <small>Explorer en 3D</small>
        </a>
        {astre && astre !== 'super' && (
          <button type="button" onClick={() => retrouver.current()}>Parler à {astre === 'dark' ? 'Dark Kami' : 'Kami'}</button>
        )}
      </div>
      {monde === 'nexus' && <NexusReacteurHz pause={pause} />}
      {entreeEmeraude && (
        <button
          type="button"
          className="pc-traversee-arche"
          aria-label="Traversée de la grande arche, toucher pour entrer tout de suite"
          onClick={ouvrirEmeraude}
        >
          <span className="pc-arche-liquide" aria-hidden="true" />
          <span className="pc-arche-particules" aria-hidden="true">
            {Array.from({ length: 12 }, (_, k) => (
              <i key={k} style={{ '--angle': (k * 30) + 'deg', '--dist': (34 + (k % 4) * 13) + 'vmin' } as React.CSSProperties} />
            ))}
          </span>
        </button>
      )}
    </div>
  );
}
