import { describe, expect, it } from 'vitest';
import { CLE_MUSIQUE_CHAMBRE, memoriserMusique, musiqueActivee, niveaux, paysage, raccorder } from './genesis-musique';

describe('Écoute des cartes stellaires', () => {
  it('démarre dès l’entrée sauf si le son a été coupé volontairement', () => {
    expect(musiqueActivee(null)).toBe(true);
    expect(musiqueActivee({getItem(){throw Error()}})).toBe(true);
    expect(musiqueActivee({getItem:()=>null})).toBe(true);
    const valeurs = new Map<string,string>();
    const stockage = {
      getItem: (cle:string) => valeurs.get(cle) ?? null,
      setItem: (cle:string,valeur:string) => void valeurs.set(cle,valeur),
    };
    memoriserMusique(stockage,true);
    expect(musiqueActivee(stockage)).toBe(true);
    memoriserMusique(stockage,false);
    expect(valeurs.get(CLE_MUSIQUE_CHAMBRE)).toBe('coupee');
    expect(musiqueActivee(stockage)).toBe(false);
  });

  it('réserve M82 à la sphère, baisse le fond pendant la lecture et les alertes', () => {
    const base = {dimension:'Nexus' as const};
    expect(niveaux(base).m82).toBe(0);
    expect(niveaux({...base,sphere:true}).m82).toBeGreaterThan(0);
    expect(niveaux({...base,lecture:true}).rho).toBeLessThan(niveaux({...base,action:true}).rho);
    expect(niveaux({...base,action:true}).rho).toBeLessThan(niveaux(base).rho);
    expect(niveaux({...base,vol:true}).orion).toBeGreaterThan(niveaux(base).orion);
    expect(Object.values(niveaux({...base,sphere:true,volume:0}))).toEqual([0,0,0,0]);
    expect(niveaux({dimension:'Jade'}).carina).toBe(0);
    expect(niveaux({dimension:'Glace'}).orion).toBeGreaterThan(niveaux({dimension:'Sakura'}).orion);
  });

  it('retient deux échantillons adjacents à chaque couture de la boucle', () => {
    const flux=Float32Array.from({length:50},(_,i)=>i);
    raccorder(flux,10,3);
    expect(flux[10]).toBe(flux[39]!+1);
    expect(flux[15]).toBeCloseTo(30);
    expect(flux[20]).toBe(20);
    expect(()=>raccorder(flux,10,4)).toThrow('incomplète');
  });
});

describe('Du jardin à l’orbite', () => {
  it('réserve le chant des oiseaux aux jardins, coupe tout en orbite et respecte le silence', () => {
    expect(paysage({dimension:'Sakura'}).oiseaux).toBeGreaterThan(0);
    expect(paysage({dimension:'Glace'}).oiseaux).toBe(0);
    for(const mix of [{dimension:'Nexus' as const},{dimension:'Jade' as const,sphere:true},{dimension:'Glace' as const,volume:0}])
      expect(paysage({...mix,vent:2})).toMatchObject({oiseaux:0,souffle:0});
  });
  it('renforce le vent en vol et en Boost, laisse lire au calme', () => {
    const jade = {dimension:'Jade' as const};
    const vol = paysage({...jade,vent:1});
    expect(vol.souffle).toBeGreaterThan(paysage(jade).souffle);
    expect(paysage({...jade,vent:2}).souffle).toBeGreaterThan(vol.souffle);
    expect(paysage({...jade,lecture:true}).oiseaux).toBeLessThan(paysage(jade).oiseaux);
  });
});
