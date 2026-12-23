import type {OffreAnalysee} from '../../../shared/types';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {planetesGenesis} from './genesis-planetes';
import {joannaGenesis} from './genesis-joanna';
import {liberer,forme,plat} from './genesis-formes';

// La caméra et les pas partagent le même repère transporté. Le nord de la sphère
// n’impose aucune direction au joueur, même aux pôles ou sous la planète.
export function pasSpherique(cap:T.Quaternion,droite:number,avant:number,distance:number){
 const axe=new T.Vector3(-avant,0,-droite);
 if(axe.lengthSq()>0)cap.multiply(new T.Quaternion().setFromAxisAngle(axe.normalize(),distance/9)).normalize();
 return cap;
}
export function Orbite({fermer,offres,son}:{fermer:()=>void;offres:readonly OffreAnalysee[];son:boolean}){
 const [nuit,changer]=useState(false),[vol,partir]=useState(false),[annonce,dire]=useState('');
 const actions=useRef({saut:()=>{},voyage:()=>{}});
 const donnees=useRef({offres,son});donnees.current={offres,son};
 const ref=useRef<HTMLDialogElement>(null),surface=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
   const d=ref.current!,c=surface.current!;
   d.showModal();
   const monde=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.04,140);
   const rendu=new T.WebGLRenderer({canvas:c,antialias:true});
   rendu.setPixelRatio(Math.min(1.7,devicePixelRatio));
   monde.background=new T.Color(0x110e31);
   const cle=new T.DirectionalLight(0xffe2bf,2.25);cle.position.set(-7,12,8);
   monde.add(cle,new T.HemisphereLight(0xfff6ff,0xa994ff,1.65));
   const [kami,dark]=planetesGenesis(monde);
   const astre=kami!.node.children[0]!;
   monde.add(astre);astre.position.set(0,0,0);astre.scale.setScalar(9/.78);
   const sol=astre.children[0] as T.Mesh;
   sol.geometry.dispose();sol.geometry=new T.SphereGeometry(1,96,60);
   // Les anneaux et le visage restent sous les pieds, sur une coque de cristal.
   const rayon=10.4;
   const verre=forme(monde,new T.SphereGeometry(rayon,80,40),new T.MeshStandardMaterial({color:0xb5eaff,roughness:.27,transparent:true,opacity:.13,depthWrite:false}));
   for(let j=0;j<12;j++){
     const rail=forme(monde,new T.TorusGeometry(rayon,.013,4,112),plat(j%3?0xffdbd7:0xffe17c));rail.rotation.y=j*Math.PI/12;
   }
   for(let j=1;j<12;j++){
     const a=j*Math.PI/12;
     forme(monde,new T.TorusGeometry(rayon*Math.sin(a),.018,5,96),plat(0xffdbaf),0,rayon*Math.cos(a),0).rotation.x=Math.PI/2;
   }
   const pts=Array.from({length:6000},(_,i)=>Math.sin(i*7.923+i*i*.088)*65);
   monde.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.PointsMaterial({color:0xffefcf,size:.13})));
   const refuge=dark!.node.children[0]!;
   monde.add(refuge);dark!.node.visible=kami!.node.visible=false;
   refuge.position.set(0,0,-40);refuge.scale.copy(astre.scale);
   const voute=verre.clone();voute.position.copy(refuge.position);monde.add(voute);
   const ciel=new T.Group();monde.add(ciel);ciel.position.copy(refuge.position);
   for(let j=0;j<7;j++){
     const couronne=forme(ciel,new T.TorusGeometry(11+j*.7,.024,5,128),plat(j%2?0xa489ff:0x65eaff));
     couronne.rotation.set(.85+j*.13,.2+j*.25,0);
   }
   for(let i=0;i<36;i++){
     const cristal=forme(ciel,new T.OctahedronGeometry(.16+i%4*.09),plat(i%3?0x97eaff:0xffdc86));
     cristal.position.setFromSphericalCoords(19+i%5,Math.acos(1-(i+.5)/18),i*2.4);
     cristal.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),cristal.position.clone().normalize());cristal.scale.y=2;
   }
   const repere=new T.Group();monde.add(repere);
   const rebond=new T.DirectionalLight(0xffefd7,1.45);
   repere.add(rebond,rebond.target);
   rebond.position.set(1,rayon+4.4,6);
   rebond.target.position.y=rayon+1;
   const marcheuse=joannaGenesis(repere);
   marcheuse.node.position.y=rayon;marcheuse.node.rotation.y=Math.PI;
   const ombre=forme(repere,new T.CircleGeometry(.38,32),new T.MeshBasicMaterial({transparent:true,opacity:.48,color:0x230f33}),0,rayon+.012,0);
   ombre.rotation.x=-Math.PI*.5;
   repere.quaternion.setFromAxisAngle(new T.Vector3(1,0,0),1.68);
   const lapin=new T.Group();repere.add(lapin);
   const boule=(x:number,y:number,z:number,r:number,col:number)=>forme(lapin,new T.SphereGeometry(r,16,12),new T.MeshStandardMaterial({color:col}),x,y,z);
   boule(0,0,0,.49,0xffefd7);
   for(const cote of [-1,1]){
     boule(cote*.21,.48,0,.12,0xffe6dc).scale.y=2.8;
     boule(cote*.21,.53,.06,.073,0xf48fa4).scale.y=2.8;
     boule(cote*.18,.1,.445,.065,0x211638);
   }
   boule(0,-.045,.49,.055,0xeb7292);
   const depart=new T.Quaternion(),zenith=new T.Quaternion();
   const face=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),1.48);
   let sombre=false,transit=-1,saut=0,prochain=1,piste=0,z=5,index=0,poussee=0;
   let voix:SpeechSynthesisUtterance|undefined;
   actions.current={
     saut(){if(!saut&&transit<0)saut=.001},
     voyage(){
       if(transit>=0)return;
       depart.copy(repere.quaternion);transit=0;partir(true);dire('');z=5;saut=poussee=0;
       if(voix)window.speechSynthesis.cancel();
     }
   };
   const touches=new Set<string>(),stick=new T.Vector2();
   const down=(e:KeyboardEvent)=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)actions.current.saut();return}
     if(e.code==='KeyX'&&!e.repeat)actions.current.voyage();
     if(e.code.startsWith('Arrow'))e.preventDefault();touches.add(e.code)};
   const up=(e:KeyboardEvent)=>touches.delete(e.code);
   function repos(){touches.clear();stick.set(0,0)}
   const pointer=(e:PointerEvent)=>{
     if(e.type==='pointerdown')c.setPointerCapture(e.pointerId);
     if(!c.hasPointerCapture(e.pointerId))return;
     const r=c.getBoundingClientRect();
     stick.set((e.clientX-r.left)/r.width-.5,.6-(e.clientY-r.top)/r.height).multiplyScalar(5).clampLength(0,1);
   };
   const resize=new ResizeObserver(()=>{cam.aspect=c.clientWidth/c.clientHeight;cam.updateProjectionMatrix();rendu.setSize(c.clientWidth,c.clientHeight,false)});
   resize.observe(c);
   window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',repos);
   c.addEventListener('pointerdown',pointer);c.addEventListener('pointermove',pointer);c.addEventListener('lostpointercapture',repos);
   let derniere=performance.now(),frame=0;
   const actif=(...codes:string[])=>Number(codes.some(v=>touches.has(v)));
   const regarder=new T.Vector3(),v=new T.Vector2();
   function boucle(t:number){
     frame=requestAnimationFrame(boucle);
     const dt=Math.min(.07,(t-derniere)/1000);derniere=t;
     if(document.hidden)return;
     v.set(actif('KeyD','ArrowRight')-actif('KeyQ','KeyA','ArrowLeft'),actif('KeyW','KeyZ','ArrowUp')-actif('KeyS','ArrowDown')).add(stick).clampLength(0,1);
     const q=repere.quaternion;
     ciel.rotation.y=t*.00009;
     lapin.visible=false;
     if(transit>=0){
       transit=Math.min(1,transit+dt/4);
       const f=Math.max(0,(transit-.35)/.65),mix=f*f*(3-2*f);
       q.slerpQuaternions(depart,zenith,Math.min(1,transit/.35));
       repere.position.z=-40*(sombre?1-mix:mix);
       if(transit>.73)q.slerpQuaternions(zenith,face,(transit-.73)/.27);
       v.set(0,0);
       if(transit===1){transit=-1;sombre=!sombre;changer(sombre);partir(false);prochain=1}
     }
     if(saut)saut+=dt;if(saut>=.96)saut=0;
     const hauteur=transit>=0?Math.sin(transit*Math.PI)*6:9*saut*(.96-saut);
     marcheuse.node.position.y=rayon+hauteur;ombre.visible=transit<0;
     if(!sombre&&transit<0){
       prochain-=dt;
       if(prochain<=0){
         const liste=donnees.current.offres.filter(o=>o.origine==='reelle');
         const o=liste[index%liste.length];prochain=7;
         if(o){
           index++;piste=0;z=-9;
           const lieu=[o.lieu.ville||o.lieu.pays,o.teletravail==='total'?'télétravail':o.teletravail==='hybride'?'hybride':''].filter(Boolean).join(' · ');
           const texte=[lieu,o.entreprise+' recrute',o.titre].filter(Boolean).join(' · ');
           dire(texte);
           const locale=window.speechSynthesis?.getVoices().find(v=>v.localService&&v.lang.startsWith('fr'));
           if(donnees.current.son&&locale&&!window.speechSynthesis.speaking){
             voix=new SpeechSynthesisUtterance(texte);voix.voice=locale;window.speechSynthesis.speak(voix);
           }
         }
       }
       if(z<4){
         z+=dt*(3.3+v.y*2);piste-=dt*v.x*5.4;
         lapin.visible=Math.abs(piste)<5;
         lapin.position.set(piste,Math.sqrt(Math.max(0,(rayon+.46)**2-z*z-piste*piste)),z);
         lapin.rotation.x=z*1.95;
         if(lapin.visible&&Math.abs(z)<.55&&Math.abs(piste)<.8&&hauteur<.93&&!poussee){poussee=.37;z=4}
       }
       if(poussee){pasSpherique(q,0,-1,dt*6);poussee=Math.max(0,poussee-dt)}
     }
     pasSpherique(q,v.x,v.y,dt*v.length()*5.4*9/rayon);
     if(v.lengthSq()>.01)marcheuse.node.rotation.y=Math.atan2(v.x,-v.y);
     marcheuse.animer(dt,t/1000,v.length()*5.4,transit>=0);
     const loin=cam.aspect<1?14:10;
     cam.position.set(0,rayon+4.4+hauteur,loin).applyQuaternion(q).add(repere.position);
     cam.up.set(0,1,0).applyQuaternion(q);
     cam.lookAt(regarder.set(0,rayon-.6+hauteur,-1).applyQuaternion(q).add(repere.position));
     rendu.render(monde,cam);
   }
   frame=requestAnimationFrame(boucle);
   return ()=>{cancelAnimationFrame(frame);resize.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',repos);c.removeEventListener('pointerdown',pointer);c.removeEventListener('pointermove',pointer);c.removeEventListener('lostpointercapture',repos);if(voix)window.speechSynthesis.cancel();liberer(monde);rendu.dispose();d.close()};
 },[]);
 return <dialog className="gen-orbite gen-glisse" ref={ref} onCancel={fermer} aria-label="Planète Kami géante">
   <canvas ref={surface}/><div className="gl-top">{vol?'Traversée Z':nuit?'Dark Kami':'Planète Kami'}<small>{vol?'En orbite…':nuit?'Le jardin des constellations · Promenade libre':annonce||'Évite les lapins messagers en glissant de côté.'}</small></div>
   <div style={{position:'absolute',bottom:'max(24px,env(safe-area-inset-bottom))',left:0,right:0,display:'flex',justifyContent:'center',gap:12,pointerEvents:'none'}}>
     <button style={{position:'static',pointerEvents:'auto'}} disabled={vol} onClick={()=>actions.current.saut()}>Sauter</button>
     <button style={{position:'static',pointerEvents:'auto'}} disabled={vol} onClick={()=>actions.current.voyage()}>Z · Voler vers {nuit?'Kami':'Dark Kami'}</button>
   </div>
   <button type="button" onClick={fermer}>Retour</button></dialog>;
}
