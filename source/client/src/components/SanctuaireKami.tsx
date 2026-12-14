import { useEffect, useMemo, useRef, useState } from 'react';
import './planete-kami.css';
import { cadenceToile } from '../utils/cadence-toile';
import { dprScene } from '../utils/sobriete';
import { LIBELLE_CONTRAT, LIBELLE_SPECIALITE, type OffreAnalysee, type Specialite } from '../../../shared/types';
import { casseTitre } from '../../../shared/texte-fr';
import { playPlaneteBulleSound } from '../utils/sound';
import { arreterVoixKamiSi, parlerVoixKami, jouerCarillonKawaii } from '../utils/voix-kami';

const TAU = Math.PI * 2;
const propre = (t: string) => t.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '');

interface Props {
  offres: OffreAnalysee[];
  depuisVisite: string | null;
}

interface PetalBurst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
}

/**
 * Scène interactive dédiée de la 4e Dimension « Sanctuaire Sakura · Éden de Kami » :
 * L'Arbre des Souhaits & des Offres (Sanctuaire Kami).
 * Autour d'un cerisier sacré centenaire posé sur une île moussue au-dessus d'un bassin de carpes Koï,
 * chaque annonce vérifiée est une lanterne Tanzaku suspendue qui danse dans la brise.
 */
