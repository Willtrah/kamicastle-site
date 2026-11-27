import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import hirondelle from './hirondelle.glb';
import figurine from './figurine-flash.glb';
import { anneaux } from './accords.mjs';
import { projecteurPapier } from './projecteur.mjs';

const tau = Math.PI * 2;
const mat = (color, metalness = 0, roughness = .72) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide, flatShading: true });
const encre = mat(0x203943), ardoise = mat(0x426168), bois = mat(0x805d46);
const or = mat(0xc99b5f, .48, .34), pale = mat(0xe7c991, .3);
const vert = mat(0x527e72), ivoire = mat(0xf1deac);
const poudre = new T.MeshBasicMaterial({color:0xd2a368});
const unite = new T.BoxGeometry(), ronde = new T.SphereGeometry(1,20,12);

function objet(parent, geom, matiere, x=0, y=0, z=0) {
  const m = new T.Mesh(geom, matiere);
  m.position.set(x,y,z); parent.add(m); return m;
}
function bloc(p,m,x,y,z,w,h,d) {
  const b = objet(p,unite,m,x,y,z); b.scale.set(w,h,d); return b;
}
function boule(p,m,x,y,z,r) { const b=objet(p,ronde,m,x,y,z); b.scale.setScalar(r); return b; }
function cyl(p,m,x,y,z,haut,bas,h,n=32) {return objet(p,new T.CylinderGeometry(haut,bas,h,n),m,x,y,z);}
function cercle(p,m,x,y,z,r,tube) {return objet(p,new T.TorusGeometry(r,tube,7,72),m,x,y,z);}
function pont(p,m,a,b,r) {
  const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);
  const t=cyl(p,m,0,0,0,r,r,d.length(),7);
  t.position.copy(u.addScaledVector(d,.5)); t.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return t;
}
function arcade(p,x,z,w,h,teinte) {
  const r=w/2, pied=h-r, ep=.17;
  const s=new T.Shape();
  s.moveTo(-r,0);s.lineTo(-r,pied);s.absarc(0,pied,r,Math.PI,0,true);
  s.lineTo(r,0);s.lineTo(r-ep,0);s.lineTo(r-ep,pied);
  s.absarc(0,pied,r-ep,0,Math.PI,false);s.lineTo(-r+ep,0);s.closePath();
  return objet(p,new T.ExtrudeGeometry(s,{depth:.22,bevelEnabled:false,curveSegments:12}),teinte,x,.06,z);
}
function ciel(scene) {
  const toile=document.createElement('canvas');toile.width=4;toile.height=512;
  const c=toile.getContext('2d'),d=c.createLinearGradient(0,0,0,512);
  [[0,'#101e31'],[.43,'#385461'],[.55,'#9c9880'],[.64,'#c79d78'],[.78,'#48636b'],[1,'#172b34']].forEach(([s,k])=>d.addColorStop(s,k));
  c.fillStyle=d;c.fillRect(0,0,4,512);
  const tex=new T.CanvasTexture(toile);tex.colorSpace=T.SRGBColorSpace;
  objet(scene,new T.SphereGeometry(85,32,20),new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false,depthWrite:false})).renderOrder=-10;
  const soleil=objet(scene,new T.CircleGeometry(3,64),new T.MeshBasicMaterial({color:0xf6d4a0,fog:false}),-14,10,-41);
  cercle(scene,poudre,soleil.position.x,10,-40.9,3.5,.027);
  let graine=77;const hasard=()=>{graine=(graine*1664525+1013904223)>>>0;return graine/4294967296;};
  const pts=[];
  for(let i=0;i<420;i++){const a=hasard()*tau, r=43+hasard()*19;pts.push(r*Math.cos(a),4+hasard()*34,r*Math.sin(a));}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  scene.add(new T.Points(geo,new T.PointsMaterial({color:0xf6dba9,size:.063,fog:false})));
  for(let couche=0;couche<2;couche++){
    const s=new T.Shape();s.moveTo(-70,-14);
    for(let i=0;i<=46;i++)s.lineTo(-70+i*3.2,1.3+Math.sin(i*.61+couche)*2.4+hasard()*2.8+couche);
    s.lineTo(78,-14); s.closePath();
    objet(scene,new T.ShapeGeometry(s),new T.MeshBasicMaterial({color:couche?0x51666c:0x85928c,side:T.DoubleSide}),0,-1,-33+couche*8);
  }
}
function architecture(scene) {
  cyl(scene,encre,0,-.6,0,4.7,3.9,1.15,12);cyl(scene,or,0,-.06,0,4.66,4.72,.12,12);
  cyl(scene,vert,0,.02,0,4.58,4.62,.12,12);
  for(const r of [2.8,3.05,4.25]) cercle(scene,or,0,.094,0,r,.014).rotation.x=-Math.PI/2;
  for(let i=0;i<24;i++){
    const a=i*tau/24, b=bloc(scene,pale,4*Math.sin(a),.095,4*Math.cos(a),.036,.012,i%3?.13:.28);b.rotation.y=a;
  }
  for(const x of [-3.75,3.75]){
    arcade(scene,x,-2.7,2.0,3.9,ardoise);
    for(const z of [-3,-5.6,-8.2]){
      const a=arcade(scene,x*1.18,z,2.5,4.7,ardoise);a.rotation.y=Math.PI/2;
      cyl(scene,pale,x*1.18,.44,z+1.23,.27,.36,.82,8);
    }
    bloc(scene,encre,x*1.18,-.08,-5.4,.83,.44,8.8);
    bloc(scene,or,x*1.18,.18,-5.5,.78,.08,8.7);
  }
  for(let j=0;j<15;j++) bloc(scene,j%3?bois:pale,0,.03,-3.8-j*.38,1.14,.12,.30);
  for(const x of [-.67,.67]){
    pont(scene,or,[x,.48,-3.7],[x,.48,-9.3],.021);
    for(let j=0;j<5;j++)bloc(scene,or,x,.26,-3.9-j*1.28,.045,.58,.045);
  }
  cyl(scene,encre,0,-.41,-10,2.1,1.38,.9,10);
  arcade(scene,0,-10.6,2.9,5,or);arcade(scene,0,-11.1,3.5,5.5,ardoise);
  const verriere=new T.Group();verriere.position.set(0,3.32,-10.35);scene.add(verriere);
  cercle(verriere,pale,0,0,0,1.19,.045);
  const tesselles=[];
  for(let k=0;k<8;k++){
    const g=new T.Shape();g.moveTo(0,.12);g.lineTo(.22,.55);g.lineTo(0,1.09);g.lineTo(-.22,.55);g.closePath();
    const m=mat(k%2?0x5e9a9a:0x7f927f);m.emissive.setHex(0x3b9679);m.emissiveIntensity=.07;
    const petale=objet(verriere,new T.ShapeGeometry(g),m);petale.rotation.z=k*tau/8;tesselles.push(m);
  }
  for(const x of [-1.33,1.33]){
    cyl(scene,bois,x,.39,.02,.34,.47,.65,8);cyl(scene,or,x,.75,.02,.28,.35,.09,12);
    pont(scene,or,[x,.76,.02],[x*1.16,2.16,.02],.085);
  }
  return tesselles;
}
function cadran(scene) {
  const cadre=new T.Group();cadre.position.set(0,2.53,.1);scene.add(cadre);
  cercle(cadre,bois,0,0,-.15,2.12,.105);cercle(cadre,pale,0,0,-.07,2.17,.032);
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    const dent=bloc(cadre, i%4?or:pale,2.05*Math.sin(a),2.05*Math.cos(a),.07,.022,i%4?.10:.17,.034);
    dent.rotation.z=-a;
  }
  const aiguille=objet(cadre,new T.ConeGeometry(.115,.42,4),ivoire,0,2.13,.22);
  aiguille.rotation.z=Math.PI;
  const bagues=anneaux.map((a,i)=>{
    const pivot=new T.Group();pivot.position.z=.13+i*.11;cadre.add(pivot);
    const m=mat(a.couleur,.35,.38);m.emissive.setHex(a.couleur);m.emissiveIntensity=.14;
    cercle(pivot,m,0,0,0,a.rayon,.043);
    const pierre=objet(pivot,new T.OctahedronGeometry(.145,0),m,0,a.rayon,.055);
    pierre.scale.set(.8,1.3,.7);cercle(pivot,or,0,a.rayon,0,.185,.019);
    for(const dir of [-1,1]){const t=bloc(pivot,pale,dir*.24,a.rayon-.024,0,.16,.022,.032);t.rotation.z=-dir*.18;}
    return {pivot,m};
  });
  return bagues;
}
function compagnon(scene,sombre) {
  const groupe=new T.Group();groupe.position.set(sombre?3.05:-3.04,1.63,.68);scene.add(groupe);
  const peau=mat(sombre?0x262731:0xf0c3cc,.1), trait=mat(sombre?0xe4d5b5:0x503e52);
  boule(groupe,peau,0,0,0,.56);
  const ceinture=cercle(groupe,sombre?or:mat(0xd890a8),0,-.05,0,.70,.051);
  ceinture.rotation.set(1.12,0,sombre?.48:-.43);
  const yeux=[],sourcils=[];
  for(const d of [-1,1]){
    const oeil=boule(groupe,trait,d*.18,.065,.509,.069);oeil.scale.set(.065,sombre?.03:.075,.034);yeux.push(oeil);
    const sourcil=bloc(groupe,trait,d*.18,.19,.496,.13,.018,.035);sourcil.rotation.z=d*(sombre?.20:.09);sourcils.push(sourcil);
    const joue=boule(groupe,mat(sombre?0x705262:0xdd899e),d*.31,-.067,.44,.064);joue.scale.set(.071,.032,.033);
  }
  const bouche=bloc(groupe,trait,0,-.12,.54,.13,.024,.023);bouche.rotation.z=sombre?-.17:.03;
  if(!sombre){const e=objet(groupe,new T.OctahedronGeometry(.12,0),ivoire,-.36,.45,.1);e.scale.y=1.3;}
  else {const frange=objet(groupe,new T.ConeGeometry(.34,.32,5),peau,-.16,.39,.20);frange.rotation.z=.76;}
  return {groupe,yeux,sourcils,bouche,sombre,base:groupe.position.y};
}
function modele(octets) {
  return new GLTFLoader().parseAsync(octets.buffer.slice(octets.byteOffset,octets.byteOffset+octets.byteLength),'');
}
const vues=[
  {c:[1.15,3.65,10.4],v:[0,2.35,-.24]},
  {c:[.15,2.95,7.4],v:[0,2.63,.04]},
  {c:[6.0,5.6,4.9],v:[0,2.3,-2.8]}
];
export async function monterScene(hote,donnees,perte) {
  const reduit=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(pointer: coarse), (max-width: 780px)').matches;
  const canvas=document.createElement('canvas'),options={antialias:!mobile,alpha:false,powerPreference:'low-power'};
  let renderer;
  try{
    const context=canvas.getContext('webgl2',options);
    if(context)renderer=new T.WebGLRenderer({...options,canvas,context});
  }catch{}
  if(!renderer)renderer=projecteurPapier();
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.35:1.75));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.20;
  const scene=new T.Scene();scene.fog=new T.FogExp2(0x587178,.026);
  const camera=new T.PerspectiveCamera(42,1,.08,150);
  scene.add(new T.HemisphereLight(0xffecd2,0x779097,2.0));
  const soleil=new T.DirectionalLight(0xffdaa8,2.5);soleil.position.set(-6,8,6);scene.add(soleil);
  const lune=new T.DirectionalLight(0x9de1dd,1.38);lune.position.set(3,5,-5);scene.add(lune);
  ciel(scene);const tesselles=architecture(scene),bagues=cadran(scene);
  const personnes=[compagnon(scene,false),compagnon(scene,true)];
  const [pli,figure]=await Promise.all([modele(hirondelle),modele(figurine)]);
  const oiseau=pli.scene;scene.add(oiseau);oiseau.scale.setScalar(.53);oiseau.rotation.y=-.37;
  const aileG=oiseau.getObjectByName('Aile_G'),aileD=oiseau.getObjectByName('Aile_D');
  const silhouette=figure.scene;silhouette.scale.setScalar(.54);silhouette.position.set(.48,.15,-4.5);silhouette.rotation.y=.42;scene.add(silhouette);
  hote.append(renderer.domElement);
  let actif=true,arrete=false,frame=0,precedent=0,age=0,cap=0,inclinaison=0,t0=0;
  let visee=new T.Vector3(...vues[0].v);const destination=new T.Vector3(),viseeCible=new T.Vector3();
  camera.position.set(...vues[0].c);
  function dimensions(){
    const w=hote.clientWidth,h=hote.clientHeight;if(!w||!h)return;
    camera.aspect=w/h;camera.fov=w/h<1.12?50:42;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  const ro=new ResizeObserver(dimensions);ro.observe(hote);dimensions();
  let doigt=null;
  hote.addEventListener('pointerdown',e=>{if(e.button!==0||!actif)return;doigt={id:e.pointerId,x:e.clientX,y:e.clientY,cap,inclinaison};hote.setPointerCapture(e.pointerId);});
  hote.addEventListener('pointermove',e=>{if(doigt?.id!==e.pointerId)return;cap=T.MathUtils.clamp(doigt.cap-(e.clientX-doigt.x)*.007,-.94,.94);inclinaison=T.MathUtils.clamp(doigt.inclinaison+(e.clientY-doigt.y)*.012,-1.0,1.4);});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])hote.addEventListener(ev,()=>{doigt=null;});
  function peindre(maintenant){
    frame=0;if(!actif||arrete||document.hidden)return;
    frame=requestAnimationFrame(peindre);
    const intervalle=renderer.logiciel?1/12:reduit.matches?1/18:mobile?1/30:1/45;
    const dt=(maintenant-precedent)/1000;if(dt<intervalle)return;
    precedent=maintenant;const delta=Math.min(dt,.12);if(!reduit.matches)age+=delta;
    const d=donnees(),n=d.etat.positions.filter(x=>!x).length;
    const base=vues[d.vue],angle=Math.atan2(base.c[0]-base.v[0],base.c[2]-base.v[2])+cap;
    const rayon=Math.hypot(base.c[0]-base.v[0],base.c[2]-base.v[2]);
    const l=reduit.matches?1:1-Math.exp(-delta*5);
    destination.set(base.v[0]+Math.sin(angle)*rayon,base.c[1]+inclinaison,base.v[2]+Math.cos(angle)*rayon);
    viseeCible.set(...base.v);camera.position.lerp(destination,l);visee.lerp(viseeCible,l);camera.lookAt(visee);
    for(let i=0;i<3;i++){
      const {pivot,m}=bagues[i], cible=-d.etat.positions[i]*tau/8;
      const ecart=Math.atan2(Math.sin(cible-pivot.rotation.z),Math.cos(cible-pivot.rotation.z));
      pivot.rotation.z+=ecart*(reduit.matches?1:1-Math.exp(-delta*13));
      m.emissiveIntensity=d.etat.positions[i]===0?.68:d.index===i?.35:.09;
    }
    tesselles.forEach(m=>m.emissiveIntensity=.07+.25*n);
    const libre=n===3;
    if(libre&&!t0)t0=age+.001;if(!libre)t0=0;
    const vol=reduit.matches?1:Math.min(1,Math.max(0,(age-t0)/4));
    const s=libre?vol:0,phase=libre&&!reduit.matches?Math.max(0,age-t0)*3.9:0;
    oiseau.position.set(s*(reduit.matches?0:.72*Math.sin((age-t0)*1.5)),2.53+s*(.95+.38*Math.sin(phase*.45)),.51-s*7.1);
    oiseau.rotation.y=libre?Math.PI+s*.32*Math.sin(phase*.35):-.37;oiseau.rotation.z=libre?.14*Math.sin(phase*.5):0;
    if(aileG&&aileD){const battement=libre?(reduit.matches?.38:.25+.55*Math.sin(phase)):.30+.08*n;aileG.rotation.z=-battement;aileD.rotation.z=battement;}
    for(const [i,p] of personnes.entries()){
      const choix=d.etat.guide===(i?'dark':'planete'),reagit=choix&&maintenant<d.reaction;
      p.groupe.position.y=p.base+(reduit.matches?0:Math.sin(age*1.5+i)*.065)+(reagit?.08:0);
      p.groupe.rotation.y=(i?-.19:.20)+(choix?.12:0);
      const cligne=!reduit.matches && (age+i*1.7)%4.8>4.63;
      p.yeux.forEach((o,k)=>o.scale.y=(cligne?.009:p.sombre?(reagit&&k===0?.061:.032):reagit?.097:.073));
      p.sourcils[0].position.y=.19+(p.sombre&&reagit?.115:0);p.bouche.rotation.z=p.sombre?(reagit?-.31:-.16):reagit?.21:.02;
    }
    renderer.render(scene,camera);
  }
  function reveil(){if(actif&&!arrete&&!document.hidden&&!frame){precedent=0;frame=requestAnimationFrame(peindre);}}
  function veille(){if(frame)cancelAnimationFrame(frame);frame=0;}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)veille();else reveil();});
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();arrete=true;veille();perte();});
  reveil();
  return {afficher(valeur){actif=valeur;renderer.domElement.hidden=!valeur;if(valeur){dimensions();reveil();}else veille();},recadrer(){cap=0;inclinaison=0;}};
}
