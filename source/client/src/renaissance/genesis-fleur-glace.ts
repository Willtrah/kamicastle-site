import * as T from 'three';
import type { Saison } from './genesis-saisons';

// Pétale de cristal taillé autour d’une nervure. Son pied est le pivot d’ouverture.
function cristal() {
  const positions: number[] = [], couleurs: number[] = [];
  type Sommet = [number, number, number, number];
  const pied: Sommet = [0, 0, 0, 0x174688];
  const pointe: Sommet = [0, 1, .12, 0xf6ffff];
  const nervure: Sommet = [0, .54, -.135, 0xe7ffff];
  const dos: Sommet = [0, .57, .086, 0x4ca3eb];
  function face(a: Sommet, b: Sommet, c: Sommet) {
    for (const [x, y, z, couleur] of [a, b, c]) {
      positions.push(x, y, z);
      const { r, g, b: bleu } = new T.Color(couleur);
      couleurs.push(r, g, bleu);
    }
  }
  for (const sens of [-1, 1]) {
    const aile: Sommet = [sens * .22, .58, -.028, sens < 0 ? 0x2d99df : 0x60dcff];
    const bord: Sommet = [sens * .15, .78, .02, 0xd4faff];
    face(pied, aile, nervure);
    face(nervure, aile, bord);
    face(nervure, bord, pointe);
    face(pied, dos, aile);
    face(dos, bord, aile);
    face(dos, pointe, bord);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(couleurs, 3));
  geo.computeVertexNormals();
  return geo;
}

function corolle() {
  const matiere = new T.MeshStandardMaterial({
    vertexColors: true, flatShading: true, side: T.DoubleSide,
    roughness: .19, metalness: .17, emissive: 0x145490, emissiveIntensity: .35,
  });
  // Trois rangs de six pétales et le cœur. Un seul appel de dessin.
  const fleur = new T.InstancedMesh(cristal(), matiere, 19);
  fleur.name = 'Fleur de givre';
  fleur.boundingSphere = new T.Sphere(new T.Vector3(), 2.5);
  // Seule la fontaine conserve sa zone interactive, même pendant l’ouverture.
  fleur.raycast = () => {};
  return fleur;
}

export function fleurDeGlace(fontaine: T.Group, hauteur: number) {
  let fleur: ReturnType<typeof corolle> | undefined;
  const petale = new T.Object3D();
  let age = 0;
  const duree = 2.4;
  return (saison: Saison, vaincu: boolean, dt: number, sobre: boolean) => {
    if (saison !== 'Glace' || !vaincu) {
      if (fleur) fleur.visible = false;
      age = 0;
      return;
    }
    if (!fleur) {
      fleur = corolle();
      fleur.position.y = hauteur;
      fontaine.add(fleur);
    }
    fleur.visible = true;
    if (age >= duree) return;
    age = sobre ? duree : Math.min(duree, age + dt);
    for (let i = 0; i < fleur.count; i++) {
      const rang = Math.floor(i / 6);
      const angle = (i % 6 + (rang % 2) * .5) * Math.PI / 3;
      const t = T.MathUtils.smoothstep(age, rang * .32, 1.44 + rang * .32);
      const inclinaison = rang === 3 ? 0 : .12 + (1.24 - rang * .41) * t;
      const taille = (rang === 3 ? 1.35 : 2.17 - rang * .42) * (.19 + .81 * t);
      petale.rotation.set(inclinaison, angle, 0, 'YXZ');
      petale.scale.set(taille, taille, taille);
      petale.updateMatrix();
      fleur.setMatrixAt(i, petale.matrix);
    }
    fleur.instanceMatrix.needsUpdate = true;
  };
}
