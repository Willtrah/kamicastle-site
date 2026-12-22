import {useEffect,useRef} from 'react';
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
export function Orbite({fermer}:{fermer:()=>void}){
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
   dark!.node.position.set(-17,7,-24);dark!.node.scale.setScalar(3.2);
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
   const touches=new Set<string>(),stick=new T.Vector2();
   const down=(e:KeyboardEvent)=>{if(e.code.startsWith('Arrow'))e.preventDefault();touches.add(e.code)};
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
     pasSpherique(q,v.x,v.y,dt*v.length()*5.4*9/rayon);
     if(v.lengthSq()>.01)marcheuse.node.rotation.y=Math.atan2(v.x,-v.y);
     marcheuse.animer(dt,t/1000,v.length()*5.4);
     const loin=cam.aspect<1?14:10;
     cam.position.set(0,rayon+4.4,loin).applyQuaternion(q);
     cam.up.set(0,1,0).applyQuaternion(q);
     cam.lookAt(regarder.set(0,rayon-.6,-1).applyQuaternion(q));
     rendu.render(monde,cam);
   }
   frame=requestAnimationFrame(boucle);
   return ()=>{cancelAnimationFrame(frame);resize.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',repos);c.removeEventListener('pointerdown',pointer);c.removeEventListener('pointermove',pointer);c.removeEventListener('lostpointercapture',repos);liberer(monde);rendu.dispose();d.close()};
 },[]);
 return <dialog className="gen-orbite gen-glisse" ref={ref} onCancel={fermer} aria-label="Planète Kami géante">
   <canvas ref={surface}/><div className="gl-top">Planète Kami<small>Glisse le doigt ou utilise les flèches pour marcher autour du globe.</small></div>
   <button type="button" onClick={fermer}>Retour</button></dialog>;
}
