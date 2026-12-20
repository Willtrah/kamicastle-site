import {type CSSProperties,useEffect,useRef} from 'react';
import {grandsLivres,type GrandLivre} from './genesis-concepts';

const nuances=['#104b55','#73374f','#273970','#6e3232','#243f37','#603970','#4b3349','#14366e','#234659','#8a4734','#113530'];
function nuance(i:number){return {'--encre':nuances[i]} as CSSProperties;}
function Gravure({index,chapitre=0}:{index:number;chapitre?:number}){
  const n=Array.from({length:12},(_,i)=>i);
  return <svg className="gravure" aria-hidden="true" viewBox="-61 -61 122 122" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
    <g className="rosace">
      <circle r="55" strokeDasharray="1 4.76"/><circle r="50" strokeWidth=".65"/>
      {n.map(i=><path key={i} transform={'rotate('+30*i+')'} d="M0 -59 L2 -53 L0 -47 L-2 -53 Z" fill="currentColor"/>)}
    </g>
    <g transform={'rotate('+(chapitre%2===1?10:-3)+')'}>
    {index===0?<g className="encre-vivante"><path d="M0 -36 32 -17 32 17 0 36 -32 17 -32 -17Z M-32 -17 0 1 32 -17M0 1V36M0 -36V-2L32 17M0 -2 -32 17"/><circle r="15" fill="currentColor" fillOpacity=".2"/></g>:
    index===1?<g><path d="M-19 35Q-18 17 -7 8Q-15 -1 -11 -10Q-9 -23 2 -25Q15 -25 16 -12L23 -4L17 -2 Q18 13 4 11Q4 19 23 25 M-11 -7 Q-27 4 -28 19M13 -14Q1 -10 -10 -2"/><circle cx="10" cy="-6" r="2"/><path d="M-33 -23h23m-23 -5h11m48 28v20m-6 -15h12"/></g>:
    index===2?<g><path d="M-33 -23H33V23H-33ZM-24 -23V23M24 -23V23M-8 -11L11 0 -8 11Z"/>{n.map(i=><rect key={i} x={i<6?-30:26} y={-20+i%6*7} width="4" height="4"/>)}</g>:
    index===3?<g><rect x="-18" y="-35" width="36" height="70" rx="6"/><path d="M-6 28H6M-11 -16H11M-11 -9H6"/><circle cx="11" cy="8" r="9" className="encre-vivante"/></g>:
    index===4?<g><path d="M-30 30 -9 9M-13 22 -6 15M-26 20 -19 13"/><circle cx="9" cy="-9" r="23"/><path d="M-6 -9H24 M9 -24V6"/><circle cx="9" cy="-9" r="11"/></g>:
    index===5?<g><path d="M-31 -26 H19 V4 H-16 L-26 13 V4 H-31 Z M-12 10V22H12L24 31V22H30V-8H24"/><path d="M-21 -15H5 M-21 -7H-5 M-5 15H20"/></g>:
    index===6?<g className="encre-vivante"><path d="M-37 14Q0 24 37 14L3 37Z M-25 16V-5H-29L-20 -21 -10 -5H-14V16 M-10 15V-15H-14L0 -37 14 -15H10V17 M14 16V-5H10L21 -25 31 -5H26V16 M-4 17V7Q0 1 4 7V17 M0 -22V-15"/><ellipse cy="15" rx="40" ry="7"/></g>:
    index===7?<path d="M-11 38 3 6H-23L15 -38 3 -8H23Z"/>:
    index===8?<g><path d="M-37 13 -25 -8 -9 -19 16 -19 27 -3 39 5 35 13H29 M12 13H-11 M-29 13H-37 M-22 -4H21L13 -15H-7Z"/><circle cx="-20" cy="14" r="9"/><circle cx="20" cy="14" r="9"/><path d="M-23 29H23"/></g>:
    index===9?<g>{n.map(i=><ellipse key={i} transform={'rotate('+i*30+')'} cy="-16" ry="20" rx="7"/>)}</g>:
    <g><path d="M-31 16A35 35 0 1 1 31 16ZM-28 0H-23 M-15 -23L-12 -17M0 -28V-20M19 -20L15 -15 M28 0H22M0 6L18 -17"/><circle cy="6" r="4"/></g>}
    </g>
  </svg>;
}
export function Rayonnage({choisir}:{choisir:(l:GrandLivre)=>void}){
  return <div className="gen-concepts rayonnage" aria-label="Grands livres illustrés">
    {[6,0,1,7,9,8,2,3,4,5,10].map(i=>{
      const l=grandsLivres[i]!;
      return <button type="button" className="reliure" style={nuance(i)} key={l.id} onClick={()=>choisir(l)}>
        <Gravure index={i}/><b>{l.titre}</b><small>✦</small>
      </button>;
    })}
  </div>;
}
export function DoublePage({livre,page,tourner,poser}:{livre:GrandLivre;page:number;tourner:(n:number)=>void;poser:()=>void}){
  const index=grandsLivres.indexOf(livre),toucher=useRef<number|null>(null),sens=useRef(1);
  const chapitres=[...livre.chapitres,{titre:'À toi de jouer',texte:livre.retenir}];
  const chapitre=chapitres[page]!;
  const feuilleter=(i:number)=>{
    if(i<0||i>=chapitres.length)return;
    sens.current=i>page?1:-1;tourner(i);
  };
  useEffect(()=>{
    const touches=(e:KeyboardEvent)=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();feuilleter(page+(e.key==='ArrowRight'?1:-1));}
    };
    window.addEventListener('keydown',touches);
    return ()=>window.removeEventListener('keydown',touches);
  });
  return <>
    <div className="ruban"><button type="button" onClick={poser}>Poser le livre</button>
      <span>{page+1} / {chapitres.length}</span></div>
    <div className="bouquin" style={nuance(index)}
      onTouchStart={e=>toucher.current=e.touches[0]?.clientX??null}
      onTouchEnd={e=>{const x=e.changedTouches[0]?.clientX;if(x!=null&&toucher.current!==null&&Math.abs(toucher.current-x)>45)feuilleter(page+(x<toucher.current?1:-1));toucher.current=null;}}>
      <div className="frontispice"><Gravure index={index} chapitre={page}/><h2 id="gen-titre">{livre.titre}</h2></div>
      <article key={page} className={sens.current===1?'verso':'verso retour'} aria-live="polite">
        <small>✦ &nbsp; {String(page+1).padStart(2,'0')} &nbsp; ✦</small>
        <h3>{chapitre.titre}</h3>
        <p>{chapitre.texte}</p>
      </article>
    </div>
    <div className="ruban"><button type="button" onClick={()=>feuilleter(page-1)} disabled={page===0}>‹ Précédente</button>
      {page<chapitres.length-1?<button type="button" onClick={()=>feuilleter(page+1)}>Page suivante ›</button>:<button type="button" onClick={poser}>Retour aux livres</button>}</div>
  </>;
}
