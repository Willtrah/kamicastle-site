import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { LIBELLE_CONTRAT, LIBELLE_SPECIALITE, type OffreAnalysee } from '../../../shared/types';
import { casseTitre } from '../../../shared/texte-fr';
import { dprScene } from '../utils/sobriete';

const TAU = Math.PI * 2;
const ANGLE_OR = 2.399963229728653; // 137.50776° · Phyllotaxie Cosmic Bloom (Ouvrage #02 · sel99_96)
const CLE_OPTIQUE = 'kami-optique-verre-v1';

// ── Mathématiques pures issues de Gate of Babylon · Ouvrage #01 (glass-engine.mjs) & #02 (atlas-engine.mjs) ──

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/** Distance signée 2D d'un rectangle arrondi (Ouvrage #01 · sdRoundBox). */
export function sdRoundBox(px: number, py: number, hx: number, hy: number, r: number): number {
  const qx = Math.abs(px) - hx + r;
  const qy = Math.abs(py) - hy + r;
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Normale 3D analytique sur le biseau courbe d'une dalle Liquid Glass (centre plat = 0 distorsion). */
export function roundBoxSurfaceNormal(
  px: number,
  py: number,
  hx: number,
  hy: number,
  r: number,
  bevelPx = 22,
  curvature = 1,
) {
  const d = sdRoundBox(px, py, hx, hy, r);
  if (d > 0) return { inside: false, dist: d, nx: 0, ny: 0, nz: 1, edgeFactor: 0 };
  if (d <= -bevelPx || bevelPx <= 0) {
    return { inside: true, dist: d, nx: 0, ny: 0, nz: 1, edgeFactor: 0 };
  }
  const eps = 0.75;
  const gx = sdRoundBox(px + eps, py, hx, hy, r) - sdRoundBox(px - eps, py, hx, hy, r);
  const gy = sdRoundBox(px, py + eps, hx, hy, r) - sdRoundBox(px, py - eps, hx, hy, r);
  const gLen = Math.hypot(gx, gy) || 1;
  const u = clamp(1 + d / bevelPx, 0, 1);
  const slope = Math.sin(u * Math.PI * 0.5) * clamp(curvature, 0, 1.5);
  const nx = (gx / gLen) * slope;
  const ny = (gy / gLen) * slope;
  const nz = Math.sqrt(Math.max(0.02, 1 - Math.min(0.98, nx * nx + ny * ny)));
  const inv = 1 / Math.hypot(nx, ny, nz);
  return { inside: true, dist: d, nx: nx * inv, ny: ny * inv, nz: nz * inv, edgeFactor: u };
}

/** Loi de Snell-Descartes vectorielle exacte (Ouvrage #01 · refract3D). */
export function refract3D(ix: number, iy: number, iz: number, nx: number, ny: number, nz: number, eta: number) {
  const cosi = -(ix * nx + iy * ny + iz * nz);
  const k = 1 - eta * eta * (1 - cosi * cosi);
  if (k < 0) {
    const dot2 = 2 * (ix * nx + iy * ny + iz * nz);
    return { tir: true, rx: ix - dot2 * nx, ry: iy - dot2 * ny, rz: iz - dot2 * nz };
  }
  const c = Math.sqrt(k);
  const s = eta * cosi - c;
  return { tir: false, rx: eta * ix + s * nx, ry: eta * iy + s * ny, rz: eta * iz + s * nz };
}

/** Réflexion rasante de Fresnel selon l'approximation de Schlick (Ouvrage #01). */
export function fresnelSchlick(cosTheta: number, f0 = 0.05): number {
  const c = clamp(cosTheta, 0, 1);
  const m = 1 - c;
  return f0 + (1 - f0) * (m * m * m * m * m);
}

/** Distance angulaire enroulée pour le carrousel à ressort Orbitwell (Ouvrage #02 · sel99_44). */
export function wrapAngularDistance(index: number, pos: number, count: number): number {
  if (count <= 0) return 0;
  let d = (((index - pos) % count) + count) % count;
  if (d > count * 0.5) d -= count;
  return d;
}

export interface ReglagesOptiqueVerre {
  flouPx: number;
  dispersion: number;
  fresnel: number;
  ior: number;
}

const OPTIQUE_DEFAUT: ReglagesOptiqueVerre = {
  flouPx: 22,
  dispersion: 0.65,
  fresnel: 0.78,
  ior: 1.45,
};

export function lireOptiqueVerre(): ReglagesOptiqueVerre {
  try {
    const brut = localStorage.getItem(CLE_OPTIQUE);
    if (!brut) return OPTIQUE_DEFAUT;
    const j = JSON.parse(brut) as Partial<ReglagesOptiqueVerre>;
    return {
      flouPx: clamp(Number(j.flouPx ?? 22), 8, 36),
      dispersion: clamp(Number(j.dispersion ?? 0.65), 0, 1),
      fresnel: clamp(Number(j.fresnel ?? 0.78), 0.15, 1),
      ior: clamp(Number(j.ior ?? 1.45), 1.12, 1.75),
    };
  } catch {
    return OPTIQUE_DEFAUT;
  }
}

export function appliquerOptiqueVerre(r: ReglagesOptiqueVerre): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--cg-blur', `${Math.round(r.flouPx)}px`);
  root.style.setProperty('--cg-prism', r.dispersion.toFixed(2));
  root.style.setProperty('--cg-fresnel', r.fresnel.toFixed(2));
  root.style.setProperty('--cg-ior', r.ior.toFixed(2));
  try {
    localStorage.setItem(CLE_OPTIQUE, JSON.stringify(r));
  } catch {
    /* mémoire seule */
  }
}

