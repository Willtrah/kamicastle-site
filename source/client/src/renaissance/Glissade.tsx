import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {bloc,forme,groupe,liberer,plat,souder,tore,tube} from './genesis-formes';
import {surface} from './genesis-sculpture';
import type {OffreAnalysee} from '../../../shared/types';
import {joannaGenesis} from './genesis-joanna';
import {manchot} from './genesis-saisons';
import {longueur,ligne,pente,portes,depart,glisser,largeur,balcon,vires} from './genesis-slalom';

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
  // Parois du glacier, stratification et neige sur les pentes supérieures.
  for(const cote of [-1,1]){
    const teintes:number[]=[];
    const mur=surface(390,20,(u,v)=>{
      const s=-34+u*720;
      const strie=Math.cos(1.43*s+cote*2-v*6)*.56+Math.cos(.69*s+v)*1.48;
      const pic=17*Math.sin(.066*s+cote)+5*Math.sin(.23*s)+1.2*strie;
      const neige=T.MathUtils.smoothstep(v+.041*strie,.78,.9);
      const c=new T.Color(0x142649).lerp(new T.Color(0x5883b0),v*.8+.06*strie);
      teintes.push(...c.lerp(new T.Color(0xfaf2ff),neige).toArray());
      return [ligne(s)*.42+cote*(16+19*v**2+3*Math.sin(s*.11)+strie),pente(s)-46+(61+pic)*v,-s];
    });
    mur.setAttribute('color',new T.Float32BufferAttribute(teintes,3));
    forme(scene,mur,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  }
  const glace=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;void main(){
      vec3 v=normalize(cameraPosition-p);
      float f=pow(1.-abs(dot(v,normalize(vec3(0.,1.,-.24)))),3.);
      float fibre=abs(sin(p.x*3.+sin(p.z*.7)*.7+sin(7.*p.x))+.33*cos(p.z*2.7));
      vec3 glace=mix(vec3(.073,.29,.53),vec3(.57,.90,1.),.29+f*.8+sin(p.x+p.z)*.07);
      glace+=.23*(1.-smoothstep(.0,.034,fibre));
      glace+=.21*pow(max(0.,dot(v,normalize(vec3(-.25,.39,1.)))),67.);
      gl_FragColor=vec4(glace,1.);
    }`
  });
  const azur=plat(0x99faff),or=plat(0xffbf55);
  const tranche=new T.MeshPhongMaterial({color:0x2965bd,side:T.DoubleSide});
  function ruban(debut:number,fin:number,dessous:boolean){
    const bandes:[number,number,number,number,T.Material][]=[
      [-1,1,0,0,glace],[-1,-.955,.026,.026,dessous?or:azur],[.955,1,.026,.026,dessous?or:azur],
      [-1,-.9,0,-.8,tranche],[1,.9,0,-.8,tranche],[-.9,.9,-.8,-.8,tranche]
    ];
    for(const [a,b,h,k,mat] of bandes){
      const v:number[]=[],ix:number[]=[];
      for(let s=debut;s<=fin;s++){
        const d=dessous?balcon(s):null;
        const i=v.length/3,m=ligne(s)+(d?.x??0),y=pente(s)+(d?.h??0),r=d?.r??largeur(s);
        v.push(m+a*r,y+h,-s,m+b*r,y+k,-s);
        if(i)ix.push(i-2,i-1,i,i,i-1,i+1);
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geo.setIndex(ix);geo.computeVertexNormals();forme(scene,geo,mat);
    }
  }
  ruban(-15,lengthEnd,false);
  for(const v of vires){
    ruban(v.s,v.s+83,true);
    const balise=groupe(scene);
    for(let i=0;i<3;i++){
      const s=v.s+i*4,k=v.cote;
      for(const j of [-1,1]){
        const b=bloc(balise,or,ligne(s)+k*(largeur(s)-.67),pente(s)+.05,-s+.23*j,.72,.041,.086);
        b.rotation.set(-.24,k*j*.71,0);
      }
    }
    souder(balise);
  }
  const flocons=new Float32Array(660*3);
  for(let i=0;i<flocons.length;i++)flocons[i]=Math.sin(i*573.39)*23;
  const champ=new T.BufferGeometry();champ.setAttribute('position',new T.BufferAttribute(flocons,3));
  const cristaux=new T.Points(champ,new T.PointsMaterial({color:0xffffff,size:.063,opacity:.84,transparent:true}));
  scene.add(cristaux);
  const lamp=plat(0xffda73),vert=plat(0x87fff2);
  for(let base=0;base<lengthEnd;base+=48){
    const lot=groupe(scene);
    for(let s=base;s<base+48;s+=6)for(const k of [-1,1]){
      const x=ligne(s),y=pente(s),r=3+Math.cos(s*1.6+k)*1.6;
      tube(lot,0x334580,x+k*largeur(s),y+.48,-s,.042,.063,.95,6);
      tube(lot,lamp,x+k*largeur(s),y+1.05,-s,.091,.091,.21,6);
      const sapin=groupe(lot,x+k*(21+r),y-6,-s);
      tube(lot,0x35467a,x+k*(21+r),y-28,-s,4,10,44,7);sapin.scale.setScalar(r);
      for(let j=0;j<3;j++){
        tube(sapin,0x206680,0,.6+j*.4,0,0,.54-.094*j,1.1,7);
        tube(sapin,0xf0ffff,0,.7+j*.4,0,0,.5-.094*j,1,7);
      }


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
      const x=k*(largeur(i)-.26);
      const reflet=bloc(trace,0xabebfc,c+x,y+.026,-i,.032,.016,1.48);
      reflet.rotation.set(-.19,-Math.atan(ligne(i+1)-c),0,'YXZ');
    }
  }
  souder(trace);
  const fin=groupe(scene,ligne(longueur),pente(longueur),-longueur);
  for(const k of [-1,1])bloc(fin,0x293d67,2.66*k,2.6,0,.27,5.2,.27);
  for(let j=0;j<3;j++)for(let i=0;i<24;i++)bloc(fin,(i+j)%2?0x132f58:0xf9ffff,i*.4-4.6,4+j*.4,0,.401,.4,.13);
  souder(fin);
  const pilote=groupe(scene),jo=joannaGenesis(pilote);
  jo.node.rotation.y=Math.PI;jo.node.position.y=-.17;
  bloc(pilote,0x126859,0,.16,0,1.06,.18,2);
  for(const k of [-1,1])bloc(pilote,lamp,k*.42,.068,0,.09,.13,2.14);
  const autre=groupe(scene),ping=manchot(autre,0,0,true);
  ping.scale.setScalar(1.33);ping.rotation.x=-1.24;ping.rotation.y=Math.PI;ping.position.y=.54;
  const publicPico=Array.from({length:6},(_,i)=>{
    const s=39+i*87,x=ligne(s)+(i%2?1:-1)*(largeur(s)+1.19);
    const loge=groupe(scene,x,pente(s),-s);
    tube(loge,0x7bc7ed,0,-1.03,0,1.14,.18,2,12);
    tube(loge,0xe6fbff,0,-.06,0,1.17,1.16,.19,12);
    const fan=manchot(loge);fan.rotation.y=(i%2?-.88:.88);return fan;
  });
  const ombre=new T.MeshBasicMaterial({color:0x173989,transparent:true,opacity:.37,depthWrite:false});
  for(const p of [pilote,autre]){
    const o=forme(p,new T.CircleGeometry(.79,24),ombre,0,.037,0);o.rotation.x=-Math.PI*.5;o.scale.y=1.27;
  }
  return {pilote,autre,jo,ciel,cristaux,publicPico};
}
const lengthEnd=longueur+65;
export function Glissade({fermer,offres,ouvrir}:{fermer:()=>void;offres:readonly OffreAnalysee[];ouvrir:(id:string)=>void}){
  const [indice,afficher]=useState(-1),[choix,demander]=useState<OffreAnalysee|null>(null);
  const pause=useRef(false), tv=offres[indice];
  function reprendre(){pause.current=false;demander(null);}
  // Musique exacte fournie par Nova5 (videoplayback_0_lra4.m4a, boucle 70,967 s) — aucun substitut.
  const musique=useRef<HTMLAudioElement|null>(null);
  function arreterMusique(){const a=musique.current;if(a){a.pause();a.currentTime=0;}}
  function demarrerMusique(){
    if(!musique.current){musique.current=new Audio(import.meta.env.BASE_URL+'audio/musique-roi-pingouins.opus');musique.current.loop=true;musique.current.volume=.9;}
    if(!musique.current.paused)return; // déjà en lecture depuis l'entrée : ne pas couper ni repartir à zéro
    musique.current.currentTime=0;void musique.current.play().catch(()=>{});
  }
  // Dès l'entrée dans la dimension du jeu (montage, sur le geste « Défier » de la Chambre),
  // avant l'écran d'intro et le compte à rebours — ordre Nova5 du 2026-12-25.
  // Si le navigateur bloque l'autoplay, le bouton « Défier/Rejouer » relance avant le compte à rebours.
  useEffect(()=>{demarrerMusique();return ()=>arreterMusique();},[]);

  const element=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const [partie,lancer]=useState(0),[resultat,conclure]=useState(''),[stat,ecrire]=useState('');
  useEffect(()=>{const d=element.current!;d.showModal();return ()=>d.close();},[]);
  useEffect(()=>{
    const c=canvas.current!,a=depart(),sc=new T.Scene(),cam=new T.PerspectiveCamera(63,1,.08,165);
    const rendu=new T.WebGLRenderer({canvas:c,antialias:true});
    rendu.setPixelRatio(Math.min(1.7,window.devicePixelRatio));
    const {pilote,autre,jo,ciel,cristaux,publicPico}=piste(sc);
    const touches=new Set<string>();let flash=-1;afficher(-1);
    const resize=new ResizeObserver(()=>{cam.aspect=c.clientWidth/Math.max(1,c.clientHeight);cam.updateProjectionMatrix();rendu.setSize(c.clientWidth,c.clientHeight,false);if(!partie||a.arrive)dessiner(dernier);});resize.observe(c);
    const down=(e:KeyboardEvent)=>{if(!pause.current&&(['ArrowRight','ArrowLeft','KeyD','KeyQ','KeyA'].includes(e.code))){touches.add(e.code);e.preventDefault();}};
    const up=(e:KeyboardEvent)=>touches.delete(e.code);
    const relacher=()=>touches.clear();
    window.addEventListener('blur',relacher);
    const diriger=(e:PointerEvent)=>{if(pause.current)return;if(e.type==='pointerdown')c.setPointerCapture(e.pointerId);
      if(c.hasPointerCapture(e.pointerId))a.cap=T.MathUtils.clamp(((e.clientX-c.getBoundingClientRect().left)/c.clientWidth-.5)*14,-6.84,6.84);};
    c.addEventListener('pointerdown',diriger);c.addEventListener('pointermove',diriger);
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    let frame=0,dernier=performance.now(),temps=0,chutes=0;
    let annonce='';
    const dessiner=(t:number)=>{
      const dt=Math.max(.001,Math.min(.065,(t-dernier)/1000));dernier=t;
      if(partie&&(document.hidden||pause.current)){touches.clear();frame=requestAnimationFrame(dessiner);return;}
      if(partie)temps+=dt;
      if(touches.size&&a.retour<.79)a.cap=T.MathUtils.clamp(a.cap+dt*9*(touches.has('ArrowRight')||touches.has('KeyD')?1:-1),-6.84,6.84);
      if(temps>2&&!a.arrive)glisser(a,dt);
      if(a.chutes!==chutes){touches.clear();chutes=a.chutes;}
      const s=a.s,p=Math.min(longueur,a.roi);
      const n=Math.floor((s-43)/123);
      const courant=n>=0&&s-43-123*n<22&&offres.length&&!a.arrive?n%offres.length:-1;
      if(courant!==flash){flash=courant;afficher(courant);}
      const placer=(m:T.Group,dist:number,x:number)=>{
        m.position.set(ligne(dist)+x,pente(dist)+.09,-dist);
        m.rotation.set(-.19,-Math.atan((ligne(dist+1)-ligne(dist-1))*.5),0,'YXZ');
      };
      placer(pilote,s,a.x);placer(autre,p,a.xRoi);
      pilote.position.y+=a.h;
      pilote.rotation.x+=a.vol?-.28:0;
      cristaux.position.set(ligne(s),pente(s)+1,-s-12);
      cristaux.rotation.z=.034*temps;
      publicPico.forEach((g,i)=>{g.position.y=.48*Math.max(0,Math.sin(temps*6+i));g.rotation.z=Math.sin(temps*4+i)*.3;});
      jo.animer(dt,t/1000,0,false,true);
      pilote.rotation.z=(a.x-a.cap)*.065;autre.rotation.z=.12*Math.sin(p*.45);
      const repli=cam.aspect<1?8.26:5.48;
      cam.position.set(ligne(s-repli)+a.x*.81,pente(s-repli)+3.1+a.h*.83,repli-s);
      cam.lookAt(ligne(s+6)+a.x*.39,pente(s+6)+.52+a.h*.83,-s-6);
      cam.fov=T.MathUtils.damp(cam.fov,a.boost>0?72:63,6,dt);cam.updateProjectionMatrix();ciel.position.copy(cam.position);
      rendu.render(sc,cam);
      const info=temps<2?(partie?'Départ dans '+Math.ceil(2-temps):''):`${Math.round(s)} m · ${a.prises}/14 anneaux · ${a.vol?'Chute !':a.retour?'Retour en piste':a.branche?'Raccourci !':a.boost>0?'Turbo !':a.manque?'Raté':s>=p?'En tête':'Le Roi devant'}`;
      if(info!==annonce){annonce=info;ecrire(info);}
      if(a.arrive){
        arreterMusique();
        const victoire=a.chrono<a.chronoRoi;
        if(victoire){localStorage.setItem('kami-roi-vaincu','1');localStorage.setItem('kami-couronne-roi','1');autre.rotation.x+=.55;} // révérence du Roi vaincu
        conclure((victoire?'Victoire ! Clan du Roi':'Le Roi garde sa couronne.')+' · '+a.t.toFixed(2)+' s');
      }
      else if(partie)frame=requestAnimationFrame(dessiner);
    };
    dessiner(dernier);
    return ()=>{window.removeEventListener("blur",relacher);cancelAnimationFrame(frame);resize.disconnect();c.removeEventListener('pointerdown',diriger);c.removeEventListener('pointermove',diriger);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);liberer(sc);rendu.dispose();};
  },[partie]);
  return <dialog className="gen-glisse" ref={element} onCancel={e=>{if(choix){e.preventDefault();reprendre();}else{arreterMusique();fermer();}}} aria-label="Le col des lucioles">
    <canvas ref={canvas}/><button type="button" className="gl-sortir" onClick={()=>{arreterMusique();fermer();}}>Quitter</button>
    {tv&&!choix&&!resultat&&<button className="roi-tv" type="button" onClick={()=>{pause.current=true;demander(tv)}}>
      <b>TV · {tv.entreprise}</b><span>{tv.titre} · {tv.analyse.score}%</span>
      <small>{[tv.lieu.pays,tv.teletravail==='total'?'Télétravail':tv.teletravail==='hybride'?'Hybride':'',tv.datePublication?.slice(0,10)].filter(Boolean).join(' · ')}</small>
    </button>}
    {choix&&<section aria-live="polite" className="roi-choix">
      <h2>Voulez-vous abandonner la course pour voir l’annonce ?</h2>
      <p>{choix.entreprise} · {choix.titre}</p>
      <button type="button" autoFocus onClick={reprendre}>Reprendre</button>
      <button type="button" onClick={()=>{arreterMusique();ouvrir(choix.id);}}>Abandonner et voir l’annonce</button>
    </section>}
    <div className="gl-top">Le Roi des Pingouins <small>{stat}</small></div>
    {(!partie||resultat)&&<section>{resultat.startsWith('Victoire')&&<i className="gl-prix">❄</i>}<h2>{resultat||'« Mdrrr, jamais tu vas me battre à la course ! »'}</h2>
    <p>{resultat.startsWith('Victoire')?'« Bon… tu gardes la couronne. Mais je garde la luge. »':resultat?'« Je t’ai même laissé le raccourci ! » Repère les chevrons dorés.':'Le Roi accélère dans la dernière ligne droite. Vise les anneaux au doigt ou avec ← et →. Les chevrons dorés indiquent une piste en contrebas. Ailleurs, c’est le vide.'}</p>
    <button type="button" onClick={()=>{demarrerMusique();conclure('');lancer(partie+1);}}>{partie?'Rejouer':'Défier le Roi des Pingouins'}</button></section>}
  </dialog>;
}
