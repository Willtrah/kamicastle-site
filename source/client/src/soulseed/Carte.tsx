import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { activite, type Vue } from './coeur';
import type { Dessin } from './Parcours';
import { ENTITES, LIENS, NOMS, ROUTES, type Entite, type Famille } from './registre';

const ordre:Entite[]=[];
function parcourir(id:Entite) {
  if(ordre.includes(id))return;
  ordre.push(id);
  for(const lien of Object.values(LIENS)) if(lien.de===id)parcourir(lien.vers);
}
parcourir('coeur'); NOMS.forEach(parcourir);
const satellites=ordre.filter(id=>id!=='coeur');
const couleur:Record<Famille,string>={Système:'#82e5bf',Métier:'#f6c994',Dimension:'#aaa5ee',Personnage:'#efa9c4'};
const tau=2*Math.PI;
const point=(x:number,y:number)=>x.toFixed(1)+' '+y.toFixed(1);
function coque(couche:number) {
  const points=Array.from({length:100},(_,i)=>{
    const a=tau*i/100;
    const r=(39-couche*2)*(1+.105*Math.cos(5*a+couche*.15)+.07*Math.sin(3*a));
    return point(.91*r*Math.cos(a),1.13*r*Math.sin(a));
  });
  return 'M'+points.join(' L')+'Z';
}
const gravures=Array.from({length:15},(_,i)=>coque(i));
function Embleme({famille}:{famille:Famille}) {
  switch(famille) {
    case 'Dimension': return <><path d="M0-9 7-3 6 5 0 9-6 5-7-3Z" fill="currentColor" fillOpacity=".25"/><path d="m0-9 3 7-3 11-3-11ZM-7-3l7 4 7-4" fill="none" stroke="currentColor" strokeWidth="1.1"/></>;
    case 'Personnage': return <><circle r="5.2" fill="currentColor" fillOpacity=".5"/><ellipse rx="10.2" ry="3.1" transform="rotate(-25)" fill="none" stroke="currentColor" strokeWidth="1.3"/><circle cx="-1.9" cy="-1.8" r="1.4" fill="currentColor"/></>;
    case 'Métier': return <><path d="m-7 1 7 4 7-4m-14 4 7 4 7-4" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="m-7-3 7-4 7 4-7 4Z" fill="currentColor" fillOpacity=".65" stroke="currentColor"/></>;
    case 'Système': return <><path d="M-7 0q3-9 7 0t7 0M0-7q9 3 0 7t0 7" fill="none" stroke="currentColor" strokeWidth="1.3"/><circle r="2" fill="currentColor"/></>;
  }
}
type Props={dessin:Dessin|null;vue:Vue;maintenant:number;selection:Entite|null;choisir:(n:Entite)=>void;famille:Famille|'';zoom:boolean;calme:boolean};
export function Carte({dessin,vue,maintenant,selection,choisir,famille,zoom,calme}:Props) {
  const id=useId().replace(/[^a-z0-9]/gi,''); const prefix='ss'+id;
  const cadre=useRef<HTMLDivElement>(null);
  const [etroit,setEtroit]=useState(false);
  useEffect(()=>{const div=cadre.current;if(!div)return;
    const adapter=()=>setEtroit(div.clientWidth<480); adapter();
    if(typeof ResizeObserver==='undefined')return;
    const o=new ResizeObserver(adapter);o.observe(div);return ()=>o.disconnect();
  },[]);
  const W=etroit?360:700,H=etroit?450:400,X=W/2,Y=H/2;
  const angle=(i:number)=>-Math.PI*.90+tau*i/satellites.length;
  const positions=Object.fromEntries(satellites.map((n,i)=>[n,{
    x:X+(etroit?119:248)*Math.cos(angle(i)),y:Y+(etroit?161:139)*Math.sin(angle(i))
  }])) as Record<Entite,{x:number;y:number}>;
  positions.coeur={x:X,y:Y};
  const proche=(n:Entite)=>!selection || n===selection || Object.values(LIENS).some(l=>(l.de===selection&&l.vers===n)||(l.vers===selection&&l.de===n));
  const depuis=vue.traces.at(-1);
  const recente=depuis && maintenant-depuis.date<2200;
  const routesUniques=ROUTES.filter((r,i,a)=>a.findIndex(k=>LIENS[k].de===LIENS[r].de&&LIENS[k].vers===LIENS[r].vers)===i);
  const largeur=zoom && selection?W*.62:W,hauteur=H*largeur/W;
  const sujet=positions[selection??'coeur'];
  const vx=Math.max(0,Math.min(W-largeur,sujet.x-largeur/2)),vy=Math.max(0,Math.min(H-hauteur,sujet.y-hauteur/2));
  const clavier=(e:KeyboardEvent,n:Entite)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choisir(n);}};
  const etat=activite(vue,maintenant);
  return <div ref={cadre} className="ss-carte" data-etat={etat}>
    <svg viewBox={[vx,vy,largeur,hauteur].join(' ')} role="group" aria-label="Carte des composants et de leurs connexions" data-calme={calme}>
      <defs>
        <radialGradient id={prefix+'lueur'}><stop stopColor="var(--signal)" stopOpacity=".45"/><stop offset=".43" stopColor="var(--signal)" stopOpacity=".12"/><stop offset="1" stopColor="var(--signal)" stopOpacity="0"/></radialGradient>
        <radialGradient id={prefix+'pierre'} cx=".32" cy=".25" r=".84"><stop stopColor="var(--signal)" stopOpacity=".75"/><stop offset=".38" stopColor="#3c7762"/><stop offset=".74" stopColor="#143b39"/><stop offset="1" stopColor="#061b21"/></radialGradient>
        <linearGradient id={prefix+'ambre'} x2="1" y2="1"><stop stopColor="#e2f4bb"/><stop offset=".4" stopColor="var(--signal)"/><stop offset="1" stopColor="#247e77"/></linearGradient>
      </defs>
      <g aria-hidden="true" className="ss-engrave"><ellipse cx={X} cy={Y} rx={etroit?151:301} ry={etroit?196:163}/><ellipse cx={X} cy={Y} rx={etroit?142:288} ry={etroit?189:158} strokeDasharray="1 7"/>
        {Array.from({length:44},(_,i)=>{const a=tau*i/44;const rx=etroit?153:305,ry=etroit?199:166;return <path key={i} d={'M'+point(X+rx*Math.cos(a),Y+ry*Math.sin(a))+'l'+point(4*Math.cos(a),4*Math.sin(a))}/>;})}
      </g>
      {routesUniques.map(k=>{const l=LIENS[k],a=positions[l.de],b=positions[l.vers];const path='M'+point(a.x,a.y)+' Q'+point((a.x+b.x)*.40+X*.20,(a.y+b.y)*.40+Y*.20)+' '+point(b.x,b.y);
        const actif=recente&&depuis&&LIENS[depuis.lien].de===l.de&&LIENS[depuis.lien].vers===l.vers;
        const memePaire=(id:typeof k)=>LIENS[id].de===l.de && LIENS[id].vers===l.vers;
        const surChemin=dessin?.liens.some(memePaire);
        const etape=Boolean(dessin?.etape && memePaire(dessin.etape));
        return <g key={k} aria-hidden="true" className="ss-fil" data-etape={etape} data-relie={Boolean(selection&&(selection===l.de||selection===l.vers))} data-actif={Boolean(actif)}>
          {actif&&<path className="ss-champ" d={path}/>}<path d={path}/>{surChemin&&<path d={path} className="ss-piste"/>}{actif && !calme && <circle key={depuis.op+depuis.phase} r="3.4" fill="var(--signal)"><animateMotion path={path} dur=".82s" repeatCount="1" fill="freeze"/></circle>}
        </g>;})}
      <g role="button" tabIndex={0} aria-label="Examiner SoulSeed" aria-pressed={selection==='coeur'} className="ss-noeud ss-graine" onClick={()=>choisir('coeur')} onKeyDown={e=>clavier(e,'coeur')} transform={'translate('+X+' '+Y+')'}>
        <circle r="77" fill={'url(#'+prefix+'lueur)'}/>
        <g aria-hidden="true" className="ss-memoire-gravee">{vue.traces.slice(-16).map((t,i)=>{
          const a=-Math.PI/2+tau*i/16;
          return <path key={t.op+t.phase} data-phase={t.phase} d={'M'+point(53*Math.cos(a),57*Math.sin(a))+'l'+point(4*Math.cos(a),4*Math.sin(a))}/>;
        })}</g>
        <g key={depuis?depuis.op+depuis.phase:'silence'} className="ss-coque" data-impulsion={recente && !calme?etat:'repos'}>
          {gravures.map((d,i)=><path key={i} d={d} fill={i===0?'url(#'+prefix+'pierre)':'none'} stroke={'url(#'+prefix+'ambre)'} strokeWidth={i===0?2.1:i%3===0?1.35:.7}/>)}
          <ellipse rx="10" ry="13" fill={'url(#'+prefix+'pierre)'} stroke="var(--signal)" strokeOpacity=".75"/><ellipse cx="-1.6" cy="-2.8" rx="3.7" ry="5" fill="#f3ffcf"/></g><text y="63" textAnchor="middle">SoulSeed</text></g>
      {satellites.map((n,i)=>{const p=positions[n],e=ENTITES[n],filtre=famille&&famille!==e.famille;
        const dessus=p.y<Y-62;
        const decale=etroit && Math.abs(p.y-Y)>125 && i%2===1;
        const ligne= dessus ? (decale?-37:-19) : (decale?45:27);
        return <g key={n} role="button" tabIndex={filtre?-1:0} aria-hidden={filtre?true:undefined} aria-label={'Examiner '+e.nom} aria-pressed={selection===n} className="ss-noeud" data-repere={selection===n} data-etat={e.manquante?'rupture':activite(vue,maintenant,n)} opacity={filtre ? .12 : proche(n) ? 1 : .71} transform={'translate('+point(p.x,p.y)+')'} onClick={()=>{if(!filtre)choisir(n);}} onKeyDown={ev=>clavier(ev,n)}>
          <circle r={etroit?24:21} fill="transparent"/><circle className="ss-aureole" r="13" stroke={couleur[e.famille]} fill="#112b2c"/><g color={couleur[e.famille]} aria-hidden="true"><Embleme famille={e.famille}/></g>
          <text y={ligne} textAnchor="middle">{e.nom}</text>
        </g>;})}
    </svg>
  </div>;
}
