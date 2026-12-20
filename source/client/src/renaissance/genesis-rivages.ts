import * as T from 'three';
import type {Escale} from './genesis-atlas';

export function rivages(scene:T.Object3D) {
  const terre=new T.Group();
  scene.add(terre);
  terre.position.y=-24;
  const route=new T.MeshStandardMaterial({color:0x26374a,roughness:.46,metalness:.31});
  const or=new T.MeshBasicMaterial({color:0xffdba0});
  function disque(r:number,fin:number,m:T.Material,y:number) {
    const o=new T.Mesh(new T.RingGeometry(r,fin,384),m);
    o.rotation.x=-Math.PI/2;o.position.y=y;terre.add(o);return o;
  }
  const mer=disque(0,650,new T.MeshStandardMaterial({color:0x19566a,roughness:.32,metalness:.39}),-.4);
  disque(54,235,new T.MeshStandardMaterial({color:0x23665f}),0);
  for(const r of [112,158,204]){
    disque(r-5,r+5,route,.026);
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
  const relief=new T.InstancedMesh(new T.ConeGeometry(1,1,7),new T.MeshStandardMaterial({color:0x28616e,flatShading:true}),94);
  for(let i=0;i<94;i++){
    const a=2*Math.PI*i/94,r=275+18*Math.sin(i*12);
    relief.setMatrixAt(i,new T.Matrix4().makeScale(14,32+25*Math.cos(i*3),17).setPosition(Math.sin(a)*r,-6,Math.cos(a)*r));
  }
  terre.add(relief);
  const bornes=new T.InstancedMesh(new T.BoxGeometry(2,.03,.18),new T.MeshBasicMaterial({color:0xffac7c}),288);
  for(let i=0;i<288;i++){
    const a=2*Math.PI*i/288;
    bornes.setMatrixAt(i,new T.Matrix4().makeRotationY(-a).setPosition(Math.cos(a)*163.4,.05,Math.sin(a)*163.4));
  }
  terre.add(bornes);
  const lot=new T.Group();terre.add(lot);
  const secteurs:{centre:T.Group;detail:T.Group}[]=[];
  const supprimer=()=>{
    lot.traverse(obj=>{
      if(obj instanceof T.Mesh || obj instanceof T.Sprite){
        if(obj instanceof T.Mesh)obj.geometry.dispose();
        obj.material.map?.dispose();obj.material.dispose();
      }
    });
    lot.clear();secteurs.length=0;
  };
  function installer(escales:Escale[]){
    supprimer();
    const routes=new Set<string>();
    for(const e of escales){
      if(!routes.has(e.pays)){
        routes.add(e.pays);
        const a=e.angle-.049;
        const b=new T.Mesh(new T.BoxGeometry(6,.03,98),route.clone());
        b.rotation.y=-a;b.position.set(158*Math.sin(a),0,-158*Math.cos(a));lot.add(b);
      }
      const centre=new T.Group();lot.add(centre);centre.position.set(e.x,0,e.z);
      centre.rotation.y=-e.angle+(Math.hypot(e.x,e.z)<158?Math.PI:0);
      const h=7+e.score*.06+Math.round(e.x*e.z)%3;
      const detail=new T.Group();centre.add(detail);secteurs.push({centre,detail});
      const socle=new T.Mesh(new T.CylinderGeometry(5,5.5,.4,12),new T.MeshStandardMaterial({color:0x193442}));
      centre.add(socle);
      const tour=new T.Mesh(new T.CylinderGeometry(3.2,3.8,h,8),new T.MeshStandardMaterial({color:0x244455,metalness:.56,roughness:.22}));
      tour.position.y=h/2;centre.add(tour);
      const toit=new T.Mesh(new T.ConeGeometry(3.5,2.4,8),new T.MeshStandardMaterial({color:e.teinte,metalness:.45}));
      toit.position.y=h+1.15;centre.add(toit);
      const anneaux=new T.InstancedMesh(new T.CylinderGeometry(3.8,3.8,.14,8),new T.MeshBasicMaterial({color:e.teinte}),7);
      for(let j=0;j<7;j++)anneaux.setMatrixAt(j,new T.Matrix4().makeScale(1-.024*j,1,1-.024*j).setPosition(0,1.3+(h-1.3)*j/6,0));
      detail.add(anneaux);
      const baies=new T.InstancedMesh(new T.BoxGeometry(.37,.84,.12),new T.MeshStandardMaterial({color:e.teinte,emissive:e.teinte,emissiveIntensity:1.55}),144);
      const mat=new T.Matrix4(),teinte=new T.Color();
      for(let j=0;j<144;j++){
        const niveau=Math.floor(j/24), a=(j%24+.5)*Math.PI/12;
        const r=(3.8-.1*niveau)*.946;
        baies.setMatrixAt(j,mat.makeRotationY(a).setPosition(Math.sin(a)*r,1.3+(h-1.3)*(niveau+.5)/6,Math.cos(a)*r));
        baies.setColorAt(j,teinte.setScalar((j*37+Math.round(h))%7<3?.07:.88));
      }
      detail.add(baies);
      const porte=new T.Mesh(new T.BoxGeometry(2.42,3.8,.4),new T.MeshStandardMaterial({color:0x102331}));
      porte.position.set(0,1.9,3.68);detail.add(porte);
      const entree=new T.Mesh(new T.BoxGeometry(1.6,3.1,.42),new T.MeshBasicMaterial({color:e.teinte}));
      entree.position.set(0,1.6,3.72);detail.add(entree);
      const phare=new T.Mesh(new T.OctahedronGeometry(.63),new T.MeshBasicMaterial({color:e.teinte}));
      phare.position.y=h+2.55;centre.add(phare);
      const panneau=document.createElement('canvas');panneau.width=1024;panneau.height=296;
      const c=panneau.getContext('2d')!;c.fillStyle='#061826';c.fillRect(0,0,1024,296);
      c.fillStyle='#'+e.teinte.toString(16).padStart(6,'0');c.fillRect(0,0,1024,9);c.font='bold 49px system-ui';c.textAlign='center';
      c.fillText(e.pays.toUpperCase()+'   /   '+e.score+' %',512,78,970);
      c.fillStyle='#fff4da';c.font='bold 68px system-ui';c.fillText(e.studio,512,166,970);
      c.font='47px system-ui';c.fillText(e.titre,512,249,970);
      const map=new T.CanvasTexture(panneau);map.colorSpace=T.SRGBColorSpace;
      const label=new T.Sprite(new T.SpriteMaterial({map}));
      label.scale.set(7.6,2.2,1);label.position.set(0,5.25,4.2);detail.add(label);
    }
  }
  return {installer,actualiser(p:T.Vector3){
    mer.position.set(p.x,-.4,p.z);
    for(const {centre,detail} of secteurs){
      const d=Math.hypot(centre.position.x-p.x,centre.position.z-p.z);
      centre.visible=d<185;detail.visible=d<65;
    }
  }};
}
