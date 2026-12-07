import { useEffect, useRef, useState } from 'react';
import type { AmbianceDecor } from '../v2/decor/DecorPeint';
import { dprDecor, enDefilement, niveauGraphique, partDecor, pasDecor } from '../utils/sobriete';

interface Etoile {
  x: number;
  y: number;
  z: number;
  r: number;
  alpha: number;
  phase: number;
  chaude: boolean;
}

interface Particule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  spin: number;
  glyphe: string;
}

interface Onde {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface PaletteCiel {
  modeId: number;
  fondHaut: string;
  fondMilieu: string;
  fondBas: string;
  haloCentre: string;
  haloBord: string;
  auroreA: string;
  auroreB: string;
  filigrane: string;
  etoileChaude: string;
  etoileClaire: string;
  onde: string;
}

const PALETTES_SOMBRES: Record<AmbianceDecor, PaletteCiel> = {
  nuit: {
    modeId: 0,
    fondHaut: '#04030a',
    fondMilieu: '#0c091a',
    fondBas: '#171026',
    haloCentre: 'rgba(255, 226, 154, 0.30)',
    haloBord: 'rgba(218, 138, 60, 0.11)',
    auroreA: 'rgba(242, 184, 92, 0.12)',
    auroreB: 'rgba(92, 74, 168, 0.14)',
    filigrane: 'rgba(255, 228, 162, 0.28)',
    etoileChaude: '#ffe9a8',
    etoileClaire: '#f2eeff',
    onde: 'rgba(255, 233, 168, 0.56)',
  },
  glace: {
    modeId: 1,
    fondHaut: '#020814',
    fondMilieu: '#07182c',
    fondBas: '#0d2944',
    haloCentre: 'rgba(136, 238, 255, 0.30)',
    haloBord: 'rgba(56, 168, 224, 0.14)',
    auroreA: 'rgba(72, 240, 212, 0.18)',
    auroreB: 'rgba(96, 174, 255, 0.18)',
    filigrane: 'rgba(168, 242, 255, 0.30)',
    etoileChaude: '#c8f8ff',
    etoileClaire: '#f0fbff',
    onde: 'rgba(143, 238, 255, 0.60)',
  },
  sakura: {
    modeId: 2,
    fondHaut: '#12071b',
    fondMilieu: '#2c1130',
    fondBas: '#4a1d39',
    haloCentre: 'rgba(255, 194, 152, 0.32)',
    haloBord: 'rgba(236, 126, 168, 0.14)',
    auroreA: 'rgba(255, 178, 206, 0.16)',
    auroreB: 'rgba(255, 198, 136, 0.14)',
    filigrane: 'rgba(255, 214, 192, 0.30)',
    etoileChaude: '#ffd7bc',
    etoileClaire: '#fff2f7',
    onde: 'rgba(255, 194, 214, 0.58)',
  },
  nexus: {
    modeId: 3,
    fondHaut: '#070309',
    fondMilieu: '#190810',
    fondBas: '#2b0d14',
    haloCentre: 'rgba(255, 114, 64, 0.30)',
    haloBord: 'rgba(246, 176, 68, 0.12)',
    auroreA: 'rgba(255, 86, 56, 0.18)',
    auroreB: 'rgba(255, 192, 84, 0.14)',
    filigrane: 'rgba(255, 162, 102, 0.32)',
    etoileChaude: '#ffba73',
    etoileClaire: '#ffece0',
    onde: 'rgba(255, 126, 78, 0.62)',
  },
  dark: {
    modeId: 6,
    fondHaut: '#030308',
    fondMilieu: '#070714',
    fondBas: '#0f0a1a',
    haloCentre: 'rgba(56, 189, 248, 0.28)',
    haloBord: 'rgba(242, 213, 155, 0.12)',
    auroreA: 'rgba(56, 189, 248, 0.16)',
    auroreB: 'rgba(225, 29, 72, 0.12)',
    filigrane: 'rgba(56, 189, 248, 0.34)',
    etoileChaude: '#f2d59b',
    etoileClaire: '#38bdf8',
    onde: 'rgba(56, 189, 248, 0.62)',
  },
  bureau: {
    modeId: 4,
    fondHaut: '#09090f',
    fondMilieu: '#13121c',
    fondBas: '#1c1a24',
    haloCentre: 'rgba(236, 194, 120, 0.22)',
    haloBord: 'rgba(196, 146, 86, 0.07)',
    auroreA: 'rgba(232, 186, 114, 0.08)',
    auroreB: 'rgba(148, 138, 172, 0.08)',
    filigrane: 'rgba(236, 194, 120, 0.22)',
    etoileChaude: '#f5dca8',
    etoileClaire: '#efebe2',
    onde: 'rgba(236, 194, 120, 0.44)',
  },
};

const PALETTE_CLAIRE: PaletteCiel = {
  modeId: 5,
  fondHaut: '#fbf7ee',
  fondMilieu: '#f5ecdb',
  fondBas: '#ede0c8',
  haloCentre: 'rgba(238, 188, 102, 0.32)',
  haloBord: 'rgba(196, 142, 74, 0.09)',
  auroreA: 'rgba(245, 206, 132, 0.16)',
  auroreB: 'rgba(218, 174, 112, 0.10)',
  filigrane: 'rgba(136, 94, 38, 0.20)',
  etoileChaude: '#a87028',
  etoileClaire: '#584e72',
  onde: 'rgba(164, 110, 42, 0.42)',
};

const GLYPHES_NEXUS = ['✦', '◈', '⬡', '0', '1', '◇', '⊹', '⟡'];

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Fragment shader 8K multi-dimensions : FBM volumétrique, aurores boréales, crépuscule Shinkai,
// harmoniques de Chladni Nexus, papier Washi ensoleillé et lentille gravitationnelle au pointeur.
const FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMode;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = uMouse * vec2(aspect, 1.0) * 0.35;
  float t = uTime;

