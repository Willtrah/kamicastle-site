import { useEffect, useId, useRef, useState } from 'react';
import { playPlaneteBulleSound } from '../utils/sound';
import { parlerVoixKami } from '../utils/voix-kami';
import { useMasse } from '../renaissance/nexus/naissance';
import './super-kami.css';

export interface SuperKamiAvatarProps {
  /** Apparence privée ; l'autorisation réelle reste contrôlée par Studio et le serveur. */
  evolue?: boolean;
  actif?: boolean;
  parle?: boolean;
  compact?: boolean;
}

const PENSEES_SUPER_KAMI = [
  'Kami veille sur ton château ✨',
  'Touche mes anneaux cosmiques ! ✨',
  'Prête pour tes candidatures et ton courrier 💌',
  'Cadence 24 images/seconde, zéro stress 🌸',
];

/** Aucun RAF : les quelques transformations CSS s'arrêtent avec la visibilité de la page. */
function useMouvementKami() {
  const [anime, setAnime] = useState(false);
  useEffect(() => {
    const preference = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const synchroniser = () => setAnime(!document.hidden && !preference?.matches);
    synchroniser();
    document.addEventListener('visibilitychange', synchroniser);
    preference?.addEventListener('change', synchroniser);
    return () => {
      document.removeEventListener('visibilitychange', synchroniser);
      preference?.removeEventListener('change', synchroniser);
    };
  }, []);
  return anime;
}

