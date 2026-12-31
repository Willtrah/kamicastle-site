import {estAnkama} from './atelier-studios';
import {houle} from './genesis-matieres';
import {liberer} from './genesis-formes';
import {planetesGenesis} from './genesis-planetes';
import {BORD_INTERIEUR,RAYON_MAP_GENESIS} from './genesis-pouvoirs-z';
import {cretes,dallage,ecrin} from './genesis-relief';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Escale} from './genesis-atlas';

// Le dessus opaque du cylindre de la cour est à -0,02, rayon inscrit
// 52 cos(π/96). On garde une marge sur les deux valeurs. Pour un point du
// monde du bas, on borne le rayon de son intersection avec ce disque.
// Au moindre doute (bord, plongée, vol sous le plateau), on garde le dessin.
export function sousLePlateau(camera:T.Vector3, rayon:number, sommet:number){
  if(camera.y<.15 || sommet>=-.03)return false;
  const origine=Math.hypot(camera.x,camera.z);
  if(origine>=51.8)return false;
  const t=(camera.y+.03)/(camera.y-sommet);
  return origine+(rayon-origine)*t<51.8;
}

export function rivages(scene:T.Object3D, habiller:(g:T.Group)=>void) {
  const terre=new T.Group();
  scene.add(terre);
  terre.position.y=-24;
  const voirie=new T.Group();
  terre.add(voirie);
  const asphalte=dallage(true);
  const route=new T.MeshStandardMaterial({map:asphalte,roughness:.44,metalness:.38});
  const paves=dallage();paves.repeat.set(28,28);
  const or=new T.MeshBasicMaterial({color:0xffdba0});
  function disque(r:number,fin:number,m:T.Material,y:number) {
    const o=new T.Mesh(new T.RingGeometry(r,fin,384),m);
    o.rotation.x=-Math.PI/2;o.position.y=y;voirie.add(o);return o;
  }
  const vague=houle();
  const mer=disque(0,650,new T.MeshStandardMaterial({
    color:0x186078, bumpMap:vague, bumpScale:.084, roughnessMap:vague, metalness:.39
  }),-.4);
  terre.add(mer);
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
    voirie.add(marques);
  }
  // Les filets d'or et les trois routes partagent chacun un matériau.
  for(const mat of [or,route]){
    const troncons=voirie.children.filter((o):o is T.Mesh=>o instanceof T.Mesh &&
      !(o instanceof T.InstancedMesh) && o.material===mat);
    const geos=troncons.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)});
    const lot=mergeGeometries(geos);
    geos.forEach(g=>g.dispose());
    if(!lot)continue;
    troncons.forEach(o=>{o.removeFromParent();o.geometry.dispose()});
    voirie.add(new T.Mesh(lot,mat));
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
  variantes.forEach(habiller);
  // Ombres de contact et reflet des lanternes, une texture partagée.
  const ombre=new T.MeshBasicMaterial({map:halo,color:0x01031b,transparent:true,opacity:.88,depthWrite:false});
  const reflet=new T.MeshBasicMaterial({map:halo,color:0xffae51,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending});
  const bornes=new T.InstancedMesh(new T.BoxGeometry(2,.03,.18),new T.MeshBasicMaterial({color:0xffac7c}),288);
  for(let i=0;i<288;i++){
    const a=2*Math.PI*i/288;
    bornes.setMatrixAt(i,new T.Matrix4().makeRotationY(-a).setPosition(Math.cos(a)*163.4,.05,Math.sin(a)*163.4));
  }
  voirie.add(bornes);
  const solOmbre=new T.PlaneGeometry(19,15),solReflet=new T.PlaneGeometry(4.6,8);
  const lot=new T.Group();terre.add(lot);
  const secteurs:{centre:T.Group;detail:T.Group;lointain:T.Group;rayon:number;toit:number;enseigne?:T.Sprite;inscrire:()=>T.Sprite;bandes:(visible:boolean)=>void}[]=[];
  const axes=new T.Group();
  let etages:T.InstancedMesh|undefined;
  const supprimer=()=>{
    for(const t of travaux.values()){t.effet.removeFromParent();liberer(t.effet)}
    travaux.clear();
    lot.traverse(obj=>{
      if(obj.userData.partage)return;
      if(obj instanceof T.InstancedMesh)obj.dispose();
      if(obj instanceof T.Mesh || obj instanceof T.Sprite){
        if(obj instanceof T.Mesh)obj.geometry.dispose();
        if(obj.material.map!==asphalte)obj.material.map?.dispose();obj.material.dispose();
      }
    });
    lot.clear();axes.clear();secteurs.length=0;
  };
  function installer(escales:Escale[]){
    supprimer();
    const routes=new Set<string>();
    const lumieres=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10),new T.MeshBasicMaterial(),Math.max(1,escales.length*5));
    etages=lumieres;
    lumieres.count=escales.length*5;lumieres.frustumCulled=false;
    lot.add(lumieres,axes);
    for(const [index,e] of escales.entries()){
      if(!routes.has(e.pays)){
        routes.add(e.pays);
        const a=e.angle-.046;
        const b=new T.Mesh(new T.BoxGeometry(6,.03,98),route.clone());
        b.rotation.y=-a;b.position.set(158*Math.sin(a),0,-158*Math.cos(a));axes.add(b);
      }
      const centre=new T.Group();lot.add(centre);centre.position.set(e.x,0,e.z);
      centre.rotation.y=-e.angle+(Math.hypot(e.x,e.z)<158?Math.PI:0);
      const atelier=estAnkama(e.studio);
      const variante=atelier?2:index%4;
      const detail=variantes[variante]!.clone();
      detail.traverse(o=>{o.userData.partage=true;});
      centre.add(detail);
      const lointain=new T.Group();centre.add(lointain);
      const h=[9.4,11,9.4,12.6][variante]!;
      const matrices:T.Matrix4[]=[];
      const masque=new T.Matrix4().makeScale(0,0,0);
      const bandes=(visible:boolean)=>{
        for(let j=0;j<5;j++)lumieres.setMatrixAt(index*5+j,visible?matrices[j]!:masque);
        lumieres.instanceMatrix.needsUpdate=true;
      };
      for(let j=0;j<5;j++){
        const rayon=3.93-j*.255;
        matrices.push(new T.Matrix4().makeScale(rayon,.13,rayon).setPosition(e.x,1.3+j*h*.19,e.z));
        lumieres.setColorAt(index*5+j,new T.Color(e.teinte));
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
      // Reporter le canevas de 1,16 Mio au premier passage près du studio.
      const inscrire=()=>{
      if(atelier){
        // Vitrail de la comète, aligné avec les deux vantaux de l'atelier.
        const vitre=document.createElement('canvas');vitre.width=256;vitre.height=384;
        const v=vitre.getContext('2d')!, ciel=v.createLinearGradient(0,0,0,384);
        ciel.addColorStop(0,'#102e42');ciel.addColorStop(.52,'#ea8765');ciel.addColorStop(.8,'#ffd77c');
        v.fillStyle=ciel;v.fillRect(0,0,256,384);v.fillStyle='#fff0b0';v.beginPath();v.arc(173,164,50,0,7);v.fill();
        v.fillStyle='#133742';v.beginPath();v.moveTo(0,293);v.lineTo(58,231);v.lineTo(111,265);v.lineTo(204,207);v.lineTo(256,278);v.lineTo(256,384);v.lineTo(0,384);v.fill();
        v.fillStyle='#ffcf75';for(let i=0;i<25;i++)v.fillRect((i*71)%256,(i*53)%112,3,3);
        v.fillStyle='#092d33';for(const x of [0,61,124,187,248])v.fillRect(x,0,8,384);
        for(const y of [0,70,296,374])v.fillRect(0,y,256,10);
        v.fillStyle='#ffd685';for(const x of [106,144])v.fillRect(x,205,6,56);
        v.fillStyle='#0c3036';v.fillRect(0,0,256,69);v.fillStyle='#ffd793';
        v.font='bold 44px Georgia';v.textAlign='center';v.fillText('ANKAMA',128,51,238);
        const t=new T.CanvasTexture(vitre);t.colorSpace=T.SRGBColorSpace;
        const porte=new T.Mesh(new T.PlaneGeometry(1.63,2.69),new T.MeshBasicMaterial({map:t,toneMapped:false}));
        porte.name='Vitrage';porte.position.set(0,1.735,4.286);detail.add(porte);
      }
      const panneau=document.createElement('canvas');panneau.width=1024;panneau.height=296;
      const c=panneau.getContext('2d')!;const verre=c.createLinearGradient(0,0,0,296);
      verre.addColorStop(0,'#191933f5');verre.addColorStop(1,'#051426eb');
      c.fillStyle=verre;c.beginPath();c.roundRect(5,5,1014,286,35);c.fill();
      c.lineWidth=5;c.strokeStyle='#ffdd98';c.stroke();
      c.fillStyle='#'+e.teinte.toString(16).padStart(6,'0');c.font='bold 49px system-ui';c.textAlign='center';
      c.fillText(e.pays.toUpperCase()+'   /   '+e.score+' %',512,78,970);
      c.fillStyle='#fff4da';c.font='bold 68px system-ui';c.fillText(e.studio,512,166,970);
      c.font='47px system-ui';c.fillText(e.titre,512,249,970);
      if(atelier){
        c.clearRect(0,0,1024,296);
        c.fillStyle='#0c3036';c.beginPath();c.roundRect(7,7,1010,282,30);c.fill();
        c.strokeStyle='#efc181';c.lineWidth=9;c.stroke();
        c.font='bold 118px Georgia';c.fillStyle='#ffe2a3';c.fillText('ANKAMA',512,151);
        c.font='bold 49px system-ui';c.fillStyle='#96efd5';c.fillText('A T E L I E R    /    A N I M A T I O N',512,227);
      }
      const map=new T.CanvasTexture(panneau);map.colorSpace=T.SRGBColorSpace;
      const label=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
      if(atelier)label.scale.set(4.85,1.4,1);else label.scale.set(7.2,2.08,1);
      label.position.set(0,atelier?8.51:5.41,atelier?3.14:4.56);detail.add(label);
      return label;
      };
      secteurs.push({centre,detail,lointain,bandes,inscrire,rayon:Math.hypot(e.x,e.z)+14,toit:h+4});
    }
  }
  type Point={x:number;z:number};
  const travaux=new Map<typeof secteurs[number],{debut:number;total:boolean;effet:T.Group;ange:T.Object3D;bris:T.InstancedMesh;angle:number}>();
  function ruine(o:Point){
    for(const [s,t] of travaux)if(t.total&&s.centre.position.x===o.x&&s.centre.position.z===o.z)return true;
    return false;
  }
  function briser(o:Point,total:boolean,depuis:Point){
    const s=secteurs.find(s=>s.centre.position.x===o.x&&s.centre.position.z===o.z);
    if(!s)return false;
    const ancien=travaux.get(s);
    if(ancien&&(!total||ancien.total))return false;
    if(ancien){ancien.effet.removeFromParent();liberer(ancien.effet)}
    const effet=new T.Group();terre.add(effet);effet.position.copy(s.centre.position);
    const [angeKami,autre]=planetesGenesis(effet);
    autre!.node.visible=false;
    const ange=angeKami!.node;ange.position.set(0,0,0);
    for(const enfant of ange.children.slice(1))enfant.visible=false;
    const bris=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({color:total?0xffab5e:0x98faff,emissive:0x284959,metalness:.5}),64);
    bris.frustumCulled=false;effet.add(bris);
    s.detail.traverse(o=>{if(o.name==='Vitrage')o.visible=false});
    travaux.set(s,{debut:performance.now(),total,effet,ange,bris,angle:Math.atan2(depuis.x-o.x,depuis.z-o.z)});
    return true;
  }
  const fragment=new T.Object3D();
  function reparer(p:Point){
    for(const [s,t] of travaux){
      let age=(performance.now()-t.debut)/1000;
      const libre=Math.hypot(p.x-t.effet.position.x,p.z-t.effet.position.z)>6.3;
      if(t.total&&!libre&&age>3){age=3;t.debut=performance.now()-3000}
      const soin=Math.max(0,Math.min(1,(age-3)/2));
      if(t.total)s.centre.scale.y=Math.max(.001,1-age*2,soin);
      t.ange.position.set(5*Math.sin(age*3),.9+soin*6,5*Math.cos(age*3));
      t.ange.rotation.y=age*3;t.ange.scale.setScalar(Math.min(1,Math.max(0,age-1)*3,(5-age>0?5-age:0)*3));
      for(let i=0;i<64;i++){
        const a=t.angle+(t.total?i*2.4:Math.sin(i*7)*.85),v=Math.min(1,age*1.6);
        const r=3.7+(1-soin)*v*(1.9+Math.sin(i)*1.6);
        fragment.position.set(Math.sin(a)*r,Math.max(.14,(t.total?i%10:2)+age*(i%7)-9*age*age)+soin*(i%7),Math.cos(a)*r);
        fragment.scale.set(.11,t.total?.51:.23,.06).multiplyScalar(1-soin);
        fragment.rotation.set(i+v*5,a,age*3);fragment.updateMatrix();t.bris.setMatrixAt(i,fragment.matrix);
      }
      t.bris.instanceMatrix.needsUpdate=true;
      if(soin===1){
        s.detail.traverse(o=>{if(o.name==='Vitrage')o.visible=true});
        t.effet.removeFromParent();liberer(t.effet);travaux.delete(s);
      }
    }
  }
  return {installer,briser,ruine,actualiser(p:T.Vector3,camera:T.Vector3){
    reparer(p);mer.position.set(p.x,-.4,p.z);
    const courant=performance.now()*.000021;
    vague.offset.set(p.x/16+courant,-p.z/16+courant*.61);
    relief.position.set(p.x,2,p.z);
    voirie.visible=!sousLePlateau(camera,RAYON_MAP_GENESIS+1,-23.9);
    axes.visible=voirie.visible;
    let eclairer=false;
    for(const secteur of secteurs){
      const {centre,detail,lointain,bandes,rayon,toit}=secteur;
      const d=Math.hypot(centre.position.x-p.x,centre.position.z-p.z);
      detail.visible=d<(detail.visible?85:73);
      centre.visible=d<230&&!sousLePlateau(camera,rayon,terre.position.y+(detail.visible?18:toit));
      const distant=centre.visible&&!detail.visible;
      if(distant)eclairer=true;
      if(distant!==lointain.visible){lointain.visible=distant;bandes(distant);}
      if(d<36&&!secteur.enseigne)secteur.enseigne=secteur.inscrire();
      if(secteur.enseigne){
        // L’enseigne est fixée sur la façade. Vue de dos elle dépassait
        // par les côtés de la tour et laissait un rectangle sans texte.
        const x=camera.x-centre.position.x,z=camera.z-centre.position.z;
        const face=x*Math.sin(centre.rotation.y)+z*Math.cos(centre.rotation.y);
        secteur.enseigne.visible=d<36 && face>Math.max(4.56,.68*Math.hypot(x,z));
      }
    }
    if(etages)etages.visible=eclairer;
  }};
}
