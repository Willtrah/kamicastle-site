import { plan, type Seuil } from './dimensions';
import type { Visite } from './visite';

const NB_VUES = 72;

const CLE_DEPLIE = 'kami-ancien-papier-deplie-v1';

const PORTES_ZONES: ReadonlyArray<{ id: Seuil; x: number; y: number; r: number }> = [
  { id: 'vigie', x: 0.432, y: 0.575, r: 0.065 },
  { id: 'observatoire', x: 0.499, y: 0.575, r: 0.065 },
  { id: 'chambre', x: 0.565, y: 0.575, r: 0.065 },
  { id: 'atelier', x: 0.423, y: 0.744, r: 0.075 },
  { id: 'mur', x: 0.579, y: 0.743, r: 0.075 },
];

const nomFrame = (i: number) => `${String(i).padStart(2, '0')}.webp`;

function chargerImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(url));
    img.src = url;
  });
}

function dejaDeplie(): boolean {
  try {
    return sessionStorage.getItem(CLE_DEPLIE) === '1';
  } catch {
    return false;
  }
}

function marquerDeplie() {
  try {
    sessionStorage.setItem(CLE_DEPLIE, '1');
  } catch {
    /* session */
  }
}

/**
 * Ancien Château de papier 360° (héritage KAMI BÊTA · 34 vues de dépliage + 72 vues d'orbite)
 * adapté au contrat `Visite` de `Palais.tsx` sans altérer les nouveautés du site
 * (mode Immersif, CielPrivé, dimensions, Igloo, Dark Kami, portes et raccourcis).
 */
