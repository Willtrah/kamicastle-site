import {describe,it,expect} from 'vitest';
import {balcon,largeur,depart,glisser,longueur,portes,rival} from './genesis-slalom';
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
  it('tombe sur une piste visible en contrebas et revient plus vite',()=>{
    for(const dt of [1/24,1/60,1/120]){
      const a=depart(),b=depart();
      a.cap=b.cap=0;
      while(a.s<56){glisser(a,dt);glisser(b,dt);}
      a.cap=4.63;
      let bas=false;
      while(a.s<141&&a.t<10){
        glisser(a,dt);glisser(b,dt);
        if(a.branche){
          expect(a.h).toBeCloseTo(balcon(a.s)!.h,4);
          if(a.h< -4)bas=true;
        }
      }
      expect(bas).toBe(true);
      expect(a.s).toBeGreaterThan(b.s+12);
      expect(a.chutes).toBe(0);
      expect(a.raccourcis).toBe(1);
      expect(a.h).toBe(0);
      expect(Math.abs(a.x)).toBeLessThan(largeur(a.s));
    }
  });
  it('rattrape le vide sans prendre une avance artificielle ni doubler les points',()=>{
    const a=depart();
    a.cap=portes[0]!.x;
    while(a.s<58)glisser(a,.02);
    const prises=a.prises;
    a.cap=-6.1;
    let avant=0;
    while(!a.chutes&&a.t<8){avant=a.s;glisser(a,.02);}
    expect(a.chutes).toBe(1);
    expect(a.h).toBe(0);
    expect(a.s).toBeLessThan(avant);
    expect(rival(a.t)-a.ecart-a.s).toBeLessThanOrEqual(14.01);
    expect(a.prises).toBe(prises);
    expect(a.x).toBe(0);
  });
});
