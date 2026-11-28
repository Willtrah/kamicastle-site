import { createPortal } from 'react-dom';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { enDefilement, pasScene } from '../utils/sobriete';
import type { OffreAnalysee, Specialite } from '../../../shared/types';
import { ecrireFusion, lireFusion, reinitialiserFusionZero, type TeinteNexus } from '../nexus';
import { ouvrirTiroirChambre } from '../studio/Chambre';
import { useStudio } from '../studio/Studio';
import { playPlaneteBulleSound } from '../utils/sound';
import {
  choisirCleVoixKami,
  jouerCarillonKawaii,
  parlerVoixKami,
  type CleVoixKami,
} from '../utils/voix-kami';
import './kami-baladeuse.css';

interface KamiBaladeuseProps {
  escale?: HTMLDivElement | null;
  pause?: boolean;
  nexus: boolean;
  ice: boolean;
  eden?: boolean;
  dark: boolean;
  teinte?: TeinteNexus;
  hz?: number;
  offresCount?: number;
  offres?: OffreAnalysee[];
  onToggleNexus: (actif: boolean) => void;
  onToggleIce: (actif: boolean) => void;
  onToggleEden?: (actif: boolean) => void;
  onToggleDark: (dark: boolean) => void;
  onChangeTeinte?: (teinte: TeinteNexus) => void;
  onResetHz?: () => void;
  onBoostHz?: (delta: number) => void;
  onSelectSpecialite?: (s: Specialite | null) => void;
  onFilterMot?: (mot: string) => void;
}

interface KamiMessage {
  id: string;
  auteur: 'kami' | 'user';
  texte: string;
  codePatch?: string;
  cleVoix?: CleVoixKami;
}

interface RecognitionAlternativeLike {
  transcript: string;
}

interface RecognitionResultLike {
  isFinal: boolean;
  0: RecognitionAlternativeLike;
}

