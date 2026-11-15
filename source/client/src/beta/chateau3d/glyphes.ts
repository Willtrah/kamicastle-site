/**
 * Gélatine Nexus : le château rendu en caractères.
 * Des points sont échantillonnés sur la face avant de chaque plaque (MeshSurfaceSampler),
 * puis chaque point dessine un caractère pris dans un atlas généré à l'exécution,
 * choisi dans le shader selon l'éclairage de sa normale et la clarté de la pièce.
 */
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Du plus vide au plus plein. */
export const RAMPE = ' .:-=+*#%@';

export interface SourceGlyphe {
  forme: THREE.Shape;
  /** Position de la plaque au repos, dans le repère de son ancre. */
  matrice: THREE.Matrix4;
  /** Clarté de la pièce, de 0 à 1. */
  clarte: number;
  /** Objet qui portera les glyphes (la racine du château, ou la charnière d'une porte). */
  ancre: THREE.Object3D;
}

export function creerAtlas(): THREE.CanvasTexture {
  const cellule = 64;
  const canvas = document.createElement('canvas');
  canvas.width = cellule * RAMPE.length;
  canvas.height = cellule;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${Math.round(cellule * 0.8)}px ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    [...RAMPE].forEach((c, i) => ctx.fillText(c, i * cellule + cellule / 2, cellule * 0.54));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

const VERTEX = /* glsl */`
uniform float uTaille;
uniform float uEchelle;
uniform float uRevele;
uniform vec3 uLumiere;
attribute vec3 aNormale;
attribute float aClarte;
attribute float aHasard;
varying float vIndex;
varying float vClarte;
varying float vVisible;
void main() {
  vec4 monde = modelMatrix * vec4(position, 1.0);
  vec4 mv = viewMatrix * monde;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uTaille * uEchelle / max(0.1, -mv.z);
  vec3 n = normalize(mat3(modelMatrix) * aNormale);
  float diffus = abs(dot(n, normalize(uLumiere)));
  float l = clamp(aClarte * (0.42 + 0.58 * diffus) + (aHasard - 0.5) * 0.16, 0.0, 0.999);
  vIndex = max(1.0, floor(l * 10.0));
  vClarte = l;
  vVisible = step(monde.y, uRevele);
}`;

const FRAGMENT = /* glsl */`
uniform sampler2D uAtlas;
uniform vec3 uCouleur;
uniform vec3 uCouleurSombre;
varying float vIndex;
varying float vClarte;
varying float vVisible;
void main() {
  if (vVisible < 0.5) discard;
  vec2 uv = vec2((gl_PointCoord.x + vIndex) / 10.0, 1.0 - gl_PointCoord.y);
  float a = texture2D(uAtlas, uv).a;
  if (a < 0.4) discard;
  gl_FragColor = vec4(mix(uCouleurSombre, uCouleur, vClarte), 1.0);
}`;

export function creerMateriauGlyphes(atlas: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uAtlas: { value: atlas },
      uTaille: { value: 0.085 },
      uEchelle: { value: 800 },
      uRevele: { value: 99 },
      uLumiere: { value: new THREE.Vector3(-0.45, 0.6, 0.66) },
      uCouleur: { value: new THREE.Color('#EEF3FF') },
      uCouleurSombre: { value: new THREE.Color('#5E79B8') },
    },
  });
}

function aire(g: THREE.BufferGeometry): number {
  const p = g.getAttribute('position');
  const ix = g.getIndex();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const n = ix ? ix.count : p.count;
  let s = 0;
  for (let i = 0; i < n; i += 3) {
    const i0 = ix ? ix.getX(i) : i, i1 = ix ? ix.getX(i + 1) : i + 1, i2 = ix ? ix.getX(i + 2) : i + 2;
    a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1); c.fromBufferAttribute(p, i2);
    s += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  return s;
}

