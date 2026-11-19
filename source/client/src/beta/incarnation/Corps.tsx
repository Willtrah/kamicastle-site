import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Visage, type Pose } from './Visage';
import type { Monde } from './monde';
import type { Nexus } from './nexus';

type Ancre = RefObject<HTMLElement | null>;
type Points = { x:number; y:number; ecart:number; taille:number };
const phasesDuGeste = ['approche','prise','expulsion','transit','retour'];
const limiter = (n:number, min:number, max:number) => Math.max(min, Math.min(n, max));

export function Corps({ monde, moteur, plateau, cible, compact, pause }: {
  monde:Monde; moteur:Nexus; plateau:Ancre; cible:Ancre; compact:Ancre; pause:boolean;
}) {
  const pk=useRef<HTMLDivElement>(null), dk=useRef<HTMLDivElement>(null);
  const [points,placer]=useState<Points|null>(null);
  useLayoutEffect(()=>{
    const geste=phasesDuGeste.includes(monde.phase);
    const surface=plateau.current;
    const bouton=compact.current;
    const lien=cible.current;
    const mesurer=()=>{
      const scene=surface?.getBoundingClientRect();
      const navigation=lien?.getBoundingClientRect();
      const visible=(r:DOMRect|undefined):r is DOMRect=>!!r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;
      const dansScene=visible(scene);
      const surLien=geste&&visible(navigation);
      const r=surLien?navigation:dansScene?scene:bouton?.getBoundingClientRect();
      if(!r)return;
      const taille=surLien?Math.min(94,innerWidth*.23):dansScene?Math.min(122,r.width*.32):38;
      const ecart=geste?taille*.15:dansScene?Math.min(taille*.85,r.width*.23):21;
      const x=limiter(r.left+r.width/2,taille/2+ecart,innerWidth-taille/2-ecart);
      const y=limiter(surLien?(r.top>taille+8?r.top-taille*.35:r.bottom+taille*.35):dansScene?r.top+r.height*.51:r.top-taille*.52,taille*.48,innerHeight-taille*.48);
      placer(p=>p&&p.x===x&&p.y===y&&p.ecart===ecart&&p.taille===taille?p:{x,y,ecart,taille});
    };
    mesurer();
    const ro=new ResizeObserver(mesurer);
    [surface,bouton,lien].forEach(el=>{if(el)ro.observe(el);});
    window.addEventListener('resize',mesurer);
    window.addEventListener('scroll',mesurer,{capture:true,passive:true});
    return()=>{ro.disconnect();window.removeEventListener('resize',mesurer);window.removeEventListener('scroll',mesurer,true);};
  },[monde.phase,monde.dimension,plateau,cible,compact]);
  useEffect(()=>{
    if(monde.phase!=='approche'||!monde.id)return;
    const id=monde.id;let frame=0;
    const mesurer=()=>{
      const a=pk.current?.getBoundingClientRect(), b=dk.current?.getBoundingClientRect();
      if(a?.width&&b?.width){
        const d=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2);
        const seuil=Math.min(a.width,b.width)*.49;
        if(d<=seuil){moteur.contact(id,d,seuil);return;}
      }
      frame=requestAnimationFrame(mesurer);
    };
    frame=requestAnimationFrame(mesurer);
    return()=>cancelAnimationFrame(frame);
  },[monde.id,monde.phase,moteur]);
  if(!points)return null;
  const phase=monde.phase;
  const posePK:Pose=phase==='prise'?'fige':phase==='retour'?'reconfort':phase==='creation'?'curieuse':'sourit';
  const poseDK:Pose=phase==='expertise'?'jauge':phase==='prise'?'garde':monde.applique?'demi-sourire':'lateral';
  return createPortal(<div aria-hidden="true" className="gi-corps" data-phase={phase} data-pause={pause} data-dimension={monde.dimension} data-applique={monde.applique}>
    {(['pk','dk'] as const).map((qui,i)=><div className={'gi-position '+qui} key={qui} ref={qui==='pk'?pk:dk}
      style={{left:points.x+points.ecart*(i?1:-1),top:points.y,width:points.taille}}>
      <div className="gi-masse">
        <Visage qui={i?'dark':'planete'} pose={i?poseDK:posePK} mobile={false}/>
        {!i&&monde.dimension==='glace'&&<span className="gi-doudoune"/>}
        {!i&&monde.dimension==='sakura'&&<span className="gi-petale">✿</span>}
        {i===1&&['prise','expulsion'].includes(phase)&&<span className="gi-mains"><i>✋</i><i>✋</i></span>}
      </div>
    </div>)}
  </div>,document.body);
}
