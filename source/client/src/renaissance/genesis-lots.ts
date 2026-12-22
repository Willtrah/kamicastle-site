import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// L'atelier déforme les sommets en coordonnées voiture. On peut donc joindre
// ses panneaux avant d'enregistrer leurs positions initiales, à condition de
// garder les coutures, les index et la première pièce (référence de la laque).
// Les accessoires détachables, les roues et les rétroviseurs restent autonomes.
export function regrouperPanneaux(auto:T.Object3D) {
  const surfaces=auto.children.filter((m):m is T.Mesh=>m instanceof T.Mesh &&
    m.geometry.type==='BufferGeometry' && m.material instanceof T.MeshPhysicalMaterial);
  const premier=surfaces[0];
  if(!premier)return;
  const panneaux=surfaces.filter(o=>o.material===premier.material);
  const identite=new T.Matrix4();
  for(const p of panneaux){
    p.updateMatrix();
    if(!p.matrix.equals(identite))return;
  }
  if(panneaux.length<2)return;
  const geo=mergeGeometries(panneaux.map(o=>o.geometry));
  if(!geo)return;
  for(const o of panneaux){
    o.geometry.dispose();
    if(o!==premier)o.removeFromParent();
  }
  premier.geometry=geo;
}
