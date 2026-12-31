import { describe, expect, it } from 'vitest';
import type { OffreAnalysee } from '../../../shared/types';
import { annoncesDuStudio,entreeStudio,estAnkama } from './atelier-studios';
import { escales } from './genesis-atlas';

const poste=(id:string,entreprise:string,score=60,origine='reelle')=>({
  id,entreprise,analyse:{score},origine,titre:'Un titre mentionnant Ankama',lieu:{pays:'France'}
}) as OffreAnalysee;

describe('Atelier des studios',()=>{
  it('ne retient que les identifiants réels et uniques du groupe et préserve le classement',()=>{
    const lot=[poste('1','Autre'),poste('2','MadLab Animations'),poste('3','Ankama Studio',0,'exemple'),poste('4','Ankama'),poste('4','Ankama')];
    expect(annoncesDuStudio(lot,'Ankama').map(p=>p.id)).toEqual(['2','4']);
    expect(annoncesDuStudio(lot,' autre ').map(p=>p.id)).toEqual(['1']);
    expect(annoncesDuStudio(lot,'')).toEqual([]);
    expect(estAnkama('Ankamaville')).toBe(false);
    expect(entreeStudio('Madlab','2')).toEqual({entreprise:'Ankama',selection:'2'});
  });
  it('réserve une façade sans chasser les quatre studios mieux classés',()=>{
    const quatre=[1,2,3,4].map(i=>poste('s'+i,'Studio '+i,74));
    const avant=escales(quatre);
    const apres=escales([...quatre,poste('5','Ankama',40),poste('6','Ankama',52)]);
    expect(apres.slice(0,4)).toEqual(avant);
    expect(apres.at(-1)?.id).toBe('6');
    for(const p of avant)expect(Math.hypot(p.x-apres[4]!.x,p.z-apres[4]!.z)).toBeGreaterThanOrEqual(25);
  });
  it('ne fabrique aucune escale en l’absence de recrutement et ne duplique pas la première',()=>{
    expect(escales([poste('1','Ankama',100,'exemple')])).toEqual([]);
    expect(escales([poste('1','Ankama'),poste('2','Ankama')])).toHaveLength(1);
    expect(annoncesDuStudio([],'Ankama')).toEqual([]);
  });
  it('conserve un employeur sans inventer la ville ou le pays',()=>{
    const lot=[poste('7','Ankama Games')];
    const escale=escales(lot.map(f=>({...f,lieu:{pays:null}})))[0];
    expect(escale?.pays).toBe('Lieu à préciser');
    expect(escale?.id).toBe('7');
  });
});
