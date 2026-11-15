import { dprDecor, enDefilement, partDecor, pasDecor, niveauGraphique } from '../utils/sobriete';
import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  hue: number;
  sat: number;
  isPolaris: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
  isStar: boolean;
}

interface Spore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  hue: number;
  alpha: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  hue: number;
  thickness: number;
}

interface BlueSignatureStreak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  width: number;
  life: number;
  maxLife: number;
  hue: number;
}

interface Orb {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  hue: number;
  alpha: number;
}

/** Flocons dendritiques, molécules hexagonales H2O, éclats & cubes quantiques 999Hz */
interface IceCrystal {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  spin: number;
  type: 'snowflake' | 'molecule' | 'shard' | 'quantum';
  alpha: number;
  shimmerPhase: number;
}

/** Rafales de blizzard & sillons de givre */
interface FrostGust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  width: number;
  life: number;
  maxLife: number;
}

/** Colonnes lumineuses boréales verticales (inspirées de WA0088 & WA0081) */
interface AuroraPillar {
  xRatio: number;
  widthRatio: number;
  topRatio: number;
  hue: number;
  alpha: number;
  speed: number;
  phase: number;
}

export function CosmosCanvas({
  dark = true,
  ice = false,
  videoOverlay = false,
  clicAuPremierPlan = false,
}: {
  dark?: boolean;
  ice?: boolean;
  videoOverlay?: boolean;
  /** L'étoile filante lancée au clic est dessinée au premier plan (EtoilesPremierPlan) : le ciel ne la double pas derrière les fiches. */
  clicAuPremierPlan?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const prevIceRef = useRef(ice);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ctx0 = cv.getContext('2d');
    if (!ctx0) return;
    // `ctx` peut viser un calque hors écran le temps de peindre le paysage de glace (voir 5).
    let ctx: CanvasRenderingContext2D = ctx0;

    let raf = 0;
    let W = 0;
    let H = 0;

    // Animation d'onde de choc de glaciation quand on active le mode Glace
    let freezeProgress = ice ? 0.01 : 1;
    const triggeredFreeze = ice && !prevIceRef.current;
    prevIceRef.current = ice;
    if (ice && !triggeredFreeze) {
      freezeProgress = 0.05;
    }

    const mouse = {
      x: 0.5,
      y: 0.35,
      tx: 0.5,
      ty: 0.35,
      px: -9999,
      py: -9999,
      active: false,
    };

    // Netteté d'origine (jusqu'à 2 pixels par point).
    // Sur téléphone, la barre d'adresse qui se replie au défilement déclenche « resize » : on ne
    // réalloue la toile que si la largeur change ou si la hauteur grandit (elle garde la plus grande).
    const resize = () => {
      // Sobriété : 1,25 pixel par point sur téléphone (le ciel est flou par nature), 2 sur ordinateur.
      const dpr = dprDecor(2);
      if (W && window.innerWidth === W && window.innerHeight <= H && cv.width && cv.width === Math.floor(W * dpr)) return;
      H = window.innerWidth === W ? Math.max(H, window.innerHeight) : window.innerHeight;
      W = window.innerWidth;
      cv.width = W * dpr;
      cv.height = H * dpr;
      cv.style.width = `${W}px`;
      cv.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // 1. Helper: 4-point North Star (✦)
    const drawFourPointStar = (
      cx: number,
      cy: number,
      outerR: number,
      innerR: number,
      fill: string,
      rotation = 0
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      if (rotation) ctx.rotate(rotation);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const aOuter = (i * Math.PI) / 2;
        const aInner = aOuter + Math.PI / 4;
        const ox = Math.cos(aOuter) * outerR;
        const oy = Math.sin(aOuter) * outerR;
        const ix = Math.cos(aInner) * innerR;
        const iy = Math.sin(aInner) * innerR;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();
    };

    // 2. Helper: Detailed 6-branch Snowflake (Flocon de glace ciselé haute visibilité)
    const drawSnowflake = (
      cx: number,
      cy: number,
      r: number,
      angle: number,
      alpha: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Halo bioluminescent cyan autour des grands flocons
      if (r > 8) {
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.8);
        glow.addColorStop(0, `rgba(56, 189, 248, ${alpha * 0.36})`);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(240, 249, 255, ${alpha})`;
      ctx.lineWidth = Math.max(1.05, r * 0.125);
      ctx.lineCap = 'round';

      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        const b1 = r * 0.44;
        const b2 = r * 0.74;
        ctx.moveTo(0, -b1);
        ctx.lineTo(-r * 0.28, -b1 - r * 0.2);
        ctx.moveTo(0, -b1);
        ctx.lineTo(r * 0.28, -b1 - r * 0.2);
        ctx.moveTo(0, -b2);
        ctx.lineTo(-r * 0.2, -b2 - r * 0.15);
        ctx.moveTo(0, -b2);
        ctx.lineTo(r * 0.2, -b2 - r * 0.15);
        ctx.stroke();
        ctx.restore();
      }

      // Coeur hexagonal cristallin
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const hx = Math.cos(a) * r * 0.3;
        const hy = Math.sin(a) * r * 0.3;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(125, 211, 252, ${alpha * 0.55})`;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // 3. Helper: Hexagonal Ice Molecule (Molécule cristalline H2O en réseau)
    const drawIceMolecule = (
      cx: number,
      cy: number,
      r: number,
      angle: number,
      alpha: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = `rgba(103, 232, 249, ${alpha * 0.9})`;
      ctx.lineWidth = 1.25;

      const pts: { x: number; y: number }[] = [];
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        pts.push({ x: px, y: py });
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < 6; i += 2) {
        const pt = pts[i]!;
        ctx.moveTo(0, 0);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = `rgba(224, 242, 254, ${alpha * 0.6})`;
      ctx.stroke();

      for (const pt of pts) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(1.8, r * 0.15), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 249, 255, ${alpha})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2.3, r * 0.2), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 255, 225, ${alpha})`;
      ctx.fill();
      ctx.restore();
    };

    // 4. Helper: Faceted Diamond Ice Shard (Éclat de glace taillé)
    const drawIceShard = (
      cx: number,
      cy: number,
      r: number,
      angle: number,
      alpha: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.55);
      ctx.lineTo(r * 0.56, 0);
      ctx.lineTo(0, r * 1.55);
      ctx.lineTo(-r * 0.56, 0);
      ctx.closePath();
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.96})`);
      grad.addColorStop(0.5, `rgba(103, 232, 249, ${alpha * 0.72})`);
      grad.addColorStop(1, `rgba(14, 165, 233, ${alpha * 0.32})`);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = `rgba(240, 249, 255, ${alpha * 0.9})`;
      ctx.lineWidth = 0.95;
      ctx.stroke();
      ctx.restore();
    };

    // 5. Helper: Floating 3D Quantum Cube (Carré cyan bioluminescent 999Hz de 1.png)
    const drawQuantumCube = (
      cx: number,
      cy: number,
      r: number,
      angle: number,
      alpha: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const s = r * 1.15;
      ctx.fillStyle = `rgba(0, 255, 225, ${alpha * 0.42})`;
      ctx.strokeStyle = `rgba(224, 255, 255, ${alpha * 0.92})`;
      ctx.lineWidth = 1.1;
      ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
      ctx.strokeRect(-s * 0.5, -s * 0.5, s, s);
      ctx.restore();
    };

    // 6. Helper: Colonnes Lumineuses Boréales Verticales (WA0088.jpg & WA0081.jpg)
    const auroraPillars: AuroraPillar[] = [
      { xRatio: 0.07, widthRatio: 0.045, topRatio: 0.04, hue: 186, alpha: 0.28, speed: 0.7, phase: 0.2 },
      { xRatio: 0.16, widthRatio: 0.032, topRatio: 0.08, hue: 196, alpha: 0.22, speed: 0.9, phase: 1.4 },
      { xRatio: 0.26, widthRatio: 0.055, topRatio: 0.02, hue: 176, alpha: 0.26, speed: 0.6, phase: 2.1 },
      { xRatio: 0.38, widthRatio: 0.038, topRatio: 0.1, hue: 268, alpha: 0.18, speed: 0.8, phase: 3.0 },
      { xRatio: 0.51, widthRatio: 0.06, topRatio: 0.03, hue: 190, alpha: 0.25, speed: 0.65, phase: 4.2 },
      { xRatio: 0.64, widthRatio: 0.042, topRatio: 0.07, hue: 180, alpha: 0.24, speed: 0.75, phase: 5.1 },
      { xRatio: 0.76, widthRatio: 0.05, topRatio: 0.02, hue: 198, alpha: 0.29, speed: 0.85, phase: 0.8 },
      { xRatio: 0.87, widthRatio: 0.036, topRatio: 0.06, hue: 274, alpha: 0.2, speed: 0.72, phase: 2.6 },
      { xRatio: 0.94, widthRatio: 0.048, topRatio: 0.04, hue: 184, alpha: 0.27, speed: 0.68, phase: 3.9 },
    ];

    const drawAuroraPillars = (px: number, time: number) => {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const ap of auroraPillars) {
        const pulse = 0.65 + 0.35 * Math.sin(time * ap.speed + ap.phase);
        const cx = ap.xRatio * W - px * 0.18 + Math.sin(time * 0.4 + ap.phase) * 14;
        const w = Math.max(28, ap.widthRatio * W);
        const topY = ap.topRatio * H;
        const botY = H * 0.76;

        const pillarGrad = ctx.createLinearGradient(cx, topY, cx, botY);
        pillarGrad.addColorStop(0, 'transparent');
        pillarGrad.addColorStop(0.25, `hsla(${ap.hue}, 96%, 72%, ${ap.alpha * pulse * 0.85})`);
        pillarGrad.addColorStop(0.65, `hsla(${ap.hue - 6}, 98%, 64%, ${ap.alpha * pulse})`);
        pillarGrad.addColorStop(1, 'transparent');

        ctx.fillStyle = pillarGrad;
        ctx.fillRect(cx - w * 0.5, topY, w, botY - topY);

        // Rayon laser axial ultra-fin au cœur de la colonne
        const coreGrad = ctx.createLinearGradient(cx, topY, cx, botY);
        coreGrad.addColorStop(0, 'transparent');
        coreGrad.addColorStop(0.4, `hsla(${ap.hue}, 100%, 92%, ${ap.alpha * pulse * 1.15})`);
        coreGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = coreGrad;
        ctx.fillRect(cx - 1.2, topY, 2.4, botY - topY);
      }
      ctx.restore();
    };

    // 7. Helper: Kaguya Glacial Mountain Ranges (Hautes Montagnes & Pics de Glace 3D en parallaxe)
    const drawIceMountains = (px: number, py: number, time: number) => {
      // 3 chaînes monumentales qui encadrent tout l'écran (visibles autour et à travers les cartes)
      const ranges = [
        {
          baseY: H * 0.58,
          heightScale: H * 0.42,
          parallax: 0.24,
          shadowColor: 'rgba(6, 28, 58, 0.82)',
          midColor: 'rgba(14, 116, 144, 0.56)',
          botColor: 'rgba(3, 12, 26, 0.94)',
          litFacetColor: 'rgba(186, 230, 253, 0.46)',
          rimColor: 'rgba(224, 242, 254, 0.78)',
          peaks: [
            { x: -0.06, h: 0.58 },
            { x: 0.05, h: 0.96 },
            { x: 0.14, h: 0.48 },
            { x: 0.24, h: 0.84 },
            { x: 0.35, h: 0.38 },
            { x: 0.48, h: 0.72 },
            { x: 0.6, h: 0.42 },
            { x: 0.73, h: 0.92 },
            { x: 0.84, h: 0.52 },
            { x: 0.95, h: 1.02 },
            { x: 1.06, h: 0.64 },
          ],
        },
        {
          baseY: H * 0.72,
          heightScale: H * 0.38,
          parallax: 0.52,
          shadowColor: 'rgba(8, 38, 76, 0.88)',
          midColor: 'rgba(2, 132, 199, 0.58)',
          botColor: 'rgba(2, 10, 24, 0.96)',
          litFacetColor: 'rgba(224, 242, 254, 0.58)',
          rimColor: 'rgba(240, 249, 255, 0.9)',
          peaks: [
            { x: -0.06, h: 0.72 },
            { x: 0.03, h: 0.42 },
            { x: 0.12, h: 0.98 },
            { x: 0.23, h: 0.46 },
            { x: 0.34, h: 0.82 },
            { x: 0.46, h: 0.32 },
            { x: 0.58, h: 0.78 },
            { x: 0.7, h: 0.38 },
            { x: 0.82, h: 0.96 },
            { x: 0.92, h: 0.48 },
            { x: 1.05, h: 0.86 },
          ],
        },
        {
          baseY: H * 0.86,
          heightScale: H * 0.28,
          parallax: 0.84,
          shadowColor: 'rgba(12, 52, 96, 0.92)',
          midColor: 'rgba(56, 189, 248, 0.5)',
          botColor: 'rgba(2, 8, 20, 0.98)',
          litFacetColor: 'rgba(255, 255, 255, 0.66)',
          rimColor: 'rgba(255, 255, 255, 0.96)',
          peaks: [
            { x: -0.05, h: 0.55 },
            { x: 0.08, h: 0.94 },
            { x: 0.2, h: 0.38 },
            { x: 0.33, h: 0.76 },
            { x: 0.47, h: 0.28 },
            { x: 0.61, h: 0.72 },
            { x: 0.74, h: 0.36 },
            { x: 0.88, h: 0.95 },
            { x: 1.04, h: 0.54 },
          ],
        },
      ];

      for (const r of ranges) {
        const shiftX = -px * r.parallax;
        const shiftY = -py * r.parallax * 0.4;
        const grad = ctx.createLinearGradient(0, r.baseY - r.heightScale, 0, H);
        grad.addColorStop(0, r.midColor);
        grad.addColorStop(0.5, r.shadowColor);
        grad.addColorStop(1, r.botColor);

        ctx.beginPath();
        ctx.moveTo(-90, H + 40);
        const pts = r.peaks.map((pk) => ({
          x: pk.x * W + shiftX,
          y: r.baseY - pk.h * r.heightScale + shiftY,
        }));
        for (const pt of pts) {
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.lineTo(W + 90, H + 40);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Facettes 3D éclairées (versant droit enneigé) & versant gauche ombré + veines cyan
        for (let i = 1; i < pts.length - 1; i++) {
          const p = pts[i]!;
          const prev = pts[i - 1]!;
          const next = pts[i + 1]!;
          if (p.y < prev.y && p.y < next.y) {
            const ridgeX = p.x + (next.x - prev.x) * 0.08;
            const ridgeBotY = Math.min(H, p.y + r.heightScale * 0.95);

            // Versant droit illuminé par la lueur boréale
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(ridgeX, ridgeBotY);
            ctx.lineTo(next.x, next.y);
            ctx.closePath();
            const facetGrad = ctx.createLinearGradient(p.x, p.y, next.x, ridgeBotY);
            facetGrad.addColorStop(0, r.litFacetColor);
            facetGrad.addColorStop(0.55, `rgba(56, 189, 248, ${0.18 + 0.06 * Math.sin(time + i)})`);
            facetGrad.addColorStop(1, 'transparent');
            ctx.fillStyle = facetGrad;
            ctx.fill();

            // Arête centrale cristalline + veine secondaire bioluminescente
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(ridgeX, ridgeBotY);
            ctx.strokeStyle = r.rimColor;
            ctx.lineWidth = 1.45;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(p.x, p.y + 12);
            ctx.lineTo((p.x + prev.x) * 0.52, (p.y + prev.y) * 0.52 + 24);
            ctx.strokeStyle = 'rgba(0, 255, 225, 0.38)';
            ctx.lineWidth = 0.95;
            ctx.stroke();
          }
        }

        // Crête sommitale glacée scintillante
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const pt = pts[i]!;
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = r.rimColor;
        ctx.lineWidth = 1.65;
        ctx.stroke();
      }
    };

    // 8. Helper: Lac de Glace Fracturé en Perspective (WA0086.jpg)
    const drawFrozenLakeFloor = (px: number, time: number) => {
      const horizonY = H * 0.76;
      const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, H);
      lakeGrad.addColorStop(0, 'rgba(8, 45, 78, 0.42)');
      lakeGrad.addColorStop(0.45, 'rgba(6, 28, 54, 0.72)');
      lakeGrad.addColorStop(1, 'rgba(3, 14, 30, 0.92)');
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(0, horizonY, W, H - horizonY);

      // Lignes de fractures de glace bioluminescentes en perspective
      ctx.save();
      const pulse = 0.65 + 0.35 * Math.sin(time * 1.8);
      const cracks = [
        [
          { x: 0.08, y: 0.98 },
          { x: 0.18, y: 0.89 },
          { x: 0.29, y: 0.83 },
          { x: 0.42, y: 0.78 },
        ],
        [
          { x: 0.18, y: 0.89 },
          { x: 0.24, y: 0.95 },
          { x: 0.35, y: 0.99 },
        ],
        [
          { x: 0.92, y: 0.97 },
          { x: 0.81, y: 0.88 },
          { x: 0.68, y: 0.82 },
          { x: 0.54, y: 0.78 },
        ],
        [
          { x: 0.81, y: 0.88 },
          { x: 0.74, y: 0.95 },
          { x: 0.62, y: 0.99 },
        ],
        [
          { x: 0.46, y: 0.99 },
          { x: 0.5, y: 0.9 },
          { x: 0.48, y: 0.82 },
        ],
      ];

      for (const chain of cracks) {
        ctx.beginPath();
        chain.forEach((pt, idx) => {
          const cx = pt.x * W - px * 0.75;
          const cy = pt.y * H;
          if (idx === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.strokeStyle = `rgba(0, 255, 225, ${0.32 * pulse})`;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.strokeStyle = `rgba(224, 242, 254, ${0.78 * pulse})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();
    };

    // 9. Helper: Cristaux de Quartz / Glace 3D Monumentaux au Premier Plan (WA0081.jpg & WA0088.jpg)
    const drawCrystalSpire = (
      baseX: number,
      baseY: number,
      tipX: number,
      tipY: number,
      halfWidth: number,
      glowAlpha: number
    ) => {
      const dx = tipX - baseX;
      const dy = tipY - baseY;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      const leftBaseX = baseX + nx * halfWidth;
      const leftBaseY = baseY + ny * halfWidth;
      const rightBaseX = baseX - nx * halfWidth;
      const rightBaseY = baseY - ny * halfWidth;

      const shoulderLeftX = baseX + dx * 0.76 + nx * (halfWidth * 0.58);
      const shoulderLeftY = baseY + dy * 0.76 + ny * (halfWidth * 0.58);
      const shoulderRightX = baseX + dx * 0.76 - nx * (halfWidth * 0.58);
      const shoulderRightY = baseY + dy * 0.76 - ny * (halfWidth * 0.58);
      const ridgeMidX = baseX + dx * 0.82;
      const ridgeMidY = baseY + dy * 0.82;

      ctx.save();
      // Facette gauche (lumineuse cyan/blanc)
      ctx.beginPath();
      ctx.moveTo(leftBaseX, leftBaseY);
      ctx.lineTo(shoulderLeftX, shoulderLeftY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(ridgeMidX, ridgeMidY);
      ctx.lineTo(baseX, baseY);
      ctx.closePath();
      const leftGrad = ctx.createLinearGradient(tipX, tipY, leftBaseX, leftBaseY);
      leftGrad.addColorStop(0, `rgba(240, 253, 255, ${0.92 * glowAlpha})`);
      leftGrad.addColorStop(0.45, `rgba(34, 211, 238, ${0.75 * glowAlpha})`);
      leftGrad.addColorStop(1, `rgba(8, 51, 88, ${0.88 * glowAlpha})`);
      ctx.fillStyle = leftGrad;
      ctx.fill();

      // Facette droite (saphir profond & bioluminescence)
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(ridgeMidX, ridgeMidY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(shoulderRightX, shoulderRightY);
      ctx.lineTo(rightBaseX, rightBaseY);
      ctx.closePath();
      const rightGrad = ctx.createLinearGradient(tipX, tipY, rightBaseX, rightBaseY);
      rightGrad.addColorStop(0, `rgba(165, 243, 252, ${0.82 * glowAlpha})`);
      rightGrad.addColorStop(0.5, `rgba(2, 132, 199, ${0.68 * glowAlpha})`);
      rightGrad.addColorStop(1, `rgba(4, 20, 42, ${0.94 * glowAlpha})`);
      ctx.fillStyle = rightGrad;
      ctx.fill();

      // Arêtes spéculaires de cristal
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.88 * glowAlpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(leftBaseX, leftBaseY);
      ctx.lineTo(shoulderLeftX, shoulderLeftY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(shoulderRightX, shoulderRightY);
      ctx.lineTo(rightBaseX, rightBaseY);
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(ridgeMidX, ridgeMidY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.restore();
    };

    const drawForegroundCrystalClusters = (px: number, py: number, time: number) => {
      const shiftX = -px * 1.1;
      const shiftY = -py * 0.5;
      const pulse = 0.86 + 0.14 * Math.sin(time * 2.1);

      // Halo bioluminescent à la base gauche et droite
      const leftGlow = ctx.createRadialGradient(
        W * 0.06 + shiftX,
        H * 0.92 + shiftY,
        10,
        W * 0.06 + shiftX,
        H * 0.92 + shiftY,
        Math.min(W, H) * 0.38
      );
      leftGlow.addColorStop(0, `rgba(0, 255, 225, ${0.34 * pulse})`);
      leftGlow.addColorStop(0.5, `rgba(56, 189, 248, ${0.16 * pulse})`);
      leftGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = leftGlow;
      ctx.fillRect(0, H * 0.4, W * 0.45, H * 0.6);

      const rightGlow = ctx.createRadialGradient(
        W * 0.94 + shiftX,
        H * 0.92 + shiftY,
        10,
        W * 0.94 + shiftX,
        H * 0.92 + shiftY,
        Math.min(W, H) * 0.38
      );
      rightGlow.addColorStop(0, `rgba(0, 255, 225, ${0.34 * pulse})`);
      rightGlow.addColorStop(0.5, `rgba(56, 189, 248, ${0.16 * pulse})`);
      rightGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = rightGlow;
      ctx.fillRect(W * 0.55, H * 0.4, W * 0.45, H * 0.6);

      // Cluster Cristallin Gauche (3 pointes de quartz géantes)
      drawCrystalSpire(
        -10 + shiftX,
        H + 20 + shiftY,
        W * 0.11 + shiftX,
        H * 0.56 + shiftY,
        28,
        pulse
      );
      drawCrystalSpire(
        W * 0.04 + shiftX,
        H + 25 + shiftY,
        W * 0.16 + shiftX,
        H * 0.68 + shiftY,
        22,
        pulse * 0.92
      );
      drawCrystalSpire(
        -15 + shiftX,
        H * 0.96 + shiftY,
        W * 0.06 + shiftX,
        H * 0.48 + shiftY,
        19,
        pulse * 0.96
      );

      // Cluster Cristallin Droit (3 pointes de quartz géantes)
      drawCrystalSpire(
        W + 10 + shiftX,
        H + 20 + shiftY,
        W * 0.89 + shiftX,
        H * 0.54 + shiftY,
        28,
        pulse
      );
      drawCrystalSpire(
        W * 0.96 + shiftX,
        H + 25 + shiftY,
        W * 0.84 + shiftX,
        H * 0.67 + shiftY,
        22,
        pulse * 0.92
      );
      drawCrystalSpire(
        W + 15 + shiftX,
        H * 0.96 + shiftY,
        W * 0.94 + shiftX,
        H * 0.46 + shiftY,
        19,
        pulse * 0.96
      );
    };

    // Stars
    const STAR_COUNT = partDecor(260);
    const stars: Star[] = Array.from({ length: STAR_COUNT }, (_, i) => {
      const z =
        i < 52
          ? 0.85 + Math.random() * 0.35
          : i < 148
            ? 0.45 + Math.random() * 0.4
            : 0.15 + Math.random() * 0.3;
      const palette = ice ? [196, 202, 184, 210, 176] : [206, 268, 38, 342, 218, 168];
      const hue = (palette[i % palette.length] ?? 206) + (Math.random() * 10 - 5);
      return {
        x: Math.random(),
        y: Math.random(),
        z,
        r: (0.45 + Math.random() * 1.7) * z,
        baseAlpha: 0.32 + Math.random() * 0.68,
        speed: 0.4 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        hue,
        sat: ice ? 95 : i % 5 === 0 ? 94 : 82,
        isPolaris: i < 28,
      };
    });

    // Ice Crystals (Snowflakes + Hexagonal H2O Molecules + Diamond Shards + 999Hz Quantum Cubes)
    // Sur téléphone, moins de cristaux (chacun a son halo dégradé à chaque image) : l'écran est aussi plus petit.
    const ICE_COUNT = partDecor(176);
    const iceCrystals: IceCrystal[] = Array.from({ length: ICE_COUNT }, (_, i) => {
      const z = i < 18 ? 0.95 + Math.random() * 0.45 : 0.35 + Math.random() * 0.75;
      const type: IceCrystal['type'] =
        i % 4 === 0
          ? 'snowflake'
          : i % 4 === 1
            ? 'molecule'
            : i % 4 === 2
              ? 'shard'
              : 'quantum';
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        z,
        vx: (0.38 + Math.random() * 1.05) * z,
        vy: (0.48 + Math.random() * 1.25) * z,
        radius:
          type === 'molecule'
            ? (8.0 + Math.random() * 10.5) * z
            : type === 'snowflake'
              ? (7.5 + Math.random() * 11.0) * z
              : type === 'quantum'
                ? (4.5 + Math.random() * 6.5) * z
                : (5.0 + Math.random() * 6.5) * z,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.026,
        type,
        alpha: 0.48 + Math.random() * 0.48,
        shimmerPhase: Math.random() * Math.PI * 2,
      };
    });

    // Floating organic luminous spores (standard mode)
    const SPORE_COUNT = partDecor(24);
    const spores: Spore[] = Array.from({ length: SPORE_COUNT }, (_, i) => {
      const hues = [206, 342, 268, 38];
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: 0.12 + Math.random() * 0.32,
        vy: -0.12 - Math.random() * 0.28,
        size: 2.0 + Math.random() * 2.8,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.018,
        hue: hues[i % hues.length] ?? 206,
        alpha: 0.16 + Math.random() * 0.28,
      };
    });

    const orbs: Orb[] = ice
      ? [
          { x: 0.75, y: 0.15, r: 0.54, vx: 0.0001, vy: 0.00005, hue: 192, alpha: 0.28 },
          { x: 0.22, y: 0.25, r: 0.5, vx: 0.00008, vy: 0.00006, hue: 202, alpha: 0.24 },
          { x: 0.5, y: 0.72, r: 0.56, vx: 0.00007, vy: -0.00005, hue: 184, alpha: 0.24 },
        ]
      : [
          { x: 0.72, y: 0.14, r: 0.46, vx: 0.00009, vy: 0.00004, hue: 208, alpha: 0.15 },
          { x: 0.2, y: 0.22, r: 0.44, vx: 0.00007, vy: 0.00005, hue: 266, alpha: 0.14 },
          { x: 0.85, y: 0.48, r: 0.38, vx: -0.00006, vy: 0.00005, hue: 342, alpha: 0.11 },
          { x: 0.48, y: 0.82, r: 0.48, vx: 0.00006, vy: -0.00005, hue: 214, alpha: 0.11 },
        ];

    const meteors: Meteor[] = [];
    const blueStreaks: BlueSignatureStreak[] = [];
    const frostGusts: FrostGust[] = [];
    const sparks: Spark[] = [];

    interface IceFractureBurst {
      x: number;
      y: number;
      life: number;
      maxLife: number;
      arms: Array<Array<{ x: number; y: number }>>;
    }
    const iceFractures: IceFractureBurst[] = [];

    const spawnIceFracture = (cx: number, cy: number) => {
      const arms: Array<Array<{ x: number; y: number }>> = [];
      const count = 9 + Math.floor(Math.random() * 5);
      for (let i = 0; i < count; i++) {
        let a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        let px = cx;
        let py = cy;
        const pts: Array<{ x: number; y: number }> = [{ x: px, y: py }];
        const segs = 4 + Math.floor(Math.random() * 4);
        for (let s = 0; s < segs; s++) {
          const step = 18 + Math.random() * 34;
          a += (Math.random() - 0.5) * 0.52;
          px += Math.cos(a) * step;
          py += Math.sin(a) * step;
          pts.push({ x: px, y: py });
          if (s === 1 && Math.random() > 0.35) {
            const subA = a + (Math.random() > 0.5 ? 0.65 : -0.65);
            arms.push([
              { x: px, y: py },
              { x: px + Math.cos(subA) * 26, y: py + Math.sin(subA) * 26 },
              { x: px + Math.cos(subA + 0.25) * 48, y: py + Math.sin(subA + 0.25) * 48 },
            ]);
          }
        }
        arms.push(pts);
      }
      iceFractures.push({
        x: cx,
        y: cy,
        life: 0,
        maxLife: 135,
        arms,
      });
      if (iceFractures.length > 8) iceFractures.shift();
    };

    const spawnMeteor = (customX?: number, customY?: number) => {
      const startX = customX ?? Math.random() * W * 0.68;
      const startY = customY ?? Math.random() * H * 0.42;
      const angle = (12 + Math.random() * 16) * (Math.PI / 180);
      const speed = 14 + Math.random() * 10;
      const hues = ice ? [184, 194, 202, 176] : [206, 38, 216, 342, 268];
      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 165 + Math.random() * 185,
        life: 0,
        maxLife: 42 + Math.random() * 32,
        hue: hues[Math.floor(Math.random() * hues.length)] ?? 200,
        thickness: 1.7 + Math.random() * 1.3,
      });
    };

    const spawnBlueStreak = (customX?: number, customY?: number) => {
      const startX = customX ?? Math.random() * W * 0.65;
      const startY = customY ?? H * (0.08 + Math.random() * 0.65);
      const angle = (-3 + Math.random() * 11) * (Math.PI / 180);
      const speed = 10 + Math.random() * 7;
      const blueHues = ice ? [184, 194, 202] : [202, 208, 215, 224];
      blueStreaks.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 240 + Math.random() * 240,
        width: 2.2 + Math.random() * 2.4,
        life: 0,
        maxLife: 48 + Math.random() * 28,
        hue: blueHues[Math.floor(Math.random() * blueHues.length)] ?? 200,
      });
    };

    const spawnFrostGust = (customX?: number, customY?: number) => {
      const startX = customX ?? -120;
      const startY = customY ?? H * (0.08 + Math.random() * 0.82);
      const angle = (-6 + Math.random() * 14) * (Math.PI / 180);
      const speed = 16 + Math.random() * 12;
      frostGusts.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 310 + Math.random() * 280,
        width: 3.2 + Math.random() * 4.2,
        life: 0,
        maxLife: 44 + Math.random() * 24,
      });
    };

    spawnMeteor(W * 0.16, H * 0.12);
    spawnMeteor(W * 0.54, H * 0.08);
    spawnBlueStreak(W * 0.22, H * 0.18);
    spawnBlueStreak(W * 0.48, H * 0.32);
    if (ice) {
      spawnFrostGust(W * 0.08, H * 0.22);
      spawnFrostGust(W * 0.35, H * 0.52);
      spawnFrostGust(W * 0.62, H * 0.34);
      spawnIceFracture(W * 0.18, H * 0.28);
      spawnIceFracture(W * 0.82, H * 0.34);
    }

    const onPointerMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / Math.max(1, W);
      mouse.ty = e.clientY / Math.max(1, H);
      mouse.px = e.clientX;
      mouse.py = e.clientY;
      mouse.active = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (ice) {
        spawnIceFracture(e.clientX, e.clientY);
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const sp = 2.8 + Math.random() * 7.2;
          sparks.push({
            x: e.clientX,
            y: e.clientY,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 0,
            maxLife: 38 + Math.random() * 24,
            size: 2.0 + Math.random() * 2.8,
            hue: 188,
            isStar: true,
          });
        }
        spawnFrostGust(e.clientX - 140, e.clientY);
      } else if (!clicAuPremierPlan) {
        spawnMeteor(e.clientX - 80, Math.max(16, e.clientY - 45));
        spawnBlueStreak(e.clientX - 110, Math.max(16, e.clientY - 15));
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let t = 0;
    let nextMeteor = 0.85;
    let nextBlueStreak = 0.6;
    let nextGust = 0.4;

    let precedent = 0;
    const sprites = new Map<string, { cv: HTMLCanvasElement; demi: number } | null>();
    const dprSprite = dprDecor(2);
    const spriteDe = (type: string, rayon: number) => {
      const r = Math.round(rayon * 2) / 2;
      const cle = `${type}:${r}`;
      if (sprites.has(cle)) return sprites.get(cle)!;
      const demi = Math.ceil(r * 2.1 + 8);
      const cv2 = document.createElement('canvas');
      cv2.width = cv2.height = Math.ceil(demi * 2 * dprSprite);
      const c2 = cv2.getContext('2d');
      let res: { cv: HTMLCanvasElement; demi: number } | null = null;
      if (c2) {
        const principal = ctx;
        ctx = c2;
        ctx.setTransform(dprSprite, 0, 0, dprSprite, 0, 0);
        if (type === 'snowflake') drawSnowflake(demi, demi, r, 0, 1);
        else if (type === 'molecule') drawIceMolecule(demi, demi, r, 0, 1);
        else if (type === 'quantum') drawQuantumCube(demi, demi, r, 0, 1);
        else drawIceShard(demi, demi, r, 0, 1);
        ctx = principal;
        res = { cv: cv2, demi };
      }
      sprites.set(cle, res);
      return res;
    };
    const paysage = document.createElement('canvas');
    const paysageCtx = paysage.getContext('2d');
    let paysageMaj = -Infinity, paysageW = 0, paysageH = 0, paysageE = 0;
    const fond = document.createElement('canvas');
    const fondCtx = fond.getContext('2d');
    let fondMaj = -Infinity, fondW = 0, fondH = 0, fondPrecedent = performance.now();
    const draw = (now: number) => {
      raf = 0;
      if (reduced.matches || document.hidden) return;
      // 30 images par seconde au plus (24 sur téléphone) ; le temps suit l'horloge, pas le nombre d'images.
      // Pendant le défilement du doigt, le ciel garde son image : le défilement passe en premier.
      if (precedent && (now - precedent < pasDecor(ice && niveauGraphique() !== 'riche' ? 18 : 30) || enDefilement(now))) { raf = requestAnimationFrame(draw); return; }
      // k : vitesse d'origine (pensée pour 60 i/s) quelle que soit la cadence.
      const k = precedent ? Math.min(3, (now - precedent) / 16.7) : 1;
      t += 0.016 * k;
      precedent = now;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;

      ctx.clearRect(0, 0, W, H);

      // 1–2. Reflets et nébuleuses : grands dégradés qui bougent à peine. Peints au quart de la taille,
      // quatre fois par seconde, puis agrandis (identiques à l'œil, beaucoup moins de pixels à chaque image).
      if (fondCtx && !videoOverlay && (now - fondMaj > 250 || fondW !== W || fondH !== H)) {
        fondMaj = now;
        if (fondW !== W || fondH !== H) { fondW = W; fondH = H; fond.width = Math.max(1, Math.ceil(W / 4)); fond.height = Math.max(1, Math.ceil(H / 4)); }
        const k2 = Math.max(1, (now - fondPrecedent) / 16.7); fondPrecedent = now;
        const fc = fondCtx;
        fc.setTransform(1, 0, 0, 1, 0, 0);
        fc.clearRect(0, 0, fond.width, fond.height);
        fc.setTransform(fond.width / W, 0, 0, fond.height / H, 0, 0);
        {
          const k = k2;
      // 1. Plunging Specular Reflections on the Living Black / Glacial Abyss
      if ((dark || ice) && !videoOverlay) {
        const plungeX = W * (0.28 + mouse.x * 0.44);
        const plungeGrad = fc.createLinearGradient(plungeX, 0, plungeX + W * 0.18, H * 0.92);
        if (ice) {
          plungeGrad.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
          plungeGrad.addColorStop(0.35, 'rgba(0, 255, 225, 0.14)');
          plungeGrad.addColorStop(0.75, 'rgba(14, 116, 144, 0.08)');
          plungeGrad.addColorStop(1, 'transparent');
        } else {
          plungeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.075)');
          plungeGrad.addColorStop(0.28, 'rgba(99, 102, 241, 0.045)');
          plungeGrad.addColorStop(0.65, 'rgba(15, 13, 34, 0.02)');
          plungeGrad.addColorStop(1, 'transparent');
        }
        fc.fillStyle = plungeGrad;
        fc.fillRect(0, 0, W, H);
      }

      // 2. Deep Volumetric Nebulae / Glacial Aurora Clouds
      if (!videoOverlay) {
        for (const orb of orbs) {
          orb.x += (orb.vx) * k;
          orb.y += (orb.vy) * k;
          if (orb.x < 0.05 || orb.x > 0.95) orb.vx *= -1;
          if (orb.y < 0.05 || orb.y > 0.95) orb.vy *= -1;

          const ox = (orb.x + (mouse.x - 0.5) * -0.04) * W;
          const oy = (orb.y + (mouse.y - 0.5) * -0.04) * H;
          const rad = orb.r * Math.max(W, H);
          const g = fc.createRadialGradient(ox, oy, 0, ox, oy, rad);
          const a = dark || ice ? orb.alpha : orb.alpha * 0.38;
          g.addColorStop(0, `hsla(${orb.hue}, 94%, ${ice ? 70 : dark ? 52 : 64}%, ${a})`);
          g.addColorStop(0.5, `hsla(${orb.hue + 8}, 86%, ${ice ? 52 : dark ? 36 : 56}%, ${a * 0.48})`);
          g.addColorStop(1, 'transparent');
          fc.fillStyle = g;
          fc.fillRect(0, 0, W, H);
        }
      }

        }
      }
      if (fondCtx && !videoOverlay) ctx.drawImage(fond, 0, 0, W, H);

      // 3. Silk Light Ribbons / Boreal Ice Ribbons (actifs même au-dessus de la vidéo en mode Glace !)
      const ribbons =
        videoOverlay && !ice
          ? []
          : ice
            ? [
                { yBase: 0.12, amp: 42, freq: 1.9, speed: -0.52, hue: 184, sat: 100, light: 76, alpha: 0.28 },
                { yBase: 0.28, amp: 48, freq: 1.5, speed: -0.38, hue: 196, sat: 96, light: 72, alpha: 0.24 },
                { yBase: 0.46, amp: 34, freq: 2.3, speed: -0.44, hue: 168, sat: 98, light: 80, alpha: 0.2 },
              ]
            : [
                { yBase: 0.16, amp: 28, freq: 1.8, speed: -0.38, hue: 206, sat: 92, light: dark ? 60 : 52, alpha: dark ? 0.11 : 0.045 },
                { yBase: 0.36, amp: 36, freq: 1.6, speed: -0.26, hue: 268, sat: 86, light: dark ? 58 : 50, alpha: dark ? 0.095 : 0.04 },
                { yBase: 0.66, amp: 24, freq: 2.2, speed: -0.32, hue: 38, sat: 90, light: dark ? 66 : 52, alpha: dark ? 0.065 : 0.03 },
              ];

      for (const rb of ribbons) {
        const cy = H * rb.yBase + (mouse.y - 0.5) * -32;
        const grad = ctx.createLinearGradient(0, cy - 120, W, cy + 120);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.35, `hsla(${rb.hue}, ${rb.sat}%, ${rb.light}%, ${rb.alpha * 0.6})`);
        grad.addColorStop(0.75, `hsla(${rb.hue}, ${rb.sat}%, ${rb.light + 8}%, ${rb.alpha})`);
        grad.addColorStop(1, 'transparent');

        ctx.beginPath();
        for (let x = 0; x <= W; x += 16) {
          const nx = x / W;
          const wave =
            Math.sin(nx * Math.PI * rb.freq + t * rb.speed) * rb.amp +
            Math.cos(nx * Math.PI * (rb.freq * 1.7) + t * rb.speed * 0.8) * (rb.amp * 0.4);
          if (x === 0) ctx.moveTo(x, cy + wave - 75);
          else ctx.lineTo(x, cy + wave - 75);
        }
        for (let x = W; x >= 0; x -= 16) {
          const nx = x / W;
          const wave =
            Math.sin(nx * Math.PI * rb.freq + t * rb.speed + 0.85) * rb.amp +
            Math.cos(nx * Math.PI * (rb.freq * 1.7) + t * rb.speed * 0.8) * (rb.amp * 0.4);
          ctx.lineTo(x, cy + wave + 75);
        }
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // 4. Parallax Starfield + 4-Point North Stars (✦)
      const parallaxX = (mouse.x - 0.5) * 54;
      const parallaxY = (mouse.y - 0.5) * 38;
      const nearCursorStars: { sx: number; sy: number; hue: number; dist: number }[] = [];

      // Mode léger : une étoile sur deux.
      for (let si = 0; si < stars.length; si++) {
        const s = stars[si]!;
        const sx = ((s.x * W - parallaxX * s.z) % W + W) % W;
        const sy = ((s.y * H - parallaxY * s.z) % H + H) % H;
        const twinkle = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
        const alpha = s.baseAlpha * twinkle * (dark || ice ? 1 : 0.45);
        const light = dark || ice ? 92 : 42;

        if (s.r > 1.05) {
          const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.r * 5.8);
          halo.addColorStop(0, `hsla(${s.hue}, ${s.sat}%, ${light}%, ${alpha * 0.45})`);
          halo.addColorStop(1, 'transparent');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r * 5.8, 0, Math.PI * 2);
          ctx.fill();
        }

        if (s.isPolaris && (dark || ice)) {
          drawFourPointStar(
            sx,
            sy,
            s.r * (4.1 + twinkle * 2.3),
            s.r * 0.7,
            `hsla(${s.hue}, ${s.sat}%, 96%, ${alpha * 0.94})`
          );
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${s.hue}, ${s.sat}%, ${dark || ice ? 96 : 35}%, ${alpha})`;
          ctx.fill();
        }

        if (mouse.active && s.z > 0.38) {
          const dx = sx - mouse.px;
          const dy = sy - mouse.py;
          const dist = Math.hypot(dx, dy);
          if (dist < 185) {
            nearCursorStars.push({ sx, sy, hue: s.hue, dist });
          }
        }
      }

      // 5. KAGUYA ICE DIMENSION: Colonnes Boréales, Montagnes de Glace Géantes, Lac Fracturé, Cristaux 3D & Molécules
      if (ice) {
        // 5a–5d. Le paysage (aurores, montagnes, lac, grands cristaux) bouge lentement : il est peint sur
        // son propre calque, 15 fois par seconde, à la définition de l'écran (aussi net qu'avant), puis recopié.
        const echelle = dprDecor(2);
        if (paysageCtx && (now - paysageMaj > (niveauGraphique() === 'riche' ? 66 : 120) || paysageW !== W || paysageH !== H || paysageE !== echelle)) {
          paysageMaj = now;
          if (paysageW !== W || paysageH !== H || paysageE !== echelle) {
            paysageW = W; paysageH = H; paysageE = echelle;
            paysage.width = Math.max(1, Math.ceil(W * echelle)); paysage.height = Math.max(1, Math.ceil(H * echelle));
          }
          const principal = ctx;
          ctx = paysageCtx;
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, paysage.width, paysage.height);
          ctx.setTransform(echelle, 0, 0, echelle, 0, 0);
          ctx.save();
          if (videoOverlay) ctx.globalAlpha = 0.68;
          // 5a. Colonnes lumineuses boréales verticales derrière les montagnes (WA0088 & WA0081)
          drawAuroraPillars(parallaxX, t);
          // 5b. Hautes Chaînes de Montagnes de Glace 3D en Parallaxe
          drawIceMountains(parallaxX, parallaxY, t);
          // 5c. Lac de Glace Fracturé Bioluminescent au bas de l'écran (WA0086)
          drawFrozenLakeFloor(parallaxX, t);
          ctx.restore();
          // 5d. Cristaux de Quartz 3D Géants au Premier Plan Gauche & Droite (WA0081 & WA0088)
          drawForegroundCrystalClusters(parallaxX, parallaxY, t);
          ctx = principal;
        }
        if (paysageCtx) ctx.drawImage(paysage, 0, 0, W, H);

        // 5d-bis. Éclats & Fractures de Glace Interactives (Ice Shatter Spiderwebs)
        if (Math.random() < 0.014 && iceFractures.length < 4) {
          spawnIceFracture(W * (0.1 + Math.random() * 0.8), H * (0.15 + Math.random() * 0.7));
        }
        for (let i = iceFractures.length - 1; i >= 0; i--) {
          const fr = iceFractures[i]!;
          fr.life += k;
          const prog = Math.min(1, fr.life / 12);
          const fade = fr.life < 25 ? 1 : Math.max(0, 1 - (fr.life - 25) / (fr.maxLife - 25));
          ctx.save();
          // Halo cyan bioluminescent de la fracture
          ctx.strokeStyle = `rgba(0, 255, 225, ${fade * 0.55})`;
          ctx.lineWidth = 3.6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'bevel';
          for (const arm of fr.arms) {
            const maxIdx = Math.max(1, Math.ceil(arm.length * prog));
            ctx.beginPath();
            for (let k = 0; k < maxIdx; k++) {
              const pt = arm[k]!;
              if (k === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();
          }
          // Cœur blanc diamant de la fissure
          ctx.strokeStyle = `rgba(240, 253, 255, ${fade * 0.95})`;
          ctx.lineWidth = 1.25;
          for (const arm of fr.arms) {
            const maxIdx = Math.max(1, Math.ceil(arm.length * prog));
            ctx.beginPath();
            for (let k = 0; k < maxIdx; k++) {
              const pt = arm[k]!;
              if (k === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();
          }
          ctx.restore();
          if (fr.life >= fr.maxLife) iceFractures.splice(i, 1);
        }

        // 5e. Rafales de blizzard & sillons de givre
        if (t > nextGust) {
          spawnFrostGust();
          nextGust = t + 0.55 + Math.random() * 0.75;
        }
        for (let i = frostGusts.length - 1; i >= 0; i--) {
          const fg = frostGusts[i];
          if (!fg) continue;
          fg.x += (fg.vx) * k;
          fg.y += (fg.vy) * k;
          fg.life += k;
          const p = fg.life / fg.maxLife;
          const fade = p < 0.2 ? p / 0.2 : Math.pow(Math.max(0, 1 - p), 1.3);
          const speedMag = Math.hypot(fg.vx, fg.vy) || 1;
          const tailX = fg.x - (fg.vx / speedMag) * fg.len;
          const tailY = fg.y - (fg.vy / speedMag) * fg.len;

          const gGrad = ctx.createLinearGradient(tailX, tailY, fg.x, fg.y);
          gGrad.addColorStop(0, 'transparent');
          gGrad.addColorStop(0.5, `rgba(103, 232, 249, ${fade * 0.42})`);
          gGrad.addColorStop(0.9, `rgba(240, 249, 255, ${fade * 0.85})`);
          gGrad.addColorStop(1, 'transparent');

          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(fg.x, fg.y);
          ctx.strokeStyle = gGrad;
          ctx.lineWidth = fg.width;
          ctx.lineCap = 'round';
          ctx.stroke();

          if (fg.life >= fg.maxLife || fg.x > W + 350) {
            frostGusts.splice(i, 1);
          }
        }

        // 5f. Flocons dendritiques, Molécules H2O, Éclats de cristal & Cubes Quantiques 999Hz
        const moleculePositions: { x: number; y: number; alpha: number }[] = [];
        const nbCristaux = iceCrystals.length;
        for (let ci = 0; ci < nbCristaux; ci++) {
          const ic = iceCrystals[ci]!;
          ic.x += (ic.vx + Math.sin(t * 1.1 + ic.shimmerPhase) * 0.35) * k;
          ic.y += (ic.vy + Math.cos(t * 0.9 + ic.shimmerPhase) * 0.2) * k;
          ic.angle += (ic.spin) * k;

          if (ic.x > W + 35) ic.x = -35;
          if (ic.x < -35) ic.x = W + 35;
          if (ic.y > H + 35) {
            ic.y = -35;
            ic.x = Math.random() * W;
          }

          const shimmer = 0.68 + 0.32 * Math.sin(t * 2.2 + ic.shimmerPhase);
          const a = ic.alpha * shimmer;

          if (ic.type === 'molecule' || ic.type === 'quantum') moleculePositions.push({ x: ic.x, y: ic.y, alpha: a });
          // Même dessin qu'avant, tracé une fois dans une petite image à la définition de l'écran,
          // puis simplement tourné et posé (au lieu de retracer ~40 traits et un dégradé par cristal et par image).
          const sp = spriteDe(ic.type, ic.radius);
          if (sp) {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(ic.x, ic.y);
            ctx.rotate(ic.angle);
            ctx.drawImage(sp.cv, -sp.demi, -sp.demi, sp.demi * 2, sp.demi * 2);
            ctx.restore();
          } else if (ic.type === 'snowflake') {
            drawSnowflake(ic.x, ic.y, ic.radius, ic.angle, a);
          } else if (ic.type === 'molecule') {
            drawIceMolecule(ic.x, ic.y, ic.radius, ic.angle, a);
          } else if (ic.type === 'quantum') {
            drawQuantumCube(ic.x, ic.y, ic.radius, ic.angle, a);
          } else {
            drawIceShard(ic.x, ic.y, ic.radius, ic.angle, a);
          }
        }

        // Liaisons cristallines & neurales entre molécules et cubes proches
        for (let i = 0; i < moleculePositions.length; i++) {
          const m1 = moleculePositions[i]!;
          for (let j = i + 1; j < moleculePositions.length; j++) {
            const m2 = moleculePositions[j]!;
            const dist = Math.hypot(m1.x - m2.x, m1.y - m2.y);
            if (dist < 160) {
              const linkAlpha = (1 - dist / 160) * 0.38;
              ctx.beginPath();
              ctx.moveTo(m1.x, m1.y);
              ctx.lineTo(m2.x, m2.y);
              ctx.strokeStyle = `rgba(103, 232, 249, ${linkAlpha})`;
              ctx.lineWidth = 0.95;
              ctx.stroke();
            }
          }
        }
      } else {
        // Mode Astral Classique : Spores lumineuses
        for (const sp of spores) {
          sp.x += (sp.vx + Math.sin(t * 0.8 + sp.angle) * 0.16) * k;
          sp.y += (sp.vy) * k;
          sp.angle += (sp.spin) * k;
          if (sp.y < -20) {
            sp.y = H + 20;
            sp.x = Math.random() * W;
          }
          if (sp.x < -20) sp.x = W + 20;
          if (sp.x > W + 20) sp.x = -20;

          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.angle);
          ctx.beginPath();
          ctx.moveTo(0, -sp.size);
          ctx.quadraticCurveTo(sp.size * 0.65, 0, 0, sp.size);
          ctx.quadraticCurveTo(-sp.size * 0.65, 0, 0, -sp.size);
          ctx.closePath();
          ctx.fillStyle = `hsla(${sp.hue}, 88%, ${dark ? 76 : 48}%, ${sp.alpha * (dark ? 1 : 0.5)})`;
          ctx.fill();
          ctx.restore();
        }
      }

      // Gossamer Constellation / Frost Web near pointer
      if (nearCursorStars.length > 1) {
        for (let i = 0; i < nearCursorStars.length; i++) {
          const a = nearCursorStars[i];
          if (!a) continue;
          const cursorAlpha = (1 - a.dist / 185) * (dark || ice ? 0.42 : 0.16);
          ctx.beginPath();
          ctx.moveTo(mouse.px, mouse.py);
          ctx.lineTo(a.sx, a.sy);
          ctx.strokeStyle = ice
            ? `rgba(224, 242, 254, ${cursorAlpha * 0.85})`
            : `hsla(206, 92%, 78%, ${cursorAlpha * 0.62})`;
          ctx.lineWidth = ice ? 0.9 : 0.65;
          ctx.stroke();

          for (let j = i + 1; j < nearCursorStars.length; j++) {
            const b = nearCursorStars[j];
            if (!b) continue;
            const d2 = Math.hypot(a.sx - b.sx, a.sy - b.sy);
            if (d2 < 125) {
              const lineAlpha = (1 - d2 / 125) * (1 - a.dist / 185) * (dark || ice ? 0.44 : 0.18);
              ctx.beginPath();
              ctx.moveTo(a.sx, a.sy);
              ctx.lineTo(b.sx, b.sy);
              ctx.strokeStyle = `hsla(${a.hue}, 86%, 82%, ${lineAlpha})`;
              ctx.lineWidth = 0.75;
              ctx.stroke();
            }
          }
        }
      }

      // 6. Right-Sweeping Blue Signature Streaks ("les tâches qui signent vers la droite")
      if (t > nextBlueStreak) {
        spawnBlueStreak();
        nextBlueStreak = t + 1.4 + Math.random() * 1.8;
      }

      for (let i = blueStreaks.length - 1; i >= 0; i--) {
        const bs = blueStreaks[i];
        if (!bs) continue;
        bs.x += (bs.vx) * k;
        bs.y += (bs.vy) * k;
        bs.life += k;

        const p = bs.life / bs.maxLife;
        const fade = p < 0.2 ? p / 0.2 : Math.pow(Math.max(0, 1 - p), 1.4);
        const alpha = fade * (dark || ice ? 0.76 : 0.35);

        const speedMag = Math.hypot(bs.vx, bs.vy) || 1;
        const ux = bs.vx / speedMag;
        const uy = bs.vy / speedMag;
        const tailX = bs.x - ux * bs.len;
        const tailY = bs.y - uy * bs.len;

        const outerGrad = ctx.createLinearGradient(tailX, tailY, bs.x, bs.y);
        outerGrad.addColorStop(0, 'transparent');
        outerGrad.addColorStop(0.45, `hsla(${bs.hue}, 95%, 64%, ${alpha * 0.24})`);
        outerGrad.addColorStop(0.88, `hsla(${bs.hue - 6}, 98%, 76%, ${alpha * 0.62})`);
        outerGrad.addColorStop(1, `hsla(198, 100%, 90%, ${alpha * 0.9})`);

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(bs.x, bs.y);
        ctx.strokeStyle = outerGrad;
        ctx.lineWidth = bs.width * 4.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        const innerGrad = ctx.createLinearGradient(tailX, tailY, bs.x, bs.y);
        innerGrad.addColorStop(0, 'transparent');
        innerGrad.addColorStop(0.6, `hsla(${bs.hue}, 96%, 78%, ${alpha * 0.48})`);
        innerGrad.addColorStop(1, `rgba(240, 249, 255, ${alpha * 0.96})`);

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(bs.x, bs.y);
        ctx.strokeStyle = innerGrad;
        ctx.lineWidth = bs.width * 0.85;
        ctx.lineCap = 'round';
        ctx.stroke();

        if (bs.life >= bs.maxLife || bs.x > W + 300 || bs.y > H + 200) {
          blueStreaks.splice(i, 1);
        }
      }

      // 7. Shooting Stars (Étoiles Filantes ✦)
      if (t > nextMeteor) {
        spawnMeteor();
        if (Math.random() > 0.58) {
          spawnMeteor();
        }
        nextMeteor = t + 1.2 + Math.random() * 1.85;
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if (!m) continue;
        m.x += (m.vx) * k;
        m.y += (m.vy) * k;
        m.life += k;

        const p = m.life / m.maxLife;
        // maxLife est fractionnaire : la dernière frame peut dépasser 1.
        // Une puissance fractionnaire négative produisait NaN dans le gradient.
        const fade = p < 0.15 ? p / 0.15 : Math.pow(Math.max(0, 1 - p), 1.35);
        const alpha = fade * (dark || ice ? 0.96 : 0.68);

        if (m.life % 2 === 0 && p < 0.85) {
          sparks.push({
            x: m.x - m.vx * 0.3 + (Math.random() - 0.5) * 5,
            y: m.y - m.vy * 0.3 + (Math.random() - 0.5) * 5,
            vx: -m.vx * 0.05 + (Math.random() - 0.5) * 0.75,
            vy: -m.vy * 0.05 + (Math.random() - 0.5) * 0.75 + 0.14,
            life: 0,
            maxLife: 24 + Math.random() * 22,
            size: 0.9 + Math.random() * 1.6,
            hue: m.hue,
            isStar: Math.random() > 0.55,
          });
        }

        const speedMag = Math.hypot(m.vx, m.vy) || 1;
        const ux = m.vx / speedMag;
        const uy = m.vy / speedMag;
        const tailX = m.x - ux * m.len;
        const tailY = m.y - uy * m.len;

        const glowGrad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
        glowGrad.addColorStop(0, 'transparent');
        glowGrad.addColorStop(0.5, `hsla(${m.hue}, 92%, 70%, ${alpha * 0.28})`);
        glowGrad.addColorStop(1, `hsla(${m.hue}, 96%, 85%, ${alpha * 0.75})`);

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x, m.y);
        ctx.strokeStyle = glowGrad;
        ctx.lineWidth = m.thickness * 3.6;
        ctx.lineCap = 'round';
        ctx.stroke();

        const coreGrad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
        coreGrad.addColorStop(0, 'transparent');
        coreGrad.addColorStop(0.38, `hsla(${m.hue}, 92%, 78%, ${alpha * 0.38})`);
        coreGrad.addColorStop(0.84, `hsla(200, 96%, 90%, ${alpha * 0.92})`);
        coreGrad.addColorStop(1, `rgba(255, 255, 255, ${alpha})`);

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x, m.y);
        ctx.strokeStyle = coreGrad;
        ctx.lineWidth = m.thickness;
        ctx.lineCap = 'round';
        ctx.stroke();

        const headGlow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 18);
        headGlow.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        headGlow.addColorStop(0.35, `hsla(${m.hue}, 95%, 82%, ${alpha * 0.68})`);
        headGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 18, 0, Math.PI * 2);
        ctx.fill();

        drawFourPointStar(
          m.x,
          m.y,
          9 * fade,
          1.6 * fade,
          `rgba(255, 252, 242, ${alpha})`,
          t * 2
        );

        if (m.life >= m.maxLife || m.x > W + 220 || m.x < -220 || m.y > H + 220) {
          meteors.splice(i, 1);
        }
      }

      // 8. Drifting stardust & micro-sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        if (!sp) continue;
        sp.x += (sp.vx) * k;
        sp.y += (sp.vy) * k;
        sp.life += k;
        const spAlpha = (1 - sp.life / sp.maxLife) * (dark || ice ? 0.9 : 0.48);
        if (sp.isStar) {
          drawFourPointStar(
            sp.x,
            sp.y,
            sp.size * 2.4 * (1 - (sp.life / sp.maxLife) * 0.4),
            sp.size * 0.5,
            `hsla(${sp.hue}, 92%, 88%, ${spAlpha})`
          );
        } else {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * (1 - (sp.life / sp.maxLife) * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${sp.hue}, 90%, 86%, ${spAlpha})`;
          ctx.fill();
        }
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
        }
      }

      // 9. Onde de Choc Cinématique de Glaciation (Kaguya Ice Dimension Transition)
      if (ice && freezeProgress < 1) {
        freezeProgress = Math.min(1, freezeProgress + 0.02);
        const maxR = Math.hypot(W, H);
        const curR = freezeProgress * maxR * 1.1;
        const fadeOut = 1 - Math.pow(freezeProgress, 1.55);

        ctx.save();
        const waveGrad = ctx.createRadialGradient(
          W * 0.5,
          H * 0.25,
          Math.max(0, curR - 260),
          W * 0.5,
          H * 0.25,
          curR + 70
        );
        waveGrad.addColorStop(0, 'transparent');
        waveGrad.addColorStop(0.5, `rgba(0, 255, 225, ${fadeOut * 0.42})`);
        waveGrad.addColorStop(0.84, `rgba(240, 249, 255, ${fadeOut * 0.9})`);
        waveGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = waveGrad;
        ctx.fillRect(0, 0, W, H);

        // Fractures radiales de givre pendant la glaciation
        ctx.translate(W * 0.5, H * 0.25);
        ctx.strokeStyle = `rgba(240, 249, 255, ${fadeOut * 0.78})`;
        ctx.lineWidth = 1.8;
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2 + freezeProgress * 0.25;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * curR * 0.25, Math.sin(a) * curR * 0.25);
          ctx.lineTo(Math.cos(a) * curR, Math.sin(a) * curR);
          ctx.stroke();
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };

    const activity = () => {
      cancelAnimationFrame(raf); raf = 0;
      if (!reduced.matches && !document.hidden) raf = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, W, H);
    };
    reduced.addEventListener('change', activity);
    document.addEventListener('visibilitychange', activity);
    activity();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      reduced.removeEventListener('change', activity);
      document.removeEventListener('visibilitychange', activity);
    };
  }, [dark, ice, videoOverlay, clicAuPremierPlan]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        display: 'block',
      }}
    />
  );
}
