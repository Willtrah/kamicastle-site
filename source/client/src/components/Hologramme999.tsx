/**
 * L'hologramme : le poste de pilotage du Nexus du site (Édition Sans Limite ∞ + Remise à 0 Hz en 1 clic).
 *
 * L'interrupteur ouvre le vrai Nexus (le fond plein écran, le portail, les couleurs de nuit sur tout le site,
 * studio compris), et l'intensité réglée ici pilote ce fond partout sans aucun plafond (au-delà de 99 999 %
 * jusqu'à l'infini). Un bouton d'urgence bien mis en évidence permet de remettre instantanément le compteur
 * de Hz et la fusion à 0 en un clic.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SPECIALITES, type OffreAnalysee, type Specialite } from '../../../shared/types';
import { casseTitre } from '../../../shared/texte-fr';
import { playHologramPulseSound } from '../utils/sound';
import {
  ENCRES,
  TEINTE_DEFAUT,
  appliquerFusion,
  ecouterNexus,
  ecrireFusion,
  encresNexus,
  lireFusion,
  nomFusion,
  reinitialiserFusionZero,
  type TeinteNexus,
} from '../nexus';
import { InterrupteurMode } from './Modes';
import { BoutonTeinte } from './BoutonTeinte';
import { dprScene, enDefilement, pasScene } from '../utils/sobriete';

interface CubeOffre {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  rot: number; vRot: number; hue: number; taille: number; neuve: boolean;
  offre: OffreAnalysee | null;
  sx: number; sy: number; ss: number;
}
interface VortexRay { angle: number; speed: number; radiusInner: number; radiusOuter: number; twist: number; alpha: number; n: number; width: number }

const TEINTE: Record<Specialite | 'hors', number> = { cut_out_2d: 32, layout_posing: 215, video_mapping: 258, hors: 186 };
const ENCRES_GLACE = ENCRES.bleu;
const NOM_SPE: Record<Specialite, string> = { cut_out_2d: 'Cut-out 2D', layout_posing: 'Layout et posing', video_mapping: 'Vidéo mapping' };
const propre = (s: string) => s.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '').trim();
const DEUX_JOURS = 2 * 24 * 3600 * 1000;

export function Hologramme999({
  offres, ice = false, selected, onSelect, nexus = false, onNexus, onPlaneteKami, onPosesCles, teinte = TEINTE_DEFAUT, onTeinte,
}: {
  offres: OffreAnalysee[];
  ice?: boolean;
  selected?: Specialite;
  onSelect: (s: Specialite) => void;
  nexus?: boolean;
  onNexus?: (ouvert: boolean) => void;
  onPlaneteKami?: () => void;
  onPosesCles?: () => void;
  teinte?: TeinteNexus;
  onTeinte?: (t: TeinteNexus) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const actif = nexus;

  // ── Intensité du Nexus SANS PLAFOND (0 % → ∞ %) ──
  const fusionRef = useRef(lireFusion());
  const [fusion, setFusion] = useState(fusionRef.current);
  const holdRef = useRef<{ dir: 1 | -1; rafId: number; debut: number; depart: number } | null>(null);
  const lastSyncRef = useRef(0);
  const [holding, setHolding] = useState<1 | -1 | 0>(0);

  useEffect(() => {
    appliquerFusion(fusionRef.current);
    return ecouterNexus(() => {
      const f = lireFusion();
      fusionRef.current = f;
      setFusion(f);
    });
  }, []);

  const startHold = useCallback((dir: 1 | -1) => {
    if (holdRef.current) cancelAnimationFrame(holdRef.current.rafId);
    setHolding(dir);
    const startMs = performance.now();
    let lastMs = startMs;
    const tick = (now: number) => {
      const elapsed = (now - startMs) / 1000;
      const dt = Math.min(0.05, (now - lastMs) / 1000);
      lastMs = now;
      // Accélération exponentielle SANS AUCUNE LIMITE SUPÉRIEURE (peut dépasser 99 999 %, millions, milliards, ∞)
      const delta = 38 * Math.exp(0.76 * elapsed) * dt * dir;
      fusionRef.current = Math.max(0, fusionRef.current + delta);
      ecrireFusion(fusionRef.current, false);
      if (now - lastSyncRef.current > 65) {
        setFusion(fusionRef.current);
        lastSyncRef.current = now;
      }
      const h = holdRef.current;
      if (h) h.rafId = requestAnimationFrame(tick);
    };
    holdRef.current = { dir, rafId: requestAnimationFrame(tick), debut: startMs, depart: fusionRef.current };
    playHologramPulseSound(Math.min(12000, fusionRef.current));
  }, []);

  const stopHold = useCallback(() => {
    const h = holdRef.current;
    if (!h) return;
    cancelAnimationFrame(h.rafId);
    holdRef.current = null;
    if (performance.now() - h.debut < 300) {
      fusionRef.current = Math.max(0, h.depart + 15 * h.dir);
    }
    setHolding(0);
    setFusion(fusionRef.current);
    ecrireFusion(fusionRef.current);
  }, []);

  const remettreAZero = useCallback(() => {
    if (holdRef.current) {
      cancelAnimationFrame(holdRef.current.rafId);
      holdRef.current = null;
    }
    setHolding(0);
    fusionRef.current = 0;
    setFusion(0);
    reinitialiserFusionZero();
    playHologramPulseSound(0);
  }, []);

  useEffect(() => () => { if (holdRef.current) cancelAnimationFrame(holdRef.current.rafId); }, []);

  const freqHz = fusion <= 0 ? 0 : actif ? Math.round(fusion * 9.99) : Math.round(fusion * 4.96);
  const freqLabel = !Number.isFinite(freqHz) ? '∞ Hz' : `${freqHz.toLocaleString('fr-FR')}\u00a0Hz`;
  const fusionPctLabel = !Number.isFinite(fusion) ? '∞' : Math.round(fusion).toLocaleString('fr-FR');

  // ── Ce que l'hologramme lit vraiment ──
  const [survol, setSurvol] = useState<OffreAnalysee | null>(null);
  const offresRef = useRef(offres);
  offresRef.current = offres;
  const categories = useMemo(() => SPECIALITES.map(id => ({ id, label: NOM_SPE[id], offres: offres.filter(o => o.analyse.specialites.includes(id)) })), [offres]);
  const [expandedSpec, setExpandedSpec] = useState<Specialite | null>(null);
  const nbContacts = offres.filter(o => o.contacts.length > 0).length;
  const nbCles = offres.filter(o => o.analyse.poseCle).length;
  const nbNeuves = offres.filter(o => Date.now() - Date.parse(o.dateCollecte) < DEUX_JOURS).length;

  const basculerNexus = () => {
    playHologramPulseSound(actif ? 50 : Math.min(12000, fusionRef.current));
    onNexus?.(!actif);
  };

  // ── Canvas holographique ──
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let raf = 0, W = 0, H = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, px: -1, py: -1 };
    const resize = () => {
      const parent = cv.parentElement;
      const dpr = dprScene(2);
      W = Math.max(280, Math.round(parent?.clientWidth || 500));
      H = Math.max(240, Math.round(parent?.clientHeight || 286));
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (cv.parentElement) ro.observe(cv.parentElement);

    const RAY_COUNT = 110;
    const rays: VortexRay[] = Array.from({ length: RAY_COUNT }, (_, i) => ({
      angle: (i / RAY_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.08,
      speed: (0.25 + Math.random() * 0.65) * (i % 2 === 0 ? 1 : -0.8),
      radiusInner: 6 + Math.random() * 28, radiusOuter: 95 + Math.random() * 145,
      twist: (0.35 + Math.random() * 0.75) * (i % 3 === 0 ? -1 : 1),
      alpha: 0.25 + Math.random() * 0.65,
      n: i,
      width: 0.7 + Math.random() * 1.4,
    }));
    const reelles = offresRef.current.slice(0, 36);
    const cubes: CubeOffre[] = Array.from({ length: Math.max(18, reelles.length) }, (_, i) => {
      const o = reelles[i] ?? null;
      return {
        x: (Math.random() - 0.5) * 2.2, y: (Math.random() - 0.5) * 1.5, z: 0.25 + Math.random() * 1.7,
        vx: (Math.random() - 0.5) * 0.004, vy: (Math.random() - 0.5) * 0.004, vz: -0.004 - Math.random() * 0.006,
        rot: Math.random() * Math.PI * 2, vRot: (Math.random() - 0.5) * 0.03,
        hue: o ? TEINTE[o.analyse.specialitePrincipale ?? 'hors'] : 186,
        taille: o ? 5 + o.analyse.score / 9 : 4 + (i % 5) * 1.6,
        neuve: o ? Date.now() - Date.parse(o.dateCollecte) < DEUX_JOURS : false,
        offre: o, sx: -999, sy: -999, ss: 0,
      };
    });
    const clickPulses: { x: number; y: number; born: number }[] = [];
    let survolCube: CubeOffre | null = null;
    const cubeSous = (x: number, y: number): CubeOffre | null => {
      let meilleur: CubeOffre | null = null, d = Infinity;
      for (const c of cubes) {
        if (!c.offre) continue;
        const dd = Math.hypot(c.sx - x, c.sy - y);
        if (dd < Math.max(16, c.ss * 0.9) && dd < d) { d = dd; meilleur = c; }
      }
      return meilleur;
    };
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      pointer.tx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      pointer.ty = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      pointer.px = e.clientX - r.left; pointer.py = e.clientY - r.top;
      const c = cubeSous(pointer.px, pointer.py);
      if (c !== survolCube) { survolCube = c; setSurvol(c?.offre ?? null); cv.style.cursor = c ? 'pointer' : 'crosshair'; }
    };
    const onLeave = () => { pointer.tx = 0; pointer.ty = 0; pointer.px = -1; survolCube = null; setSurvol(null); };
    const onClick = (e: MouseEvent) => {
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const c = cubeSous(x, y);
      if (c?.offre) {
        const tactile = (e as PointerEvent).pointerType === 'touch' || (e as PointerEvent).pointerType === 'pen';
        if (!tactile || survolCube === c) { location.hash = `offre/${c.offre.id}`; return; }
        survolCube = c; setSurvol(c.offre); return;
      }
      const dist = Math.hypot(x / r.width - 0.5, y / r.height - 0.5);
      const boost = Math.max(5, Math.round(25 * (1 - dist * 1.4) * Math.max(1, fusionRef.current * 0.04)));
      fusionRef.current = Math.max(0, fusionRef.current + boost);
      ecrireFusion(fusionRef.current);
      setFusion(fusionRef.current);
      clickPulses.push({ x, y, born: t });
      playHologramPulseSound(Math.min(12000, fusionRef.current));
    };
    cv.addEventListener('pointermove', onMove, { passive: true });
    cv.addEventListener('pointerleave', onLeave, { passive: true });
    cv.addEventListener('click', onClick as EventListener);

    let t = 0;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let derniereImage = 0;
    const render = (maintenantMs: number = performance.now()) => {
      // Sobriété : 30 images par seconde au plus sur téléphone ; image gardée pendant le défilement.
      if (maintenantMs - derniereImage < pasScene(60) || (derniereImage > 0 && enDefilement(maintenantMs))) { raf = requestAnimationFrame(render); return; }
      derniereImage = maintenantMs;
      const curFusion = fusionRef.current;
      const chaos = Math.min(1, Math.max(0, (curFusion - 100) / 899));
      const overdrive = curFusion > 1000 ? Math.log10(curFusion / 1000) : 0;
      const E = encresNexus();
      const K = ice ? 1 : E.derive;
      const rawSpeed = curFusion <= 0 ? 0.02 : (actif ? 1.15 : 0.45) * (0.7 + (curFusion / 100) * 0.9);
      // Sans limite : plus la fusion grimpe vers des millions/milliards, plus le vortex s'emballe !
      const speedFactor = curFusion <= 100 ? rawSpeed : 12 + overdrive * 18;
      t += (reduceMotion ? 0 : 0.018) * speedFactor;
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      ctx.clearRect(0, 0, W, H);

      const shakeX = overdrive > 0.2 && !reduceMotion ? (Math.random() - 0.5) * overdrive * 10 : 0;
      const shakeY = overdrive > 0.2 && !reduceMotion ? (Math.random() - 0.5) * overdrive * 10 : 0;

      const bg = ctx.createRadialGradient(W * 0.5 + pointer.x * 18, H * 0.48 + pointer.y * 14, 4, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      const a = actif ? 0.55 : 0.97;
      if (ice) { bg.addColorStop(0, `rgba(8, 52, 86, ${a})`); bg.addColorStop(0.45, `rgba(4, 22, 44, ${a})`); bg.addColorStop(1, `rgba(2, 8, 18, ${a})`); }
      else { bg.addColorStop(0, `rgba(${E.holoFond[0]}, ${a * 0.95})`); bg.addColorStop(0.45, `rgba(${E.holoFond[1]}, ${a})`); bg.addColorStop(1, `rgba(${E.holoFond[2]}, ${a})`); }
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      const cx = W * 0.5 + pointer.x * 22 + shakeX;
      const cy = H * 0.48 + pointer.y * 16 + shakeY;
      const fusionScale = curFusion <= 0 ? 0.45 : Math.min(4.5, 0.82 + (Math.min(curFusion, 450) / 100) * 0.42 + overdrive * 0.55);
      // 1. Halo
      const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 135 * fusionScale);
      const encre = ice ? '0,255,225' : E.holo;
      coreGlow.addColorStop(0, `rgba(${(ice ? ENCRES_GLACE : E).holoCoeur(chaos)},${curFusion <= 0 ? 0.2 : actif ? 0.94 : 0.45})`);
      coreGlow.addColorStop(0.18, chaos > 0.5 ? `rgba(${(ice ? ENCRES_GLACE : E).holoChaud(chaos)},${actif ? 0.85 : 0.28})` : `rgba(${encre},${actif ? 0.65 : 0.28})`);
      coreGlow.addColorStop(0.52, `rgba(${ice ? '14,165,233' : E.holoLueur}, ${actif ? 0.26 + chaos * 0.45 : 0.1})`);
      coreGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = coreGlow; ctx.beginPath(); ctx.arc(cx, cy, 135 * fusionScale, 0, Math.PI * 2); ctx.fill();

      // 2. Faisceaux
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const r of rays) {
        const a0 = r.angle + t * r.speed, a1 = a0 + r.twist * (actif ? 1.15 + overdrive * 0.6 : 0.55);
        const rIn = r.radiusInner * (0.7 + 0.3 * Math.sin(t * 1.8 + r.angle)), rOut = r.radiusOuter * fusionScale;
        const x0 = cx + Math.cos(a0) * rIn, y0 = cy + Math.sin(a0) * rIn * 0.86;
        const x1 = cx + Math.cos(a1) * rOut, y1 = cy + Math.sin(a1) * rOut * 0.86;
        const aMid = (a0 + a1) * 0.5 + 0.28, rMid = (rIn + rOut) * 0.48;
        const base = ice ? (r.n % 3 === 0 ? 192 : 182) : E.holoRayons[r.n % 4 === 0 ? 0 : 1];
        const hue = Math.round(base + (chaos + overdrive * 0.5) * (Math.sin(t * 1.8 + r.angle * 2) * 60 + 80) * K) % 360;
        const al = curFusion <= 0 ? 0.08 : Math.min(1, r.alpha * (actif ? 0.88 : 0.38) * (1 + chaos + overdrive * 0.4));
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, `hsla(${hue}, 100%, ${Math.round(92 + chaos * 8)}%, ${al})`);
        g.addColorStop(0.45, `hsla(${hue}, 100%, ${Math.round(62 + chaos * 30)}%, ${al * 0.78})`);
        g.addColorStop(1, 'transparent');
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx + Math.cos(aMid) * rMid, cy + Math.sin(aMid) * rMid * 0.86, x1, y1);
        ctx.strokeStyle = g; ctx.lineWidth = r.width * (curFusion >= 96 ? 1.25 : 1) * (1 + chaos * 1.5 + overdrive * 0.8); ctx.stroke();
      }
      if (chaos > 0.05 && !reduceMotion) {
        const glitchBars = Math.floor(chaos * 6 + overdrive * 8);
        for (let gb = 0; gb < glitchBars; gb++) {
          if (Math.random() < 0.22 * chaos + overdrive * 0.1) {
            ctx.fillStyle = `rgba(${(ice ? ENCRES_GLACE : E).holoParasite(chaos)},${Math.min(0.65, 0.08 + chaos * 0.18 + overdrive * 0.08)})`;
            ctx.fillRect(0, Math.random() * H, W, 1 + Math.random() * Math.max(1, 12 * (chaos + overdrive * 0.5)));
          }
        }
      }
      // 3. Anneaux de résonance
      const ringCount = curFusion <= 0 ? 1 : Math.min(32, (curFusion >= 1999 ? 16 : curFusion >= 999 ? 12 : curFusion >= 500 ? 9 : curFusion >= 200 ? 7 : curFusion >= 96 ? 5 : 3) + Math.floor(overdrive * 4));
      for (let k = 1; k <= ringCount; k++) {
        const rr = (26 + k * 24) * fusionScale + Math.sin(t * 2.4 - k) * 4;
        ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * 0.84, t * 0.25 * (k % 2 === 0 ? 1 : -1), 0, Math.PI * 2);
        const anneau = ice ? 182 : E.holoAnneau;
        const ringHue = chaos > 0.2 ? Math.round(anneau + (chaos + overdrive) * k * 18 * K) % 360 : anneau;
        ctx.strokeStyle = `hsla(${ringHue}, 100%, ${Math.round(72 + chaos * 28)}%, ${Math.min(1, (0.36 / k) * (actif ? 1 + chaos + overdrive * 0.5 : 0.4))})`;
        ctx.lineWidth = 1.1 + chaos * k * 0.4; ctx.setLineDash(k % 2 === 0 ? [6, 10] : []); ctx.stroke();
      }
      ctx.setLineDash([]);
      // 4. Les annonces en orbite
      for (const c of cubes) {
        if (!reduceMotion && curFusion > 0) { c.x += c.vx * speedFactor; c.y += c.vy * speedFactor; c.z += c.vz * speedFactor; c.rot += c.vRot * speedFactor; }
        if (c.z <= 0.18) { c.z = 1.95; c.x = (Math.random() - 0.5) * 2.1; c.y = (Math.random() - 0.5) * 1.4; }
        const scale = 1 / c.z;
        const sx = cx + c.x * W * 0.36 * scale, sy = cy + c.y * H * 0.36 * scale;
        const lu = c === survolCube;
        const sz = Math.min(26, c.taille * scale * 0.85) * (lu ? 1.5 : 1);
        c.sx = sx; c.sy = sy; c.ss = sz;
        const alpha = Math.min(0.95, (1 - c.z / 2.1) * (actif ? 1.1 : 0.6)) * (c.offre ? 1 : 0.55);
        const hue = c.neuve ? 330 : c.offre ? c.hue : ice ? 186 : E.holoAnneau;
        ctx.save();
        ctx.translate(sx, sy); ctx.rotate(c.rot);
        ctx.fillStyle = `hsla(${hue}, ${c.offre ? 90 : 100}%, ${c.offre ? 66 : 70}%, ${alpha * 0.75})`;
        ctx.strokeStyle = lu ? '#ffffff' : `hsla(${hue}, 100%, 88%, ${Math.min(1, alpha + 0.1)})`;
        ctx.lineWidth = lu ? 2.4 : 1.1;
        ctx.shadowColor = c.neuve ? '#ff8cc6' : `hsl(${hue}, 100%, 70%)`;
        ctx.shadowBlur = lu ? 28 : c.neuve ? 18 + 8 * Math.sin(t * 3) : 10;
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz); ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
        ctx.restore();
        if (lu) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.setLineDash([3, 4]);
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(sx, sy); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
      // 5. Impulsions de toucher
      for (let p = clickPulses.length - 1; p >= 0; p--) {
        const pulse = clickPulses[p];
        if (!pulse) continue;
        const el = t - pulse.born;
        if (el > 1.8) { clickPulses.splice(p, 1); continue; }
        const pa = Math.max(0, 1 - el / 1.8);
        ctx.beginPath(); ctx.arc(pulse.x, pulse.y, el * 55 + 5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${encre}, ${pa * 0.9})`; ctx.lineWidth = 2.5 * pa; ctx.stroke();
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('click', onClick as EventListener);
    };
  }, [actif, ice, offres]);

  const fusionClass = fusion >= 4999 ? 'holo-transcendance' : fusion >= 1999 ? 'holo-eternite' : fusion >= 999 ? 'holo-singularity' : fusion >= 500 ? 'holo-breach' : fusion >= 200 ? 'holo-critical' : '';

  return (
    <div className="holo-cadre">
      <a className="text-link" href="#soulseed">Observer l’activité du Nexus ↗</a>
      <div className={`hologram-999-stage ${actif ? 'is-active est-nexus' : 'is-standby'} ${ice ? 'is-ice' : ''}`}>
        <div className="holo-principal">
          <canvas ref={canvasRef} aria-hidden="true" />
          <div className="holo-telemetry" aria-live="polite">
            <div><span>Nexus du site</span> <strong>{actif ? 'ouvert' : 'en veille'}</strong></div>
            <div><span>Fusion artistique</span> <strong className={fusionClass}>{nomFusion(fusion)}, {fusionPctLabel}{'\u00a0'}%</strong></div>
            <div><span>Fréquence du décor</span> <strong>{freqLabel}</strong></div>
            <div><span>En orbite</span> <strong>{offres.length} annonce{offres.length > 1 ? 's' : ''}</strong></div>
          </div>
          {survol ? (
            <a className="holo-lecture" href={`#offre/${survol.id}`}>
              <strong>{propre(survol.entreprise)}</strong>
              <span>{casseTitre(propre(survol.titre))}</span>
              <b>{survol.analyse.score}{'\u00a0'}%{survol.analyse.poseCle ? ', pose clé' : ''}</b>
            </a>
          ) : null}
          {!actif && (
            <div className="holo-veille">
              <p>Le Nexus est en veille<small>L’ouvrir allume le vrai Nexus sur tout le site.</small></p>
              {onNexus ? <button type="button" className="holo-ouvrir" onClick={basculerNexus}>Ouvrir le Nexus</button> : null}
            </div>
          )}
          <div className="holo-controls-bar" role="group" aria-label="Pilotage du Nexus">
            {onNexus ? <InterrupteurMode titre="Nexus du site" variante="holo" compact etat={actif} onChange={basculerNexus} /> : null}
            <div className="holo-fusion-ligne">
              <button type="button" className={`holo-action-btn holo-hold-minus ${holding === -1 ? 'is-holding' : ''}`}
                onPointerDown={() => startHold(-1)} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fusionRef.current = Math.max(0, fusionRef.current - 10); ecrireFusion(fusionRef.current); setFusion(fusionRef.current); } }}
                aria-label="Baisser l’intensité du Nexus">− Intensité</button>
              <span className={`holo-fusion-badge ${fusionClass}`}>
                {fusionPctLabel}{'\u00a0'}%
                {holding !== 0 && <span className="holo-fusion-arrow" aria-hidden="true">{holding === 1 ? ' ▲' : ' ▼'}</span>}
              </span>
              <button type="button" className={`holo-action-btn holo-hold-plus ${holding === 1 ? 'is-holding' : ''}`}
                onPointerDown={() => startHold(1)} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fusionRef.current += 25; ecrireFusion(fusionRef.current); setFusion(fusionRef.current); } }}
                aria-label="Monter l’intensité du Nexus sans limite">Intensité + ∞</button>
              <button
                type="button"
                className="holo-action-btn holo-reset-zero"
                onClick={remettreAZero}
                aria-label="Remettre le compteur de Hz et l’intensité à 0 en un clic"
                title="Coupe immédiatement la surcharge et remet le compteur à 0 Hz"
              >
                ⟲ Remettre à 0 Hz
              </button>
            </div>
            {onTeinte ? (
              <div className="holo-teinte">
                <BoutonTeinte teinte={teinte} onTeinte={onTeinte} variante="holo" />
              </div>
            ) : null}
          </div>
        </div>

        <aside className="holo-planete holo-console" aria-label="Console du Nexus">
          <p className="holo-console-titre">Aller vers</p>
          <ul className="holo-destinations">
            <li><a href="#offres"><span>Toutes les offres</span><b>{offres.length}</b></a></li>
            {onPosesCles ? <li><a href="#offres" onClick={onPosesCles}><span>Poses clés</span><b>{nbCles}</b></a></li> : null}
            <li><a href="#contacts"><span>Contacts publiés</span><b>{nbContacts}</b></a></li>
            <li><a href="#profil"><span>Profil et CV</span></a></li>
            <li><a href="#sources"><span>Sources de la veille</span></a></li>
            {onPlaneteKami ? <li><button type="button" onClick={onPlaneteKami}><span>Planète Kami</span>{nbNeuves ? <b>{nbNeuves} nouvelle{nbNeuves > 1 ? 's' : ''}</b> : null}</button></li> : null}
            <li><a href="constellation.html"><span>Kami Studio</span></a></li>
            <li><a href="#chambre"><span>Ma chambre</span></a></li>
          </ul>
          <p className="holo-console-titre">Spécialités en orbite</p>
          <ul className="holo-disciplines">
            {categories.map((c, i) => (
              <li key={c.id} className={`${selected === c.id ? 'est-actif' : ''}${expandedSpec === c.id ? ' est-ouvert' : ''}`}>
                <button type="button" aria-pressed={selected === c.id} aria-expanded={expandedSpec === c.id} onClick={() => { setExpandedSpec(p => (p === c.id ? null : c.id)); onSelect(c.id); }}>
                  <i style={{ background: ['#d6ae84', '#8db4f0', '#9c85ff'][i] }} />
                  <span>{c.label}</span>
                  <b>{c.offres.length}</b>
                </button>
                {expandedSpec === c.id && c.offres.length > 0 && (
                  <ul className="holo-offres">
                    {c.offres.slice(0, 4).map(o => (
                      <li key={o.id}><a href={`#offre/${o.id}`}><strong>{propre(o.entreprise)}</strong><small>{casseTitre(propre(o.titre))}</small></a></li>
                    ))}
                    {c.offres.length > 4 && <li className="holo-offres-plus"><a href="#offres">{c.offres.length - 4} autres annonces</a></li>}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
