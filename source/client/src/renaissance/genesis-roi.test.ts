import {it,expect} from 'vitest';
import {libre,QueteRoyale} from './genesis-roi';
import {cadence,circuit,depart,glisser,longueur,portes} from './genesis-slalom';
it('bloque la traversée rapide et contourne réellement un mur',()=>{
 const p={x:-6,z:0},jo={x:6,z:0},murs=[{x:0,z:0,r:2,sommet:3}];
 expect(libre(p,jo,murs)).toBe(false);
 const roi=new QueteRoyale(false);
 for(let i=0;i<600&&!roi.proche;i++){
   roi.avancer(p,jo,0,.05,murs);
   expect(Math.hypot(p.x,p.z)).toBeGreaterThanOrEqual(2.51);
 }
 expect(roi.proche).toBe(true);
 roi.refuser();roi.avancer(p,jo,0,100,murs);expect(roi.proche).toBe(false);
});
it('respecte le vol et la victoire',()=>{
 const p={x:0,z:0},jo={x:2,z:0},roi=new QueteRoyale(false);
 roi.avancer(p,jo,8,.01,[]);expect(roi.proche).toBe(false);
 roi.gagner();const avant={...p};
 roi.avancer(p,{x:20,z:0},0,1,[]);expect(p).toEqual(avant);
});
it('ferme le tour et garde des portes indépendantes à 24, 60 et 120 Hz',()=>{
 expect(circuit(longueur)).toEqual(circuit(0));
 for(const hz of [24,60,120]){
   const a=depart();
   while(!a.arrive&&a.t<30){
     a.cap=portes.find(g=>g.s>a.s)?.x??0;
     glisser(a,1/hz/cadence);
     if(a.s<30&&a.roi>=30){expect(a.dernier).toBe(0);expect(a.dernierRoi).toBe(30)}
   }
   expect(a.chrono*cadence).toBeGreaterThanOrEqual(45);
   expect(a.chrono*cadence).toBeLessThan(60);expect(a.chrono).toBeLessThan(a.chronoRoi);
 }
});

it('reste entre les barrières du sprint final, même en butée',()=>{
 for(const cote of [-1,1]){
   const a=depart();a.s=longueur-23;a.roi=a.s-3;
   while(!a.arrive&&a.t<4){a.cap=6.84*cote;glisser(a,.05)}
   expect(a.chutes).toBe(0);expect(a.arrive).toBe(true);
 }
});

it('contourne aussi un obstacle mince à moins de 1,9 m au lieu de rester figé',()=>{
 const p={x:-.9,z:0},jo={x:.9,z:0},murs=[{x:0,z:0,r:.2,sommet:3}];
 const roi=new QueteRoyale(false);
 for(let i=0;i<120&&!roi.proche;i++){
   roi.avancer(p,jo,0,.05,murs);
   expect(Math.hypot(p.x,p.z)).toBeGreaterThanOrEqual(.71);
 }
 expect(roi.proche).toBe(true);
 expect(libre(p,jo,murs)).toBe(true);
});
