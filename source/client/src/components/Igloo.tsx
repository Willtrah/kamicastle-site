import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dprScene, enDefilement, pasScene } from '../utils/sobriete';
import type { OffreAnalysee } from '../../../shared/types';
import { playIceCrackClickSound, playIceCrackHoverSound } from '../utils/sound';
import { EVENEMENT_CONSULTEES, depuisQuand, lireConsultees, type Consultee } from '../utils/consultees';
import {estOffreEnFrance} from '../../../shared/offres';
import './igloo.css';

/**
 * L'igloo des offres — Dimension de Glace.
 * Un igloo de blocs de glace sous une aurore, dans la brume des montagnes.
 * Chaque vraie offre est une petite carte (studio, poste, ville) prise dans un cube de glace :
 * bord cyan, rose si elle est nouvelle, ambre si Joanna l'a ouverte récemment (rangée devant, et dans « Vues récemment »).
 * « Faire léviter les offres » : les cubes-offres flottent sur deux étages autour du cœur de cristal
 * en se tournant vers toi, les autres blocs tournent plus haut.
 * Ordinateur : survoler une offre l'approche et la décrit, cliquer l'ouvre.
 * Téléphone : toucher une offre l'amène devant toi, la toucher encore l'ouvre ; glisser fait tourner.
 */

const propre = (t: string) => t.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '');
const TAU = Math.PI * 2;
const MAX_CARTES = 60;
const Y_BAS = 1.45, PAS_Y = 0.98;
const TAILLE_LEVITATION = new THREE.Vector3(0.98, 0.7, 0.52);
type Etat = 'assemblage' | 'igloo' | 'ouverture' | 'anneau' | 'fermeture';

interface Bloc { pos: THREE.Vector3; quat: THREE.Quaternion; taille: THREE.Vector3; normale: THREE.Vector3; anneau: number; tunnel: boolean; }

/** Un dôme en anneaux décalés (comme des briques) et un petit tunnel d'entrée. */
function blocsIgloo(R: number): Bloc[] {
  const blocs: Bloc[] = [];
  const K = 6, phiMax = Math.PI * 0.42, dPhi = phiMax / K;
  const base = new THREE.Matrix4();
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
  const entree = Math.PI / 2;
  for (let k = 0; k < K; k++) {
    const phi = (k + 0.5) * dPhi;
    const n = Math.max(5, Math.round((TAU * Math.cos(phi)) / (dPhi * 1.35)));
    const decalage = (k % 2) * (Math.PI / n);
    for (let i = 0; i < n; i++) {
      const th = (i / n) * TAU + decalage;
      const d = Math.abs(((th - entree + Math.PI) % TAU + TAU) % TAU - Math.PI);
      if (k < 2 && d < 0.36) continue;                    // l'ouverture de l'entrée
      z.set(Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th));
      x.set(Math.sin(th), 0, -Math.cos(th));                // « droite » vue de dehors : la carte se lit à l'endroit
      y.crossVectors(z, x);                                // « haut » le long du dôme
      base.makeBasis(x, y, z);
      const largeur = ((TAU * R * Math.cos(phi)) / n) * 1.075;
      blocs.push({
        pos: z.clone().multiplyScalar(R), quat: new THREE.Quaternion().setFromRotationMatrix(base),
        taille: new THREE.Vector3(largeur, R * dPhi * 1.07, 0.36), normale: z.clone(), anneau: k, tunnel: false,
      });
    }
  }
  // La clé de voûte.
  blocs.push({
    pos: new THREE.Vector3(0, R * Math.sin(phiMax + dPhi * 0.35), 0),
    quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)),
    taille: new THREE.Vector3(R * 0.53, R * 0.53, 0.36), normale: new THREE.Vector3(0, 1, 0), anneau: K, tunnel: false,
  });
  // Le tunnel d'entrée : trois arches de cinq blocs.
  const rt = 0.66, L = 0.5, z0 = R * 0.83;
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) / 5) * Math.PI;
      z.set(Math.cos(a), Math.sin(a), 0);
      x.set(0, 0, 1);
      y.crossVectors(z, x);
      base.makeBasis(x, y, z);
      blocs.push({
        pos: new THREE.Vector3(Math.cos(a) * rt, Math.sin(a) * rt, z0 + (j + 0.5) * L),
        quat: new THREE.Quaternion().setFromRotationMatrix(base),
        taille: new THREE.Vector3(L * 0.99, ((rt * Math.PI) / 5) * 1.2, 0.32), normale: z.clone(), anneau: K + 1, tunnel: true,
      });
    }
  }
  return blocs;
}

/** Bruit doux, sans dépendance, pour les crêtes des montagnes et la neige du sol. */
function bruit(t: number, graine: number): number {
  const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  const h = (n: number) => { const s = Math.sin((n + graine * 57.13) * 127.1) * 43758.5453; return s - Math.floor(s); };
  return h(i) * (1 - u) + h(i + 1) * u;
}
function fbm(t: number, graine: number): number {
  let v = 0, a = 0.5, f = 1;
  for (let o = 0; o < 5; o++) { v += a * bruit(t * f, graine + o * 13); f *= 2.03; a *= 0.5; }
  return v;
}

/** Une chaîne de montagnes tout autour de la scène (pas de bord visible quand la caméra tourne). */
function anneauMontagnes(rayon: number, hauteur: number, graine: number, segments = 360): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const k = 4.2;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * TAU, w = i / segments;
    const n = fbm(k * a, graine) * (1 - w) + fbm(k * (a - TAU), graine) * w;
    const crete = 1 - Math.abs(2 * n - 1);
    const h = hauteur * (0.28 + 0.72 * Math.pow(crete, 1.7));
    pos.push(Math.cos(a) * rayon, -1, Math.sin(a) * rayon, Math.cos(a) * rayon, h, Math.sin(a) * rayon);
  }
  for (let i = 0; i < segments; i++) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

