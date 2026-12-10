import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  analyserPhraseCvDarkKami,
  etatDiscoursInitial,
  repondreCerveauKami,
  type DiagnosticCvDarkKami,
  type EtatDiscoursKami,
  type HumeurCerveau,
  type NavigationChateauSuggeree,
} from '../../../shared/renaissance/cerveau-kami';
import {
  ecrireFilPlanetePersistant,
  lireFilPlanetePersistant,
  lireMemoirePlanetes,
  viderFilPlanetePersistant,
  type EtatMemoirePlanetes,
} from '../../../shared/renaissance/memoire-planetes';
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
  parlerVoixDarkKami,
  voixFrancaisesLocales,
  type CleVoixDarkKami,
} from '../utils/voix-kami';
import { CarnetMemoirePlanete } from './CarnetMemoirePlanete';
import { CassePlanetesJeu } from './CassePlanetesJeu';
import './dark-kami.css';

type OngletDark = 'dialogue' | 'crayon' | 'contrechamp' | 'casse-planetes';

type PoseDark =
  | 'repos'
  | 'arrive'
  | 'jauge'
  | 'baille'
  | 'ecoute'
  | 'demi-sourire'
  | 'clin'
  | 'fige'
  | 'lateral'
  | 'vexe'
  | 'pudique'
  | 'rose'
  | 'retour'
  | 'toc'
  | 'garde'
  | 'porte'
  | 'dort'
  | 'douce'
  | 'teleporte'
  | 'valise';

interface EtapePose {
  pose: PoseDark;
  ms?: number;
  replique?: string;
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
  texte:
    'Dark Kami. Tu peux rester discuter, me confier un souvenir dans le carnet ou me soumettre ton CV. Mais si on te demande, j’étais en pleine sieste — et ne touche pas à ma porte à gauche.',
};

function lireBullesDarkInitiales(): BulleDark[] {
  const sauv = lireFilPlanetePersistant('dark');
  if (sauv.length > 0) {
    return sauv.map(b => ({
      id: b.id,
      de: b.de === 'kami' ? 'kami' : b.de === 'toi' ? 'toi' : 'dark',
      texte: b.texte,
      ...(b.offresIds ? { offresIds: b.offresIds } : {}),
    }));
  }
  return [INTRO_DARK_BULLE];
}

const EXEMPLES_CV = [
  'Je me permets de vous écrire car je suis très motivée et passionnée par l’animation.',
  'Je suis à la recherche d’un poste d’animatrice 2D polyvalente et dynamique.',
  'Animatrice cut-out sur Wakfu et Bestiale, je travaille sous Toon Boom Harmony.',
] as const;

const REPLIQUES_FUITE_TRIGGER = 3;

const CHOREGRAPHIE_ARRIVEE: ChoregraphieDark = {
  immobile: 'demi-sourire',
  texteFinal: 'Dark Kami. Tu peux rester. Mais si on te demande, j’étais en pleine sieste.',
  etapes: [
    { pose: 'arrive', ms: 540, replique: '… Tu as choisi ma planète ?' },
    { pose: 'jauge', ms: 560 },
    { pose: 'baille', ms: 900 },
    { pose: 'ecoute', ms: 520, replique: 'Dark Kami. Tu peux rester. Mais si on te demande, j’étais en pleine sieste.' },
    { pose: 'demi-sourire', ms: 640 },
    { pose: 'repos' },
  ],
};

function choregraphieCompliment(insiste: boolean): ChoregraphieDark {
  const texteFinal = insiste
    ? 'Tu recommences ? C’est un phénomène astronomique parfaitement normal. Voilà.'
    : 'C’est la température de mon atmosphère ! … Voilà. On parlait de quoi ?';
  return {
    immobile: 'rose',
    texteFinal,
    etapes: [
      { pose: 'fige', ms: 480, replique: insiste ? '… Encore ?' : 'Adorable. Moi ?' },
      { pose: 'lateral', ms: 480 },
      { pose: 'vexe', ms: 560 },
      { pose: 'pudique', ms: 620, replique: 'Regarde ailleurs deux secondes.' },
      { pose: 'rose', ms: 1650, replique: texteFinal },
      { pose: 'retour', ms: 820 },
      { pose: 'repos' },
    ],
  };
}

