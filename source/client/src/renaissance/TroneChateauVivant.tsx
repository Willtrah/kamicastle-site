import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { lexiqueOffres, type Demande } from '../../../shared/dialogue-planete';
import {
  etatDiscoursInitial,
  repondreCerveauKami,
  type EtatDiscoursKami,
  type NavigationChateauSuggeree,
  type PersonaKami,
} from '../../../shared/renaissance/cerveau-kami';
import {
  ecrireFilPlanetePersistant,
  lireMemoirePlanetes,
  type EtatMemoirePlanetes,
} from '../../../shared/renaissance/memoire-planetes';
import {
  PASSAGES_CHATEAU,
  prechargerPassageChateau,
  type PorteChateauId,
} from '../../../shared/renaissance/passages-chateau';
import type { OffreAnalysee } from '../../../shared/types';
import {
  arreterVoixKami,
  jouerJouteKamiDark,
  parlerReponseDarkKami,
  lirePreferenceVoixLocale,
  libelleRepliParole,
  parlerVoixKami,
  choisirCleVoixKami,
  type EtapeJouteVocale,
} from '../utils/voix-kami';
import { texteDark } from '../../../shared/renaissance/repliques-dark';
import './trone-chateau-vivant.css';

import { Signe } from './Boussole';

const PORTES_TRONE = [
  ['vigie', 'Vigie', 'Offres'],
  ['atelier', 'Atelier', 'Dessin'],
  ['observatoire', 'Univers', 'Observatoire'],
  ['mur', 'Galerie', 'Mur'],
  ['chambre', 'Chambre', 'Espace privé'],
] as const;