export async function installerAncienPapier(
  canvas: HTMLCanvasElement,
  pause: () => boolean,
  survole: (id: Seuil | null) => void,
  depart: (id: Seuil) => void,
  arrivee: (id: Seuil) => void,
  perte: () => void,
  signal?: AbortSignal,
): Promise<Visite> {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    perte();
    throw new Error('2d-unavailable');
  }

  const baseUrl = `${import.meta.env.BASE_URL}media/beta/chateau-nuit/`;
  const vues: (HTMLImageElement | undefined)[] = new Array(NB_VUES);
  // Les deux plans proviennent des négatifs Higgsfield 1080p. Ils ne bloquent jamais l'entrée.
  const clip = (nom: string) => {
    const v = document.createElement('video');
    v.muted = v.playsInline = true;
    v.preload = 'auto';
    v.src = baseUrl + nom + '-hd.mp4';
    return v;
  };
  const seuil = clip('seuil');
  const pliage = !pause() && !dejaDeplie() && !matchMedia('(prefers-reduced-motion: reduce)').matches
    ? clip('pliage') : null;
  const reduit = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  let mort = false;
  let vue = 0;
  let depliage = Boolean(pliage);
  let glisse: { x: number; vueDepart: number; bouge: boolean } | null = null;
  let porteEnCours: Seuil | null = null;
  let plongee: { id: Seuil; x: number; y: number; debut: number; duree: number } | null = null;
  let timerPorte = 0;

  let raf = 0;
  let rectImage = { dx: 0, dy: 0, dw: 1, dh: 1 };

  const dessiner = () => {
    if (mort) return;
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }

    const anim = depliage && pliage && !pliage.paused && pliage.readyState >= 2 ? pliage : null;
    const face = vues[vue] ?? vues[0];
    const img = anim ?? face;
    if (!img || !face) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // La tour, les mobiles et le socle doivent tenir sur la hauteur, même en plein écran paysage.
    const largeur = anim?.videoWidth ?? face.naturalWidth;
    const hauteur = anim?.videoHeight ?? face.naturalHeight;
    const scale = Math.min(h / hauteur, w / (largeur * .64));
    const dw = largeur * scale;
    const dh = hauteur * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    rectImage = { dx, dy, dw, dh };
    if (anim) planifierDessin();
    // Les marges panoramiques prolongent l'obscurité de l'atelier.
    ctx.fillStyle = '#090511';
    ctx.fillRect(0, 0, w, h);

    if (plongee) {
      const brut = Math.max(0, Math.min(1, (performance.now() - plongee.debut) / plongee.duree));
      // Courbe fluide : accélération douce vers le seuil de la porte puis fondu lumineux chaud.
      const t = Math.min(1, brut / .66);
      const e = t * t * (3 - 2 * t);
      const zoom = 1 + 3.2 * e;
      const cibleX = dx + dw * plongee.x;
      const cibleY = dy + dh * plongee.y;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-(w / 2 + (cibleX - w / 2) * e), -(h / 2 + (cibleY - h / 2) * e));
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();

      // Raccord avec le battant de papier filmé puis le blanc de la traversée.
      const raccord = Math.min(1, Math.max(0, (brut - .53) / .12));
      if (raccord && seuil.readyState >= 2 && seuil.currentTime > 0) {
        const largeur = Math.max(w, h * 16 / 9);
        ctx.globalAlpha = raccord;
        ctx.drawImage(seuil, (w - largeur) / 2, (h - largeur * 9 / 16) / 2, largeur, largeur * 9 / 16);
        ctx.globalAlpha = 1;
      }
      const couleur = plan.find(([id]) => id === plongee?.id)?.[3] ?? '#ffdda1';
      // Chaque porte restitue sa propre teinte avant la lumière finale.
      const rayon = Math.max(w, h) * (0.18 + 0.92 * e);
      const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, rayon);
      grad.addColorStop(0, `rgba(255, 245, 205, ${0.76 * e * e * (1-raccord) + raccord * .2})`);
      grad.addColorStop(0.45, couleur + Math.round(100 * e).toString(16).padStart(2, '0'));
      grad.addColorStop(1, `rgba(16, 12, 25, ${0.1 + 0.55 * e})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Étincelles dorées de lanterne fuyant vers les bords pendant la plongée.
      ctx.save();
      for (let s = 0; s < 18; s++) {
        const ang = (s / 18) * Math.PI * 2 + e * 0.45;
        const dist = (0.06 + (s % 4) * 0.04 + e * (0.38 + (s % 3) * 0.16)) * Math.min(w, h);
        const sx = w / 2 + Math.cos(ang) * dist;
        const sy = h / 2 + Math.sin(ang) * dist;
        const sr = 1.6 + (s % 3) * 1.1 + e * 1.4;
        ctx.fillStyle = `rgba(255, 240, 190, ${Math.max(0, (1 - e * 0.7) * 0.85)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (brut < 1) {
        planifierDessin();
      } else {
        const cible = porteEnCours;
        plongee = null;
        porteEnCours = null;
        planifierDessin();
        if (cible) arrivee(cible);
      }
      return;
    }

    ctx.drawImage(img, dx, dy, dw, dh);
  };

  const planifierDessin = () => {
    if (mort || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      dessiner();
    });
  };

  const estFace = () => !depliage && (vue <= 2 || vue >= NB_VUES - 2);

  const porteSousPointeur = (clientX: number, clientY: number): Seuil | null => {
    if (!estFace()) return null;
    const r = canvas.getBoundingClientRect();
    const rx = (clientX - r.left - rectImage.dx) / Math.max(1, rectImage.dw);
    const ry = (clientY - r.top - rectImage.dy) / Math.max(1, rectImage.dh);
    for (const p of PORTES_ZONES) {
      if (Math.hypot(rx - p.x, ry - p.y) <= p.r) return p.id;
    }
    return null;
  };

  const arreterDepliage = () => {
    if (!depliage) return;
    depliage = false;
    pliage?.pause();
    marquerDeplie();
    planifierDessin();
  };

  const franchir = (id: Seuil) => {
    if (mort) return;
    arreterDepliage();
    if (timerPorte) window.clearTimeout(timerPorte);
    porteEnCours = id;
    depart(id);
    if (reduit || pause()) {
      plongee = null;
      porteEnCours = null;
      arrivee(id);
      return;
    }
    vue = 0;
    if (seuil.readyState >= 2) {
      seuil.currentTime = 0;
      // L'appel de lecture vient du geste de l'utilisateur.
      seuil.playbackRate = .55;
      void seuil.play().catch(() => {});
    }
    const zone = PORTES_ZONES.find((p) => p.id === id) ?? { x: 0.5, y: 0.62 };
    plongee = { id, x: zone.x, y: zone.y, debut: performance.now(), duree: 1270 };
    planifierDessin();
    // Garde-fou : garantit l'ouverture même si l'onglet passe en arrière-plan.
    timerPorte = window.setTimeout(() => {
      timerPorte = 0;
      if (mort || !porteEnCours) return;
      const cible = porteEnCours;
      plongee = null;
      porteEnCours = null;
      arrivee(cible);
    }, 1540);
  };

  const ctrl = new AbortController();
  const opts = { signal: ctrl.signal };
  const liberer = () => {
    for (const clip of [pliage, seuil]) {
      if (!clip) continue;
      clip.pause();
      clip.removeAttribute('src');
      clip.load();
    }
  };
  ctrl.signal.addEventListener('abort', liberer, { once: true });

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      arreterDepliage();
      glisse = { x: e.clientX, vueDepart: vue, bouge: false };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* capture optionnelle */
      }
    },
    opts,
  );

  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (glisse) {
        const dx = e.clientX - glisse.x;
        if (Math.abs(dx) > 6) glisse.bouge = true;
        const delta = Math.round(dx / 8);
        const suivante = ((glisse.vueDepart - delta) % NB_VUES + NB_VUES) % NB_VUES;
        if (suivante !== vue) {
          vue = suivante;
          survole(null);
          planifierDessin();
        }
        return;
      }
      const p = porteSousPointeur(e.clientX, e.clientY);
      survole(p);
      canvas.style.cursor = p ? 'pointer' : 'grab';
    },
    opts,
  );

  canvas.addEventListener(
    'pointerup',
    (e) => {
      const etat = glisse;
      glisse = null;
      if (!etat || etat.bouge) return;
      const p = porteSousPointeur(e.clientX, e.clientY);
      if (p) franchir(p);
    },
    opts,
  );

  canvas.addEventListener(
    'pointercancel',
    () => {
      glisse = null;
    },
    opts,
  );

  canvas.addEventListener(
    'pointerleave',
    () => {
      if (!glisse) survole(null);
    },
    opts,
  );

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => planifierDessin()) : null;
  ro?.observe(canvas);

  try {
    const face = await chargerImage(baseUrl + 'face-hd.webp')
      .catch(() => chargerImage(baseUrl + 'orbite/' + nomFrame(0)));
    if (mort || signal?.aborted) throw new Error('aborted');
    vues[0] = face;
    dessiner();
  } catch (err) {
    ctrl.abort();
    ro?.disconnect();
    if (!mort && !signal?.aborted) perte();
    throw err;
  }

  // Alterner les deux directions pour que le tout premier geste fonctionne dans chaque sens.
  void (async () => {
    for (let i = 1; i < NB_VUES; i++) {
      if (mort || signal?.aborted) return;
      const n = i % 2 ? (i + 1) / 2 : NB_VUES - i / 2;
      try {
        vues[n] = await chargerImage(baseUrl + 'orbite/' + nomFrame(n));
        if (n === vue) planifierDessin();
      } catch {
        /* Le visage HD reste disponible. */
      }
    }
  })();
  if (pliage) {
    pliage.addEventListener('ended', arreterDepliage, opts);
    pliage.addEventListener('playing', planifierDessin, opts);
    const garde = window.setTimeout(arreterDepliage, 2700);
    ctrl.signal.addEventListener('abort', () => clearTimeout(garde), { once: true });
    void pliage.play().catch(arreterDepliage);
  }

  return {
    tourner(direction: number) {
      if (mort) return;
      arreterDepliage();
      vue = direction === 0 ? 0 : ((vue + direction * 6) % NB_VUES + NB_VUES) % NB_VUES;
      planifierDessin();
    },
    eclairer() {
      /* le survol est déjà affiché par .pc-guide et .kc-portes */
    },
    deployer() {
      /* l'ancien château de papier utilise son dépliage natif 34 vues */
    },
    franchir,
    passer() {
      if (timerPorte) {
        window.clearTimeout(timerPorte);
        timerPorte = 0;
      }
      const cible = porteEnCours;
      porteEnCours = null;
      plongee = null;
      seuil.pause();
      planifierDessin();
      if (cible && !mort) arrivee(cible);
    },
    detruire() {
      mort = true;
      ctrl.abort();
      ro?.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (timerPorte) window.clearTimeout(timerPorte);
      canvas.style.cursor = '';
    },
  };
}
