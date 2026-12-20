import {BORD_INTERIEUR,RAYON_MAP_GENESIS} from './genesis-pouvoirs-z';
import {cretes,dallage,ecrin} from './genesis-relief';
import * as T from 'three';
import type {Escale} from './genesis-atlas';

export function rivages(scene:T.Object3D) {
  const terre=new T.Group();
  scene.add(terre);
  terre.position.y=-24;
  const asphalte=dallage(true);
  const route=new T.MeshStandardMaterial({map:asphalte,roughness:.44,metalness:.38});
  const paves=dallage();paves.repeat.set(28,28);
  const or=new T.MeshBasicMaterial({color:0xffdba0});
  function disque(r:number,fin:number,m:T.Material,y:number) {
    const o=new T.Mesh(new T.RingGeometry(r,fin,384),m);
    o.rotation.x=-Math.PI/2;o.position.y=y;terre.add(o);return o;
  }
  const mer=disque(0,650,new T.MeshStandardMaterial({color:0x19566a,roughness:.32,metalness:.39}),-.4);
  disque(BORD_INTERIEUR,RAYON_MAP_GENESIS,new T.MeshStandardMaterial({map:paves,roughness:.58,metalness:.26}),0);
  for(const r of [54,74,93,135,182,221,234]){
    disque(r,r+.14,or,.018);disque(r+.6,r+.66,or,.018);
  }
  for(const r of [112,158,204]){
    const voie=disque(r-5,r+5,route,.026);
    const uv=voie.geometry.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*r*.23,uv.getY(i)*r*.23);
    disque(r-5,r-4.85,or,.04);disque(r+4.85,r+5,or,.04);
    const marques=new T.InstancedMesh(new T.BoxGeometry(.14,.02,3),or,180);
    for(let i=0;i<180;i++){
      const a=i*Math.PI/90;
      marques.setMatrixAt(i,new T.Matrix4().makeRotationY(-a).setPosition(r*Math.cos(a),.045,r*Math.sin(a)));
    }
    terre.add(marques);
  }
  const pont=new T.Mesh(new T.CylinderGeometry(52,13,16,64),new T.MeshStandardMaterial({color:0x143948,flatShading:true}));
  pont.position.y=15;terre.add(pont);
  const relief=cretes(terre);
  const lumiere=document.createElement('canvas');lumiere.width=lumiere.height=128;
  const g=lumiere.getContext('2d')!,diffus=g.createRadialGradient(64,64,0,64,64,64);
  diffus.addColorStop(0,'#ffffff');diffus.addColorStop(.24,'#ffffff77');diffus.addColorStop(1,'#ffffff00');
  g.fillStyle=diffus;g.fillRect(0,0,128,128);
  const halo=new T.CanvasTexture(lumiere);
  const modeles=new T.Group();
  const variantes=Array.from({length:4},(_,i)=>ecrin(modeles,i,[0xffb378,0x88fae3,0xceadff,0xffcb69][i]!));
  // Ombres de contact et reflet des lanternes, une texture partagée.
  const ombre=new T.MeshBasicMaterial({map:halo,color:0x01031b,transparent:true,opacity:.88,depthWrite:false});
  const reflet=new T.MeshBasicMaterial({map:halo,color:0xffae51,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending});
  const bornes=new T.InstancedMesh(new T.BoxGeometry(2,.03,.18),new T.MeshBasicMaterial({color:0xffac7c}),288);
  for(let i=0;i<288;i++){
    const a=2*Math.PI*i/288;
    bornes.setMatrixAt(i,new T.Matrix4().makeRotationY(-a).setPosition(Math.cos(a)*163.4,.05,Math.sin(a)*163.4));
  }
  terre.add(bornes);
  const solOmbre=new T.PlaneGeometry(19,15),solReflet=new T.PlaneGeometry(4.6,8);
  const lot=new T.Group();terre.add(lot);
  const secteurs:{centre:T.Group;detail:T.Group;lointain:T.Group;enseigne:T.Sprite;bandes:(visible:boolean)=>void}[]=[];
  const supprimer=()=>{
    lot.traverse(obj=>{
      if(obj.userData.partage)return;
      if(obj instanceof T.InstancedMesh)obj.dispose();
      if(obj instanceof T.Mesh || obj instanceof T.Sprite){
        if(obj instanceof T.Mesh)obj.geometry.dispose();
        if(obj.material.map!==asphalte)obj.material.map?.dispose();obj.material.dispose();
      }
    });
    lot.clear();secteurs.length=0;
  };
  function installer(escales:Escale[]){
    supprimer();
    const routes=new Set<string>();
    const etages=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10),new T.MeshBasicMaterial(),Math.max(1,escales.length*5));
    etages.count=escales.length*5;etages.frustumCulled=false;
    lot.add(etages);
    for(const [index,e] of escales.entries()){
      if(!routes.has(e.pays)){
        routes.add(e.pays);
        const a=e.angle-.046;
        const b=new T.Mesh(new T.BoxGeometry(6,.03,98),route.clone());
        b.rotation.y=-a;b.position.set(158*Math.sin(a),0,-158*Math.cos(a));lot.add(b);
      }
      const centre=new T.Group();lot.add(centre);centre.position.set(e.x,0,e.z);
      centre.rotation.y=-e.angle+(Math.hypot(e.x,e.z)<158?Math.PI:0);
      const variante=index%4;
      const detail=variantes[variante]!.clone();
      detail.traverse(o=>{o.userData.partage=true;});
      centre.add(detail);
      const lointain=new T.Group();centre.add(lointain);
      const h=[9.4,11,9.4,12.6][variante]!;
      const matrices:T.Matrix4[]=[];
      const masque=new T.Matrix4().makeScale(0,0,0);
      const bandes=(visible:boolean)=>{
        for(let j=0;j<5;j++)etages.setMatrixAt(index*5+j,visible?matrices[j]!:masque);
        etages.instanceMatrix.needsUpdate=true;
      };
      for(let j=0;j<5;j++){
        const rayon=3.93-j*.255;
        matrices.push(new T.Matrix4().makeScale(rayon,.13,rayon).setPosition(e.x,1.3+j*h*.19,e.z));
        etages.setColorAt(index*5+j,new T.Color(e.teinte));
      }
      bandes(false);lointain.visible=false;
      const masse=new T.Mesh(new T.CylinderGeometry(2.45,3.8,h,10),new T.MeshStandardMaterial({color:0x192844,metalness:.45}));
      masse.position.y=h*.5;lointain.add(masse);
      const cloche=new T.Mesh(variante%2?new T.ConeGeometry(2.95,4,8):new T.SphereGeometry(3,10,6),new T.MeshStandardMaterial({color:e.teinte,metalness:.33}));
      cloche.position.y=h+(variante%2?1.95:0);lointain.add(cloche);
      const clair=new T.Mesh(new T.CylinderGeometry(3,3,.32,10),new T.MeshBasicMaterial({color:e.teinte}));
      clair.position.y=h;lointain.add(clair);
      const om=new T.Mesh(solOmbre,ombre);
      om.userData.partage=true;om.rotation.x=-Math.PI/2;om.position.set(.9,.066,0);centre.add(om);
      const feu=new T.Mesh(solReflet,reflet);
      feu.userData.partage=true;feu.rotation.x=-Math.PI/2;feu.position.set(0,.075,4.6);detail.add(feu);
      const panneau=document.createElement('canvas');panneau.width=1024;panneau.height=296;
      const c=panneau.getContext('2d')!;const verre=c.createLinearGradient(0,0,0,296);
      verre.addColorStop(0,'#191933f5');verre.addColorStop(1,'#051426eb');
      c.fillStyle=verre;c.beginPath();c.roundRect(5,5,1014,286,35);c.fill();
      c.lineWidth=5;c.strokeStyle='#ffdd98';c.stroke();
      c.fillStyle='#'+e.teinte.toString(16).padStart(6,'0');c.font='bold 49px system-ui';c.textAlign='center';
      c.fillText(e.pays.toUpperCase()+'   /   '+e.score+' %',512,78,970);
      c.fillStyle='#fff4da';c.font='bold 68px system-ui';c.fillText(e.studio,512,166,970);
      c.font='47px system-ui';c.fillText(e.titre,512,249,970);
      const map=new T.CanvasTexture(panneau);map.colorSpace=T.SRGBColorSpace;
      const label=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
      label.scale.set(7.2,2.08,1);label.position.set(0,5.41,4.56);detail.add(label);
      secteurs.push({centre,detail,lointain,bandes,enseigne:label});
    }
  }
  return {installer,actualiser(p:T.Vector3){
    mer.position.set(p.x,-.4,p.z);
    relief.position.set(p.x,2,p.z);
    for(const {centre,detail,lointain,bandes,enseigne} of secteurs){
      const d=Math.hypot(centre.position.x-p.x,centre.position.z-p.z);
      centre.visible=d<230;
      detail.visible=d<(detail.visible?85:73);
      const distant=centre.visible&&!detail.visible;
      if(distant!==lointain.visible){lointain.visible=distant;bandes(distant);}
      enseigne.visible=d<36;
    }
  }};
}
