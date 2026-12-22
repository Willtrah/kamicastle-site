import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import {profil} from './genesis-sculpture';
import {bloc,forme,groupe,plat,trait,tube,souder} from './genesis-formes';
import type {EtatVoiture} from './genesis-voiture';

export type Heurt={x:number;z:number;v:number};
export function pointDeChoc(auto:EtatVoiture,o:{x:number;z:number}):Heurt{
 const dx=o.x-auto.x,dz=o.z-auto.z,cos=Math.cos(auto.rotationY),sin=Math.sin(auto.rotationY);
 const x=dx*cos-dz*sin,z=dx*sin+dz*cos;
 const f=Math.max(.001,Math.abs(x)/.91,Math.abs(z)/2.055);
 return {x:x/f,z:z/f,v:Math.max(0,Math.sign(z)*auto.vitesse)*(.31+.69*Math.abs(z)/Math.max(.01,Math.hypot(x,z)))};
}
export function atelier(node:T.Object3D){
 const p=node.children.filter((m):m is T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>=>m instanceof T.Mesh&&m.material.isMeshPhysicalMaterial&&m.geometry.type==='BufferGeometry');
 const laque=p[0]!.material;
 laque.vertexColors=true;
 const panneaux=p.filter(m=>m.material===laque).map(m=>{
   const geo=m.geometry,pos=geo.getAttribute('position') as T.BufferAttribute;
   const couleur=new T.Float32BufferAttribute(new Float32Array(pos.count*3).fill(1),3);
   geo.setAttribute('color',couleur);
   return {pos,geo,couleur,origine:pos.clone()};
 });
 const miroirs=node.children.filter(o=>Math.abs(o.position.x)>.88&&o.position.y>.8);
 const accessoires=node.children.filter(o=>o.position.z<-1.95&&o.position.y>.8);
 // Grouper uniquement les pièces qui ne se déforment pas et restent solidaires.
 const fixes=new Map<T.Material,T.Mesh[]>();
 for(const o of node.children){
   if(!(o instanceof T.Mesh)||o.material===laque||o.material.transparent||o.material.map||miroirs.includes(o)||accessoires.includes(o))continue;
   if(!fixes.has(o.material))fixes.set(o.material,[]);
   fixes.get(o.material)!.push(o);
 }
 for(const [mat,meshes] of fixes){
   if(meshes.length<2)continue;
   const parties=meshes.map(m=>{
     m.updateMatrix();
     const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
     g.deleteAttribute('uv');
     return g.applyMatrix4(m.matrix);
   });
   const geo=mergeGeometries(parties);
   parties.forEach(g=>g.dispose());
   if(!geo)continue;
   const piece=forme(node,geo,mat);
   piece.userData.voitureGenesis=true;
   meshes.forEach(m=>{m.geometry.dispose();m.removeFromParent()});
 }
 const fissures=groupe(node);
 for(const sens of [-1,1])for(let i=0;i<6;i++){
   const k=i*Math.PI/3,dx=.17*Math.cos(k),dz=.228*Math.sin(k);
   const v=(x:number,z:number):[number,number,number]=>{
     const t=(.415+z+1.52)/2.55,theta=.474+2*x,k=Math.cos(theta);
     return [sens*Math.sin(theta)*profil(t,[.58,.707,.734,.748,.685,.63])*(1-.12*k),
       profil(t,[.786,.76,.742,.731,.709,.672])+profil(t,[.023,.209,.427,.466,.39,.18,0])*k**.68+.01,.415+z];
   };
   trait(fissures,plat(0xbdeffb),.005,v(0,0),v(dx*.48+.02,dz*.46),v(dx,dz));
 }
 souder(fissures);
 const vapeur=Array.from({length:7},(_,i)=>forme(node,new T.IcosahedronGeometry(.15,1),
   new T.MeshBasicMaterial({color:i%3?0x473f55:0xff9c4a,transparent:true,opacity:.42,depthWrite:false})));
 let usure=0,tirage=0,teinte=0;
 const journal:Heurt[]=[];
 function actualiser(){
   fissures.visible=usure>.32;
   for(const g of vapeur)g.visible=usure>.55;
 }
 actualiser();
 function choc(h:Heurt){
   if(h.v<2.1||journal.length>=24)return;
   journal.push(h);
   const intensite=Math.min(1,h.v/28);
   usure=Math.min(1,usure+intensite*.66);
   tirage=T.MathUtils.clamp(tirage+h.x*intensite*.22,-.3,.3);
   const rayon=.53+intensite*.91;
   for(const {pos,geo,couleur} of panneaux){
     for(let i=0;i<pos.count;i++){
       const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
       const t=1-Math.hypot(x-h.x,y-.57,z-h.z)/rayon;
       if(t<=0)continue;
       const pli=Math.sin(x*25+z*13+y*23),q=t*t*(3-2*t)*intensite;
       pos.setXYZ(i,x-h.x*q*.346,y+q*(.15+.09*pli),z-h.z*q*.23);
       if(t>.36&&pli+t>1.14)couleur.setXYZ(i,12,.73,.85);
     }
     pos.needsUpdate=couleur.needsUpdate=true;
     geo.computeVertexNormals();
   }
   if(intensite>.5)for(const m of miroirs)if(m.position.x*h.x>=0)m.visible=false;
   if(usure>.74||h.z<0&&intensite>.45)for(const o of accessoires)o.visible=false;
   actualiser();
 }
 return {
   choc,journal,
   get tirage(){return tirage},
   get usure(){return usure},
   reparer(echanger=false){
     if(echanger)teinte=1-teinte;
     laque.color.setHex(teinte?0x995499:0x079386);
     for(const {pos,geo,couleur,origine} of panneaux){
       pos.copyArray(origine.array);couleur.array.fill(1);
       pos.needsUpdate=couleur.needsUpdate=true;geo.computeVertexNormals();
     }
     for(const m of miroirs.concat(accessoires))m.visible=true;
     journal.length=0;usure=tirage=0;actualiser();
   },
   animer(t:number){
     if(usure<=.55)return;
     vapeur.forEach((g,i)=>{
       const f=(t*1.1+i/7)%1;
       g.position.set(.13*Math.sin(t*5+i),.64+f*1.6,1.56-.3*f);
       g.scale.setScalar(.52+1.6*f);g.material.opacity=(1-f)*.5;
       (g.material as T.MeshBasicMaterial).color.setHex(usure>.79&&f<.45?0xff8126:0x534b5c);
     });
   }
 };
}
export const garage={x:14,z:11};
export function abri(p:T.Object3D){
 const g=groupe(p,garage.x,0,garage.z);
 for(const s of [-1,1]){
   bloc(g,0x184653,s*3,1.7,0,.33,3.4,6);
   bloc(g,plat(0xa6ffe8),s*2.7,.054,0,.13,.06,6);
   tube(g,0xecc78c,s*2.89,1.67,3,.155,.155,3.34);
 }
 bloc(g,0x143348,0,3.48,0,6.6,.32,6.51);
 bloc(g,plat(0xf7cb77),0,3.36,3.26,6.6,.11,.08);
 bloc(g,0x203547,0,.035,0,5.7,.04,5.95);
 souder(g);
 const panneau=document.createElement('canvas');panneau.width=512;panneau.height=100;
 const ctx=panneau.getContext('2d')!;ctx.fillStyle='#192842';ctx.fillRect(0,0,512,100);
 ctx.fillStyle='#ffde9e';ctx.font='bold 54px Georgia';ctx.textAlign='center';ctx.fillText('GARAGE',256,71);
 const tex=new T.CanvasTexture(panneau);tex.colorSpace=T.SRGBColorSpace;
 forme(g,new T.PlaneGeometry(4,.78),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),0,3.87,3.27);
}
