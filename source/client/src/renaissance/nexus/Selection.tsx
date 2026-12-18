import { selectionnerCompagnon, useCompagnon } from './compagnon';
import type { OffreAnalysee } from '../../../../shared/types';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Reacteur } from './Reacteur';
import { Joute } from './Joute';
import { Portraits } from './Portraits';
import { inscrire, useMasse } from './naissance';
import { voixChoix, voixFusion } from './voixJoute';
import { useAura } from '../aura';
import { playPlaneteBulleSound } from '../../utils/sound';
import type { Monde } from '../dimensions';
import './selection.css';

type Qui = 'kami' | 'dark';
const noms = { kami: 'Planète Kami', dark: 'Dark Kami' };
export default function Selection({
  fermer,
  offres,
  editer,
  enseigne,
  renommer,
  entrer,
  discuter,
  son,
  regler,
  pause,
  contexte,
  joute,
}: {
  offres: readonly OffreAnalysee[];
  editer?: () => void;
  enseigne: string;
  renommer: (nom: string) => void;
  fermer: () => void;
  entrer: (q: Qui) => void;
  discuter?: (q: Qui) => void;
  son: boolean;
  regler: (s: boolean) => void;
  pause: boolean;
  contexte: Monde;
  joute: boolean;
}) {
  const [titre, saisir] = useState(enseigne);
  const ref = useRef<HTMLDialogElement>(null),
    stop = useRef<() => void>(() => {}),
    sortie = useRef(0);
  const masse = useMasse(),
    aura = useAura();
  const compagnon = useCompagnon();
  const [choix, choisir] = useState<Qui>(compagnon ?? (joute ? 'dark' : 'kami'));
  const [avance, montrer] = useState<Qui | null>(null);
  const [parle, dire] = useState<Qui | 'super' | null>(null),
    [humeur, poser] = useState('');
  const [pression, mesurer] = useState(0),
    [charge, maintenir] = useState(false);
  const [duel, confronter] = useState(joute),
    [confirme, confirmer] = useState(false);
  const [phrase, afficher] = useState(''),
    [voix, signaler] = useState(''),
    [alerte, avertir] = useState(''),
    [nee, naitre] = useState(false);
  const [voyage, traverser] = useState(false);
  const calme = () => pause || matchMedia('(prefers-reduced-motion: reduce)').matches;
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    const avant = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function lever() {
      maintenir(false);
    }
    addEventListener('blur', lever);
    document.addEventListener('visibilitychange', lever);
    return () => {
      stop.current();
      clearTimeout(sortie.current);
      d.close();
      document.body.style.overflow = avant;
      removeEventListener('blur', lever);
      document.removeEventListener('visibilitychange', lever);
    };
  }, []);
  useEffect(() => {
    if (!masse) {
      naitre(false);
      confirmer(false);
      return;
    }
    stop.current();
    clearTimeout(sortie.current);
    traverser(false);
    maintenir(false);
    confronter(false);
    dire(null);
    mesurer(0);
    ref.current?.scrollTo(0, 0);
    if (nee) {
      dire('super');
      const v = voixFusion(choix, son, () => dire(null), signaler);
      stop.current = v.arreter;
      afficher(v.texte);
      signaler(v.etat);
    }
  }, [masse, nee]);
  const selection = (q: Qui) => {
    stop.current();
    selectionnerCompagnon(q);
    choisir(q);
    montrer(null);
    dire(q);
    poser(q === 'kami' ? 'tendre' : 'taquin');
    if (!calme()) {
      navigator.vibrate?.(16);
      if (son) playPlaneteBulleSound(q === 'kami');
    }
    const v = voixChoix(q, son, () => dire(null), signaler);
    afficher(v.texte);
    signaler(v.etat);
    stop.current = v.arreter;
  };
  const traverserVers = (action: (q: Qui) => void) => {
    stop.current();
    traverser(true);
    sortie.current = window.setTimeout(
      () => {
        fermer();
        selectionnerCompagnon(choix);
        action(choix);
      },
      calme() ? 0 : 420,
    );
  };
  const naissance = (m: number) => {
    if (!charge) return;
    if (!inscrire(m))
      avertir('Stockage indisponible. Cette naissance ne survivra pas à la fermeture de la page.');
    naitre(true);
    maintenir(false);
    stop.current();
  };
  const visible = avance ?? choix;
  return createPortal(
    <dialog
      className="nx"
      ref={ref}
      aria-label="Le cœur du Nexus"
      onCancel={(e) => {
        e.preventDefault();
        fermer();
      }}
      data-nee={nee}
      data-seul={!!masse}
      data-duel={duel}
      data-choix={visible}
      data-voix={parle}
      data-voyage={voyage}
      data-calme={pause}
    >
      <div className="nx-ciel">
        <header>
          <button onClick={fermer} aria-label="Retour au château">
            ‹ Château
          </button>
          <strong>N E X U S</strong>
          <button
            aria-pressed={son}
            onClick={() => {
              stop.current();
              dire(null);
              regler(!son);
              signaler('');
            }}
          >
            {son ? 'Son actif' : 'Son coupé'}
          </button>
        </header>
        <div className="nx-titre">
          <i />
          <h2>{masse ? 'Super Kami' : duel ? 'Joute vocale' : 'Choisis ta planète'}</h2>
          <i />
        </div>
        <div className="nx-orbite" data-chaud={pression > 0.55}>
          {!masse && (
            <Reacteur
              actif={charge}
              pause={pause}
              son={son}
              impulsion={0}
              onNaissance={naissance}
              onPression={mesurer}
            />
          )}
          <Portraits
            pression={masse ? 0 : pression}
            masse={masse}
            parle={parle}
            choix={visible}
            humeur={humeur}
            pause={pause}
          />
          {!masse && (
            <>
              {pression < 0.28 && <em className="nx-vs">VS</em>}
              {(['kami', 'dark'] as const).map((q) => (
                <button
                  key={q}
                  className={'nx-astre nx-' + q}
                  aria-label={noms[q]}
                  aria-pressed={choix === q}
                  disabled={duel || charge}
                  onPointerEnter={() => montrer(q)}
                  onPointerLeave={() => montrer(null)}
                  onFocus={() => montrer(q)}
                  onBlur={() => montrer(null)}
                  onClick={() => selection(q)}
                >
                  <span>{noms[q]}</span>
                  {!duel && <small>{q === 'kami' ? 'Intuition · Douceur' : 'Réplique · Audace'}</small>}
                </button>
              ))}
            </>
          )}
        </div>
        {alerte && <p role="status">{alerte}</p>}
        {masse ? (
          <div className="nx-suite" aria-live="polite">
            <strong>Deux orbites, une seule planète</strong>
            <p>
              Masse simulée · {masse / 2} + {masse / 2} = {masse} u.{' '}
              {nee ? 'Les deux essaims ont fusionné.' : ''}
            </p>
            {nee && (
              <p>
                {phrase} <small>{voix}</small>
              </p>
            )}
            <a className="nx-primaire" href="#chambre" onClick={fermer}>
              Rejoindre la Chambre
            </a>
            <details className="nx-edition">
              <summary>Modifier le site</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  renommer(titre.trim() || 'Kami Castle');
                }}
              >
                <label>
                  Enseigne du château sur cet appareil
                  <input maxLength={22} value={titre} onChange={(e) => saisir(e.target.value)} />
                </label>
                <button>Appliquer</button>
                <button type="button" onClick={() => renommer('Kami Castle')}>
                  Rétablir
                </button>
              </form>
              {editer && (
                <button type="button" onClick={editer}>
                  Éditer les contenus du site
                </button>
              )}
            </details>
            {confirme ? (
              <>
                <p>Rendre leurs orbites à Kami et Dark Kami et effacer cette fusion sur ce navigateur ?</p>
                <button
                  onClick={() => {
                    stop.current();
                    naitre(false);
                    dire(null);
                    avertir(inscrire(0) ? '' : 'Réinitialisation dans cet onglet seulement.');
                    confirmer(false);
                    afficher('');
                    signaler('');
                    mesurer(0);
                    confronter(false);
                  }}
                >
                  Oui, réinitialiser
                </button>
                <button onClick={() => confirmer(false)}>Annuler</button>
              </>
            ) : (
              <button onClick={() => confirmer(true)}>Réinitialiser la fusion</button>
            )}
          </div>
        ) : (
          <>
            {duel ? (
              <Joute
                fermer={fermer}
                choix={choix}
                contexte={aura.size ? 'aura' : contexte}
                son={son}
                pause={false}
                onParle={(q, h) => {
                  dire(q);
                  poser(h);
                }}
                offres={offres}
                onSortir={() => {
                  confronter(false);
                  dire(null);
                  afficher('');
                  signaler('');
                }}
                pression={pression}
              />
            ) : (
              <>
                <dl className="nx-talents">
                  <div>
                    <dt>Talent</dt>
                    <dd>{choix === 'kami' ? 'Repérer les pépites' : 'Lire entre les lignes'}</dd>
                  </div>
                  <div>
                    <dt>Rythme</dt>
                    <dd>{choix === 'kami' ? 'Vif' : 'Posé'}</dd>
                  </div>
                  <div>
                    <dt>Humeur</dt>
                    <dd>{choix === 'kami' ? 'Enjouée' : 'Taquine'}</dd>
                  </div>
                </dl>
                <div className="nx-legende" role="status">
                  {phrase ||
                    (visible === 'kami'
                      ? '« Je repère les pépites. Tu viens ? »'
                      : '« Je vois les petites lignes. Même dans le noir. »')}
                  <small>{voix}</small>
                </div>
                <div className="nx-actions">
                  <button className="nx-primaire" onClick={() => traverserVers(entrer)}>
                    Voyager avec {noms[choix]}
                  </button>
                  {discuter && <button onClick={() => traverserVers(discuter)}>Discussion</button>}
                  <button
                    onClick={() => {
                      stop.current();
                      dire(null);
                      confronter(true);
                    }}
                  >
                    Joute vocale
                  </button>
                </div>
              </>
            )}
            <button
              className="nx-charger"
              aria-pressed={charge}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                if (e.isPrimary && e.button === 0) {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  maintenir(true);
                }
              }}
              onPointerUp={() => maintenir(false)}
              onPointerCancel={() => maintenir(false)}
              onLostPointerCapture={() => maintenir(false)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  maintenir(true);
                }
              }}
              onKeyUp={() => maintenir(false)}
              onBlur={() => maintenir(false)}
            >
              <i style={{ transform: 'scaleX(' + pression + ')' }} />
              <svg
                width="26"
                height="26"
                viewBox="0 0 32 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <ellipse rx="15" ry="6" cx="16" cy="16" transform="rotate(-42 16 16)" />
                <ellipse rx="15" ry="6" cx="16" cy="16" transform="rotate(42 16 16)" />
                <circle cx="16" cy="16" r="3" fill="currentColor" />
              </svg>
              <span>{charge ? 'Confinement en cours' : 'Maintenir pour fusionner'}</span>
            </button>
            <details>
              <summary>Comment lire les mesures ?</summary>Les Hz comptent les nouveaux chocs de la dernière
              seconde. L’énergie cinétique moyenne indique la température du nuage simulé, en unités de
              simulation. Le confinement cumule les impulsions des contacts sous pression. Au seuil, un choc
              entre les deux camps unit leurs masses. Seule une réinitialisation explicite les sépare. Le
              calcul ralentit quand le téléphone manque de ressources.
            </details>
          </>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