function texturePoint(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.35, 'rgba(255,255,255,0.7)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Coupe un texte en lignes qui tiennent dans la largeur ; « … » quand il déborde. */
function lignes(g: CanvasRenderingContext2D, texte: string, largeur: number, max: number): string[] {
  const mots = texte.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const res: string[] = [];
  let cur = '', i = 0;
  for (; i < mots.length; i++) {
    const mot = mots[i]!;
    const essai = cur ? `${cur} ${mot}` : mot;
    if (!cur || g.measureText(essai).width <= largeur) { cur = essai; continue; }
    res.push(cur);
    cur = mot;
    if (res.length === max) break;
  }
  const deborde = i < mots.length;
  if (!deborde && cur) res.push(cur);
  const ajuster = (l: string, forcer: boolean) => {
    if (!forcer && g.measureText(l).width <= largeur) return l;
    let x = l;
    while (x.length > 1 && g.measureText(`${x}…`).width > largeur) x = x.slice(0, -1);
    return `${x.trimEnd()}…`;
  };
  return res.map((l, k) => ajuster(l, deborde && k === res.length - 1));
}

/** La petite carte d'une offre, dessinée pour être prise dans la glace. */
type Marque = 'neuve' | 'vue' | 'simple';
const ACCENT: Record<Marque, string> = { neuve: '#ff6fa8', vue: '#ffc46b', simple: '#61faff' };
const ETIQUETTE: Record<Marque, string> = { neuve: 'NOUVELLE', vue: 'VUE RÉCEMMENT', simple: 'OFFRE' };
function carteOffre(o: OffreAnalysee, marque: Marque): THREE.CanvasTexture {
  const W = 320, H = 224;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const acc = ACCENT[marque];
  const arrondi = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  };
  arrondi(8, 8, W - 16, H - 16, 24);
  const fond = g.createLinearGradient(0, 0, 0, H);
  // Une offre déjà ouverte se reconnaît de loin : toute la carte prend la chaleur de l'ambre.
  if (marque === 'vue') { fond.addColorStop(0, '#6a4210'); fond.addColorStop(1, '#2a1706'); }
  else { fond.addColorStop(0, '#074598'); fond.addColorStop(1, '#120c4b'); }
  g.fillStyle = fond; g.fill();
  g.lineWidth = 10; g.strokeStyle = acc; g.shadowColor = acc; g.shadowBlur = 16; g.stroke(); g.shadowBlur = 0;
  const m = 28, larg = W - m * 2;
  const ville = (o.lieu.ville ?? o.lieu.pays ?? '').trim();
  g.fillStyle = acc;
  g.font = '700 19px "Space Grotesk", system-ui, sans-serif';
  g.fillText(lignes(g, `${ETIQUETTE[marque]}${ville ? ` · ${ville.toUpperCase()}` : ''}`, larg, 1)[0] ?? '', m, 46);
  // Le studio en grand (lisible même de loin) : la taille s'adapte au mot le plus long.
  const studioTexte = propre(o.entreprise);
  let taille = 54;
  for (; taille > 34; taille -= 4) {
    g.font = `400 ${taille}px "Instrument Serif", Georgia, serif`;
    if (Math.max(0, ...studioTexte.split(/\s+/).map(mot => g.measureText(mot).width)) <= larg) break;
  }
  g.font = `400 ${taille}px "Instrument Serif", Georgia, serif`;
  g.fillStyle = '#ffffff';
  const studio = lignes(g, studioTexte, larg, 2);
  const y1 = 56 + taille * 0.8, pasLigne = taille * 0.92;
  studio.forEach((l, i) => g.fillText(l, m, y1 + i * pasLigne));
  g.fillStyle = '#d4e9fb';
  g.font = '600 22px "Space Grotesk", system-ui, sans-serif';
  const yTitre = y1 + (studio.length - 1) * pasLigne + 34;
  const titre = lignes(g, propre(o.titre), larg, Math.max(1, Math.floor((206 - yTitre) / 27) + 1));
  titre.forEach((l, i) => g.fillText(l, m, yTitre + i * 27));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

interface Api { majOffres: (o: OffreAnalysee[], depuis: string | null, vues: string[]) => void; basculer: () => void; }
interface Props { offres: OffreAnalysee[]; depuisVisite: string | null }

function Igloo({ offres, depuisVisite, hd, catalogue }: Props & { hd:boolean;catalogue:OffreAnalysee[] }) {
  const boite = useRef<HTMLDivElement | null>(null);
  const bulle = useRef<HTMLDivElement | null>(null);
  const toile = useRef<HTMLDivElement | null>(null);
  const api = useRef<Api | null>(null);
  const [repli, setRepli] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [lecture, setLecture] = useState(false);
  const offresRef = useRef(offres);
  offresRef.current = offres;
  const depuisRef = useRef(depuisVisite);
  depuisRef.current = depuisVisite;
  // Les offres ouvertes récemment (ce navigateur) : briques ambrées devant, et l'étagère « Vues récemment ».
  const [consultees, setConsultees] = useState<Consultee[]>(lireConsultees);
  useEffect(() => {
    const relire = () => setConsultees(lireConsultees());
    window.addEventListener(EVENEMENT_CONSULTEES, relire);
    window.addEventListener('storage', relire);
    window.addEventListener('hashchange', relire);
    return () => { window.removeEventListener(EVENEMENT_CONSULTEES, relire); window.removeEventListener('storage', relire); window.removeEventListener('hashchange', relire); };
  }, []);
  const idsVues = consultees.map(c => c.id).join('|');
  const vuesRef = useRef<string[]>([]);
  vuesRef.current = idsVues ? idsVues.split('|') : [];

  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tactile = !window.matchMedia('(hover: hover)').matches;
    const petit = Math.min(window.innerWidth, window.innerHeight) < 700 || (navigator.hardwareConcurrency ?? 8) <= 4;
    const leger = !hd;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: hd || !petit, powerPreference: 'high-performance' });
    } catch {
      setRepli(true);
      return;
    }
    if (!hd) renderer.setPixelRatio(dprScene(1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    (toile.current ?? el).appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(new THREE.Color('#143184'), 0.019);
    const jetables: Array<{ dispose: () => void }> = [];
    const garder = <T extends { dispose: () => void }>(o: T): T => { jetables.push(o); return o; };

    // Les reflets de l’environnement sont réservés au mode haute résolution.
    if (!leger) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = env;
      garder(env); garder(pmrem);
    }

    // Ciel : dégradé de nuit et aurore qui ondule, juste au-dessus des montagnes.
    const ciel = new THREE.Mesh(
      garder(new THREE.SphereGeometry(80, 48, 24)),
      garder(new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { uTemps: { value: 0 } },
        vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `
          uniform float uTemps; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir); float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 horizon = vec3(0.065, 0.205, 0.526); vec3 haut = vec3(0.02, 0.014, 0.14);
            vec3 c = mix(horizon, haut, smoothstep(0.47, 0.92, h));
            float ang = atan(d.z, d.x);
            float bande = smoothstep(-0.02, 0.1, d.y) * (1.0-smoothstep(0.23, 0.56, d.y));
            float rideau = pow(max(0.0, sin(ang * 7.0 + sin(d.y * 12.0 + uTemps * 0.35) * 1.6 + uTemps * 0.07)), 3.0);
            float voile = 0.55 + 0.45 * sin(ang * 3.0 - uTemps * 0.11);
            c += vec3(0.12, 0.95, 0.78) * (0.22+rideau) * bande * (0.53+voile) * 0.78;
            c += vec3(0.95, 0.32, 0.62) * rideau * bande * smoothstep(0.16, 0.32, d.y) * 0.3;
            float ondulation=sin(ang*11.0+uTemps*.18)*.044+sin(ang*4.0+uTemps*.2)*.08;
            float pli=abs(d.y-.116-ondulation);
            float rayons=.81+.19*sin(ang*295.0+sin(d.y*11.0+uTemps*.24));
            c+=vec3(.08,.86,.66)*exp(-pli*24.0)*rayons;
            c+=vec3(.54,.14,.86)*exp(-abs(pli-.078)*32.0)*bande;
            gl_FragColor = vec4(c, 1.0);
          }`,
      })),
    );
    scene.add(ciel);

    // Montagnes dans la brume (trois plans).
    ([[26, 2.8, 3, '#071942'], [34, 4.4, 7, '#143375'], [46, 6.8, 11, '#3952ba']] as const).forEach(([r, h, g, c]) => {
      scene.add(new THREE.Mesh(garder(anneauMontagnes(r, h, g)), garder(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }))));
    });

    // Deux crêtes boisées. Les silhouettes et leur manteau partagent un seul appel de rendu.
    const nbPins = petit ? 126 : 228;
    const foret = garder(new THREE.InstancedMesh(
      garder(new THREE.ConeGeometry(1,1,6)),
      garder(new THREE.MeshBasicMaterial()), nbPins*6,
    ));
    const branche = new THREE.Object3D();
    const pigment = new THREE.Color();
    for(let i=0;i<nbPins;i++){
      const a=i*2.39996, r=15+7*(.5+.5*Math.sin(i*13.7));
      const h=1.38+1.12*fbm(4*a,21)+.99*Math.cos(i*3.47);
      for(let j=0;j<6;j++){
        const niveau=Math.floor(j/2), neige=j%2;
        const rayon=h*(.223-.046*niveau)*(neige ? .86:1);
        branche.position.set(Math.sin(a)*r,h*(.18+niveau*.21+neige*.048)-.16,Math.cos(a)*r);
        branche.scale.set(rayon,h*(.61-neige*.059),rayon);
        branche.rotation.y = a;
        branche.updateMatrix();
        foret.setMatrixAt(i*6+j,branche.matrix);
        foret.setColorAt(i*6+j,pigment.set(neige ? (r>16?'#4066a2':'#648ccc') : '#11234a'));
      }
    }
    scene.add(foret);

    // Sol de neige, doucement bosselé, plat autour de l'igloo.
    const sol = garder(new THREE.PlaneGeometry(90, 90, 120, 120));
    const sp = sol.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const px = sp.getX(i), py = sp.getY(i), r = Math.hypot(px, py);
      const plat = THREE.MathUtils.smoothstep(r, 3.4, 7);
      sp.setZ(i, (fbm(px * 0.18 + 3, 2) * 0.9 + fbm(py * 0.21, 5) * 0.6 - 0.75) * plat);
    }
    sol.computeVertexNormals();
    const solMesh = new THREE.Mesh(sol, garder(new THREE.MeshStandardMaterial({ color: '#699fff', roughness: 0.95, metalness: 0, envMapIntensity: 0.35 })));
    solMesh.rotation.x = -Math.PI / 2;
    scene.add(solMesh);

    // Lumières : lune froide, ciel, et la lanterne ambrée à l'intérieur.
    scene.add(new THREE.HemisphereLight('#9cc0ef', '#1d2840', 0.55));
    const lune = new THREE.DirectionalLight('#91eaff', 1.3);
    lune.position.set(-6, 9, 5);
    scene.add(lune);
    const reflet=new THREE.DirectionalLight('#9764ff',1.72);
    reflet.position.set(6,3,-4);scene.add(reflet);
    const rive=new THREE.PointLight('#29ffe2',23,9,2);
    rive.position.set(-2.7,1.3,1.2);scene.add(rive);
    const lanterne = new THREE.PointLight('#ffc58a', 40, 9, 2);
    lanterne.position.set(0, 0.75, 0.2);
    scene.add(lanterne);
    const flamme = new THREE.Mesh(garder(new THREE.SphereGeometry(0.16, 20, 12)), garder(new THREE.MeshBasicMaterial({ color: '#ffe7c4', toneMapped: false })));
    flamme.position.copy(lanterne.position);
    scene.add(flamme);
    // Intérieur éclairé par la lanterne : la glace s'illumine de l'intérieur.
    const R = 2;
    const dedans = new THREE.Mesh(garder(new THREE.SphereGeometry(R - 0.095, 32, 16, 0, TAU, 0, Math.PI / 2)), garder(new THREE.MeshStandardMaterial({ color: '#c9def4', roughness: 1, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.15 })));
    scene.add(dedans);
    const porte = new THREE.Mesh(garder(new THREE.CircleGeometry(0.5, 28, 0, Math.PI)), garder(new THREE.MeshBasicMaterial({ color: '#0a1526' })));
    porte.position.set(0, 0.02, R - .065);
    scene.add(porte);
    const degrade = (stops: Array<[number, string]>) => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d')!; const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [o, col] of stops) d.addColorStop(o, col);
      g.fillStyle = d; g.fillRect(0, 0, 128, 128);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return garder(tx);
    };
    const ombre = new THREE.Mesh(garder(new THREE.PlaneGeometry(7.5, 7.5)), garder(new THREE.MeshBasicMaterial({ map: degrade([[0, 'rgba(8,18,36,0.6)'], [0.45, 'rgba(8,18,36,0.32)'], [1, 'rgba(8,18,36,0)']]), transparent: true, depthWrite: false })));
    ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.012;
    scene.add(ombre);
    const flaque = new THREE.Mesh(garder(new THREE.PlaneGeometry(3.2, 3.2)), garder(new THREE.MeshBasicMaterial({ map: degrade([[0, 'rgba(255,190,120,0.55)'], [1, 'rgba(255,190,120,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    flaque.rotation.x = -Math.PI / 2; flaque.position.set(0, 0.02, R * 0.83 + 1.9);
    scene.add(flaque);

    // Deux balises à l’entrée du tunnel, une seule texture de lueur.
    const ambre = degrade([[0,'#fffada'],[.18,'#ffc075c7'],[1,'#ff912500']]);
    const seuil = new THREE.Group();
    const bois = garder(new THREE.MeshStandardMaterial({color:'#4c3347'}));
    const feu = garder(new THREE.MeshBasicMaterial({color:'#fff1ab'}));
    const pied = garder(new THREE.CylinderGeometry(.036,.054,.4,6));
    const cage = garder(new THREE.CylinderGeometry(.075,.067,.19,6));
    const chapeau = garder(new THREE.ConeGeometry(.123,.14,6));
    const lueur = garder(new THREE.SpriteMaterial({map:ambre,blending:THREE.AdditiveBlending,depthWrite:false}));
    for (const sens of [-1,1]) {
      const lampe = new THREE.Group();
      lampe.position.set(sens*.67,0,3.35);
      const mat = new THREE.Mesh(pied,bois), vitre = new THREE.Mesh(cage,feu), toit=new THREE.Mesh(chapeau,bois);
      const reflet = new THREE.Sprite(lueur);
      mat.position.y=.2; vitre.position.y=.48; toit.position.y=.64;
      reflet.position.set(0,.48,.08); reflet.scale.setScalar(.78);
      lampe.add(mat, vitre, toit, reflet);
      seuil.add(lampe);
    }
    scene.add(seuil);

    // Les blocs de glace.
    const blocs = blocsIgloo(R);
    const N = blocs.length;
    // La neige tassée occulte les pierres de l'autre côté du dôme.
    const glace = garder(leger
      ? new THREE.MeshPhongMaterial({ color: '#b7e5ff', shininess: 21, specular: '#94ceef' })
      : new THREE.MeshPhysicalMaterial({
          color: '#c4eaff', roughness: 0.72, clearcoat: 0.19, clearcoatRoughness: 0.32,
          envMapIntensity: 0.38, specularIntensity: 0.45,
        }));
    const geoBloc = garder(new RoundedBoxGeometry(1, 1, 1, petit ? 1 : 2, 0.1));
    const murs = new THREE.InstancedMesh(geoBloc, glace, N);
    murs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    murs.frustumCulled = false;
    murs.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 16);
    scene.add(murs);

    // Les cartes sont serties sur la face extérieure de chaque brique.
    const geoCarte = garder(new THREE.PlaneGeometry(1, 1));
    // Place de la carte dans son cube : au cœur de la glace, ou sortie devant quand on la lit (nette, sans reflets).
    const localCarte = new THREE.Matrix4(), posCarte = new THREE.Vector3(), rotCarte = new THREE.Quaternion(), tailleCarte = new THREE.Vector3();
    // La glace bleue mange le rose : on ravive les cartes prises dans la glace pour qu'elles gardent leur couleur.
    const eclatNeuve = new THREE.Color(1.55, 1.15, 1.25), eclatVue = new THREE.Color(1.6, 1.3, 0.9), eclat = new THREE.Color(1.25, 1.1, 1.05), blanc = new THREE.Color(1, 1, 1);
    let cartes: THREE.Mesh[] = [];
    const viderCartes = () => {
      for (const c of cartes) {
        scene.remove(c);
        const mat = c.material as THREE.MeshBasicMaterial;
        mat.map?.dispose(); mat.dispose();
      }
      cartes = [];
    };

    // Le cœur de cristal (visible quand les offres lévitent).
    const cristal = new THREE.Mesh(garder(new THREE.IcosahedronGeometry(0.62, 0)), glace);
    cristal.position.set(0, 1.95, 0);
    cristal.scale.setScalar(0.001);
    scene.add(cristal);
    const cristalCoeur = new THREE.Mesh(garder(new THREE.OctahedronGeometry(0.26, 0)), garder(new THREE.MeshBasicMaterial({ color: '#ff7ab4', toneMapped: false })));
    cristal.add(cristalCoeur);
    const halo = new THREE.Sprite(garder(new THREE.SpriteMaterial({ map: degrade([[0, 'rgba(255,214,232,0.95)'], [0.25, 'rgba(255,120,180,0.45)'], [1, 'rgba(255,120,180,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })));
    halo.scale.setScalar(2.8);
    scene.add(halo);

    // Neige qui tombe.
    const nbNeige = petit ? 450 : 900;
    const neigePos = new Float32Array(nbNeige * 3);
    const neigeVit = new Float32Array(nbNeige);
    for (let i = 0; i < nbNeige; i++) {
      neigePos[i * 3] = (Math.random() - 0.5) * 22; neigePos[i * 3 + 1] = Math.random() * 9; neigePos[i * 3 + 2] = (Math.random() - 0.5) * 22;
      neigeVit[i] = 0.25 + Math.random() * 0.55;
    }
    const geoNeige = garder(new THREE.BufferGeometry());
    geoNeige.setAttribute('position', new THREE.BufferAttribute(neigePos, 3));
    const flocon = garder(texturePoint());
    const neige = new THREE.Points(geoNeige, garder(new THREE.PointsMaterial({ size: 0.07, map: flocon, transparent: true, opacity: 0.9, depthWrite: false, color: '#ffffff' })));
    scene.add(neige);

    // Caméra : tourne lentement ; on peut la faire pivoter (souris ou glisser du doigt).
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    const cible = new THREE.Vector3(0, 1.3, 0.2);
    const vise = new THREE.Vector3();
    let dist = 8.4, tg = 0.36;
    const az = -0.42, elev = 0.13;
    let azMain = 0, elMain = 0;
    const redimensionner = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      if(hd)renderer.setPixelRatio(Math.min(2.25,Math.sqrt(1760000 / Math.max(1,w*h)),Math.max(1.75,window.devicePixelRatio || 1)));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      tg = Math.tan(THREE.MathUtils.degToRad(19)) * camera.aspect;
      dist = Math.max(8.35, 3.0 / tg);
    };
    redimensionner();
    const ro = new ResizeObserver(redimensionner);
    ro.observe(el);

    // État de chaque bloc : pose courante (position, rotation, taille), départ, tempo.
    const cur = blocs.map(b => ({ p: b.pos.clone(), q: b.quat.clone(), s: b.taille.clone() }));
    const dep = blocs.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }));
    const t0 = new Float32Array(N), duree = new Float32Array(N);
    const levee = new Float32Array(N), gonfle = new Float32Array(N), rappr = new Float32Array(N);
    const hasard = blocs.map((_, i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); });
    let etat: Etat = reduit ? 'igloo' : 'assemblage';
    const horloge = new THREE.Clock();
    const maintenant = () => horloge.getElapsedTime();

    // Offres → blocs. Les plus récentes sur la face qu'on voit d'abord.
    let blocOffre = new Int32Array(N).fill(-1);
    let rangSimple = new Int32Array(N).fill(0);
    let nbSimples = N, nbEtages = 2, parEtage = 1, rayonOffres = 2.3, yCristal = 1.95, yHaut = 3.6;
    let offreDeBloc: OffreAnalysee[] = [];
    let neuve: boolean[] = [];
    let vue: boolean[] = [];
    let signature = '';
    const teinte = new THREE.Color();
    const majOffres = (liste: OffreAnalysee[], depuis: string | null, vues: string[], forcer = false) => {
      const jour = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
      // Les offres vues récemment d'abord (la dernière ouverte en tête), puis les plus récentes.
      const rangVue = new Map(vues.map((id, r) => [id, r]));
      const tri = liste.filter(o => o.origine !== 'exemple').slice().sort((a, b) => {
        const ra = rangVue.get(a.id), rb = rangVue.get(b.id);
        if (ra !== undefined || rb !== undefined) return (ra ?? 99) - (rb ?? 99);
        return b.dateCollecte.localeCompare(a.dateCollecte);
      });
      const face = new THREE.Vector3(0.32, 0.1, 1).normalize();
      const visibles = blocs.map((b, i) => ({ i, s: b.tunnel ? -9 : b.normale.dot(face) - b.anneau * 0.04 })).filter(x => x.s > -9).sort((a, b) => b.s - a.s);
      const M = Math.min(tri.length, visibles.length, MAX_CARTES);
      const estVue = tri.slice(0, M).map(o => rangVue.has(o.id));
      const estNeuve = tri.slice(0, M).map((o, k) => !estVue[k] && (depuis ? o.dateCollecte > depuis : jour(o.dateCollecte) <= 1));
      const sig = tri.slice(0, M).map((o, k) => `${o.id}:${estVue[k] ? 2 : estNeuve[k] ? 1 : 0}`).join('|');
      if (sig === signature && !forcer) return;
      signature = sig;
      const pas = visibles.length >= M * 2 ? 2 : 1;
      blocOffre = new Int32Array(N).fill(-1);
      offreDeBloc = tri.slice(0, M);
      neuve = estNeuve;
      vue = estVue;
      // Les offres vues récemment : briques ambrées rangées côte à côte, à hauteur d'yeux, face à la caméra
      // (pas derrière le tunnel), pour les retrouver d'un coup d'œil.
      const nbVues = estVue.filter(Boolean).length;
      const regard = new THREE.Vector3(-0.41, 0.22, 0.89).normalize();
      const places = blocs
        .map((b, i) => ({ i, s: b.tunnel || b.anneau < 1 || b.anneau > 3 || Math.abs(Math.atan2(b.normale.x, b.normale.z)) < 0.45 ? -9 : b.normale.dot(regard) }))
        .filter(x => x.s > -9).sort((a, b) => b.s - a.s);
      const pris = new Set<number>();
      for (let k = 0; k < nbVues && k < places.length; k++) { blocOffre[places[k]!.i] = k; pris.add(places[k]!.i); }
      let j = 0;
      for (let k = pris.size; k < M; k++) {
        let place = -1;
        while (j * pas < visibles.length) { const c = visibles[j * pas]!.i; j++; if (!pris.has(c)) { place = c; break; } }
        if (place < 0) place = visibles.find(v => !pris.has(v.i))?.i ?? -1;
        if (place < 0) break;
        blocOffre[place] = k; pris.add(place);
      }
      // Les offres lévitent sur deux étages (plus s'il y en a beaucoup), les autres blocs au-dessus.
      nbEtages = Math.min(4, Math.max(2, Math.ceil(M / 16)));
      parEtage = Math.max(1, Math.ceil(M / nbEtages));
      rayonOffres = Math.max(2.1, (parEtage * 1.12) / TAU);
      yCristal = Y_BAS + ((nbEtages - 1) * PAS_Y) / 2;
      yHaut = Y_BAS + (nbEtages - 1) * PAS_Y + 1.15;
      rangSimple = new Int32Array(N).fill(0);
      nbSimples = 0;
      for (let i = 0; i < N; i++) {
        const k = blocOffre[i]!;
        if (k < 0) rangSimple[i] = nbSimples++;
        teinte.set(k < 0 ? '#c9e4fb' : vue[k] ? '#ffbe73' : neuve[k] ? '#ffe3ee' : '#f2fbff');
        murs.setColorAt(i, teinte);
      }
      if (murs.instanceColor) murs.instanceColor.needsUpdate = true;
      viderCartes();
      for (let k = 0; k < M; k++) {
        const mat = new THREE.MeshBasicMaterial({ map: carteOffre(offreDeBloc[k]!, vue[k] ? 'vue' : neuve[k] ? 'neuve' : 'simple'), alphaTest: 0.5, toneMapped: false, fog: false });
        const carte = new THREE.Mesh(geoCarte, mat);
        carte.matrixAutoUpdate = false;
        carte.frustumCulled = false;
        scene.add(carte);
        cartes.push(carte);
      }
    };
    majOffres(offresRef.current, depuisRef.current, vuesRef.current);
    // Les polices du site arrivent parfois après la scène : on redessine les cartes une fois prêtes.
    let actif = true;
    if (document.fonts?.load) {
      Promise.all([document.fonts.load('400 54px "Instrument Serif"'), document.fonts.load('700 19px "Space Grotesk"'), document.fonts.load('600 22px "Space Grotesk"')])
        .then(() => { if (actif) majOffres(offresRef.current, depuisRef.current, vuesRef.current, true); })
        .catch(() => { /* polices de secours */ });
    }

    // Interaction (déclarée tôt : les poses en dépendent).
    let survol = -1, approche = -1;
    let lectureCourante = false;
    const majLecture = (v: boolean) => { if (v !== lectureCourante) { lectureCourante = v; setLecture(v); } };
    let phase = 0, vitesse = 1;

    // Poses.
    const zz = new THREE.Vector3(), xx = new THREE.Vector3(), yy = new THREE.Vector3(), mm = new THREE.Matrix4(), qq = new THREE.Quaternion();
    const axeZ = new THREE.Vector3(0, 0, 1), haut = new THREE.Vector3(0, 1, 0), devant = new THREE.Vector3(), origine = new THREE.Vector3();
    const posAnneau = (i: number, t: number, p: THREE.Vector3, q: THREE.Quaternion, s: THREE.Vector3) => {
      const tt = reduit ? 0 : t;
      const k = blocOffre[i]!;
      if (k >= 0) {
        // Les offres lévitent autour du cristal et se tournent vers toi.
        const etage = k % nbEtages, rang = Math.floor(k / nbEtages);
        const a = (rang / parEtage) * TAU + etage * (Math.PI / parEtage) + phase;
        p.set(Math.cos(a) * rayonOffres, Y_BAS + etage * PAS_Y + 0.07 * Math.sin(tt * 1.3 + k), Math.sin(a) * rayonOffres);
        s.copy(TAILLE_LEVITATION);
        const go = gonfle[i]!, ra = rappr[i]!;
        if (go > 0.001) {
          // Survol à la souris : l'offre avance un peu et grossit.
          devant.copy(camera.position).sub(p).normalize();
          p.addScaledVector(devant, 0.65 * go);
          s.multiplyScalar(1 + 0.24 * go);
        }
        if (ra > 0.001) {
          // Toucher : l'offre vient devant toi, assez grande pour être lue.
          const dCarte = Math.max(5.1, 5.5 / camera.aspect);
          devant.copy(vise).sub(camera.position).normalize().multiplyScalar(dCarte).add(camera.position);
          devant.y += 0.12;
          p.lerp(devant, ra);
          s.multiplyScalar(1 + 1.5 * ra);
        }
        // Comme un manège, mais chaque carte reste tournée vers toi, même au fond de l'anneau (sinon on n'y voit
        // que le dos gris de la glace) ; tout à fait de face dès qu'on la survole ou qu'on la touche.
        devant.copy(camera.position).sub(p).normalize();
        const w = 0.82 + 0.18 * Math.max(go, ra);
        zz.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(1 - w).addScaledVector(devant, w);
        if (zz.lengthSq() < 1e-6) zz.copy(devant);
        mm.lookAt(zz.normalize(), origine, haut);
        q.setFromRotationMatrix(mm).multiply(qq.setFromAxisAngle(axeZ, Math.sin(tt * 0.8 + k) * 0.06 * (1 - Math.max(go, ra))));
        return;
      }
      // Les autres blocs tournent plus haut, dans l'autre sens.
      const j = rangSimple[i]!, P = Math.max(1, nbSimples);
      const a = (j / P) * TAU - tt * 0.07;
      const r = rayonOffres + 1.2 + 0.25 * Math.sin(j * 1.7);
      p.set(Math.cos(a) * r, yHaut + 0.22 * Math.sin(a * 3 + tt * 0.8) + 0.14 * Math.sin(j * 2.3), Math.sin(a) * r);
      zz.set(Math.cos(a), 0, Math.sin(a)); xx.set(-Math.sin(a), 0, Math.cos(a)); yy.crossVectors(zz, xx);
      q.setFromRotationMatrix(mm.makeBasis(xx, yy, zz)).multiply(qq.setFromAxisAngle(axeZ, Math.sin(j * 1.3 + tt * 0.6) * 0.35));
      s.copy(blocs[i]!.taille).multiplyScalar(0.8);
    };
    const posDome = (i: number, p: THREE.Vector3, q: THREE.Quaternion, s: THREE.Vector3) => {
      const b = blocs[i]!;
      p.copy(b.pos).addScaledVector(b.normale, levee[i]!);
      q.copy(b.quat);
      s.copy(b.taille);
    };

    const lancer = (suivant: Etat) => {
      const t = maintenant();
      etat = suivant;
      approche = -1;
      majLecture(false);
      if (suivant === 'ouverture') {
        // Les offres les plus récentes arrivent face à toi.
        phase = Math.atan2(camera.position.z, camera.position.x) - 0.16;
        vitesse = 1;
      }
      for (let i = 0; i < N; i++) {
        dep[i]!.p.copy(cur[i]!.p); dep[i]!.q.copy(cur[i]!.q); dep[i]!.s.copy(cur[i]!.s);
        const b = blocs[i]!, h = hasard[i]!;
        if (reduit) { t0[i] = t; duree[i] = 0.001; continue; }
        if (suivant === 'assemblage') { t0[i] = t + 0.2 + b.anneau * 0.17 + h * 0.25; duree[i] = 1.05; }
        if (suivant === 'ouverture') { t0[i] = t + h * 0.4 + (blocOffre[i]! >= 0 ? 0.15 : 0); duree[i] = 1.45; }
        if (suivant === 'fermeture') { t0[i] = t + b.anneau * 0.09 + h * 0.22; duree[i] = 1.15; }
      }
    };
    if (!reduit) {
      // Départ : les blocs viennent de la brume.
      blocs.forEach((b, i) => {
        const h = hasard[i]!;
        cur[i]!.p.copy(b.pos).addScaledVector(b.normale, 6 + h * 6).add(new THREE.Vector3(0, 2.5 + h * 4, 0));
        cur[i]!.q.setFromEuler(new THREE.Euler(h * 6, h * 9, h * 4));
      });
      lancer('assemblage');
    }

    // Survol, clic, toucher, glisser.
    const lanceur = new THREE.Raycaster();
    const souris = new THREE.Vector2(9, 9);
    let aChercher = false, glisse = false, doigt = false, x0 = 0, y0 = 0, xPrec = 0, bouge = false;
    const ecran = new THREE.Vector3();
    const majBulle = () => {
      const b = bulle.current;
      if (!b) return;
      const k = survol >= 0 ? blocOffre[survol]! : -1;
      // L'offre amenée devant soi se lit directement : pas de bulle par-dessus.
      if (k < 0 || (approche >= 0 && survol === approche)) { b.classList.remove('est-visible'); el.style.cursor = glisse ? 'grabbing' : k < 0 ? 'grab' : 'pointer'; return; }
      const o = offreDeBloc[k]!;
      const lieu = [o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ');
      b.innerHTML = '';
      const em = document.createElement('em'); em.textContent = vue[k] ? 'Vue récemment' : neuve[k] ? '✦ Nouvelle offre' : 'Offre vérifiée';
      const s = document.createElement('b'); s.textContent = propre(o.entreprise);
      const ti = document.createElement('span'); ti.textContent = propre(o.titre);
      const li = document.createElement('small');
      const geste = tactile ? 'toucher encore pour ouvrir' : 'cliquer pour ouvrir';
      li.textContent = lieu ? `${lieu} · ${geste}` : geste;
      b.append(em, s, ti, li);
      b.classList.toggle('est-neuve', Boolean(neuve[k]));
      b.classList.toggle('est-vue', Boolean(vue[k]));
      b.classList.add('est-visible');
      el.style.cursor = 'pointer';
    };
    const placerBulle = () => {
      const b = bulle.current;
      if (!b || survol < 0 || blocOffre[survol]! < 0 || survol === approche) return;
      const c = cur[survol]!;
      const w = el.clientWidth, h = el.clientHeight;
      // Au-dessus du cube ; en dessous s'il n'y a pas la place.
      ecran.set(0, c.s.y * 0.5, 0).applyQuaternion(c.q).add(c.p).project(camera);
      const px = Math.min(w - 130, Math.max(130, (ecran.x * 0.5 + 0.5) * w));
      let py = (-ecran.y * 0.5 + 0.5) * h;
      const hb = b.offsetHeight || 96;
      if (py - hb - 12 < 4) {
        ecran.set(0, -c.s.y * 0.5, 0).applyQuaternion(c.q).add(c.p).project(camera);
        py = (-ecran.y * 0.5 + 0.5) * h;
        b.style.transform = `translate(${px}px, ${py}px) translate(-50%, 12px)`;
        return;
      }
      b.style.transform = `translate(${px}px, ${py}px) translate(-50%, calc(-100% - 12px))`;
    };
    const pointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const chercher = () => {
      lanceur.setFromCamera(souris, camera);
      // Les cartes d'abord : on touche ce qu'on voit, même une carte du fond aperçue à travers la glace.
      const hitCarte = lanceur.intersectObjects(cartes, false)[0];
      const kCarte = hitCarte ? cartes.indexOf(hitCarte.object as THREE.Mesh) : -1;
      let i = kCarte >= 0 ? blocOffre.indexOf(kCarte) : -1;
      if (i < 0) {
        const hit = lanceur.intersectObject(murs, false)[0];
        i = hit && typeof hit.instanceId === 'number' ? hit.instanceId : -1;
      }
      if (i !== survol) {
        survol = i;
        if (i >= 0 && blocOffre[i]! >= 0) playIceCrackHoverSound();
        majBulle();
      }
    };
    const ouvrirOffre = () => {
      const k = survol >= 0 ? blocOffre[survol]! : -1;
      if (k < 0) return false;
      playIceCrackClickSound();
      location.hash = `#offre/${offreDeBloc[k]!.id}`;
      return true;
    };
    const dansScene = (e: Event) => e.target instanceof Node && el.contains(e.target) && !(e.target instanceof Element && e.target.closest('button, a'));
    const surDown = (e: PointerEvent) => {
      if (!dansScene(e)) return;
      x0 = e.clientX; y0 = e.clientY; xPrec = e.clientX; bouge = false;
      if (e.pointerType === 'mouse' && e.button === 0) { glisse = true; el.style.cursor = 'grabbing'; }
      if (e.pointerType === 'touch') doigt = true;
    };
    const surMove = (e: PointerEvent) => {
      if (glisse) {
        if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 4) bouge = true;
        azMain -= (e.movementX || 0) * 0.006;
        elMain = Math.max(-0.12, Math.min(0.42, elMain + (e.movementY || 0) * 0.004));
      }
      if (doigt && e.pointerType === 'touch') {
        // Glisser horizontal : la scène tourne (le défilement vertical de la page reste libre).
        const dx = e.clientX - xPrec; xPrec = e.clientX;
        if (Math.abs(e.clientX - x0) > 8) bouge = true;
        if (bouge) azMain -= dx * 0.008;
      }
      if ((e.pointerType === 'mouse' || e.pointerType === 'pen') && (glisse || dansScene(e))) { pointer(e); aChercher = true; }
    };
    const surUp = (e: PointerEvent) => {
      const etaitGlisse = glisse;
      glisse = false;
      if (e.pointerType === 'touch') {
        const etaitDoigt = doigt;
        doigt = false;
        // Un défilement de la page (pointercancel) ou un glisser n'est pas un toucher.
        if (e.type === 'pointercancel' || !etaitDoigt || bouge || !dansScene(e)) return;
        const avant = survol;
        pointer(e); chercher();
        souris.set(9, 9);
        const estOffre = survol >= 0 && blocOffre[survol]! >= 0;
        if (estOffre && survol === avant) { ouvrirOffre(); return; }          // deuxième toucher : on ouvre
        approche = etat === 'anneau' && estOffre ? survol : -1;                // premier toucher : l'offre s'approche
        majLecture(approche >= 0);
        majBulle();
        return;
      }
      if (e.type === 'pointercancel' || !dansScene(e)) { if (etaitGlisse) majBulle(); return; }
      if (etaitGlisse && !bouge) ouvrirOffre();
      majBulle();
    };
    const surLeave = () => { if (!glisse && !tactile) { souris.set(9, 9); survol = -1; majBulle(); } };
    el.addEventListener('pointerdown', surDown);
    window.addEventListener('pointermove', surMove);
    window.addEventListener('pointerup', surUp);
    window.addEventListener('pointercancel', surUp);
    el.addEventListener('pointerleave', surLeave);

    api.current = {
      majOffres: (o, depuis, vues) => majOffres(o, depuis, vues),
      basculer: () => {
        survol = -1; majBulle();
        if (etat === 'igloo' || etat === 'assemblage') { lancer('ouverture'); setOuvert(true); playIceCrackClickSound(); }
        else { lancer('fermeture'); setOuvert(false); playIceCrackClickSound(); }
      },
    };

    // N'animer que lorsque la scène se voit.
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); }, { threshold: 0.01 });
    io.observe(el);

    const m = new THREE.Matrix4(), pDest = new THREE.Vector3(), qDest = new THREE.Quaternion(), sDest = new THREE.Vector3();
    let raf = 0, derniereImage = 0, precedent = 0, dernierRayon = 0, cumul = 0, nbImages = 0, bilan = 0;
    let dpr = renderer.getPixelRatio();
    const el0 = (v: number) => Math.max(0.04, Math.min(0.5, v));
    const image = () => {
      raf = requestAnimationFrame(image);
      if (!visible || document.hidden) return;
      // Cadence plafonnée sur téléphone (30 images/s), et scène figée pendant que le doigt fait défiler la page.
      const ms = performance.now();
      if (ms - derniereImage < pasScene(60) || (derniereImage > 0 && enDefilement(ms))) return;
      derniereImage = ms;
      const t = maintenant();
      const brut = t - precedent;
      const dt = Math.min(0.05, brut); precedent = t;
      cumul += brut; nbImages++;
      if (t - bilan > 2) {
        // Qualité adaptative : moins de pixels si l'appareil peine.
        if (!hd && nbImages > 0 && cumul / nbImages > 0.034 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); redimensionner(); }
        bilan = t; cumul = 0; nbImages = 0;
      }

      // Caméra (plus haute et plus loin quand les offres lévitent).
      const ouv = Math.min(1, Math.max(0, cristal.scale.x));
      const azT = az + (reduit ? 0 : Math.sin(t * 0.05) * (0.55 - 0.4 * ouv)) + azMain;
      const elT = el0(elev + elMain) + ouv * 0.12;
      const distAnneau = Math.max(9.6, (rayonOffres + 1.0) / tg);
      const d = dist + (distAnneau - dist) * ouv;
      vise.set(cible.x, cible.y + ouv * (yCristal - cible.y), cible.z * (1 - ouv));
      camera.position.set(vise.x + Math.sin(azT) * Math.cos(elT) * d, vise.y + Math.sin(elT) * d, vise.z + Math.cos(azT) * Math.cos(elT) * d);
      camera.lookAt(vise);

      // Survol et toucher : levée (igloo fermé), offre qui avance (souris) ou qui vient devant soi (doigt).
      const kLev = reduit ? 1 : Math.min(1, dt * 12), kGo = reduit ? 1 : Math.min(1, dt * 8), kRa = reduit ? 1 : Math.min(1, dt * 6);
      for (let i = 0; i < N; i++) {
        const offre = blocOffre[i]! >= 0, vise1 = i === survol && offre;
        levee[i] = levee[i]! + ((vise1 && etat === 'igloo' ? 0.16 : 0) - levee[i]!) * kLev;
        gonfle[i] = gonfle[i]! + ((vise1 && etat === 'anneau' && !tactile ? 1 : 0) - gonfle[i]!) * kGo;
        rappr[i] = rappr[i]! + ((i === approche && etat === 'anneau' ? 1 : 0) - rappr[i]!) * kRa;
      }
      // Le manège s'arrête pendant qu'on lit une offre.
      const arret = reduit || approche >= 0 || (!tactile && survol >= 0 && blocOffre[survol]! >= 0);
      vitesse += ((arret ? 0 : 1) - vitesse) * Math.min(1, dt * 3);
      phase += dt * 0.08 * vitesse;

      let fini = true;
      for (let i = 0; i < N; i++) {
        const c = cur[i]!;
        if (etat === 'anneau') posAnneau(i, t, c.p, c.q, c.s);
        else if (etat === 'igloo') posDome(i, c.p, c.q, c.s);
        else {
          if (etat === 'ouverture') posAnneau(i, t, pDest, qDest, sDest); else posDome(i, pDest, qDest, sDest);
          const e = Math.max(0, Math.min(1, (t - t0[i]!) / duree[i]!));
          if (e < 1) fini = false;
          const k = etat === 'assemblage' ? easeOut(e) : easeInOut(e);
          c.p.lerpVectors(dep[i]!.p, pDest, k);
          c.q.slerpQuaternions(dep[i]!.q, qDest, k);
          c.s.lerpVectors(dep[i]!.s, sDest, k);
        }
        m.compose(c.p, c.q, c.s);
        murs.setMatrixAt(i, m);
        const ko = blocOffre[i]!;
        const carte = ko >= 0 ? cartes[ko] : undefined;
        if (carte) {
          // La carte sort vite de la glace (avant que le cube ne grandisse) : elle reste nette pendant tout le geste.
          const sortie = Math.min(1, Math.max(gonfle[i]!, rappr[i]!) * 2.5);
          tailleCarte.set(0.66 + 0.22 * sortie, 0.62 + 0.24 * sortie, 1);
          localCarte.compose(posCarte.set(0, 0, 0.508 + 0.072 * sortie), rotCarte, tailleCarte);
          carte.matrix.multiplyMatrices(m, localCarte);
          carte.matrixWorldNeedsUpdate = true;
          (carte.material as THREE.MeshBasicMaterial).color.copy(vue[ko] ? eclatVue : neuve[ko] ? eclatNeuve : eclat).lerp(blanc, sortie);
        }
      }
      murs.instanceMatrix.needsUpdate = true;
      if (fini && etat === 'assemblage') etat = 'igloo';
      if (fini && etat === 'fermeture') etat = 'igloo';
      if (fini && etat === 'ouverture') etat = 'anneau';

      // Cœur de cristal et lanterne.
      const ouvre = etat === 'ouverture' || etat === 'anneau';
      cristal.scale.setScalar(cristal.scale.x + ((ouvre ? 1 : 0.001) - cristal.scale.x) * Math.min(1, dt * 3));
      cristal.rotation.y += dt * 0.4; cristal.rotation.x = Math.sin(t * 0.5) * 0.2;
      cristal.position.y = yCristal + Math.sin(t * 1.2) * 0.08;
      lanterne.intensity = (ouvre ? 70 : 40) * (1 + 0.08 * Math.sin(t * 2.1));
      const ouvC = Math.min(1, Math.max(0, cristal.scale.x));
      lanterne.position.set(0, 0.75 + (yCristal - 0.75) * ouvC, 0.2 * (1 - ouvC));
      flamme.position.copy(lanterne.position);
      halo.position.copy(cristal.position);
      halo.material.opacity = ouvC * (0.75 + 0.15 * Math.sin(t * 2.4));
      halo.visible = ouvC > 0.01;
      // Brume plus légère quand les offres lévitent : celles du fond restent nettes au lieu de griser.
      if (scene.fog instanceof THREE.FogExp2) scene.fog.density = 0.019 - 0.013 * ouvC;
      dedans.visible = etat === 'igloo';
      porte.visible = seuil.visible = etat === 'igloo';
      foret.visible = d < 14.5;
      foret.position.y = -4 * THREE.MathUtils.smoothstep(d, 13.4, 14.5);
      ombre.visible = flaque.visible = !ouvre;

      // Neige et aurore.
      if (!reduit) {
        for (let i = 0; i < nbNeige; i++) {
          let y = neigePos[i * 3 + 1]! - neigeVit[i]! * dt;
          if (y < 0) y += 9;
          neigePos[i * 3 + 1] = y;
          neigePos[i * 3] = neigePos[i * 3]! + Math.sin(t * 0.7 + i) * 0.003;
        }
        geoNeige.attributes.position!.needsUpdate = true;
        (ciel.material as THREE.ShaderMaterial).uniforms.uTemps!.value = t;
      }

      if (!tactile && souris.x < 2 && t - dernierRayon > 0.05) aChercher = true;
      if (aChercher) { aChercher = false; dernierRayon = t; chercher(); }
      placerBulle();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(image);

    return () => {
      actif = false;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      el.removeEventListener('pointerdown', surDown);
      window.removeEventListener('pointermove', surMove);
      window.removeEventListener('pointerup', surUp);
      window.removeEventListener('pointercancel', surUp);
      el.removeEventListener('pointerleave', surLeave);
      api.current = null;
      viderCartes();
      murs.dispose();
      for (const j of jetables) j.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [hd]);

  useEffect(() => { api.current?.majOffres(offres, depuisVisite, idsVues ? idsVues.split('|') : []); }, [offres, depuisVisite, idsVues]);

  const reelles = offres.filter(o => o.origine !== 'exemple');
  const parId = new Map(catalogue.map(o => [o.id, o]));
  const vuesPresentes = consultees.flatMap(c => { const o = parId.get(c.id); return o ? [{ o, le: c.le }] : []; });
  const idsPresents = new Set(vuesPresentes.map(v => v.o.id));
  const nbNeuves = reelles.filter(o => !idsPresents.has(o.id) && (depuisVisite ? o.dateCollecte > depuisVisite : Date.now() - new Date(o.dateCollecte).getTime() < 2 * 86400000)).length;
  const tactile = typeof window !== 'undefined' && !window.matchMedia('(hover: hover)').matches;

  const etagere = vuesPresentes.length > 0 && (
    <nav className="igloo-vues" aria-label="Offres vues récemment">
      <p className="igloo-vues-titre">Vues récemment</p>
      <ul>
        {vuesPresentes.map(({ o, le }) => (
          <li key={o.id}>
            <a className="igloo-brique" href={`#offre/${o.id}`}>
              <b>{propre(o.entreprise)}</b>
              <span>{propre(o.titre)}</span>
              <small>{depuisQuand(le)}</small>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
  if (repli) return <><IglooRepli total={reelles.length} />{etagere}</>;
  return (
    <>
    <div className="igloo" ref={boite}>
      <div className="igloo-toile" ref={toile} />
      <div className="igloo-legende">
        <strong>L’igloo des offres</strong>
        <span>{reelles.length} cartes sur les briques{nbNeuves > 0 ? <> · <b className="rose">{nbNeuves} nouvelle{nbNeuves > 1 ? 's' : ''} en rose</b></> : null}{vuesPresentes.length > 0 ? <> · <b className="ambre">{vuesPresentes.length} vue{vuesPresentes.length > 1 ? 's' : ''} récemment en ambre</b></> : null}</span>
      </div>
      <p className={`igloo-annonce${ouvert ? ' est-visible' : ''}`} aria-live="polite">
        {!ouvert ? '' : lecture
          ? <>Touche-la encore pour ouvrir l’annonce<small>Touche ailleurs pour la reposer</small></>
          : <>{reelles.length} cartes en lévitation<small>{tactile ? 'Touche une offre pour l’approcher · glisse pour tourner' : 'Survole une offre pour la lire · clique pour l’ouvrir'}</small></>}
      </p>
      <div className="igloo-bulle" ref={bulle} aria-hidden="true" />
      <button type="button" className="igloo-bouton" onClick={() => api.current?.basculer()} aria-pressed={ouvert}>
        <span aria-hidden="true">{ouvert ? '⌂' : '❄'}</span> {ouvert ? 'Refermer l’igloo' : 'Faire léviter les offres'}
      </button>
      <ul className="sr-only">
        {reelles.slice(0, MAX_CARTES).map(o => <li key={o.id}><a href={`#offre/${o.id}`}>{propre(o.entreprise)} — {propre(o.titre)}</a></li>)}
      </ul>
    </div>
    {etagere}
    </>
  );
}

function IglooRepli({ total }: { total: number }) {
  return (
    <div className="igloo igloo-repli" role="img" aria-label="L'igloo des offres">
      <p><strong>L’igloo des offres</strong>{total} vraies offres t’attendent dans la liste juste en dessous.</p>
    </div>
  );
}

/** Filet de sécurité : si la scène 3D plante, le reste du site continue de marcher. */
class GardeIgloo extends Component<{ total: number; children: ReactNode }, { erreur: boolean }> {
  override state = { erreur: false };
  static getDerivedStateFromError() { return { erreur: true }; }
  override render() { return this.state.erreur ? <IglooRepli total={this.props.total} /> : this.props.children; }
}


const capacite=Math.min(MAX_CARTES,blocsIgloo(2).filter(b=>!b.tunnel).length);
export default function IglooProtege(props: Props) {
  const [numero,ouvrir]=useState(0);
  const [categorie,choisir]=useState('Toutes');
  const [hd,affiner]=useState(()=>{try{return localStorage.getItem('kami-givre-hd')==='1'}catch{return false}});
  const catalogue=useMemo(()=>props.offres.filter(o=>o.origine!=='exemple' && (
    categorie==='France'?estOffreEnFrance(o):categorie==='À distance'?o.teletravail==='total':categorie==='Score ≥ 70 %'?o.analyse.score>=70:true
  )).sort((a,b)=>b.dateCollecte.localeCompare(a.dateCollecte)||(b.analyse?.score??0)-(a.analyse?.score??0)||a.id.localeCompare(b.id)),[categorie,props.offres]);
  const lot=hd?capacite:Math.min(36,capacite);
  const pages=Math.max(1,Math.ceil(catalogue.length/lot));
  const courant=Math.min(numero,pages-1);
  const cartes=useMemo(()=>catalogue.slice(courant*lot,courant*lot+lot),[catalogue,courant,lot]);
  return (
    <div className="glacier">
      <div className="glacier-filtres" role="group" aria-label="Offres dans la glace">
        {['Toutes','France','À distance','Score ≥ 70 %'].map(c=><button type="button" key={c} aria-pressed={c===categorie} onClick={()=>{choisir(c);ouvrir(0)}}>{c}</button>)}
      </div>
      {cartes.length?<GardeIgloo total={cartes.length}>
        <Igloo {...props} key={String(hd)} hd={hd} catalogue={catalogue} offres={cartes} />
      </GardeIgloo>:<p role="status">Aucune carte ici. Choisis une autre sélection.</p>}
      <div className="glacier-pager">
        <button type="button" aria-label="Lot précédent" disabled={!courant} onClick={()=>ouvrir(courant-1)}>←</button>
        <span aria-live="polite">{catalogue.length} offres · lot {courant+1} / {pages}</span>
        <button type="button" aria-label="Lot suivant" disabled={courant+1>=pages} onClick={()=>ouvrir(courant+1)}>→</button>
      </div>
      <button type="button" className="glacier-hd" aria-pressed={hd} onClick={()=>{ouvrir(Math.floor(courant*lot/(hd?Math.min(36,capacite):capacite)));affiner(!hd);try{localStorage.setItem('kami-givre-hd',hd?'0':'1')}catch{/* préférence temporaire */}}}>{hd?'Haute résolution · alléger':'Augmenter la résolution'}</button>
      <details className="glacier-liste"><summary>Lire les cartes de ce lot</summary>{cartes.map(o=><a key={o.id} href={'#offre/'+encodeURIComponent(o.id)}>{propre(o.entreprise)} · {propre(o.titre)}</a>)}</details>
    </div>
  );
}