export default function SanctuaireKami({ offres }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [filtreSpec, setFiltreSpec] = useState<Specialite | 'pose_cle' | 'tout'>('tout');
  const [courant, setCourant] = useState(0);
  const [hanamiCount, setHanamiCount] = useState(0);
  const [ouvert, setOuvert] = useState(false);
  const [parole, setParole] = useState(
    'Touche une lanterne pour lire sa fiche ou la fleur centrale pour voir le meilleur score.',
  );

  const liste = useMemo(() => {
    const reelles = offres.filter((o) => o.origine !== 'exemple');
    if (filtreSpec === 'pose_cle') return reelles.filter((o) => o.analyse.poseCle);
    if (filtreSpec !== 'tout') return reelles.filter((o) => o.analyse.specialites.includes(filtreSpec));
    return reelles;
  }, [offres, filtreSpec]);

  const listeRef = useRef(liste);
  listeRef.current = liste;

  const apiRef = useRef<{
    aller: (delta: number) => void;
    meilleure: () => void;
    declencherHanami: () => void;
  } | null>(null);

  useEffect(() => {
    setCourant(0);
  }, [filtreSpec]);
  // Quitter le sanctuaire (autre scène ou autre dimension) fait taire sa présentation.
  useEffect(() => () => arreterVoixKamiSi('eden-bienvenue'), []);

  useEffect(() => {
    const el = containerRef.current;
    const cv = canvasRef.current;
    if (!el || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let dpr = dprScene(2);

    const mesurer = () => {
      const w = Math.min(el.clientWidth || 600, 2400);
      const h = Math.min(el.clientHeight || 420, 1600);
      const d = dprScene(2);
      // Ne rien refaire si la taille n'a pas changé (évite de vider la toile pour rien).
      if (w === W && h === H && d === dpr && cv.width > 0) return;
      W = w;
      H = h;
      dpr = d;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);

    let pos = 0;
    let cible = 0;
    let vel = 0;
    let glisse = false;
    let x0 = 0;
    let pos0 = 0;
    let bouge = false;
    let pointeur: { x: number; y: number } | null = null;
    let survol = -1;

    let joie = 0.6;
    const bursts: PetalBurst[] = [];
    let cibles: Array<{ k: number; x0: number; x1: number; y0: number; y1: number; prof: number }> = [];

    const spawnHanami = (cx = W * 0.5, cy = H * 0.36, count = 36) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + (Math.random() - 0.5) * 0.3;
        const sp = 1.6 + Math.random() * 4.4;
        bursts.push({
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 30,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 1.2,
          size: 5 + Math.random() * 6,
          rot: Math.random() * TAU,
          vRot: (Math.random() - 0.5) * 0.08,
          alpha: 0.95,
        });
      }
      joie = 1.5;
    };

    const meilleure = () => {
      const fiches=listeRef.current;
      if(!fiches.length){setParole('Aucune lanterne dans cette sélection.');return}
      const i=fiches.reduce((best,f,k)=>f.analyse.score>fiches[best]!.analyse.score?k:best,0);
      vel=0;pos=cible=i;setCourant(i);
      const f=fiches[i]!;
      setParole(f.entreprise+' · '+f.titre+' · '+f.analyse.score+' % de correspondance dans cette sélection.');
      spawnHanami(W*.5,H*.36,30);
      jouerCarillonKawaii(4);
    };
    apiRef.current = {
      meilleure,
      aller: (delta: number) => {
        cible = Math.round(cible) + delta;
        playPlaneteBulleSound();
        joie = Math.max(joie, 0.7);
      },
      declencherHanami: () => {
        spawnHanami(W * 0.5, H * 0.34, 48);
        jouerCarillonKawaii(6);
      },
    };

    const surDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('button, a, .sanctuaire-carte, .sanctuaire-filtres, .sanctuaire-legende')) {
        return;
      }
      glisse = true;
      bouge = false;
      x0 = e.clientX;
      pos0 = pos;
      vel = 0;
    };

    const surMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointeur = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (!glisse) {
        const hit = [...cibles]
          .sort((a, b) => b.prof - a.prof)
          .find((c) => pointeur && pointeur.x >= c.x0 && pointeur.x <= c.x1 && pointeur.y >= c.y0 && pointeur.y <= c.y1);
        survol = hit ? hit.k : -1;
        return;
      }
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 6) bouge = true;
      if (bouge) {
        pos = pos0 - dx / 95;
        cible = pos;
      }
    };

    const surUp = (e: PointerEvent) => {
      if (!glisse) return;
      glisse = false;
      cible = Math.round(pos);
      if (!bouge && pointeur) {
        const hit = [...cibles]
          .sort((a, b) => b.prof - a.prof)
          .find((c) => pointeur && pointeur.x >= c.x0 && pointeur.x <= c.x1 && pointeur.y >= c.y0 && pointeur.y <= c.y1);
        if (hit) {
          const N = Math.max(1, listeRef.current.length);
          const idx = ((hit.k % N) + N) % N;
          if (hit.k === Math.round(pos)) {
            const offre = listeRef.current[idx];
            if (offre) {
              playPlaneteBulleSound(true);
              location.hash = `#offre/${offre.id}`;
            }
          } else {
            cible = hit.k;
            playPlaneteBulleSound();
          }
          return;
        }
        // Le cœur de la fleur rejoint la meilleure offre du filtre en cours.
        if (Math.hypot(pointeur.x - W * 0.5, pointeur.y - H * 0.36) < 95) {
          meilleure();
        }
      }
    };

    el.addEventListener('pointerdown', surDown);
    window.addEventListener('pointermove', surMove);
    window.addEventListener('pointerup', surUp);

    let raf = 0;
    let t0 = performance.now();
    let iPrec = -1;

    const reveil = () => {
      t0 = performance.now();
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const cadence = cadenceToile(cv, 30, reveil);

    const draw = (now: number) => {
      raf = 0;
      const etape = cadence.passe(now);
      if (etape === 'dormir') return;
      raf = requestAnimationFrame(draw);
      if (etape === 'attendre') return;
      const dt = Math.min(0.05, (now - t0) / 1000);
      t0 = now;
      const t = now / 1000;

      if (!glisse) {
        const a = 24 * (cible - pos) - 2 * Math.sqrt(24) * vel;
        vel += a * dt;
        pos += vel * dt;
      }

      const N = listeRef.current.length;
      const iFront = N > 0 ? ((Math.round(pos) % N) + N) % N : 0;
      if (iFront !== iPrec) {
        iPrec = iFront;
        setCourant(iFront);
      }

      joie = Math.max(0, joie - dt * 0.6);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const cx = W * 0.5;
      const cy = H * 0.36;
      const R = Math.min(W * 0.22, H * 0.24, 96);

      // 1. Fond du Sanctuaire (Clairière dorée, brume d'émeraude et bassin miroir)
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#102b2a');
      bg.addColorStop(0.42, '#224c45');
      bg.addColorStop(0.75, '#6e4259');
      bg.addColorStop(1, '#163836');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Halo solaire sacré derrière le Grand Cerisier
      const sunHalo = ctx.createRadialGradient(cx, cy - R * 0.2, 8, cx, cy, R * 2.9);
      sunHalo.addColorStop(0, 'rgba(255, 247, 209, 0.72)');
      sunHalo.addColorStop(0.38, 'rgba(251, 191, 36, 0.28)');
      sunHalo.addColorStop(0.7, 'rgba(244, 114, 182, 0.16)');
      sunHalo.addColorStop(1, 'transparent');
      ctx.fillStyle = sunHalo;
      ctx.fillRect(0, 0, W, H);

      // Bassin miroir au pied de l'île-sanctuaire
      const pondY = H * 0.62;
      const pondGrad = ctx.createLinearGradient(0, pondY, 0, H);
      pondGrad.addColorStop(0, 'rgba(30, 82, 74, 0.72)');
      pondGrad.addColorStop(1, 'rgba(8, 28, 28, 0.94)');
      ctx.fillStyle = pondGrad;
      ctx.fillRect(0, pondY, W, H - pondY);

      // Ondes dorées autour de l'île
      for (let i = 0; i < 3; i++) {
        const rr = R * (1.35 + i * 0.35 + ((t * 0.25 + i * 0.33) % 0.35));
        ctx.strokeStyle = `rgba(254, 240, 138, ${0.26 - i * 0.07})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + R * 0.96, rr, rr * 0.26, 0, 0, TAU);
        ctx.stroke();
      }

      // 2. Île Moussue & Racines du Grand Cerisier Sacré
      ctx.save();
      ctx.fillStyle = '#1f543e';
      ctx.beginPath();
      ctx.ellipse(cx, cy + R * 0.9, R * 1.28, R * 0.32, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#34825a';
      ctx.beginPath();
      ctx.ellipse(cx, cy + R * 0.84, R * 1.18, R * 0.25, 0, 0, TAU);
      ctx.fill();

      // Tronc noueux et branches du Cerisier Sacré
      ctx.strokeStyle = '#4c2b36';
      ctx.lineCap = 'round';
      ctx.lineWidth = R * 0.28;
      ctx.beginPath();
      ctx.moveTo(cx, cy + R * 0.84);
      ctx.quadraticCurveTo(cx - R * 0.08, cy + R * 0.25, cx, cy - R * 0.35);
      ctx.stroke();

      ctx.lineWidth = R * 0.14;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + sx * R * 0.55, cy - R * 0.45, cx + sx * R * 1.05, cy - R * 0.35);
        ctx.stroke();
      }

      // Couronne nuageuse de fleurs de cerisier (Sakura)
      const sakuraClouds: Array<[number, number, number, string]> = [
        [0, -0.78, 0.72, '#ffd1e6'],
        [-0.72, -0.52, 0.58, '#ffb6d5'],
        [0.72, -0.52, 0.58, '#ffb6d5'],
        [-1.08, -0.26, 0.44, '#ffe4f0'],
        [1.08, -0.26, 0.44, '#ffe4f0'],
        [0, -0.42, 0.64, '#fff0f7'],
      ];
      for (const [ox, oy, rad, col] of sakuraClouds) {
        const bx = cx + ox * R + Math.sin(t * 1.4 + ox) * 3;
        const by = cy + oy * R + Math.cos(t * 1.2 + oy) * 2.5;
        const g = ctx.createRadialGradient(bx, by - rad * R * 0.2, 2, bx, by, rad * R);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, col);
        g.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, rad * R, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // 3. Calcul des Lanternes de Vœux (Tanzaku) en manège autour de l'Arbre
      const S = Math.min(8, Math.max(1, N));
      const ax = Math.min(W * 0.38, R * 1.75);
      const ay = R * 0.54;
      const cyA = cy + R * 0.22;
      const visibles: Array<{ k: number; phi: number; x: number; y: number; prof: number; s: number }> = [];

      if (N > 0) {
        const pas = TAU / S;
        const debut = pos - S / 2;
        for (let k = Math.ceil(debut); k < debut + S; k++) {
          const phi = (k - pos) * pas;
          const prof = (1 + Math.cos(phi)) / 2;
          const flotte = Math.sin(t * 1.8 + k * 1.3) * 4;
          visibles.push({
            k,
            phi,
            x: cx + ax * Math.sin(phi),
            y: cyA + ay * Math.cos(phi) + flotte,
            prof,
            s: 26 + prof * 20,
          });
        }
      }
      visibles.sort((a, b) => a.prof - b.prof);
      cibles = visibles.map((v) => ({
        k: v.k,
        prof: v.prof,
        x0: v.x - v.s * 0.85,
        x1: v.x + v.s * 0.85,
        y0: v.y - v.s * 1.1,
        y1: v.y + v.s * 1.3,
      }));

      const dessinerLanterne = (v: (typeof visibles)[number]) => {
        const idx = ((v.k % Math.max(1, N)) + Math.max(1, N)) % Math.max(1, N);
        const o = listeRef.current[idx];
        if (!o) return;
        const estDevant = Math.abs(v.k - Math.round(pos)) < 0.25;
        const estPoseCle = o.analyse.poseCle;
        const s = v.s * (v.k === survol ? 1.1 : 1);

        ctx.save();
        ctx.globalAlpha = 0.45 + 0.55 * v.prof;

        // Fil d'or suspendu aux branches
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(v.x, v.y - s * 1.15);
        ctx.lineTo(v.x, v.y - s * 0.55);
        ctx.stroke();

        // Halo lumineux de la lanterne
        const halo = ctx.createRadialGradient(v.x, v.y, 2, v.x, v.y, s * 1.5);
        if (estPoseCle) {
          halo.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
          halo.addColorStop(0.5, 'rgba(244, 114, 182, 0.38)');
        } else {
          halo.addColorStop(0, 'rgba(255, 228, 242, 0.7)');
          halo.addColorStop(0.5, 'rgba(52, 211, 153, 0.28)');
        }
        halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(v.x, v.y, s * 1.5, 0, TAU);
        ctx.fill();

        // Corps de la lanterne japonaise en papier (Chōchin + ruban Tanzaku)
        ctx.fillStyle = estPoseCle ? '#fef08a' : '#ffe4f0';
        ctx.strokeStyle = estDevant ? '#ffffff' : 'rgba(244, 114, 182, 0.65)';
        ctx.lineWidth = estDevant ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.roundRect(v.x - s * 0.46, v.y - s * 0.52, s * 0.92, s * 0.88, s * 0.28);
        ctx.fill();
        ctx.stroke();

        // Chapeau & base en bois laqué
        ctx.fillStyle = '#4a1d2e';
        ctx.fillRect(v.x - s * 0.34, v.y - s * 0.58, s * 0.68, s * 0.1);
        ctx.fillRect(v.x - s * 0.3, v.y + s * 0.34, s * 0.6, s * 0.09);

        // Ruban de souhait Tanzaku flottant sous la lanterne
        const sway = Math.sin(t * 2.4 + v.k) * 4;
        ctx.fillStyle = estPoseCle ? '#f43f5e' : '#10b981';
        ctx.beginPath();
        ctx.moveTo(v.x - 3.5, v.y + s * 0.43);
        ctx.lineTo(v.x + 3.5, v.y + s * 0.43);
        ctx.lineTo(v.x + 4.5 + sway, v.y + s * 1.05);
        ctx.lineTo(v.x - 2.5 + sway, v.y + s * 1.05);
        ctx.closePath();
        ctx.fill();

        // Score % inscrit sur la lanterne
        ctx.fillStyle = '#3b0724';
        ctx.font = `700 ${Math.round(s * 0.34)}px "Space Grotesk", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${o.analyse.score}%`, v.x, v.y - s * 0.06);

        // Nom du studio pour les lanternes de devant
        if (v.prof > 0.62) {
          const nom = propre(o.entreprise).slice(0, 18);
          ctx.font = `600 ${Math.round(10 + v.prof * 2.5)}px "Space Grotesk", sans-serif`;
          const tw = ctx.measureText(nom).width + 12;
          ctx.fillStyle = 'rgba(12, 34, 32, 0.86)';
          ctx.beginPath();
          ctx.roundRect(v.x - tw / 2, v.y + s * 1.12, tw, 18, 9);
          ctx.fill();
          ctx.fillStyle = '#fef3c7';
          ctx.fillText(nom, v.x, v.y + s * 1.12 + 9.5);
        }

        ctx.restore();
      };

      // Lanternes derrière l'Arbre
      for (const v of visibles) {
        if (Math.cos(v.phi) < 0) dessinerLanterne(v);
      }


      // La rosace appartient au cerisier. Les avatars restent dans le Nexus.
      const taille = R * (.45 + .045*joie);
      ctx.save();
      ctx.translate(cx,cy+R*.08);
      ctx.rotate(pos*.055);
      for(let rang=0;rang<2;rang++){
        ctx.rotate(Math.PI/5);
        for(let i=0;i<5;i++){
          ctx.rotate(TAU/5);
          const r=taille*(rang?.68:1);
          const rose=ctx.createLinearGradient(0,0,0,-r);
          rose.addColorStop(0,'#cd386e');
          rose.addColorStop(.65,rang?'#ffadc1':'#fb82ac');
          rose.addColorStop(1,'#ffefe2');
          ctx.fillStyle=rose;ctx.strokeStyle='#ffe0b9';ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(0,0);
          ctx.bezierCurveTo(-.67*r,-.5*r,-.38*r,-1.27*r,0,-.87*r);
          ctx.bezierCurveTo(.38*r,-1.27*r,.67*r,-.5*r,0,0);
          ctx.fill();ctx.stroke();
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-r*.64);ctx.stroke();
        }
      }
      ctx.fillStyle='#ffcb69';ctx.shadowColor='#ffe49c';ctx.shadowBlur=15;
      ctx.beginPath();ctx.arc(0,0,taille*.31,0,TAU);ctx.fill();
      ctx.restore();

      // Lanternes devant l'Arbre
      for (const v of visibles) {
        if (Math.cos(v.phi) >= 0) dessinerLanterne(v);
      }

      // 5. Pétales d'éclosion Hanami
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]!;
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.04;
        b.rot += b.vRot;
        b.alpha *= 0.978;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = `rgba(255, 192, 224, ${b.alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.size, b.size * 0.6, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        if (b.alpha < 0.04) bursts.splice(i, 1);
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      cadence.arreter();
      ro.disconnect();
      el.removeEventListener('pointerdown', surDown);
      window.removeEventListener('pointermove', surMove);
      window.removeEventListener('pointerup', surUp);
    };
  }, []);

  const offreActive = liste[courant] ?? liste[0];
  const lieu = offreActive ? [offreActive.lieu.ville, offreActive.lieu.pays].filter(Boolean).join(', ') : '';
  const contrat =
    offreActive && offreActive.contrat !== 'Inconnu' ? LIBELLE_CONTRAT[offreActive.contrat] : '';

  const choisirFiltre = (f: Specialite | 'pose_cle' | 'tout', label: string, cleVoix: Parameters<typeof parlerVoixKami>[0]) => {
    setFiltreSpec(f);
    parlerVoixKami(cleVoix, { forcer: true });
    setParole(`🌸 J’ai illuminé les lanternes « ${label} » autour du Cerisier Sacré !`);
  };

  return (
    <div
      className="kami-planete sanctuaire-kami"
      ref={containerRef}
      tabIndex={0}
      aria-label={`Sanctuaire Sakura de Kami : ${liste.length} offres suspendues en lanternes de vœux.`}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      <div className="kami-legende sanctuaire-legende">
        <strong>
          Arbre de Kami <i aria-hidden="true">桜の聖域 · Sanctuaire Sakura</i>
        </strong>
        <span>
          {liste.length} lanterne{liste.length > 1 ? 's' : ''} de vœux ·{' '}
          <b>Sous les cerisiers</b>
        </span>
      </div>

      <div className="kami-fil-actions sanctuaire-actions-haut">
        <button
          type="button"
          className="kami-fil-bouton sanctuaire-hanami-btn"
          onClick={() => {
            apiRef.current?.declencherHanami();
            setHanamiCount((c) => c + 1);
            parlerVoixKami('eden-bienvenue', { forcer: true });
            setParole(
              `Kyaa~ 🌸 Tempête de pétales Hanami n°${hanamiCount + 1} ! Que la brise d'Éden porte tes candidatures !`,
            );
          }}
        >
          🌸 Tempête de Pétales
        </button>
        <button
          type="button"
          className="kami-nouvelle"
          onClick={() => apiRef.current?.meilleure()}
        >
          Meilleur score
        </button>
      </div>

      <div className="kami-bas sanctuaire-bas">
        <div
          className={`kami-dit sanctuaire-dit${ouvert ? ' est-ouvert' : ''}`}
          onClick={() => setOuvert((o) => !o)}
          title={ouvert ? 'Réduire' : 'Lire en entier'}
        >
          <span className="kami-portrait" aria-hidden="true">
            🌸
          </span>
          <p aria-live="polite">{parole}</p>
        </div>

        <div className="sanctuaire-filtres" role="group" aria-label="Filtrer les lanternes du sanctuaire">
          <button
            type="button"
            className={filtreSpec === 'tout' ? 'is-active' : ''}
            onClick={() => choisirFiltre('tout', 'Toutes les offres', 'planete-tout')}
          >
            🌸 Tout ({offres.filter((o) => o.origine !== 'exemple').length})
          </button>
          <button
            type="button"
            className={filtreSpec === 'pose_cle' ? 'is-active' : ''}
            onClick={() => choisirFiltre('pose_cle', 'Poses clés ≥ 70 %', 'planete-profil')}
          >
            ✦ Poses clés
          </button>
          <button
            type="button"
            className={filtreSpec === 'cut_out_2d' ? 'is-active' : ''}
            onClick={() => choisirFiltre('cut_out_2d', LIBELLE_SPECIALITE.cut_out_2d, 'planete-cutout')}
          >
            ✂ Cut-Out 2D
          </button>
          <button
            type="button"
            className={filtreSpec === 'layout_posing' ? 'is-active' : ''}
            onClick={() => choisirFiltre('layout_posing', LIBELLE_SPECIALITE.layout_posing, 'planete-layout')}
          >
            ✎ Layout Posing
          </button>
          <button
            type="button"
            className={filtreSpec === 'video_mapping' ? 'is-active' : ''}
            onClick={() => choisirFiltre('video_mapping', LIBELLE_SPECIALITE.video_mapping, 'planete-mapping')}
          >
            ◈ Mapping
          </button>
        </div>

        {offreActive ? (
          <article className={`kami-carte sanctuaire-carte${offreActive.analyse.poseCle ? ' est-neuve' : ''}`}>
            <header className="kami-carte-tete">
              <button
                type="button"
                className="kami-fleche"
                onClick={() => apiRef.current?.aller(-1)}
                aria-label="Lanterne précédente"
              >
                ‹
              </button>
              <em>
                🌸 Lanterne de Vœu · <span className="kami-rang">{courant + 1} sur {liste.length}</span>
              </em>
              <button
                type="button"
                className="kami-fleche"
                onClick={() => apiRef.current?.aller(1)}
                aria-label="Lanterne suivante"
              >
                ›
              </button>
            </header>
            <a className="kami-carte-corps" href={`#offre/${offreActive.id}`}>
              <b>{propre(offreActive.entreprise)}</b>
              <span className="kami-poste">{casseTitre(propre(offreActive.titre))}</span>
              <small>
                <span className="kami-lieu">
                  {lieu || 'Lieu non précisé'}
                  {contrat ? <span className="kami-contrat">{contrat}</span> : null}
                </span>
                <span className="kami-voir">Cueillir l’offre ({offreActive.analyse.score} %)</span>
              </small>
            </a>
          </article>
        ) : null}
      </div>
    </div>
  );
}
