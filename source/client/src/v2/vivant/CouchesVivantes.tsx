import { useEffect, useRef, useState } from 'react';
import { CosmosCanvas } from '../../components/CosmosCanvas';
import { FondCinema } from '../../components/FondCinema';
import { FrostCursorWake } from '../../components/FrostCursorWake';
import { FrostDendrites } from '../../components/FrostDendrites';
import { NexusCanvas } from '../../components/NexusCanvas';
import { EdenSakuraCanvas } from '../../components/EdenSakuraCanvas';
import { EtoilesPremierPlan } from './EtoilesPremierPlan';
import { NexusPremierPlan } from './NexusPremierPlan';
import type { AmbianceDecor } from '../decor/DecorPeint';
import { niveauGraphique } from '../../utils/sobriete';
import './verre-vivant.css';

/**
 * Le vivant des dimensions (demandes du propriétaire, 29 octobre 2026 : « du fun ET du premium », puis
 * « tu vois l'écran se cryogéniser en direct… tu faisais un clic, le poisson se retournait »).
 *
 * Deux étages :
 * 1. Le fond vivant, SOUS les zones de lecture (contexte isolé `.couches-vivantes`) :
 *    Étoiles filantes : le cosmos d'origine ; Glace : la vidéo de glace, la neige et les cristaux ;
 *    Nexus : son ciel animé (pluie de signes, vortex, cubes).
 * 2. Le premier plan, DEVANT les fiches quand il le faut (`.couches-avant`, sans contexte d'empilement : chaque
 *    couche garde son niveau d'origine, comme avant la V2 ; aucun clic n'est intercepté) :
 *    - Glace : le gel envahit tout l'écran pendant l'entrée (dendrites, onde de choc, flash), puis se retire vers
 *      les bords et passe derrière le texte ; les cristaux suivent le pointeur et éclatent au clic, au-dessus des fiches ;
 *    - Nexus : l'ouverture du portail balaie l'écran ; un clic fait jaillir une gerbe de signes du Nexus ;
 *    - Sakura : les carpes koï et leurs ondes, les pétales proches et les lucioles qui rejoignent le doigt
 *      (le paysage reste derrière) ;
 *    - Étoiles filantes : l'étoile lancée au clic et quelques passages rares.
 * Bureau : rien (photographie sobre, par nature).
 *
 * Pause du décor : plus aucune couche n'est montée (ni gel, ni flash, ni portail) ; le tableau peint reste seul.
 * Mouvement réduit : chaque couche le respecte elle-même, et verre-vivant.css coupe les flashes CSS.
 */
/** Clusters de Cristaux de Quartz / Glace 3D Bioluminescents aux coins inférieurs (WA0081 & WA0088) */
function CristauxDeGlace() {
  return (
    <>
      <svg className="frost-crystal-cluster frost-cluster-left" viewBox="0 0 260 320" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="iceSpireLitL" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95"/>
            <stop offset="38%" stopColor="#67e8f9" stopOpacity="0.85"/>
            <stop offset="100%" stopColor="#0e7490" stopOpacity="0.9"/>
          </linearGradient>
          <linearGradient id="iceSpireShadeL" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a5f3fc" stopOpacity="0.88"/>
            <stop offset="50%" stopColor="#0284c7" stopOpacity="0.78"/>
            <stop offset="100%" stopColor="#04162e" stopOpacity="0.95"/>
          </linearGradient>
        </defs>
        {/* Pointe principale haute gauche */}
        <polygon points="-10,330 22,120 78,25 64,195" fill="url(#iceSpireLitL)"/>
        <polygon points="78,25 104,135 68,330 -10,330 64,195" fill="url(#iceSpireShadeL)"/>
        <polyline points="22,120 78,25 64,195 -10,330" stroke="#ffffff" strokeWidth="1.6" strokeOpacity="0.9"/>
        {/* Pointe secondaire inclinée vers la droite */}
        <polygon points="35,330 92,165 156,95 128,235" fill="url(#iceSpireLitL)"/>
        <polygon points="156,95 168,185 112,330 35,330 128,235" fill="url(#iceSpireShadeL)"/>
        <polyline points="92,165 156,95 128,235 35,330" stroke="#e0f2fe" strokeWidth="1.4" strokeOpacity="0.88"/>
        {/* Pointe courte d'avant-plan */}
        <polygon points="88,330 142,225 198,180 172,275" fill="url(#iceSpireLitL)"/>
        <polygon points="198,180 205,242 158,330 88,330 172,275" fill="url(#iceSpireShadeL)"/>
        <polyline points="142,225 198,180 172,275" stroke="#ffffff" strokeWidth="1.2"/>
      </svg>
      <svg className="frost-crystal-cluster frost-cluster-right" viewBox="0 0 260 320" fill="none" aria-hidden="true">
        {/* Pointe principale haute droite */}
        <polygon points="270,330 238,118 182,22 196,192" fill="url(#iceSpireLitL)"/>
        <polygon points="182,22 156,132 192,330 270,330 196,192" fill="url(#iceSpireShadeL)"/>
        <polyline points="238,118 182,22 196,192 270,330" stroke="#ffffff" strokeWidth="1.6" strokeOpacity="0.9"/>
        {/* Pointe secondaire inclinée vers la gauche */}
        <polygon points="225,330 168,162 104,92 132,232" fill="url(#iceSpireLitL)"/>
        <polygon points="104,92 92,182 148,330 225,330 132,232" fill="url(#iceSpireShadeL)"/>
        <polyline points="168,162 104,92 132,232 225,330" stroke="#e0f2fe" strokeWidth="1.4" strokeOpacity="0.88"/>
        {/* Pointe courte d'avant-plan */}
        <polygon points="172,330 118,222 62,178 88,272" fill="url(#iceSpireLitL)"/>
        <polygon points="62,178 55,240 102,330 172,330 88,272" fill="url(#iceSpireShadeL)"/>
        <polyline points="118,222 62,178 88,272" stroke="#ffffff" strokeWidth="1.2"/>
      </svg>
    </>
  );
}


