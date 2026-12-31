import { describe, expect, it } from 'vitest';
import { lireManetteBrute, zoneMorte, type ManetteBrute } from './genesis-manette';

const manette = (axes: number[], presses: number[] = []): ManetteBrute => ({
  id: 'Manette test', connected: true, mapping: 'standard', axes,
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: presses.includes(i), value: presses.includes(i) ? 1 : 0 })),
});

describe('Manette de la Chambre', () => {
  it('ignore le bruit du stick au repos', () => {
    expect(zoneMorte(0.08)).toBe(0);
    expect(zoneMorte(-0.1)).toBe(0);
    expect(zoneMorte(1)).toBe(1);
  });
  it('déplace Joanna au stick gauche et tourne la caméra au stick droit', () => {
    const { etat } = lireManetteBrute(manette([0.9, -1, -0.8, 0.5]), new Set());
    expect(etat.connectee).toBe(true);
    expect(etat.deplacementX).toBeGreaterThan(0.8);
    expect(etat.deplacementY).toBe(-1);
    expect(etat.cameraX).toBeLessThan(-0.7);
  });
  it('la croix directionnelle déplace aussi, sans stick', () => {
    const { etat } = lireManetteBrute(manette([0, 0, 0, 0], [12, 15]), new Set());
    expect(etat.deplacementX).toBe(1);
    expect(etat.deplacementY).toBe(-1);
  });
  it('un appui ne déclenche l’action qu’une fois', () => {
    const premier = lireManetteBrute(manette([0, 0, 0, 0], [0]), new Set());
    expect(premier.etat.interagir).toBe(true);
    const maintenu = lireManetteBrute(manette([0, 0, 0, 0], [0]), premier.presses);
    expect(maintenu.etat.interagir).toBe(false);
  });
  it('B lance les pouvoirs Z, RB sprinte, RT monte', () => {
    const { etat } = lireManetteBrute(manette([0, 0, 0, 0], [1, 5, 7]), new Set());
    expect(etat.pouvoirsZ).toBe(true);
    expect(etat.sprint).toBe(true);
    expect(etat.vertical).toBe(1);
  });
  it('sans manette, tout est au repos', () => {
    const { etat } = lireManetteBrute(null, new Set());
    expect(etat.connectee).toBe(false);
    expect(etat.deplacementX).toBe(0);
  });
});

import {choisirManette} from './genesis-manette';
it('privilégie le stick actif devant la manette virtuelle au repos',()=>{
 const a={...manette([0,0,0,0],[]),index:0} as unknown as Gamepad;
 const b={...manette([.78,0,0,0],[]),index:1} as unknown as Gamepad;
 expect(choisirManette([a,b])).toBe(b);
 expect(choisirManette([a,null])).toBe(a);
 expect(choisirManette([])).toBeNull();
});

it('un bouton volontaire prime sur un axe de caméra excentré',()=>{
 const a={...manette([0,0,-1,0],[]),index:0} as unknown as Gamepad;
 const b={...manette([0,0,0,0],[3]),index:1} as unknown as Gamepad;
 expect(choisirManette([a,b])).toBe(b);
});

it('Triangle entre et sort sans déclencher le vol ou une attaque',()=>{
 const premiere=lireManetteBrute(manette([], [3]),new Set());
 expect(premiere.etat).toMatchObject({voiture:true,pouvoirsZ:false,bouleKi:false});
 expect(lireManetteBrute(manette([], [3]),premiere.presses).etat.voiture).toBe(false);
 const relache=lireManetteBrute(manette([]),premiere.presses);
 expect(lireManetteBrute(manette([], [3]),relache.presses).etat.voiture).toBe(true);
});
it.each([5,10])('R1 et L3 basculent le boost à chaque pression, bouton %i',i=>{
 const actif=lireManetteBrute(manette([], [i,9]),new Set());
 expect(actif.etat).toMatchObject({boost:true,sprint:true,options:true});
 expect(lireManetteBrute(manette([], [i,9]),actif.presses).etat).toMatchObject({boost:false,sprint:true,options:false});
});
