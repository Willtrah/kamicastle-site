import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './decor-peint.css';

/**
 * Lot L4 de la V2 : le plateau peint.
 * Une plaque peinte (papier découpé, GenTube) et son plan avant, découpé dans la même image
 * le long de sa propre crête : même matière, même lumière. Le plan avant suit le pointeur
 * un peu plus vite que la plaque (profondeur multiplane).
 *
 * Le décor ne gère ni les offres ni la navigation. Il reçoit l'ambiance, la pause et respecte
 * le mouvement réduit ; il expose sa lumière, son accent et son ombre en variables CSS
 * (--decor-lumiere, --decor-accent, --decor-ombre) sur la racine du document, pour que les
 * feuilles d'offres reçoivent la même lumière.
 */
export type AmbianceDecor = 'nuit' | 'nexus' | 'glace' | 'sakura' | 'dark' | 'bureau';

/** Bureau : une photographie d'architecture, immobile. Pas de plan avant, pas de parallaxe, pas de châssis. */
export const estPhotographie = (a: AmbianceDecor) => a === 'bureau';

export interface PlaqueDecor {
  nom: string;
  /** Cadrage de la plaque, bureau puis téléphone (object-position). */
  cadrage: string;
  cadrageTelephone: string;
  lumiere: string;
  accent: string;
  ombre: string;
}

export const PLAQUES: Record<AmbianceDecor, PlaqueDecor> = {
  // « Étoiles filantes » : le cosmos d'origine du site (demande du propriétaire, 29 oct. 2026). L'identifiant reste « nuit »
  // pour garder les préférences enregistrées ; le tableau est une image du ciel vivant, sans plan avant.
  nuit: { nom: 'Étoiles filantes', cadrage: '50% 50%', cadrageTelephone: '50% 50%', lumiere: '#C9B8FF', accent: '#EDE7FF', ombre: '#07061A' },
  nexus: { nom: 'Nexus', cadrage: '4% 70%', cadrageTelephone: '84% 58%', lumiere: '#FF5A3C', accent: '#FF8A6B', ombre: '#120201' },
  glace: { nom: 'Glace', cadrage: '70% 60%', cadrageTelephone: '94% 56%', lumiere: '#8FE8F0', accent: '#E8F4FF', ombre: '#04122A' },
  sakura: { nom: 'Sakura', cadrage: '60% 62%', cadrageTelephone: '88% 58%', lumiere: '#F3C9E6', accent: '#F7B8D0', ombre: '#170A2A' },
  dark: { nom: 'Dark Kami', cadrage: '50% 45%', cadrageTelephone: '50% 45%', lumiere: '#38BDF8', accent: '#F2D59B', ombre: '#05050C' },
  bureau: { nom: 'Bureau', cadrage: '50% 55%', cadrageTelephone: '80% 50%', lumiere: '#E3B26B', accent: '#F2EEE6', ombre: '#0B0C10' },
};

/** Durée du changement de décor (châssis de théâtre), dessiné à 12 images par seconde. */
export const DUREE_CHASSIS = 750;

// ?v : les tableaux changent parfois (29 oct. : étoiles filantes sans traînées peintes) ; le paramètre évite une image en cache.
const media = (fichier: string) => `${import.meta.env.BASE_URL}media/v2/${fichier}?v=20261029b`;

function requeteMouvement(): MediaQueryList | null {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)'); } catch { return null; }
}

/** Préférence « mouvement réduit », suivie en direct : un changement en cours de session s'applique tout de suite. */
function useMouvementReduit(): boolean {
  const [reduit, setReduit] = useState(() => requeteMouvement()?.matches ?? false);
  useEffect(() => {
    const q = requeteMouvement(); if (!q) return;
    const suivre = () => setReduit(q.matches);
    suivre();
    q.addEventListener?.('change', suivre);
    return () => q.removeEventListener?.('change', suivre);
  }, []);
  return reduit;
}

function Plaque({ ambiance, etat }: { ambiance: AmbianceDecor; etat: 'stable' | 'sort' | 'entre' }) {
  const p = PLAQUES[ambiance];
  const style = { '--cadrage': p.cadrage, '--cadrage-tel': p.cadrageTelephone } as CSSProperties;
  if (ambiance === 'dark') {
    return (
      <div className={`decor-plaque decor-plaque--${etat}`} data-ambiance={ambiance} style={style}>
        <div className="decor-fond decor-fond--dark" data-prof="0.25" />
      </div>
    );
  }
  return (
    <div className={`decor-plaque decor-plaque--${etat}`} data-ambiance={ambiance} style={style}>
      <img className="decor-fond" src={media(`${ambiance}.webp`)} alt="" decoding="async" draggable={false} data-prof="0.25" />
      {!estPhotographie(ambiance) && <img className="decor-avant" src={media(`${ambiance}-avant.webp`)} alt="" decoding="async" draggable={false} data-prof="1" />}
    </div>
  );
}

