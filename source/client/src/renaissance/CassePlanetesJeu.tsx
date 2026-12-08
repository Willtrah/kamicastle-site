import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { dprScene } from '../utils/sobriete';

const TAU = Math.PI * 2;
const LARGEUR = 540;
const HAUTEUR = 248;
const CANON_X = 48;
const CANON_Y = 126;

interface PlaneteCible {
  id: number;
  x: number;
  y: number;
  vy: number;
  rayon: number;
  rayonNoyau: number;
  angleBouclier: number;
  vitesseBouclier: number;
  /** Segments d'écorce autour du noyau : > 0 = intact, 0 = brisé (brèche ouverte vers le centre !). */
  boucliers: number[];
  pvNoyau: number;
  pvNoyauMax: number;
  secousse: number;
  boss: boolean;
}

interface Tir {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rayon: number;
  patate: boolean;
  trace: Array<{ x: number; y: number }>;
}

interface Eclat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  taille: number;
  couleur: string;
  vie: number;
  vieMax: number;
}

interface OndeChoc {
  x: number;
  y: number;
  r: number;
  rMax: number;
  couleur: string;
  alpha: number;
}

interface TexteFlottant {
  x: number;
  y: number;
  texte: string;
  couleur: string;
  vie: number;
}

const REPLIQUES_PATATE_DARK = [
  'PLEINE PATATE DANS LE NOYAU ! … Simple réglage balistique, évidemment.',
  'Cœur stellaire pulvérisé net. Voilà ce que j’appelle une pose clé d’impact.',
  'Boum. Croûte rose ouverte, noyau éclaté. Ne me dis pas que c’était drôle.',
  'Impact direct au centre ! Même sur Redmi, la patate part à 100 %.',
] as const;

const REPLIQUES_PATATE_KAMI = [
  'Hééé ! Mon noyau stellaire tout brillant !! Tu tires beaucoup trop fort !',
  'Aïe mon ruban !! Dark Kami, arrête de viser mon centre à pleine patate !',
  'Oups, ma croûte de nuages a volé en éclats ! Bien visé quand même ✨',
] as const;

function creerVague(numero: number, prochainId: { current: number }): PlaneteCible[] {
  const cibles: PlaneteCible[] = [];
  if (numero % 3 === 0) {
    // Vague Boss : Méga-Planète Kami avec double couronne et gros noyau doré
    cibles.push({
      id: prochainId.current++,
      x: 392,
      y: 124,
      vy: 34,
      rayon: 54,
      rayonNoyau: 21,
      angleBouclier: 0.2,
      vitesseBouclier: 1.05,
      boucliers: [2, 2, 0, 2, 2, 0],
      pvNoyau: 3,
      pvNoyauMax: 3,
      secousse: 0,
      boss: true,
    });
    return cibles;
  }

  const nb = Math.min(3, 2 + Math.floor((numero - 1) / 2));
  for (let i = 0; i < nb; i++) {
    const yBase = nb === 2 ? (i === 0 ? 74 : 176) : 56 + i * 68;
    const segments = numero === 1 ? [1, 0, 1, 0] : [1, 1, 0, 1, 0];
    cibles.push({
      id: prochainId.current++,
      x: 330 + (i % 2) * 96,
      y: yBase,
      vy: (i % 2 === 0 ? 1 : -1) * (24 + numero * 4 + i * 5),
      rayon: 38,
      rayonNoyau: 15,
      angleBouclier: i * 1.1,
      vitesseBouclier: (i % 2 === 0 ? 1 : -1) * (0.85 + numero * 0.1),
      boucliers: [...segments],
      pvNoyau: 2,
      pvNoyauMax: 2,
      secousse: 0,
      boss: false,
    });
  }
  return cibles;
}

/**
 * Jeu d'arcade refondu à la racine (Acte V · Carbon) :
 * « Casse-Planètes · Pleine Patate ! »
 * On vise de vraies Planètes Kami en orbite, on fend leur écorce/bouclier rose et on tire
 * À PLEINE PATATE dans leur noyau lumineux central (recul du canon, hit-stop sakuga, onde de choc et éclats).
 */
