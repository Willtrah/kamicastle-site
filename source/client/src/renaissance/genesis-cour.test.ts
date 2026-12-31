import {expect, it} from 'vitest';
import * as T from 'three';
import {soleilAnnemasse} from './soleil-annemasse';
import {bloc, liberer, plat, souder} from './genesis-formes';
import {parement, houle} from './genesis-matieres';
import {paysage} from './genesis-saisons';

const soleil=(iso:string)=>soleilAnnemasse(Date.parse(iso));
it('affiche l’heure à Annemasse même quand le navigateur se trouve dans un autre fuseau',()=>{
  expect(soleil('2026-03-29T00:59Z').heure).toBe('01:59');
  expect(soleil('2026-03-29T01:00Z').heure).toBe('03:00');
  expect(soleil('2026-10-25T01:00Z').heure).toBe('02:00');
});

it('relie la saison, la direction du soleil, le disque et les étoiles à la même horloge',()=>{
  const midi=soleil('2026-06-21T11:35Z'), soir=soleil('2026-06-21T19:24Z');
  const nuit=soleil('2026-12-21T23:00Z'), hiver=soleil('2026-12-21T11:35Z');
  expect(midi.altitude).toBeCloseTo(67.25,0);
  expect(hiver.altitude).toBeCloseTo(20.37,0);
  expect(midi).toMatchObject({phase:'Jour',disque:1,etoiles:0,jour:1});
  expect(nuit).toMatchObject({phase:'Nuit',disque:0,etoiles:1,jour:0});
  expect(soir.phase).toBe('Coucher du soleil');
  expect(soir.or).toBeGreaterThan(.85);
  expect(soir.est).toBeLessThan(0);
  expect(soleil('2026-06-21T05:00Z').est).toBeGreaterThan(0);
  for(const s of [midi,soir,nuit,hiver])expect(Math.hypot(s.est,s.haut,s.sud)).toBeCloseTo(1,8);
});

it('partage la pierre et ses UV projetés sans modifier les surfaces lumineuses ni ajouter de lots',()=>{
  const habiller=parement();
  const murs=[new T.Group(),new T.Group()].map(g=>{
    bloc(g,0xffddaa,0,1.5,0,1,3,2);
    bloc(g,plat(0xffcc11),0,1,1,.5,.5,.1);
    souder(g);
    const lumiere=g.children.find(o=>o instanceof T.Mesh && o.material.isMeshBasicMaterial);
    habiller(g);
    expect(g.children).toHaveLength(2);
    expect(g.children).toContain(lumiere);
    const mur=g.children.find(o=>o instanceof T.Mesh && o.material.isMeshStandardMaterial) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    expect(mur.material.roughnessMap).toBe(mur.material.bumpMap);
    expect(mur.material.map?.image.width).toBe(256);
    const uv=mur.geometry.getAttribute('uv');
    expect(uv.count).toBe(36);
    if(!(uv instanceof T.BufferAttribute))throw new Error('UV entrelacés inattendus');
    for(let i=0;i<uv.count;i+=3){
      const a=new T.Vector2().fromBufferAttribute(uv,i);
      const b=new T.Vector2().fromBufferAttribute(uv,i+1).sub(a);
      const c=new T.Vector2().fromBufferAttribute(uv,i+2).sub(a);
      expect(Math.abs(b.cross(c))).toBeGreaterThan(0);
    }
    return mur;
  });
  expect(murs[0]!.material).toBe(murs[1]!.material);
  murs.forEach(m=>liberer(m.parent!));
  const eau=houle();
  expect(eau.wrapS).toBe(T.RepeatWrapping);
  expect(eau.repeat.x*16).toBe(1300);
  eau.dispose();
});

it('présente la Glace sans déplacer Joanna quand elle arrive au centre du futur igloo',()=>{
  const p=Object.freeze({x:-8,z:-7.9,y:0,r:2.24});
  const monde=new T.Group();
  const g=paysage(monde,'Glace',p);
  for(const o of g.obstacles)expect(Math.hypot(o.x-p.x,o.z-p.z)).toBeGreaterThan(o.r+p.r);
  expect(g.contact(new T.Ray(new T.Vector3(-8,7,-7.9),new T.Vector3(0,-1,0)))).toBeUndefined();
  expect(g.contact(new T.Ray(new T.Vector3(8,7,7.9),new T.Vector3(0,-1,0)))).toBe('igloo');
  expect(g.roi?.position.x).toBeCloseTo(4.6);
  g.detruire();
  expect(monde.children).toHaveLength(0);
});
