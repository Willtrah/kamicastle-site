import {describe,it,expect} from 'vitest';
import {depart,glisser,longueur,portes,rival} from './genesis-slalom';
describe('Le col des lucioles',()=>{
  function descente(dt:number,guider:boolean) {
    const a=depart();
    for(let i=0;i<60/dt&&!a.arrive;i++){
      a.cap=guider?(portes.find(g=>g.s>a.s)?.x??0):0;
      glisser(a,dt);
    }
    return a;
  }
  it('un bon slalom bat le rival au clavier comme au doigt',()=>{
    for(const dt of [1/24,1/60,1/120]){
      const a=descente(dt,true); expect(a.prises).toBe(portes.length); expect(a.s).toBe(longueur);
      expect(rival(a.t)).toBeLessThan(longueur);
    }
  });
  it('garder le milieu ne suffit pas et la photo finale reste stable',()=>{
    const a=descente(1/60,false);expect(rival(a.t)).toBeGreaterThan(longueur);
    const t=a.t;glisser(a,.1);expect(a.t).toBe(t);
  });
});