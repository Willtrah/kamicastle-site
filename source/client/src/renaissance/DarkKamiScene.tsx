import { isStudioSoundEnabled } from '../utils/sound';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  analyserPhraseCvDarkKami,
  etatDiscoursInitial,
  repondreCerveauKami,
  type DiagnosticCvDarkKami,
  type EtatDiscoursKami,
  type NavigationChateauSuggeree,
} from '../../../shared/renaissance/cerveau-kami';
import {
  lireMemoirePlanetes,
  type EtatMemoirePlanetes,
} from '../../../shared/renaissance/memoire-planetes';
import {
  convertirHumeurEnPose,
  type PoseDark,
} from '../../../shared/renaissance/noyau-dark-kami';
import {
  ecrireSession,
  lireSession,
  resumer,
  viderSession,
  type SessionDarkKami,
} from '../../../shared/renaissance/session-dark-kami';
import { lexiqueOffres, type Demande } from '../../../shared/dialogue-planete';
import type { EmotionKami, RythmeKami } from '../../../shared/parole-kami';
import type { OffreAnalysee } from '../../../shared/types';
import {
  arreterVoixKami,
  ecrirePreferenceVoixLocale,
  jouerJouteKamiDark,
  libelleRepliParole,
  lirePreferenceVoixLocale,
  parlerReponseDarkKami,
  urisPreferees,
  voixLocalesDark,
} from '../utils/voix-kami';
import { texteDark } from '../../../shared/renaissance/repliques-dark';
import { CarnetMemoirePlanete } from './CarnetMemoirePlanete';
import { CassePlanetesJeu } from './CassePlanetesJeu';
import {
  etatMoteurDarkKami,
  genererReponseLocaleDarkKami,
  type EtatMoteurDark,
  type TourHistoriqueDark,
} from './dark-kami-llm';
import './dark-kami.css';
import './eclipse.css';

type OngletDark = 'dialogue' | 'crayon' | 'contrechamp' | 'casse-planetes';

interface EtapePose {
  pose: PoseDark;
  ms?: number;
}

interface ChoregraphieDark {
  immobile: PoseDark;
  texteFinal: string;
  etapes: readonly EtapePose[];
}

type GestePorte = 'frapper' | 'poignee' | 'marche' | 'partir';

interface BulleDark {
  id: string;
  de: 'toi' | 'dark' | 'kami';
  texte: string;
  offresIds?: string[];
  navigation?: NavigationChateauSuggeree;
  sourceMoteur?: 'onnx-local' | 'repli-deterministe' | 'scene';
  enCours?: boolean;
}

interface ResultatDicteeDark { isFinal: boolean; readonly length: number; [i: number]: { transcript: string } | undefined }
interface EvenementDicteeDark { results: { readonly length: number; [i: number]: ResultatDicteeDark | undefined } }
interface DicteeDark {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: EvenementDicteeDark) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}
type ConstructeurDicteeDark = new () => DicteeDark;
function dicteeDarkDisponible(): ConstructeurDicteeDark | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: ConstructeurDicteeDark; webkitSpeechRecognition?: ConstructeurDicteeDark };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const INTRO_DARK_BULLE: BulleDark = {
  id: 'intro-dk',
  de: 'dark',
  texte: texteDark('arrivee-2'),
  sourceMoteur: 'scene',
};

const EXEMPLES_CV = [
  'Je me permets de vous écrire car je suis très motivée et passionnée par l’animation.',
  'Je suis à la recherche d’un poste d’animatrice 2D polyvalente et dynamique.',
  'Animatrice cut-out sur Wakfu et Bestiale, je travaille sous Toon Boom Harmony.',
] as const;

const REPLIQUES_FUITE_TRIGGER = 3;

const CHOREGRAPHIE_ARRIVEE: ChoregraphieDark = {
  immobile: 'demi-sourire',
  texteFinal: texteDark('arrivee-1'),
  etapes: [
    { pose: 'arrive', ms: 540 },
    { pose: 'jauge', ms: 560 },
    { pose: 'baille', ms: 900 },
    { pose: 'ecoute', ms: 520 },
    { pose: 'demi-sourire', ms: 640 },
    { pose: 'repos' },
  ],
};

function choregraphieCompliment(insiste: boolean): ChoregraphieDark {
  const texteFinal = texteDark(insiste ? 'compliment-2' : 'compliment-1');
  return {
    immobile: 'rose',
    texteFinal,
    etapes: [
      { pose: 'fige', ms: 480 },
      { pose: 'lateral', ms: 480 },
      { pose: 'vexe', ms: 560 },
      { pose: 'pudique', ms: 620 },
      { pose: 'rose', ms: 1650 },
      { pose: 'retour', ms: 820 },
      { pose: 'repos' },
    ],
  };
}

function choregraphiePorte(geste: GestePorte, deuxieme: boolean): ChoregraphieDark {
  if (geste === 'partir') {
    return {
      immobile: 'demi-sourire',
      texteFinal: texteDark('porte-partir'),
      etapes: [
        { pose: 'demi-sourire', ms: 780 },
        { pose: 'repos' },
      ],
    };
  }
  const textes: Record<Exclude<GestePorte, 'partir'>, string> = {
    frapper: texteDark(deuxieme ? 'porte-toc-2' : 'porte-toc-1'),
    poignee: texteDark('porte-poignee'),
    marche: texteDark('porte-marche'),
  };
  return {
    immobile: 'garde',
    texteFinal: textes[geste],
    etapes: [
      {
        pose: geste === 'marche' ? 'jauge' : 'toc',
        ms: 430,
      },
      { pose: 'lateral', ms: 400 },
      { pose: 'garde', ms: 1450 },
      { pose: 'porte' },
    ],
  };
}

/**
 * Rig vectoriel papier-découpé de Dark Kami (intégration de l'art de scène Claude Code PR #100 · f711243887
 * dans la palette canonique Obsidienne Nocturne & Or d'Éclipse de DARK_KAMI_BIBLE.md).
 */
