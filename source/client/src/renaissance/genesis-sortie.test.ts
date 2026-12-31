import { expect, it } from 'vitest';
import { choisirSortie,poseSortie } from './genesis-sortie';
const auto={x:0,z:0,rotationY:0,vitesse:22};
it('projette la réception selon la vitesse dans les deux sens',()=>{
 for(const vitesse of [-12,0,55]){
   const sortie=choisirSortie({...auto,vitesse},[],()=>true)!;
   expect(Math.sign(sortie.fin.z)).toBe(Math.sign(vitesse));
   expect(Math.abs(sortie.fin.z)).toBeLessThanOrEqual(1.85);
   expect(sortie.fin.x).toBeCloseTo(-2.15);
 }
});
it('écarte une portière obstruée et refuse le vide ou deux côtés bloqués',()=>{
 const mur={x:-1.24,z:.39,r:.36};
 expect(choisirSortie(auto,[mur],()=>true)?.cote).toBe(1);
 expect(choisirSortie(auto,[mur,{...mur,x:1.24}],()=>true)).toBeNull();
 expect(choisirSortie(auto,[],()=>false)).toBeNull();
});
it('passe au-dessus du seuil puis amortit la réception sans glisser au sol',()=>{
 expect(poseSortie(.36).hauteur).toBeCloseTo(1.04);
 expect(poseSortie(.8).reception).toBeGreaterThan(.9);
 expect(poseSortie(.8).avance).toBe(1);
 expect(poseSortie(1).hauteur).toBe(0);
 expect(poseSortie(1).reception).toBeCloseTo(0);
});
