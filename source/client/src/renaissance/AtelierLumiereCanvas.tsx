import { useEffect, useRef } from 'react';
import type { AmbianceDecor } from '../v2/decor/DecorPeint';

interface Etoile {
  x: number;
  y: number;
  z: number;
  r: number;
  alpha: number;
  phase: number;
  chaude: boolean;
}

interface Poussiere {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface Onde {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface PaletteCiel {
  fondHaut: string;
  fondBas: string;
  haloCentre: string;
  haloBord: string;
  filigrane: string;
  etoileChaude: string;
  etoileClaire: string;
  onde: string;
}

const PALETTES_SOMBRES: Record<AmbianceDecor, PaletteCiel> = {
  nuit: {
    fondHaut: '#07060f',
    fondBas: '#130e21',
    haloCentre: 'rgba(255, 224, 152, 0.24)',
    haloBord: 'rgba(212, 138, 66, 0.08)',
    filigrane: 'rgba(242, 213, 155, 0.22)',
    etoileChaude: '#ffe9a8',
    etoileClaire: '#e8e4f8',
    onde: 'rgba(247, 223, 168, 0.42)',
  },
  glace: {
    fondHaut: '#040c18',
    fondBas: '#0a1e34',
    haloCentre: 'rgba(143, 232, 240, 0.22)',
    haloBord: 'rgba(84, 164, 216, 0.09)',
    filigrane: 'rgba(170, 236, 246, 0.24)',
    etoileChaude: '#c8f5ff',
    etoileClaire: '#eef9ff',
    onde: 'rgba(143, 232, 240, 0.45)',
  },
  sakura: {
    fondHaut: '#12081b',
    fondBas: '#22102c',
    haloCentre: 'rgba(247, 198, 214, 0.22)',
    haloBord: 'rgba(232, 166, 128, 0.09)',
    filigrane: 'rgba(247, 214, 184, 0.22)',
    etoileChaude: '#ffd8c4',
    etoileClaire: '#fff0f6',
    onde: 'rgba(247, 194, 214, 0.42)',
  },
  nexus: {
    fondHaut: '#0a050b',
    fondBas: '#1b0b12',
    haloCentre: 'rgba(255, 118, 72, 0.22)',
    haloBord: 'rgba(242, 184, 75, 0.09)',
    filigrane: 'rgba(255, 164, 108, 0.24)',
    etoileChaude: '#ffbe7b',
    etoileClaire: '#ffe9d6',
    onde: 'rgba(255, 138, 92, 0.48)',
  },
  bureau: {
    fondHaut: '#0b0b11',
    fondBas: '#15141e',
    haloCentre: 'rgba(227, 178, 107, 0.16)',
    haloBord: 'rgba(227, 178, 107, 0.04)',
    filigrane: 'rgba(227, 178, 107, 0.16)',
    etoileChaude: '#f3d7a0',
    etoileClaire: '#ebe7de',
    onde: 'rgba(227, 178, 107, 0.34)',
  },
};

const PALETTE_CLAIRE: PaletteCiel = {
  fondHaut: '#faf5eb',
  fondBas: '#f1e6d2',
  haloCentre: 'rgba(232, 182, 98, 0.24)',
  haloBord: 'rgba(196, 146, 86, 0.06)',
  filigrane: 'rgba(136, 98, 46, 0.16)',
  etoileChaude: '#b37a32',
  etoileClaire: '#5c527a',
  onde: 'rgba(168, 117, 50, 0.34)',
};

function genererGraine(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Ciel nocturne vivant & table lumineuse procédurale (Neon · Doctrine EGO).
 * - Halo d’ambre chaud montant du bureau d’animation (volumétrique, sans violet terne).
 * - Champ stellaire parallaxe sur 3 plans + poussières dorées flottantes.
 * - Astrolabe harmonique de Chladni tracé au fil d’or en haut à droite.
 * - Onde optique discrète au clic ; totalement calme si pause ou prefers-reduced-motion.
 */
export function AtelierLumiereCanvas({
  ambiance,
  dark,
  pause = false,
}: {
  ambiance: AmbianceDecor;
  dark: boolean;
  pause?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let reduit = mq?.matches ?? false;
    let W = window.innerWidth;
    let H = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 2);
    let raf = 0;

    const estClairDom = () => document.documentElement.dataset.theme === 'light';
    let estSombre = dark && !estClairDom();
    let palette = estSombre ? PALETTES_SOMBRES[ambiance] : PALETTE_CLAIRE;
    const rand = genererGraine(ambiance.charCodeAt(0) * 997 + (dark ? 17 : 53));

    const nbEtoiles = W < 700 ? 64 : 112;
    const etoiles: Etoile[] = Array.from({ length: nbEtoiles }, () => ({
      x: rand(),
      y: rand(),
      z: 0.25 + rand() * 0.85,
      r: 0.55 + rand() * 1.45,
      alpha: 0.22 + rand() * 0.62,
      phase: rand() * Math.PI * 2,
      chaude: rand() > 0.45,
    }));

    const nbPoussieres = W < 700 ? 18 : 34;
    const poussieres: Poussiere[] = Array.from({ length: nbPoussieres }, () => ({
      x: rand(),
      y: rand(),
      vx: (rand() - 0.5) * 0.00018,
      vy: -0.00012 - rand() * 0.00024,
      r: 1.1 + rand() * 2.2,
      alpha: 0.14 + rand() * 0.34,
      phase: rand() * Math.PI * 2,
    }));

    const ondes: Onde[] = [];
    const pointeur = { x: 0, y: 0, tx: 0, ty: 0 };

    const redimensionner = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 2);
      cv.width = Math.max(1, Math.floor(W * dpr));
      cv.height = Math.max(1, Math.floor(H * dpr));
      cv.style.width = `${W}px`;
      cv.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    redimensionner();

    const peindre = (tSec: number) => {
      // 1. Dégradé de fond nocturne (ou papier Washi chaud en mode clair)
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, palette.fondHaut);
      grad.addColorStop(1, palette.fondBas);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // 2. Halo chaud de la table lumineuse (respiration lente)
      const resp = reduit || pause ? 1 : 0.94 + Math.sin(tSec * 0.45) * 0.06;
      const hx = W * (W >= 1024 ? 0.66 : 0.5) - pointeur.x * 26;
      const hy = H * (W >= 1024 ? 0.28 : 0.18) - pointeur.y * 18;
      const hr = Math.max(W, H) * 0.62 * resp;
      const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
      halo.addColorStop(0, palette.haloCentre);
      halo.addColorStop(0.45, palette.haloBord);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      // Second halo d'horizon au bas de l'atelier (chaleur subtile derrière le dock)
      const basHalo = ctx.createRadialGradient(W * 0.48, H * 1.06, 0, W * 0.48, H * 1.06, Math.max(W, H) * 0.48);
      basHalo.addColorStop(0, palette.haloBord);
      basHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = basHalo;
      ctx.fillRect(0, 0, W, H);

      // 3. Astrolabe harmonique de Chladni (signature géométrique au fil d'or)
      const cx = W >= 1024 ? W * 0.78 - pointeur.x * 16 : W * 0.84 - pointeur.x * 10;
      const cy = W >= 1024 ? H * 0.24 - pointeur.y * 12 : H * 0.14 - pointeur.y * 8;
      const rBase = Math.min(W, H) * (W >= 1024 ? 0.24 : 0.28);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = palette.filigrane;
      ctx.lineWidth = 0.85;

      // Cercles gradués 24 ips
      for (const ratio of [0.58, 0.84, 1.08]) {
        ctx.beginPath();
        ctx.arc(0, 0, rBase * ratio, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 24 encoches d'animation sur l'anneau médian
      const rotTicks = reduit || pause ? 0.12 : tSec * 0.04;
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24 + rotTicks;
        const r1 = rBase * 0.81;
        const r2 = rBase * (i % 6 === 0 ? 0.91 : 0.86);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      // Courbe harmonique nodale de Chladni en rotation lente
      ctx.beginPath();
      const pas = 96;
      const phaseH = reduit || pause ? 0.7 : tSec * 0.22;
      for (let i = 0; i <= pas; i++) {
        const th = (i / pas) * Math.PI * 2;
        const mod = 1 + 0.09 * Math.sin(5 * th + phaseH) * Math.cos(3 * th - phaseH * 0.6);
        const rr = rBase * 0.72 * mod;
        const px = Math.cos(th) * rr;
        const py = Math.sin(th) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // 4. Champ d'étoiles parallaxe sur 3 profondeurs + rares étoiles à 4 pointes
      for (let i = 0; i < etoiles.length; i++) {
        const e = etoiles[i]!;
        const sx = (e.x * W - pointeur.x * 24 * e.z + W) % W;
        const sy = (e.y * H - pointeur.y * 16 * e.z + H) % H;
        const scint = reduit || pause ? 0.85 : 0.58 + 0.42 * Math.sin(tSec * (0.9 + e.z) + e.phase);
        const a = e.alpha * scint * (estSombre ? 1 : 0.42);
        ctx.globalAlpha = a;
        ctx.fillStyle = e.chaude ? palette.etoileChaude : palette.etoileClaire;
        if (e.r > 1.65 && e.chaude) {
          const s = e.r * 2.4;
          ctx.beginPath();
          ctx.moveTo(sx, sy - s);
          ctx.quadraticCurveTo(sx, sy, sx + s, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy + s);
          ctx.quadraticCurveTo(sx, sy, sx - s, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy - s);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, e.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Poussières d'atelier dorées flottantes (chaleur organique)
      for (let i = 0; i < poussieres.length; i++) {
        const p = poussieres[i]!;
        if (!reduit && !pause) {
          p.x = (p.x + p.vx + 1) % 1;
          p.y = (p.y + p.vy + 1) % 1;
        }
        const px = p.x * W - pointeur.x * 18;
        const py = p.y * H - pointeur.y * 12;
        const pulse = reduit || pause ? 0.75 : 0.5 + 0.5 * Math.sin(tSec * 1.1 + p.phase);
        ctx.globalAlpha = p.alpha * pulse * (estSombre ? 0.85 : 0.35);
        ctx.fillStyle = palette.etoileChaude;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Ondes optiques au clic (res_102 / res_104)
      ctx.globalAlpha = 1;
      for (let i = ondes.length - 1; i >= 0; i--) {
        const o = ondes[i]!;
        o.r += 4.2;
        o.alpha *= 0.93;
        if (o.alpha < 0.015 || o.r > o.maxR) {
          ondes.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = palette.onde;
        ctx.globalAlpha = o.alpha;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    let derniere = 0;
    const boucle = (ts: number) => {
      if (document.hidden || reduit || pause) {
        raf = 0;
        return;
      }
      // Cadence maîtrisée (~30 fps sur mobile, ~60 fps sur desktop) pour zéro chauffe
      const minInterval = W < 700 ? 32 : 16;
      if (ts - derniere >= minInterval) {
        derniere = ts;
        pointeur.x += (pointeur.tx - pointeur.x) * 0.07;
        pointeur.y += (pointeur.ty - pointeur.y) * 0.07;
        peindre(ts * 0.001);
      }
      raf = requestAnimationFrame(boucle);
    };

    const demarrer = () => {
      if (reduit || pause) {
        peindre(0);
        return;
      }
      if (!raf) raf = requestAnimationFrame(boucle);
    };

    const surPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reduit || pause) return;
      pointeur.tx = e.clientX / Math.max(W, 1) - 0.5;
      pointeur.ty = e.clientY / Math.max(H, 1) - 0.5;
    };

    const surPointerDown = (e: PointerEvent) => {
      if (reduit || pause) return;
      ondes.push({ x: e.clientX, y: e.clientY, r: 8, maxR: 130, alpha: 0.6 });
      if (ondes.length > 4) ondes.shift();
    };

    const surVisibilite = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        demarrer();
      }
    };

    const surPreference = () => {
      reduit = mq?.matches ?? false;
      cancelAnimationFrame(raf);
      raf = 0;
      demarrer();
    };

    const observateurTheme = new MutationObserver(() => {
      estSombre = !estClairDom();
      palette = estSombre ? PALETTES_SOMBRES[ambiance] : PALETTE_CLAIRE;
      peindre(performance.now() * 0.001);
    });
    observateurTheme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    window.addEventListener('resize', redimensionner);
    window.addEventListener('pointermove', surPointerMove, { passive: true });
    window.addEventListener('pointerdown', surPointerDown, { passive: true });
    document.addEventListener('visibilitychange', surVisibilite);
    mq?.addEventListener?.('change', surPreference);

    peindre(0);
    demarrer();

    return () => {
      cancelAnimationFrame(raf);
      observateurTheme.disconnect();
      window.removeEventListener('resize', redimensionner);
      window.removeEventListener('pointermove', surPointerMove);
      window.removeEventListener('pointerdown', surPointerDown);
      document.removeEventListener('visibilitychange', surVisibilite);
      mq?.removeEventListener?.('change', surPreference);
    };
  }, [ambiance, dark, pause]);

  return <canvas ref={ref} className="atelier-lumiere-canvas" aria-hidden="true" />;
}