function choregraphiePorte(geste: GestePorte, deuxieme: boolean): ChoregraphieDark {
  if (geste === 'partir') {
    return {
      immobile: 'demi-sourire',
      texteFinal: 'Merci. Enfin… le paillasson te remercie. On retourne à notre discussion ?',
      etapes: [
        { pose: 'demi-sourire', ms: 780, replique: 'Merci. Enfin… le paillasson te remercie. On retourne à notre discussion ?' },
        { pose: 'repos' },
      ],
    };
  }
  const textes: Record<Exclude<GestePorte, 'partir'>, string> = {
    frapper: deuxieme
      ? 'J’ai compté les coups. Toujours la même porte. Toujours fermée.'
      : 'Tu peux frapper. Ça lui fait sa sortie de la journée. Pour entrer… non.',
    poignee: 'La poignée fonctionne très bien. C’est le portier qui dit non.',
    marche: 'Deux semaines de tranquillité ? Tentant. Trois ? … Non. Je garde ma porte.',
  };
  return {
    immobile: 'garde',
    texteFinal: textes[geste],
    etapes: [
      {
        pose: geste === 'marche' ? 'jauge' : 'toc',
        ms: 430,
        replique: geste === 'marche' ? 'Je t’écoute. Un marché, tu dis ?' : '… J’ai entendu ça.',
      },
      { pose: 'lateral', ms: 400 },
      { pose: 'garde', ms: 1450, replique: textes[geste] },
      { pose: 'porte' },
    ],
  };
}