interface RecognitionEventLike {
  results: ArrayLike<RecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: RecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type HumeurKami = 'normal' | 'joie' | 'curieuse' | 'super';

interface PointTrail {
  x: number;
  y: number;
}

const PHRASES_BALADE: Array<{ texte: string; cle: CleVoixKami }> = [
  {
    texte: 'Coucou ! Je suis Kami~ Touche-moi pour discuter au micro ou me chatouiller 💖',
    cle: 'bienvenue',
  },
  {
    texte: "Je peux changer les ambiances et les filtres. Dis-moi « palette sakura », « mode glace » ou « filtre cut-out » ✨",
    cle: 'balade-1',
  },
  {
    texte: 'Je me balade en orbite autour des studios pour te porter chance dans tes candidatures 🌸',
    cle: 'balade-2',
  },
  {
    texte: 'Tu peux me glisser-déposer où tu veux sur ton écran ou me parler directement au téléphone 🎤',
    cle: 'balade-3',
  },
  {
    texte: 'Je veille sur les dernières offres disponibles en animation 2D, layout et vidéo mapping 🪐',
    cle: 'balade-4',
  },
];

const WAYPOINTS_DESKTOP: Array<{ x: number; y: number }> = [
  { x: 84, y: 24 },
  { x: 18, y: 30 },
  { x: 16, y: 68 },
  { x: 82, y: 72 },
  { x: 52, y: 18 },
  { x: 86, y: 48 },
  { x: 20, y: 50 },
];

const WAYPOINTS_MOBILE: Array<{ x: number; y: number }> = [
  { x: 80, y: 22 },
  { x: 20, y: 26 },
  { x: 22, y: 64 },
  { x: 78, y: 68 },
  { x: 50, y: 18 },
  { x: 76, y: 44 },
];

export function KamiBaladeuse({
  escale = null,
  pause = false,
  nexus,
  ice,
  eden = false,
  dark,
  hz: hzProp,
  offresCount: offresCountProp,
  offres,
  onToggleNexus,
  onToggleIce,
  onToggleEden,
  onToggleDark,
  onChangeTeinte,
  onResetHz,
  onBoostHz,
  onSelectSpecialite,
  onFilterMot,
}: KamiBaladeuseProps) {
  const { admin } = useStudio();
  const [hzInterne, setHzInterne] = useState(lireFusion);
  const hz = hzProp ?? hzInterne;
  const offresReelles = useRef<OffreAnalysee[]>([]);
  offresReelles.current = (offres ?? []).filter(o => o.origine !== 'exemple');
  const offresCount = offresCountProp ?? offresReelles.current.length;

  const [ouvert, setOuvert] = useState(false);
  const [anime, setAnime] = useState(false);
  const [focusActeur, setFocusActeur] = useState(false);
  const fermerDiscussion = useRef<HTMLButtonElement>(null);
  const dernierOuvert = useRef(false);
  useEffect(() => {
    if (ouvert) fermerDiscussion.current?.focus({ preventScroll: true });
    else if (dernierOuvert.current) boutonPlanete.current?.focus({ preventScroll: true });
    dernierOuvert.current = ouvert;
  }, [ouvert]);
  const voixPropre = useRef<(() => void) | null>(null);
  const boutonPlanete = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const acteur = boutonPlanete.current?.closest('.kami-roaming-actor');
    setFocusActeur(Boolean(acteur?.contains(document.activeElement)));
  }, [escale, ouvert]);
  const [afficherBulle, setAfficherBulle] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const synchro = () => setAnime(!pause && !escale && !document.hidden && !media.matches);
    synchro(); media.addEventListener('change', synchro); document.addEventListener('visibilitychange', synchro);
    return () => { media.removeEventListener('change', synchro); document.removeEventListener('visibilitychange', synchro); };
  }, [pause, escale]);
  useEffect(() => {
    const synchro = () => setHzInterne(lireFusion());
    window.addEventListener('kami-nexus', synchro); window.addEventListener('storage', synchro);
    return () => { window.removeEventListener('kami-nexus', synchro); window.removeEventListener('storage', synchro); };
  }, []);
  const [voixActive, setVoixActive] = useState(true);
  const [enParole, setEnParole] = useState(false);
  const [enEcoute, setEnEcoute] = useState(false);
  /** Ce que la dictée entend pendant qu'on parle (résultats provisoires), et l'énergie de la voix pour l'onde. */
  const [entendu, setEntendu] = useState('');
  const [energie, setEnergie] = useState(0);
  const [baladeActive, setBaladeActive] = useState(true);
  const [superSkin, setSuperSkin] = useState(false);
  const [humeur, setHumeur] = useState<HumeurKami>('normal');
  const [cligne, setCligne] = useState(false);
  const [regard, setRegard] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [inclinaison, setInclinaison] = useState(0);
  const [chatouilleBurst, setChatouilleBurst] = useState(0);
  const [saisie, setSaisie] = useState('');
  const [bulleBalade, setBulleBalade] = useState<string>(PHRASES_BALADE[0]!.texte);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 82, y: 68 });
  const [trail, setTrail] = useState<PointTrail[]>([]);
  const [enGlisse, setEnGlisse] = useState(false);

  const [messages, setMessages] = useState<KamiMessage[]>([
    {
      id: 'welcome',
      auteur: 'kami',
      texte:
        "Konnichiwa~ ✨ Je suis Kami, ta petite planète vivante ! Je me balade partout sur le site (sur PC comme sur téléphone) et je t'aide à explorer les offres : demande-moi de changer la dimension (Sakura, Glace, Nexus), la palette, ou de filtrer tes offres !",
      codePatch: '// Kami Live Core v5.0 — Accès DOM, CSS Variables & Dimensions actif',
      cleVoix: 'bienvenue',
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<{ x: number; y: number }>({ x: 82, y: 68 });
  const velRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const waypointIdxRef = useRef(0);
  const pauseJusquaRef = useRef(0);
  const dragRef = useRef<{ actif: boolean; bouge: boolean; startX: number; startY: number }>({
    actif: false,
    bouge: false,
    startX: 0,
    startY: 0,
  });

  // Active automatiquement le look Super Kami quand la Chambre est déverrouillée
  useEffect(() => {
    setSuperSkin(admin);
    setHumeur(admin ? 'super' : 'normal');
  }, [admin]);

  const parlerKawaii = (cleOuTexte: CleVoixKami | string, forcer = false) => {
    if (!voixActive && !forcer) return;
    voixPropre.current = parlerVoixKami(cleOuTexte, {
      forcer,
      carillon: true,
      onDebut: () => setEnParole(true),
      onFin: () => setEnParole(false),
    });
  };

  const declencherChatouille = (avecVoix = true) => {
    setChatouilleBurst(b => b + 1);
    setHumeur(superSkin ? 'super' : 'joie');
    playPlaneteBulleSound(true);
    jouerCarillonKawaii(4);
    const studioAleatoire = offresReelles.current.length
      ? offresReelles.current[Math.floor(Math.random() * offresReelles.current.length)]
      : null;
    const phrasesChatouille = [
      'Hihi~ ça chatouille mes anneaux cosmiques ! 💖✨',
      'Kyaa~ merci pour les caresses ! Je brille à 24 images/seconde 🌟',
      studioAleatoire
        ? `Hihi ! Regarde l'offre chez ${studioAleatoire.entreprise.replace(/\s*\(fictif\)/gi, '')}, elle a l'air top ! 🪐`
        : `J'ai ${offresCount} offres disponibles sous mon aile aujourd'hui ! ✨`,
      superSkin
        ? 'Mode Super Kami activé 🕶️✨ Rien ne nous résiste dans le château !'
        : 'Tu veux que je change les couleurs du site ou qu’on aille sous les cerisiers Sakura ? 🌸',
    ];
    setBulleBalade(phrasesChatouille[Math.floor(Math.random() * phrasesChatouille.length)]!);
    if (avecVoix) parlerKawaii('planete-chatouille');
    window.setTimeout(() => {
      setHumeur(s => (s === 'joie' ? (superSkin ? 'super' : 'normal') : s));
    }, 2600);
  };

  // Réaction spontanée quand l'utilisateur change de dimension (Sakura, Glace, Nexus, Nuit)
  const dimPrecRef = useRef({ nexus, ice, eden, dark });
  useEffect(() => {
    const p = dimPrecRef.current;
    if (p.eden !== eden && eden) {
      setBulleBalade('Oh~ des pétales de cerisier Sakura partout ! Je flotte dans le jardin 🌿🌸');
      setHumeur('joie');
    } else if (p.ice !== ice && ice) {
      setBulleBalade('Brrr~ la Citadelle de Glace ! Regarde les cristaux et les loups arctiques ❄️🐺');
      setHumeur('curieuse');
    } else if (p.nexus !== nexus && nexus) {
      setBulleBalade('Dimension Nexus activée ! Je suis en pleine résonance stellaire ⚡🪐');
      setHumeur(superSkin ? 'super' : 'joie');
    } else if (p.dark !== dark) {
      setBulleBalade(dark ? 'Retour sous la voûte étoilée du soir 🌙✨' : 'Mode Papier Clair activé, doux pour la lecture ☀️');
    }
    dimPrecRef.current = { nexus, ice, eden, dark };
  }, [nexus, ice, eden, dark, superSkin]);

  // Clignement naturel des yeux toutes les 2.4 à 5.2 secondes
  useEffect(() => {
    if (!anime) { setCligne(false); return; }
    let timer = 0;
    let finClignement = 0;
    const programmerClignement = () => {
      timer = window.setTimeout(() => {
        setCligne(true);
        finClignement = window.setTimeout(() => setCligne(false), 150);
        programmerClignement();
      }, 2400 + Math.random() * 2800);
    };
    programmerClignement();
    return () => { window.clearTimeout(timer); window.clearTimeout(finClignement); };
  }, [anime]);

  // Suivi du regard (souris / doigt / scroll) + curiosité sur les cartes d'offres survolées
  useEffect(() => {
    if (!anime) { setRegard({ x: 0, y: 0 }); return; }
    let dernierCommentaireCarte = 0;
    const surPointerMove = (e: PointerEvent) => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const kamiX = (posRef.current.x / 100) * vw;
      const kamiY = (posRef.current.y / 100) * vh;
      const dx = (e.clientX - kamiX) / (vw * 0.35);
      const dy = (e.clientY - kamiY) / (vh * 0.35);
      const dist = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, dist);
      setRegard({ x: (dx / dist) * k, y: (dy / dist) * k });

      // Si le visiteur survole une carte d'offre, Kami la regarde avec curiosité
      const now = performance.now();
      if (now - dernierCommentaireCarte > 14000 && e.target instanceof Element) {
        const carte = e.target.closest('article.offer-card, .kami-carte');
        if (carte) {
          const titreStudio = carte.querySelector('h3, b')?.textContent?.trim();
          if (titreStudio && titreStudio.length > 1) {
            dernierCommentaireCarte = now;
            setHumeur('curieuse');
            setBulleBalade(`Ooh, tu regardes ${titreStudio} ? Belle piste à explorer ! 👀✨`);
            window.setTimeout(() => setHumeur(superSkin ? 'super' : 'normal'), 2800);
          }
        }
      }
    };
    window.addEventListener('pointermove', surPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', surPointerMove);
  }, [superSkin, anime]);

  // Rotation périodique des bulles de vie quand Kami se balade
  useEffect(() => {
    if (ouvert || !anime) return;
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % PHRASES_BALADE.length;
      const item = PHRASES_BALADE[idx]!;
      // 40% du temps, mentionne une vraie annonce fraîche du site pour rendre Kami vivante et utile
      if (idx % 2 === 1 && offresReelles.current.length > 0) {
        const offre = offresReelles.current[(idx * 7) % offresReelles.current.length]!;
        const studio = offre.entreprise.replace(/\s*\(fictif\)/gi, '');
        const ville = offre.lieu.ville || offre.lieu.pays || 'Europe';
        setBulleBalade(`💡 Piste studio : ${studio} (${ville}) — ${offre.analyse.score}% de concordance !`);
      } else {
        setBulleBalade(item.texte);
      }
    }, 10500);
    return () => window.clearInterval(timer);
  }, [ouvert, anime]);

  // Changement périodique de waypoint d'exploration (PC & Téléphone)
  useEffect(() => {
    if (!baladeActive || ouvert || !anime || focusActeur) return;
    const timer = window.setInterval(() => {
      const mobile = window.innerWidth < 640;
      const liste = mobile ? WAYPOINTS_MOBILE : WAYPOINTS_DESKTOP;
      waypointIdxRef.current = (waypointIdxRef.current + 1) % liste.length;
    }, 7500);
    return () => window.clearInterval(timer);
  }, [baladeActive, ouvert, anime, focusActeur]);

  // Boucle d'animation organique : vraie balade fluide sur tout l'écran (PC & Mobile) + traînée d'étoiles
  useEffect(() => {
    if (!baladeActive || ouvert) {
      const repos = { x: window.innerWidth < 640 ? 78 : 86, y: 76 };
      setPos(repos);
      posRef.current = repos;
      setInclinaison(0);
      setTrail([]);
      return;
    }
    if (!anime || focusActeur) { setTrail([]); setInclinaison(0); return; }

    let raf = 0;
    const t0 = performance.now();
    let dernierTrail = 0;
    let derniereImage = 0;

    const loop = (now: number) => {
      // Sobriété : 30 images par seconde au plus sur téléphone ; Kami garde sa pose pendant le défilement.
      if (now - derniereImage < pasScene(60) || (derniereImage > 0 && enDefilement(now))) { raf = requestAnimationFrame(loop); return; }
      derniereImage = now;
      if (!document.hidden && !dragRef.current.actif && now >= pauseJusquaRef.current) {
        const t = (now - t0) * 0.001;
        const mobile = window.innerWidth < 640;
        const liste = mobile ? WAYPOINTS_MOBILE : WAYPOINTS_DESKTOP;
        const wp = liste[waypointIdxRef.current % liste.length]!;

        // Orbite de Lissajous combinée au waypoint d'exploration pour une balade naturelle et vivante
        const ondeX = Math.sin(t * 0.55) * (mobile ? 14 : 18) + Math.cos(t * 1.15) * 6;
        const ondeY = Math.cos(t * 0.42) * (mobile ? 11 : 15) + Math.sin(t * 0.95) * 5;
        const minX = mobile ? 16 : 12;
        const maxX = mobile ? 84 : 88;
        const minY = mobile ? 15 : 14;
        const maxY = mobile ? 74 : 82;

        const cibleX = Math.max(minX, Math.min(maxX, wp.x * 0.65 + (50 + ondeX) * 0.35));
        const cibleY = Math.max(minY, Math.min(maxY, wp.y * 0.65 + (46 + ondeY) * 0.35));

        const courant = posRef.current;
        const nx = courant.x + (cibleX - courant.x) * 0.018;
        const ny = courant.y + (cibleY - courant.y) * 0.018;
        const vx = nx - courant.x;
        const vy = ny - courant.y;

        posRef.current = { x: nx, y: ny };
        velRef.current = { x: vx, y: vy };
        setPos({ x: nx, y: ny });
        setInclinaison(Math.max(-18, Math.min(18, vx * 28)));

        // Mise à jour de la traînée de poussière d'étoiles toutes les 90ms
        if (now - dernierTrail > 90) {
          dernierTrail = now;
          setTrail(prev => [{ x: nx, y: ny }, ...prev.slice(0, 5)]);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [baladeActive, ouvert, anime, focusActeur]);

  useEffect(() => {
    if (ouvert) chatEndRef.current?.scrollIntoView({ behavior: anime ? 'smooth' : 'instant', block: 'nearest' });
  }, [messages, ouvert]);

  useEffect(() => {
    const stopper = () => { voixPropre.current?.(); recognitionRef.current?.stop(); recognitionRef.current = null; };
    const cacher = () => { if (document.hidden) stopper(); };
    document.addEventListener('visibilitychange', cacher);
    return () => { stopper(); document.removeEventListener('visibilitychange', cacher); };
  }, []);
  const basculerDiscussion = () => { const prochaine = !ouvert; setOuvert(prochaine); if (prochaine) parlerKawaii('bienvenue'); else voixPropre.current?.(); };
  const basculerSuper = () => {
    if (!admin) { ouvrirTiroirChambre('assistante'); return; }
    setSuperSkin(v => !v);
  };

  // Glisser-déposer (drag & drop) direct de la planète au doigt ou à la souris
  const surPointerDownPlanete = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      actif: true,
      bouge: false,
      startX: e.clientX,
      startY: e.clientY,
    };
    setEnGlisse(true);
  };

  const surPointerMovePlanete = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.actif) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 8) {
      dragRef.current.bouge = true;
    }
    if (dragRef.current.bouge) {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const marge = Math.min(24, 70 / vw * 100);
      const nx = Math.max(marge, Math.min(100 - marge, (e.clientX / vw) * 100));
      const ny = Math.max(12, Math.min(84, (e.clientY / vh) * 100));
      const vx = nx - posRef.current.x;
      posRef.current = { x: nx, y: ny };
      setPos({ x: nx, y: ny });
      setInclinaison(Math.max(-22, Math.min(22, vx * 12)));
      setTrail(prev => [{ x: nx, y: ny }, ...prev.slice(0, 5)]);
    }
  };

  const surPointerUpPlanete = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.actif) return;
    const avaitBouge = dragRef.current.bouge;
    dragRef.current.actif = false;
    setEnGlisse(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (avaitBouge) {
      // Garde la position où l'utilisateur l'a posée pendant 6 secondes avec une réaction joyeuse
      pauseJusquaRef.current = performance.now() + 6000;
      setInclinaison(0);
      setHumeur(superSkin ? 'super' : 'joie');
      setBulleBalade('Wouhou~ merci pour le vol plané ! Je reste posée ici un instant ✨🪐');
      playPlaneteBulleSound(true);
      return;
    }
    // Simple clic / tap : ouvre ou ferme le dialogue avec Kami
    basculerDiscussion();
  };

  /**
   * Moteur d'exécution de commandes sur le site :
   * Kami comprend le langage naturel (voix ou texte) et modifie réellement le DOM, les CSS variables ou l'état React !
   */
  const executerCommandeKami = (
    texteBrut: string,
  ): { reponse: string; codePatch?: string; cleVoix: CleVoixKami } => {
    const q = texteBrut
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (
      q.includes('0 hz') ||
      q.includes('zero') ||
      q.includes('remet') ||
      q.includes('reset') ||
      q.includes('calme') ||
      q.includes('stop')
    ) {
      if (onResetHz) onResetHz();
      else reinitialiserFusionZero();
      document.documentElement.style.setProperty('--kami-custom-glow', 'rgba(56, 189, 248, 0.35)');
      return {
        reponse:
          "Yatta ! J'ai coupé la surcharge et remis le compteur exactement à 0 Hz ! Tout le site est stabilisé~ 💖",
        codePatch: 'setHz(0); // Reset d’urgence 0 Hz exécuté par Kami',
        cleVoix: 'zero-hz',
      };
    }

    if (
      q.includes('infini') ||
      q.includes('explose') ||
      q.includes('fond') ||
      q.includes('boost') ||
      q.includes('million') ||
      q.includes('overclock') ||
      q.includes('monte')
    ) {
      const delta = q.includes('million') ? 1_000_000 : 50_000;
      if (onBoostHz) onBoostHz(delta);
      else ecrireFusion(lireFusion() + delta);
      return {
        reponse: `Kyaaa~! J'ai injecté +${delta.toLocaleString('fr-FR')} Hz dans le cœur du Nexus ! Sans aucune limite ! Accroche-toi ✨🔥`,
        codePatch: `setHz(h => h + ${delta}); // Sans plafond`,
        cleVoix: 'max-hz',
      };
    }

    if (
      q.includes('sakura') &&
      (q.includes('dimension') || q.includes('mode') || q.includes('jardin') || q.includes('sanctuaire') || q.includes('cerisier'))
    ) {
      onToggleEden?.(true);
      return {
        reponse:
          'Bienvenue dans le Sanctuaire Sakura ! J’ai déployé les cerisiers en fleurs et la brise printanière sur tout le site 🌸✨',
        codePatch: 'basculerEden(true); // Dimension Sanctuaire Sakura activée',
        cleVoix: 'eden-bienvenue',
      };
    }

    if (q.includes('cerisier') || q.includes('eden') || q.includes('jardin')) {
      onToggleEden?.(true);
      return {
        reponse:
          'Hop ! Je t’emmène sous les pétales de cerisier du Sanctuaire Sakura 🌸🍃',
        codePatch: 'basculerEden(true); // Dimension Sanctuaire Sakura',
        cleVoix: 'eden-bienvenue',
      };
    }

    if (q.includes('super kami') || q.includes('lunette') || q.includes('couronne')) {
      if (!admin) { ouvrirTiroirChambre('assistante'); return { reponse: 'Entre la clé de ta chambre pour faire évoluer Kami.', cleVoix: 'planete-site' }; }
      const prochain = !superSkin;
      setSuperSkin(prochain);
      setHumeur(prochain ? 'super' : 'joie');
      return {
        reponse: prochain
          ? 'Mode Super Kami activé ! Regarde mes lunettes cosmiques et mon anneau d’or 🕶️✨'
          : 'J’ai posé mes lunettes Super Kami pour te montrer mes grands yeux étoilés 💖',
        codePatch: `setSuperSkin(${prochain}); // Avatar Super Kami évolutif`,
        cleVoix: 'planete-chatouille',
      };
    }

    if (q.includes('courrier') || q.includes('boite mail') || q.includes('candidature') || q.includes('chambre')) {
      ouvrirTiroirChambre(q.includes('candidature') ? 'candidatures' : q.includes('courrier') || q.includes('mail') ? 'courrier' : 'assistante');
      return {
        reponse:
          'Je t’ouvre les portes de la Chambre secrète pour gérer ton courrier et tes candidatures avec Super Kami ! 💌✨',
        codePatch: "window.location.hash = '#chambre';",
        cleVoix: 'planete-site',
      };
    }

    if (q.includes('glace') || q.includes('ice') || q.includes('neige') || q.includes('froid')) {
      onToggleIce(true);
      return {
        reponse:
          "J'ai réécrit le thème en mode Citadelle de Glace ! Regarde les cristaux et les loups arctiques autour de nous ❄️✨",
        codePatch: "document.documentElement.dataset.ice = 'true';",
        cleVoix: 'glace',
      };
    }

    if (q.includes('nexus') || q.includes('etoile') || q.includes('cosmos')) {
      onToggleNexus(true);
      return {
        reponse:
          'Dimension Nexus 999 Hz enclenchée ! Le ciel cosmique et la table lumineuse brillent à pleine puissance 🪐✨',
        codePatch: "document.documentElement.dataset.nexus = 'true';",
        cleVoix: 'nexus',
      };
    }

    if (q.includes('clair') || q.includes('jour') || q.includes('papier') || q.includes('lumiere')) {
      onToggleDark(false);
      return {
        reponse:
          "Hop ! J'ai basculé l'interface en mode Papier Clair d'atelier pour reposer tes yeux ☀️📄",
        codePatch: "document.documentElement.dataset.theme = 'light';",
        cleVoix: 'clair',
      };
    }

    if (q.includes('sombre') || q.includes('nuit') || q.includes('dark')) {
      onToggleDark(true);
      return {
        reponse: "Et voilà le mode Nuit Étoilée ! Les néons ressortent tellement mieux comme ça 🌙✨",
        codePatch: "document.documentElement.dataset.theme = 'dark';",
        cleVoix: 'sombre',
      };
    }

    if (q.includes('bleu') || q.includes('cyan') || q.includes('ocean') || q.includes('turquoise')) {
      onChangeTeinte?.('bleu');
      document.documentElement.style.setProperty('--kami-custom-accent', '#38bdf8');
      document.documentElement.style.setProperty('--pink', '#38bdf8');
      return {
        reponse:
          "J'ai modifié les variables CSS du site en Bleu Cyan Stardust ! Dis-moi si tu aimes cette ambiance~ 💙✨",
        codePatch: "ecrireTeinteVisiteur('bleu'); :root { --pink: #38bdf8; }",
        cleVoix: 'bleu',
      };
    }

    if (q.includes('rouge') || q.includes('crimson') || q.includes('feu') || q.includes('rubis')) {
      onChangeTeinte?.('rouge');
      document.documentElement.style.setProperty('--kami-custom-accent', '#fb7185');
      document.documentElement.style.setProperty('--pink', '#f43f5e');
      return {
        reponse:
          'Code CSS mis à jour ! Le site brille maintenant en Rouge Rubis incandescent ❤️‍🔥✨',
        codePatch: "ecrireTeinteVisiteur('rouge'); :root { --pink: #f43f5e; }",
        cleVoix: 'rouge',
      };
    }

    if (q.includes('vert') || q.includes('emeraude') || q.includes('foret') || q.includes('elfe')) {
      document.documentElement.style.setProperty('--kami-custom-accent', '#34d399');
      document.documentElement.style.setProperty('--pink', '#10b981');
      return {
        reponse:
          "J'ai injecté la palette Vert Émeraude Elfique dans les variables CSS du site ! 🌿✨",
        codePatch: ":root { --pink: #10b981; --kami-custom-accent: #34d399; }",
        cleVoix: 'palette-emeraude',
      };
    }

    if (q.includes('violet') || q.includes('amethyste') || q.includes('pourpre') || q.includes('lilas')) {
      document.documentElement.style.setProperty('--kami-custom-accent', '#c084fc');
      document.documentElement.style.setProperty('--pink', '#a855f7');
      return {
        reponse:
          'Et voici la palette Violet Améthyste Cosmique appliquée en direct sur tout le site ! 💜🔮',
        codePatch: ":root { --pink: #a855f7; --kami-custom-accent: #c084fc; }",
        cleVoix: 'palette-amethyste',
      };
    }

    if (/\b(or|dore)\b/.test(q) || q.includes('ambre') || q.includes('dore') || q.includes('soleil')) {
      document.documentElement.style.setProperty('--kami-custom-accent', '#fbbf24');
      document.documentElement.style.setProperty('--pink', '#f59e0b');
      return {
        reponse:
          "J'ai illuminé les variables CSS du site avec la palette Or Solaire & Ambre ! ✨👑",
        codePatch: ":root { --pink: #f59e0b; --kami-custom-accent: #fbbf24; }",
        cleVoix: 'palette-ambre',
      };
    }

    if (q.includes('rose') || q.includes('kawaii') || q.includes('palette')) {
      onChangeTeinte?.('rouge');
      document.documentElement.style.setProperty('--kami-custom-accent', '#ff4d8d');
      document.documentElement.style.setProperty('--pink', '#ff4d8d');
      return {
        reponse: 'Retour à mon Rose Sakura Kawaii préféré ! Tout est doux et scintillant 🌸💖',
        codePatch: ":root { --pink: #ff4d8d; --kami-custom-accent: #ff4d8d; }",
        cleVoix: 'palette-sakura',
      };
    }

    if (q.includes('cut-out') || q.includes('cutout') || q.includes('harmony') || q.includes('2d')) {
      onSelectSpecialite?.('cut_out_2d');
      return {
        reponse:
          "J'ai filtré les annonces sur ta spécialité Animation 2D Cut-Out (Toon Boom Harmony) ! Regarde les offres~ 🎬",
        codePatch: "filtre('specialites', ['cut_out_2d']);",
        cleVoix: 'cutout',
      };
    }

    if (q.includes('layout') || q.includes('posing') || q.includes('storyboard')) {
      onSelectSpecialite?.('layout_posing');
      return {
        reponse:
          "Hop ! J'ai activé le filtre Layout Posing & Storyboard sur la liste des offres 🎨✨",
        codePatch: "filtre('specialites', ['layout_posing']);",
        cleVoix: 'layout',
      };
    }

    if (q.includes('mapping') || q.includes('projection') || q.includes('after effects') || q.includes('resolume')) {
      onSelectSpecialite?.('video_mapping');
      return {
        reponse:
          "J'ai sélectionné toutes les offres de Vidéo Mapping & Scénographie numérique pour toi 📽️🌟",
        codePatch: "filtre('specialites', ['video_mapping']);",
        cleVoix: 'mapping',
      };
    }

    if (q.includes('toutes les offres') || q.includes('tout voir') || q.includes('enleve les filtres')) {
      onSelectSpecialite?.(null);
      onFilterMot?.('');
      return {
        reponse: `J'ai retiré les filtres ! Tu vois maintenant l'intégralité des ${offresCount} offres disponibles en orbite 🌍✨`,
        codePatch: "filtre('specialites', []); filtre('lieu', '');",
        cleVoix: 'planete-tout',
      };
    }

    if (q.includes('paris') || q.includes('lille') || q.includes('lyon') || q.includes('angouleme') || q.includes('bordeaux')) {
      const ville =
        ['paris', 'lille', 'lyon', 'angouleme', 'bordeaux'].find(v => q.includes(v)) ?? '';
      onFilterMot?.(ville);
      return {
        reponse: `J'ai filtré le radar d'offres sur la ville de ${ville.toUpperCase()} ! 🧭✨`,
        codePatch: `filtre('lieu', '${ville}');`,
        cleVoix: 'planete-france',
      };
    }

    if (q.includes('titre') && q.includes(':')) {
      if (admin) window.dispatchEvent(new CustomEvent('kami:demande', { detail: texteBrut }));
      else ouvrirTiroirChambre('assistante');
      return { reponse: 'Super Kami prépare les modifications dans ta chambre, avec ta clé.', cleVoix: 'planete-site' };
    }

    const reponseTexte = `Je t'écoute avec plaisir ! 🪐 J'ai ${offresCount} offres actives sous les yeux et nous sommes à ${hz.toLocaleString('fr-FR')} Hz. Tu peux me dire : « dimension Sakura », « mode glace », « Super Kami », « palette émeraude », ou « filtre Cut-Out » !`;
    return {
      reponse: reponseTexte,
      codePatch:
        '// Commandes : "dimension Sakura" | "mode glace" | "Super Kami" | "palette émeraude" | "filtre Cut-Out"',
      cleVoix: choisirCleVoixKami(texteBrut, 'aide'),
    };
  };

  const envoyerMessage = (texte: string) => {
    const propre = texte.trim();
    if (!propre) return;
    const msgUser: KamiMessage = {
      id: `u-${Date.now()}`,
      auteur: 'user',
      texte: propre,
    };
    const { reponse, codePatch, cleVoix } = executerCommandeKami(propre);
    const msgKami: KamiMessage = {
      id: `k-${Date.now() + 1}`,
      auteur: 'kami',
      texte: reponse,
      codePatch,
      cleVoix,
    };
    setMessages(prev => [...prev.slice(-38), msgUser, msgKami]);
    setSaisie('');
    setBulleBalade(reponse);
    parlerKawaii(cleVoix);
  };

  const demarrerMicro = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      const msg: KamiMessage = {
        id: `k-${Date.now()}`,
        auteur: 'kami',
        texte:
          "Ton navigateur mobile bloque la reconnaissance vocale directe, mais tu peux utiliser le micro du clavier de ton téléphone dans le champ juste en bas et je te répondrai avec ma vraie voix kawaii ! 🎤💖",
        cleVoix: 'aide',
      };
      setMessages(prev => [...prev, msg]);
      parlerKawaii('aide');
      return;
    }

    if (enEcoute && recognitionRef.current) {
      recognitionRef.current.stop();
      setEnEcoute(false);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'fr-FR';
      rec.continuous = false;
      rec.interimResults = true;
      let envoye = false;
      let dernier = '';
      const finir = (texte: string) => {
        if (envoye) return;
        envoye = true;
        if (texte.trim()) envoyerMessage(texte.trim());
      };
      rec.onresult = (ev: RecognitionEventLike) => {
        let texte = '';
        let final = false;
        for (let i = 0; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (!r) continue;
          texte += r[0]?.transcript ?? '';
          if (r.isFinal) final = true;
        }
        // Chaque mot qui arrive relance l'onde : elle suit vraiment la parole, sans ouvrir le micro une seconde fois.
        if (texte.length !== dernier.length) setEnergie(e => Math.min(1, 0.55 + e * 0.5 + Math.min(0.3, Math.abs(texte.length - dernier.length) / 20)));
        dernier = texte;
        setEntendu(texte);
        if (final) finir(texte);
      };
      rec.onerror = () => { setEnEcoute(false); setEntendu(''); };
      rec.onend = () => { finir(dernier); setEnEcoute(false); setEntendu(''); };
      recognitionRef.current = rec;
      setEntendu('');
      setEnEcoute(true);
      rec.start();
    } catch {
      setEnEcoute(false);
    }
  };

  // L'énergie retombe doucement entre deux mots.
  useEffect(() => {
    if (!enEcoute || energie <= 0.02) { if (!enEcoute && energie) setEnergie(0); return; }
    const t = window.setTimeout(() => setEnergie(e => (e < 0.04 ? 0 : e * 0.82)), 90);
    return () => window.clearTimeout(t);
  }, [enEcoute, energie]);

  const dimensionLabel = eden ? 'Sakura' : ice ? 'Glace' : nexus ? 'Nexus' : dark ? 'Nuit' : 'Papier';
  const oeilX = Math.max(-3.2, Math.min(3.2, regard.x * 3.2));
  const oeilY = Math.max(-2.6, Math.min(2.6, regard.y * 2.6));

  const aQuai = Boolean(escale && !ouvert);
  const couche = (
    <div className={'kami-baladeuse-layer' + (aQuai ? ' kami-en-escale' : '')} data-anime={anime}>
      {/* Traînée de poussière d'étoiles vivante derrière Kami quand elle se balade */}
      {baladeActive && !ouvert && !aQuai && trail.map((pt, i) => (
        <span
          key={i}
          className="kami-stardust-dot"
          style={{
            transform: `translate3d(calc(${pt.x}vw - 50%), calc(${pt.y}vh - 50%), 0) scale(${1 - i * 0.14})`,
            opacity: Math.max(0.08, 0.55 - i * 0.09),
          }}
          aria-hidden="true"
        />
      ))}

      {/* La planète Kami qui se balade librement sur tout l'écran (PC + Mobile) */}
      <div
        className={`kami-roaming-actor ${baladeActive && !ouvert ? 'is-roaming' : 'is-docked'} ${enGlisse ? 'is-dragging' : ''} ${superSkin ? 'is-super-kami' : ''}`}
        onPointerEnter={() => setAfficherBulle(true)}
        onPointerLeave={() => setAfficherBulle(false)}
        onFocusCapture={() => setFocusActeur(true)}
        onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocusActeur(false); }}
        style={{
          transform: `translate3d(calc(${pos.x}vw - 50%), calc(${pos.y}vh - 50%), 0)`,
        }}
      >
        {!ouvert && (afficherBulle || focusActeur) && (
          <div
            className={`kami-speech-toast ${pos.x < 28 ? 'align-left' : pos.x > 72 ? 'align-right' : ''}`}
            onClick={() => {
              setOuvert(true);
              parlerKawaii('bienvenue');
            }}
          >
            <span>{bulleBalade}</span>
          </div>
        )}

        <div className="kami-roaming-controls-wrap">
          <button
            type="button"
            className={`kami-roaming-btn ${enParole ? 'is-speaking' : ''} ${chatouilleBurst > 0 ? 'is-tickled' : ''}`}
            ref={boutonPlanete}
            onClick={e => { if (aQuai || e.detail === 0) basculerDiscussion(); }}
            onPointerCancel={() => { dragRef.current.actif = false; setEnGlisse(false); }}
            onPointerDown={aQuai ? undefined : surPointerDownPlanete}
            onPointerMove={aQuai ? undefined : surPointerMovePlanete}
            onPointerUp={aQuai ? undefined : surPointerUpPlanete}
            onDoubleClick={e => {
              e.stopPropagation();
              declencherChatouille(true);
            }}
            aria-label={aQuai ? 'Ouvrir la discussion avec la petite Kami' : 'Parler avec Kami, la planète kawaii vivante (glisser pour déplacer)'}
            title="Clique pour parler à Kami · Glisse pour me déplacer · Double-clique pour me chatouiller 💖"
          >
            <span className="kami-comet-halo" aria-hidden="true" />
            {chatouilleBurst > 0 && (
              <span key={chatouilleBurst} className="kami-hearts-burst" aria-hidden="true">
                <i>💖</i>
                <i>✨</i>
                <i>🌸</i>
                <i>⭐</i>
              </span>
            )}
            <svg
              viewBox="0 0 120 120"
              className="kami-roaming-svg"
              style={{ transform: `rotate(${inclinaison.toFixed(1)}deg)` }}
            >
              <defs>
                <radialGradient id="kamiBodyGrad" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#fff0f8" />
                  <stop offset="35%" stopColor="#ff8cc6" />
                  <stop offset="75%" stopColor="#ec4899" />
                  <stop offset="100%" stopColor="#831843" />
                </radialGradient>
                <linearGradient id="kamiRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={superSkin ? '#fef08a' : '#fbcfe8'} stopOpacity="0.95" />
                  <stop offset="50%" stopColor={superSkin ? '#f59e0b' : '#38bdf8'} stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="kamiSunglassesGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#311042" />
                  <stop offset="55%" stopColor="#190d2c" />
                  <stop offset="100%" stopColor="#4c1d95" />
                </linearGradient>
              </defs>

              {/* Anneau arrière */}
              <ellipse
                cx="60"
                cy="62"
                rx="52"
                ry="16"
                fill="none"
                stroke="url(#kamiRingGrad)"
                strokeWidth={superSkin ? '5.2' : '4.5'}
                strokeDasharray="160 180"
                strokeDashoffset="25"
                transform="rotate(-18 60 62)"
              />

              {/* Corps de la planète rose kawaii */}
              <circle cx="60" cy="60" r="34" fill="url(#kamiBodyGrad)" />
              <ellipse cx="48" cy="43" rx="12" ry="6" fill="rgba(255,255,255,0.55)" transform="rotate(-24 48 43)" />

              {/* Couronne / étoile Super Kami au sommet quand évoluée */}
              {superSkin && (
                <g className="kami-super-crown" transform="translate(60 21)">
                  <polygon
                    points="0,-9 3,-2 10,-2 4.5,2.5 6.5,9.5 0,5 -6.5,9.5 -4.5,2.5 -10,-2 -3,-2"
                    fill="#fde047"
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                  />
                </g>
              )}

              {/* Joues blush kawaii */}
              <ellipse cx="41" cy="65" rx="6" ry="3.4" fill="#ff2e93" opacity={humeur === 'joie' ? '0.85' : '0.62'} />
              <ellipse cx="79" cy="65" rx="6" ry="3.4" fill="#ff2e93" opacity={humeur === 'joie' ? '0.85' : '0.62'} />

              {/* Yeux vivants qui suivent le pointeur + clignement + lunettes Super Kami */}
              {superSkin ? (
                <g transform={`translate(${(oeilX * 0.65).toFixed(2)} ${(oeilY * 0.55).toFixed(2)})`}>
                  <path
                    d="M32 54 L56 54 L53 65 Q44 68 35 64 Z"
                    fill="url(#kamiSunglassesGrad)"
                    stroke="#fde047"
                    strokeWidth="2"
                     strokeLinejoin="round"
                  />
                  <path
                    d="M64 54 L88 54 L85 64 Q76 68 67 65 Z"
                    fill="url(#kamiSunglassesGrad)"
                    stroke="#fde047"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <line x1="56" y1="56" x2="64" y2="56" stroke="#fde047" strokeWidth="2.2" />
                  <line x1="38" y1="56" x2="44" y2="62" stroke="rgba(255,255,255,0.75)" strokeWidth="2" strokeLinecap="round" />
                  <line x1="70" y1="56" x2="76" y2="62" stroke="rgba(255,255,255,0.75)" strokeWidth="2" strokeLinecap="round" />
                </g>
              ) : cligne || humeur === 'joie' ? (
                <g stroke="#1f091d" strokeWidth="2.6" strokeLinecap="round" fill="none">
                  <path d="M 42 58 Q 47 52 52 58" />
                  <path d="M 68 58 Q 73 52 78 58" />
                </g>
              ) : (
                <g transform={`translate(${oeilX.toFixed(2)} ${oeilY.toFixed(2)})`}>
                  <ellipse cx="47" cy="57" rx="4.6" ry="5.8" fill="#1f091d" />
                  <circle cx="45.3" cy="54.8" r="1.9" fill="#ffffff" />
                  <circle cx="48.6" cy="58.6" r="1" fill="#fbcfe8" />

                  <ellipse cx="73" cy="57" rx="4.6" ry="5.8" fill="#1f091d" />
                  <circle cx="71.3" cy="54.8" r="1.9" fill="#ffffff" />
                  <circle cx="74.6" cy="58.6" r="1" fill="#fbcfe8" />
                </g>
              )}

              {/* Bouche dynamique (parle / joie / curieuse / kawaii w) */}
              {enParole ? (
                <ellipse cx="60" cy="68" rx="5.2" ry="6.2" fill="#9d174d" stroke="#1f091d" strokeWidth="1.8" />
              ) : humeur === 'joie' ? (
                <path
                  d="M 53 65 Q 60 74 67 65 Z"
                  fill="#9d174d"
                  stroke="#1f091d"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              ) : humeur === 'curieuse' ? (
                <circle cx="60" cy="68" r="3.5" fill="#9d174d" stroke="#1f091d" strokeWidth="1.8" />
              ) : (
                <path
                  d="M 54 66 Q 57 70 60 66 Q 63 70 66 66"
                  fill="none"
                  stroke="#1f091d"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              )}

              {/* Anneau avant + lunes satellites */}
              <ellipse
                cx="60"
                cy="62"
                rx="52"
                ry="16"
                fill="none"
                stroke="url(#kamiRingGrad)"
                strokeWidth="4.8"
                strokeDasharray="150 200"
                strokeDashoffset="-125"
                transform="rotate(-18 60 62)"
              />
              <circle cx="15" cy="76" r="4.2" fill="#fef08a" />
              <circle cx="105" cy="46" r="3.4" fill="#38bdf8" />
            </svg>
          </button>

          {/* Mini boutons d'interaction directe en vol : Chatouiller 💖 & Lunettes Super Kami 🕶️ */}
          <div className="kami-mini-actions">
            <button
              type="button"
              className="kami-mini-action-btn"
              onClick={e => {
                e.stopPropagation();
                declencherChatouille(true);
              }}
              title="Chatouiller Kami 💖"
              aria-label="Chatouiller Kami"
            >
              💖
            </button>
            <button
              type="button"
              className={`kami-mini-action-btn ${superSkin ? 'is-on' : ''}`}
              onClick={e => {
                e.stopPropagation();
                basculerSuper();
              }}
              title="Basculer le look Super Kami 🕶️"
              aria-label="Basculer le look Super Kami"
            >
              🕶️
            </button>
          </div>
        </div>
        <span className="kami-name-pill">
          {superSkin ? '🕶️ Super Kami' : '🪐 Kami'} · {dimensionLabel}
        </span>
      </div>

      {/* Console de discussion vocale & modification du code avec Kami */}
      {ouvert && (
        <aside className="kami-chat-dialog" role="dialog" aria-label="Discussion vocale et code avec Kami">
          <header className="kami-chat-header">
            <div className="kami-chat-id">
              <span className={`kami-chat-orbe${superSkin ? ' est-super' : ''}${enParole ? ' parle' : ''}`} aria-hidden="true" />
              <div>
                <strong>{superSkin ? 'Super Kami' : 'Kami'}</strong>
                <small>{voixActive ? 'Voix activée' : 'Voix coupée'} · {dimensionLabel}</small>
              </div>
            </div>
            <div className="kami-chat-header-actions">
              <button type="button" className="kami-icon-btn" onClick={() => declencherChatouille(true)} aria-label="Chatouiller Kami">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
              </button>
              <button type="button" className={`kami-icon-btn${superSkin ? ' is-on' : ''}`} onClick={basculerSuper} aria-pressed={superSkin}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18M5 10l1 5h4l1-4h2l1 4h4l1-5" /></svg><span>Super</span>
              </button>
              <button type="button" className={`kami-icon-btn${voixActive ? ' is-on' : ''}`} aria-pressed={voixActive}
                onClick={() => { const next = !voixActive; setVoixActive(next); if (!next) voixPropre.current?.(); }}>
                {voixActive ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" /><path d="M16 9.5l5 5M21 9.5l-5 5" /></svg>}<span>Voix</span>
              </button>
              <button type="button" className={`kami-icon-btn${baladeActive ? ' is-on' : ''}`} aria-pressed={baladeActive} onClick={() => setBaladeActive(b => !b)}>
                {baladeActive ? <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(-20 12 12)" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l-1 5 3 3H7l3-3zM12 12v8" /></svg>}<span>{baladeActive ? 'Balade' : 'Posée'}</span>
              </button>
              <button type="button" ref={fermerDiscussion} className="kami-icon-btn kami-fermer" onClick={() => { setOuvert(false); voixPropre.current?.(); }} aria-label="Fermer la fenêtre de Kami">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg>
              </button>
            </div>
          </header>

          <div className="kami-code-banner">
            <span>
              <i className="kami-code-dot" /> {admin ? 'Chambre déverrouillée · Super Kami' : 'Emploi · Ambiances · Chambre privée'}
            </span>
            <span>
              {offresCount} offres · {hz.toLocaleString('fr-FR')} Hz
            </span>
          </div>

          <div className="kami-chat-messages">
            {messages.map(m => (
              <div
                key={m.id}
                className={`kami-msg ${m.auteur === 'kami' ? 'kami-msg-kami' : 'kami-msg-user'}`}
              >
                <div>{m.texte}</div>
                {m.auteur === 'kami' && (
                  <button
                    type="button"
                    className="kami-msg-replay"
                    onClick={() => parlerKawaii(m.cleVoix ?? m.texte, true)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></svg>Réécouter
                  </button>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="kami-quick-chips" aria-label="Commandes rapides de Kami">
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Active la dimension Sakura')}>
              Dimension Sakura
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Active le mode glace')}>
              Mode Glace
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Active le mode Nexus')}>
              Mode Nexus
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Mode Super Kami')}>
              Super Kami
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Filtre Cut-Out 2D')}>
              Cut-Out 2D
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Filtre Layout Posing')}>
              Layout Posing
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Filtre Vidéo Mapping')}>
              Vidéo Mapping
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Mets la palette rose sakura')}>
              Palette Sakura
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Mets la palette émeraude')}>
              Émeraude
            </button>
            <button type="button" className="kami-chip" onClick={() => envoyerMessage('Ouvre mes candidatures dans la Chambre')}>
              Courrier &amp; Chambre
            </button>
          </div>

          <form
            className={`kami-chat-input-bar${enEcoute ? ' est-a-l-ecoute' : ''}`}
            style={{ '--voix': energie.toFixed(2) } as CSSProperties}
            onSubmit={e => {
              e.preventDefault();
              envoyerMessage(saisie);
            }}
          >
            <button
              type="button"
              className={`kami-mic-btn${enEcoute ? ' is-listening' : ''}`}
              onClick={demarrerMicro}
              aria-pressed={enEcoute}
              aria-label={enEcoute ? 'Arrêter l’écoute' : 'Parler à Kami au micro'}
            >
              <span className="kami-mic-halo" aria-hidden="true" />
              {enEcoute ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="7.5" width="9" height="9" rx="2.2" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11.5" rx="3" /><path d="M5.5 11.2a6.5 6.5 0 0 0 13 0M12 17.7V21" /></svg>
              )}
            </button>
            <div className="kami-chat-champ">
              <input
                type="text"
                className="kami-chat-input"
                aria-label="Message pour Kami"
                maxLength={1200}
                value={saisie}
                onChange={e => setSaisie(e.target.value)}
                placeholder="Écris à Kami, ou touche le micro"
                tabIndex={enEcoute ? -1 : undefined}
              />
              {enEcoute && (
                <div className="kami-voix-scene" aria-hidden="true">
                  <span className="kami-voix-onde">
                    {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}
                  </span>
                  <span className={`kami-voix-texte${entendu ? ' a-du-texte' : ''}`}><span>{entendu || 'Je t’écoute…'}</span></span>
                </div>
              )}
              <p className="sr-only" role="status">{enEcoute ? (entendu ? `Kami entend : ${entendu}` : 'Kami t’écoute') : ''}</p>
            </div>
            <button type="submit" className="kami-send-btn" aria-label="Envoyer" disabled={enEcoute}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h14M13 6.5l5.5 5.5-5.5 5.5" /></svg>
            </button>
          </form>
        </aside>
      )}
    </div>
  );
  return aQuai && escale ? createPortal(couche, escale) : couche;
}
