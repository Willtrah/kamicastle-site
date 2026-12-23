import {describe,it,expect} from 'vitest';
import {rappelVoiture,sol,escales,croisiere,deplacer} from './genesis-atlas';
describe('Île et ceinture de studios',()=>{
 it('traverse la rive en vol, mais pas en conduite',()=>{
   const p={x:45,z:0},q={x:154,z:0};
   expect(deplacer(p,q,0,1.8,false,[]).bord).toBe(true);
   expect(deplacer(p,q,18,1.8,true,[]).x).toBeCloseTo(154);
   expect(sol(q)).toBe(-24);
   expect(croisiere(q)).toBe(-24);
   expect(deplacer(q,{x:160,z:0},-24,1.8,false,[]).x).toBeCloseTo(160);
 });
 it('empêche de traverser une façade même en un seul pas et autorise le survol',()=>{
   const murs=[{x:10,z:0,r:3,sommet:8}],p={x:0,z:0},q={x:21,z:0};
   for(const g of [.4,1.8])expect(deplacer(p,q,0,g,false,murs).x).toBeLessThan(7);
   expect(deplacer(p,q,14,1,true,murs).heurt).toBe(false);
 });
 it('garde la meilleure offre réelle de chaque studio et sépare les pays',()=>{
   const offres=[12,81,97,96].map((score,i)=>({analyse:{score},id:String(i),entreprise:'Studio',titre:'Pose',lieu:{pays:i<2?'France':'Italie'},origine:i===2?'exemple':'reelle'}));
   const a=escales(offres);
   expect(a.map(e=>e.score)).toEqual([96,81]);
   expect(a[0]!.z*a[1]!.z).toBeLessThan(0);
 });
});

it('résout une descente exactement dans l’axe d’un obstacle',()=>{
 const p={x:10,z:0};
 const q=deplacer(p,p,1,.5,true,[{...p,r:2,sommet:3}]);
 expect(q.heurt).toBe(true);
 expect(Math.hypot(q.x-p.x,q.z-p.z)).toBeGreaterThanOrEqual(2.5);
});

it('rappelle la voiture en bas, loin des murs et du chenal',()=>{
 const p={x:55,z:0};
 const q=rappelVoiture(p,[{...p,r:2,sommet:3}])!;
 expect(Math.hypot(q.x,q.z)).toBeGreaterThanOrEqual(56);
 expect(Math.hypot(q.x-p.x,q.z)).toBeGreaterThan(3.9);
 expect(rappelVoiture({x:0,z:0},[{x:0,z:0,r:11,sommet:2}])).toBeNull();
});

describe('Carrosserie et façades',()=>{
 const mur={x:100,z:0,r:3.79,sommet:-5,district:true};
 const approche=(x:number,angle:number)=>deplacer({x:110,z:0},{x,z:0},-24,1.74,false,[mur],true,angle);
 it('laisse passer le flanc à cinq mètres du centre',()=>{
   expect(approche(105,0).heurt).toBe(false);
   expect(approche(104,0).x).toBeCloseTo(104.69);
 });
 it('arrête le nez au pare-chocs même sur un grand pas',()=>{
   expect(approche(106,Math.PI/2).heurt).toBe(false);
   expect(approche(90,Math.PI/2).x).toBeCloseTo(105.85);
 });
});
