import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const tau = Math.PI * 2;
export type Piece = T.Object3D;
export type Tint = number | T.Material;
export function groupe(p: Piece, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}
export function forme(p: Piece, geo: T.BufferGeometry, c: Tint, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(
    geo,
    typeof c === 'number' ? new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }) : c,
  );
  m.position.set(x, y, z);
  p.add(m);
  return m;
}
export function boule(p: Piece, c: Tint, x: number, y: number, z: number, r: number, h = r, d = r) {
  const m = forme(p, new T.SphereGeometry(1, 22, 16), c, x, y, z);
  m.scale.set(r, h, d);
  return m;
}
export function tube(
  p: Piece,
  c: Tint,
  x: number,
  y: number,
  z: number,
  haut: number,
  bas: number,
  h: number,
  n = 18,
) {
  return forme(p, new T.CylinderGeometry(haut, bas, h, n), c, x, y, z);
}
export function bloc(p: Piece, c: Tint, x: number, y: number, z: number, l: number, h: number, d: number) {
  const m = forme(p, new T.BoxGeometry(l, h, d), c, x, y, z);
  return m;
}
export function tore(p: Piece, c: Tint, x: number, y: number, z: number, r: number, d: number, n = 64) {
  return forme(p, new T.TorusGeometry(r, d, 8, n), c, x, y, z);
}
export function cercle(p: Piece, c: Tint, x: number, y: number, z: number, r: number, d: number, n = 64) {
  const m = tore(p, c, x, y, z, r, d, n);
  m.rotation.x = Math.PI / 2;
  return m;
}
export function trait(p: Piece, c: Tint, r: number, ...pts: [number, number, number][]) {
  return forme(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))),
      pts.length * 6,
      r,
      7,
      false,
    ),
    c,
  );
}
export function plat(color: number) {
  return new T.MeshBasicMaterial({ color, side: T.DoubleSide });
}

// Regroupe seulement les pièces rigides. Un seul appel de dessin par matière et par articulation.
export function souder(p: Piece) {
  const matieres = new Map<boolean, T.BufferGeometry[]>();
  p.updateWorldMatrix(true, true);
  const retour = p.matrixWorld.clone().invert();
  p.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material.map || o.material.transparent || o.material.isShaderMaterial)
      return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(retour, o.matrixWorld));
    g.deleteAttribute('uv');
    const n = g.getAttribute('position').count,
      colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) o.material.color.toArray(colors, 3 * i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    const cle = !!o.material.isMeshBasicMaterial;
    if (!matieres.has(cle)) matieres.set(cle, []);
    matieres.get(cle)!.push(g);
    o.geometry.dispose();
    o.material.dispose();
    o.userData.soude = true;
  });
  const retrait: T.Object3D[] = [];
  p.traverse((o) => {
    if (o.userData.soude) retrait.push(o);
  });
  retrait.forEach((o) => o.removeFromParent());
  for (const [eclat, geos] of matieres) {
    const geo = mergeGeometries(geos)!;
    const options = { vertexColors: true, side: T.DoubleSide };
    forme(p, geo, eclat ? new T.MeshBasicMaterial(options) : new T.MeshLambertMaterial(options));
    geos.forEach((g) => g.dispose());
  }
}
export function liberer(p: Piece) {
  p.traverse((obj) => {
    if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Sprite) {
      if (!(obj instanceof T.Sprite)) obj.geometry.dispose();
      if(obj instanceof T.InstancedMesh)obj.dispose();
      obj.material.map?.dispose();obj.material.bumpMap?.dispose();
      obj.material.normalMap?.dispose();obj.material.roughnessMap?.dispose();
      obj.material.dispose();
    }
  });
}
