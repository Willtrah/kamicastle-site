import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Décor original de Kamicastle. Les volumes, dessins et matériaux sont locaux.
// Le chargeur ne demande ce module qu'après le choix d'une visite.
export function construireAtelier(nom: string) {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.04,45);
  scene.background=new T.Color(0x243546);
  const geos:T.BufferGeometry[]=[];
  const actifs=new Set<{dispose():void}>();
  function garder<A extends {dispose():void}>(a:A){actifs.add(a);return a}
  let graine=571;
  const hasard=()=> (graine=graine*16807%2147483647)/2147483647;
  const bois=0xb36a40, ebene=0x48302a, nuit=0x112434, or=0xd6a464, lagon=0x267771, papier=0xffe6c1;
  function volume(g:T.BufferGeometry,teinte:number,x:number,y:number,z:number,angle=0,rx=0,ry=0){
    const c=new T.Color(teinte), count=g.getAttribute('position').count;
    const couleurs=new Float32Array(count*3);
    for(let i=0;i<count;i++)c.toArray(couleurs,i*3);
    g.setAttribute('color',new T.BufferAttribute(couleurs,3));
    g.rotateX(rx).rotateZ(angle).rotateY(ry).translate(x,y,z);
    geos.push(g);
  }
  function bloc(x:number,y:number,z:number,w:number,h:number,l:number,c:number,rz=0,rx=0,ry=0){
    volume(new T.BoxGeometry(w,h,l),c,x,y,z,rz,rx,ry);
  }
  function pot(x:number,y:number,z:number,r:number,h:number,c:number,a=0){
    volume(new T.CylinderGeometry(r,r*.85,h,14),c,x,y,z,a);
  }
  function motif(w:number,h:number,peindre:(c:CanvasRenderingContext2D)=>void){
    const canevas=document.createElement('canvas');canevas.width=w;canevas.height=h;
    const c=canevas.getContext('2d')!;peindre(c);
    const t=garder(new T.CanvasTexture(canevas));t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
    return t;
  }
  function panneau(t:T.Texture,x:number,y:number,z:number,w:number,h:number,rx=0,ry=0,alpha=false){
    const m=garder(new T.MeshBasicMaterial({map:t,toneMapped:false,transparent:alpha,depthWrite:!alpha}));
    const p=new T.Mesh(garder(new T.PlaneGeometry(w,h)),m);
    p.position.set(x,y,z);p.rotation.set(rx,ry,0);scene.add(p);return p;
  }
  const ao=motif(128,128,c=>{
    const f=c.createRadialGradient(64,64,3,64,64,64);
    f.addColorStop(0,'#1c102ae0');f.addColorStop(.55,'#1e163176');f.addColorStop(1,'#180f2800');
    c.fillStyle=f;c.fillRect(0,0,128,128);
  });
  const appui=(x:number,y:number,z:number,w:number,h:number)=>panneau(ao,x,y+.006,z,w,h,-Math.PI/2,0,true);
  // Verrière sur une ville au soleil couchant, entourée de poutrelles en relief.
  const ciel=motif(1024,512,c=>{
    const f=c.createLinearGradient(0,0,0,512);
    ['#436d99','#e7a5a3','#ffe3a2','#df8771','#463563'].forEach((v,i)=>f.addColorStop(i/4,v));
    c.fillStyle=f;c.fillRect(0,0,1024,512);
    c.fillStyle='#ffefb9';c.beginPath();c.arc(716,184,77,0,7);c.fill();
    c.fillStyle='#ffdfa94a';
    for(let i=0;i<42;i++){c.beginPath();c.ellipse(hasard()*1024,60+hasard()*187,30+hasard()*94,1+hasard()*5,-.05,0,7);c.fill()}
    for(let k=0;k<3;k++){
      for(let x=0;x<1024;){
        const y=224+k*84+hasard()*84,w=14+hasard()*62;
        c.fillStyle=['#b16677','#6c5168','#353852'][k]!;
        c.fillRect(x,y,w,512);if(hasard()>.5)c.fillRect(x+5,y-23,5,30);
        c.fillStyle='#ffda91';
        for(let xx=x+4;xx<x+w-4;xx+=9)for(let yy=y+9;yy<512;yy+=14)if(hasard()>.68)c.fillRect(xx,yy,4,6);
        x+=w-.5;
      }
    }
  });
  panneau(ciel,0,3,-5,13,6.6);
  for(const cote of [-1,1]){
    bloc(cote*5,2.4,0,.24,5.4,10,0x345059);
    bloc(cote*3.86,2.5,-4.75,2.6,5,.25,0x704739);
    for(let k=0;k<21;k++)for(let m=0;m<5;m++)
      bloc(cote*(2.76+m*.52+(k%2)*.24),.12+k*.24,-4.61,.505,.224,.08,[0x9a5642,0x743c35,0xac644b,0x804837][Math.floor(hasard()*4)]!);
    bloc(cote*2.52,2.5,-4.51,.19,5,.28,nuit);
    bloc(cote*2.53,2.65,-4.36,.039,4.7,.025,or);
    for(let i=0;i<4;i++)bloc(cote*4.77,2.5,-4+i*2.5,.34,5,.25,nuit);
  }
  for(let i=-3;i<=3;i++)bloc(i*.83,2.5,-4.66,.063,5,.14,nuit);
  for(const h of [.9,1.8,3.8,4.7])bloc(0,h,-4.6,5,.07,.12,nuit);
  bloc(0,.52,-4.56,5.1,1.05,.34,lagon);bloc(0,1.07,-4.5,5.15,.095,.48,bois);
  bloc(0,5,0,11,.16,11,0x29383c);
  for(let i=0;i<6;i++)bloc(0,4.71,-4.6+i*1.7,10,.34,.22,ebene);
  for(let i=0;i<32;i++)bloc(-4.96+i*.32,-.06,0,.317,.12,10,[0x985e43,0x86543c,0xa46d4a,0x804530][i%4]!);
  for(const x of [-3.44,3.44]){
    bloc(x,1.37,-3.92,1.73,2.74,.44,ebene);
    for(let k=0;k<5;k++){
      const y=k*.53+.16;
      bloc(x,y,-3.76,1.8,.064,.59,bois);
      for(let j=0;j<13;j++){
        const h=.24+hasard()*.21;
        bloc(x-.724+j*.12,y+.039+h/2,-3.57,.108,h,.22,[lagon,nuit,or,0xb35a46,papier,0x648ea0][Math.floor(hasard()*6)]!);
      }
    }
  }
  const signe=motif(1024,192,c=>{
    c.fillStyle='#132b32';c.fillRect(0,0,1024,192);c.strokeStyle='#e2b470';c.lineWidth=4;c.strokeRect(12,12,1000,168);
    c.textAlign='center';c.font='bold 92px Georgia';c.fillStyle='#ffe2a3';c.fillText(nom.toUpperCase(),512,114,930);
    c.font='500 23px system-ui';c.fillStyle='#96eed1';c.fillText('A T E L I E R    /    A N I M A T I O N',512,156);
  });
  bloc(0,3.43,-3.93,3.62,.75,.11,ebene);panneau(signe,0,3.43,-3.862,3.57,.688);
  for(const x of [-1.6,1.6])bloc(x,4.3,-3.91,.028,1.06,.025,or);
  // La comète de l'atelier. Une illustration en couches et sa planche de poses.
  function paysage(c:CanvasRenderingContext2D,phase=0,sujet=false){
    if(!sujet){
    const f=c.createLinearGradient(0,0,0,384);f.addColorStop(0,'#131e50');f.addColorStop(.66,'#387e98');f.addColorStop(1,'#f9b882');
    c.fillStyle=f;c.fillRect(0,0,640,384);
    for(let i=0;i<120;i++){c.fillStyle='#fff9ce';c.fillRect(hasard()*640,hasard()*232,2,2)}
    c.beginPath();c.arc(408,140,87,0,7);c.fillStyle='#fff2c5';c.fill();
    for(let j=0;j<3;j++){
      c.fillStyle=['#487e90','#255869','#082941'][j]!;c.beginPath();c.moveTo(0,384);
      for(let i=0;i<=16;i++)c.lineTo(i*40,220+j*48+Math.sin(i*.77+j)*36-hasard()*64);
      c.lineTo(640,384);c.fill();
    }
    }
    if(phase<0)return;
    c.save();c.translate(284+phase*126,167-50*Math.sin(phase*3.1));c.rotate(-.27+phase*.6);
    c.beginPath();c.moveTo(-265,19);c.bezierCurveTo(-132,-54,-62,102,-10,-15);c.lineTo(-7,16);c.quadraticCurveTo(-58,57,-265,19);
    c.fillStyle='#ffbe70';c.fill();
    c.beginPath();c.moveTo(-40,25);c.lineTo(-10,-65);c.lineTo(14,-30);c.lineTo(75,-25);c.lineTo(36,15);c.lineTo(-6,50);c.closePath();
    c.fillStyle='#fa6445';c.fill();c.fillStyle='#ffe4a8';c.beginPath();c.moveTo(-7,49);c.lineTo(9,-3);c.lineTo(75,-25);c.fill();c.restore();
  }
  // Séparer le sujet du décor sur l'écran central pour animer la pose sans repeindre la texture.
  const affiche=motif(640,384,c=>paysage(c,-1));
  const anim=motif(640,384,c=>paysage(c,0,true));
  const esquisse=motif(640,384,c=>{
    c.fillStyle='#ffedcd';c.fillRect(0,0,640,384);
    c.strokeStyle='#d2b18a';
    for(let i=0;i<640;i+=32){c.strokeRect(i,0,32,384);c.strokeRect(0,i,640,32)}
    c.strokeStyle='#294050';c.lineWidth=4;
    for(let i=0;i<4;i++){c.beginPath();c.arc(339,180,102+i*1.1,0,7);c.stroke()}
    c.strokeStyle='#c04e31';c.lineWidth=7;c.beginPath();c.moveTo(20,274);c.bezierCurveTo(200,158,121,357,345,154);c.lineTo(309,209);c.lineTo(386,108);c.lineTo(437,132);c.lineTo(320,262);c.closePath();c.stroke();
    c.font='italic 29px Georgia';c.fillStyle='#294050';c.fillText('Étude de mouvement',22,45);
  });
  const poses=motif(768,512,c=>{
    c.fillStyle='#f7e3ba';c.fillRect(0,0,768,512);
    c.fillStyle='#45322e';c.font='bold 32px Georgia';c.fillText('01    /    La comète',30,50);
    for(let i=0;i<6;i++){c.save();c.translate(24+242*(i%3),80+205*Math.floor(i/3));c.scale(.354,.4);paysage(c,i/5);c.restore()}
  });
  for(const x of [-3.56,3.56]){bloc(x,3.44,-4.36,1.62,1.14,.085,nuit);panneau(poses,x,3.44,-4.309,1.54,1.04)}
  function dessinerTable(x:number,z:number,hero:boolean){
    appui(x,0,z,4.2,2.6);
    bloc(x,.88,z,2.76,.11,1.18,bois);bloc(x,.79,z,2.62,.08,.98,ebene);
    for(const k of [-1,1]){
      bloc(x+k*1.21,.41,z,.09,.82,.86,nuit);
      bloc(x+k*1.21,.08,z,.19,.12,1,or);
    }
    bloc(x,.947,z,.75,.035,.43,nuit);bloc(x,1.19,z-.23,.22,.52,.085,nuit);
    bloc(x,1.58,z-.2,1.49,.914,.085,nuit);panneau(hero?affiche:x<0?esquisse:poses,x,1.59,z-.15,1.41,.822);
    bloc(x,.972,z+.358,.86,.043,.258,nuit);
    for(let i=0;i<12;i++)bloc(x-.373+i*.067,1,z+.367,.05,.019,.19,0x6f827e);
    pot(x+.902,1.07,z+.21,.117,.274,lagon);
    for(let j=-2;j<3;j++)pot(x+.903+j*.03,1.26,z+.2,.014,.39,j%2?or:0xf16a43,-j*.21);
    for(let j=0;j<4;j++)bloc(x-.921,.96+j*.05,z+.19,.51,.049,.4,j%2?papier:0x9d4835,0,0,(j-2)*.1);
    pot(x-1.23,.975,z-.181,.145,.07,or);
    bloc(x-1.30,1.42,z-.18,.039,.91,.041,nuit,.18);
    bloc(x-1.205,1.957,z-.18,.485,.053,.04,or,.5);
    volume(new T.CylinderGeometry(.076,.205,.211,14),lagon,x-.99,1.99,z-.16,.48);
    const lampe=new T.Mesh(garder(new T.SphereGeometry(.094,12,8)),garder(new T.MeshBasicMaterial({color:0xffe3a7})));
    lampe.position.set(x-.943,1.89,z-.16);scene.add(lampe);
    // Tabouret, dossier courbe, croisillon et roulettes.
    const cx=x+.64, cz=z+1.04;
    pot(cx,.58,cz,.336,.13,nuit);pot(cx,.311,cz,.05,.55,or);
    bloc(cx,.804,cz+.235,.088,.49,.071,ebene);
    bloc(cx,1.027,cz+.241,.63,.386,.134,lagon,.04,-.15);
    for(let j=0;j<3;j++)bloc(cx,.088,cz,.64,.063,.056,nuit,0,0,Math.PI*j/3);
    appui(cx,0,cz,1.44,.85);
  }
  dessinerTable(0,-1.43,true);dessinerTable(-3.12,-1.43,false);dessinerTable(3.12,-1.43,false);
  const comete=panneau(anim,0,1.59,-1.575,1.41,.822,0,0,true);
  const lueur=new T.PointLight(0xffcb80,4,3);
  lueur.position.set(-.94,1.83,-1.43);scene.add(lueur);
  for(const x of [-1.94,1.94]){
    pot(x,.37,-2.62,.36,.73,0x99533d);appui(x,0,-2.62,1.32,1);
    for(let i=0;i<16;i++){
      const a=i*2.4, r=.1+hasard()*.42;
      const feuille=new T.SphereGeometry(1,7,5).scale(.126,.46+hasard()*.46,.083);
      feuille.rotateZ(-r*1.45).rotateY(-a);
      volume(feuille,[0x28856d,0x1d664e,0x84a45b][i%3]!,x+Math.cos(a)*r,1.16+hasard()*.54,-2.62+Math.sin(a)*r);
    }
  }
  // Grain dans le sens des lames, avec un reflet doux sous la lampe.
  const veinage=motif(512,192,c=>{
    c.fillStyle='#b77847';c.fillRect(0,0,512,192);
    for(let i=0;i<850;i++){
      const y=hasard()*192,x=hasard()*560-100;
      c.strokeStyle=i%3?'#71362128':'#ffc58022';
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+65,y-3,x+130,y+1);c.stroke();
    }
    const l=c.createRadialGradient(86,67,0,86,67,136);
    l.addColorStop(0,'#ffde87bf');l.addColorStop(1,'#ffcc7100');c.fillStyle=l;c.fillRect(0,0,512,192);
  });
  for(const x of [-3.12,0,3.12])panneau(veinage,x,.937,-1.43,2.75,1.17,-Math.PI/2);
  // Une passe opaque pour les meubles, jusqu'aux crayons. Aucun matériau partagé avec la cour.
  const bati=garder(mergeGeometries(geos)!);geos.forEach(g=>g.dispose());
  scene.add(new T.Mesh(bati,garder(new T.MeshStandardMaterial({vertexColors:true,roughness:.78}))));
  scene.add(new T.HemisphereLight(0xfff0d7,0x95b5ce,1.8));
  const soleil=new T.DirectionalLight(0xffc48b,3.4);soleil.position.set(4,4,-4);scene.add(soleil);
  const eclats=garder(new T.BufferGeometry());
  eclats.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:192},(_,i)=>(hasard()-.5)*[7,4,4][i%3]!),3));
  const poussiere=new T.Points(eclats,garder(new T.PointsMaterial({color:0xffdca1,opacity:.64,transparent:true,size:.016,depthWrite:false})));
  poussiere.position.set(0,2.34,-2);scene.add(poussiere);
  function rendre(r:T.WebGLRenderer,vue:number,entree:number,t:number){
    const ratio=r.domElement.clientWidth/Math.max(1,r.domElement.clientHeight);
    camera.aspect=ratio;camera.fov=ratio<.8?68:Math.min(62,95/ratio);camera.updateProjectionMatrix();
    // Les plans se déplacent latéralement, les affiches passent derrière les tables.
    camera.position.set(vue*2.2-.12,1.66, (ratio<.8?Math.max(2.72,3.15-(ratio-.42)*6):3.26)+entree*1.42);
    camera.lookAt(vue*3.51,ratio<.8?.99:1.75,-1.58);
    comete.position.set(.03+.044*Math.sin(t*1.42),1.59+Math.sin(t*2.85)*.054,-1.575);
    comete.rotation.z=.092*Math.cos(t*2.85);
    poussiere.rotation.y=t*.031;
    r.render(scene,camera);
  }
  return {rendre,detruire(){actifs.forEach(a=>a.dispose());actifs.clear()}};
}
