import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  analyserPhraseCvDarkKami,
  repondreCerveauKami,
  type DiagnosticCvDarkKami,
  type HumeurCerveau,
} from '../../../shared/renaissance/cerveau-kami';
import { lexiqueOffres, type Demande } from '../../../shared/dialogue-planete';
import type { OffreAnalysee } from '../../../shared/types';
import { arreterVoixKami } from '../utils/voix-kami';
import './dark-kami.css';

type OngletDark = 'dialogue' | 'crayon' | 'contrechamp' | 'defense';

interface BulleDark {
  id: string;
  de: 'toi' | 'dark' | 'kami';
  texte: string;
  offresIds?: string[];
}

interface CibleDefense {
  id: number;
  voie: 0 | 1 | 2;
  y: number;
  type: 'kami' | 'retake';
  vitesse: number;
}

const EXEMPLES_CV = [
  'Je me permets de vous écrire car je suis très motivée et passionnée par l’animation.',
  'Je suis à la recherche d’un poste d’animatrice 2D polyvalente et dynamique.',
  'Animatrice cut-out sur Wakfu et Bestiale, je travaille sous Toon Boom Harmony.',
] as const;

const REPLIQUES_FUITE_TRIGGER = 3;

function parlerVoixDark(texte: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    arreterVoixKami();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texte.slice(0, 240));
    u.lang = 'fr-FR';
    u.rate = 0.96;
    u.pitch = 0.88;
    const voix = window.speechSynthesis.getVoices();
    const masculine = voix.find(
      v => /^fr/i.test(v.lang) && /thomas|nicolas|henri|paul|claude|antoine|male|homme/i.test(v.name),
    );
    const fr = masculine ?? voix.find(v => /^fr/i.test(v.lang));
    if (fr) u.voice = fr;
    window.speechSynthesis.speak(u);
  } catch {
    /* Synthèse vocale optionnelle */
  }
}

/**
 * Planète Dark Kami en obsidienne noire (`DARK_KAMI_BIBLE.md` + choix Nova 5 #730 : « tellement mieux en noir »).
 * Expressions vectorielles ultra-légères (0 canvas, 0 lag sur Redmi Note 11).
 */