export function CouchesVivantes({ ambiance, pause, suspendu = false, dark, gel, ouvertureNexus, etiquettes }: {
  ambiance: AmbianceDecor;
  pause: boolean;
  /** Suspension temporaire (portail des dimensions ouvert) : rien n'est rendu derrière, sans toucher à la pause. */
  suspendu?: boolean;
  dark: boolean;
  /** Le gel est en train de gagner l'écran (entrée en Glace). */
  gel: boolean;
  /** Le portail du Nexus s'ouvre. */
  ouvertureNexus: boolean;
  etiquettes: string[];
}) {
  const glace = ambiance === 'glace', nexus = ambiance === 'nexus', darkEclipse = ambiance === 'dark';
  const niv = niveauGraphique();
  const leger = niv !== 'riche';
  // Sur téléphone ou matériel limité, le poster reste animé par le ciel Canvas sans décodage vidéo simultané.
  const glaceLegere = glace && (leger || (typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches));
  const anime = !pause;
  // Onglet masqué : les animations CSS (portail, givre) sont mises en pause explicitement, sans compter sur le navigateur.
  const [cache, setCache] = useState(() => typeof document !== 'undefined' && document.hidden);
  useEffect(() => { const v = () => setCache(document.hidden); document.addEventListener('visibilitychange', v); return () => document.removeEventListener('visibilitychange', v); }, []);
  // Un gel interrompu par la pause ne repart pas à la reprise : il est consommé jusqu'à sa fin naturelle.
  const gelCoupe = useRef(false);
  if (pause && gel) gelCoupe.current = true;
  if (!gel) gelCoupe.current = false;
  const gelVisible = anime && gel && !gelCoupe.current;
  // Pause : aucune couche vivante n'est montée (ni canvas, ni gel, ni flash, ni portail) ; le tableau peint reste seul.
  if (pause || suspendu || ambiance === 'bureau') return null;
  const cachee = cache ? ' est-cachee' : '';
  return (
    <>
      {/* 1. Fond vivant, sous les zones de lecture (.shell est à 1).
          Sur Redmi Note 11 / mode fluide, on évite d'empiler un second CosmosCanvas plein écran derrière AtelierLumiereCanvas. */}
      <div className={`couches-vivantes${cachee}`} aria-hidden="true">
        {ambiance === 'nuit' && !leger && <CosmosCanvas dark={dark} clicAuPremierPlan/>}
        {glace && <><FondCinema key="glace" dimension="glace" dark imageFixe={glaceLegere}/>{niv !== 'sobre' && <CosmosCanvas dark={dark} ice videoOverlay/>}</>}
        {nexus && <NexusCanvas active etiquettes={etiquettes}/>}
        {darkEclipse && <div className="dark-eclipse-voile" />}
      </div>
      {/* 2. Premier plan, sans contexte d'empilement : Sakura et les étoiles du clic à 12 (sous le menu, à 20) ;
          le gel (38 et 88 pendant l'entrée, puis 0 derrière le texte), le portail du Nexus (86) et les cristaux du
          curseur (95) aux niveaux d'avant la V2. Les dialogues (2000) restent au-dessus de tout. */}
      <div className={`couches-avant${cachee}`} aria-hidden="true">
        {ambiance === 'sakura' && <EdenSakuraCanvas active dark={dark} premierPlan/>}
        {ambiance === 'nuit' && <EtoilesPremierPlan dark={dark}/>}
        {glace && <FrostDendrites freezing={gelVisible} ice/>}
        {glace && <div className={`kaguya-frost-overlay is-frozen ${gelVisible?'is-freezing':''}`}>
          <div className="frost-shockwave-ring"/>
          <div className="frost-icicles-top"/>
          <div className="frost-corner frost-tl"/>
          <div className="frost-corner frost-tr"/>
          <div className="frost-corner frost-bl"/>
          <div className="frost-corner frost-br"/>
          <CristauxDeGlace/>
        </div>}
        {glace && !glaceLegere && <FrostCursorWake active/>}
        {nexus && <div className={`nexus-portal-overlay is-open ${ouvertureNexus?'is-activating':''}`}/>}
        {nexus && <NexusPremierPlan/>}
      </div>
    </>
  );
}