function convertirHumeurEnPose(h: HumeurCerveau): PoseDark {
  switch (h) {
    case 'rose':
      return 'rose';
    case 'porte':
      return 'garde';
    case 'vexe':
      return 'vexe';
    case 'clin':
      return 'clin';
    case 'dort':
      return 'dort';
    case 'teleporte':
      return 'teleporte';
    case 'valise':
      return 'valise';
    case 'douce':
      return 'douce';
    case 'contente':
      return 'demi-sourire';
    case 'jauge':
      return 'jauge';
    default:
      return 'repos';
  }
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
          <radialGradient id={`${uid}-corps`} cx="33%" cy="24%" r="82%">
            <stop offset="0%" stopColor="#3b363b" />
            <stop offset="40%" stopColor="#1b1921" />
            <stop offset="75%" stopColor="#0d0c12" />
            <stop offset="100%" stopColor="#040407" />
          </radialGradient>
          <radialGradient id={`${uid}-rose`} cx="32%" cy="24%" r="78%">
            <stop offset="0%" stopColor="#ffe5ef" />
            <stop offset="58%" stopColor="#ff8ec0" />
            <stop offset="100%" stopColor="#c44d82" />
          </radialGradient>
          <linearGradient id={`${uid}-anneau`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#71553c" />
            <stop offset="42%" stopColor="#f8e4b7" />
            <stop offset="64%" stopColor="#d3a768" />
            <stop offset="100%" stopColor="#574234" />
          </linearGradient>
          <linearGradient id={`${uid}-reflet`} x1="0.12" y1="0.12" x2="0.88" y2="0.86">
            <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.42" />
            <stop offset="38%" stopColor="#fff2cf" stopOpacity="0" />
            <stop offset="76%" stopColor="#38bdf8" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#04030a" stopOpacity="0.54" />
          </linearGradient>
          <pattern id={`${uid}-grain`} width="15" height="11" patternUnits="userSpaceOnUse">
            <path d="m2 3 2-.4m4 5 1.3-.2" stroke="#fff9e9" strokeOpacity="0.18" strokeWidth="0.7" strokeLinecap="round" />
            <circle cx="12" cy="5" r="0.6" fill="#7dd3fc" opacity="0.16" />
          </pattern>
          <clipPath id={`${uid}-masque`}>
            <circle cx="150" cy="118" r="73" />
          </clipPath>
        </defs>

        {/* Ombre portée au sol */}
        <g className="dk-ombre">
          <ellipse cx="151" cy="216" rx="58" ry="6.5" fill="#030208" opacity="0.52" />
          <ellipse cx="151" cy="215" rx="36" ry="3.4" fill="#38bdf8" opacity="0.14" />
        </g>

        <g className="dk-flotte">
          <g className="dk-bascule">
            {/* Passe arrière de l'anneau d'éclipse */}
            {!rose && (
              <ellipse
                cx="150"
                cy="119"
                rx="108"
                ry="28"
                transform="rotate(-15 150 119)"
                fill="none"
                stroke={grad('anneau')}
                strokeWidth="7.5"
                strokeDasharray={pose === 'teleporte' ? '14 8' : undefined}
                opacity="0.82"
              />
            )}

            {/* Couronne solaire d'Éclipse & ondes audio-réactives Carbon */}
            <g className="dk-couronne-eclipse" aria-hidden="true">
              <circle
                className="dk-halo-externe"
                cx="150"
                cy="118"
                r="92"
                fill="none"
                stroke={rose ? '#ff8ec0' : '#f5d596'}
                strokeOpacity="0.22"
                strokeWidth="1.6"
                strokeDasharray="6 10"
              />
              <circle
                className="dk-halo-onde-voix"
                cx="150"
                cy="118"
                r="82"
                fill="none"
                stroke={rose ? '#fda4af' : '#fbbf24'}
                strokeOpacity="0.45"
                strokeWidth="2.4"
              />
              <circle cx="62" cy="96" r="2.1" fill="#fde68a" opacity="0.75" />
              <circle cx="238" cy="134" r="2.4" fill="#38bdf8" opacity="0.7" />
              <circle cx="216" cy="68" r="1.8" fill="#fde68a" opacity="0.65" />
            </g>

            {/* Halo de découpe papier + Sphère principale */}
            <circle cx="150" cy="119" r="75.2" fill="#38bdf8" opacity={rose ? '0.08' : '0.16'} />
            <circle
              cx="150"
              cy="118"
              r="73"
              fill={grad(rose ? 'rose' : 'corps')}
              stroke={rose ? '#ffd6e8' : '#e5cba0'}
              strokeWidth="2.4"
            />
            <circle className="dk-fard" cx="150" cy="118" r="72" fill={grad('rose')} />

            {/* Grain papier découpé, croissant de lumière et cratères lunaires */}
            {!rose && (
              <g clipPath={grad('masque')}>
                <circle cx="150" cy="118" r="72" fill={grad('reflet')} />
                <circle cx="150" cy="118" r="72" fill={grad('grain')} />
                <g fill="none" strokeLinecap="round">
                  <path d="M84 87Q99 48 147 48" stroke="#ffedcc" strokeWidth="2.4" opacity="0.82" />
                  <path d="M93 151Q125 190 178 173M104 160Q141 188 177 177" stroke="#7dd3fc" strokeWidth="1" opacity="0.42" />
                  <path d="M79 100Q89 81 109 72M183 60q24 11 29 34" stroke="#b69fd6" strokeWidth="1.1" opacity="0.36" />
                </g>
              </g>
            )}
            <g clipPath={grad('masque')} fill="none" strokeLinecap="round">
              <path d="M95 82q14-24 39-27" stroke="#ffffff" strokeOpacity={rose ? '0.52' : '0.26'} strokeWidth="4.5" />
              <g fill={rose ? '#9e3b68' : '#090714'} stroke="none" opacity="0.28">
                <ellipse cx="93" cy="116" rx="5" ry="8" />
                <circle cx="102" cy="102" r="2.8" />
                <ellipse cx="201" cy="85" rx="7" ry="4" transform="rotate(38 201 85)" />
                <circle cx="207" cy="97" r="2.3" />
              </g>
            </g>

            {/* Petite fleur d'humiliation cosmique en pose Rose Intégral */}
            {rose && (
              <g className="dk-fleur-humiliation" transform="translate(98 70)">
                {[0, 72, 144, 216, 288].map(a => (
                  <ellipse
                    key={a}
                    cx="0"
                    cy="-6.5"
                    rx="3.2"
                    ry="5.2"
                    transform={`rotate(${a})`}
                    fill="#fff0f6"
                    stroke="#a74777"
                    strokeWidth="0.9"
                  />
                ))}
                <circle r="3.1" fill="#fde047" />
              </g>
            )}

            {/* Joues réactives */}
            <g className="dk-joues" fill={rose ? '#ff3b8d' : '#fb7185'}>
              <ellipse cx="109" cy="137" rx="10.5" ry="5.2" />
              <ellipse cx="191" cy="137" rx="10.5" ry="5.2" />
            </g>

            {/* Yeux découpés avec paupières courbes, clin d'œil ou sommeil */}
            {pose === 'dort' || pose === 'baille' ? (
              <g fill="none" stroke={rose ? '#591638' : '#f8f1df'} strokeWidth="3.2" strokeLinecap="round">
                <path d="M115 117 Q127 124 139 116" />
                <path d="M161 116 Q173 124 185 117" />
              </g>
            ) : (
              <g className="dk-regard">
                {[127, 173].map((x, i) => {
                  if (i === 1 && pose === 'clin') {
                    return (
                      <path
                        key={x}
                        d="M161 117 Q173 108 185 117"
                        fill="none"
                        stroke="#fbe2af"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                    );
                  }
                  const ouverture = `M${x - 12} 111q13 3 24-2 1 18-12 18-12-1-12-16z`;
                  return (
                    <g key={x} className={`dk-oeil oeil-${i}`} style={{ transformOrigin: `${x}px 117px` }}>
                      {!rose && (
                        <>
                          <clipPath id={`${uid}-oeil-${i}`}>
                            <path d={ouverture} />
                          </clipPath>
                          <path d={ouverture} fill="#fff8ea" stroke="#120e24" strokeWidth="1.6" />
                        </>
                      )}
                      <g clipPath={rose ? undefined : grad(`oeil-${i}`)}>
                        <g className="dk-iris-pose">
                          <g className="dk-pupille">
                            <ellipse cx={x} cy="117" rx={rose ? 8 : 7.2} ry={rose ? 12.5 : 8.6} fill={rose ? '#591638' : '#16112b'} />
                            <circle cx={x + 1.5} cy="118.5" r={rose ? 3.2 : 3.4} fill={rose ? '#ad2e6c' : '#38bdf8'} opacity="0.55" />
                            <circle cx={x - 2.6} cy="113.4" r={rose ? 3.3 : 2.5} fill="#ffffff" />
                          </g>
                        </g>
                      </g>
                      {!rose && (
                        <path
                          d={`M${x - 12} 111q13 2 24-2`}
                          fill="none"
                          stroke="#fbe2af"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {/* Sourcils épais et expressifs (signature de caractère Dark Kami) */}
            <g
              className="dk-sourcils"
              fill="none"
              stroke={rose ? '#591638' : '#f6dfb2'}
              strokeWidth={rose ? 2.8 : 4.3}
              strokeLinecap="round"
            >
              <path
                className="sourcil-g"
                d={rose ? 'M117 99Q126 93 134 98' : 'M115 101Q125 99 136 105'}
                style={{ transformOrigin: '126px 103px' }}
              />
              <path
                className="sourcil-d"
                d={rose ? 'M165 98Q174 93 183 100' : 'M163 103Q174 96 185 97'}
                style={{ transformOrigin: '175px 101px' }}
              />
            </g>

            {/* Zzz de fausse sieste */}
            {(pose === 'dort' || pose === 'baille') && (
              <g className="dk-sommeil" fill="#fbe2af" fontFamily="Georgia, serif" fontStyle="italic">
                <text x="206" y="84" fontSize="17">z</text>
                <text x="220" y="70" fontSize="24">Z</text>
              </g>
            )}

            {/* Bouches : moue blasée, demi-sourire caché en coin, bâillement ou parole synchronisée */}
            <path
              className="dk-moue"
              d={rose ? 'M140 139q5 7 10 1 6 6 11-1' : 'M142 139q7 2 15-2'}
              fill="none"
              stroke={rose ? '#591638' : '#f6dfb2'}
              strokeWidth="3.1"
              strokeLinecap="round"
            />
            <path
              className="dk-sourire-cache"
              d="M141 138q7 5 14 0l4-3.2"
              fill="none"
              stroke={rose ? '#591638' : '#fbe2af'}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <g className="dk-bouche">
              <ellipse cx="150" cy="140" rx="9.5" ry="10.2" fill="#3a1c33" stroke="#fbe2af" strokeWidth="1.4" />
              <path d="M144 144.5q6-3.8 12-0.8-5 6.8-12 0.8" fill="#fb7185" />
            </g>

            {/* Hachures d'embarras */}
            <g className="dk-embarras" fill="none" stroke={rose ? '#9d174d' : '#fb7185'} strokeWidth="1.7" strokeLinecap="round">
              <path d="m103 138 3-5m3.5 6 3-6m74 5 3-5m3.5 6 3-6" />
            </g>

            {/* Ruban kawaii humiliant en pose Rose OU passe avant de l'anneau doré d'éclipse */}
            {rose ? (
              <g transform="translate(192 66) rotate(24)" fill="#ff5ca1" stroke="#9d174d" strokeWidth="2">
                <path d="M0 0Q-22-22-19 3T0 2Q23 21 19-5T0 0" />
                <circle r="4.2" fill="#fde68a" />
              </g>
            ) : (
              <g fill="none" strokeLinecap="round">
                <path d="M48 146C50 165 118 159 175 144S258 111 252 97" stroke="#080612" strokeWidth="9.4" opacity="0.65" />
                <path d="M48 145C50 164 118 158 175 143S258 110 252 97" stroke={grad('anneau')} strokeWidth="6.6" />
                <path d="M57 152Q83 157 128 146M214 126q15-8 22-15" stroke="#fff9e6" strokeWidth="1.5" />
              </g>
            )}

            {/* Pieds cartoon éphémères pour l'entrée au coup de pied comique (Bible PR #97) */}
            {pose === 'arrive' && (
              <g className="dk-pieds-cartoon">
                <path d="M126 184 L112 204" stroke="#f8e4b7" strokeWidth="4.2" strokeLinecap="round" />
                <ellipse cx="106" cy="206" rx="11" ry="6" transform="rotate(-18 106 206)" fill="#1b1921" stroke="#f8e4b7" strokeWidth="2" />
                <path d="M168 182 L196 192" stroke="#f8e4b7" strokeWidth="4.2" strokeLinecap="round" />
                <ellipse cx="203" cy="193" rx="12" ry="6.2" transform="rotate(14 203 193)" fill="#1b1921" stroke="#f8e4b7" strokeWidth="2" />
                <polygon points="222,186 227,192 235,190 229,197 233,204 225,200 219,205 221,197 215,192 222,192" fill="#fde047" />
              </g>
            )}

            {/* Mini valise gag lors d'une fuite */}
            {(enFuite || pose === 'valise') && (
              <g transform="translate(202 146) rotate(-8)">
                <rect x="0" y="7" width="34" height="23" rx="4" fill="#1e293b" stroke="#fbe2af" strokeWidth="2" />
                <path d="M11 7 V2 H23 V7" stroke="#fbe2af" strokeWidth="2" />
                <line x1="17" y1="7" x2="17" y2="30" stroke="#fbe2af" strokeWidth="1.4" opacity="0.7" />
              </g>
            )}
          </g>
        </g>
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
}: {
  offres: readonly OffreAnalysee[];
  onBasculerPlaneteKami?: () => void;
  onOuvrirPrisme?: () => void;
  onNaviguerChateau?: (nav: NavigationChateauSuggeree) => void;
}) {
  const [onglet, setOnglet] = useState<OngletDark>('dialogue');
  const [pose, setPose] = useState<PoseDark>('jauge');
  const [chakra, setChakra] = useState(100);
  const [enFuite, setEnFuite] = useState(false);
  const [nbCompliments, setNbCompliments] = useState(0);
  const [nbCoupsPorte, setNbCoupsPorte] = useState(0);
  const [tiroirPorte, setTiroirPorte] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [viseeCss, setViseeCss] = useState('translate(0px, 0px)');
  const [ecouteMic, setEcouteMic] = useState(false);
  const [memoire, setMemoire] = useState<EtatMemoirePlanetes>(() => lireMemoirePlanetes());
  const [carnetOuvert, setCarnetOuvert] = useState(false);

  // Voix française locale fidèle (zéro pitch robotisé) + impulsion labiale
  const [enParole, setEnParole] = useState(false);
  const [boucheSilence, setBoucheSilence] = useState(false);
  const [statutVoix, setStatutVoix] = useState('');
  const [reglagesVoixOuverts, setReglagesVoixOuverts] = useState(false);
  const [jouteEnCours, setJouteEnCours] = useState(false);
  const stopJouteRef = useRef<(() => void) | null>(null);
  const [voixLocales, setVoixLocales] = useState<SpeechSynthesisVoice[]>(() => voixFrancaisesLocales());
  const [prefVoix, setPrefVoix] = useState(() => lirePreferenceVoixLocale('dark'));
  const emotionCouranteRef = useRef<EmotionKami>('douce');
  const dicteeRef = useRef<DicteeDark | null>(null);
  const timerBoucheRef = useRef<number | undefined>(undefined);
  const MicroDark = useMemo(dicteeDarkDisponible, []);

  const [bulles, setBulles] = useState<BulleDark[]>(lireBullesDarkInitiales);

  // Crayon Impitoyable (Coach CV avec surlignage inline)
  const [texteCv, setTexteCv] = useState<string>(EXEMPLES_CV[0]);
  const [diagCv, setDiagCv] = useState<DiagnosticCvDarkKami>(() => analyserPhraseCvDarkKami(EXEMPLES_CV[0]));
  const [copieCv, setCopieCv] = useState(false);

  // Contrechamp d'Ombre (Genesis VIII)
  const [angleLampe, setAngleLampe] = useState(18);
  const feuilleRattrapee = angleLampe >= 44;

  const timersPoseRef = useRef<number[]>([]);
  const demandeRef = useRef<Demande | null>(null);
  const discoursRef = useRef<EtatDiscoursKami>(etatDiscoursInitial());
  const memoireRef = useRef<EtatMemoirePlanetes>(memoire);
  memoireRef.current = memoire;
  const tourRef = useRef(0);
  const filListRef = useRef<HTMLOListElement | null>(null);
  const lexique = useMemo(() => lexiqueOffres(offres), [offres]);
  const offresParId = useMemo(() => new Map(offres.map(o => [o.id, o])), [offres]);

  const viderTimersPose = useCallback(() => {
    for (const id of timersPoseRef.current) window.clearTimeout(id);
    timersPoseRef.current = [];
  }, []);

  useEffect(() => () => {
    viderTimersPose();
    window.clearTimeout(timerBoucheRef.current);
    dicteeRef.current?.abort();
    stopJouteRef.current?.();
    arreterVoixKami();
  }, [viderTimersPose]);

  useEffect(() => {
    const aSauver = bulles.filter(b => b.id !== 'intro-dk');
    ecrireFilPlanetePersistant(
      'dark',
      aSauver.map(b => ({
        id: b.id,
        de: b.de,
        texte: b.texte,
        heure: '',
        ...(b.offresIds ? { offresIds: b.offresIds } : {}),
      })),
    );
  }, [bulles]);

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
    const maj = () => setVoixLocales(voixFrancaisesLocales());
    maj();
    window.speechSynthesis.addEventListener('voiceschanged', maj);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', maj);
  }, []);

  useEffect(() => {
    const el = filListRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [bulles, onglet]);

  useEffect(() => {
    if (chakra >= 100) return;
    const id = window.setInterval(() => {
      setChakra(c => Math.min(100, c + 6));
    }, 3200);
    return () => window.clearInterval(id);
  }, [chakra]);

  const lireDerniereRepliqueDark = useCallback(
    (texte: string, emotionExplicite?: EmotionKami, forcerLecture = false, cleNeuraleDark?: CleVoixDarkKami) => {
      setStatutVoix('');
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
        cleNeuraleDark,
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
    (chore: ChoregraphieDark, idBullePrefix: string, cleVoix?: CleVoixDarkKami) => {
      viderTimersPose();
      const reduit =
        typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      const idBulle = `${idBullePrefix}-${Date.now()}-${Math.random()}`;

      if (prefVoix.autoParole !== false) {
        lireDerniereRepliqueDark(chore.texteFinal, undefined, true, cleVoix);
      }

      if (reduit) {
        setPose(chore.immobile);
        setBulles(prev => [...prev.slice(-12), { id: idBulle, de: 'dark', texte: chore.texteFinal }]);
        return;
      }

      const premiereReplique = chore.etapes[0]?.replique ?? chore.texteFinal;
      setBulles(prev => [...prev.slice(-12), { id: idBulle, de: 'dark', texte: premiereReplique }]);

      let cumul = 0;
      chore.etapes.forEach(etape => {
        const t = window.setTimeout(() => {
          setPose(etape.pose);
          if (etape.replique) {
            setBulles(prev => prev.map(b => (b.id === idBulle ? { ...b, texte: etape.replique! } : b)));
          }
        }, cumul);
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
    setOnglet('dialogue');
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

  const envoyer = (texteBrut: string, vocal = false) => {
    const t = texteBrut.trim();
    if (!t) return;
    setSaisie('');
    setStatutVoix('');
    viderTimersPose();
    if (enFuite) setEnFuite(false);

    const historiqueReponses = bulles.filter(b => b.de === 'dark').map(b => b.texte);
    const historiqueEchanges: Array<{ question: string; reponse: string; offresIds?: readonly string[] }> = [];
    bulles.forEach((b, idx) => {
      const prec = bulles[idx - 1];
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

    // Chorégraphie évolutive sur les compliments (1er → déni thermique, 2e → phénomène astronomique, 3e → valise !)
    if (rep.humeur === 'rose') {
      const prochain = nbCompliments + 1;
      setNbCompliments(prochain);
      if (prochain >= REPLIQUES_FUITE_TRIGGER) {
        setEnFuite(true);
        setNbCompliments(0);
        setPose('valise');
        if (prefVoix.autoParole !== false) {
          lireDerniereRepliqueDark('fuite-valise', 'surprise', true, 'fuite-valise');
        }
        setBulles(prev => [
          ...prev.slice(-38),
          { id: `u-${Date.now()}`, de: 'toi', texte: t },
          {
            id: `d-fuite-${Date.now()}`,
            de: 'dark',
            texte: 'C’EST TROP ! J’actualise mon CV, je cherche une orbite moins embarrassante ! (Je prends ma valise.)',
          },
        ]);
        return;
      }
      setBulles(prev => [...prev.slice(-38), { id: `u-${Date.now()}`, de: 'toi', texte: t }]);
      jouerChoregraphie(choregraphieCompliment(prochain >= 2), 'dk-rose');
      if (rep.cameo) {
        window.setTimeout(() => {
          setBulles(prev => [
            ...prev.slice(-39),
            { id: `c-${Date.now()}`, de: 'kami', texte: rep.cameo!.texte },
          ]);
        }, 900);
      }
      return;
    }

    setPose(convertirHumeurEnPose(rep.humeur));
    pulserParoleSilencieuse();
    if (vocal || prefVoix.autoParole !== false) {
      lireDerniereRepliqueDark(rep.texteOral, rep.emotionVisage, true);
    }
    setBulles(prev => {
      const next: BulleDark[] = [
        ...prev,
        { id: `u-${Date.now()}-${Math.random()}`, de: 'toi', texte: t },
        {
          id: `d-${Date.now()}-${Math.random()}`,
          de: 'dark',
          texte: rep.texte,
          offresIds: rep.offresIds.slice(0, 3),
          ...(rep.navigationChateau ? { navigation: rep.navigationChateau } : {}),
        },
      ];
      if (rep.cameo) {
        next.push({
          id: `c-${Date.now()}-${Math.random()}`,
          de: rep.cameo.de === 'kami' ? 'kami' : 'dark',
          texte: rep.cameo.texte,
        });
      }
      return next.slice(-40);
    });

    if (rep.action === 'ouvrir-prisme' && onOuvrirPrisme) {
      onOuvrirPrisme();
    }
    if (rep.coachCv) {
      setDiagCv(rep.coachCv);
    }
  };

  const reinitialiserDiscussionDark = () => {
    viderTimersPose();
    arreterVoixKami();
    setEnParole(false);
    setStatutVoix('');
    viderFilPlanetePersistant('dark');
    discoursRef.current = etatDiscoursInitial();
    demandeRef.current = null;
    tourRef.current = 0;
    setPose('jauge');
    setBulles([INTRO_DARK_BULLE]);
  };

  const basculerDicteeDark = () => {
    if (ecouteMic) {
      dicteeRef.current?.stop();
      return;
    }
    if (!MicroDark) return;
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
        if (final.trim()) envoyer(final, true);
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
    envoyer(saisie);
  };

  const taquinerPlanete = () => {
    if (enFuite) {
      setEnFuite(false);
      setChakra(c => Math.max(12, c - 20));
      setPose('vexe');
      setBulles(prev => [
        ...prev.slice(-12),
        {
          id: `r-${Date.now()}`,
          de: 'dark',
          texte: 'Bon… je suis revenu. Pas pour toi, juste parce que je refuse de laisser Planète Kami repeindre mon atelier en rose.',
        },
      ]);
      return;
    }
    if (pose === 'dort') {
      envoyer('Tu dors ?');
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
          <span className="dk-sur-titre">NEXUS / DIMENSION ÉCLIPSE</span>
          <h2>Dark Kami</h2>
          <p>Le gardien sarcastique de la face cachée.</p>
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
            {jouteEnCours ? '⏹ Stop Joute' : '⚔️ Joute Kami × Dark'}
          </button>
          <button
            type="button"
            className={`dk-mini-btn${carnetOuvert ? ' is-speaking' : ''}`}
            aria-expanded={carnetOuvert}
            onClick={() => setCarnetOuvert(o => !o)}
            title="Voir, compléter ou effacer la mémoire partagée"
          >
            🧠 Mémoire ({memoire.souvenirs.length})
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
              aria-label={enParole ? 'Arrêter la voix de Dark Kami' : 'Écouter la réponse avec la voix neurale de Dark Kami'}
            >
              🔊 {enParole ? 'Stop' : 'Voix Neurale'}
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
            <label htmlFor="dk-voix-select">Moteur vocal :</label>
            <select
              id="dk-voix-select"
              value={prefVoix.voixURI}
              onChange={e => {
                const next = { ...prefVoix, voixURI: e.target.value };
                setPrefVoix(next);
                ecrirePreferenceVoixLocale('dark', next);
              }}
            >
              <option value="">Studio Neural (Remy Baritone · 100 % humain, zéro robot)</option>
              {voixLocales.map(v => (
                <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>
              ))}
            </select>
          </div>
          <div className="dk-voix-ligne">
            <span>Débit :</span>
            {(['pose', 'naturel', 'vivant'] as const satisfies readonly RythmeKami[]).map(r => (
              <button
                key={r}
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
              setPose('teleporte');
              if (prefVoix.autoParole !== false) {
                parlerVoixDarkKami('retour-teleporte', {
                  accord: true,
                  onDebut: () => setEnParole(true),
                  onFin: () => setEnParole(false),
                });
              }
              setBulles(prev => [
                ...prev.slice(-12),
                {
                  id: `back-${Date.now()}`,
                  de: 'dark',
                  texte: 'Tch… téléportation forcée. Tu me dois une boîte d’aspirine et ZÉRO compliment.',
                },
              ]);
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
            <div className="dk-ciel" aria-hidden="true">
              <i /><i /><i /><i /><i />
            </div>
            <svg className="dk-trace" viewBox="0 0 300 245" aria-hidden="true">
              <path pathLength={1} d="M 18 156 Q 92 72 150 118" />
              <circle cx="24" cy="152" r="3" />
            </svg>
            <div className="dk-sol" aria-hidden="true" />
            <div className="dk-horizon" aria-hidden="true" />
            <span className="dk-scene-caption" aria-hidden="true">OBSERVATOIRE · FACE CACHÉE</span>

            <button
              type="button"
              className="dk-claquette"
              onClick={() => {
                setOnglet('dialogue');
                jouerChoregraphie(CHOREGRAPHIE_ARRIVEE, 'dk-arrivee');
              }}
              title="Jouer la scène d'entrée de Dark Kami"
            >
              <span aria-hidden="true">🎬</span> Premier contact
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
                🚪 Porte Interdite {tiroirPorte ? '▾' : '▸'}
              </button>
              <button
                type="button"
                className="dk-sleep-btn"
                onClick={() => {
                  const prochain = pose === 'dort' ? 'clin' : 'dort';
                  setPose(prochain);
                  if (prefVoix.autoParole !== false) {
                    parlerVoixDarkKami(prochain === 'dort' ? 'sieste' : 'reveil', {
                      onDebut: () => setEnParole(true),
                      onFin: () => setEnParole(false),
                    });
                  }
                }}
              >
                {pose === 'dort' ? '👁️ Réveiller' : '💤 Sieste'}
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
              💬 Dialogue
            </button>
            <button type="button" role="tab" aria-selected={onglet === 'crayon'} className={onglet === 'crayon' ? 'is-active' : ''} onClick={() => setOnglet('crayon')}>
              ✒️ Crayon CV
            </button>
            <button type="button" role="tab" aria-selected={onglet === 'contrechamp'} className={onglet === 'contrechamp' ? 'is-active' : ''} onClick={() => setOnglet('contrechamp')}>
              💡 Contrechamp
            </button>
            <button type="button" role="tab" aria-selected={onglet === 'casse-planetes'} className={onglet === 'casse-planetes' ? 'is-active' : ''} onClick={() => setOnglet('casse-planetes')}>
              💥 Casse-Planètes
            </button>
          </div>

          {onglet === 'dialogue' && (
            <div className="dk-dialogue-zone">
              <ol ref={filListRef} className="dk-fil" aria-live="polite">
                {bulles.slice(-24).map(b => (
                  <li key={b.id} className={`dk-bulle dk-bulle--${b.de}`}>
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
                <button type="button" onClick={() => envoyer('Yo ! T’as passé une bonne journée ?')}>Papoter</button>
                <button type="button" onClick={() => envoyer('Souviens-toi que je préfère le télétravail')}>+ Mémoire</button>
                <button type="button" onClick={() => envoyer('Emmène-moi dans ma chambre')}>Passage Chambre</button>
                <button type="button" onClick={() => envoyer('T’es adorable Dark Kami')}>Compliment (⚠️)</button>
                <button type="button" onClick={() => agirSurPorte('frapper')}>Toc toc Porte</button>
                <button type="button" onClick={() => envoyer('Quelles sont mes 3 meilleures offres ?')}>Top 3 offres</button>
              </div>

              <form className="dk-form" onSubmit={surSubmit}>
                {MicroDark && (
                  <button
                    type="button"
                    className={`dk-mic-btn${ecouteMic ? ' is-listening' : ''}`}
                    onClick={basculerDicteeDark}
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
                  placeholder={ecouteMic ? 'Je t’écoute… parle maintenant' : 'Discute librement, confie un souvenir ou demande un studio…'}
                />
                <button type="submit" disabled={!saisie.trim()}>Envoyer</button>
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
