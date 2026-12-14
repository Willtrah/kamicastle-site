import { isStudioSoundEnabled } from '../utils/sound';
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
  ecrireFilPlanetePersistant, lireFilPlanetePersistant,
  lireMemoirePlanetes,
  type EtatMemoirePlanetes,
} from '../../../shared/renaissance/memoire-planetes';
import {Palais} from './Palais';
import type {Monde,Seuil} from './dimensions';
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

export function TroneChateauVivant({
  offres,
  children,
  pause = false,
  onOuvrirPorte,
  onOuvrirPlaneteKami,
  onOuvrirDarkKami,
  monde,changer,habiter,entrerDark,entrerKami,second,associer,filDark,
  onNaviguerChateau,
}: {
  offres: readonly OffreAnalysee[];
  filDark:React.MutableRefObject<EtatDiscoursKami>;
  children: React.ReactNode;
  pause?: boolean;
  onOuvrirPorte: (id: Seuil) => void;
  onOuvrirPlaneteKami: () => void;
  onOuvrirDarkKami: () => void;
  monde: Monde; changer:(m:Monde)=>void; habiter:()=>void;
  entrerDark:()=>void;entrerKami:()=>void;
  second:Monde|null; associer:(m:Monde|null)=>void;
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
  const [repliqueDark, setRepliqueDark] = useState(()=>monde==='nexus'?lireFilPlanetePersistant('dark').filter(b=>b.de==='dark').at(-1)?.texte??texteDark('arrivee-2'):texteDark('arrivee-2'));
  const [statutDark, setStatutDark] = useState('');
  const [offresSuggerees, setOffresSuggerees] = useState<OffreAnalysee[]>([]);
  const [navSuggeree, setNavSuggeree] = useState<NavigationChateauSuggeree | null>(null);

  const stopAudioRef = useRef<(() => void) | null>(null);
  const filKami = useRef<EtatDiscoursKami>(etatDiscoursInitial());
  const discoursRef=interlocuteur==='dark'?filDark:filKami;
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
    if (!isStudioSoundEnabled()) {
      setStatutDark('Le son du château est coupé dans Ambiance.');
      return;
    }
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
        ...lireFilPlanetePersistant('dark'),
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
        ...lireFilPlanetePersistant('kami'),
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

  useEffect(()=>{if(monde!=='nexus'&&dialogue.current?.open)dialogue.current.close()},[monde]);
  const cible = jouteActive?.locuteur ?? interlocuteur;
  const ouvrir = (qui: PersonaKami) => {
    arreterAudioLocal();
    setInterlocuteur(qui);
    dialogue.current?.showModal();
  };
  return (
    <section className="kc-trone" data-testid="trone-chateau-vivant" aria-label="Le château de papier">
      <div className="kc-paysage" data-pause={pause}>
       <Palais monde={monde} changer={changer} pause={pause} ouvrir={onOuvrirPorte} habiter={habiter} second={second} associer={associer} film={()=>{setFilm(true);theatre.current?.showModal()}}>
        <div className="pc-nexus" id="choix-nexus">
          <button type="button" className="pc-kami" onClick={entrerKami}>Planète Kami</button>
          <button type="button" className="pc-dark" onClick={entrerDark}>Dark Kami</button>
          <button type="button" className="kc-rose" aria-label="Parler à Planète Kami" onClick={()=>ouvrir('kami')}>Discussion</button>
          <button type="button" className="kc-or" aria-label="Parler à Dark Kami" onClick={()=>ouvrir('dark')}>Discussion</button>
          <button type="button" className="pc-joute" onClick={()=>{ouvrir('dark');basculerJoute()}}><Signe nom="son"/>Joute vocale</button>
        </div>
       </Palais>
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
