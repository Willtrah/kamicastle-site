import {describe,expect,it} from 'vitest';
import * as T from 'three';
import {pasSpherique} from './Orbite';
import {retirerEssais} from './medailles';
import {coupe} from './genesis-coupe';
import {atelier,pointDeChoc} from './genesis-impact';
import {VOITURE_DEPART,conduireVoiture} from './genesis-voiture';
import {deplacer} from './genesis-atlas';
import {depart,glisser,longueur} from './genesis-slalom';

describe('Chambre · couronne et gravité',()=>{
  it('conserve le haut local aux antipodes puis revient au point de départ',()=>{
    const q=new T.Quaternion(),haut=new T.Vector3(0,1,0);
    for(let i=0;i<100;i++)pasSpherique(q,0,1,Math.PI*9/100);
    expect(haut.clone().applyQuaternion(q).y).toBeCloseTo(-1);
    for(let i=0;i<100;i++)pasSpherique(q,0,1,Math.PI*9/100);
    expect(haut.clone().applyQuaternion(q).distanceTo(haut)).toBeLessThan(1e-8);
  });
  it('retire seulement les trophées de test et préserve toute vraie victoire',()=>{
    const reste=new Set(['pico','jade','sakura','slalom','eclipse','roi'].map(x=>'kami.medaille.'+x).concat('preferences'));
    retirerEssais({removeItem:cle=>{reste.delete(cle)}});
    expect([...reste]).toEqual(['kami.medaille.roi','preferences']);
  });
  it('ne crédite pas un trajet immobile au centre et valide le sprint final du Roi',()=>{
    const a=depart();a.cap=0;
    for(let i=0;i<830&&!a.arrive;i++)glisser(a,1/24);
    expect(a.s).toBe(longueur);
    expect(a.chronoRoi).toBeLessThan(a.chrono);
  });
  it('résout le premier contact rapide et restaure le vrai maillage de la carrosserie',()=>{
    const g=new T.Group();coupe(g);
    const carrosserie=atelier(g);
    const mats=g.children.filter((m):m is T.Mesh=>m instanceof T.Mesh&&!!m.geometry.getAttribute('color'));
    const coords=()=>mats.flatMap(m=>Array.from(m.geometry.getAttribute('position').array));
    const avant=coords();
    const mur={x:.41,z:4,r:.72,sommet:3};
    const impact=deplacer({x:0,z:0},{x:0,z:9},0,1.74,false,[mur],true);
    expect(impact.impact).toBe(mur);
    carrosserie.choc(pointDeChoc({x:impact.x,z:impact.z,rotationY:0,vitesse:26},mur));
    expect(carrosserie.usure).toBeGreaterThan(.45);
    expect(carrosserie.tirage).not.toBe(0);
    const apres=coords(),changes=apres.filter((v,i)=>v!==avant[i]).length;
    expect(changes).toBeGreaterThan(10);
    expect(changes).toBeLessThan(avant.length/2);
    carrosserie.reparer();
    expect(carrosserie.usure).toBe(0);
    expect(coords().every((v,i)=>v===avant[i])).toBe(true);
  });
  it('mesure une perte de puissance réelle après impact et un gain en nitro',()=>{
    function vitesse(nitro:boolean,usure:number){
      let v={...VOITURE_DEPART};
      for(let i=0;i<220;i++)v=conduireVoiture(v,{gaz:1,direction:0,nitro,usure},1/60);
      return v.vitesse;
    }
    expect(vitesse(true,0)).toBeGreaterThan(vitesse(false,0));
    expect(vitesse(false,.77)).toBeLessThan(vitesse(false,0));
  });
});