const propre = (t: string) => t.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '').trim();

/**
 * Deck Orbital Liquid Glass (Gate of Babylon · Ouvrages #01 & #02).
 * Carrousel 3D à ressort amorti (k = 42, c = 9) présentant les meilleures opportunités en dalles de verre
 * biseautées devant un champ particulaire Cosmic Bloom (Galaxie <-> Lotus phyllotactique).
 */
export function OrbitwellGlassDeck({
  offres,
  pause = false,
  onBasculerDarkKami,
  onBasculerPlaneteKami,
}: {
  offres: readonly OffreAnalysee[];
  pause?: boolean;
  onBasculerDarkKami?: () => void;
  onBasculerPlaneteKami?: () => void;
}) {
  const cartes = useMemo(() => {
    const reelles = offres.filter(o => o.origine !== 'exemple');
    const base = reelles.length ? reelles : [...offres];
    return base
      .slice()
      .sort((a, b) => b.analyse.score - a.analyse.score || b.dateCollecte.localeCompare(a.dateCollecte))
      .slice(0, 7);
  }, [offres]);

  const [lotusMode, setLotusMode] = useState(false);
  const [indexActif, setIndexActif] = useState(0);
  const [posRendu, setPosRendu] = useState(0);
  const [lumiere, setLumiere] = useState({ x: 50, y: 28 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const springRef = useRef({
    pos: 0,
    vel: 0,
    target: 0,
    dragging: false,
    startX: 0,
    startPos: 0,
    moved: false,
    morph: 0,
  });

  const nb = Math.max(1, cartes.length);

  // Ressort physique Orbitwell (k = 42, c = 9 · Ouvrage #02)
  useEffect(() => {
    const reduit = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    let raf = 0;
    let tPrec = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(1 / 240, (now - tPrec) / 1000));
      tPrec = now;
      const s = springRef.current;
      if (!s.dragging) {
        if (reduit) {
          s.pos = s.target;
          s.vel = 0;
        } else {
          const acc = (s.target - s.pos) * 42 - s.vel * 9;
          s.vel += acc * dt;
          s.pos += s.vel * dt;
        }
      }
      setPosRendu(s.pos);
      const idx = ((Math.round(s.pos) % nb) + nb) % nb;
      setIndexActif(prev => (prev === idx ? prev : idx));

      if (!s.dragging && Math.abs(s.target - s.pos) < 0.0015 && Math.abs(s.vel) < 0.005) {
        s.pos = s.target;
        s.vel = 0;
        setPosRendu(s.target);
        return;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [nb, indexActif]);

  const relancerRessort = useCallback(
    (nouvelleCible: number) => {
      springRef.current.target = nouvelleCible;
      // Déclenche un cycle si le ressort était au repos
      setIndexActif( idx => {
        const next = ((Math.round(nouvelleCible) % nb) + nb) % nb;
        return idx === next ? idx : next;
      });
      setPosRendu(p => p + 0.0001);
    },
    [nb],
  );

  // Champ stellaire Cosmic Bloom (Galaxie spirale <-> Lotus angle d'or · Ouvrage #02 sel99_96)
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    if (!g) return;
    const reduit = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const N = 190;
    let raf = 0;
    let morph = lotusMode ? 1 : 0;

    const dessiner = (ms: number) => {
      const dpr = dprScene(1.75);
      const w = cv.clientWidth || 520;
      const h = cv.clientHeight || 280;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      const cibleMorph = lotusMode ? 1 : 0;
      morph += (cibleMorph - morph) * (reduit ? 1 : 0.08);
      const t = pause || reduit ? 0 : ms * 0.00045;

      g.save();
      g.scale(dpr, dpr);
      g.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.48;
      const rayonMax = Math.min(w, h) * 0.44;

      // Halo optique central
      const halo = g.createRadialGradient(cx, cy, 4, cx, cy, rayonMax * 1.15);
      halo.addColorStop(0, lotusMode ? 'rgba(255, 168, 214, 0.20)' : 'rgba(125, 211, 252, 0.18)');
      halo.addColorStop(0.55, 'rgba(242, 213, 155, 0.07)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = halo;
      g.fillRect(0, 0, w, h);

      for (let i = 1; i <= N; i++) {
        const u = i / N;
        // Attracteur 1 : Galaxie spirale à 3 bras
        const bras = (i % 3) * (TAU / 3);
        const rGal = Math.sqrt(u) * rayonMax * 1.08;
        const aGal = bras + u * 4.4 + t * (1.2 - u * 0.5);
        const gx = cx + Math.cos(aGal) * rGal * 1.25;
        const gy = cy + Math.sin(aGal) * rGal * 0.62;

        // Attracteur 2 : Lotus phyllotactique à angle d'or (137.508°)
        const aLot = i * ANGLE_OR - t * 0.55;
        const petale = 1 + 0.18 * Math.cos(5 * aLot);
        const rLot = Math.sqrt(u) * rayonMax * 0.92 * petale;
        const lx = cx + Math.cos(aLot) * rLot * 1.05;
        const ly = cy + Math.sin(aLot) * rLot * 0.78;

        const px = gx + (lx - gx) * morph;
        const py = gy + (ly - gy) * morph;
        const alpha = (0.22 + (1 - u) * 0.55);
        const rPt = i % 11 === 0 ? 2.1 : 1.25;

        g.fillStyle =
          i % 3 === 0
            ? `rgba(251, 226, 175, ${alpha})`
            : i % 3 === 1
              ? `rgba(125, 211, 252, ${alpha})`
              : `rgba(255, 172, 216, ${alpha})`;
        g.beginPath();
        g.arc(px, py, rPt, 0, TAU);
        g.fill();
      }
      g.restore();

      if (!pause && !reduit && !document.hidden) {
        raf = requestAnimationFrame(dessiner);
      }
    };

    raf = requestAnimationFrame(dessiner);
    return () => cancelAnimationFrame(raf);
  }, [lotusMode, pause]);

  const surDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    const s = springRef.current;
    s.dragging = true;
    s.startX = e.clientX;
    s.startPos = s.pos;
    s.moved = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const surMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setLumiere({
      x: clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100, 5, 95),
      y: clamp(((e.clientY - rect.top) / Math.max(1, rect.height)) * 100, 5, 95),
    });
    const s = springRef.current;
    if (!s.dragging) return;
    const dx = e.clientX - s.startX;
    if (Math.abs(dx) > 6) s.moved = true;
    s.pos = s.startPos - dx / 165;
    setPosRendu(s.pos);
  };

  const surUp = () => {
    const s = springRef.current;
    if (!s.dragging) return;
    s.dragging = false;
    relancerRessort(Math.round(s.pos));
  };

  return (
    <div
      className="cg-orbitwell-stage"
      style={
        {
          '--cg-spot-x': `${lumiere.x.toFixed(1)}%`,
          '--cg-spot-y': `${lumiere.y.toFixed(1)}%`,
        } as React.CSSProperties
      }
      onPointerDown={surDown}
      onPointerMove={surMove}
      onPointerUp={surUp}
      onPointerCancel={surUp}
      aria-label="Moniteur Orbital Liquid Glass — Sélection Poses Clés en lévitation"
    >
      <canvas ref={canvasRef} className="cg-cosmic-canvas" aria-hidden="true" />

      <div className="cg-orbit-hud-top">
        <span className="cg-orbit-kicker">
          <i className="cg-live-dot" aria-hidden="true" />
          GATE OF BABYLON · DECK ORBITAL 24 IPS
        </span>
        <div className="cg-orbit-top-btns">
          <button
            type="button"
            className="cg-glass-chip"
            aria-pressed={lotusMode}
            onClick={() => setLotusMode(v => !v)}
            title="Basculer l'attracteur Cosmic Bloom (Galaxie spirale <-> Lotus angle d'or)"
          >
            {lotusMode ? '🌸 Lotus d’or' : '🌀 Galaxie'}
          </button>
          {onBasculerPlaneteKami && (
            <button type="button" className="cg-glass-chip" onClick={onBasculerPlaneteKami}>
              ✿ Kami
            </button>
          )}
          {onBasculerDarkKami && (
            <button type="button" className="cg-glass-chip cg-glass-chip--dark" onClick={onBasculerDarkKami}>
              ⚡ Dark Kami
            </button>
          )}
        </div>
      </div>

      <div className="cg-orbit-cards-viewport">
        {cartes.map((o, idx) => {
          const dist = wrapAngularDistance(idx, posRendu, nb);
          if (Math.abs(dist) > 2.25) return null;
          const absD = Math.abs(dist);
          const tx = dist * 136;
          const tz = 1 - Math.min(0.28, absD * 0.14);
          const rot = dist * -7;
          const op = clamp(1 - absD * 0.36, 0.16, 1);
          const zIdx = 20 - Math.round(absD * 6);
          const estAvant = absD < 0.38;
          const spec = o.analyse.specialitePrincipale ? LIBELLE_SPECIALITE[o.analyse.specialitePrincipale] : 'Atelier 2D';
          const lieu = [o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ') || 'Europe / À distance';
          const contrat = o.contrat !== 'Inconnu' ? LIBELLE_CONTRAT[o.contrat] : null;

          return (
            <article
              key={o.id}
              className={`cg-orbit-slab${estAvant ? ' is-front' : ''}`}
              style={{
                transform: `translate3d(calc(-50% + ${tx.toFixed(1)}px), -50%, 0) scale(${tz.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`,
                opacity: op,
                zIndex: zIdx,
              }}
              onClick={() => {
                if (!estAvant && !springRef.current.moved) {
                  relancerRessort(springRef.current.target + Math.round(dist));
                }
              }}
            >
              <div className="cg-slab-head">
                <span className="cg-slab-spec">{spec}</span>
                <span className="cg-slab-score">{o.analyse.score}&nbsp;%</span>
              </div>
              <strong className="cg-slab-studio">{propre(o.entreprise)}</strong>
              <h3 className="cg-slab-title">{casseTitre(propre(o.titre))}</h3>
              <p className="cg-slab-meta">
                <span>{lieu}</span>
                {contrat && <em>{contrat}</em>}
              </p>

              {/* Feuille d'exposition Dopesheet 24 i/s (Secteur 12 · studio-lighting-bevel) */}
              <div className="cg-dopesheet" aria-hidden="true">
                {Array.from({ length: 24 }, (_, f) => {
                  const allume = f < Math.round((o.analyse.score / 100) * 24);
                  const cle = f === 0 || f === 5 || f === 11 || f === 17 || f === 23;
                  return (
                    <i
                      key={f}
                      className={`cg-dope-cell${allume ? (cle ? ' is-key' : ' is-on') : ''}`}
                    />
                  );
                })}
              </div>

              <div className="cg-slab-actions">
                <a className="cg-slab-open" href={`#offre/${encodeURIComponent(o.id)}`}>
                  Ouvrir la fiche <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          );
        })}
      </div>

      <div className="cg-orbit-controls">
        <button
          type="button"
          className="cg-orbit-arrow"
          onClick={() => relancerRessort(Math.round(springRef.current.target) - 1)}
          aria-label="Carte précédente du deck orbital"
        >
          ◀
        </button>
        <div className="cg-orbit-dots" role="tablist" aria-label="Position dans le deck orbital">
          {cartes.map((o, i) => (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={i === indexActif}
              aria-label={`${propre(o.entreprise)} (${i + 1}/${cartes.length})`}
              className={i === indexActif ? 'is-active' : ''}
              onClick={() => {
                const d = wrapAngularDistance(i, springRef.current.target, nb);
                relancerRessort(springRef.current.target + d);
              }}
            />
          ))}
        </div>
        <button
          type="button"
          className="cg-orbit-arrow"
          onClick={() => relancerRessort(Math.round(springRef.current.target) + 1)}
          aria-label="Carte suivante du deck orbital"
        >
          ▶
        </button>
      </div>
    </div>
  );
}

/**
 * Laboratoire Optique Liquid Glass (Ouvrage #01 de la Grande Bibliothèque).
 * Permet de régler en direct la réfraction IOR, la dispersion chromatique RGB et le dépoli du verre de la chambre,
 * avec aperçu physique temps réel par loi de Snell-Descartes (`refract3D`) et Fresnel (`fresnelSchlick`).
 */
export function LaboratoireOptiqueVerre() {
  const [optique, setOptique] = useState<ReglagesOptiqueVerre>(() => lireOptiqueVerre());
  const lensRef = useRef<HTMLCanvasElement | null>(null);
  const posLensRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    appliquerOptiqueVerre(optique);
  }, [optique]);

  const dessinerLentille = useCallback(() => {
    const cv = lensRef.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    if (!g) return;
    const W = 280;
    const H = 128;
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }

    // Fond mire d'atelier (grille dorée & nébuleuses pour voir la vraie déviation de Snell aux bords !)
    g.fillStyle = '#090817';
    g.fillRect(0, 0, W, H);
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    grad.addColorStop(0.5, 'rgba(242, 213, 155, 0.20)');
    grad.addColorStop(1, 'rgba(244, 114, 182, 0.28)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    g.strokeStyle = 'rgba(255, 245, 220, 0.22)';
    g.lineWidth = 1;
    for (let x = 16; x < W; x += 20) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    }
    for (let y = 16; y < H; y += 20) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }

    // Échantillonnage de la lentille SDF + Snell-Descartes + Fresnel Schlick sur le biseau
    const lx = 70 + posLensRef.current.x * (W - 140);
    const ly = 44 + posLensRef.current.y * (H - 88);
    const hx = 64;
    const hy = 34;
    const r = 18;
    const eta = 1 / optique.ior;

    g.save();
    for (let py = -hy; py <= hy; py += 4) {
      for (let px = -hx; px <= hx; px += 4) {
        const norm = roundBoxSurfaceNormal(px, py, hx, hy, r, 18, 1.05);
        if (!norm.inside || norm.edgeFactor <= 0.02) continue;
        const refr = refract3D(0, 0, -1, norm.nx, norm.ny, norm.nz, eta);
        const fres = fresnelSchlick(norm.nz, 0.06) * optique.fresnel;
        const disp = optique.dispersion * norm.edgeFactor * 9;
        // Liseré prismatique R / B réfracté sur le biseau courbe uniquement (centre 100 % net !)
        if (disp > 0.4) {
          g.fillStyle = `rgba(255, 110, 168, ${(0.22 * norm.edgeFactor * optique.dispersion).toFixed(3)})`;
          g.fillRect(lx + px + refr.rx * 14 - disp * 0.4, ly + py + refr.ry * 14, 4, 4);
          g.fillStyle = `rgba(56, 189, 248, ${(0.24 * norm.edgeFactor * optique.dispersion).toFixed(3)})`;
          g.fillRect(lx + px + refr.rx * 14 + disp * 0.4, ly + py + refr.ry * 14, 4, 4);
        }
        if (fres > 0.04) {
          g.fillStyle = `rgba(255, 250, 235, ${Math.min(0.85, fres * 1.35).toFixed(3)})`;
          g.fillRect(lx + px, ly + py, 3.5, 3.5);
        }
      }
    }
    g.fillStyle = '#ffffff';
    g.font = '700 11px "Space Grotesk", system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(`IOR ${optique.ior.toFixed(2)} · Centre net (Snell)`, lx, ly + 4);
    g.restore();
  }, [optique]);

  useEffect(() => {
    dessinerLentille();
  }, [dessinerLentille]);

  return (
    <div className="cg-optique-lab" role="region" aria-label="Laboratoire Optique Liquid Glass — Ouvrage 01">
      <div className="cg-optique-gauche">
        <span className="cg-optique-badge">GRANDE BIBLIOTHÈQUE · OUVRAGE #01 LIQUID GLASS</span>
        <h4>Calibrage optique des surfaces en verre de la chambre</h4>
        <p>
          Réfraction géométrique aux bords (loi de Snell-Descartes + réflexion de Fresnel), centre plat haute lisibilité
          pour les offres. Glisse sur la lentille ou ajuste le verre de ton bureau :
        </p>
        <div className="cg-optique-sliders">
          <label>
            <span>Indice de réfraction (IOR) : <strong>{optique.ior.toFixed(2)}</strong></span>
            <input
              type="range"
              min={1.15}
              max={1.7}
              step={0.01}
              value={optique.ior}
              onChange={e => setOptique(o => ({ ...o, ior: Number(e.target.value) }))}
            />
          </label>
          <label>
            <span>Dépoli du verre : <strong>{Math.round(optique.flouPx)} px</strong></span>
            <input
              type="range"
              min={10}
              max={34}
              step={1}
              value={optique.flouPx}
              onChange={e => setOptique(o => ({ ...o, flouPx: Number(e.target.value) }))}
            />
          </label>
          <label>
            <span>Dispersion prismatique RGB : <strong>{Math.round(optique.dispersion * 100)} %</strong></span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={optique.dispersion}
              onChange={e => setOptique(o => ({ ...o, dispersion: Number(e.target.value) }))}
            />
          </label>
        </div>
        <button
          type="button"
          className="cg-glass-chip"
          onClick={() => setOptique(OPTIQUE_DEFAUT)}
        >
          ↺ Réglage cristal d’origine
        </button>
      </div>

      <div className="cg-optique-droite">
        <canvas
          ref={lensRef}
          className="cg-optique-canvas"
          onPointerMove={e => {
            const r = e.currentTarget.getBoundingClientRect();
            posLensRef.current = {
              x: clamp((e.clientX - r.left) / Math.max(1, r.width)),
              y: clamp((e.clientY - r.top) / Math.max(1, r.height)),
            };
            dessinerLentille();
          }}
        />
        <small>Déplace le curseur sur la mire pour observer la réfraction de Snell sur le biseau</small>
      </div>
    </div>
  );
}
