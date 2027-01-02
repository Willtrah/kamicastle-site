import {equipement,equiper} from './genesis-equipement';
import {ManetteChambre} from './genesis-manette';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {bloc,forme,groupe,liberer,plat,souder,tore,tube} from './genesis-formes';
import {surface} from './genesis-sculpture';
import type {OffreAnalysee} from '../../../shared/types';

import {joannaGenesis} from './genesis-joanna';
import {manchot} from './genesis-saisons';
import {circuit,cadence,longueur,ligne,pente,portes,depart,glisser,largeur,balcon,vires} from './genesis-slalom';

function piste(scene:T.Scene){
  scene.fog=new T.Fog(0x2a3b4c,32,115);
  scene.background=new T.Color(0x2a3b4c);
  const soleil=new T.DirectionalLight(0xf2e5cf,2.1);soleil.position.set(6,11,-4);
  scene.add(new T.HemisphereLight(0xcfdce6,0xb9c9d6,1.55),soleil);
  const liseré=new T.DirectionalLight(0xc8dff2,1.1);liseré.position.set(-4,3,7);scene.add(liseré);
  const ciel=forme(scene,new T.SphereGeometry(135,36,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;void main(){
      vec3 n=normalize(p);float y=smoothstep(-.06,.53,n.y);
      vec3 a=mix(vec3(42.,59.,76.)/255.,vec3(13.,21.,32.)/255.,y);
      float u=n.y-.26+.12*sin(7.*n.x);
      a+=vec3(.02,.07,.065)*exp(-abs(u)*10.)*(.76+.18*sin(130.*n.x));
      a+=vec3(.43,.33,.15)*(1.-smoothstep(.082,.085,distance(n,normalize(vec3(.29,.12,-1.)))));
      gl_FragColor=vec4(a,1.);
    }`
  }));ciel.renderOrder=-2;
  // Parois du glacier, stratification et neige sur les pentes supérieures.
  for(const cote of [-1,1]){
    const teintes:number[]=[];
    const mur=surface(390,20,(u,v)=>{
      const s=u*longueur;
      const strie=Math.cos(1.43*s+cote*2-v*6)*.56+Math.cos(.69*s+v)*1.48;
      const pic=17*Math.sin(.066*s+cote)+5*Math.sin(.23*s)+1.2*strie;
      const neige=T.MathUtils.smoothstep(v+.041*strie,.78,.9);
      const c=new T.Color(0x272f38).lerp(new T.Color(0x2a3b4c),v*.8+.06*strie);
      teintes.push(...c.lerp(new T.Color(0xb9c9d6),neige).toArray());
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
      vec3 glace=mix(vec3(24.,38.,51.)/255.,vec3(34.,52.,68.)/255.,.29+f*.8+sin(p.x+p.z)*.07);
      glace+=.23*(1.-smoothstep(.0,.034,fibre));
      glace+=.21*pow(max(0.,dot(v,normalize(vec3(-.25,.39,1.)))),67.);
      gl_FragColor=vec4(glace,1.);
    }`
  });
  const azur=plat(0xcfdce6),or=plat(0xdfc388);
  const tranche=new T.MeshPhongMaterial({color:0x223444,side:T.DoubleSide});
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
  ruban(0,lengthEnd,false);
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
  const lamp=plat(0xdfc388),vert=plat(0x3b8a7e);
  for(let base=0;base<lengthEnd;base+=48){
    const lot=groupe(scene);
    for(let s=base;s<Math.min(base+48,longueur);s+=6)for(const k of [-1,1]){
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
  const guide=forme(scene,new T.TorusGeometry(1.46,.06,6,36),lamp);
  for(const gate of portes){
    const x=ligne(gate.s)+gate.x,y=pente(gate.s);
    for(const k of [-1,1])tube(scene,0xdfc388,x+k*1.52,y+.94,-gate.s,.035,.15,1.88,5);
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
  const barrieres=groupe(scene);
  for(let m=longueur-24;m<longueur;m++)for(const cote of [-1,1]){
    bloc(barrieres,azur,ligne(m)+cote*largeur(m),pente(m)+.15,-m,.14,.32,1.08);
  }
  souder(barrieres);
  const fin=groupe(scene,ligne(longueur),pente(longueur),-longueur);
  for(const k of [-1,1])bloc(fin,0x293d67,5.68*k,2.6,0,.27,5.2,.27);
  for(let j=0;j<3;j++)for(let i=0;i<29;i++)bloc(fin,(i+j)%2?0x132f58:0xf9ffff,i*.4-5.6,4+j*.4,0,.401,.4,.13);
  souder(fin);
  // Replier les rubans et le décor fusionné dans le même repère que les coureurs.
  for(const objet of scene.children){
    if(objet===ciel||objet===guide||objet===cristaux||objet instanceof T.Light)continue;
    if(objet===fin||objet.position.lengthSq()>0){
      const f=circuit(-objet.position.z,objet.position.x);
      objet.position.set(f.x,objet.position.y,f.z);objet.rotation.y+=f.angle;
    }else objet.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      const pos=o.geometry.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const f=circuit(-pos.getZ(i),pos.getX(i));pos.setXYZ(i,f.x,pos.getY(i),f.z);
      }
      o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
    });
  }
  const pilote=groupe(scene),jo=joannaGenesis(pilote);
  jo.node.rotation.y=Math.PI;jo.node.position.y=-.17;
  const luge=groupe(pilote);
  // Coque effilée, spatules recourbées, incrustation en chevron.
  forme(luge,surface(22,16,(u,v)=>{
    const a=2*Math.PI*u,largeur=.55*Math.pow(Math.max(0,Math.sin(v*Math.PI)),.32);
    return [largeur*Math.cos(a),.16+.1*Math.sin(a)+.21*Math.max(0,1-4*v)**2,2.12*v-1.06];
  }),0x176563);
  for(const k of [-1,1]){
    const patin=new T.CatmullRomCurve3([[-1.04,.36],[-.82,.06],[-.35,.04],[.66,.04],[.94,.09]]
      .map(([z,y])=>new T.Vector3(k*.347,y,z)));
    forme(luge,new T.TubeGeometry(patin,14,.034,6,false),0xdfc388);
    bloc(luge,0x0b2536,k*.347,.104,.1,.047,.115,1.41);
    bloc(luge,0xdfc388,k*.148,.263,.69,.36,.025,.042).rotation.y=k*.45;
  }
  forme(luge,new T.OctahedronGeometry(.068),0xb9f6ec,0,.26,.81);
  souder(luge);
  const autre=groupe(scene),ping=manchot(autre,0,0,true);
  ping.getObjectByName('Couronne')!.visible=equipement('kami-roi-vaincu')!=='1';
  ping.rotation.set(Math.PI/2,Math.PI,0,"YXZ");ping.position.y=.48;
  const publicPico=Array.from({length:6},(_,i)=>{
    const s=39+i*87,x=ligne(s)+(i%2?1:-1)*(largeur(s)+1.19);
    const f=circuit(s,x),loge=groupe(scene,f.x,pente(s),f.z);loge.rotation.y=f.angle;
    tube(loge,0x7bc7ed,0,-1.03,0,1.14,.18,2,12);
    tube(loge,0xe6fbff,0,-.06,0,1.17,1.16,.19,12);
    const fan=manchot(loge);fan.rotation.y=(i%2?-.88:.88);return fan;
  });
  const ombre=new T.MeshBasicMaterial({color:0x173989,transparent:true,opacity:.37,depthWrite:false});
  for(const p of [pilote,autre]){
    const o=forme(p,new T.CircleGeometry(.79,24),ombre,0,.037,0);o.rotation.x=-Math.PI*.5;o.scale.y=1.27;
  }
  return {ping,guide,pilote,autre,jo,ciel,cristaux,publicPico};
}
const lengthEnd=longueur;
export function Glissade({fermer,offres,ouvrir,son}:{son:boolean;fermer:()=>void;offres:readonly OffreAnalysee[];ouvrir:(id:string)=>void}){
  const [indice,afficher]=useState(-1),[choix,demander]=useState<OffreAnalysee|null>(null);
  const pause=useRef(false), tv=offres[indice];
  function reprendre(){pause.current=false;demander(null);canvas.current?.focus({preventScroll:true});}

  const musique=useRef<HTMLAudioElement|null>(null);
  function arreterMusique(){const a=musique.current;if(a){a.pause();a.currentTime=0;}}
  function demarrerMusique(){
    if(!son)return;
    if(!musique.current){musique.current=new Audio(import.meta.env.BASE_URL+'audio/musique-roi-pingouins.opus');musique.current.loop=true;musique.current.volume=.9;}
    if(!musique.current.paused)return; // déjà en lecture depuis l'entrée : ne pas couper ni repartir à zéro
    musique.current.currentTime=0;void musique.current.play().catch(()=>{});
  }
  // Dès l'entrée dans la dimension du jeu (montage, sur le geste « Défier » de la Chambre),
  // avant l'écran d'intro et le compte à rebours — ordre Nova5 du 2026-12-25.
  // Si le navigateur bloque l'autoplay, le bouton « Défier/Rejouer » relance avant le compte à rebours.
  useEffect(()=>{demarrerMusique();return ()=>arreterMusique();},[]);

  const element=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const [partie,lancer]=useState(1),[resultat,conclure]=useState(''),[stat,ecrire]=useState('');
  useEffect(()=>{const d=element.current!;d.showModal();return ()=>d.close();},[]);
  useEffect(()=>{
    const c=canvas.current!,a=depart(),sc=new T.Scene(),cam=new T.PerspectiveCamera(63,1,.08,165);
    const rendu=new T.WebGLRenderer({canvas:c,antialias:true});
    rendu.setPixelRatio(Math.min(equipement("kami-definition-basse")==="1"?.8:1.55,window.devicePixelRatio));
    const {ping,guide,pilote,autre,jo,ciel,cristaux,publicPico}=piste(sc);
    const touches=new Set<string>();let flash=-1;afficher(-1);
    const resize=new ResizeObserver(()=>{cam.aspect=c.clientWidth/Math.max(1,c.clientHeight);cam.updateProjectionMatrix();rendu.setSize(c.clientWidth,c.clientHeight,false);if(a.arrive)rendu.render(sc,cam);});resize.observe(c);
    const down=(e:KeyboardEvent)=>{if(!pause.current&&(['ArrowRight','ArrowLeft','KeyD','KeyQ','KeyA'].includes(e.code))){touches.add(e.code);e.preventDefault();}};
    const up=(e:KeyboardEvent)=>touches.delete(e.code);
    const relacher=()=>touches.clear();
    window.addEventListener('blur',relacher);
    const diriger=(e:PointerEvent)=>{if(pause.current)return;if(e.type==='pointerdown')c.setPointerCapture(e.pointerId);
      if(c.hasPointerCapture(e.pointerId))a.cap=T.MathUtils.clamp(((e.clientX-c.getBoundingClientRect().left)/c.clientWidth-.5)*14,-6.84,6.84);};
    c.addEventListener('pointerdown',diriger);c.addEventListener('pointermove',diriger);
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    const pad=new ManetteChambre();
    let frame=0,dernier=performance.now(),temps=0,chutes=0;
    let annonce='',salut=0,persistant=true;
    const reprendreHorloge=()=>{dernier=performance.now();touches.clear()};
    document.addEventListener('visibilitychange',reprendreHorloge);
    const dessiner=(t:number)=>{
      const dt=Math.max(.001,Math.min(.5,(t-dernier)/1000));dernier=t;
      if(partie&&(document.hidden||pause.current)){touches.clear();frame=requestAnimationFrame(dessiner);return;}
      if(partie)temps+=dt;
      pad.actualiser();if(pad.etat.deplacementX&&a.retour<.79)a.cap=T.MathUtils.clamp(a.cap+dt*9*pad.etat.deplacementX,-6.84,6.84);
      if(touches.size&&a.retour<.79)a.cap=T.MathUtils.clamp(a.cap+dt*9*(touches.has('ArrowRight')||touches.has('KeyD')?1:-1),-6.84,6.84);
      if(temps>3&&!a.arrive)glisser(a,Math.min(dt,temps-3)/cadence);
      const cible=portes.find(g=>g.s>a.s);
      guide.visible=!!cible;
      if(cible){
        const f=circuit(cible.s,ligne(cible.s)+cible.x);
        guide.position.set(f.x,pente(cible.s)+1.2,f.z);guide.rotation.y=f.angle;
      }
      if(a.chutes!==chutes){touches.clear();chutes=a.chutes;}
      const s=a.s,p=Math.min(longueur,a.roi);
      const n=Math.floor((s-43)/123);
      const courant=n>=0&&s-43-123*n<22&&offres.length&&!a.arrive?n%offres.length:-1;
      if(courant!==flash){flash=courant;afficher(courant);}
      const placer=(m:T.Group,dist:number,x:number)=>{
        const f=circuit(dist,ligne(dist)+x);m.position.set(f.x,pente(dist)+.09,f.z);
        m.rotation.set(Math.atan(pente(dist+1)-pente(dist)),f.angle-Math.atan((ligne(dist+1)-ligne(dist-1))*.5),0,'YXZ');
      };
      placer(pilote,s,a.x);placer(autre,p,a.xRoi);
      pilote.position.y+=a.h;
      pilote.rotation.x+=a.vol?-.28:0;
      cristaux.position.copy(pilote.position);
      cristaux.rotation.z=.034*temps;
      publicPico.forEach((g,i)=>{g.position.y=.48*Math.max(0,Math.sin(temps*6+i));g.rotation.z=Math.sin(temps*4+i)*.3;});
      jo.animer(dt,t/1000,0,false,true);
      pilote.rotation.z=(a.x-a.cap)*.065;autre.rotation.z=.12*Math.sin(p*.45);
      const repli=cam.aspect<1?8.26:5.48;
      const dos=circuit(s-repli,ligne(s-repli)+a.x*.81),vue=circuit(s+6,ligne(s+6)+a.x*.39);cam.position.set(dos.x,pente(s-repli)+3.1+a.h*.83,dos.z);
      cam.lookAt(vue.x,pente(s+6)+.52+a.h*.83,vue.z);
      cam.fov=T.MathUtils.damp(cam.fov,a.boost>0?69:63,6,dt);cam.updateProjectionMatrix();ciel.position.copy(cam.position);
      if(a.arrive&&a.chrono<a.chronoRoi){
        if(!salut){persistant=equiper('kami-roi-vaincu','1');arreterMusique()}
        salut+=dt;
        ping.getObjectByName('Couronne')!.visible=false;
        placer(autre,longueur+1.6,a.x>0?-1.35:1.35);
        autre.rotation.set(0,0,0);ping.position.y=0;
        ping.rotation.set(.57*Math.sin(Math.PI*Math.min(1,salut/2)),0,0);
        if(salut<2){rendu.render(sc,cam);ecrire('Victoire · Le Roi te salue');frame=requestAnimationFrame(dessiner);return}
      }
      rendu.render(sc,cam);
      const info=temps<3?(partie?'Glisse ou utilise ← → · Départ dans '+Math.ceil(3-temps):''):`${Math.round(s)} m · ${(a.t*cadence).toFixed(1)} s · ${a.prises}/14 anneaux · ${a.vol?'Chute !':a.retour?'Retour en piste':a.branche?'Raccourci !':a.boost>0?'Turbo !':a.manque?'Raté':s>=p?'En tête':'Le Roi devant'}`;
      if(info!==annonce){annonce=info;ecrire(info);}
      if(a.arrive){

        arreterMusique();conclure((a.chrono<a.chronoRoi?(persistant?'Victoire ! Couronne acquise':'Victoire ! Couronne pour cette session'):'Le Roi remporte ce tour.')+' · '+(a.chrono*cadence).toFixed(2)+' s');
      }
      else if(partie)frame=requestAnimationFrame(dessiner);
    };
    dessiner(dernier);
    return ()=>{document.removeEventListener('visibilitychange',reprendreHorloge);window.removeEventListener("blur",relacher);cancelAnimationFrame(frame);resize.disconnect();c.removeEventListener('pointerdown',diriger);c.removeEventListener('pointermove',diriger);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);liberer(sc);rendu.dispose();};
  },[partie]);
  return <dialog className="gen-glisse" ref={element} onCancel={e=>{if(choix){e.preventDefault();reprendre();}else fermer();}} aria-label="Le col des lucioles">
    <canvas ref={canvas} tabIndex={-1} aria-label="Glisse sur la piste pour diriger la luge"/><button type="button" className="gl-sortir" onClick={fermer}>Quitter</button>
    {tv&&!choix&&!resultat&&<button className="roi-tv" type="button" onClick={()=>{pause.current=true;demander(tv)}}>
      <b>TV · {tv.entreprise}</b><span>{tv.titre} · {tv.analyse.score}%</span>
      <small>{[tv.lieu.pays,tv.teletravail==='total'?'Télétravail':tv.teletravail==='hybride'?'Hybride':'',tv.datePublication?.slice(0,10)].filter(Boolean).join(' · ')}</small>
    </button>}
    {choix&&<section aria-live="polite" className="roi-choix">
      <h2>Voulez-vous abandonner la course pour voir l’annonce ?</h2>
      <p>{choix.entreprise} · {choix.titre}</p>
      <button type="button" autoFocus onClick={reprendre}>Reprendre</button>
      <button type="button" onClick={()=>ouvrir(choix.id)}>Abandonner et voir l’annonce</button>
    </section>}
    <div className="gl-top">Un tour · Roi des Pingouins <small>{stat}</small></div>
    {(!partie||resultat)&&<section>{resultat.startsWith('Victoire')&&<i className="gl-prix">❄</i>}<h2>{resultat||'« Mdrrr, jamais tu vas me battre à la course ! »'}</h2>
    <p>{resultat.startsWith('Victoire')?'Le Roi te salue. De retour dans la Chambre, choisis « Couronne » pour la porter.':resultat?'Vise les portes dorées pour accélérer.':'Le Roi accélère dans la dernière ligne droite. Vise les anneaux au doigt ou avec ← et →. Les chevrons dorés indiquent une piste en contrebas. Ailleurs, c’est le vide.'}</p>
    {!resultat.startsWith('Victoire')&&<button type="button" onClick={()=>{demarrerMusique();conclure('');lancer(partie+1);}}>{partie?'Rejouer':'Défier le Roi des Pingouins'}</button>}</section>}
  </dialog>;
}