export function CassePlanetesJeu({ onReaction }: { onReaction?: (humeur: 'clin' | 'jauge') => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enCours, setEnCours] = useState(true);
  const [score, setScore] = useState(0);
  const [noyauxCasses, setNoyauxCasses] = useState(0);
  const [vague, setVague] = useState(1);
  const [combo, setCombo] = useState(0);
  const [jaugePatate, setJaugePatate] = useState(100);
  const [replique, setReplique] = useState<{ de: 'dark' | 'kami'; texte: string }>({
    de: 'dark',
    texte: 'Vise le centre lumineux des Planètes Kami et lâche un tir À PLEINE PATATE !',
  });

  const prochainIdRef = useRef(1);
  const etatRef = useRef({
    angleCanon: 0,
    viseeX: 360,
    viseeY: 124,
    chargeMaintien: 0,
    enMaintien: false,
    recul: 0,
    hitStop: 0,
    shake: 0,
    vague: 1,
    score: 0,
    noyaux: 0,
    combo: 0,
    patateDispo: 100,
    cibles: creerVague(1, { current: 1 }),
    tirs: [] as Tir[],
    eclats: [] as Eclat[],
    ondes: [] as OndeChoc[],
    flottants: [] as TexteFlottant[],
  });

  const annoncer = useCallback((de: 'dark' | 'kami', texte: string) => {
    setReplique({ de, texte });
  }, []);

  const viserVersCiblePrioritaire = useCallback(() => {
    const st = etatRef.current;
    const prio = st.cibles[0];
    if (!prio) return;
    st.viseeX = prio.x;
    st.viseeY = prio.y;
    st.angleCanon = Math.max(-0.85, Math.min(0.85, Math.atan2(prio.y - CANON_Y, prio.x - CANON_X)));
  }, []);

  const declencherTir = useCallback(
    (pleinePatate: boolean) => {
      const st = etatRef.current;
      const angle = st.angleCanon;
      const vitesse = pleinePatate ? 780 : 590;
      const departX = CANON_X + Math.cos(angle) * 30;
      const departY = CANON_Y + Math.sin(angle) * 30;

      st.tirs.push({
        x: departX,
        y: departY,
        vx: Math.cos(angle) * vitesse,
        vy: Math.sin(angle) * vitesse,
        rayon: pleinePatate ? 10.5 : 5.2,
        patate: pleinePatate,
        trace: [],
      });
      st.recul = pleinePatate ? 15 : 5.5;
      if (pleinePatate) {
        st.shake = 5;
        st.ondes.push({
          x: departX,
          y: departY,
          r: 6,
          rMax: 34,
          couleur: '#f2d59b',
          alpha: 0.9,
        });
        onReaction?.('clin');
      }
    },
    [onReaction],
  );

  const tirerPleinePatateBouton = useCallback(() => {
    if (!enCours) setEnCours(true);
    viserVersCiblePrioritaire();
    declencherTir(true);
    etatRef.current.patateDispo = 35;
    setJaugePatate(35);
  }, [declencherTir, enCours, viserVersCiblePrioritaire]);

  const reinitialiserPartie = useCallback(() => {
    prochainIdRef.current = 10;
    const nouvelles = creerVague(1, prochainIdRef);
    etatRef.current = {
      ...etatRef.current,
      vague: 1,
      score: 0,
      noyaux: 0,
      combo: 0,
      patateDispo: 100,
      recul: 0,
      hitStop: 0,
      shake: 0,
      cibles: nouvelles,
      tirs: [],
      eclats: [],
      ondes: [],
      flottants: [],
    };
    setScore(0);
    setNoyauxCasses(0);
    setVague(1);
    setCombo(0);
    setJaugePatate(100);
    setEnCours(true);
    annoncer('dark', 'Nouvelle salve de Planètes Kami en orbite. Vise leurs noyaux à pleine patate !');
  }, [annoncer]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    if (!g) return;
    const reduit = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let raf = 0;
    let tPrec = performance.now();

    const exploser = (x: number, y: number, nb: number, couleurs: readonly string[], force = 1) => {
      const st = etatRef.current;
      for (let i = 0; i < nb; i++) {
        const a = (i / nb) * TAU + Math.random() * 0.4;
        const v = (55 + Math.random() * 145) * force;
        st.eclats.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          taille: (2.4 + Math.random() * 4.2) * force,
          couleur: couleurs[i % couleurs.length]!,
          vie: 0,
          vieMax: 0.42 + Math.random() * 0.25,
        });
      }
    };

    const dessinerPlaneteCible = (ctx: CanvasRenderingContext2D, p: PlaneteCible, temps: number) => {
      const sx = p.secousse > 0 && !reduit ? (Math.random() - 0.5) * p.secousse * 7 : 0;
      const sy = p.secousse > 0 && !reduit ? (Math.random() - 0.5) * p.secousse * 7 : 0;
      ctx.save();
      ctx.translate(p.x + sx, p.y + sy);

      // Halo externe de la Planète Kami cible
      const halo = ctx.createRadialGradient(0, 0, p.rayon * 0.55, 0, 0, p.rayon * 1.32);
      halo.addColorStop(0, 'rgba(255, 132, 198, 0.28)');
      halo.addColorStop(1, 'rgba(255, 132, 198, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, p.rayon * 1.32, 0, TAU);
      ctx.fill();

      // Corps pastel de la Planète Kami (s'entrouvre sur le noyau central !)
      const corps = ctx.createRadialGradient(-p.rayon * 0.28, -p.rayon * 0.3, 2, 0, 0, p.rayon);
      corps.addColorStop(0, '#ffeef7');
      corps.addColorStop(0.58, '#ffa3d1');
      corps.addColorStop(1, '#9f7aea');
      ctx.fillStyle = corps;
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.arc(0, 0, p.rayon * 0.86, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Segments d'écorce / bouclier planétaire en rotation autour du centre
      const nSeg = p.boucliers.length;
      const pas = TAU / nSeg;
      for (let i = 0; i < nSeg; i++) {
        const pv = p.boucliers[i]!;
        if (pv <= 0) continue;
        const a0 = p.angleBouclier + i * pas + 0.09;
        const a1 = p.angleBouclier + (i + 1) * pas - 0.09;
        ctx.beginPath();
        ctx.arc(0, 0, p.rayon, a0, a1);
        ctx.arc(0, 0, p.rayon * 0.66, a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = pv > 1 ? '#ff7ab8' : '#ffb8dc';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = pv > 1 ? '#fff5fb' : 'rgba(255,255,255,0.65)';
        ctx.stroke();
      }

      // Petit nœud kawaii au sommet de la planète cible
      ctx.save();
      ctx.translate(p.rayon * 0.52, -p.rayon * 0.68);
      ctx.rotate(0.38);
      ctx.fillStyle = '#ff4d9a';
      ctx.beginPath();
      ctx.ellipse(-6, 0, 6, 3.8, -0.25, 0, TAU);
      ctx.ellipse(6, 0, 6, 3.8, 0.25, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, TAU);
      ctx.fill();
      ctx.restore();

      // LE CENTRE / NOYAU STELLAIRE À PULVÉRISER À PLEINE PATATE !
      const pulse = 1 + Math.sin(temps * 6.5 + p.id) * 0.09;
      const rN = p.rayonNoyau * pulse;
      const noyauGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, rN * 1.35);
      noyauGrad.addColorStop(0, '#ffffff');
      noyauGrad.addColorStop(0.38, '#fde047');
      noyauGrad.addColorStop(0.75, '#fb7185');
      noyauGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = noyauGrad;
      ctx.beginPath();
      ctx.arc(0, 0, rN * 1.35, 0, TAU);
      ctx.fill();

      ctx.fillStyle = p.pvNoyau === 1 ? '#fef08a' : '#fff7ed';
      ctx.strokeStyle = p.boss ? '#38bdf8' : '#f43f5e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, rN * 0.78, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Petits yeux expressifs sur le cœur (> < quand secouée, sinon yeux brillants)
      ctx.strokeStyle = '#3b0764';
      ctx.fillStyle = '#3b0764';
      ctx.lineWidth = 1.6;
      if (p.secousse > 0.05 || p.pvNoyau < p.pvNoyauMax) {
        ctx.beginPath();
        ctx.moveTo(-6, -3);
        ctx.lineTo(-2.5, -0.5);
        ctx.lineTo(-6, 2);
        ctx.moveTo(6, -3);
        ctx.lineTo(2.5, -0.5);
        ctx.lineTo(6, 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(-4.5, -1, 1.9, 0, TAU);
        ctx.arc(4.5, -1, 1.9, 0, TAU);
        ctx.fill();
      }

      // Réticule de cible sur le noyau pour rendre l'objectif limpide dès la 1re seconde
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, rN + 4, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    };

    const boucle = (maintenant: number) => {
      raf = requestAnimationFrame(boucle);
      if (document.hidden) return;
      const dtBrut = Math.min(0.045, Math.max(0.001, (maintenant - tPrec) / 1000));
      tPrec = maintenant;
      const temps = maintenant / 1000;

      const dpr = dprScene(2);
      const wCss = cv.clientWidth || LARGEUR;
      const hCss = cv.clientHeight || HAUTEUR;
      const wPx = Math.round(wCss * dpr);
      const hPx = Math.round(hCss * dpr);
      if (cv.width !== wPx || cv.height !== hPx) {
        cv.width = wPx;
        cv.height = hPx;
      }

      const st = etatRef.current;

      // Hit-stop sakuga (45 ms figé sur impact pleine patate dans le noyau !)
      if (st.hitStop > 0) {
        st.hitStop = Math.max(0, st.hitStop - dtBrut);
      } else if (enCours) {
        if (st.enMaintien) {
          st.chargeMaintien = Math.min(1, st.chargeMaintien + dtBrut * 2.8);
        }
        if (st.patateDispo < 100) {
          const nv = Math.min(100, st.patateDispo + dtBrut * 42);
          if (Math.floor(nv / 10) !== Math.floor(st.patateDispo / 10)) setJaugePatate(Math.round(nv));
          st.patateDispo = nv;
        }
        st.recul = Math.max(0, st.recul - dtBrut * 48);
        st.shake = Math.max(0, st.shake - dtBrut * 26);

        // Déplacement orbital des Planètes Kami cibles
        for (const p of st.cibles) {
          p.y += p.vy * dtBrut;
          const marge = p.rayon + 14;
          if (p.y < marge) {
            p.y = marge;
            p.vy = Math.abs(p.vy);
          } else if (p.y > HAUTEUR - marge) {
            p.y = HAUTEUR - marge;
            p.vy = -Math.abs(p.vy);
          }
          p.angleBouclier = (p.angleBouclier + p.vitesseBouclier * dtBrut) % TAU;
          p.secousse = Math.max(0, p.secousse - dtBrut * 3.2);
        }

        // Avancée des projectiles et détection croûte vs noyau central
        const tirsRestants: Tir[] = [];
        for (const tir of st.tirs) {
          tir.trace.push({ x: tir.x, y: tir.y });
          if (tir.trace.length > (tir.patate ? 9 : 5)) tir.trace.shift();
          tir.x += tir.vx * dtBrut;
          tir.y += tir.vy * dtBrut;

          if (tir.x < -20 || tir.x > LARGEUR + 30 || tir.y < -20 || tir.y > HAUTEUR + 20) continue;

          let consomme = false;
          for (let ci = 0; ci < st.cibles.length; ci++) {
            const p = st.cibles[ci]!;
            const dx = tir.x - p.x;
            const dy = tir.y - p.y;
            const dist = Math.hypot(dx, dy);

            // 1) Test de l'anneau d'écorce externe
            if (dist <= p.rayon + tir.rayon && dist >= p.rayon * 0.56) {
              const ang = ((Math.atan2(dy, dx) - p.angleBouclier) % TAU + TAU) % TAU;
              const idx = Math.floor((ang / TAU) * p.boucliers.length) % p.boucliers.length;
              if (p.boucliers[idx]! > 0) {
                p.boucliers[idx] = tir.patate ? 0 : p.boucliers[idx]! - 1;
                p.secousse = 0.7;
                exploser(tir.x, tir.y, tir.patate ? 12 : 6, ['#ff8cc6', '#ffe4f2', '#f2d59b'], tir.patate ? 1.1 : 0.75);
                st.ondes.push({ x: tir.x, y: tir.y, r: 4, rMax: 24, couleur: '#ff8cc6', alpha: 0.75 });
                // Un tir PLEINE PATATE qui brise une écorce mince perce jusqu'au noyau !
                if (!tir.patate) {
                  consomme = true;
                  break;
                }
              }
            }

            // 2) Impact direct dans le CENTRE / NOYAU STELLAIRE !
            if (dist <= p.rayonNoyau + tir.rayon + 5) {
              const degats = tir.patate ? 2 : 1;
              p.pvNoyau = Math.max(0, p.pvNoyau - degats);
              p.secousse = 1.25;
              consomme = true;

              if (p.pvNoyau <= 0) {
                // NOYAU PULVÉRISÉ !
                st.cibles.splice(ci, 1);
                st.noyaux += 1;
                st.combo += 1;
                const gain = (tir.patate ? 150 : 90) + Math.min(120, (st.combo - 1) * 25) + (p.boss ? 160 : 0);
                st.score += gain;
                st.hitStop = reduit ? 0 : 0.048;
                st.shake = reduit ? 0 : tir.patate ? 9 : 4.5;
                exploser(p.x, p.y, tir.patate ? 22 : 14, ['#fde047', '#ff7ab8', '#38bdf8', '#ffffff'], tir.patate ? 1.35 : 1);
                st.ondes.push({ x: p.x, y: p.y, r: 8, rMax: p.rayon * 1.55, couleur: '#fde047', alpha: 1 });
                st.flottants.push({
                  x: p.x,
                  y: p.y - 12,
                  texte: tir.patate ? `PLEINE PATATE ! +${gain}` : `NOYAU CASSÉ +${gain}`,
                  couleur: tir.patate ? '#fde047' : '#7dd3fc',
                  vie: 0.95,
                });
                setScore(st.score);
                setNoyauxCasses(st.noyaux);
                setCombo(st.combo);
                if (st.noyaux % 2 === 1) {
                  annoncer('dark', REPLIQUES_PATATE_DARK[st.noyaux % REPLIQUES_PATATE_DARK.length]!);
                } else {
                  annoncer('kami', REPLIQUES_PATATE_KAMI[st.noyaux % REPLIQUES_PATATE_KAMI.length]!);
                }

                if (st.cibles.length === 0) {
                  st.vague += 1;
                  st.cibles = creerVague(st.vague, prochainIdRef);
                  setVague(st.vague);
                  st.flottants.push({
                    x: LARGEUR * 0.56,
                    y: 44,
                    texte: st.vague % 3 === 0 ? `VAGUE ${st.vague} · MÉGA-PLANÈTE KAMI !` : `VAGUE ${st.vague}`,
                    couleur: '#f2d59b',
                    vie: 1.25,
                  });
                }
              } else {
                exploser(tir.x, tir.y, 10, ['#fde047', '#fb7185', '#ffffff'], 0.9);
                st.ondes.push({ x: p.x, y: p.y, r: 5, rMax: 32, couleur: '#fb7185', alpha: 0.85 });
                st.flottants.push({
                  x: p.x,
                  y: p.y - 18,
                  texte: 'FISSURÉ ! ENCORE UN COUP !',
                  couleur: '#fda4af',
                  vie: 0.7,
                });
              }
              break;
            }
          }
          if (!consomme) tirsRestants.push(tir);
        }
        st.tirs = tirsRestants;

        // Mise à jour des particules, ondes et textes d'impact
        st.eclats = st.eclats.filter(e => {
          e.vie += dtBrut;
          e.x += e.vx * dtBrut;
          e.y += e.vy * dtBrut;
          e.vx *= 0.96;
          e.vy *= 0.96;
          return e.vie < e.vieMax;
        });
        st.ondes = st.ondes.filter(o => {
          o.r += (o.rMax - o.r) * Math.min(1, dtBrut * 11);
          o.alpha -= dtBrut * 2.3;
          return o.alpha > 0.02;
        });
        st.flottants = st.flottants.filter(f => {
          f.y -= dtBrut * 24;
          f.vie -= dtBrut;
          return f.vie > 0;
        });
      }

      // ── RENDU 2D HAUTE LISIBILITÉ ──
      g.save();
      g.scale(wPx / LARGEUR, hPx / HAUTEUR);
      if (st.shake > 0.2 && !reduit) {
        g.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
      }

      // Fond cosmos d'éclipse
      const fond = g.createLinearGradient(0, 0, LARGEUR, HAUTEUR);
      fond.addColorStop(0, '#070612');
      fond.addColorStop(0.55, '#110d24');
      fond.addColorStop(1, '#1c1132');
      g.fillStyle = fond;
      g.fillRect(0, 0, LARGEUR, HAUTEUR);

      // Lignes d'orbite subtiles
      g.strokeStyle = 'rgba(242, 213, 155, 0.09)';
      g.lineWidth = 1;
      for (const rOrb of [275, 365, 455]) {
        g.beginPath();
        g.arc(CANON_X - 30, CANON_Y, rOrb, -0.7, 0.7);
        g.stroke();
      }

      // Ligne de visée laser dorée depuis le canon de Dark Kami
      const ang = st.angleCanon;
      g.save();
      g.strokeStyle = st.chargeMaintien > 0.5 ? 'rgba(253, 224, 71, 0.62)' : 'rgba(56, 189, 248, 0.28)';
      g.lineWidth = st.chargeMaintien > 0.5 ? 2 : 1.2;
      g.setLineDash([6, 6]);
      g.beginPath();
      g.moveTo(CANON_X + Math.cos(ang) * 28, CANON_Y + Math.sin(ang) * 28);
      g.lineTo(CANON_X + Math.cos(ang) * 480, CANON_Y + Math.sin(ang) * 480);
      g.stroke();
      g.restore();

      // Planètes Kami cibles et leurs noyaux
      for (const p of st.cibles) {
        dessinerPlaneteCible(g, p, temps);
      }

      // Projectiles & Comètes Pleine Patate
      for (const tir of st.tirs) {
        if (tir.trace.length > 1) {
          for (let i = 0; i < tir.trace.length; i++) {
            const pt = tir.trace[i]!;
            const ratio = (i + 1) / tir.trace.length;
            g.fillStyle = tir.patate
              ? `rgba(253, 224, 71, ${0.42 * ratio})`
              : `rgba(56, 189, 248, ${0.34 * ratio})`;
            g.beginPath();
            g.arc(pt.x, pt.y, tir.rayon * ratio * 0.85, 0, TAU);
            g.fill();
          }
        }
        const gradTir = g.createRadialGradient(tir.x, tir.y, 1, tir.x, tir.y, tir.rayon * 1.6);
        gradTir.addColorStop(0, '#ffffff');
        gradTir.addColorStop(0.5, tir.patate ? '#fde047' : '#38bdf8');
        gradTir.addColorStop(1, 'rgba(56, 189, 248, 0)');
        g.fillStyle = gradTir;
        g.beginPath();
        g.arc(tir.x, tir.y, tir.rayon * 1.6, 0, TAU);
        g.fill();
      }

      // Ondes de choc & éclats
      for (const o of st.ondes) {
        g.strokeStyle = o.couleur;
        g.globalAlpha = Math.max(0, o.alpha);
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(o.x, o.y, o.r, 0, TAU);
        g.stroke();
        g.globalAlpha = 1;
      }
      for (const e of st.eclats) {
        g.globalAlpha = Math.max(0, 1 - e.vie / e.vieMax);
        g.fillStyle = e.couleur;
        g.beginPath();
        g.arc(e.x, e.y, e.taille, 0, TAU);
        g.fill();
        g.globalAlpha = 1;
      }

      // Canon d'Éclipse de Dark Kami (avec recul physique et anneau de charge)
      g.save();
      const recX = CANON_X - Math.cos(ang) * st.recul;
      const recY = CANON_Y - Math.sin(ang) * st.recul;
      g.translate(recX, recY);
      if (st.enMaintien && st.chargeMaintien > 0.08) {
        g.strokeStyle = st.chargeMaintien >= 0.85 ? '#fde047' : '#38bdf8';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 29, -Math.PI / 2, -Math.PI / 2 + TAU * st.chargeMaintien);
        g.stroke();
      }
      g.save();
      g.rotate(ang);
      // Fût du canon obsidienne & or
      g.fillStyle = '#1e1b38';
      g.strokeStyle = '#f2d59b';
      g.lineWidth = 1.8;
      g.beginPath();
      g.roundRect(0, -8, 32, 16, 5);
      g.fill();
      g.stroke();
      g.fillStyle = st.chargeMaintien >= 0.8 ? '#fde047' : '#38bdf8';
      g.beginPath();
      g.arc(30, 0, 4.5 + st.chargeMaintien * 3, 0, TAU);
      g.fill();
      g.restore();

      // Socle mini-Dark Kami
      const socle = g.createRadialGradient(-5, -6, 2, 0, 0, 22);
      socle.addColorStop(0, '#38305c');
      socle.addColorStop(1, '#0d0a1a');
      g.fillStyle = socle;
      g.strokeStyle = '#f2d59b';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 21, 0, TAU);
      g.fill();
      g.stroke();
      // Yeux concentrés du canonnier Dark Kami
      g.fillStyle = '#fde68a';
      g.fillRect(-5, -4, 5, 2.4);
      g.fillRect(3, -4, 5, 2.4);
      g.restore();

      // Textes d'impact flottants
      g.font = '700 12px "Space Grotesk", system-ui, sans-serif';
      g.textAlign = 'center';
      for (const f of st.flottants) {
        g.globalAlpha = Math.min(1, f.vie * 1.4);
        g.fillStyle = f.couleur;
        g.fillText(f.texte, f.x, f.y);
        g.globalAlpha = 1;
      }

      g.restore();
    };

    raf = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(raf);
  }, [annoncer, enCours]);

  const convertirPointeur = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * LARGEUR;
    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * HAUTEUR;
    const st = etatRef.current;
    st.viseeX = x;
    st.viseeY = y;
    st.angleCanon = Math.max(-0.92, Math.min(0.92, Math.atan2(y - CANON_Y, Math.max(18, x - CANON_X))));
  };

  return (
    <div className="dk-casse-zone" aria-label="Casse-Planètes Pleine Patate — Jeu de tir sur noyaux de Planètes Kami">
      <div className="dk-casse-hud">
        <span>Vague <strong>{vague}</strong></span>
        <span>Noyaux <strong>{noyauxCasses}</strong></span>
        <span>Combo <strong>×{combo}</strong></span>
        <span>Score <strong>{score}</strong></span>
        <button type="button" className="dk-mini-btn" onClick={reinitialiserPartie}>
          ↺ Nouvelle salve
        </button>
      </div>

      <div className="dk-casse-toile-cadre">
        <canvas
          ref={canvasRef}
          className="dk-casse-toile"
          onPointerMove={convertirPointeur}
          onPointerDown={e => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            convertirPointeur(e);
            etatRef.current.enMaintien = true;
            etatRef.current.chargeMaintien = 0;
          }}
          onPointerUp={e => {
            convertirPointeur(e);
            const charge = etatRef.current.chargeMaintien;
            etatRef.current.enMaintien = false;
            etatRef.current.chargeMaintien = 0;
            declencherTir(charge >= 0.65);
          }}
          onPointerCancel={() => {
            etatRef.current.enMaintien = false;
            etatRef.current.chargeMaintien = 0;
          }}
        />
      </div>

      <div className="dk-casse-commandes">
        <button
          type="button"
          className="dk-patate-btn"
          onClick={tirerPleinePatateBouton}
          disabled={jaugePatate < 40}
        >
          ⚡ TIR PLEINE PATATE ! {jaugePatate < 100 ? `(${jaugePatate} %)` : ''}
        </button>
        <button
          type="button"
          className="dk-mini-btn"
          onClick={() => {
            viserVersCiblePrioritaire();
            declencherTir(false);
          }}
        >
          ✦ Tir rapide (fendre l’écorce)
        </button>
      </div>

      <p className={`dk-casse-replique is-${replique.de}`} role="status">
        <strong>{replique.de === 'dark' ? '◈ Dark Kami :' : '✿ Planète Kami :'}</strong> {replique.texte}
      </p>
    </div>
  );
}
