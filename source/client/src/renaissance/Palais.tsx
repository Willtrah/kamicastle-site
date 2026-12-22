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
import { traverserEmeraude } from './entree-emeraude';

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
    sortie = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(delai.current);
      clearTimeout(sortie.current);
    },
    [],
  );
  const prechargerEmeraude = () => {
    void import('./Genesis').catch(() => undefined);
  };
  const entrerEmeraude = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    traverserEmeraude(e.currentTarget, ref.current, moteur.current, calme());
  };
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
      data-monde={monde}
      data-pause={pause || monde === 'bureau'}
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
      <div className="pc-horizon" data-etendu={large} data-envol={!!vol} data-pret={pret} data-repli={repli}>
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
        {!immerge && (
          <a
            href="#emeraude"
            className="pc-entree-emeraude"
            aria-label="Entrer dans la Chambre d’Émeraude"
            onPointerDown={prechargerEmeraude}
            onPointerEnter={prechargerEmeraude}
            onFocus={prechargerEmeraude}
            onClick={entrerEmeraude}
          >
            <svg viewBox="0 0 320 68" aria-hidden="true" fill="none">
              <defs>
                <linearGradient id="pc-pierre" x2="0" y2="1">
                  <stop stopColor="#0d1932"/><stop offset=".48" stopColor="#214546"/>
                  <stop offset=".51" stopColor="#102d33"/><stop offset="1" stopColor="#070d1d"/>
                </linearGradient>
                <linearGradient id="pc-laiton" x2="0" y2="1">
                  <stop stopColor="#b57f40"/><stop offset=".28" stopColor="#fff4b5"/>
                  <stop offset=".62" stopColor="#936138"/><stop offset="1" stopColor="#f4da92"/>
                </linearGradient>
              </defs>
              <path d="M19 30H119Q139 30 160 4Q181 30 201 30H301L283 45L294 55L251 63H69L26 55L37 45Z" fill="#060d21" stroke="#735236"/>
              <path d="M11 25H125L160 7L195 25H309L272 42L283 55L246 59H74L37 55L48 42Z" stroke="url(#pc-laiton)" strokeWidth="2" fill="url(#pc-pierre)"/>
              <path d="M32 29H118L160 14L202 29H288L265 40L272 53L239 55H81L48 53L55 40Z" stroke="#dfa869" opacity=".58"/>
              <path d="M51 43L63 37L74 43L63 49ZM269 43L257 37L246 43L257 49Z" fill="#163a3d" stroke="#cfac6f"/>
              <path d="M56 43H68M64 39L68 43L64 47M252 43H264M260 39L264 43L260 47" stroke="#fce0a7"/>
              <g className="pc-gemme">
                <path d="M144 18L160 1L176 18L160 32Z" fill="#15242c" stroke="url(#pc-laiton)" strokeWidth="2"/>
                <path d="M150 17L160 6L170 17L160 28Z" fill="#0b806b" stroke="#ffd491"/>
                <path d="M150 17L160 6V17L170 17L160 28V17Z" fill="#9cffe0"/>
              </g>
            </svg>
            <span>Chambre d’Émeraude</span>
          </a>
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
      {astre && astre !== 'super' && (
        <div className="pc-decouvrir">
          <button type="button" onClick={() => retrouver.current()}>Parler à {astre === 'dark' ? 'Dark Kami' : 'Kami'}</button>
        </div>
      )}
      {monde === 'nexus' && <NexusReacteurHz pause={pause} />}
    </div>
  );
}
