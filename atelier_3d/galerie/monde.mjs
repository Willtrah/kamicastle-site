import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import personnage from '../assets/character/character_optimized.glb';
import { Parcours, stations } from './cadence.mjs';

const el = id => document.getElementById(id);
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const petit = matchMedia('(pointer: coarse), (max-width: 680px)').matches;
const lireMemoire = () => { try { return JSON.parse(localStorage.getItem('kami.galerie.allures.1') || '{}') || {}; } catch { return {}; } };
const memoire = lireMemoire();
function garder() { try { localStorage.setItem('kami.galerie.allures.1', JSON.stringify(memoire)); } catch {} }

async function jouer() {
  const renderer = new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  el('monde').append(renderer.domElement);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, petit ? 1.4 : 1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x3a3548,.016);
  const camera = new T.PerspectiveCamera(57,1,.05,220);
  function mat(color, metalness=0, roughness=.75) {
    return new T.MeshStandardMaterial({color,metalness,roughness});
  }
  const basic = color => new T.MeshBasicMaterial({color});
  function objet(geo, material, x=0,y=0,z=0,parent=scene) {
    const obj = new T.Mesh(geo,material);
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const sphere = new T.SphereGeometry(1,24,16), box = new T.BoxGeometry();
  function bloc(x,y,z,w,h,d,material,parent=scene) {
    const m=objet(box,material,x,y,z,parent);m.scale.set(w,h,d);return m;
  }
  function boule(x,y,z,r,material,parent=scene) {
    const m=objet(sphere,material,x,y,z,parent);m.scale.setScalar(r);return m;
  }
  const fond=document.createElement('canvas');fond.width=4;fond.height=512;
  const ctx=fond.getContext('2d'), gradient=ctx.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,'#111626');gradient.addColorStop(.42,'#403954');gradient.addColorStop(.66,'#b48289');gradient.addColorStop(.77,'#534156');gradient.addColorStop(1,'#1c2030');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,4,512);
  const cielTex=new T.CanvasTexture(fond);cielTex.colorSpace=T.SRGBColorSpace;
  const ciel=objet(new T.SphereGeometry(140,32,20),new T.MeshBasicMaterial({map:cielTex,side:T.BackSide,fog:false,depthWrite:false}));ciel.renderOrder=-5;
  scene.add(new T.HemisphereLight(0xffdbbf,0x687897,2.25));
  const soleil=new T.DirectionalLight(0xffc89a,2.6);soleil.position.set(-10,14,-5);scene.add(soleil);
  const froid=new T.DirectionalLight(0x80ccd9,1.65);froid.position.set(7,4,4);scene.add(froid);
  let seed=20261127;
  const hasard=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const points=[];
  for(let i=0;i<(petit?380:650);i++){const a=hasard()*Math.PI*2, y=4+hasard()*77, r=58+hasard()*44;points.push(Math.cos(a)*r,y,Math.sin(a)*r);}
  const geoStars=new T.BufferGeometry();geoStars.setAttribute('position',new T.Float32BufferAttribute(points,3));
  scene.add(new T.Points(geoStars,new T.PointsMaterial({size:.13,color:0xffe2be,fog:false,sizeAttenuation:true})));
  // The halo is generated on the device; it does not request an image or texture.
  const lum=document.createElement('canvas');lum.width=lum.height=96;
  const lumCtx=lum.getContext('2d'),rad=lumCtx.createRadialGradient(48,48,0,48,48,48);
  rad.addColorStop(0,'rgba(255,244,216,1)');rad.addColorStop(.13,'rgba(255,215,176,.78)');rad.addColorStop(.46,'rgba(255,182,133,.20)');rad.addColorStop(1,'rgba(235,145,115,0)');
  lumCtx.fillStyle=rad;lumCtx.fillRect(0,0,96,96);const haloMap=new T.CanvasTexture(lum);haloMap.colorSpace=T.SRGBColorSpace;
  function halo(x,y,z,taille,couleur,alpha){const m=new T.Sprite(new T.SpriteMaterial({map:haloMap,color:couleur,opacity:alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.position.set(x,y,z);m.scale.set(taille,taille,1);scene.add(m);return m;}
  const lune=boule(-16,17,-57,5.8,new T.MeshBasicMaterial({color:0xf0ba98,fog:false}));
  halo(-16,17,-57.8,30,0xf0b696,.5);
  for(let k=0;k<6;k++){
    const pts=[];for(let j=0;j<=70;j++){const x=-65+j*1.8;pts.push(new T.Vector3(x,15+k*.23+2.9*Math.sin(x*.062+.4)+.012*x,-67+k*.06));}
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:k%2?0xe6b995:0xaebeb7,transparent:true,opacity:.16,fog:false})));
  }
  const disque=objet(new T.TorusGeometry(7.6,.045,7,110),basic(0xd5ab84),lune.position.x,lune.position.y,lune.position.z);
  disque.rotation.set(1.03,-.34,.6);
  const ardoise=mat(0x44435a,.35), cuivre=mat(0x99684e,.53,.37), or=mat(0xdfb480,.58,.34);
  const pierre=mat(0x696078,.15), eau=mat(0x514960,.3,.58);
  const mer=objet(new T.PlaneGeometry(180,180),eau,0,-2.25,-18);mer.rotation.x=-Math.PI/2;
  const vagueMat=new T.LineBasicMaterial({color:0x9c849c,transparent:true,opacity:.32});
  for(let i=0;i<25;i++){const x=(i%2?-1:1)*(5+hasard()*20),z=11-hasard()*68,lon=2+hasard()*8;
    const coords=[new T.Vector3(x,-2.22,z),new T.Vector3(x+lon,-2.22,z+.03)];
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(coords),vagueMat));}
  const pic=mat(0x51435d,.1),picClair=mat(0x736075,.18);
  for(let i=0;i<43;i++){const x=(i%2?-1:1)*(10+hasard()*42),z=9-hasard()*70,h=2+hasard()*12;
    const p=objet(new T.ConeGeometry(1.5+hasard()*5,h,4),i%3?pic:picClair,x,-2+h/2,z);p.rotation.y=hasard()*3.1;}
  function fenetre(x,y,z,r,host){return bloc(x,y,z,r,.48,.035,basic(0xffd89a),host);}
  const chateau=new T.Group();chateau.position.set(0,-1.55,-38);scene.add(chateau);
  for(const [x,z,w,h] of [[-4,0,1.7,6],[3.5,-.8,1.8,7],[-1.8,-2.6,2.2,9],[1,-4.4,2.5,11],[-6,-3,1.2,4],[5.7,-4,1.6,5],[.3,.3,1.8,5.4]]){
    bloc(x,h/2,z,w,h,w,pierre,chateau);
    const toit=objet(new T.ConeGeometry(w*.83,w*2.15,4),or,x,h+w*1.075,z,chateau);toit.rotation.y=Math.PI/4;
    bloc(x,h+w*2.3,z,.055,w*.52,.055,or,chateau);
    for(let y=1.5;y<h-.5;y+=1.3)fenetre(x,y,z+w*.501,.15,chateau);
  }
  const dalles=[0x7d7180,0x807884,0x746a7b,0x8a7e87].map(c=>mat(c,.20));
  bloc(0,-.45,-9,7.4,.7,42,ardoise);
  for(let j=0;j<34;j++)for(let i=0;i<4;i++){const x=(i-1.5)*1.78,z=10-j*1.18;
    bloc(x,-.055,z,1.74,.12,1.14,dalles[(j*5+i)%4]);}
  for(const s of [-1,1]){
    bloc(s*3.62,.09,-9,.12,.22,41,cuivre);
    for(let j=0;j<12;j++){const z=8-j*3.15;bloc(s*3.67,.6,z,.26,1.2,.32,ardoise);bloc(s*3.67,1.22,z,.32,.08,.38,or);}
    bloc(s*3.67,1.05,-9,.075,.07,39,or);
  }
  for (const cote of [-1,1]) {
    for(let j=0;j<5;j++){
      const z=4-j*6.45,x=cote*5.15;
      bloc(x,2.35,z,.55,4.7,.60,ardoise);bloc(x,.3,z,.96,.65,.92,cuivre);
      bloc(x,4.62,z,.75,.18,.81,or);bloc(x,4.93,z,.47,.49,.51,pierre);
      const fleche=objet(new T.ConeGeometry(.44,1.7,4),or,x,5.96,z);fleche.rotation.y=Math.PI/4;
      if(j<4){
        const pts=[];for(let k=0;k<=24;k++){const t=k/24;pts.push(new T.Vector3(x,3.65+2.65*Math.sin(t*Math.PI)**.78,z-t*6.45));}
        objet(new T.TubeGeometry(new T.CatmullRomCurve3(pts),25,.115,5,false),pierre);
        const fil=pts.map(v=>v.clone().add(new T.Vector3(-cote*.06,.13,0)));
        scene.add(new T.Line(new T.BufferGeometry().setFromPoints(fil),new T.LineBasicMaterial({color:0xd1a885})));
      }
      const lx=cote*3.72;bloc(lx,1.76,z,.055,1.15,.065,or);
      const cage=objet(new T.OctahedronGeometry(.21),basic(0xffcf8a),lx,2.04,z);
      cage.scale.y=1.45;halo(lx,2.04,z,1.6,0xffb27b,.84);
    }
  }
  const incrust=basic(0xb7a188);
  for(const cote of [-1,1]){bloc(cote*2.86,.012,-9,.025,.013,40,incrust);bloc(cote*2.95,.012,-9,.012,.013,40,incrust);}
  for(let i=0;i<8;i++){const z=7-i*4.45;const pts=[new T.Vector3(-.21,.016,z),new T.Vector3(0,.016,z+.38),new T.Vector3(.21,.016,z),new T.Vector3(0,.016,z-.38),new T.Vector3(-.21,.016,z)];scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xd7b18b})));}
  const arches=stations.map((etape,i)=>{
    const g=new T.Group();g.position.set(etape.x,2,etape.z);scene.add(g);
    const metal=mat(etape.couleur,.62,.38),eclat=basic(etape.couleur);
    const cadre=objet(new T.TorusGeometry(2.13,.075,9,88),metal,0,0,0,g);
    const graduation=objet(new T.TorusGeometry(2.29,.019,6,90),eclat,0,0,-.06,g);
    for(let j=0;j<24;j++){const a=j*Math.PI/12;const v=bloc(2.23*Math.cos(a),2.23*Math.sin(a),-.03,.052,j%3?.065:.16,.07,or,g);v.rotation.z=a-Math.PI/2;}
    const gemme=objet(new T.OctahedronGeometry(.22),eclat,0,2.42,0,g);
    const socle=objet(new T.RingGeometry(1.44,1.51,60),eclat,etape.x,.018,etape.z);socle.rotation.x=-Math.PI/2;
    halo(etape.x,4.42,etape.z,2.05,etape.couleur,.68);return {cadre,graduation,gemme,socle};
  });
  const modele=await new GLTFLoader().parseAsync(personnage.buffer.slice(personnage.byteOffset,personnage.byteOffset+personnage.byteLength),'');
  const joueur=new T.Group();scene.add(joueur);joueur.position.set(0,.025,5.6);
  joueur.add(modele.scene);
  joueur.rotation.y=Math.PI;
  const signe=objet(new T.TorusGeometry(.17,.012,6,36),basic(0xffe7a7),0,1.74,0,joueur);signe.rotation.set(-.41,0,.1);
  const shadow=objet(new T.CircleGeometry(.55,30),new T.MeshBasicMaterial({color:0x312e41,transparent:true,opacity:.47,depthWrite:false}),0,.018,0);shadow.rotation.x=-Math.PI/2;
  const mix=new T.AnimationMixer(modele.scene);const actions=new Map(modele.animations.map(a=>[a.name,mix.clipAction(a)]));
  for(const nom of ['idle','walk','run'])if(!actions.has(nom))throw Error('Clip manquant');
  let allure='idle';actions.get(allure).play();
  function changer(nom){if(nom!==allure){actions.get(allure).fadeOut(.17);actions.get(nom).reset().fadeIn(.17).play();allure=nom;}}
  // Les deux compagnons utilisent le même visage articulé, avec leurs propres teintes et attitudes.
  function compagnon(sombre){
    const g=new T.Group();scene.add(g);
    boule(0,0,0,.30,mat(sombre?0x242334:0x95bdc3,sombre?.49:.24,.43),g);
    const anneau=objet(new T.TorusGeometry(.39,.019,6,46),sombre?or:mat(0xf2c6a9),0,0,0,g);anneau.rotation.set(1.16,.16,sombre?-.42:.32);
    const yeux=[];
    for(const s of [-1,1]){
      const oeil=boule(s*.094,.025,.265,.034,basic(sombre?0xffcc84:0x212536),g);oeil.scale.z=.017;yeux.push(oeil);
      const sourcil=bloc(s*.094,sombre?.111:.126,.271,.082,.011,.018,sombre?or:ardoise,g);sourcil.rotation.z=s*(sombre?-.3:.12);
    }
    return {g,yeux,sombre};
  }
  const guides=[compagnon(false),compagnon(true)];
  const phrases=[
    ['L’anneau ambré écoute tes pas. Traverse-le en marchant.','Le jade s’allume quand tu cours. Suis sa lumière.','Près de l’anneau rose, reste immobile un instant.','Regarde les fenêtres, Joanna. Le château a reconnu ton pas !'],
    ['Marche jusqu’à l’anneau ambré. Même moi, je peux faire cet effort.','Le jade aime la course. Oui, il va falloir te dépêcher.','L’anneau rose demande le silence. Enfin un anneau raisonnable.','J’ai rallumé les fenêtres. Pour la vue, évidemment.']
  ];
  let trajet=new Parcours(),guide=memoire.guide===1?1:0,dansAnneau=false;
  const proche=[
    ['Tout doucement, à pied.','Maintenant, cours !','Ici. Relâche les commandes et respire.'],
    ['À pied, j’ai dit.','Cours. Cet anneau ne t’attendra pas.','Là. Ne bouge plus. Je veille.']
  ];
  const souvenirs=['Te revoilà, Joanna. L’ambre se souvient : commence à pied.','Encore toi ? L’ambre d’abord. Comme la dernière fois.'];
  function expliquer(){el('conseil').textContent=(dansAnneau&&trajet.indice<3)?proche[guide][trajet.indice]:(trajet.indice===0&&memoire.victoires?souvenirs[guide]:phrases[guide][trajet.indice]);el('planete').setAttribute('aria-pressed',String(guide===0));el('sombre').setAttribute('aria-pressed',String(guide===1));}
  function choisir(i){guide=i;memoire.guide=i;garder();expliquer();}
  el('planete').onclick=()=>choisir(0);el('sombre').onclick=()=>choisir(1);
  const cristaux=[];
  for(let i=0;i<20;i++){const m=objet(new T.OctahedronGeometry(.10+(i%4)*.035),basic(i%2?0xe6ba8c:0xa5d7d0));m.visible=false;cristaux.push(m);}
  const touches=new Set(),joystick=new T.Vector2();
  let sprint=false,pointeur=null,regard=null,angle=0,vise=0,souffle=0;
  function courir(v){sprint=v;el('course').setAttribute('aria-pressed',String(v));}
  el('course').onclick=()=>courir(!sprint);
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyZ','KeyQ','ShiftLeft','ShiftRight'].includes(e.code))return;
    e.preventDefault();if(type==='keydown')touches.add(e.code);else touches.delete(e.code);
  });
  function neutre(){touches.clear();joystick.set(0,0);pointeur=null;regard=null;el('stick').style.transform='';}
  window.addEventListener('blur',neutre);document.addEventListener('visibilitychange',()=>{if(document.hidden)neutre();});
  const pad=el('zem');
  function pouce(e){const r=pad.getBoundingClientRect(),m=r.width*.37;
    joystick.set((e.clientX-r.left-r.width/2)/m,(e.clientY-r.top-r.height/2)/m).clampLength(0,1);
    el('stick').style.transform='translate('+joystick.x*m*.79+'px,'+joystick.y*m*.79+'px)';}
  pad.onpointerdown=e=>{pointeur=e.pointerId;pad.setPointerCapture(pointeur);pouce(e);};
  pad.onpointermove=e=>{if(e.pointerId===pointeur)pouce(e);};
  pad.onlostpointercapture=()=>{pointeur=null;joystick.set(0,0);el('stick').style.transform='';};
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>{regard={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(regard?.id===e.pointerId){vise-=(e.clientX-regard.x)*.006;regard.x=e.clientX;}};canvas.onlostpointercapture=()=>{regard=null;};
  function progres(){el('compte').setAttribute('aria-label',trajet.indice+' anneaux sur 3');[...el('compte').children].forEach((i,n)=>i.classList.toggle('on',n<trajet.indice));expliquer();}
  function accord(e){dansAnneau=false;souffle=reduit?0:1;arches[e.total-1].cadre.material.emissive.setHex(e.station.couleur).multiplyScalar(.43);
    if(e.termine){memoire.victoires=(Number(memoire.victoires)||0)+1;garder();el('refaire').hidden=false;cristaux.forEach(m=>m.visible=true);}
    progres();}
  el('refaire').onclick=()=>{trajet=new Parcours();dansAnneau=false;joueur.position.set(0,.025,5.6);vise=angle=0;courir(false);neutre();cristaux.forEach(m=>m.visible=false);arches.forEach(a=>a.cadre.material.emissive.setHex(0));el('refaire').hidden=true;placerCamera(1);progres();};
  const cible=new T.Vector3(),camPos=new T.Vector3(),sens=new T.Vector2();
  function placerCamera(k){camPos.set(joueur.position.x+Math.sin(angle)*5.8,3.15,joueur.position.z+Math.cos(angle)*5.8);
    camera.position.lerp(camPos,k);cible.set(joueur.position.x-Math.sin(angle)*1.9,1.49,joueur.position.z-Math.cos(angle)*1.9);camera.lookAt(cible);}
  function format(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?68:57;camera.updateProjectionMatrix();}
  window.addEventListener('resize',format);format();placerCamera(1);progres();
  let derniere=performance.now(),temps=0;
  function bouger(now){
    requestAnimationFrame(bouger);
    const dt=Math.max(0,Math.min(.06,(now-derniere)/1000));derniere=now;if(document.hidden)return;temps+=dt;
    const actif=(...a)=>a.some(k=>touches.has(k))?1:0;
    sens.set(joystick.x+actif('ArrowRight','KeyD')-actif('ArrowLeft','KeyA','KeyQ'),joystick.y+actif('ArrowDown','KeyS')-actif('ArrowUp','KeyW','KeyZ')).clampLength(0,1);
    angle=T.MathUtils.lerp(angle,vise,1-Math.exp(-dt*12));
    const rapide=sprint||actif('ShiftLeft','ShiftRight'),dx=sens.x*Math.cos(angle)+sens.y*Math.sin(angle),dz=-sens.x*Math.sin(angle)+sens.y*Math.cos(angle);
    const avantX=joueur.position.x,avantZ=joueur.position.z,v=rapide?5.35:2.55;
    joueur.position.x=T.MathUtils.clamp(avantX+dx*v*dt,-3.28,3.28);joueur.position.z=T.MathUtils.clamp(avantZ+dz*v*dt,-26,8.3);
    const marche=Math.hypot(joueur.position.x-avantX,joueur.position.z-avantZ)>.0004;
    if(marche){const a=Math.atan2(dx,dz);joueur.rotation.y+=Math.atan2(Math.sin(a-joueur.rotation.y),Math.cos(a-joueur.rotation.y))*(1-Math.exp(-dt*14));}
    changer(marche?(rapide?'run':'walk'):'idle');mix.update(dt);
    const cibleEtape=stations[trajet.indice];
    const zone=Boolean(cibleEtape&&Math.hypot(joueur.position.x-cibleEtape.x,joueur.position.z-cibleEtape.z)<2.05);
    if(zone!==dansAnneau){dansAnneau=zone;expliquer();}
    const e=trajet.avancer(joueur.position.x,joueur.position.z,allure,dt);if(e)accord(e);
    shadow.position.x=joueur.position.x;shadow.position.z=joueur.position.z;
    souffle=Math.max(0,souffle-dt*.72);
    arches.forEach((a,i)=>{a.gemme.rotation.y=reduit?0:temps*(i===trajet.indice?1.0:.26);a.gemme.scale.setScalar(i===trajet.indice?1.22:1);});
    for(const [i,g] of guides.entries()){
      const t=reduit?0:temps;const pos=joueur.position;
      const tx=pos.x+(i?1.16:-.97),ty=(i===guide?1.74:1.37)+Math.sin(t*1.9+i*2)*.10+(i?0:souffle*.2),tz=pos.z+(i?.35:-.53);
      g.g.position.lerp(cible.set(tx,ty,tz),1-Math.exp(-dt*(i?3.1:5.8)));
      g.g.rotation.y=Math.atan2(camera.position.x-g.g.position.x,camera.position.z-g.g.position.z)+(i===guide?0:-.17);
      g.g.rotation.z=(i===1?-.11:.09)+Math.sin(t+i)*.05;
      const blink=t>0&&((t+i*1.4)%(i?5.1:3.8))<.15;
      for(const eye of g.yeux)eye.scale.y=blink?.005:(i?.022:.037);
    }
    if(trajet.indice===3){cristaux.forEach((m,i)=>{const t=reduit?i:temps*.37+i;m.position.set(Math.cos(t)*3.1,2.3+(i%5)*.35,stations[2].z+Math.sin(t)*2.0);});}
    placerCamera(1-Math.exp(-dt*7));renderer.render(scene,camera);
  }
  guides[0].g.position.set(-.97,1.74,5.07);guides[1].g.position.set(1.16,1.37,5.95);
  requestAnimationFrame(bouger);
}
jouer().catch(()=>{el('indispo').hidden=false;});