  // Légère lentille optique autour du pointeur (res_104)
  vec2 toM = p - m;
  float dM = length(toM);
  vec2 wp = p - toM * 0.045 * exp(-dM * 2.4);

  vec3 col = vec3(0.03, 0.025, 0.06);

  if (uMode < 0.5) {
    // 0 · NUIT AMBRE (Table lumineuse + Nébuleuse d'Obsidienne & Rayons dorés)
    float n1 = fbm(wp * 2.1 + vec2(t * 0.035, -t * 0.02));
    float n2 = fbm(wp * 3.8 - vec2(t * 0.025, t * 0.03) + n1 * 0.9);
    vec3 skyTop = vec3(0.020, 0.016, 0.048);
    vec3 skyMid = vec3(0.068, 0.048, 0.135);
    vec3 amber = vec3(1.0, 0.855, 0.565);
    vec3 copper = vec3(0.84, 0.46, 0.22);
    col = mix(skyMid, skyTop, clamp(uv.y * 1.15, 0.0, 1.0));
    col += vec3(0.11, 0.08, 0.22) * smoothstep(0.35, 0.85, n1) * 0.72;
    // Disque volumétrique d'ambre chaud + rayons
    vec2 sunPos = vec2(0.24 * aspect, 0.20) - m * 0.25;
    float dSun = length(p - sunPos);
    float rays = 0.5 + 0.5 * sin(atan(p.y - sunPos.y, p.x - sunPos.x) * 7.0 + t * 0.25 + n2 * 2.0);
    col += amber * exp(-dSun * 2.1) * (0.34 + 0.08 * rays);
    col += copper * exp(-dSun * 1.15) * n2 * 0.22;
    // Chaleur montante du bas de l'atelier
    col += amber * exp(-abs(uv.y) * 3.8) * (0.14 + 0.06 * n1);
  } else if (uMode < 1.5) {
    // 1 · GLACE CRISTAL (Aurores boréales & Caustiques de glace)
    float n = fbm(vec2(wp.x * 2.6 + t * 0.05, wp.y * 1.4 - t * 0.03));
    float curtain = sin(wp.x * 4.2 + n * 3.4 + t * 0.35) * 0.5 + 0.5;
    float band = exp(-abs(uv.y - 0.62 - 0.14 * sin(wp.x * 2.1 + t * 0.2)) * 4.5);
    col = mix(vec3(0.03, 0.12, 0.22), vec3(0.01, 0.04, 0.09), uv.y);
    col += vec3(0.22, 0.92, 0.84) * band * curtain * 0.42;
    col += vec3(0.38, 0.68, 1.0) * smoothstep(0.45, 0.9, n) * 0.28;
    float caustic = pow(abs(sin(wp.x * 11.0 + n * 5.0) * cos(wp.y * 9.0 - t * 0.25)), 6.0);
    col += vec3(0.75, 0.96, 1.0) * caustic * 0.14;
  } else if (uMode < 2.5) {
    // 2 · SAKURA (Crépuscule impérial Makoto Shinkai)
    float n = fbm(wp * 2.2 + vec2(t * 0.03, 0.0));
    vec3 zenith = vec3(0.08, 0.035, 0.13);
    vec3 dusk = vec3(0.36, 0.11, 0.26);
    vec3 peach = vec3(1.0, 0.72, 0.52);
    col = mix(dusk, zenith, smoothstep(0.08, 0.92, uv.y));
    col = mix(peach * 0.72, col, smoothstep(-0.05, 0.52, uv.y + n * 0.12));
    col += vec3(1.0, 0.78, 0.86) * smoothstep(0.42, 0.82, n) * 0.20;
    float dGlow = length(p - vec2(0.18 * aspect, -0.18));
    col += vec3(1.0, 0.82, 0.64) * exp(-dGlow * 1.9) * 0.30;
  } else if (uMode < 3.5) {
    // 3 · NEXUS QUANTIQUE (Ondes de Chladni & Filaments braise/or)
    float mHarm = 4.0;
    float nHarm = 6.0;
    float chladni = sin(nHarm * wp.x * 3.1415 + t * 0.4) * sin(mHarm * wp.y * 3.1415 - t * 0.3)
                  - sin(mHarm * wp.x * 3.1415 - t * 0.25) * sin(nHarm * wp.y * 3.1415 + t * 0.35);
    float ridge = exp(-abs(chladni) * 7.5);
    float warp = fbm(wp * 3.0 + vec2(t * 0.08, -t * 0.06));
    col = mix(vec3(0.13, 0.03, 0.05), vec3(0.03, 0.015, 0.04), uv.y);
    col += vec3(1.0, 0.36, 0.20) * ridge * 0.42;
    col += vec3(1.0, 0.76, 0.36) * smoothstep(0.5, 0.9, warp) * 0.22;
    col += vec3(1.0, 0.52, 0.28) * exp(-dM * 2.6) * 0.24;
  } else if (uMode < 4.5) {
    // 4 · BUREAU NOCTURNE (Architecture calme & lampe laiton)
    float n = fbm(wp * 2.4 + vec2(t * 0.015, 0.0));
    col = mix(vec3(0.10, 0.09, 0.13), vec3(0.04, 0.04, 0.065), uv.y);
    float lamp = exp(-length(p - vec2(0.28 * aspect, 0.25)) * 1.8);
    col += vec3(0.92, 0.74, 0.46) * lamp * (0.24 + 0.06 * n);
  } else if (uMode < 5.5) {
    // 5 · PAPIER WASHI CLAIR (Grain papier artisanal + rayons de soleil d'atelier)
    float fiber = fbm(uv * vec2(18.0, 12.0)) * 0.04 + hash(floor(uv * uRes * 0.5)) * 0.012;
    vec3 warmPaper = vec3(0.985, 0.962, 0.916);
    vec3 deepPaper = vec3(0.935, 0.885, 0.796);
    col = mix(deepPaper, warmPaper, clamp(uv.y * 0.9 + 0.12, 0.0, 1.0)) - vec3(fiber * 0.55);
    float shaft = exp(-pow((uv.x - uv.y * 0.65 - 0.15) * 3.2, 2.0));
    col += vec3(0.075, 0.055, 0.018) * shaft;
  } else {
    // 6 · DARK KAMI · ÉCLIPSE D'OBSIDIENNE (Disque noir, couronne cobalt/or & ondes de Chladni)
    float n = fbm(wp * 2.5 + vec2(-t * 0.035, t * 0.025));
    col = mix(vec3(0.03, 0.022, 0.065), vec3(0.012, 0.012, 0.032), uv.y);
    vec2 ecPos = vec2(0.24 * aspect, 0.16) - m * 0.22;
    float dEc = length(p - ecPos);
    float ring = exp(-abs(dEc - 0.21) * 26.0);
    float core = smoothstep(0.19, 0.215, dEc);
    float halo = exp(-dEc * 2.3);
    col += vec3(0.22, 0.74, 0.97) * ring * 0.68;
    col += vec3(0.95, 0.84, 0.61) * ring * (0.45 + 0.25 * n);
    col += vec3(0.22, 0.68, 0.96) * halo * 0.18;
    col += vec3(0.88, 0.12, 0.28) * smoothstep(0.55, 0.92, n) * 0.10;
    col *= mix(0.18, 1.0, core);
  }