/** Les lunettes apparaissent après la naissance dans le Nexus. */
export default function SuperKamiAvatar({ evolue: demande = false, actif = false, parle = false, compact = false }: SuperKamiAvatarProps) {
  const evolue = useMasse() > 0 && demande;
  const identifiant = `sk-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const anime = useMouvementKami();
  const [regard, setRegard] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [chatouille, setChatouille] = useState(false);
  const [indicePensee, setIndicePensee] = useState(0);
  const timerChatouille = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerChatouille.current), []);

  const surPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!anime) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setRegard({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    });
  };

  const surPointerLeave = () => {
    setRegard({ x: 0, y: 0 });
  };

  const surClick = () => {
    if (compact) return;
    setChatouille(true);
    setIndicePensee(i => (i + 1) % PENSEES_SUPER_KAMI.length);
    playPlaneteBulleSound(true);
    parlerVoixKami('planete-chatouille');
    window.clearTimeout(timerChatouille.current);
    timerChatouille.current = window.setTimeout(() => setChatouille(false), 1800);
  };

  const dx = (regard.x * 4.2).toFixed(2);
  const dy = (regard.y * 3.4).toFixed(2);

  return (
    <div
      className={`sk-avatar${evolue ? ' is-evolue' : ''}${actif ? ' is-actif' : ''}${parle ? ' is-parle' : ''}${compact ? ' is-compact' : ''}${chatouille ? ' is-chatouille' : ''}`}
      data-anime={anime}
      role={compact ? undefined : 'button'}
      tabIndex={compact ? undefined : 0}
      aria-label={compact ? undefined : `Chatouiller ${evolue ? 'Super Kami' : 'Kami'}`}
      onPointerMove={surPointerMove}
      onPointerLeave={surPointerLeave}
      onClick={compact ? undefined : surClick}
      onKeyDown={compact ? undefined : e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          surClick();
        }
      }}
    >
      {!compact && chatouille && (
        <span className="sk-bulle-vie" role="status">
          {PENSEES_SUPER_KAMI[indicePensee]}
        </span>
      )}
      <svg className="sk-portrait" viewBox="0 0 240 240" role="img" aria-hidden={compact ? undefined : true} aria-label={compact ? (evolue ? 'Super Kami, lunettes de soleil et anneaux dorés' : 'Kami, petite planète violette') : undefined}>
        <defs>
          <radialGradient id={`${identifiant}-sphere`} cx=".29" cy=".22" r=".86">
            <stop stopColor="#fff4ff" />
            <stop offset=".27" stopColor="#e8bffa" />
            <stop offset=".57" stopColor="#b389e7" />
            <stop offset=".83" stopColor="#7651ae" />
            <stop offset="1" stopColor="#3a255b" />
          </radialGradient>
          <radialGradient id={`${identifiant}-aura`}>
            <stop stopColor={evolue ? '#ffe8a3' : '#cbb3ff'} stopOpacity=".32" />
            <stop offset=".66" stopColor="#a989e7" stopOpacity=".12" />
            <stop offset="1" stopColor="#a989e7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${identifiant}-anneau`} x1="0" y1="0" x2="1" y2=".5">
            <stop stopColor={evolue ? '#f8d99f' : '#bda0ef'} stopOpacity=".2" />
            <stop offset=".34" stopColor={evolue ? '#ffe8ba' : '#e4ceff'} />
            <stop offset=".65" stopColor={evolue ? '#d6b675' : '#bc98e8'} />
            <stop offset="1" stopColor={evolue ? '#fff5d9' : '#f2eaff'} stopOpacity=".5" />
          </linearGradient>
          <linearGradient id={`${identifiant}-verre`} x1="0" y1="0" x2=".8" y2="1">
            <stop stopColor="#56446f" />
            <stop offset=".42" stopColor="#21182f" />
            <stop offset="1" stopColor="#0d1121" />
          </linearGradient>
          <linearGradient id={`${identifiant}-reflet`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#fff7df" stopOpacity=".9" />
            <stop offset="1" stopColor="#ceb5ff" stopOpacity=".1" />
          </linearGradient>
          <clipPath id={`${identifiant}-disque`}><circle cx="120" cy="119" r="61" /></clipPath>
        </defs>
        <circle className="sk-aura" cx="120" cy="119" r="111" fill={`url(#${identifiant}-aura)`} />
        <ellipse className="sk-ombre" cx="122" cy="205" rx="45" ry="6" fill="#140d25" opacity=".18" />
        <g className="sk-flotte">
          <g className="sk-anneau-arriere" transform="rotate(-19 120 130)">
            <path d="M20 131C20 94 220 94 220 131" fill="none" stroke={`url(#${identifiant}-anneau)`} strokeWidth="7" />
            <path d="M15 131C15 87 225 87 225 131" fill="none" stroke="#eee0ff" strokeWidth=".8" opacity=".35" />
          </g>
          <circle cx="120" cy="119" r="61" fill={`url(#${identifiant}-sphere)`} />
          <g clipPath={`url(#${identifiant}-disque)`} fill="none">
            <path d="M52 100Q97 67 170 81M50 107Q111 70 185 96" stroke="#fff1ff" strokeWidth="2" opacity=".16" />
            <path d="M51 142Q123 174 188 129M66 165Q148 187 184 136" stroke="#492a72" strokeWidth="4" opacity=".1" />
            <ellipse cx="97" cy="84" rx="30" ry="13" transform="rotate(-28 97 84)" fill="#fff" opacity=".24" />
            <path d="M76 91Q83 78 98 72" stroke="#fff9ff" strokeWidth="3" strokeLinecap="round" opacity=".74" />
          </g>
          <circle cx="120" cy="119" r="60.5" fill="none" stroke="#f4dfff" strokeWidth="1" opacity=".26" />
          {/* Le suivi est porté par un parent : le clignement anime déjà transform sur .sk-yeux. */}
          <g transform={`translate(${dx} ${dy})`}><g className="sk-yeux">
            <ellipse cx="101" cy="117" rx="5.1" ry="7" fill="#30203e" />
            <ellipse cx="140" cy="117" rx="5.1" ry="7" fill="#30203e" />
            <circle cx="99.4" cy="114.5" r="1.7" fill="#fff" />
            <circle cx="138.4" cy="114.5" r="1.7" fill="#fff" />
          </g></g>
          <ellipse cx="86" cy="132" rx="8" ry="4" fill="#f3a4ce" opacity={chatouille ? '.82' : '.45'} />
          <ellipse cx="155" cy="132" rx="8" ry="4" fill="#f3a4ce" opacity={chatouille ? '.82' : '.45'} />
          <path className="sk-sourire" d="M111 135Q120 143 131 132" fill="none" stroke="#372044" strokeWidth="3" strokeLinecap="round" />
          <ellipse className="sk-bouche" cx="121" cy="137" rx="6" ry="5" fill="#372044" />
          {/* Même séparation pour conserver la transition d'évolution des lunettes. */}
          <g transform={`translate(${(regard.x * 2.4).toFixed(2)} ${(regard.y * 1.8).toFixed(2)})`}><g className="sk-lunettes">
            <path d="M76 107L87 112M154 111L165 104" fill="none" stroke="#f6d7a3" strokeWidth="4" strokeLinecap="round" />
            <path d="M119 113Q123 109 127 112" fill="none" stroke="#f6d7a3" strokeWidth="4" />
            <path d="M85 106Q102 102 118 108L116 123Q114 132 101 132Q88 130 87 120Z" fill={`url(#${identifiant}-verre)`} stroke="#eed4a7" strokeWidth="2.5" />
            <path d="M127 108Q143 102 158 106L157 119Q155 130 142 132Q129 132 128 122Z" fill={`url(#${identifiant}-verre)`} stroke="#eed4a7" strokeWidth="2.5" />
            <path d="M91 110L107 108L93 123Z M133 111L149 108L135 123Z" fill={`url(#${identifiant}-reflet)`} opacity=".65" />
            <path d="M105 110L111 110L99 123L96 123Z M148 111L152 111L140 123L137 123Z" fill="#d9c6ff" opacity=".3" />
            <path className="sk-reflet-lunette" d="M157 104v9M152.5 108.5h9" stroke="#fff8dc" strokeWidth="1.5" strokeLinecap="round" />
          </g></g>
          <g className="sk-anneau-avant" transform="rotate(-19 120 130)">
            <path d="M20 131C20 167 220 167 220 131" fill="none" stroke={`url(#${identifiant}-anneau)`} strokeWidth="7" />
            <path d="M21 132C31 165 213 162 219 132" fill="none" stroke="#fff9e8" strokeWidth="1" opacity=".65" />
          </g>
          <g className="sk-satellite">
            <circle cx="200" cy="82" r="8" fill="#eacbff" />
            <circle cx="197.5" cy="79" r="2" fill="#fff" opacity=".7" />
            {evolue && <circle cx="42" cy="158" r="5.5" fill="#fde68a" opacity=".9" />}
          </g>
        </g>
        <g className="sk-etincelles" fill="none" strokeLinecap="round">
          <path d="M47 58v12M41 64h12" stroke="#e8caff" strokeWidth="1.5" />
          <path d="M190 170v10M185 175h10" stroke="#ffe2ab" strokeWidth="1.4" />
          <circle cx="53" cy="180" r="2" fill="#dfc1ff" stroke="none" />
          <circle cx="183" cy="51" r="1.5" fill="#ffe2ab" stroke="none" />
        </g>
        {chatouille && (
          <g className="sk-coeurs-vie" aria-hidden="true">
            <path d="M72 52c-3-5-10-4-10 2 0 5 10 10 10 10s10-5 10-10c0-6-7-7-10-2z" fill="#ff7ab8" />
            <path d="M174 58c-2.2-3.8-7.5-3-7.5 1.5 0 3.8 7.5 7.5 7.5 7.5s7.5-3.7 7.5-7.5c0-4.5-5.3-5.3-7.5-1.5z" fill="#fde047" />
          </g>
        )}
        {actif && <g className="sk-pensees" fill="#f8e2b4"><circle cx="103" cy="214" r="2.5" /><circle cx="120" cy="214" r="2.5" /><circle cx="137" cy="214" r="2.5" /></g>}
      </svg>
    </div>
  );
}

