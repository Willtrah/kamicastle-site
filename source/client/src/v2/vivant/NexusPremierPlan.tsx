import { useEffect, useRef } from 'react';
import { dprDecor } from '../../utils/sobriete';

/**
 * Nexus au premier plan (29 octobre 2026) : comme la Glace (cristaux) et Sakura (pétales), le Nexus répond au geste
 * devant les fiches. Un clic ou un toucher fait jaillir une gerbe de signes du Nexus (katakana, hexadécimal) et un
 * anneau hexagonal, aux couleurs de la teinte choisie (--nx-a-rgb, --nx-b-rgb). Aucun clic intercepté, rien au repos,
 * rien en mouvement réduit ni onglet caché.
 */
const SIGNES = 'アイウエオカキクケコサシスセソ0123456789ABCDEF∞⬡ΔΩ≡';
interface Signe { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; car: string; taille: number; teinte: 'a' | 'b'; }
interface Anneau { x: number; y: number; r: number; life: number; maxLife: number; }

export function NexusPremierPlan() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, contexte = cv?.getContext('2d');
    if (!cv || !contexte) return;
    const ctx: CanvasRenderingContext2D = contexte;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
    let W = 0, H = 0, dpr = 1, raf = 0, precedent = 0;
    const signes: Signe[] = [], anneaux: Anneau[] = [];
    let encreA = '255,46,77', encreB = '255,149,72';
    const lireEncres = () => {
      const st = getComputedStyle(document.documentElement);
      encreA = st.getPropertyValue('--nx-a-rgb').trim() || encreA;
      encreB = st.getPropertyValue('--nx-b-rgb').trim() || encreB;
    };
    const redimensionner = () => {
      if (W && window.innerWidth === W && window.innerHeight <= H) return;
      dpr = dprDecor(1.5);
      H = window.innerWidth === W ? Math.max(H, window.innerHeight) : window.innerHeight; W = window.innerWidth;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = `${W}px`; cv.style.height = `${H}px`;
    };
    const effacer = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); };
    const arreter = () => { cancelAnimationFrame(raf); raf = 0; precedent = 0; signes.length = 0; anneaux.length = 0; effacer(); };
    const possible = () => !reduit.matches && !document.hidden;

    function image(now: number) {
      raf = 0;
      if (!possible()) { arreter(); return; }
      const k = precedent ? Math.min(3, (now - precedent) / 16.7) : 1; precedent = now;
      effacer(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = anneaux.length - 1; i >= 0; i--) {
        const a = anneaux[i]!; a.life += k; a.r += 3.4 * k;
        const al = Math.max(0, 1 - a.life / a.maxLife);
        ctx.strokeStyle = `rgba(${encreA},${al * 0.85})`; ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let s = 0; s <= 6; s++) { const an = (s / 6) * Math.PI * 2 + Math.PI / 6, x = a.x + Math.cos(an) * a.r, y = a.y + Math.sin(an) * a.r; if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
        if (a.life >= a.maxLife) anneaux.splice(i, 1);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = signes.length - 1; i >= 0; i--) {
        const g = signes[i]!; g.x += g.vx * k; g.y += g.vy * k; g.vx *= Math.pow(0.95, k); g.vy *= Math.pow(0.95, k); g.life += k;
        const al = Math.max(0, 1 - g.life / g.maxLife);
        ctx.font = `600 ${g.taille}px monospace`;
        ctx.shadowColor = `rgba(${g.teinte === 'a' ? encreA : encreB},${al})`; ctx.shadowBlur = 10;
        ctx.fillStyle = `rgba(${g.teinte === 'a' ? encreA : encreB},${al})`;
        ctx.fillText(g.car, g.x, g.y);
        if (g.life >= g.maxLife) signes.splice(i, 1);
      }
      ctx.shadowBlur = 0;
      if (signes.length || anneaux.length) raf = requestAnimationFrame(image); else { precedent = 0; effacer(); }
    }

    const auClic = (e: PointerEvent) => {
      // Les signes de premier plan ne doivent pas masquer la valeur sous le doigt.
      if (e.target instanceof Element && e.target.closest('.nx-hz')) { arreter(); return; }
      if (!e.isPrimary || e.button > 0 || !possible()) return;
      lireEncres();
      anneaux.push({ x: e.clientX, y: e.clientY, r: 6, life: 0, maxLife: 34 });
      if (anneaux.length > 4) anneaux.shift();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + Math.random() * 0.3, v = 2.2 + Math.random() * 4.2;
        signes.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, maxLife: 30 + Math.random() * 20,
          car: SIGNES[Math.floor(Math.random() * SIGNES.length)]!, taille: 11 + Math.random() * 7, teinte: i % 3 ? 'a' : 'b' });
      }
      if (signes.length > 90) signes.splice(0, signes.length - 90);
      if (!raf) raf = requestAnimationFrame(image);
    };
    const visibilite = () => { if (document.hidden) arreter(); };
    redimensionner();
    window.addEventListener('resize', redimensionner);
    window.addEventListener('pointerdown', auClic, { passive: true });
    document.addEventListener('visibilitychange', visibilite);
    reduit.addEventListener('change', arreter);
    return () => {
      arreter();
      window.removeEventListener('resize', redimensionner);
      window.removeEventListener('pointerdown', auClic);
      document.removeEventListener('visibilitychange', visibilite);
      reduit.removeEventListener('change', arreter);
    };
  }, []);
  return <canvas ref={ref} data-vivant="nexus-avant" aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 12, pointerEvents: 'none', display: 'block' }} />;
}
