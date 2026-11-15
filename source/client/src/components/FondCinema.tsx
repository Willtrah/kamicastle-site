import { useEffect, useRef, useState } from 'react';
import './fond-cinema.css';

export type DimensionCinema = 'papier' | 'glace';
const MEDIA = {
  papier: 'kami-jardin',
  glace: 'kami-glace',
} as const;
export const EVENEMENT_AMBIANCE = 'kami-ambiance-change';
// v2 (29 octobre 2026) : depuis la V2, la pause fige tout le décor (vidéo, toiles, gel, créatures). L'ancienne clé (v1)
// ne coupait que la vidéo de fond : reprise telle quelle, elle figeait tout le site chez qui l'avait activée avant la V2,
// sans qu'il s'en rende compte (constat du propriétaire). Elle n'est donc pas reprise, et on l'efface.
const CLE_PAUSE = 'kami-ambiance-pause-v2';
try { localStorage.removeItem('kami-ambiance-pause-v1'); } catch { /* stockage indisponible */ }

export function ambianceEnPause(): boolean {
  try { return localStorage.getItem(CLE_PAUSE) === 'true'; } catch { return false; }
}
export function reglerPauseAmbiance(pause: boolean): void {
  try { localStorage.setItem(CLE_PAUSE, String(pause)); } catch { /* préférence de session */ }
  window.dispatchEvent(new CustomEvent<boolean>(EVENEMENT_AMBIANCE, { detail: pause }));
}

/**
 * Décor vidéo cinématographique (Higgsfield Seedance 2.5 : kami-jardin.mp4 & kami-glace.mp4).
 * Le poster reste présent pendant le chargement, en économie de données, en
 * mouvement réduit et après erreur. Aucun état React n'est mis à jour par frame.
 * Les fichiers sont locaux : aucune requête Higgsfield au runtime.
 */
export function FondCinema({ dark, dimension = 'papier', imageFixe = false }: { dark: boolean; dimension?: DimensionCinema; imageFixe?: boolean }) {
  // Une nouvelle ambiance repart de son poster, même après une erreur média.
  return <SceneCinema key={dimension} dark={dark} dimension={dimension} imageFixe={imageFixe}/>;
}

function SceneCinema({ dark, dimension, imageFixe }: { dark: boolean; dimension: DimensionCinema; imageFixe: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [autorise, setAutorise] = useState(false);
  const [pret, setPret] = useState(false);
  const [echec, setEchec] = useState(false);
  const nom = MEDIA[dimension];
  const url = `${import.meta.env.BASE_URL}media/${nom}`;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const mouvement = matchMedia('(prefers-reduced-motion: reduce)');
    const connexion = (navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean };
    }).connection;
    let pause = ambianceEnPause();
    let annule = false;
    let delai = 0;
    let attache = false;

    const synchroniser = () => {
      window.clearTimeout(delai);
      if (mouvement.matches || connexion?.saveData) {
        video.pause();
        setAutorise(false);
        setPret(false);
        attache = false;
        return;
      }
      if (document.hidden || pause || echec) { video.pause(); return; }
      if (!attache) {
        delai = window.setTimeout(() => {
          if (annule || document.hidden || mouvement.matches || connexion?.saveData || pause) return;
          attache = true;
          setAutorise(true);
        }, 120);
      } else {
        void video.play().catch(() => { /* autoplay refusé : le poster suffit */ });
      }
    };
    const lire = () => {
      if (!annule && !document.hidden && !mouvement.matches && !connexion?.saveData && !pause && !echec) {
        void video.play().catch(() => { /* Safari/économie d'énergie */ });
      }
    };
    const lecture = () => {
      // Un play() en attente peut aboutir après un passage en arrière-plan.
      if (annule || document.hidden || mouvement.matches || connexion?.saveData || pause || echec) video.pause();
      else setPret(true);
    };
    const relanceTactile = () => {
      if (attache && video.paused && !annule && !document.hidden && !mouvement.matches && !connexion?.saveData && !pause && !echec) {
        void video.play().then(() => setPret(true)).catch(() => {});
      }
    };
    const preference = (event: Event) => {
      pause = (event as CustomEvent<boolean>).detail;
      synchroniser();
    };
    const stockage = (event: StorageEvent) => {
      if (event.key === CLE_PAUSE) { pause = ambianceEnPause(); synchroniser(); }
    };
    video.addEventListener('canplay', lire);
    video.addEventListener('loadeddata', lire);
    video.addEventListener('playing', lecture);
    document.addEventListener('visibilitychange', synchroniser);
    mouvement.addEventListener('change', synchroniser);
    connexion?.addEventListener('change', synchroniser);
    window.addEventListener(EVENEMENT_AMBIANCE, preference);
    window.addEventListener('storage', stockage);
    window.addEventListener('pointerdown', relanceTactile, { passive: true });
    synchroniser();
    return () => {
      annule = true;
      window.clearTimeout(delai);
      video.pause();
      video.removeEventListener('canplay', lire);
      video.removeEventListener('loadeddata', lire);
      video.removeEventListener('playing', lecture);
      document.removeEventListener('visibilitychange', synchroniser);
      mouvement.removeEventListener('change', synchroniser);
      connexion?.removeEventListener('change', synchroniser);
      window.removeEventListener(EVENEMENT_AMBIANCE, preference);
      window.removeEventListener('storage', stockage);
      window.removeEventListener('pointerdown', relanceTactile);
    };
  }, [dimension, echec, imageFixe]);

  // load() sans src annule le téléchargement si saveData/reduced devient actif.
  useEffect(() => { videoRef.current?.load(); }, [autorise, echec, dimension, imageFixe]);

  return (
    <div className={`fond-cinema fond-cinema--${dimension} ${dark || dimension === 'glace' ? 'est-sombre' : 'est-clair'}`} aria-hidden="true">
      <div className="fond-cinema-poster" style={{ backgroundImage: `url("${url}.webp")` }} />
      {!imageFixe && <video ref={videoRef} className={pret ? 'est-pret' : ''} muted loop playsInline
        preload="auto" poster={`${url}.webp`} tabIndex={-1}
        src={autorise && !echec ? `${url}.mp4` : undefined}
        onError={() => { if (autorise) { setEchec(true); setPret(false); } }}/>}
      <div className="fond-cinema-voile" />
      <div className="fond-cinema-grain" />
    </div>
  );
}