/** À monter une seule fois quand admin passe de false à true, jamais sur un simple changement de tiroir. */
export function SuperKamiEvolution({ onTerminee }: { onTerminee: () => void }) {
  const terminer = useRef(onTerminee);
  terminer.current = onTerminee;
  useEffect(() => {
    const preference = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let fini = false;
    let minuterie: ReturnType<typeof setTimeout> | undefined;
    const fin = () => {
      if (fini) return;
      fini = true;
      clearTimeout(minuterie);
      terminer.current();
    };
    const verifier = () => { if (document.hidden || preference?.matches) fin(); };
    document.addEventListener('visibilitychange', verifier);
    preference?.addEventListener('change', verifier);
    // Ne jamais retarder l'accès privé : la scène n'intercepte ni les clics ni le clavier.
    minuterie = setTimeout(fin, document.hidden || preference?.matches ? 0 : 1600);
    return () => {
      fini = true;
      clearTimeout(minuterie);
      document.removeEventListener('visibilitychange', verifier);
      preference?.removeEventListener('change', verifier);
    };
  }, []);
  return <div className="sk-evolution" role="status" aria-live="polite" aria-atomic="true">
    <div className="sk-evolution-scene" aria-hidden="true" inert><i className="sk-onde sk-onde-a" /><i className="sk-onde sk-onde-b" /><SuperKamiAvatar evolue /><span className="sk-orbite" /></div>
    <div className="sk-evolution-legende"><span>Espace privé déverrouillé</span><strong>Super Kami</strong><p>On passe à la suite, ensemble.</p></div>
  </div>;
}
