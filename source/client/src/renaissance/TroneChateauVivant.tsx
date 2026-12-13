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

const PORTES_TRONE: ReadonlyArray<{
  id: PorteChateauId;
  x: number;
  y: number;
  court: string;
}> = [
  { id: 'vigie', x: 37.5, y: 56, court: 'La Vigie' },
  { id: 'observatoire', x: 50, y: 45, court: 'L’Observatoire' },
  { id: 'chambre', x: 62.5, y: 56, court: 'Ma Chambre' },
  { id: 'atelier', x: 42, y: 74, court: 'L’Atelier 24 ips' },
  { id: 'mur', x: 58, y: 74, court: 'Le Mur' },
];

/**
 * Scène Maîtresse d'Accueil — LE CHÂTEAU VIVANT & LES DEUX PLANÈTES COMMUNICANTES
 * (Signature Carbon · Opération Incarnation)
 *
 * Dès l'ouverture de kamicastle.art, Joanna voit :
 * 1. Le Château de papier nocturne vivant (vidéo 24 ips sur table lumineuse + 5 portes cinématographiques directes),
 * 2. Ses deux compagnons vivants face à face (Planète Kami · Lumière EloiseNeural & Dark Kami · Éclipse, voix studio),
 * 3. Le bouton « ⚔️ Joute Vocale Kami × Dark Kami » qui fait dialoguer les deux planètes à voix haute,
 * 4. Une barre de dialogue direct permettant de parler immédiatement à l'une ou l'autre planète avec réponse vocale neurale.
 */