function VisageDarkKami({
  pose,
  parle,
  enFuite,
  viseeCss,
  onCliquer,
}: {
  pose: PoseDark;
  parle: boolean;
  enFuite: boolean;
  viseeCss: string;
  onCliquer: () => void;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const grad = (nom: string) => `url(#${uid}-${nom})`;
  const rose = pose === 'rose';

  return (
    <button
      type="button"
      className="dk-planete-scene-btn"
      onClick={onCliquer}
      aria-label={enFuite ? 'Rappeler Dark Kami' : 'Taquiner ou réveiller Dark Kami'}
      title={enFuite ? 'Rappeler Dark Kami' : pose === 'dort' ? 'Réveiller Dark Kami' : 'Interagir avec Dark Kami'}
    >
      <svg
        className="dk-visage-svg"
        viewBox="0 0 300 245"
        data-pose={pose}
        data-parle={parle ? 'oui' : 'non'}
        style={{ '--dk-visee': viseeCss } as React.CSSProperties}
        aria-hidden="true"
      >

        <defs>
          <radialGradient id={uid+'-corps'} cx=".37" cy=".29" r=".75">
            <stop stopColor={rose?'#ffcdcf':'#43496a'} />
            <stop offset=".44" stopColor={rose?'#ff839c':'#16172d'}/>
            <stop offset=".8" stopColor={rose?'#ce3569':'#060719'}/>
            <stop offset=".96" stopColor={rose?'#ff9baf':'#184960'}/>
            <stop offset="1" stopColor="#91f3f6"/>
          </radialGradient>
          <linearGradient id={uid+'-or'} x2=".95" y2=".3">
           {['#d98d49','#fff6c1','#b3702f','#fff1a7','#e29846','#ffffd7'].map((col,i)=><stop key={col} offset={i/5} stopColor={col}/>)}
          </linearGradient>
          <linearGradient id={uid+'-iris'} x2="0" y2="1">
           <stop stopColor="#020512"/><stop offset=".51" stopColor="#0d193a"/><stop offset=".83" stopColor="#27e7ee"/><stop offset="1" stopColor="#defffe"/>
          </linearGradient>
          <radialGradient id={uid+'-fard'}><stop stopColor="#ff829e"/><stop offset="1" stopColor="#f0567d" stopOpacity="0"/></radialGradient>
          <path id={uid+'-etoile'} d="M0 -10Q0 0 8 0Q0 0 0 10Q0 0 -8 0Q0 0 0 -10"/>
        </defs>
        <ellipse cx="149" cy="228" rx="60" ry="7" fill="#06041e" opacity=".56"/>
        <g className="dk-flotte"><g className="dk-bascule">
         <g transform="rotate(-17 150 135)" fill="none" stroke={grad('or')}>
           <ellipse cx="150" cy="135" rx="133" ry="31" strokeWidth="7"/>
           <ellipse cx="150" cy="135" rx="142" ry="37" strokeWidth="1.2"/>
         </g>
         <circle cx="150" cy="117" r="95" fill={grad('corps')} stroke={grad('or')} strokeWidth="2"/>
         <g fill="#070722" stroke="#8475a9" strokeWidth=".8" opacity=".58">
           <ellipse cx="92" cy="65" rx="8" ry="5" transform="rotate(-38 92 65)"/>
           <ellipse cx="124" cy="58" rx="4" ry="3"/>
           <ellipse cx="211" cy="68" rx="6" ry="4" transform="rotate(42 211 68)"/>
           <ellipse cx="190" cy="184" rx="10" ry="5" transform="rotate(-31 190 184)"/>
           <ellipse cx="178" cy="180" rx="3" ry="2"/>
           <ellipse cx="78" cy="145" rx="4" ry="7" transform="rotate(-27 78 145)"/>
         </g>
         <path d="M69 94Q84 36 151 29Q90 50 69 94" fill="#ffe2b0" opacity=".5"/>
         <path d="M219 62Q254 111 222 162" fill="none" stroke="#81fbff" opacity=".42" strokeWidth="2"/>
         <ellipse cx="109" cy="50" rx="12" ry="4" fill="white" opacity=".52" transform="rotate(-31 109 50)"/>
         <path d="M144 40a13 13 0 1 0 20 12q-19 6-20-12" fill={grad('or')}/>
         <use href={'#'+uid+'-etoile'} transform="translate(157 44) scale(.64)" fill="#fff5c3"/>
         <g style={{transform:viseeCss}}>
         {[0,1].map(i=>{
           const x=i?191:109;
           const ferme=pose==='dort'||pose==='baille'||(pose==='clin'&&i===1);
           return <g key={i}>
           <ellipse cx={x+(i?10:-10)} cy="141" rx="23" ry="12" fill={grad('fard')} opacity={rose?1:.52}/>
           {ferme?<path d={i?'M174 122Q192 109 207 121':'M92 121Q109 109 126 122'} stroke="#fff1d2" fill="none" strokeWidth="6" strokeLinecap="round"/>:
           <g style={{transformOrigin:x+'px 116px'}} className={'dk-oeil oeil-'+i}>
             <ellipse cx={x} cy="115" rx="19" ry="26" fill="#020315" stroke="#645976" strokeWidth="1.5"/>
             <ellipse cx={x} cy="117" rx="15" ry="22" fill={grad('iris')}/>
             <ellipse cx={x} cy="113" rx="9" ry="16" fill="#070923"/>
             <circle cx={x-7} cy="104" r="6" fill="#fffffb"/>
             <circle cx={x+8} cy="116" r="2.8" fill="#ecffff"/>
             <path d={i?'M208 109l7-7':'M91 109l-7-7'} stroke="#07051c" strokeWidth="5" strokeLinecap="round"/>
           </g>}
           </g>;
         })}
         <g className="dk-sourcils" fill="none" stroke={grad('or')} strokeWidth="7" strokeLinecap="round">
           <path className="sourcil-g" d="M87 82Q99 81 126 94"/>
           <path className="sourcil-d" d="M174 91Q189 76 211 81"/>
         </g>
         {parle||pose==='baille'?<ellipse className="dk-chant" cx="151" cy="146" rx="10" ry="9" fill="#ff9f9e" stroke="#fff3cf" strokeWidth="3"/>:
           <path d={pose==='dort'?'M143 146Q150 143 157 146':'M137 142Q149 154 165 137'} stroke="#fff1ce" strokeWidth="5" strokeLinecap="round" fill="none"/>}
         </g>
         <g transform="rotate(-17 150 135)" fill="none" stroke={grad('or')}>
           <path d="M17 135A133 31 0 0 0 283 135" strokeWidth="9"/>
           <path d="M8 135A142 37 0 0 0 292 135" strokeWidth="1.4"/>
         </g>
         <g fill="#ffefa1">
           <path d="M70 187v27" stroke="#ffe590"/>
           <use href={'#'+uid+'-etoile'} transform="translate(70 211) scale(1.35)"/>
           <use href={'#'+uid+'-etoile'} transform="translate(274 96) scale(1.4)"/>
           <use href={'#'+uid+'-etoile'} transform="translate(47 140) scale(.94)"/>
         </g>
         {pose==='dort'&&<text x="223" y="45" fill="#fbe6ab" fontSize="21">z Z</text>}
         {(enFuite||pose==='valise')&&<g stroke="#ffdfa1" fill="#874933" strokeWidth="3"><rect x="203" y="150" width="32" height="19" rx="5"/><rect x="185" y="160" width="68" height="46" rx="7"/><path d="M200 160v46m38-46v46"/></g>}
        </g></g>
      </svg>
    </button>
  );
}

/**
 * Scène Souveraine DARK KAMI (Acte V · Carbon High).
 * - Théâtre nocturne illustré avec rig papier-découpé expressif, Porte Interdite physique sur scène
 *   (Frapper / Essayer la poignée / Marché / S'éloigner) et chorégraphie Premier Contact,
 * - Vraie discussion multi-tours (`cerveau-kami.ts`) + voix française locale naturelle (`parlerReponseDarkKami`),
 * - Crayon CV avec surlignage `<mark>` des clichés en direct,
 * - Contrechamp d'Ombre (Genesis VIII),
 * - Jeu refondu à la racine : « Casse-Planètes · Pleine Patate ! » (`CassePlanetesJeu.tsx`).
 */
export function DarkKamiScene({
  offres,
  onBasculerPlaneteKami,
  onOuvrirPrisme,
  onNaviguerChateau,
  filDark,
  genererLocal = genererReponseLocaleDarkKami,
}: {
  filDark?: React.MutableRefObject<EtatDiscoursKami>;
  offres: readonly OffreAnalysee[];
  onBasculerPlaneteKami?: () => void;
  onOuvrirPrisme?: () => void;
  onNaviguerChateau?: (nav: NavigationChateauSuggeree) => void;
  genererLocal?: typeof genererReponseLocaleDarkKami;
}) {
  const sessionInitialeRef = useRef<SessionDarkKami | null>(null);
  if (sessionInitialeRef.current === null) {
    sessionInitialeRef.current = lireSession();
  }
  const session0 = sessionInitialeRef.current;

  const [onglet, setOnglet] = useState<OngletDark>('dialogue');
  const [pose, setPose] = useState<PoseDark>(() => session0.pose);
  const [chakra, setChakra] = useState(100);
  const [enFuite, setEnFuite] = useState(() => session0.enFuite);
  const [nbCompliments, setNbCompliments] = useState(() => session0.nbCompliments);
  const [nbCoupsPorte, setNbCoupsPorte] = useState(() => session0.nbCoupsPorte);
  const [tiroirPorte, setTiroirPorte] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [viseeCss, setViseeCss] = useState('translate(0px, 0px)');
  const [ecouteMic, setEcouteMic] = useState(false);
  const [memoire, setMemoire] = useState<EtatMemoirePlanetes>(() => lireMemoirePlanetes());
  const [carnetOuvert, setCarnetOuvert] = useState(false);

  // Moteur local ONNX q4f16 (démarrage au 1er message libre sans survol + garde anti-double-envoi)
  const [etatMoteur, setEtatMoteur] = useState<EtatMoteurDark>(() => etatMoteurDarkKami());
  const [enGeneration, setEnGeneration] = useState(false);
  const envoiEnCoursRef = useRef(false);
  const estMonteRef = useRef(true);

  // Voix française locale fidèle (zéro pitch robotisé) + impulsion labiale
  const [enParole, setEnParole] = useState(false);
  const [boucheSilence, setBoucheSilence] = useState(false);
  const [statutVoix, setStatutVoix] = useState('');
  const [reglagesVoixOuverts, setReglagesVoixOuverts] = useState(false);
  const [jouteEnCours, setJouteEnCours] = useState(false);
  const stopJouteRef = useRef<(() => void) | null>(null);
  const [voixLocales, setVoixLocales] = useState<SpeechSynthesisVoice[]>(() => voixLocalesDark());
  const [prefVoix, setPrefVoix] = useState(() => lirePreferenceVoixLocale('dark'));
  const urisVoixPreferees = useMemo(() => new Set(urisPreferees(voixLocales)), [voixLocales]);
  const emotionCouranteRef = useRef<EmotionKami>('douce');
  const dicteeRef = useRef<DicteeDark | null>(null);
  const timerBoucheRef = useRef<number | undefined>(undefined);
  const MicroDark = useMemo(dicteeDarkDisponible, []);

  const [bulles, setBulles] = useState<BulleDark[]>(() =>
    session0.bulles.length > 0
      ? session0.bulles.map(b => ({
          id: b.id,
          de: b.de,
          texte: b.texte,
          ...(b.offresIds ? { offresIds: b.offresIds } : {}),
          ...(b.sourceMoteur ? { sourceMoteur: b.sourceMoteur } : {}),
        }))
      : [INTRO_DARK_BULLE],
  );

  // Crayon Impitoyable (Coach CV avec surlignage inline)
  const [texteCv, setTexteCv] = useState<string>(EXEMPLES_CV[0]);
  const [diagCv, setDiagCv] = useState<DiagnosticCvDarkKami>(() => analyserPhraseCvDarkKami(EXEMPLES_CV[0]));
  const [copieCv, setCopieCv] = useState(false);

  // Contrechamp d'Ombre (Genesis VIII)
  const [angleLampe, setAngleLampe] = useState(18);
  const feuilleRattrapee = angleLampe >= 44;

  const timersPoseRef = useRef<number[]>([]);
  const demandeRef = useRef<Demande | null>(null);
  const filLocal = useRef<EtatDiscoursKami>(session0.discours);
  if (filDark && filDark.current.nbTours === 0 && session0.discours.nbTours > 0) {
    filDark.current = session0.discours;
  }
  const discoursRef = filDark ?? filLocal;
  const memoireRef = useRef<EtatMemoirePlanetes>(memoire);
  memoireRef.current = memoire;
  const tourRef = useRef(session0.discours.nbTours);
  const filListRef = useRef<HTMLOListElement | null>(null);
  const lexique = useMemo(() => lexiqueOffres(offres), [offres]);
  const offresParId = useMemo(() => new Map(offres.map(o => [o.id, o])), [offres]);

  const viderTimersPose = useCallback(() => {
    for (const id of timersPoseRef.current) window.clearTimeout(id);
    timersPoseRef.current = [];
  }, []);

  useEffect(() => {
    estMonteRef.current = true;
    return () => {
      estMonteRef.current = false;
      viderTimersPose();
      window.clearTimeout(timerBoucheRef.current);
      dicteeRef.current?.abort();
      stopJouteRef.current?.();
      arreterVoixKami();
    };
  }, [viderTimersPose]);

  // Coupe immédiatement toute voix ou joute dès que le château passe en muet
  useEffect(() => {
    const surSon = () => {
      if (!isStudioSoundEnabled()) {
        stopJouteRef.current?.();
        stopJouteRef.current = null;
        setJouteEnCours(false);
        arreterVoixKami();
        setEnParole(false);
      }
    };
    window.addEventListener('kami-studio-sound-change', surSon);
    return () => window.removeEventListener('kami-studio-sound-change', surSon);
  }, []);

  useEffect(() => {
    const aSauver = bulles.filter(b => b.id !== 'intro-dk' && !b.enCours);
    ecrireSession({
      version: 1,
      bulles: aSauver.map(b => ({
        id: b.id,
        de: b.de,
        texte: b.texte,
        ...(b.offresIds ? { offresIds: b.offresIds } : {}),
        ...(b.sourceMoteur ? { sourceMoteur: b.sourceMoteur } : {}),
      })),
      discours: discoursRef.current,
      pose,
      nbCompliments,
      nbCoupsPorte,
      enFuite,
      resume: resumer(aSauver),
      misAJourLe: null,
    });
  }, [bulles, pose, nbCompliments, nbCoupsPorte, enFuite, discoursRef]);

  useEffect(() => {
    const syncMem = () => setMemoire(lireMemoirePlanetes());
    window.addEventListener('kami:memoire-planetes-maj', syncMem);
    window.addEventListener('storage', syncMem);
    return () => {
      window.removeEventListener('kami:memoire-planetes-maj', syncMem);
      window.removeEventListener('storage', syncMem);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const maj = () => setVoixLocales(voixLocalesDark());
    maj();
    window.speechSynthesis.addEventListener('voiceschanged', maj);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', maj);
  }, []);

  useEffect(() => {
    const el = filListRef.current;
    if (el) el.scrollTop = el.scrollHeight - Math.max(el.clientHeight, el.lastElementChild?.clientHeight ?? 0);
  }, [bulles, onglet]);

  useEffect(() => {
    if (chakra >= 100) return;
    const id = window.setInterval(() => {
      setChakra(c => Math.min(100, c + 6));
    }, 3200);
    return () => window.clearInterval(id);
  }, [chakra]);

  const lireDerniereRepliqueDark = useCallback(
    (texte: string, emotionExplicite?: EmotionKami, forcerLecture = false) => {
      if (!isStudioSoundEnabled()) {
        arreterVoixKami();
        setEnParole(false);
        setStatutVoix('Le son du château est coupé. Tu peux le réactiver dans Ambiance.');
        return;
      }
      setStatutVoix('');
      stopJouteRef.current?.();
      stopJouteRef.current = null;
      if (!forcerLecture && enParole) {
        arreterVoixKami();
        setEnParole(false);
        return;
      }
      const emo = emotionExplicite ?? (pose === 'rose' ? 'timide' : pose === 'douce' ? 'rassurante' : emotionCouranteRef.current);
      parlerReponseDarkKami(texte, {
        emotion: emo,
        voixURI: prefVoix.voixURI,
        rythme: prefVoix.rythme,
        onExtrait: () => setStatutVoix('Réplique enregistrée. Les détails sont à l’écran.'),
        onEtat: ev => {
          if (ev.etat === 'parle') {
            setEnParole(true);
          } else if (ev.etat === 'pause' || ev.etat === 'attente' || ev.etat === 'termine') {
            setEnParole(false);
          } else if (ev.etat === 'texte') {
            setEnParole(false);
            setStatutVoix(libelleRepliParole(ev.raison));
          }
        },
      });
    },
    [enParole, pose, prefVoix.rythme, prefVoix.voixURI],
  );

  const jouerChoregraphie = useCallback(
    (chore: ChoregraphieDark, idBullePrefix: string) => {
      viderTimersPose();
      const reduit =
        typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      const idBulle = `${idBullePrefix}-${Date.now()}-${Math.random()}`;

      if (prefVoix.autoParole !== false && isStudioSoundEnabled()) {
        lireDerniereRepliqueDark(chore.texteFinal, undefined, true);
      }
      setBulles(prev => [...prev.slice(-38), { id: idBulle, de: 'dark', texte: chore.texteFinal, sourceMoteur: 'scene' }]);
      if (reduit) {
        setPose(chore.immobile);
        return;
      }

      let cumul = 0;
      chore.etapes.forEach(etape => {
        const t = window.setTimeout(() => setPose(etape.pose), cumul);
        timersPoseRef.current.push(t);
        cumul += etape.ms ?? 0;
      });
    },
    [lireDerniereRepliqueDark, prefVoix.autoParole, viderTimersPose],
  );

  const basculerJouteKamiDark = () => {
    if (jouteEnCours) {
      stopJouteRef.current?.();
      stopJouteRef.current = null;
      setJouteEnCours(false);
      setEnParole(false);
      return;
    }
    if (!isStudioSoundEnabled()) {
      arreterVoixKami();
      setStatutVoix('Le son du château est coupé. Tu peux le réactiver dans Ambiance.');
      return;
    }
    setOnglet('dialogue');
    viderTimersPose();
    setJouteEnCours(true);
    stopJouteRef.current = jouerJouteKamiDark({
      onTour: info => {
        setEnParole(info.locuteur === 'dark');
        setPose(info.locuteur === 'dark' ? 'demi-sourire' : 'jauge');
        setBulles(prev => [
          ...prev.slice(-38),
          {
            id: `joute-${Date.now()}-${info.etape}`,
            de: info.locuteur,
            texte: info.texte,
            sourceMoteur: 'scene',
          },
        ]);
      },
      onFin: () => {
        setJouteEnCours(false);
        setEnParole(false);
        setPose('repos');
      },
    });
  };

  const agirSurPorte = (geste: GestePorte) => {
    setOnglet('dialogue');
    if (enFuite) setEnFuite(false);
    const libelles: Record<GestePorte, string> = {
      frapper: 'Toc toc… je frappe à ta Porte Interdite.',
      poignee: 'J’essaie d’abaisser la poignée en laiton.',
      marche: 'Marché honnête : tu m’ouvres, je te laisse deux semaines de paix !',
      partir: 'Bon, je m’éloigne du paillasson.',
    };
    setBulles(prev => [...prev.slice(-12), { id: `u-p-${Date.now()}`, de: 'toi', texte: libelles[geste] }]);
    const deuxieme = geste === 'frapper' && nbCoupsPorte >= 1;
    if (geste === 'frapper') setNbCoupsPorte(n => n + 1);
    if (geste === 'partir') setTiroirPorte(false);
    jouerChoregraphie(choregraphiePorte(geste, deuxieme), 'dk-porte');
  };

  const pulserParoleSilencieuse = () => {
    window.clearTimeout(timerBoucheRef.current);
    setBoucheSilence(true);
    timerBoucheRef.current = window.setTimeout(() => setBoucheSilence(false), 950);
  };

  const envoyer = async (texteBrut: string) => {
    const t = texteBrut.trim();
    if (!t || envoiEnCoursRef.current) return;

    // Garde anti-double-envoi synchrone : empêche tout envoi concurrent ou double-tap mobile
    envoiEnCoursRef.current = true;
    setEnGeneration(true);
    setSaisie('');
    setStatutVoix('');
    viderTimersPose();
    if (enFuite) setEnFuite(false);

    try {
      const bullesValides = bulles.filter(b => b.id !== 'intro-dk' && !b.enCours);
      const historiqueReponses = bullesValides.filter(b => b.de === 'dark').map(b => b.texte);
      const historiqueEchanges: Array<{ question: string; reponse: string; offresIds?: readonly string[] }> = [];
      bullesValides.forEach((b, idx) => {
        const prec = bullesValides[idx - 1];
        if (b.de === 'dark' && prec?.de === 'toi') {
          historiqueEchanges.push({ question: prec.texte, reponse: b.texte, offresIds: b.offresIds });
        }
      });

      const rep = repondreCerveauKami(t, {
        offres,
        persona: 'dark',
        tour: tourRef.current++,
        historiqueReponses,
        historiqueEchanges,
        demandePrecedente: demandeRef.current,
        discoursPrecedent: discoursRef.current,
        memoire: memoireRef.current,
        persisterMemoire: true,
        lexique,
      });
      discoursRef.current = rep.discours;
      emotionCouranteRef.current = rep.emotionVisage;
      if (rep.memoireMaj) setMemoire(rep.memoireMaj);
      if (rep.demande !== null) demandeRef.current = rep.demande;
      else if (rep.discours.enPauseBoulot) demandeRef.current = null;

      if (rep.humeur === 'teleporte') {
        setChakra(c => Math.max(0, c - 28));
      }
      if (rep.humeur === 'porte') {
        setTiroirPorte(true);
      }
      if (rep.action === 'ouvrir-prisme' && onOuvrirPrisme) {
        onOuvrirPrisme();
      }
      if (rep.coachCv) {
        setDiagCv(rep.coachCv);
      }

      const idQuestion = `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      // Chorégraphie évolutive sur les compliments (1er → déni thermique, 2e → phénomène astronomique, 3e → valise !)
      if (rep.humeur === 'rose') {
        const prochain = nbCompliments + 1;
        setNbCompliments(prochain);
        if (prochain >= REPLIQUES_FUITE_TRIGGER) {
          setEnFuite(true);
          setNbCompliments(0);
          setPose('valise');
          if (prefVoix.autoParole !== false && isStudioSoundEnabled()) {
            lireDerniereRepliqueDark(texteDark('fuite-valise'), 'surprise', true);
          }
          setBulles(prev => [
            ...prev.slice(-38),
            { id: idQuestion, de: 'toi', texte: t },
            {
              id: `d-fuite-${Date.now()}`,
              de: 'dark',
              texte: texteDark('fuite-valise'),
              sourceMoteur: 'scene',
            },
          ]);
          return;
        }
        setBulles(prev => [...prev.slice(-38), { id: idQuestion, de: 'toi', texte: t }]);
        jouerChoregraphie(choregraphieCompliment(prochain >= 2), 'dk-rose');
        if (rep.cameo) {
          timersPoseRef.current.push(window.setTimeout(() => {
            setBulles(prev => [
              ...prev.slice(-39),
              { id: `c-${Date.now()}`, de: 'kami', texte: rep.cameo!.texte, sourceMoteur: 'scene' },
            ]);
          }, 1700));
        }
        return;
      }

      // Les actions ancrées (offres réelles, mémoire, navigation château, CV, Porte, valise) restent déterministes
      // afin de ne jamais inventer d'offre ni casser la chorégraphie canonique.
      const estActionAncree =
        rep.offresIds.length > 0 ||
        Boolean(rep.memoireMaj) ||
        Boolean(rep.navigationChateau) ||
        Boolean(rep.coachCv) ||
        Boolean(rep.action) ||
        rep.humeur === 'porte' ||
        rep.humeur === 'valise';

      if (estActionAncree) {
        setPose(convertirHumeurEnPose(rep.humeur));
        pulserParoleSilencieuse();
        if (prefVoix.autoParole !== false && isStudioSoundEnabled()) {
          lireDerniereRepliqueDark(rep.texteOral, rep.emotionVisage, true);
        }
        setEtatMoteur(prev => ({
          ...prev,
          statut: prev.modeleCharge ? 'pret' : 'repli',
          raison:
            rep.offresIds.length > 0
              ? 'Réponse ancrée sur le catalogue vérifié local (aucune offre inventée).'
              : 'Réponse ancrée sur les règles locales du château (Porte / CV / navigation).',
        }));
        setBulles(prev => {
          const next: BulleDark[] = [
            ...prev,
            { id: idQuestion, de: 'toi', texte: t },
            {
              id: `d-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              de: 'dark',
              texte: rep.texte,
              offresIds: rep.offresIds.slice(0, 3),
              sourceMoteur: 'repli-deterministe',
              ...(rep.navigationChateau ? { navigation: rep.navigationChateau } : {}),
            },
          ];
          if (rep.cameo) {
            next.push({
              id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              de: rep.cameo.de === 'kami' ? 'kami' : 'dark',
              texte: rep.cameo.texte,
              sourceMoteur: 'scene',
            });
          }
          return next.slice(-40);
        });
        return;
      }

      // Conversation libre : démarrage mobile-first dès le 1er message, sans survol requis.
      // La question utilisateur est ajoutée UNE SEULE FOIS ; seule la bulle Dark Kami est mise à jour.
      const idReponse = `d-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setBulles(prev => [
        ...prev.slice(-38),
        { id: idQuestion, de: 'toi', texte: t },
        { id: idReponse, de: 'dark', texte: 'Dark Kami prépare sa réponse locale…', enCours: true },
      ]);

      const historiqueLlm: TourHistoriqueDark[] = bullesValides
        .filter(b => b.de === 'toi' || b.de === 'dark')
        .slice(-6)
        .map(b => ({
          role: b.de === 'toi' ? 'user' : 'assistant',
          content: b.texte,
        }));

      const contexteMemoire = memoireRef.current.souvenirs
        .slice(-4)
        .map(s => s.libelle)
        .join(' ; ');

      const resultatLocal = await genererLocal({
        question: t,
        historique: historiqueLlm,
        resumeSession: resumer(bullesValides),
        contexteMemoire,
        onStatut: etat => {
          if (estMonteRef.current) setEtatMoteur(etat);
        },
        onToken: textePartiel => {
          if (!estMonteRef.current) return;
          const nettoye = textePartiel.replace(/^\[humeur:[a-z]+\]\s*/i, '').trim();
          if (nettoye.length > 0) {
            setBulles(prev =>
              prev.map(b => (b.id === idReponse ? { ...b, texte: nettoye } : b)),
            );
          }
        },
      });

      if (!estMonteRef.current) return;

      if (resultatLocal.ok) {
        setPose(convertirHumeurEnPose(resultatLocal.humeur));
        pulserParoleSilencieuse();
        if (prefVoix.autoParole !== false && isStudioSoundEnabled()) {
          lireDerniereRepliqueDark(resultatLocal.texte, rep.emotionVisage, true);
        }
        setBulles(prev =>
          prev.map(b =>
            b.id === idReponse
              ? {
                  id: idReponse,
                  de: 'dark',
                  texte: resultatLocal.texte,
                  sourceMoteur: 'onnx-local',
                }
              : b,
          ),
        );
      } else {
        // Secours JAMAIS silencieux : le statut visible indique exactement la cause du repli.
        setEtatMoteur(prev => ({
          ...prev,
          statut: 'repli',
          modeleCharge: resultatLocal.modeleCharge,
          raison: resultatLocal.raison,
          ...(resultatLocal.premierMotMs !== undefined ? { dernierPremierMotMs: resultatLocal.premierMotMs } : {}),
          ...(resultatLocal.dureeTotaleMs !== undefined ? { derniereDureeMs: resultatLocal.dureeTotaleMs } : {}),
        }));
        setPose(convertirHumeurEnPose(rep.humeur));
        pulserParoleSilencieuse();
        if (prefVoix.autoParole !== false && isStudioSoundEnabled()) {
          lireDerniereRepliqueDark(rep.texteOral, rep.emotionVisage, true);
        }
        setBulles(prev => {
          const next = prev.map(b =>
            b.id === idReponse
              ? {
                  id: idReponse,
                  de: 'dark' as const,
                  texte: rep.texte,
                  sourceMoteur: 'repli-deterministe' as const,
                }
              : b,
          );
          if (rep.cameo) {
            next.push({
              id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              de: rep.cameo.de === 'kami' ? 'kami' : 'dark',
              texte: rep.cameo.texte,
              sourceMoteur: 'scene',
            });
          }
          return next.slice(-40);
        });
      }
    } finally {
      envoiEnCoursRef.current = false;
      if (estMonteRef.current) setEnGeneration(false);
    }
  };

  const reinitialiserDiscussionDark = () => {
    viderTimersPose();
    stopJouteRef.current?.();
    arreterVoixKami();
    setEnParole(false);
    setStatutVoix('');
    viderSession();
    discoursRef.current = etatDiscoursInitial();
    demandeRef.current = null;
    tourRef.current = 0;
    setNbCompliments(0);
    setNbCoupsPorte(0);
    setEnFuite(false);
    setPose('jauge');
    setBulles([INTRO_DARK_BULLE]);
  };

  const basculerDicteeDark = () => {
    if (ecouteMic) {
      dicteeRef.current?.stop();
      return;
    }
    if (!MicroDark) return;
    stopJouteRef.current?.();
    arreterVoixKami();
    try {
      const r = new MicroDark();
      r.lang = 'fr-FR';
      r.interimResults = true;
      r.continuous = false;
      r.maxAlternatives = 1;
      let final = '';
      r.onresult = e => {
        let txt = '';
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i], alt = res?.[0];
          if (!res || !alt) continue;
          txt += alt.transcript;
          if (res.isFinal) final = txt;
        }
        setSaisie(txt);
      };
      r.onerror = () => setEcouteMic(false);
      r.onend = () => {
        setEcouteMic(false);
        dicteeRef.current = null;
        if (final.trim()) void envoyer(final);
      };
      dicteeRef.current = r;
      r.start();
      setEcouteMic(true);
    } catch {
      setEcouteMic(false);
    }
  };

  const surSubmit = (e: FormEvent) => {
    e.preventDefault();
    void envoyer(saisie);
  };

  const direEnScene = (texte: string, nouvellePose: PoseDark) => {
    viderTimersPose();
    setPose(nouvellePose);
    setBulles(prev => [...prev.slice(-38), { id: `scene-${Date.now()}`, de: 'dark', texte, sourceMoteur: 'scene' }]);
    if (prefVoix.autoParole !== false && isStudioSoundEnabled()) {
      lireDerniereRepliqueDark(texte, undefined, true);
    }
  };

  const taquinerPlanete = () => {
    if (enFuite) {
      setEnFuite(false);
      setChakra(c => Math.max(12, c - 20));
      direEnScene(texteDark('retour-teleporte'), 'vexe');
      return;
    }
    if (pose === 'dort') {
      void envoyer('Tu dors ?');
    } else {
      setOnglet('dialogue');
      jouerChoregraphie(CHOREGRAPHIE_ARRIVEE, 'dk-contact');
    }
  };

  const analyserCv = (e: FormEvent) => {
    e.preventDefault();
    if (!texteCv.trim()) return;
    setDiagCv(analyserPhraseCvDarkKami(texteCv));
    setCopieCv(false);
    setPose('jauge');
  };

  const copierProposition = async () => {
    try {
      await navigator.clipboard.writeText(diagCv.proposition);
      setCopieCv(true);
    } catch {
      setCopieCv(false);
    }
  };

  const derniereBulleDark = [...bulles].reverse().find(b => b.de === 'dark');

  return (
    <section
      className="dk-scene-card"
      aria-label="Dark Kami — Dimension Éclipse et alter ego autonome"
      onPointerMove={e => {
        if (e.pointerType === 'touch') return;
        const r = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / Math.max(r.width, 1) - 0.5) * 2;
        const ny = ((e.clientY - r.top) / Math.max(r.height, 1) - 0.5) * 2;
        const px = Math.max(-4.5, Math.min(4.5, nx * 4.5)).toFixed(2);
        const py = Math.max(-3.2, Math.min(3.2, ny * 3.2)).toFixed(2);
        setViseeCss(`translate(${px}px, ${py}px)`);
      }}
      onPointerLeave={() => setViseeCss('translate(0px, 0px)')}
    >
      {/* En-tête Éclipse Noire : Identité PK / DK, Jauge de Chakra, Mémoire & Voix française locale fidèle */}
      <header className="dk-header">
        <div className="dk-titre-scene">
          <span className="dk-sur-titre">Nexus · L’observatoire</span>
          <h2>Dark Kami</h2>

        </div>
        <div className="dk-identite">
          <span className="dk-badge-live">
            <i className={`dk-dot ${enFuite ? 'is-off' : 'is-on'}`} aria-hidden="true" />
            DK {enFuite ? '🔴 En fuite' : '🟢 Actif'}
          </span>
          <span className="dk-badge-pk">
            PK {enFuite ? '🟢 Intérim' : '🔴 En veille'}
          </span>
          <span className="dk-chakra-pill" title="Réserve de chakra pour les téléportations">
            ⚡ Chakra <strong>{chakra} %</strong>
          </span>
        </div>
        <div className="dk-header-actions">
          <button
            type="button"
            className={`dk-mini-btn dk-mini-btn--joute${jouteEnCours ? ' is-speaking' : ''}`}
            onClick={basculerJouteKamiDark}
            title="Faire débattre Dark Kami et Planète Kami avec leurs vraies voix neurales"
          >
            {jouteEnCours ? '⏹ Stop Joute' : 'Joute Kami × Dark'}
          </button>
          <button
            type="button"
            className={`dk-mini-btn${carnetOuvert ? ' is-speaking' : ''}`}
            aria-expanded={carnetOuvert}
            onClick={() => setCarnetOuvert(o => !o)}
            title="Voir, compléter ou effacer la mémoire partagée"
          >
            Mémoire ({memoire.souvenirs.length})
          </button>
          {bulles.length > 1 && (
            <button
              type="button"
              className="dk-mini-btn"
              onClick={reinitialiserDiscussionDark}
              title="Effacer le fil de discussion actuel"
            >
              ↺ Recommencer
            </button>
          )}
          {derniereBulleDark && (
            <button
              type="button"
              className={`dk-mini-btn${enParole ? ' is-speaking' : ''}`}
              onClick={() => lireDerniereRepliqueDark(derniereBulleDark.texte)}
              aria-label={enParole ? 'Arrêter la voix de Dark Kami' : 'Écouter la réponse de Dark Kami'}
            >
              {enParole ? 'Arrêter' : 'Écouter'}
            </button>
          )}
          <button
            type="button"
            className={`dk-mini-btn${prefVoix.autoParole !== false ? ' is-speaking' : ''}`}
            aria-pressed={prefVoix.autoParole !== false}
            onClick={() => {
              const next = { ...prefVoix, autoParole: prefVoix.autoParole === false };
              setPrefVoix(next);
              ecrirePreferenceVoixLocale('dark', next);
              if (!next.autoParole) {
                stopJouteRef.current?.();
                arreterVoixKami();
                setEnParole(false);
              }
            }}
            title="Activer ou couper la réponse vocale neurale automatique"
          >
            {prefVoix.autoParole !== false ? '🎙 Auto' : '🔇 Muet'}
          </button>
          <button
            type="button"
            className="dk-mini-btn"
            aria-expanded={reglagesVoixOuverts}
            onClick={() => setReglagesVoixOuverts(o => !o)}
            title="Choisir la voix française locale et le débit de Dark Kami"
            aria-label="Réglages voix Dark Kami"
          >
            ⚙
          </button>
          {onBasculerPlaneteKami && (
            <button type="button" className="dk-mini-btn dk-mini-btn--pk" onClick={onBasculerPlaneteKami}>
              ✿ Planète Kami
            </button>
          )}
        </div>
      </header>

      {statutVoix && (
        <p className="dk-statut-voix" role="status">
          {statutVoix}
        </p>
      )}

      {carnetOuvert && (
        <CarnetMemoirePlanete
          persona="dark"
          memoire={memoire}
          onChange={setMemoire}
          onFermer={() => setCarnetOuvert(false)}
        />
      )}

      {reglagesVoixOuverts && (
        <div className="dk-voix-tiroir" role="region" aria-label="Réglages vocaux de Dark Kami">
          <div className="dk-voix-ligne">
            <label htmlFor="dk-voix-select">Voix</label>
            <select
              id="dk-voix-select"
              value={prefVoix.voixURI}
              onChange={e => {
                const next = { ...prefVoix, voixURI: e.target.value };
                setPrefVoix(next);
                ecrirePreferenceVoixLocale('dark', next);
              }}
            >
              <option value="">Dark Kami · voix studio</option>
              {voixLocales.map(v => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {urisVoixPreferees.has(v.voiceURI) ? `★ ${v.name}` : v.name}
                </option>
              ))}
            </select>
          </div>
          <div className="dk-voix-ligne">
            <span>Débit</span>
            {(['pose', 'naturel', 'vivant'] as const satisfies readonly RythmeKami[]).map(r => (
              <button
                key={r}
                aria-pressed={prefVoix.rythme === r}
                type="button"
                className={`dk-mini-btn${prefVoix.rythme === r ? ' is-speaking' : ''}`}
                onClick={() => {
                  const next = { ...prefVoix, rythme: r };
                  setPrefVoix(next);
                  ecrirePreferenceVoixLocale('dark', next);
                }}
              >
                {r === 'pose' ? 'Posé' : r === 'vivant' ? 'Vif' : 'Naturel'}
              </button>
            ))}
          </div>
          <div className="dk-voix-ligne" role="group" aria-label="Essais de voix">
            <span>Écouter</span>
            {([['ecoute', 'Fausse sieste'], ['porte-marche', 'Marché'], ['compliment-1', 'Gêne']] as const).map(([cle, titre]) => (
              <button
                key={cle}
                type="button"
                className="dk-mini-btn"
                onClick={() => {
                  const extrait = texteDark(cle);
                  lireDerniereRepliqueDark(extrait, undefined, true);
                  if (isStudioSoundEnabled()) {
                    setStatutVoix(`« ${extrait} »`);
                  }
                }}
              >{titre}</button>
            ))}
          </div>
          <span className="dk-voix-aucune">
            Les répliques enregistrées ont leur propre voix. Pour les réponses libres, Dark Kami utilise une voix française de cet appareil.
            {!voixLocales.length && ' Aucune voix française locale détectée.'}
          </span>
        </div>
      )}

      {/* Bandeau gag canonique si Dark Kami a fui avec sa valise — ne bloque jamais les offres */}
      {enFuite && (
        <div className="dk-fuite-bandeau" role="status">
          <div>
            <strong>VOUS AVEZ FAIT FUIR DARK KAMI</strong>
            <span>Motif : humiliation cosmique (rose intégral). Tes offres restent 100 % accessibles.</span>
          </div>
          <button
            type="button"
            className="dk-rappel-btn"
            onClick={() => {
              setEnFuite(false);
              setChakra(c => Math.max(15, c - 20));
              direEnScene(texteDark('retour-teleporte'), 'teleporte');
            }}
          >
            ⚡ Rappeler Dark Kami
          </button>
        </div>
      )}

      {/* Corps : Scène théâtrale illustrée (Porte Interdite physique + Visage papier-découpé) + Panneau d'interaction */}
      <div className="dk-stage-grid">
        <div className="dk-avatar-col">
          <div className="dk-theatre" data-pose={pose}>
            <button
              type="button"
              className="dk-claquette"
              onClick={() => {
                setOnglet('dialogue');
                jouerChoregraphie(CHOREGRAPHIE_ARRIVEE, 'dk-arrivee');
              }}
              title="Jouer la scène d'entrée de Dark Kami"
            >
              Premier contact
            </button>

            {/* La Porte Interdite physique debout sur la scène ! */}
            <button
              type="button"
              className="dk-porte-scene"
              onClick={() => {
                setTiroirPorte(t => !t);
                agirSurPorte('frapper');
              }}
              aria-label="Porte Interdite de Dark Kami"
              title="La Porte Interdite — toucher pour frapper"
            >
              <i aria-hidden="true">
                <b />
              </i>
            </button>

            <div className="dk-astre-cadre">
              <VisageDarkKami
                pose={pose}
                parle={enParole || boucheSilence}
                enFuite={enFuite}
                viseeCss={viseeCss}
                onCliquer={taquinerPlanete}
              />
            </div>
          </div>

          <div className="dk-porte-box">
            <div className="dk-porte-actions-row">
              <button
                type="button"
                className="dk-porte-btn"
                aria-expanded={tiroirPorte}
                onClick={() => setTiroirPorte(o => !o)}
              >
                Porte Interdite {tiroirPorte ? '▾' : '▸'}
              </button>
              <button
                type="button"
                className="dk-sleep-btn"
                onClick={() => {
                  const prochain = pose === 'dort' ? 'clin' : 'dort';
                  direEnScene(texteDark(prochain === 'dort' ? 'sieste' : 'reveil'), prochain);
                }}
              >
                {pose === 'dort' ? '👁️ Réveiller' : 'Sieste'}
              </button>
            </div>

            {tiroirPorte && (
              <div className="dk-choix-porte" role="group" aria-label="Actions devant la Porte Interdite">
                <button type="button" onClick={() => agirSurPorte('frapper')}>Frapper</button>
                <button type="button" onClick={() => agirSurPorte('poignee')}>La poignée</button>
                <button type="button" onClick={() => agirSurPorte('marche')}>Marché (2 sem.)</button>
                <button type="button" onClick={() => agirSurPorte('partir')}>S’éloigner</button>
              </div>
            )}
          </div>
        </div>

        <div className="dk-panel-col">
          <div className="dk-tabs" role="tablist" aria-label="Outils de Dark Kami">
            <button type="button" role="tab" aria-selected={onglet === 'dialogue'} className={onglet === 'dialogue' ? 'is-active' : ''} onClick={() => setOnglet('dialogue')}>
              Dialogue
            </button>
            <button type="button" role="tab" aria-selected={onglet === 'crayon'} className={onglet === 'crayon' ? 'is-active' : ''} onClick={() => setOnglet('crayon')}>
              ✒️ Crayon CV
            </button>
            <button type="button" role="tab" aria-selected={onglet === 'contrechamp'} className={onglet === 'contrechamp' ? 'is-active' : ''} onClick={() => setOnglet('contrechamp')}>
              Contrechamp
            </button>
            <button type="button" role="tab" aria-selected={onglet === 'casse-planetes'} className={onglet === 'casse-planetes' ? 'is-active' : ''} onClick={() => setOnglet('casse-planetes')}>
              Casse-Planètes
            </button>
          </div>

          {onglet === 'dialogue' && (
            <div className="dk-dialogue-zone">
              <p
                className={`dk-statut-moteur dk-statut-moteur--${etatMoteur.statut}`}
                data-moteur-dark={etatMoteur.statut}
                data-modele-charge={etatMoteur.modeleCharge ? 'oui' : 'non'}
                role="status"
              >
                <strong>
                  {etatMoteur.statut === 'pret'
                    ? 'Modèle local ONNX q4f16'
                    : etatMoteur.statut === 'chargement'
                      ? 'Chargement local'
                      : etatMoteur.statut === 'repli'
                        ? 'Repli déterministe'
                        : 'Moteur local prêt'}
                </strong>
                <span> · {etatMoteur.raison}</span>
              </p>

              <ol ref={filListRef} className="dk-fil" aria-live="polite">
                {bulles.slice(-24).map(b => (
                  <li
                    key={b.id}
                    className={`dk-bulle dk-bulle--${b.de}${b.enCours ? ' is-pending' : ''}`}
                    data-source-moteur={b.sourceMoteur ?? undefined}
                  >
                    <span className="dk-auteur">
                      {b.de === 'toi' ? 'Toi' : b.de === 'kami' ? '✿ Planète Kami (caméo)' : '◈ Dark Kami'}
                    </span>
                    <p>{b.texte}</p>
                    {b.navigation && (
                      <div className="dk-offres-liens">
                        <button
                          type="button"
                          className="dk-offre-pill dk-nav-pill"
                          onClick={() => {
                            const nav = b.navigation!;
                            if (nav.cible === 'planete-kami' && onBasculerPlaneteKami) {
                              onBasculerPlaneteKami();
                              return;
                            }
                            if (onNaviguerChateau) {
                              onNaviguerChateau(nav);
                              return;
                            }
                            location.hash = nav.href;
                          }}
                        >
                          ✦ {b.navigation.libelle}
                        </button>
                      </div>
                    )}
                    {b.offresIds && b.offresIds.length > 0 && (
                      <div className="dk-offres-liens">
                        {b.offresIds.map(id => {
                          const o = offresParId.get(id);
                          if (!o) return null;
                          return (
                            <a key={id} href={`#offre/${encodeURIComponent(id)}`} className="dk-offre-pill">
                              <strong>{o.entreprise.replace(/\s*\(fictif\)/gi, '')}</strong>
                              <span>{o.analyse.score} %</span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </li>
                ))}
              </ol>

              <div className="dk-chips" role="group" aria-label="Interactions rapides avec Dark Kami">
                {discoursRef.current.pistes?<><button type="button" disabled={enGeneration} onClick={()=>void envoyer('Compare les deux')}>Comparer</button><button type="button" disabled={enGeneration} onClick={()=>void envoyer('Et en France ?')}>France</button><button type="button" disabled={enGeneration} onClick={()=>void envoyer('En télétravail ?')}>À distance</button><button type="button" disabled={enGeneration} onClick={()=>void envoyer('Les suivantes')}>Suivantes</button><button type="button" disabled={enGeneration} onClick={()=>void envoyer('Sans filtre')}>Tout voir</button></>:<button type="button" disabled={enGeneration} onClick={()=>void envoyer('Ya du boulot ?')}>Ya du boulot ?</button>}
                {discoursRef.current.recit ? <>
                  <button type="button" disabled={enGeneration} onClick={() => void envoyer('À toi !')}>À ton tour</button>
                  <button type="button" disabled={enGeneration} onClick={() => void envoyer('Résume notre histoire')}>Notre histoire</button>
                </> : <button type="button" disabled={enGeneration} onClick={() => void envoyer('On invente une histoire ?')}>Une histoire</button>}
                <button type="button" disabled={enGeneration} onClick={() => void envoyer('Yo ! T’as passé une bonne journée ?')}>Papoter</button>
                <button type="button" disabled={enGeneration} onClick={() => void envoyer('Souviens-toi que je préfère le télétravail')}>+ Mémoire</button>
                <button type="button" disabled={enGeneration} onClick={() => void envoyer('Emmène-moi dans ma chambre')}>Passage Chambre</button>
                <button type="button" disabled={enGeneration} onClick={() => void envoyer('T’es adorable Dark Kami')}>Le taquiner</button>
                <button type="button" disabled={enGeneration} onClick={() => agirSurPorte('frapper')}>Toc toc Porte</button>
                <button type="button" disabled={enGeneration} onClick={() => void envoyer('Quelles sont mes 3 meilleures offres ?')}>Top 3 offres</button>
              </div>

              <form className="dk-form" onSubmit={surSubmit}>
                {MicroDark && (
                  <button
                    type="button"
                    className={`dk-mic-btn${ecouteMic ? ' is-listening' : ''}`}
                    onClick={basculerDicteeDark}
                    disabled={enGeneration}
                    aria-label={ecouteMic ? 'Arrêter la dictée vocale' : 'Parler au micro à Dark Kami'}
                    title={ecouteMic ? 'Arrêter la dictée' : 'Parler à Dark Kami'}
                  >
                    🎤
                  </button>
                )}
                <label className="sr-only" htmlFor="dk-input">Parler à Dark Kami</label>
                <input
                  id="dk-input"
                  type="text"
                  value={saisie}
                  onChange={e => setSaisie(e.target.value)}
                  placeholder={ecouteMic ? 'Je t’écoute… parle maintenant' : enGeneration ? 'Dark Kami répond…' : 'Parle à Dark Kami…'}
                />
                <button type="submit" disabled={!saisie.trim() || enGeneration}>
                  {enGeneration ? 'Envoi…' : 'Envoyer'}
                </button>
              </form>
            </div>
          )}

          {onglet === 'crayon' && (
            <div className="dk-crayon-zone">
              <p className="dk-sous-texte">
                Colle une phrase de CV ou de lettre : Dark Kami surligne les clichés en rouge et la réécrit au niveau studio.
              </p>
              <div className="dk-chips">
                {EXEMPLES_CV.map((ex, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setTexteCv(ex);
                      setDiagCv(analyserPhraseCvDarkKami(ex));
                      setCopieCv(false);
                    }}
                  >
                    Exemple {i + 1}
                  </button>
                ))}
              </div>
              <form className="dk-crayon-form" onSubmit={analyserCv}>
                <label className="sr-only" htmlFor="dk-cv-area">Phrase à relire par Dark Kami</label>
                <textarea
                  id="dk-cv-area"
                  rows={2}
                  value={texteCv}
                  onChange={e => setTexteCv(e.target.value)}
                  placeholder="Colle ici une phrase de ta candidature…"
                />
                <button type="submit" className="dk-btn-primary">Passer au Crayon impitoyable</button>
              </form>
              <div className="dk-diag">
                <p className="dk-diag-critique"><strong>Verdict :</strong> {diagCv.critique}</p>
                <div className="dk-comparer-cv">
                  <div className="dk-cv-avant">
                    <span>Surlignage du Crayon :</span>
                    <p className="dk-marques">
                      {diagCv.segmentsMarques.map((s, idx) =>
                        s.souligne ? <mark key={idx}>{s.texte}</mark> : <span key={idx}>{s.texte}</span>,
                      )}
                    </p>
                  </div>
                  <div className="dk-diag-prop">
                    <strong>Version studio :</strong>
                    <p>{diagCv.proposition}</p>
                    <button type="button" className="dk-mini-btn" onClick={() => void copierProposition()}>
                      {copieCv ? '✓ Copié' : 'Copier'}
                    </button>
                  </div>
                </div>
                {diagCv.conseils.length > 0 && (
                  <ul className="dk-diag-liste">
                    {diagCv.conseils.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                )}
              </div>
            </div>
          )}

          {onglet === 'contrechamp' && (
            <div className="dk-contrechamp-zone">
              <p className="dk-sous-texte">
                <em>Contrechamp d’ombre</em> — Une feuille d’animation glisse du pupitre. Dark Kami garde les yeux fermés… oriente la lampe.
              </p>
              <div className={`dk-contrechamp-scene${feuilleRattrapee ? ' est-revele' : ''}`}>
                <svg viewBox="0 0 320 130" className="dk-contrechamp-svg" aria-hidden="true">
                  <polygon
                    points={`40,14 ${120 + angleLampe * 1.9},130 ${30 + angleLampe * 1.1},130`}
                    fill="rgba(242, 213, 155, 0.14)"
                  />
                  <line x1="20" y1="112" x2="300" y2="112" stroke="rgba(242,213,155,0.45)" strokeWidth="2" />
                  <rect
                    x={feuilleRattrapee ? '194' : '212'}
                    y={feuilleRattrapee ? '74' : '88'}
                    width="42"
                    height="28"
                    rx="2"
                    transform={feuilleRattrapee ? 'rotate(-8 215 88)' : 'rotate(24 230 100)'}
                    fill="#f8f3ea"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                  />
                  <ellipse cx="122" cy="112" rx="34" ry="8" fill="rgba(4,4,12,0.85)" />
                  <path
                    d={
                      feuilleRattrapee
                        ? 'M140 108 C164 102, 180 94, 198 86 L206 90 C190 102, 170 110, 146 114 Z'
                        : 'M136 110 L152 111 L148 114 L134 113 Z'
                    }
                    fill="rgba(56, 189, 248, 0.42)"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                  />
                </svg>
                <p className="dk-contrechamp-legende">
                  {feuilleRattrapee
                    ? '« … C’est un courant d’air. Je ne touchais absolument pas à ton dessin. »'
                    : 'Dark Kami fait semblant de dormir pendant que la feuille glisse…'}
                </p>
              </div>
              <label className="dk-slider-label">
                <span>Angle de la lampe d’atelier : <strong>{angleLampe}°</strong></span>
                <input
                  type="range"
                  min={0}
                  max={90}
                  value={angleLampe}
                  onChange={e => {
                    const v = Number(e.target.value);
                    setAngleLampe(v);
                    setPose(v >= 44 ? 'clin' : 'dort');
                  }}
                />
              </label>
            </div>
          )}

          {onglet === 'casse-planetes' && (
            <CassePlanetesJeu onReaction={h => setPose(h)} />
          )}
        </div>
      </div>
    </section>
  );
}
