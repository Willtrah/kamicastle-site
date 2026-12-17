import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { astre } from './nexus/Portraits';

export function KamiEnOrbite({ anime, attente }: { anime: boolean; attente: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const etat = useRef({ anime, attente });
  etat.current = { anime, attente };
  const [simple, basculer] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let rendu: T.WebGLRenderer;
    try {
      rendu = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      basculer(true);
      return;
    }
    const rose = astre('kami'),
      scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1.7, 1.7, 1.4, -1.4, 0.01, 30);
    scene.add(rose.corps);
    camera.position.z = 6;
    rendu.setPixelRatio(Math.min(1.7, window.devicePixelRatio));
    const mesure = new ResizeObserver(() =>
      rendu.setSize(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight), false),
    );
    mesure.observe(canvas);
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0,
      dernier = -100;
    const trame = (ms: number) => {
      raf = requestAnimationFrame(trame);
      if (document.hidden || ms - dernier < (calme.matches ? 500 : 32)) return;
      dernier = ms;
      const t = calme.matches ? 0 : ms / 1000;
      rose.anime(t, !calme.matches && etat.current.anime, true, etat.current.attente);
      rose.corps.position.y = Math.sin(t * 1.6) * 0.065;
      rendu.render(scene, camera);
    };
    trame(0);
    return () => {
      cancelAnimationFrame(raf);
      mesure.disconnect();
      rose.corps.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      rendu.dispose();
    };
  }, []);
  return simple ? (
    <span className="petite-rose" aria-hidden="true">
      ✿
    </span>
  ) : (
    <canvas aria-hidden="true" ref={ref} />
  );
}