export function TroneChateauVivant({
  offres,
  nbPosesCles,
  pause = false,
  onOuvrirPorte,
  onOuvrirPlaneteKami,
  onOuvrirDarkKami,
  onOuvrirOrbite360,
  onNaviguerChateau,
}: {
  offres: readonly OffreAnalysee[];
  nbPosesCles: number;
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
  const [porteSurvol, setPorteSurvol] = useState<PorteChateauId | null>(null);

  const [repliqueKami, setRepliqueKami] = useState(
    'Coucou Joanna ! Touche une porte du Château pour la traverser en 24 ips, ou parle-nous juste en dessous !',
  );
  const [repliqueDark, setRepliqueDark] = useState(texteDark('arrivee-2'));
  const [statutDark, setStatutDark] = useState('');
  const [offresSuggerees, setOffresSuggerees] = useState<OffreAnalysee[]>([]);
  const [navSuggeree, setNavSuggeree] = useState<NavigationChateauSuggeree | null>(null);

  const stopAudioRef = useRef<(() => void) | null>(null);
  const discoursRef = useRef<EtatDiscoursKami>(etatDiscoursInitial());
  const demandeRef = useRef<Demande | null>(null);
  const tourRef = useRef(0);

  const lexique = useMemo(() => lexiqueOffres(offres), [offres]);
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
      onFin: () => setLocuteurActif(courant => (courant === 'kami' ? null : courant)),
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
      onEtat: ev => {
        if (ev.etat === 'texte') setStatutDark(libelleRepliParole(ev.raison));
        if (ev.etat === 'parle') setLocuteurActif('dark');
        else if (ev.etat === 'termine' || ev.etat === 'texte') {
          setLocuteurActif(courant => (courant === 'dark' ? null : courant));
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
    stopAudioRef.current = jouerJouteKamiDark({
      onTour: info => {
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

    const rep = repondreCerveauKami(q, {
      offres,
      persona: interlocuteur,
      tour: tourRef.current++,
      demandePrecedente: demandeRef.current,
      discoursPrecedent: discoursRef.current,
      memoire,
      persisterMemoire: true,
      lexique,
    });

    discoursRef.current = rep.discours;
    if (rep.memoireMaj) setMemoire(rep.memoireMaj);
    if (rep.demande !== null) demandeRef.current = rep.demande;
    else if (rep.discours.enPauseBoulot) demandeRef.current = null;

    const idsTop = rep.offresIds.slice(0, 3);
    const offresParId = new Map(offres.map(o => [o.id, o]));
    setOffresSuggerees(idsTop.map(id => offresParId.get(id)).filter((o): o is OffreAnalysee => Boolean(o)));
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
        onEtat: ev => {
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

  return (
    <section
      className="tcv-trone"
      aria-label="Le Château Vivant et ses deux planètes communicantes"
      data-testid="trone-chateau-vivant"
    >
      {/* Bandeau Signature Carbon : Joute Vocale Neurale & Accès Orbite 360° */}
      <header className="tcv-entete">
        <div className="tcv-marque">
          <span className="tcv-sceau" aria-hidden="true">🏰</span>
          <div>
            <span className="tcv-kicker">OPÉRATION INCARNATION · CHÂTEAU VIVANT 24 IPS</span>
            <strong className="tcv-titre">Les Deux Planètes &amp; Les 5 Portes Cinématographiques</strong>
          </div>
        </div>
        <div className="tcv-actions-haut">
          <button
            type="button"
            className={`tcv-btn-joute${jouteActive ? ' est-en-cours' : ''}`}
            onClick={basculerJoute}
          >
            <span aria-hidden="true">{jouteActive ? '⏹' : '⚔️'}</span>
            <span>
              {jouteActive
                ? `Joute en direct (${jouteActive.etape}/${jouteActive.total})…`
                : 'Joute Vocale Kami × Dark Kami'}
            </span>
          </button>
          <button
            type="button"
            className="tcv-btn-orbite"
            onClick={onOuvrirOrbite360}
            title="Tourner librement autour des 72 vues du Château de papier"
          >
            ◈ Tourner à 360°
          </button>
        </div>
      </header>

      {/* Scène Centrale Tripartite : Planète Kami (Gauche) · Château Vivant (Centre) · Dark Kami (Droite) */}
      <div className="tcv-scene-centrale">
        {/* Fenêtre Cinéma du Château de Papier Vivant */}
        <div className="tcv-chateau-cadre">
          {pause ? (
            <img
              src={`${prefix}media/passages/chateau-vivant-loop.webp`}
              alt="Château de papier sur table lumineuse"
              className="tcv-chateau-media"
            />
          ) : (
            <video
              className="tcv-chateau-media"
              src={`${prefix}media/passages/chateau-vivant-loop.mp4`}
              poster={`${prefix}media/passages/chateau-vivant-loop.webp`}
              muted
              loop
              playsInline
              autoPlay
            />
          )}
          <div className="tcv-chateau-vignette" aria-hidden="true" />

          {/* Les 5 Portes Lumineuses Cliquables déclenchant les passages Higgsfield + Blender 3D */}
          <div className="tcv-portes-calque">
            {PORTES_TRONE.map(p => {
              const spec = PASSAGES_CHATEAU[p.id];
              const actif = porteSurvol === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`tcv-porte-point${actif ? ' est-actif' : ''}`}
                  style={
                    {
                      left: `${p.x}%`,
                      top: `${p.y}%`,
                      '--tcv-porte-couleur': spec.accentHex,
                    } as React.CSSProperties
                  }
                  onPointerEnter={() => {
                    setPorteSurvol(p.id);
                    prechargerPassageChateau(p.id, baseUrl);
                  }}
                  onPointerLeave={() => setPorteSurvol(null)}
                  onFocus={() => {
                    setPorteSurvol(p.id);
                    prechargerPassageChateau(p.id, baseUrl);
                  }}
                  onBlur={() => setPorteSurvol(null)}
                  onClick={() => onOuvrirPorte(p.id)}
                  aria-label={`Traverser ${spec.nom}`}
                >
                  <span className="tcv-porte-anneau" aria-hidden="true" />
                  <span className="tcv-porte-etiquette">
                    <i aria-hidden="true">{spec.icone}</i> {p.court}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="tcv-chateau-legende">
            <span>{offres.length} offres vérifiées · {nbPosesCles} poses clés · {memoire.souvenirs.length} souvenir(s)</span>
            <span>Clique une porte pour entrer physiquement dans le Château</span>
          </div>
        </div>

        {/* Duo des Deux Planètes Vivantes (Cartes d'Incarnation Face-à-Face) */}
        <div className="tcv-duo-planetes">
          {/* 1. PLANÈTE KAMI — LUMIÈRE */}
          <article
            className={`tcv-carte-planete tcv-carte-kami${
              locuteurActif === 'kami' ? ' est-parle' : ''
            }${interlocuteur === 'kami' ? ' est-cible' : ''}`}
            onClick={() => setInterlocuteur('kami')}
          >
            <div className="tcv-planete-haut">
              <div className="tcv-avatar-kami" aria-hidden="true">
                <span className="tcv-halo-onde" />
                <svg viewBox="0 0 88 88" className="tcv-astre-svg">
                  <defs>
                    <radialGradient id="tcv-grad-kami" cx="35%" cy="28%" r="72%">
                      <stop offset="0%" stopColor="#ffd8eb" />
                      <stop offset="52%" stopColor="#ff6fa8" />
                      <stop offset="100%" stopColor="#9c2964" />
                    </radialGradient>
                  </defs>
                  <ellipse cx="44" cy="46" rx="39" ry="11" transform="rotate(-14 44 46)" fill="none" stroke="#93e2ff" strokeWidth="3.2" opacity="0.85" />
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
                    <path d="M 39.5 47.5 Q 44 51.5 48.5 47.5" fill="none" stroke="#231024" strokeWidth="2.1" strokeLinecap="round" />
                  )}
                </svg>
              </div>
              <div className="tcv-planete-meta">
                <span className="tcv-badge-persona">✿ LUMIÈRE · ELOISE NEURAL</span>
                <h3>Planète Kami</h3>
              </div>
              <button
                type="button"
                className={`tcv-btn-ecouter${locuteurActif === 'kami' ? ' est-actif' : ''}`}
                onClick={e => {
                  e.stopPropagation();
                  ecouterPresentationKami();
                }}
              >
                {locuteurActif === 'kami' ? '⏹ Stop' : '🔊 Voix'}
              </button>
            </div>
            <p className="tcv-bulle-apercu">« {repliqueKami} »</p>
            <div className="tcv-planete-pied">
              <button
                type="button"
                className="tcv-btn-ouvrir-scene"
                onClick={e => {
                  e.stopPropagation();
                  onOuvrirPlaneteKami();
                }}
              >
                Ouvrir Planète Kami ↗
              </button>
            </div>
          </article>

          {/* 2. DARK KAMI — ÉCLIPSE NOIRE & VOIX NEURALE REMY */}
          <article
            className={`tcv-carte-planete tcv-carte-dark${
              locuteurActif === 'dark' ? ' est-parle' : ''
            }${interlocuteur === 'dark' ? ' est-cible' : ''}`}
            onClick={() => setInterlocuteur('dark')}
          >
            <div className="tcv-planete-haut">
              <div className="tcv-avatar-dark" aria-hidden="true">
                <span className="tcv-halo-onde tcv-halo-or" />
                <svg viewBox="0 0 88 88" className="tcv-astre-svg">
                  <defs>
                    <radialGradient id="tcv-grad-dark" cx="33%" cy="25%" r="76%">
                      <stop offset="0%" stopColor="#463f4c" />
                      <stop offset="48%" stopColor="#191622" />
                      <stop offset="100%" stopColor="#05040a" />
                    </radialGradient>
                  </defs>
                  <ellipse cx="44" cy="46" rx="40" ry="11.5" transform="rotate(-15 44 46)" fill="none" stroke="#f2cf8d" strokeWidth="3.4" opacity="0.9" />
                  <circle cx="44" cy="44" r="25" fill="url(#tcv-grad-dark)" stroke="#f5d596" strokeOpacity="0.45" strokeWidth="1.2" />
                  <path d="M 30 37 L 39 39.5" stroke="#f5d596" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M 58 36.5 L 49 39" stroke="#f5d596" strokeWidth="2.2" strokeLinecap="round" />
                  <ellipse cx="35" cy="43" rx="2.7" ry="2.6" fill="#7dd3fc" />
                  <ellipse cx="53" cy="43" rx="2.7" ry="2.6" fill="#7dd3fc" />
                  <circle cx="35" cy="43" r="1.3" fill="#0c0a14" />
                  <circle cx="53" cy="43" r="1.3" fill="#0c0a14" />
                  {locuteurActif === 'dark' ? (
                    <ellipse cx="44" cy="50" rx="3.8" ry="3.1" fill="#f5d596" />
                  ) : (
                    <path d="M 39 50 Q 45 52.5 50 48.2" fill="none" stroke="#f5d596" strokeWidth="2.1" strokeLinecap="round" />
                  )}
                </svg>
              </div>
              <div className="tcv-planete-meta">
                <span className="tcv-badge-persona tcv-badge-or">⚡ ÉCLIPSE · VOIX STUDIO</span>
                <h3>Dark Kami</h3>
              </div>
              <button
                type="button"
                className={`tcv-btn-ecouter tcv-btn-ecouter-or${locuteurActif === 'dark' ? ' est-actif' : ''}`}
                onClick={e => {
                  e.stopPropagation();
                  ecouterPresentationDark();
                }}
              >
                {locuteurActif === 'dark' ? '⏹ Stop' : '🔊 Voix'}
              </button>
            </div>
            <p className="tcv-bulle-apercu">« {repliqueDark} »</p>
            {statutDark && <small role="status">{statutDark}</small>}
            <div className="tcv-planete-pied">
              <button
                type="button"
                className="tcv-btn-ouvrir-scene tcv-btn-ouvrir-or"
                onClick={e => {
                  e.stopPropagation();
                  onOuvrirDarkKami();
                }}
              >
                Entrer chez Dark Kami ↗
              </button>
            </div>
          </article>
        </div>
      </div>

      {/* Résultats rapides ou bouton de passage déclenchés par la conversation directe */}
      {(offresSuggerees.length > 0 || navSuggeree) && (
        <div className="tcv-retour-direct">
          {navSuggeree && onNaviguerChateau && (
            <button
              type="button"
              className="tcv-pilule-passage"
              onClick={() => onNaviguerChateau(navSuggeree)}
            >
              🎬 {navSuggeree.libelle}
            </button>
          )}
          {offresSuggerees.map(o => (
            <a key={o.id} href={`#offre/${encodeURIComponent(o.id)}`} className="tcv-pilule-offre">
              <strong>{o.entreprise.replace(/\s*\(fictif\)/gi, '')}</strong>
              <span>{o.analyse.score} %</span>
            </a>
          ))}
        </div>
      )}

      {/* Barre de Dialogue Direct avec Bascule d'Interlocuteur & Raccourcis Cinématiques */}
      <form className="tcv-dialogue-barre" onSubmit={soumettreForm}>
        <div className="tcv-cible-switch" role="group" aria-label="Choisir à quelle planète parler">
          <button
            type="button"
            aria-pressed={interlocuteur === 'kami'}
            className={interlocuteur === 'kami' ? 'est-actif-kami' : ''}
            onClick={() => setInterlocuteur('kami')}
          >
            ✿ Kami
          </button>
          <button
            type="button"
            aria-pressed={interlocuteur === 'dark'}
            className={interlocuteur === 'dark' ? 'est-actif-dark' : ''}
            onClick={() => setInterlocuteur('dark')}
          >
            ⚡ Dark
          </button>
        </div>
        <input
          type="text"
          value={saisie}
          onChange={e => setSaisie(e.target.value)}
          placeholder={
            interlocuteur === 'dark'
              ? 'Parle à Dark Kami (ex : Yo ! · Studios cut-out 2D · Emmène-moi dans ma chambre)…'
              : 'Parle à Planète Kami (ex : Coucou ! · Retiens que j’adore Angoulême · Pistes Wakfu)…'
          }
          aria-label="Message direct aux planètes communicantes"
        />
        <button type="submit" className="tcv-btn-envoyer">
          Parler
        </button>
      </form>

      {/* Réglette directe des 5 Portes Cinématographiques */}
      <nav className="tcv-portes-rail" aria-label="Franchir une porte du Château">
        {PORTES_TRONE.map(p => {
          const spec = PASSAGES_CHATEAU[p.id];
          return (
            <button
              key={p.id}
              type="button"
              className="tcv-rail-btn"
              onPointerEnter={() => prechargerPassageChateau(p.id, baseUrl)}
              onClick={() => onOuvrirPorte(p.id)}
            >
              <span aria-hidden="true">{spec.icone}</span>
              <strong>{p.court}</strong>
            </button>
          );
        })}
      </nav>
    </section>
  );
}