  // Vignette cinématographique subtile
  float vig = smoothstep(1.35, 0.25, length(p));
  if (uMode < 4.5 || uMode >= 5.5) col *= (0.76 + 0.24 * vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

function genererGraine(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function initWebGL(cv: HTMLCanvasElement) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const compiler = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compiler(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compiler(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(prog);

  return {
    gl,
    prog,
    uRes: gl.getUniformLocation(prog, 'uRes'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uMouse: gl.getUniformLocation(prog, 'uMouse'),
    uMode: gl.getUniformLocation(prog, 'uMode'),
  };
}

/**
 * Moteur visuel 8K double couche (Neon · Souveraineté 8K) :
 * - Couche 1 : Shader GLSL temps réel couvrant les 5 dimensions + Papier Washi Clair (avec repli 2D volumétrique).
 * - Couche 2 : Astrolabe harmonique de Chladni 24 ips au fil d'or, particules dédiées par dimension
 *   (étoiles/poussières en Nuit, cristaux hexagonaux en Glace, pétales en Sakura, glyphes en Nexus),
 *   ondes optiques concentriques au clic et onde prisme lors des changements de dimension.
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
  const glRef = useRef<HTMLCanvasElement>(null);
  const ovRef = useRef<HTMLCanvasElement>(null);
  const prevAmbiance = useRef(ambiance);
  const [prismeActif, setPrismeActif] = useState(false);

  // Balayage prisme optique (0.55s) lors du passage d'une dimension à une autre
  useEffect(() => {
    if (prevAmbiance.current === ambiance) return;
    prevAmbiance.current = ambiance;
    const reduit = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (pause || reduit) return;
    setPrismeActif(true);
    const t = window.setTimeout(() => setPrismeActif(false), 620);
    return () => window.clearTimeout(t);
  }, [ambiance, pause]);

  useEffect(() => {
    const cvOv = ovRef.current;
    const cvGl = glRef.current;
    if (!cvOv) return;
    const ctx = cvOv.getContext('2d');
    if (!ctx) return;

    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let reduit = mq?.matches ?? false;
    let W = window.innerWidth;
    let H = window.innerHeight;
    let dpr = dprDecor(W < 700 ? 1.25 : 2);
    let raf = 0;

    // Fluidité Redmi Note 11 : sur fluide/sobre ou petit écran tactile, on évite le shader FBM WebGL 4 octaves
    // et on rend la toile 2D volumétrique ultra-rapide (zéro surchauffe Adreno 610).
    const autoriserWebGL = niveauGraphique() === 'riche' && W >= 768;
    const glCtx = cvGl && autoriserWebGL ? initWebGL(cvGl) : null;

    const estClairDom = () => document.documentElement.dataset.theme === 'light';
    const gardeNuit = () => ambiance === 'glace' || ambiance === 'nexus' || ambiance === 'dark';
    let estSombre = gardeNuit() || (dark && !estClairDom());
    let palette = estSombre ? PALETTES_SOMBRES[ambiance] : PALETTE_CLAIRE;
    const rand = genererGraine(ambiance.charCodeAt(0) * 1301 + (dark ? 23 : 71));

    const nbEtoiles = partDecor(W < 700 ? 64 : 132);
    const etoiles: Etoile[] = Array.from({ length: nbEtoiles }, () => ({
      x: rand(),
      y: rand(),
      z: 0.25 + rand() * 0.9,
      r: 0.55 + rand() * 1.55,
      alpha: 0.25 + rand() * 0.68,
      phase: rand() * Math.PI * 2,
      chaude: rand() > 0.42,
    }));

    const nbParticules = partDecor(W < 700 ? 18 : 40);
    const particules: Particule[] = Array.from({ length: nbParticules }, (_, idx) => ({
      x: rand(),
      y: rand(),
      vx: ambiance === 'sakura' ? 0.00028 + rand() * 0.00025 : (rand() - 0.5) * 0.0002,
      vy:
        ambiance === 'glace' || ambiance === 'sakura'
          ? 0.00018 + rand() * 0.00028
          : -0.00014 - rand() * 0.00024,
      r: 1.4 + rand() * 2.8,
      alpha: 0.18 + rand() * 0.42,
      phase: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 1.6,
      glyphe: GLYPHES_NEXUS[idx % GLYPHES_NEXUS.length]!,
    }));

    const ondes: Onde[] = [];
    const pointeur = { x: 0, y: 0, tx: 0, ty: 0 };

    const redimensionner = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = dprDecor(W < 700 ? 1.25 : 2);
      cvOv.width = Math.max(1, Math.floor(W * dpr));
      cvOv.height = Math.max(1, Math.floor(H * dpr));
      cvOv.style.width = `${W}px`;
      cvOv.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (cvGl && glCtx) {
        const glScale = W < 700 ? 0.55 : 0.85;
        cvGl.width = Math.max(1, Math.floor(W * glScale));
        cvGl.height = Math.max(1, Math.floor(H * glScale));
        cvGl.style.width = `${W}px`;
        cvGl.style.height = `${H}px`;
        glCtx.gl.viewport(0, 0, cvGl.width, cvGl.height);
      }
    };
    redimensionner();

    const peindre = (tSec: number) => {
      // ── COUCHE 1 : WEBGL GLSL SHADER (ou repli 2D volumétrique complet) ──
      if (glCtx && cvGl) {
        const { gl, uRes, uTime, uMouse, uMode } = glCtx;
        gl.uniform2f(uRes, cvGl.width, cvGl.height);
        gl.uniform1f(uTime, reduit || pause ? 1.4 : tSec);
        gl.uniform2f(uMouse, pointeur.x, -pointeur.y);
        gl.uniform1f(uMode, palette.modeId);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        ctx.clearRect(0, 0, W, H);
      } else {
        // Repli 2D volumétrique 8K (léger et net pour Redmi Note 11 / appareils fluides)
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, palette.fondHaut);
        grad.addColorStop(0.52, palette.fondMilieu);
        grad.addColorStop(1, palette.fondBas);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Rubans d'aurore / nébuleuse colorée selon la dimension
        const resp = reduit || pause ? 1 : 0.94 + Math.sin(tSec * 0.45) * 0.06;
        const hx = W * (W >= 1024 ? 0.66 : 0.54) - pointeur.x * 28;
        const hy = H * (W >= 1024 ? 0.28 : 0.19) - pointeur.y * 20;
        const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.max(W, H) * 0.65 * resp);
        halo.addColorStop(0, palette.haloCentre);
        halo.addColorStop(0.45, palette.haloBord);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, H);

        const aurore = ctx.createRadialGradient(W * 0.22, H * 0.34, 0, W * 0.22, H * 0.34, Math.max(W, H) * 0.56);
        aurore.addColorStop(0, palette.auroreA);
        aurore.addColorStop(0.55, palette.auroreB);
        aurore.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aurore;
        ctx.fillRect(0, 0, W, H);

        // Disque d'éclipse solaire obsidienne en mode Dark Kami (rendu 2D ultra-rapide)
        if (estSombre && ambiance === 'dark') {
          const ex = W >= 1024 ? W * 0.76 : W * 0.78;
          const ey = W >= 1024 ? H * 0.24 : H * 0.16;
          const er = Math.min(W, H) * (W >= 1024 ? 0.11 : 0.14);
          ctx.save();
          ctx.beginPath();
          ctx.arc(ex, ey, er, 0, Math.PI * 2);
          ctx.fillStyle = '#030308';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ex, ey, er * 1.07, 0, Math.PI * 2);
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = 'rgba(242, 213, 155, 0.54)';
          ctx.stroke();
          ctx.restore();
        }
      }

      // ── COUCHE 2 : ASTROLABE HARMONIQUE CHLADNI 24 IPS (FIL D'OR / CRISTAL) ──
      const cx = W >= 1024 ? W * 0.77 - pointeur.x * 18 : W * 0.83 - pointeur.x * 10;
      const cy = W >= 1024 ? H * 0.25 - pointeur.y * 14 : H * 0.14 - pointeur.y * 8;
      const rBase = Math.min(W, H) * (W >= 1024 ? 0.27 : 0.30);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = palette.filigrane;
      ctx.lineWidth = 0.9;

      for (const ratio of [0.52, 0.78, 1.04, 1.24]) {
        ctx.beginPath();
        ctx.arc(0, 0, rBase * ratio, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 24 encoches de cadence cinéma 24 ips
      const rotTicks = reduit || pause ? 0.14 : tSec * 0.045;
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24 + rotTicks;
        const r1 = rBase * 0.75;
        const r2 = rBase * (i % 6 === 0 ? 0.87 : 0.81);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      // Courbe harmonique nodale de Chladni (segmentée plus légèrement sur mobile fluide)
      ctx.beginPath();
      const pas = niveauGraphique() === 'riche' ? 108 : 64;
      const phaseH = reduit || pause ? 0.75 : tSec * 0.24;
      const harmA = ambiance === 'glace' ? 6 : ambiance === 'nexus' || ambiance === 'dark' ? 7 : 5;
      for (let i = 0; i <= pas; i++) {
        const th = (i / pas) * Math.PI * 2;
        const mod = 1 + 0.10 * Math.sin(harmA * th + phaseH) * Math.cos(3 * th - phaseH * 0.6);
        const rr = rBase * 0.68 * mod;
        const px = Math.cos(th) * rr;
        const py = Math.sin(th) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // ── ÉTOILES PARALLAXE SUR 3 PROFONDEURS ──
      for (let i = 0; i < etoiles.length; i++) {
        const e = etoiles[i]!;
        const sx = (e.x * W - pointeur.x * 26 * e.z + W) % W;
        const sy = (e.y * H - pointeur.y * 18 * e.z + H) % H;
        const scint = reduit || pause ? 0.86 : 0.55 + 0.45 * Math.sin(tSec * (0.9 + e.z) + e.phase);
        ctx.globalAlpha = e.alpha * scint * (estSombre ? 1 : 0.36);
        ctx.fillStyle = e.chaude ? palette.etoileChaude : palette.etoileClaire;
        if (e.r > 1.65 && e.chaude) {
          const s = e.r * 2.8;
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

      // ── PARTICULES SPÉCIFIQUES À CHAQUE DIMENSION ──
      for (let i = 0; i < particules.length; i++) {
        const p = particules[i]!;
        if (!reduit && !pause) {
          p.x = (p.x + p.vx + 1) % 1;
          p.y = (p.y + p.vy + 1) % 1;
        }
        const px = p.x * W - pointeur.x * 20;
        const py = p.y * H - pointeur.y * 14;
        const pulse = reduit || pause ? 0.78 : 0.5 + 0.5 * Math.sin(tSec * 1.15 + p.phase);
        ctx.globalAlpha = p.alpha * pulse * (estSombre ? 0.9 : 0.36);
        ctx.fillStyle = palette.etoileChaude;
        ctx.strokeStyle = palette.etoileChaude;

        if (estSombre && ambiance === 'glace') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.phase + (reduit || pause ? 0 : tSec * 0.25 * p.spin));
          ctx.lineWidth = 0.85;
          const r = p.r * 2.1;
          for (let b = 0; b < 3; b++) {
            const a = (b * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(-Math.cos(a) * r, -Math.sin(a) * r);
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            ctx.stroke();
          }
          ctx.restore();
        } else if (estSombre && ambiance === 'sakura') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.phase + (reduit || pause ? 0 : tSec * 0.4 * p.spin));
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 2.2, p.r * 1.05, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (estSombre && (ambiance === 'nexus' || ambiance === 'dark')) {
          ctx.font = `600 ${Math.round(9 + p.r * 2)}px ui-monospace, monospace`;
          ctx.fillText(p.glyphe, px, py);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ── DOUBLE ONDE OPTIQUE CONCENTRIQUE AU CLIC ──
      for (let i = ondes.length - 1; i >= 0; i--) {
        const o = ondes[i]!;
        o.r += 4.8;
        o.alpha *= 0.92;
        if (o.alpha < 0.015 || o.r > o.maxR) {
          ondes.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = palette.onde;
        ctx.globalAlpha = o.alpha;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = o.alpha * 0.45;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r * 0.68, 0, Math.PI * 2);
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
      // Pause fluide pendant le défilement tactile (Redmi Note 11 : zéro saccade au scroll)
      if (!enDefilement(ts)) {
        const minInterval = pasDecor(W < 700 ? 24 : 60);
        if (ts - derniere >= minInterval) {
          derniere = ts;
          pointeur.x += (pointeur.tx - pointeur.x) * 0.075;
          pointeur.y += (pointeur.ty - pointeur.y) * 0.075;
          peindre(ts * 0.001);
        }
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
      if (reduit || pause || niveauGraphique() === 'sobre') return;
      ondes.push({ x: e.clientX, y: e.clientY, r: 8, maxR: 155, alpha: 0.72 });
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
      estSombre = gardeNuit() || !estClairDom();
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

  return (
    <>
      <canvas ref={glRef} className="univers-shader-gl" aria-hidden="true" />
      <canvas ref={ovRef} className="atelier-lumiere-canvas" aria-hidden="true" />
      {prismeActif && <div className="dimension-prisme-onde" aria-hidden="true" />}
    </>
  );
}