export function DecorPeint({ ambiance, pause = false }: { ambiance: AmbianceDecor; pause?: boolean }) {
  const racine = useRef<HTMLDivElement>(null);
  const reduit = useMouvementReduit();
  const [affichee, setAffichee] = useState(ambiance);
  const [sortante, setSortante] = useState<AmbianceDecor | null>(null);

  // Changement d'ambiance : la plaque sort par le bas, la suivante descend des cintres.
  // En pause ou en mouvement réduit, le décor change d'un coup, sans châssis.
  const immediat = pause || reduit;
  const immediatRef = useRef(immediat);
  immediatRef.current = immediat;
  const minuteur = useRef<number | undefined>(undefined);
  const precedente = useRef(ambiance);
  useEffect(() => {
    const avant = precedente.current;
    if (ambiance === avant) return;
    precedente.current = ambiance;
    window.clearTimeout(minuteur.current);
    // Bureau entre et sort sans châssis de théâtre : la photographie apparaît d'un coup.
    if (immediatRef.current || estPhotographie(ambiance) || estPhotographie(avant)) { setSortante(null); setAffichee(ambiance); return; }
    setSortante(avant); setAffichee(ambiance);
    minuteur.current = window.setTimeout(() => setSortante(null), DUREE_CHASSIS);
  }, [ambiance]);
  // Pause ou mouvement réduit pendant un changement : on termine tout de suite.
  useEffect(() => { if (immediat) { window.clearTimeout(minuteur.current); setSortante(null); } }, [immediat]);
  useEffect(() => () => window.clearTimeout(minuteur.current), []);

  // Lumière partagée avec le reste du site.
  useEffect(() => {
    const s = document.documentElement.style, p = PLAQUES[affichee];
    s.setProperty('--decor-lumiere', p.lumiere); s.setProperty('--decor-accent', p.accent); s.setProperty('--decor-ombre', p.ombre);
    document.documentElement.dataset.decor = affichee;
    return () => {
      for (const k of ['--decor-lumiere', '--decor-accent', '--decor-ombre']) s.removeProperty(k);
      delete document.documentElement.dataset.decor;
    };
  }, [affichee]);

  const fixe = estPhotographie(affichee);
  // Parallaxe : seulement quand le pointeur bouge, jamais en pause, en mouvement réduit ou onglet masqué.
  // Dès que l'une de ces conditions apparaît, l'image en attente est annulée et les plans reviennent à zéro.
  useEffect(() => {
    const el = racine.current; if (!el) return;
    let cible = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, frame = 0;
    // La préférence est relue en direct à chaque image : aucune image ne peut partir entre son
    // changement et le nouveau rendu de React.
    const q = requeteMouvement();
    const actif = () => !immediat && !fixe && !q?.matches && !document.hidden;
    const appliquer = () => {
      for (const img of el.querySelectorAll<HTMLElement>('[data-prof]')) {
        const k = Number(img.dataset.prof);
        img.style.translate = pos.x || pos.y ? `${(-pos.x * 14 * k).toFixed(2)}px ${(-pos.y * 6 * k).toFixed(2)}px` : '';
      }
    };
    const arreter = () => { if (frame) cancelAnimationFrame(frame); frame = 0; cible = { x: 0, y: 0 }; pos = { x: 0, y: 0 }; appliquer(); };
    const pas = () => {
      frame = 0;
      if (!actif()) { arreter(); return; }
      pos = { x: pos.x + (cible.x - pos.x) * 0.1, y: pos.y + (cible.y - pos.y) * 0.1 };
      appliquer();
      if (Math.abs(cible.x - pos.x) + Math.abs(cible.y - pos.y) > 0.002) frame = requestAnimationFrame(pas);
    };
    const bouger = (e: PointerEvent) => {
      if (!actif() || e.pointerType === 'touch') return;
      cible = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 };
      if (!frame) frame = requestAnimationFrame(pas);
    };
    const visibilite = () => { if (document.hidden) arreter(); };
    const preference = () => { if (q?.matches) arreter(); };
    q?.addEventListener?.('change', preference);
    if (!actif()) arreter();
    window.addEventListener('pointermove', bouger, { passive: true });
    document.addEventListener('visibilitychange', visibilite);
    return () => {
      window.removeEventListener('pointermove', bouger);
      document.removeEventListener('visibilitychange', visibilite);
      q?.removeEventListener?.('change', preference);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [immediat, fixe]);

  return (
    <div ref={racine} className={`decor-peint${pause ? ' est-en-pause' : ''}`} aria-hidden="true">
      {sortante && <Plaque key={`s-${sortante}`} ambiance={sortante} etat="sort" />}
      <Plaque key={`a-${affichee}`} ambiance={affichee} etat={sortante ? 'entre' : 'stable'} />
      <div className="decor-voile" />
    </div>
  );
}