/** Hasard reproductible : le même château d'une visite à l'autre. */
export function hasardFixe(graine = 7): () => number {
  let s = graine >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/**
 * Un nuage de points par ancre, environ `total` points en tout, répartis selon la surface.
 * Les nuages sont ajoutés à leur ancre ; la fonction rend la liste pour pouvoir les retirer.
 */
export function nuagesDeGlyphes(sources: SourceGlyphe[], total: number, materiau: THREE.ShaderMaterial): THREE.Points[] {
  const hasard = hasardFixe();
  const parAncre = new Map<THREE.Object3D, THREE.BufferGeometry[]>();
  for (const s of sources) {
    const g = new THREE.ShapeGeometry(s.forme, 6);
    g.applyMatrix4(s.matrice);
    const n = g.getAttribute('position').count;
    const couleurs = new Float32Array(n * 3).fill(s.clarte);
    g.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    g.deleteAttribute('uv');
    const liste = parAncre.get(s.ancre) ?? [];
    liste.push(g);
    parAncre.set(s.ancre, liste);
  }
  const fusions = [...parAncre].map(([ancre, liste]) => {
    const g = mergeGeometries(liste, false);
    for (const x of liste) x.dispose();
    return { ancre, g, aire: g ? aire(g) : 0 };
  });
  const aireTotale = fusions.reduce((s, f) => s + f.aire, 0) || 1;
  const nuages: THREE.Points[] = [];
  const pos = new THREE.Vector3(), nor = new THREE.Vector3(), col = new THREE.Color();
  for (const { ancre, g, aire: a } of fusions) {
    if (!g) continue;
    const n = Math.max(12, Math.round(total * a / aireTotale));
    // setRandomGenerator existe dans three 0.170 mais manque à ses types.
    const echantilleur = new MeshSurfaceSampler(new THREE.Mesh(g)) as MeshSurfaceSampler & {
      setRandomGenerator(f: () => number): MeshSurfaceSampler;
    };
    const echantillon = echantilleur.setRandomGenerator(hasard).build();
    const positions = new Float32Array(n * 3), normales = new Float32Array(n * 3);
    const clartes = new Float32Array(n), hasards = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      echantillon.sample(pos, nor, col);
      // Légèrement devant la plaque, pour qu'aucun glyphe ne se perde dans son épaisseur.
      positions.set([pos.x + nor.x * 0.02, pos.y + nor.y * 0.02, pos.z + nor.z * 0.02], i * 3);
      normales.set([nor.x, nor.y, nor.z], i * 3);
      clartes[i] = col.r;
      hasards[i] = hasard();
    }
    g.dispose();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aNormale', new THREE.BufferAttribute(normales, 3));
    geo.setAttribute('aClarte', new THREE.BufferAttribute(clartes, 1));
    geo.setAttribute('aHasard', new THREE.BufferAttribute(hasards, 1));
    const points = new THREE.Points(geo, materiau);
    points.name = 'glyphes';
    ancre.add(points);
    nuages.push(points);
  }
  return nuages;
}

/** La pluie de glyphes : des caractères qui tombent, avancés image par image. */
export class PluieDeGlyphes {
  readonly points: THREE.Points;
  private readonly vitesses: Float32Array;
  private readonly hasard = hasardFixe(31);

  constructor(n: number, materiau: THREE.ShaderMaterial) {
    const positions = new Float32Array(n * 3), normales = new Float32Array(n * 3);
    const clartes = new Float32Array(n), hasards = new Float32Array(n);
    this.vitesses = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      positions.set([(this.hasard() - 0.5) * 6, this.hasard() * 4.4, -2.2 + this.hasard() * 4.2], i * 3);
      normales.set([0, 0, 1], i * 3);
      clartes[i] = 0.25 + this.hasard() * 0.5;
      hasards[i] = this.hasard();
      this.vitesses[i] = 0.5 + this.hasard() * 0.9;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aNormale', new THREE.BufferAttribute(normales, 3));
    geo.setAttribute('aClarte', new THREE.BufferAttribute(clartes, 1));
    geo.setAttribute('aHasard', new THREE.BufferAttribute(hasards, 1));
    this.points = new THREE.Points(geo, materiau);
    this.points.name = 'pluie de glyphes';
  }

  /** Avance d'une image (1/12 de seconde). */
  avancer() {
    const geo = this.points.geometry;
    const p = geo.getAttribute('position') as THREE.BufferAttribute;
    const h = geo.getAttribute('aHasard') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - (this.vitesses[i] ?? 1) / 12;
      if (y < 0) { y = 4.4; h.setX(i, this.hasard()); }
      p.setY(i, y);
      if (this.hasard() < 0.08) h.setX(i, this.hasard());
    }
    p.needsUpdate = true;
    h.needsUpdate = true;
  }

  dispose() { this.points.geometry.dispose(); }
}