export function TroneChateauVivant({
  offres,
  children,
  pause = false,
  onOuvrirPorte,
  onOuvrirPlaneteKami,
  onOuvrirDarkKami,
  onOuvrirOrbite360,
  onNaviguerChateau,
}: {
  offres: readonly OffreAnalysee[];
  children: React.ReactNode;
  pause?: boolean;
  onOuvrirPorte: (id: PorteChateauId) => void;
  onOuvrirPlaneteKami: () => void;
  onOuvrirDarkKami: () => void;
  onOuvrirOrbite360: () => void;
  onNaviguerChateau?: (nav: NavigationChateauSuggeree) => void;
}) {
  const [interlocuteur, setInterlocuteur] = useState<PersonaKami>('dark');
  const [locuteurActif, setLocuteurActif] = useState<PersonaKami | null>(null);
  const [jouteActive, setJouteActive] = useState<EtapeJouteVocale | null>(null);
  const [saisie, setSaisie] = useState('');
  const [memoire, setMemoire] = useState<EtatMemoirePlanetes>(() => lireMemoirePlanetes());
  const dialogue = useRef<HTMLDialogElement>(null);
  const theatre = useRef<HTMLDialogElement>(null);
  const [film, setFilm] = useState(false);
  const [dernier, setDernier] = useState<PersonaKami | null>(null);

  const [repliqueKami, setRepliqueKami] = useState('Coucou Joanna ! Qu’est-ce qu’on cherche aujourd’hui ?');
  const [repliqueDark, setRepliqueDark] = useState(texteDark('arrivee-2'));
  const [statutDark, setStatutDark] = useState('');
  const [offresSuggerees, setOffresSuggerees] = useState<OffreAnalysee[]>([]);
  const [navSuggeree, setNavSuggeree] = useState<NavigationChateauSuggeree | null>(null);

  const stopAudioRef = useRef<(() => void) | null>(null);
  const discoursRef = useRef<EtatDiscoursKami>(etatDiscoursInitial());
  const demandeRef = useRef<Demande | null>(null);
  const tourRef = useRef(0);

  const lexique = useMemo(() => (dernier ? lexiqueOffres(offres) : null), [offres, dernier]);
  const baseUrl = import.meta.env.BASE_URL || '/';
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

  useEffect(() => {
    const syncMem = () => setMemoire(lireMemoirePlanetes());
    window.addEventListener('kami:memoire-planetes-maj', syncMem);
    return () => {
      window.removeEventListener('kami:memoire-planetes-maj', syncMem);
      stopAudioRef.current?.();
    };
  }, []);

  const arreterAudioLocal = () => {
    stopAudioRef.current?.();
    stopAudioRef.current = null;
    setStatutDark('');
    arreterVoixKami();
    setLocuteurActif(null);
    setJouteActive(null);
  };

  const ecouterPresentationKami = () => {
    if (locuteurActif === 'kami' && !jouteActive) {
      arreterAudioLocal();
      return;
    }
    arreterAudioLocal();
    setInterlocuteur('kami');
    setLocuteurActif('kami');
    stopAudioRef.current = parlerVoixKami(choisirCleVoixKami(repliqueKami, 'planete-bonjour'), {
      carillon: true,
      onFin: () => setLocuteurActif((courant) => (courant === 'kami' ? null : courant)),
    });
  };

  const ecouterPresentationDark = () => {
    if (locuteurActif === 'dark' && !jouteActive) {
      arreterAudioLocal();
      return;
    }
    arreterAudioLocal();
    setInterlocuteur('dark');
    setLocuteurActif('dark');
    stopAudioRef.current = parlerReponseDarkKami(repliqueDark, {
      onExtrait: () => setStatutDark('Détails à l’écran.'),
      onEtat: (ev) => {
        if (ev.etat === 'texte') setStatutDark(libelleRepliParole(ev.raison));
        if (ev.etat === 'parle') setLocuteurActif('dark');
        else if (ev.etat === 'termine' || ev.etat === 'texte') {
          setLocuteurActif((courant) => (courant === 'dark' ? null : courant));
        }
      },
    });
  };

  const basculerJoute = () => {
    if (jouteActive) {
      arreterAudioLocal();
      return;
    }
    arreterAudioLocal();
    setDernier(null);
    stopAudioRef.current = jouerJouteKamiDark({
      onTour: (info) => {
        setJouteActive(info);
        setLocuteurActif(info.locuteur);
        if (info.locuteur === 'dark') setRepliqueDark(info.texte);
        else setRepliqueKami(info.texte);
      },
      onFin: () => {
        setJouteActive(null);
        setLocuteurActif(null);
      },
    });
  };

  const envoyerDirect = (texteBrut: string) => {
    const q = texteBrut.trim();
    if (!q) return;
    setSaisie('');
    arreterAudioLocal();

    setDernier(interlocuteur);
    const rep = repondreCerveauKami(q, {
      offres,
      persona: interlocuteur,
      tour: tourRef.current++,
      demandePrecedente: demandeRef.current,
      discoursPrecedent: discoursRef.current,
      memoire,
      persisterMemoire: true,
      lexique: lexique ?? lexiqueOffres(offres),
    });

    discoursRef.current = rep.discours;
    if (rep.memoireMaj) setMemoire(rep.memoireMaj);
    if (rep.demande !== null) demandeRef.current = rep.demande;
    else if (rep.discours.enPauseBoulot) demandeRef.current = null;

    const idsTop = rep.offresIds.slice(0, 3);
    const offresParId = new Map(offres.map((o) => [o.id, o]));
    setOffresSuggerees(idsTop.map((id) => offresParId.get(id)).filter((o): o is OffreAnalysee => Boolean(o)));
    setNavSuggeree(rep.navigationChateau ?? null);

    if (interlocuteur === 'dark') {
      setRepliqueDark(rep.texte);
      ecrireFilPlanetePersistant('dark', [
        { id: `u-${Date.now()}`, de: 'toi', texte: q, heure: '' },
        {
          id: `d-${Date.now() + 1}`,
          de: 'dark',
          texte: rep.texte,
          heure: '',
          ...(idsTop.length ? { offresIds: idsTop } : {}),
        },
      ]);
      if (lirePreferenceVoixLocale('dark').autoParole === false) return;
      setLocuteurActif('dark');
      stopAudioRef.current = parlerReponseDarkKami(rep.texte, {
        onExtrait: () => setStatutDark('Détails à l’écran.'),
        emotion: rep.emotionVisage,
        onEtat: (ev) => {
          if (ev.etat === 'texte') setStatutDark(libelleRepliParole(ev.raison));
          if (ev.etat === 'parle') setLocuteurActif('dark');
          else if (ev.etat === 'termine' || ev.etat === 'texte') setLocuteurActif(null);
        },
      });
    } else {
      setRepliqueKami(rep.texte);
      ecrireFilPlanetePersistant('kami', [
        { id: `u-${Date.now()}`, de: 'toi', texte: q, heure: '' },
        {
          id: `k-${Date.now() + 1}`,
          de: 'kami',
          texte: rep.texte,
          heure: '',
          ...(idsTop.length ? { offresIds: idsTop } : {}),
        },
      ]);
      if (lirePreferenceVoixLocale('kami').autoParole === false) return;
      setLocuteurActif('kami');
      stopAudioRef.current = parlerVoixKami(choisirCleVoixKami(rep.texte), {
        carillon: false,
        onFin: () => setLocuteurActif(null),
      });
    }
  };

  const soumettreForm = (e: FormEvent) => {
    e.preventDefault();
    envoyerDirect(saisie);
  };

  const rose = (
    <svg viewBox="0 0 88 88" className="tcv-astre-svg">
      <defs>
        <radialGradient id="tcv-grad-kami" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffd8eb" />
          <stop offset="52%" stopColor="#ff6fa8" />
          <stop offset="100%" stopColor="#9c2964" />
        </radialGradient>
      </defs>
      <ellipse
        cx="44"
        cy="46"
        rx="39"
        ry="11"
        transform="rotate(-14 44 46)"
        fill="none"
        stroke="#93e2ff"
        strokeWidth="3.2"
        opacity="0.85"
      />
      <circle cx="44" cy="44" r="25" fill="url(#tcv-grad-kami)" />
      <ellipse cx="35" cy="42" rx="2.6" ry="3.4" fill="#231024" />
      <ellipse cx="53" cy="42" rx="2.6" ry="3.4" fill="#231024" />
      <circle cx="34.2" cy="40.8" r="1" fill="#fff" />
      <circle cx="52.2" cy="40.8" r="1" fill="#fff" />
      <ellipse cx="30" cy="47" rx="3.5" ry="1.8" fill="#ff9bc2" opacity="0.7" />
      <ellipse cx="58" cy="47" rx="3.5" ry="1.8" fill="#ff9bc2" opacity="0.7" />
      {locuteurActif === 'kami' ? (
        <ellipse cx="44" cy="48.5" rx="3.6" ry="3.2" fill="#3a1028" />
      ) : (
        <path
          d="M 39.5 47.5 Q 44 51.5 48.5 47.5"
          fill="none"
          stroke="#231024"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
  const eclipse = (
    <svg viewBox="0 0 88 88" className="tcv-astre-svg">
      <defs>
        <radialGradient id="tcv-grad-dark" cx="33%" cy="25%" r="76%">
          <stop offset="0%" stopColor="#463f4c" />
          <stop offset="48%" stopColor="#191622" />
          <stop offset="100%" stopColor="#05040a" />
        </radialGradient>
      </defs>
      <ellipse
        cx="44"
        cy="46"
        rx="40"
        ry="11.5"
        transform="rotate(-15 44 46)"
        fill="none"
        stroke="#f2cf8d"
        strokeWidth="3.4"
        opacity="0.9"
      />
      <circle
        cx="44"
        cy="44"
        r="25"
        fill="url(#tcv-grad-dark)"
        stroke="#f5d596"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <path d="M 30 37 L 39 39.5" stroke="#f5d596" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 58 36.5 L 49 39" stroke="#f5d596" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="35" cy="43" rx="2.7" ry="2.6" fill="#7dd3fc" />
      <ellipse cx="53" cy="43" rx="2.7" ry="2.6" fill="#7dd3fc" />
      <circle cx="35" cy="43" r="1.3" fill="#0c0a14" />
      <circle cx="53" cy="43" r="1.3" fill="#0c0a14" />
      {locuteurActif === 'dark' ? (
        <ellipse cx="44" cy="50" rx="3.8" ry="3.1" fill="#f5d596" />
      ) : (
        <path
          d="M 39 50 Q 45 52.5 50 48.2"
          fill="none"
          stroke="#f5d596"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
  const cible = jouteActive?.locuteur ?? interlocuteur;
  const ouvrir = (qui: PersonaKami) => {
    arreterAudioLocal();
    setInterlocuteur(qui);
    dialogue.current?.showModal();
  };
  return (
    <section className="kc-trone" data-testid="trone-chateau-vivant" aria-label="Le château de papier">
      <div className="kc-paysage" data-pause={pause}>
        <div className="kc-ciel">
          <picture>
            <source media="(max-width: 700px)" srcSet={prefix + 'media/kami-ciel-960.webp'} />
            <img
              alt="Le château de papier éclairé aux lanternes au-dessus des nuages"
              width="1800"
              height="818"
              fetchPriority="high"
              src={prefix + 'media/kami-ciel-1800.webp'}
            />
          </picture>
          <span className="kc-etoiles" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <button
            type="button"
            className="kc-planete kc-rose"
            aria-haspopup="dialog"
            aria-label="Parler à Planète Kami"
            onClick={() => ouvrir('kami')}
          >
            {rose}
            <span>Kami</span>
          </button>
          <button
            type="button"
            className="kc-planete kc-or"
            aria-haspopup="dialog"
            aria-label="Parler à Dark Kami"
            onClick={() => ouvrir('dark')}
          >
            {eclipse}
            <span>Dark Kami</span>
          </button>
          <div className="kc-cinema">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                ouvrir('dark');
                basculerJoute();
              }}
            >
              <Signe nom="son" />
              Joute
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setFilm(true);
                theatre.current?.showModal();
              }}
            >
              <Signe nom="film" />
              Film
            </button>
            <button type="button" onClick={onOuvrirOrbite360} aria-label="Tourner autour du château à 360°">
              <Signe nom="orbite" />
              360°
            </button>
          </div>
        </div>
        <nav className="kc-portes" aria-label="Les cinq portes du château">
          {PORTES_TRONE.map(([id, nom, aide]) => (
            <button
              key={id}
              type="button"
              data-porte={id}
              aria-label={nom + ' · ' + aide}
              title={PASSAGES_CHATEAU[id].sousTitre}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && !pause) prechargerPassageChateau(id, baseUrl);
              }}
              onClick={() => onOuvrirPorte(id)}
            >
              <span>
                <Signe nom={id} />
              </span>
              {nom}
            </button>
          ))}
        </nav>
      </div>
      {children}
      <dialog
        ref={theatre}
        className="kc-dialog kc-film"
        aria-label="Le château vivant"
        onClose={() => setFilm(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) theatre.current?.close();
        }}
      >
        <div>
          <div className="kc-ligne">
            <h2>Le château vivant</h2>
            <button
              type="button"
              className="kc-close"
              aria-label="Fermer le film"
              onClick={() => theatre.current?.close()}
            >
              <Signe nom="fermer" />
            </button>
          </div>
          {film && (
            <video
              controls
              autoPlay={!pause}
              muted
              loop
              playsInline
              poster={prefix + 'media/passages/chateau-vivant-loop.webp'}
              src={prefix + 'media/passages/chateau-vivant-loop.mp4'}
            />
          )}
        </div>
      </dialog>
      <dialog
        ref={dialogue}
        className="kc-dialog kc-conversation"
        aria-label="Parler aux planètes"
        onClose={() => {
          stopAudioRef.current?.();
          stopAudioRef.current = null;
          setStatutDark('');
          setLocuteurActif(null);
          setJouteActive(null);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogue.current?.close();
        }}
      >
        <div>
          <div className="kc-ligne">
            <div className="kc-interlocuteurs" role="group" aria-label="Choisir la planète">
              {(['kami', 'dark'] as const).map((qui) => (
                <button
                  type="button"
                  key={qui}
                  aria-pressed={cible === qui}
                  onClick={() => {
                    arreterAudioLocal();
                    setInterlocuteur(qui);
                  }}
                >
                  {qui === 'kami' ? 'Planète Kami' : 'Dark Kami'}
                </button>
              ))}
            </div>
            <button
              className="kc-close"
              type="button"
              aria-label="Fermer le dialogue"
              onClick={() => dialogue.current?.close()}
            >
              <Signe nom="fermer" />
            </button>
          </div>
          <div className="kc-voix" aria-live="polite">
            <p>{cible === 'kami' ? repliqueKami : repliqueDark}</p>
            {cible === 'dark' && statutDark && <small>{statutDark}</small>}
            {dernier === cible && (
              <>
                {navSuggeree && onNaviguerChateau && (
                  <button
                    type="button"
                    onClick={() => {
                      dialogue.current?.close();
                      onNaviguerChateau(navSuggeree);
                    }}
                  >
                    {navSuggeree.libelle}
                  </button>
                )}
                {offresSuggerees.map((o) => (
                  <a
                    key={o.id}
                    href={'#offre/' + encodeURIComponent(o.id)}
                    onClick={() => dialogue.current?.close()}
                  >
                    {o.titre} · {o.entreprise} ({o.analyse.score} %)
                  </a>
                ))}
              </>
            )}
          </div>
          <div className="kc-ecoute">
            <button
              type="button"
              onClick={
                jouteActive
                  ? arreterAudioLocal
                  : cible === 'dark'
                    ? ecouterPresentationDark
                    : ecouterPresentationKami
              }
            >
              <Signe nom="son" />
              {locuteurActif || jouteActive ? 'Arrêter' : 'Écouter'}
            </button>
            <button type="button" onClick={basculerJoute}>
              {jouteActive
                ? 'Joute ' + jouteActive.etape + '/' + jouteActive.total + ' · Stop'
                : 'Joute vocale'}
            </button>
          </div>
          <form className="kc-recherche" onSubmit={soumettreForm}>
            <input
              type="text"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              placeholder={cible === 'dark' ? 'Parle à Dark Kami…' : 'Parle à Kami…'}
              aria-label="Message aux planètes"
              maxLength={1500}
              disabled={!!jouteActive}
            />
            <button type="submit" disabled={!saisie.trim() || !!jouteActive} aria-label="Envoyer">
              <Signe nom="envoi" />
            </button>
          </form>
          <button
            type="button"
            className="kc-vers"
            onClick={() => {
              arreterAudioLocal();
              dialogue.current?.close();
              if (cible === 'dark') onOuvrirDarkKami();
              else onOuvrirPlaneteKami();
            }}
          >
            {cible === 'kami' ? 'Ouvrir Planète Kami' : 'Entrer chez Dark Kami'} <Signe nom="aller" />
          </button>
        </div>
      </dialog>
    </section>
  );
}
