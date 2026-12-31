import * as T from 'three';
import {bloc,forme,groupe,plat,tube,tau,type Piece,type Tint} from './genesis-formes';

// Profils partagés du décor. Les médaillons gardent leur découpe en plan.
// Seules les subdivisions de leur épaisseur dépendent de la taille du détail.
export function tore(p:Piece,c:Tint,x:number,y:number,z:number,r:number,d:number,n=48) {
  const section=d<=.04?4:d<.1?6:8;
  return forme(p,new T.TorusGeometry(r,d,section,n),c,x,y,z);
}
// Filet incrusté au sol. Même largeur et même découpe circulaire que
// le tore, deux triangles par segment, aucune face sous le dallage.
export function filet(p:Piece,c:Tint,y:number,r:number,d:number,n:number){
  const objet=forme(p,new T.RingGeometry(r-d,r+d,n),c,0,y,0);
  objet.rotation.x=-Math.PI/2;
  return objet;
}
export function cercle(p:Piece,c:Tint,x:number,y:number,z:number,r:number,d:number,n=48){
  const objet=tore(p,c,x,y,z,r,d,n);
  objet.rotation.x=Math.PI/2;
  return objet;
}
export function boule(p:Piece,c:Tint,x:number,y:number,z:number,r:number,h=r,d=r) {
  const taille=Math.max(r,h,d);
  const n=taille<.05?8:taille<.18?12:taille<.38?16:22;
  const objet=forme(p,new T.SphereGeometry(1,n,n===22?16:n/2),c,x,y,z);
  objet.scale.set(r,h,d);
  return objet;
}
export function trait(p:Piece,c:Tint,r:number,...pts:[number,number,number][]) {
  const ligne=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));
  const etapes=pts.length===2?1:(pts.length-1)*(r<.08?3:4);
  return forme(p,new T.TubeGeometry(ligne,etapes,r,r<.08?4:r<.18?6:7),c);
}

// Brouillard et lampes fixes. Les sprites sont projetés face à la caméra,
// avec leur taille et leur opacité propres, dans une seule passe additive.
export function regrouperLueurs(parent:Piece,texture:T.Texture) {
  const sources:T.Sprite[]=[];
  parent.traverse(o=>{
    if(o instanceof T.Sprite && o.material.map===texture &&
      o.material.blending===T.AdditiveBlending) sources.push(o);
  });
  if(sources.length<2)return;
  parent.updateWorldMatrix(true,true);
  const inverse=parent.matrixWorld.clone().invert();
  const positions:number[]=[], coins:number[]=[], uv:number[]=[], indices:number[]=[], couleurs:number[]=[];
  let marge=0;
  sources.forEach((s,i)=>{
    const m=inverse.clone().multiply(s.matrixWorld);
    const centre=new T.Vector3().setFromMatrixPosition(m);
    const taille=new T.Vector3().setFromMatrixScale(m);
    marge=Math.max(marge,.5*Math.hypot(taille.x,taille.y));
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]] as const) {
      positions.push(centre.x,centre.y,centre.z);
      coins.push((a-.5)*taille.x,(b-.5)*taille.y);
      uv.push(a,b);
      couleurs.push(...s.material.color.toArray(),s.material.opacity);
    }
    const j=i*4;
    indices.push(j,j+1,j+2,j,j+2,j+3);
    s.removeFromParent();
    s.material.dispose();
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('coin',new T.Float32BufferAttribute(coins,2));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(couleurs,4));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius+=marge;
  const mat=new T.MeshBasicMaterial({map:texture,vertexColors:true,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 coin;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',
      'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.); mvPosition.xy+=coin; gl_Position=projectionMatrix*mvPosition;'
    );
  };
  const nappe=forme(parent,geo,mat);
  nappe.raycast=()=>{};
}