function PlaneteDarkSvg({
  humeur,
  regard,
  onCliquer,
}: {
  humeur: HumeurCerveau;
  regard: { x: number; y: number };
  onCliquer: () => void;
}) {
  const estRose = humeur === 'rose';
  const estDort = humeur === 'dort';
  const estClin = humeur === 'clin';
  const estVexe = humeur === 'vexe' || humeur === 'porte';
  const estDouce = humeur === 'douce';
  const estTeleporte = humeur === 'teleporte';
  const estValise = humeur === 'valise';

  const px = Math.max(-4, Math.min(4, regard.x * 4));
  const py = Math.max(-3, Math.min(3, regard.y * 3));

  return (
    <button
      type="button"
      className={`dk-planete-btn is-${humeur}${estRose ? ' est-rose' : ''}${estTeleporte ? ' est-teleporte' : ''}${estValise ? ' est-valise' : ''}`}
      onClick={onCliquer}
      aria-label="Interagir avec Dark Kami"
      title={estDort ? 'Réveiller Dark Kami' : 'Taquiner Dark Kami'}
    >
      <svg className="dk-planete-svg" viewBox="0 0 220 190" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="dkSphereObsidienne" cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor={estRose ? '#ffb3db' : '#26233d'} />
            <stop offset="48%" stopColor={estRose ? '#ff6fb4' : '#0f0d1c'} />
            <stop offset="100%" stopColor={estRose ? '#cc3b82' : '#04040a'} />
          </radialGradient>
          <linearGradient id="dkAnneauGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={estRose ? '#ffe0f0' : '#38bdf8'} stopOpacity="0.92" />
            <stop offset="52%" stopColor="#f2d59b" stopOpacity="0.88" />
            <stop offset="100%" stopColor={estRose ? '#ff4d9a' : '#fb7185'} stopOpacity="0.82" />
          </linearGradient>
          <radialGradient id="dkAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={estRose ? '#ff6fb4' : '#38bdf8'} stopOpacity="0.40" />
            <stop offset="68%" stopColor={estRose ? '#ff4d9a' : '#f2d59b'} stopOpacity="0.10" />
            <stop offset="100%" stopColor="#05050c" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Aura d'éclipse */}
        <circle cx="110" cy="96" r="82" fill="url(#dkAura)" />

        {/* Anneau arrière d'éclipse */}
        <ellipse
          cx="110"
          cy="102"
          rx="92"
          ry="24"
          transform="rotate(-14 110 102)"
          stroke="url(#dkAnneauGrad)"
          strokeWidth="3.5"
          strokeDasharray={estTeleporte ? '12 7' : undefined}
          opacity="0.72"
        />

        {/* Sphère principale en obsidienne noire (ou rose intégral lors de la crise d'humiliation cosmique) */}
        <circle
          cx="110"
          cy="95"
          r="56"
          fill="url(#dkSphereObsidienne)"
          stroke={estRose ? '#ffd8ec' : 'rgba(242, 213, 155, 0.52)'}
          strokeWidth="1.8"
        />

        {/* Reflet croissant lunaire supérieur */}
        <path
          d="M72 64 C84 46, 128 43, 146 61"
          stroke={estRose ? 'rgba(255,255,255,0.62)' : 'rgba(56, 189, 248, 0.45)'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Joues roses (subtiles en temps normal, intenses en crise rose) */}
        <ellipse
          cx="77"
          cy="107"
          rx={estRose ? '11' : '6'}
          ry={estRose ? '6.5' : '3.2'}
          fill={estRose ? '#ff2a85' : '#fb7185'}
          opacity={estRose ? '0.68' : estDouce ? '0.3' : '0.12'}
        />
        <ellipse
          cx="143"
          cy="107"
          rx={estRose ? '11' : '6'}
          ry={estRose ? '6.5' : '3.2'}
          fill={estRose ? '#ff2a85' : '#fb7185'}
          opacity={estRose ? '0.68' : estDouce ? '0.3' : '0.12'}
        />

        {/* Yeux — mi-clos blasés, endormis, clin d'œil ou doux */}
        {estDort ? (
          <>
            <path d="M77 95 Q88 101 99 95" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M121 95 Q132 101 143 95" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
            <text x="158" y="54" fill="#f2d59b" fontSize="14" fontWeight="700" className="dk-zzz">z</text>
            <text x="171" y="40" fill="#38bdf8" fontSize="18" fontWeight="700" className="dk-zzz dk-zzz-2">Z</text>
          </>
        ) : (
          <>
            {/* Œil gauche */}
            <g>
              <ellipse cx="89" cy="95" rx="10.5" ry={estDouce ? '9.5' : '7.8'} fill="#f8fafc" />
              <circle cx={90 + px} cy={96 + py} r="5.2" fill={estRose ? '#7a1149' : '#0b1024'} />
              <circle cx={88 + px * 0.6} cy={93.5 + py * 0.6} r="2" fill={estRose ? '#ffffff' : '#38bdf8'} />
              {/* Paupière mi-close blasée */}
              {!estDouce && (
                <path
                  d={estVexe ? 'M77 88 L101 93 L101 84 L77 84 Z' : 'M77 89 L101 89 L101 84 L77 84 Z'}
                  fill={estRose ? '#ff6fb4' : '#0e0c1a'}
                />
              )}
            </g>

            {/* Œil droit (clin d'œil en mode clin) */}
            {estClin ? (
              <path d="M121 96 Q131 89 142 96" stroke="#f8fafc" strokeWidth="2.8" strokeLinecap="round" />
            ) : (
              <g>
                <ellipse cx="131" cy="95" rx="10.5" ry={estDouce ? '9.5' : '7.8'} fill="#f8fafc" />
                <circle cx={130 + px} cy={96 + py} r="5.2" fill={estRose ? '#7a1149' : '#0b1024'} />
                <circle cx={128 + px * 0.6} cy={93.5 + py * 0.6} r="2" fill={estRose ? '#ffffff' : '#38bdf8'} />
                {!estDouce && (
                  <path
                    d={estVexe ? 'M119 93 L143 88 L143 84 L119 84 Z' : 'M119 89 L143 89 L143 84 L119 84 Z'}
                    fill={estRose ? '#ff6fb4' : '#0e0c1a'}
                  />
                )}
              </g>
            )}
          </>
        )}

        {/* Sourcils asymétriques caractéristiques de Dark Kami */}
        <path
          d={estVexe ? 'M76 80 L100 86' : estRose ? 'M77 83 Q88 76 100 82' : 'M77 82 Q88 78 99 81'}
          stroke={estRose ? '#5e0a36' : '#f2d59b'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d={estVexe ? 'M120 86 L144 80' : estRose ? 'M120 82 Q132 76 143 83' : 'M121 79 Q132 72 144 77'}
          stroke={estRose ? '#5e0a36' : '#f2d59b'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Bouche : rictus narquois, moue vexée, sourire discret ou bouche en zig-zag gênée */}
        {estRose ? (
          <path d="M98 117 Q104 112 110 117 Q116 122 122 116" stroke="#5e0a36" strokeWidth="2.6" strokeLinecap="round" />
        ) : estVexe ? (
          <path d="M99 120 Q110 113 121 120" stroke="#f2d59b" strokeWidth="2.5" strokeLinecap="round" />
        ) : estDouce ? (
          <path d="M100 115 Q110 122 120 115" stroke="#f2d59b" strokeWidth="2.4" strokeLinecap="round" />
        ) : (
          <path d="M99 116 Q111 119 123 112" stroke="#f2d59b" strokeWidth="2.5" strokeLinecap="round" />
        )}

        {/* Vapeur de gêne en crise rose intégral */}
        {estRose && (
          <g stroke="#ffe0f0" strokeWidth="2" strokeLinecap="round" opacity="0.85">
            <path d="M52 68 Q46 58 54 50" />
            <path d="M168 68 Q174 58 166 50" />
          </g>
        )}

        {/* Mini valise gag lors d'une fuite */}
        {estValise && (
          <g transform="translate(154 114)">
            <rect x="0" y="6" width="26" height="18" rx="3" fill="#475569" stroke="#f2d59b" strokeWidth="1.6" />
            <path d="M8 6 V2 H18 V6" stroke="#f2d59b" strokeWidth="1.6" />
            <line x1="13" y1="6" x2="13" y2="24" stroke="#f2d59b" strokeWidth="1.2" opacity="0.65" />
          </g>
        )}

        {/* Devant de l'anneau d'éclipse (coupé par arc inférieur pour l'effet 3D) */}
        <path
          d="M24 114 A92 24 -14 0 0 198 86"
          stroke="url(#dkAnneauGrad)"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

/**
 * Scène Souveraine DARK KAMI (6e Dimension · Éclipse & Alter Ego Autonome).
 * - Dialogue intelligent zéro-pavé (`cerveau-kami.ts`), voix masculine optionnelle,
 * - Porte Interdite, Rose Intégral, Téléportation Chakra, Valise gag avec rappel immédiat,
 * - Crayon Impitoyable (Coach CV), Contrechamp d'Ombre (Genesis VIII), Auto Defense (Carnet #20).
 */
export function DarkKamiScene({
  offres,
  onBasculerPlaneteKami,
  onOuvrirPrisme,
}: {
  offres: readonly OffreAnalysee[];
  onBasculerPlaneteKami?: () => void;
  onOuvrirPrisme?: () => void;
}) {
  const [onglet, setOnglet] = useState<OngletDark>('dialogue');
  const [humeur, setHumeur] = useState<HumeurCerveau>('jauge');
  const [chakra, setChakra] = useState(100);
  const [enFuite, setEnFuite] = useState(false);
  const [nbCompliments, setNbCompliments] = useState(0);
  const [saisie, setSaisie] = useState('');
  const [regard, setRegard] = useState({ x: 0, y: 0 });
  const [bulles, setBulles] = useState<BulleDark[]>(() => [
    {
      id: 'intro-dk',
      de: 'dark',
      texte:
        'Bonsoir. Veuillez excuser l’interruption — j’ai mis Planète Kami en veille le temps qu’on travaille sérieusement. Donne un studio, un salaire ou une phrase de CV.',
    },
  ]);

  // Crayon Impitoyable (Coach CV)
  const [texteCv, setTexteCv] = useState<string>(EXEMPLES_CV[0]);
  const [diagCv, setDiagCv] = useState<DiagnosticCvDarkKami>(() => analyserPhraseCvDarkKami(EXEMPLES_CV[0]));
  const [copieCv, setCopieCv] = useState(false);

  // Contrechamp d'Ombre (Genesis VIII)
  const [angleLampe, setAngleLampe] = useState(18);
  const feuilleRattrapee = angleLampe >= 44;

  // Mini-jeu Auto Defense (Carnet #20)
  const [jeuActif, setJeuActif] = useState(false);
  const [scoreJeu, setScoreJeu] = useState(0);
  const [comboJeu, setComboJeu] = useState(0);
  const [viesJeu, setViesJeu] = useState(3);
  const [cibles, setCibles] = useState<CibleDefense[]>([]);
  const [flashVoie, setFlashVoie] = useState<number | null>(null);
  const nextCibleId = useRef(1);

  const demandeRef = useRef<Demande | null>(null);
  const tourRef = useRef(0);
  const filListRef = useRef<HTMLOListElement | null>(null);
  const lexique = useMemo(() => lexiqueOffres(offres), [offres]);
  const offresParId = useMemo(() => new Map(offres.map(o => [o.id, o])), [offres]);

  useEffect(() => {
    const el = filListRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [bulles, onglet]);

  // Recharge progressive du chakra
  useEffect(() => {
    if (chakra >= 100) return;
    const id = window.setInterval(() => {
      setChakra(c => Math.min(100, c + 6));
    }, 3200);
    return () => window.clearInterval(id);
  }, [chakra]);

  // Boucle légère du mini-jeu Auto Defense (active uniquement quand l'onglet et la partie tournent)
  useEffect(() => {
    if (!jeuActif || onglet !== 'defense') return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick++;
      setCibles(prev => {
        let manquees = 0;
        const suivantes = prev
          .map(c => ({ ...c, y: c.y + c.vitesse }))
          .filter(c => {
            if (c.y >= 96) {
              manquees++;
              return false;
            }
            return true;
          });
        if (manquees > 0) {
          setComboJeu(0);
          setViesJeu(v => {
            const nv = Math.max(0, v - manquees);
            if (nv === 0) setJeuActif(false);
            return nv;
          });
        }
        if (tick % 8 === 1 && suivantes.length < 5) {
          const voie = (Math.floor(Math.random() * 3) as 0 | 1 | 2);
          suivantes.push({
            id: nextCibleId.current++,
            voie,
            y: 4,
            type: Math.random() < 0.65 ? 'kami' : 'retake',
            vitesse: 5.5 + Math.random() * 3.5,
          });
        }
        return suivantes;
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [jeuActif, onglet]);

  const tirerVoie = (voie: 0 | 1 | 2) => {
    if (!jeuActif) return;
    setFlashVoie(voie);
    window.setTimeout(() => setFlashVoie(cur => (cur === voie ? null : cur)), 140);
    setCibles(prev => {
      const dansVoie = prev.filter(c => c.voie === voie).sort((a, b) => b.y - a.y);
      const cible = dansVoie[0];
      if (!cible) {
        setComboJeu(0);
        return prev;
      }
      setComboJeu(k => k + 1);
      setScoreJeu(s => s + (cible.type === 'kami' ? 25 : 15));
      return prev.filter(c => c.id !== cible.id);
    });
  };

  const demarrerDefense = () => {
    setScoreJeu(0);
    setComboJeu(0);
    setViesJeu(3);
    setCibles([]);
    setJeuActif(true);
    setHumeur('clin');
  };

  const envoyer = (texteBrut: string) => {
    const t = texteBrut.trim();
    if (!t) return;
    setSaisie('');
    if (enFuite) setEnFuite(false);

    const historiqueReponses = bulles.filter(b => b.de === 'dark').map(b => b.texte);
    const rep = repondreCerveauKami(t, {
      offres,
      persona: 'dark',
      tour: tourRef.current++,
      historiqueReponses,
      demandePrecedente: demandeRef.current,
      lexique,
    });
    if (rep.demande !== null) demandeRef.current = rep.demande;

    if (rep.humeur === 'teleporte') {
      setChakra(c => Math.max(0, c - 28));
    }

    let humeurFinale = rep.humeur;
    let declencheFuite = false;
    if (rep.humeur === 'rose') {
      const nextCompliments = nbCompliments + 1;
      setNbCompliments(nextCompliments);
      if (nextCompliments >= REPLIQUES_FUITE_TRIGGER) {
        declencheFuite = true;
        humeurFinale = 'valise';
      }
    }

    setHumeur(humeurFinale);
    setBulles(prev => {
      const next: BulleDark[] = [
        ...prev,
        { id: `u-${Date.now()}-${Math.random()}`, de: 'toi', texte: t },
        {
          id: `d-${Date.now()}-${Math.random()}`,
          de: 'dark',
          texte: declencheFuite
            ? 'C’EST TROP ! J’actualise mon CV, je cherche un employeur moins embarrassant ! (Je prends ma valise.)'
            : rep.texte,
          offresIds: rep.offresIds.slice(0, 3),
        },
      ];
      if (rep.cameo) {
        next.push({
          id: `c-${Date.now()}-${Math.random()}`,
          de: rep.cameo.de === 'kami' ? 'kami' : 'dark',
          texte: rep.cameo.texte,
        });
      }
      return next.slice(-14);
    });

    if (declencheFuite) {
      setEnFuite(true);
      setNbCompliments(0);
    }
    if (rep.coachCv) {
      setDiagCv(rep.coachCv);
    }
    if (rep.action === 'ouvrir-prisme' && onOuvrirPrisme) {
      /* On laisse Joanna décider de cliquer le lien sans saut brusque */
    }
  };

  const surSubmit = (e: FormEvent) => {
    e.preventDefault();
    envoyer(saisie);
  };

  const taquinerPlanete = () => {
    if (enFuite) {
      setEnFuite(false);
      setChakra(c => Math.max(10, c - 20));
      setHumeur('vexe');
      setBulles(prev => [
        ...prev.slice(-12),
        {
          id: `r-${Date.now()}`,
          de: 'dark',
          texte: 'Bon… je suis revenu. Pas pour toi, juste parce que personne d’autre ne trie ces offres correctement.',
        },
      ]);
      return;
    }
    if (humeur === 'dort') {
      envoyer('Tu dors ?');
    } else {
      const gestes = [
        'T’es vraiment adorable quand tu fronces les sourcils',
        'Ouvre ta Porte Interdite !',
        'Téléporte-toi ici',
        'Quelles sont mes meilleures offres ?',
      ];
      envoyer(gestes[tourRef.current % gestes.length]!);
    }
  };

  const analyserCv = (e: FormEvent) => {
    e.preventDefault();
    if (!texteCv.trim()) return;
    setDiagCv(analyserPhraseCvDarkKami(texteCv));
    setCopieCv(false);
    setHumeur('jauge');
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
        setRegard({
          x: ((e.clientX - r.left) / Math.max(r.width, 1) - 0.5) * 2,
          y: ((e.clientY - r.top) / Math.max(r.height, 1) - 0.5) * 2,
        });
      }}
      onPointerLeave={() => setRegard({ x: 0, y: 0 })}
    >
      {/* En-tête de cohérence PK / DK & Jauge de Chakra (canon Nova 5 #1034 & #1472) */}
      <header className="dk-header">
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
          {derniereBulleDark && (
            <button
              type="button"
              className="dk-mini-btn"
              onClick={() => parlerVoixDark(derniereBulleDark.texte)}
              aria-label="Écouter la voix grave de Dark Kami"
            >
              🔊 Voix
            </button>
          )}
          {onBasculerPlaneteKami && (
            <button type="button" className="dk-mini-btn dk-mini-btn--pk" onClick={onBasculerPlaneteKami}>
              ✿ Planète Kami
            </button>
          )}
        </div>
      </header>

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
              setHumeur('teleporte');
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

      {/* Corps : Planète obsidienne + Onglets de pouvoirs */}
      <div className="dk-stage-grid">
        <div className="dk-avatar-col">
          <PlaneteDarkSvg humeur={humeur} regard={regard} onCliquer={taquinerPlanete} />
          <div className="dk-porte-box">
            <button
              type="button"
              className="dk-porte-btn"
              onClick={() => {
                setOnglet('dialogue');
                envoyer('Ouvre ta Porte Interdite !');
              }}
            >
              🚪 Porte Interdite · Verrouillée
            </button>
            <button
              type="button"
              className="dk-sleep-btn"
              onClick={() => setHumeur(h => (h === 'dort' ? 'clin' : 'dort'))}
            >
              {humeur === 'dort' ? '👁️ Réveiller' : '💤 Faux sommeil'}
            </button>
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
            <button type="button" role="tab" aria-selected={onglet === 'defense'} className={onglet === 'defense' ? 'is-active' : ''} onClick={() => setOnglet('defense')}>
              🎯 Auto Defense
            </button>
          </div>

          {onglet === 'dialogue' && (
            <div className="dk-dialogue-zone">
              <ol ref={filListRef} className="dk-fil" aria-live="polite">
                {bulles.slice(-4).map(b => (
                  <li key={b.id} className={`dk-bulle dk-bulle--${b.de}`}>
                    <span className="dk-auteur">
                      {b.de === 'toi' ? 'Toi' : b.de === 'kami' ? '✿ Planète Kami (caméo)' : '◈ Dark Kami'}
                    </span>
                    <p>{b.texte}</p>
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

              <div className="dk-chips" role="group" aria-label="Questions rapides à Dark Kami">
                <button type="button" onClick={() => envoyer('Quelles sont mes 3 meilleures offres ?')}>Top 3 offres</button>
                <button type="button" onClick={() => envoyer('Quels sont les salaires publiés ?')}>Salaires</button>
                <button type="button" onClick={() => envoyer('Comment aller plus vite sur Harmony ?')}>Rythme Harmony</button>
                <button type="button" onClick={() => envoyer('T’es adorable Dark Kami')}>Compliment (⚠️)</button>
                <button type="button" onClick={() => envoyer('Téléporte-toi ici !')}>⚡ Chakra</button>
              </div>

              <form className="dk-form" onSubmit={surSubmit}>
                <label className="sr-only" htmlFor="dk-input">Parler à Dark Kami</label>
                <input
                  id="dk-input"
                  type="text"
                  value={saisie}
                  onChange={e => setSaisie(e.target.value)}
                  placeholder="Demande un studio, un salaire, un conseil ou taquine-le…"
                />
                <button type="submit" disabled={!saisie.trim()}>Envoyer</button>
              </form>
            </div>
          )}

          {onglet === 'crayon' && (
            <div className="dk-crayon-zone">
              <p className="dk-sous-texte">
                Colle une phrase de CV ou de lettre : Dark Kami repère les clichés et la réécrit au niveau studio.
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
                <div className="dk-diag-prop">
                  <strong>Version studio :</strong>
                  <p>{diagCv.proposition}</p>
                  <button type="button" className="dk-mini-btn" onClick={() => void copierProposition()}>
                    {copieCv ? '✓ Copié' : 'Copier'}
                  </button>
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
                  {/* Cône de lampe */}
                  <polygon
                    points={`40,14 ${120 + angleLampe * 1.9},130 ${30 + angleLampe * 1.1},130`}
                    fill="rgba(242, 213, 155, 0.14)"
                  />
                  {/* Pupitre */}
                  <line x1="20" y1="112" x2="300" y2="112" stroke="rgba(242,213,155,0.45)" strokeWidth="2" />
                  {/* Feuille qui glisse */}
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
                  {/* Ombre projetée de Dark Kami — sa main d'ombre rattrape secrètement la feuille quand angle >= 44° */}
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
                    setHumeur(v >= 44 ? 'clin' : 'dort');
                  }}
                />
              </label>
            </div>
          )}

          {onglet === 'defense' && (
            <div className="dk-defense-zone">
              <div className="dk-defense-hud">
                <span>Score <strong>{scoreJeu}</strong></span>
                <span>Combo <strong>×{comboJeu}</strong></span>
                <span>Boucliers <strong>{'◆'.repeat(viesJeu)}{'◇'.repeat(Math.max(0, 3 - viesJeu))}</strong></span>
                <button type="button" className="dk-mini-btn dk-mini-btn--pk" onClick={demarrerDefense}>
                  {jeuActif ? 'Recommencer' : 'Lancer Auto Defense'}
                </button>
              </div>
              <div className="dk-defense-arena" role="application" aria-label="Mini-jeu Auto Defense de Dark Kami">
                {([0, 1, 2] as const).map(voie => (
                  <button
                    key={voie}
                    type="button"
                    className={`dk-lane${flashVoie === voie ? ' is-firing' : ''}`}
                    onClick={() => tirerVoie(voie)}
                    aria-label={`Tirer sur la voie ${voie + 1}`}
                  >
                    {cibles
                      .filter(c => c.voie === voie)
                      .map(c => (
                        <span
                          key={c.id}
                          className={`dk-cible dk-cible--${c.type}`}
                          style={{ top: `${c.y}%` }}
                          aria-hidden="true"
                        >
                          {c.type === 'kami' ? '✿' : '⏱'}
                        </span>
                      ))}
                    <span className="dk-canon" aria-hidden="true">▲ {voie + 1}</span>
                  </button>
                ))}
                {!jeuActif && (
                  <div className="dk-defense-overlay">
                    <p>
                      {viesJeu === 0
                        ? `Terminé — ${scoreJeu} pts. « Pas mal pour une humaine. On remet ça ? »`
                        : 'Cadeau piégé : repousse les leurres Mini-Kami (✿) et retakes (⏱) en tapant les 3 voies.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
