import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {bloc,forme,groupe,liberer,plat,souder,tore,tube} from './genesis-formes';
import {joannaGenesis} from './genesis-joanna';
import {manchot} from './genesis-saisons';
import {longueur,ligne,pente,portes,rival,depart,glisser} from './genesis-slalom';

function piste(scene:T.Scene){
  scene.fog=new T.Fog(0xc8defd,32,115);
  scene.background=new T.Color(0xc8defd);
  const soleil=new T.DirectionalLight(0xffe6dc,2.1);soleil.position.set(6,11,-4);
  scene.add(new T.HemisphereLight(0xfffbfa,0x8997fc,1.8),soleil);
  const ciel=forme(scene,new T.SphereGeometry(135,36,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;void main(){
      vec3 n=normalize(p);float y=smoothstep(-.06,.53,n.y);
      vec3 a=mix(vec3(.86,.85,.99),vec3(.025,.114,.34),y);
      float u=n.y-.26+.12*sin(7.*n.x);
      a+=vec3(.03,.31,.29)*exp(-abs(u)*10.)*(.76+.18*sin(130.*n.x));
      a+=vec3(.43,.33,.15)*(1.-smoothstep(.082,.085,distance(n,normalize(vec3(.29,.12,-1.)))));
      gl_FragColor=vec4(a,1.);
    }`
  }));ciel.renderOrder=-2;
  for(const [a,b,h,k,c] of [[-5,5,0,0,0x65b6db],[-5.7,-5,.92,0,0xe3fbff],[5,5.7,0,.92,0xe3fbff],
    [-4.7,-4.58,.018,.018,0xfdd29e],[4.58,4.7,.018,.018,0xfdd29e],[-19,-5.7,-4,.92,0x9caee9],[5.7,19,.92,-4,0x9caee9]] as const){
    const v:number[]=[],ix:number[]=[];
    for(let s=-15;s<lengthEnd;s++){
      const i=v.length/3,m=ligne(s);
      v.push(m+a,pente(s)+h,-s,m+b,pente(s)+k,-s);
      if(i)ix.push(i-2,i-1,i,i,i-1,i+1);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();
    forme(scene,geo,new T.MeshPhongMaterial({color:c,shininess:62,specular:0x9bbddf,side:T.DoubleSide}));
  }
  const lamp=plat(0xffda73),vert=plat(0x87fff2);
  for(let base=0;base<lengthEnd;base+=48){
    const lot=groupe(scene);
    for(let s=base;s<base+48;s+=6)for(const k of [-1,1]){
      const x=ligne(s),y=pente(s),r=3+Math.cos(s*1.6+k)*1.6;
      tube(lot,0x334580,x+k*5.61,y+1,-s,.083,.15,1.32,6);
      tube(lot,lamp,x+k*5.61,y+1.62,-s,.15,.15,.38,6);
      const sapin=groupe(lot,x+k*(7+r),y-.64,-s);sapin.scale.setScalar(r);
      for(let j=0;j<3;j++){
        tube(sapin,0x206680,0,.6+j*.4,0,0,.54-.094*j,1.1,7);
        tube(sapin,0xf0ffff,0,.7+j*.4,0,0,.5-.094*j,1,7);
      }
      tube(lot,0x596ca4,x+k*(18+r*3),y-6,-s,0,12,22+5*r,5);
      tube(lot,0xf5ffff,x+k*(18+r*3),y+1+r,-s,0,5,9+3*r,5);
    }
    souder(lot);
  }
  for(const gate of portes){
    const x=ligne(gate.s)+gate.x,y=pente(gate.s);
    tore(scene,lamp,x,y+1,-gate.s,1.72,.085);
    tore(scene,vert,x,y+1,-gate.s,1.88,.027);
  }
  const trace=groupe(scene);
  for(let i=0;i<lengthEnd;i+=2){
    const c=ligne(i),y=pente(i);
    for(const k of [-1,1]){
      const x=k*(3.92+.19*Math.sin(i*k));
      const reflet=bloc(trace,0xabebfc,c+x,y+.026,-i,.032,.016,1.48);
      reflet.rotation.set(-.19,-Math.atan(ligne(i+1)-c),0,'YXZ');
    }
  }
  souder(trace);
  const fin=groupe(scene,ligne(longueur),pente(longueur),-longueur);
  for(const k of [-1,1])bloc(fin,0x293d67,4.87*k,2.6,0,.27,5.2,.27);
  for(let j=0;j<3;j++)for(let i=0;i<24;i++)bloc(fin,(i+j)%2?0x132f58:0xf9ffff,i*.4-4.6,4+j*.4,0,.401,.4,.13);
  souder(fin);
  const pilote=groupe(scene),jo=joannaGenesis(pilote);
  jo.node.rotation.y=Math.PI;jo.node.position.y=-.17;
  bloc(pilote,0x126859,0,.16,0,1.06,.18,2);
  for(const k of [-1,1])bloc(pilote,lamp,k*.42,.068,0,.09,.13,2.14);
  const autre=groupe(scene),ping=manchot(autre);
  ping.scale.setScalar(1.33);ping.rotation.x=-1.24;ping.rotation.y=Math.PI;ping.position.y=.54;
  const ombre=new T.MeshBasicMaterial({color:0x173989,transparent:true,opacity:.37,depthWrite:false});
  for(const p of [pilote,autre]){
    const o=forme(p,new T.CircleGeometry(.79,24),ombre,0,.037,0);o.rotation.x=-Math.PI*.5;o.scale.y=1.27;
  }
  return {pilote,autre,jo,ciel};
}
const lengthEnd=longueur+65;
export function Glissade({fermer}:{fermer:()=>void}){
  const element=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const [partie,lancer]=useState(0),[resultat,conclure]=useState(''),[stat,ecrire]=useState('');
  useEffect(()=>{const d=element.current!;d.showModal();return ()=>d.close();},[]);
  useEffect(()=>{
    const c=canvas.current!,a=depart(),sc=new T.Scene(),cam=new T.PerspectiveCamera(63,1,.08,165);
    const rendu=new T.WebGLRenderer({canvas:c,antialias:true});
    rendu.setPixelRatio(Math.min(1.7,window.devicePixelRatio));
    const {pilote,autre,jo,ciel}=piste(sc);
    const touches=new Set<string>();
    const resize=new ResizeObserver(()=>{cam.aspect=c.clientWidth/Math.max(1,c.clientHeight);cam.updateProjectionMatrix();rendu.setSize(c.clientWidth,c.clientHeight,false);if(!partie||a.arrive)dessiner(dernier);});resize.observe(c);
    const down=(e:KeyboardEvent)=>{if(['ArrowRight','ArrowLeft','KeyD','KeyQ','KeyA'].includes(e.code)){touches.add(e.code);e.preventDefault();}};
    const up=(e:KeyboardEvent)=>touches.delete(e.code);
    const diriger=(e:PointerEvent)=>{if(e.type==='pointerdown')c.setPointerCapture(e.pointerId);
      if(c.hasPointerCapture(e.pointerId))a.cap=T.MathUtils.clamp((e.clientX/c.clientWidth-.5)*12,-4.56,4.56);};
    c.addEventListener('pointerdown',diriger);c.addEventListener('pointermove',diriger);
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    let frame=0,dernier=performance.now(),temps=0;
    const dessiner=(t:number)=>{
      const dt=Math.max(.001,Math.min(.065,(t-dernier)/1000));dernier=t;
      if(partie&&!document.hidden)temps+=dt;
      if(touches.size)a.cap=T.MathUtils.clamp(a.cap+dt*9*(touches.has('ArrowRight')||touches.has('KeyD')?1:-1),-4.46,4.46);
      if(temps>2)glisser(a,dt);
      const s=a.s,p=Math.min(longueur,rival(a.t));
      const placer=(m:T.Group,dist:number,x:number)=>{
        m.position.set(ligne(dist)+x,pente(dist)+.09,-dist);
        m.rotation.set(-.19,-Math.atan((ligne(dist+1)-ligne(dist-1))*.5),0,'YXZ');
      };
      placer(pilote,s,a.x);placer(autre,p,-1.6+Math.sin(p*.056));
      jo.animer(dt,t/1000,0,false,true);
      pilote.rotation.z=(a.x-a.cap)*.065;autre.rotation.z=.12*Math.sin(p*.45);
      const repli=cam.aspect<1?8.26:5.48;
      cam.position.set(ligne(s-repli)+a.x*.58,pente(s-repli)+2.42,repli-s);
      cam.lookAt(ligne(s+6)+a.x*.32,pente(s+6)+1.07,-s-6);
      cam.fov=T.MathUtils.damp(cam.fov,a.boost>0?72:63,6,dt);cam.updateProjectionMatrix();ciel.position.copy(cam.position);
      rendu.render(sc,cam);
      ecrire(temps<2?(partie?'Départ dans '+Math.ceil(2-temps):''):`${Math.round(s)} m · ${a.prises}/14 anneaux · ${a.boost>0?'Turbo !':a.manque?'Raté':s>=p?'En tête':'Pico devant'}`);
      if(a.arrive)conclure((rival(a.t)<longueur?'Victoire ! Pico demande sa revanche.':'Pico gagne cette manche.')+' · '+a.t.toFixed(2)+' s');
      else if(partie)frame=requestAnimationFrame(dessiner);
    };
    dessiner(dernier);
    return ()=>{cancelAnimationFrame(frame);resize.disconnect();c.removeEventListener('pointerdown',diriger);c.removeEventListener('pointermove',diriger);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);liberer(sc);rendu.dispose();};
  },[partie]);
  return <dialog className="gen-glisse" ref={element} onCancel={fermer} aria-label="Le col des lucioles">
    <canvas ref={canvas}/><button type="button" className="gl-sortir" onClick={fermer}>Quitter</button>
    <div className="gl-top">Le col des lucioles <small>{stat}</small></div>
    {(!partie||resultat)&&<section><h2>{resultat||'Pico te lance un défi'}</h2><p>Traverse les anneaux pour accélérer. Glisse le doigt ou utilise ← et →.</p>
    <button type="button" onClick={()=>{conclure('');lancer(partie+1);}}>{partie?'Rejouer':'Prendre le départ'}</button></section>}
  </dialog>;
}