const calcaire=0xf5dfb8,marbre=0xaf99aa,ardoise=0x143044,patine=0x117570,or=0xe6a348;
const ambre=plat(0xffdb94),lueur=plat(0xffefb4);
function arcade(p:Piece,x:number,y:number,z:number,r:number,h:number,b:number,d:number,c:Tint){
 const s=new T.Shape();
 s.moveTo(-r-b,0);s.lineTo(-r-b,h);s.absarc(0,h,r+b,Math.PI,0,true);
 s.lineTo(r+b,0);s.lineTo(r,0);s.lineTo(r,h);s.absarc(0,h,r,0,Math.PI,false);
 s.lineTo(-r,0);s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1,curveSegments:r>1?9:7});
 forme(p,geo,c,x,y,z);
}
function tour(p:Piece,x:number,z:number,r:number,h:number){
 const g=groupe(p,x,0,z);
 tube(g,calcaire,0,h/2,0,r*.91,r,h,32);
 for(const [a,w,d,c] of [[.06,1.08,.12,marbre],[.1,1.095,.018,or],[.67,1,.022,marbre],[.69,1.017,.009,or],[.97,1.14,.085,marbre],[1,1.16,.025,or]] as const)
   tube(g,c,0,h*a,0,r*w,r*w*.96,h*d,32);
 for(let i=0;i<10;i++){
   const k=groupe(g);k.rotation.y=i*tau/10;
   bloc(k,ardoise,0,h*.818,r*.947,r*.33,h*.159,.054);
   bloc(k,i%3?ambre:lueur,0,h*.82,r*.965,r*.213,h*.14,.06);
   bloc(k,or,0,h*.82,r*.988,.042,h*.15,.03);
   bloc(k,marbre,0,h*.714,r*.95,r*.41,.14,.29);
   if(i%2===0)bloc(k,patine,0,h*.5,r*.98,r*.157,h*.16,.07);
   const v=groupe(k);v.rotation.y=Math.PI/10;
   bloc(v,calcaire,0,h*.84,r*.94,.115,h*.31,.22);
 }
 const top=r*2.95;
 forme(g,new T.LatheGeometry([[1.34,0],[1.24,.043],[.85,.218],[.55,.416],[.24,.7],[.032,1]].map(([a,b])=>new T.Vector2(a!*r,b!*top)),32),ardoise,0,h,0);
 for(let i=0;i<10;i++){
   const k=groupe(g);k.rotation.y=i*tau/10;
   trait(k,or,.025,[0,h,1.33*r],[0,h+top*.21,.885*r],[0,h+top*.45,.525*r],[0,h+top,.03*r]);
 }
 tube(g,or,0,h+top+.15,0,.01,.14,.85);
 forme(g,new T.OctahedronGeometry(.2),lueur,0,h+top,0);
}
export function construireChateau(p:Piece){
 const g=groupe(p);
 g.name='La porte de l’Éclipse';
 // Galerie traversante et cinq tours. La première travée reste ouverte jusqu’au seuil.
 tour(g,0,-3,2.77,14.55);
 for(const s of [-1,1]){
   tour(g,s*5.2,-1.7,1.93,11.38);
   tour(g,s*9,2,1.63,7.77);
   bloc(g,marbre,s*5,3.55,.34,7,7.1,4.52);
   bloc(g,calcaire,s*5,6.94,.34,7.2,.43,4.71);
   for(let j=0;j<7;j++){
     const x=s*(2.5+j*.87);
     bloc(g,calcaire,x,7.42,2.43,.56,.67,.52);
     bloc(g,ardoise,x,4.86,2.624,.47,1.79,.11);
     bloc(g,ambre,x,4.86,2.69,.23,1.51,.05);
     bloc(g,calcaire,x,2.26,2.68,.37,4.19,.41);
   }
   bloc(g,calcaire,2.49*s,4.78,1.7,1.74,9.56,5.92);
   bloc(g,or,2.4*s,5.98,4.723,1.98,.16,.13);
   bloc(g,patine,s*2.94,3.3,4.74,.56,4.37,.07);
   forme(g,new T.OctahedronGeometry(.26),lueur,s*2.94,3.62,4.84).scale.y=1.84;
 }
 bloc(g,calcaire,0,7.64,1.7,5.4,4.08,5.94);
 for(let j=0;j<4;j++)arcade(g,0,0,4.72-j*1.04,1.54,3.88,.43,.32,j%2?marbre:calcaire);
 arcade(g,0,0,5.04,1.53,3.88,.072,.062,or);
 // Portail de la bibliothèque. Vantaux nervurés et vitrail de l’Éclipse.
 bloc(g,ardoise,0,2.91,.236,3.46,5.82,.33);
 const emeraude=plat(0x56ecbb);
 for(const s of [-1,1]){
   for(let j=0;j<5;j++)bloc(g,j%2?0x084d54:0x155f60,s*(.16+.31*j),2.7,.444,.29,5.4,.068);
   for(const h of [.45,1.03,3.9])bloc(g,or,s*.78,h,.503,1.47,.062,.047);
   bloc(g,ambre,s*.036,2.66,.524,.028,5.32,.032);
   bloc(g,or,s*1.41,2.65,.523,.056,5.3,.055);
   // Les bannières descendent du linteau entre les fenêtres du château.
   for(const x of [3.84,7.36]){
     bloc(g,0x09464b,s*x,4.45,3.03,.82,4.48,.074);
     for(const bord of [-1,1])bloc(g,or,s*x+.36*bord,4.45,3.08,.04,4.48,.025);
     bloc(g,ambre,s*x,3.55,3.09,.34,.34,.042).rotation.z=Math.PI/4;
   }
 }
 for(const r of [.88,1.13])tore(g,or,0,2.48,.58,r,.041,32);
 for(let j=0;j<12;j++){
   const a=j*tau/12,rayon=groupe(g,0,2.48,.591);
   rayon.rotation.z=a;
   bloc(rayon,j%3?emeraude:lueur,0,.652,0,j%3?.079:.132,j%3?.29:.48,.034);
   bloc(rayon,ambre,0,1.014,0,.116,.116,.048).rotation.z=.785;
 }
 forme(g,new T.OctahedronGeometry(.348),emeraude,0,2.48,.68).scale.set(.8,1.38,.66);
 for(let i=-2;i<=2;i++){
   const h=i===0?2.45:2.05;
   bloc(g,ardoise,i*.91,7.46,4.72,.8,2.65,.134);
   bloc(g,ambre,i*.91,7.4,4.804,.61,h,.05);
   arcade(g,.91*i,6.12,4.829,.319,h-.21,.082,.054,or);
   bloc(g,patine,i*.91,7.42,4.852,.044,h,.03);
 }
 bloc(g,or,0,9.54,1.65,7.08,.19,6.35);
 tube(g,ardoise,0,10.81,1.65,.05,5,2.44,4).rotation.y=Math.PI/4;
 const halo=tore(g,or,0,11,-4.24,10.55,.326,104);
 halo.scale.z=.64;
 tore(g,ambre,0,11,-4.24,10.92,.057,104);
 for(let i=0;i<32;i++){
   const a=tau*i/32;
   forme(g,new T.OctahedronGeometry(i%4?.142:.37),lueur,Math.sin(a)*10.92,11+Math.cos(a)*10.92,-4.24);
 }
 for(let i=0;i<12;i++){
   bloc(g,i%2?calcaire:marbre,0,.035,5.6+i*.705,4.15,.048,.685);
   for(const s of [-1,1]){
     bloc(g,or,s*1.93,.071,5.6+i*.705,.062,.025,.703);
     if(!(i%3)){
       tube(g,ardoise,s*2,.358,5.6+i*.705,.104,.167,.698,10);
       forme(g,new T.OctahedronGeometry(.156),lueur,s*2,.79,5.6+i*.705);
     }
   }
 }
}
export function galerie(p:Piece){
 tube(p,0x423448,0,-.17,0,12,12,.31,64);
 for(const r of [2.4,2.59,4.4,4.46])cercle(p,r<3?ambre:or,0,.005,0,r,.029,84);
 for(const s of [-1,1]){
   for(let j=0;j<3;j++){
     const a=groupe(p,0,0,-3.35+j*3.86);
     tube(a,calcaire,s*4.77,3.9,0,.235,.367,7.8,20);
     tube(a,or,s*4.77,4.5,0,.42,.42,.23,16);
     trait(a,calcaire,.17,[s*4.77,6,0],[s*4.35,7.82,0],[s*2.1,9.03,0],[0,9.36,0]);
   }
 }
 for(let i=-2;i<=2;i++){
   const x=i*1.73;
   bloc(p,0x4d4865,x,5.6,-5.24,1.78,6,.29);
   bloc(p,plat(0xffe6bc),x,5.59,-5.04,1.14,4.39,.14);
   arcade(p,x,3.6,-4.93,.57,3.88,.196,.24,calcaire);
   bloc(p,or,x,5.58,-4.868,.081,4.3,.15);
 }
 cercle(p,lueur,0,7.48,0,2.68,.084);
 cercle(p,or,0,7.59,0,2.91,.11);
}
