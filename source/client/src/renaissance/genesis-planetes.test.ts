import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { planetesGenesis } from './genesis-planetes';

describe('planètes de la Chambre d’Émeraude', () => {
  it('place Kami et Dark Kami, sphères à visage identifiables au toucher', () => {
    const scene = new T.Scene();
    const astres = planetesGenesis(scene);
    expect(astres.map((a) => a.id)).toEqual(['kami', 'dark']);
    expect(astres.map((a) => a.nom)).toEqual(['Planète Kami', 'Dark Kami']);
    for (const astre of astres) {
      expect(Math.hypot(astre.x, astre.z)).toBeGreaterThan(3);
      let faces = 0, appels = 0;
      astre.node.traverse((o) => {
        if(o instanceof T.Mesh){
          appels++;
          faces+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;
        }
        expect(o.userData.planeteGenesis).toBe(astre.id);
      });
      // Les traits rigides partagent une géométrie. Tester le toucher et le détail réel.
      expect(faces).toBeGreaterThan(5000);
      expect(appels).toBeLessThan(9);
      astre.node.updateMatrixWorld(true);
      const rayon=new T.Raycaster(new T.Vector3(astre.x,1.55,astre.z+3),new T.Vector3(0,0,-1));
      expect(rayon.intersectObject(astre.node,true)[0]?.object.userData.planeteGenesis).toBe(astre.id);
    }
    // Les deux planètes sont séparées : approcher l’une ne déclenche pas l’autre.
    expect(Math.hypot(astres[0]!.x - astres[1]!.x, astres[0]!.z - astres[1]!.z)).toBeGreaterThan(6);
  });
});
