import { useEffect, useId, useRef, useState } from 'react';
import * as T from 'three';
import { astre } from './nexus/Portraits';

/** Portrait partagé avec le Versus : aucune seconde interprétation du personnage. */
export function PlaneteEnOrbite({ genre, anime, attente, pose = '' }: {
  genre: 'kami' | 'dark'; anime: boolean; attente: boolean; pose?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const etat = useRef({ anime, attente, pose });
  etat.current = { anime, attente, pose };
  const uid = useId().replace(/:/g, '');
  const [simple, basculer] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let rendu: T.WebGLRenderer;
    try {
      rendu = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      basculer(true);
      return;
    }
    const planete = astre(genre),
      scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1.7, 1.7, 1.4, -1.4, 0.01, 30);
    scene.add(planete.corps);
    camera.position.z = 6;
    rendu.setPixelRatio(Math.min(1.7, window.devicePixelRatio));
    let sale = true;
    const dimensionner = () => {
      const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
      // Préserver une sphère ronde dans le théâtre et dans les salons de toute taille.
      const demiH = Math.max(1.4, 1.7 * h / w);
      camera.left = -demiH * w / h;
      camera.right = demiH * w / h;
      camera.top = demiH;
      camera.bottom = -demiH;
      camera.updateProjectionMatrix();
      rendu.setSize(w, h, false);
      sale = true;
    };
    const mesure = new ResizeObserver(dimensionner);
    mesure.observe(canvas);
    dimensionner();
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0,
      dernier = -100,
      dernierEtat = '';
    const trame = (ms: number) => {
      raf = requestAnimationFrame(trame);
      if (document.hidden || ms - dernier < 40) return;
      const cle = [etat.current.anime, etat.current.attente, etat.current.pose].join('/');
      if (calme.matches && !sale && cle === dernierEtat) return;
      dernierEtat = cle;
      sale = false;
      dernier = ms;
      const t = calme.matches ? 0 : ms / 1000;
      planete.anime(t, !calme.matches && etat.current.anime, true, etat.current.attente, etat.current.pose);
      planete.corps.position.y = Math.sin(t * 1.6) * 0.065;
      rendu.render(scene, camera);
    };
    const perdreContexte = () => basculer(true);
    canvas.addEventListener('webglcontextlost', perdreContexte);
    trame(0);
    return () => {
      canvas.removeEventListener('webglcontextlost', perdreContexte);
      cancelAnimationFrame(raf);
      mesure.disconnect();
      planete.corps.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      rendu.dispose();
    };
  }, [genre, simple]);
  return simple && genre === 'dark' ? (
    <svg viewBox="0 0 300 245" aria-hidden="true" className="dk-portrait-repli">
      <defs>
        <radialGradient id={uid} cx=".3" cy=".25" r=".8">
          <stop stopColor="#b7dfff"/><stop offset=".38" stopColor="#5969bb"/>
          <stop offset=".8" stopColor="#303568"/><stop offset="1" stopColor="#74daff"/>
        </radialGradient>
      </defs>
      <ellipse cx="150" cy="133" rx="130" ry="29" fill="none" stroke="#ffda85" strokeWidth="6" transform="rotate(-17 150 133)"/>
      <circle cx="150" cy="126" r="88" fill={'url(#'+uid+')'}/>
      <path d="m165 42-9-24 19 10 8-23 11 22 17-11-6 28z" fill="#ffda85"/>
      {[119,181].map((x,i)=><g key={x}>
        <ellipse cx={x} cy="119" rx="8" ry={pose==='dort'?2:14} fill="#fffdea"/>
        <circle cx={x} cy="118" r="3" fill="#23112f"/>
        <path d={i?'m173 97 14-6':'m111 91 14 6'} stroke="#ffda85" strokeWidth="4" strokeLinecap="round"/>
        <ellipse cx={x+(i?18:-18)} cy="141" rx="7" ry="4" fill="#fa84ac"/>
      </g>)}
      <path d="M144 144h12" stroke="#23112f" strokeWidth="4" strokeLinecap="round"/>
      <path d="M20 133a130 29 0 0 0 260 0" fill="none" stroke="#ffda85" strokeWidth="6" transform="rotate(-17 150 133)"/>
    </svg>
  ) : simple ? (
    <span className="petite-rose" aria-hidden="true">
      ✿
    </span>
  ) : (
    <canvas aria-hidden="true" ref={ref} />
  );
}
