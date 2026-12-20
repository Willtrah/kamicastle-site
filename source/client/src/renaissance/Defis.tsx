import {useEffect,useRef,useState} from 'react';
import {decerner} from './medailles';
import {Palmares} from './Palmares';
import {Arcade} from './Arcade';
import './defis.css';

export type Defi='pico'|'jade'|'sakura'|'nexus';
const titres={pico:'Pico, roi du col',jade:'Le carillon de Jade',sakura:'Le vent des cerisiers',nexus:'Salle des défis'};

export function Defis({mode,fermer,course}:{mode:Defi;fermer:()=>void;course:()=>void}){
  const [jeu,choisir]=useState(mode),ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close();},[]);
  return <dialog className={'kc-defis defi-'+jeu} ref={ref} onCancel={fermer} aria-labelledby="titre-defi">
    <button className="defi-fermer" onClick={fermer} aria-label="Fermer">×</button>
    <small>{jeu==='pico'?'Glace · Au pied de l’igloo':jeu==='nexus'?'Nexus · Les cinq médailles':'Défi des dimensions'}</small>
    <h2 id="titre-defi">{titres[jeu]}</h2>
    {jeu==='pico'?<>
      <svg viewBox="0 0 220 145" width="172" aria-hidden="true">
        <ellipse cx="110" cy="135" rx="90" ry="7" fill="#6fc3e5" opacity=".29"/>
        <g fill="#ffc85b"><ellipse cx="87" cy="131" rx="22" ry="8"/><ellipse cx="133" cy="131" rx="22" ry="8"/></g>
        <path fill="#102045" d="M66 64Q1 140 70 96Q83 152 147 118L156 79Q220 29 153 53C139 -19 61 5 66 64"/>
        <path fill="#f3faff" d="M111 47Q73 17 73 70Q62 131 111 131T148 72Q154 13 111 47"/>
        <circle cx="92" cy="57" r="6"/><path d="M121 57l14 -4" stroke="#111732" strokeWidth="5" strokeLinecap="round"/>
        <path d="M94 69Q110 58 128 67L111 79Z" fill="#ff9b37"/><path d="M62 88Q101 106 156 85L158 98Q118 123 61 100Z" fill="#ee4662"/>
      </svg>
      <p>« T’as pris une luge ou tu comptes descendre sur ton ego ? »</p>
      <button onClick={course}>Défier le pingouin</button>
    </>:jeu==='nexus'?<>
      <Palmares tout/>
      <div className="defi-choix">
        <button onClick={()=>choisir('pico')}>Pico · Glace</button>
        <button onClick={()=>choisir('jade')}>Carillon</button>
        <button onClick={()=>choisir('sakura')}>Cerisiers</button>
        <Arcade jeu="slalom"/><Arcade jeu="eclipse"/>
      </div>
    </>:jeu==='jade'?<Carillon/>:<Cerisiers/>}
    {mode==='nexus'&&jeu!=='nexus'&&<button onClick={()=>choisir('nexus')}>Salle des défis</button>}
  </dialog>;
}

function Cerisiers(){
  const [tour,cycle]=useState(0),[debut,partir]=useState(false);
  const [points,score]=useState(0),[perdu,perdre]=useState(false);
  const [vent]=useState(()=>Math.random()*10);
  const fin=points===7;
  useEffect(()=>{
    if(!debut||perdu||fin)return;
    const t=setTimeout(()=>perdre(true),Math.max(1500,3000-points*215));
    return ()=>clearTimeout(t);
  },[tour,debut,perdu,fin,points]);
  const place=(n:number)=>Math.abs(Math.floor(Math.sin(vent+tour*11+n)*1000))%3;
  const fleur=place(4);
  return <>
    <p role="status">{fin?'Médaille du vent ! Les sept fleurs sont à l’abri.':perdu?'Une rafale a emporté tes fleurs…':!debut?'Attrape sept fleurs roses avant qu’elles ne tombent. Les leurres violets te coûtent une fleur.':'Fleurs sauvées · '+points+'/7'}</p>
    {!debut||perdu||fin?<button onClick={()=>{score(0);perdre(false);partir(true);cycle(t=>t+1);}}>Lancer le vent</button>:
    <div key={tour} className="defi-vent" style={{animationDuration:Math.max(1500,3000-points*215)+'ms'}}>
      {[0,1,2].map(n=><button key={n} aria-label={n===fleur?'Fleur rose':'Leurre'} onClick={()=>{
        const nb=Math.max(0,points+(n===fleur?1:-1));
        if(nb===7)decerner('sakura');
        score(nb);cycle(t=>t+1);
      }} style={{left:10+n*31+'%',animationDelay:(n+1)*-.06+'s'}}>{n===fleur?'🌸':'✤'}</button>)}
    </div>}
  </>;
}

function Carillon(){
  const [suite,ecrire]=useState<number[]>([]);
  const [etat,dire]=useState('Écoute'),[pas,avancer]=useState(0),[lampe,allumer]=useState(-1);
  const son=useRef<AudioContext|null>(null);
  function tinter(n:number){
    const c=son.current;if(!c||c.state!=='running')return;
    const o=c.createOscillator(),v=c.createGain();o.connect(v);v.connect(c.destination);
    o.frequency.value=[392,494,587,740][n]!;
    v.gain.setValueAtTime(.09,c.currentTime);v.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.55);
    o.start();o.stop(c.currentTime+.56);
  }
  useEffect(()=>()=>{void son.current?.close();},[]);
  useEffect(()=>{
    if(!suite.length||etat!=='Écoute')return;
    const t=suite.flatMap((n,i)=>[
      setTimeout(()=>{allumer(n);tinter(n);},420+i*635),
      setTimeout(()=>allumer(-1),871+i*635)
    ]);
    t.push(setTimeout(()=>dire('À toi'),420+suite.length*635));
    return ()=>t.forEach(clearTimeout);
  },[suite,etat]);
  function jouer(n:number){
    if(etat!=='À toi')return;
    tinter(n);
    if(suite[pas]!==n){dire('Fausse note');return;}
    if(pas+1<suite.length){avancer(pas+1);return;}
    if(suite.length===5){decerner('jade');dire('Médaille de Jade !');return;}
    avancer(0);dire('Écoute');ecrire([...suite,Math.floor(Math.random()*4)]);
  }
  return <><p role="status">{suite.length?etat+' · '+(suite.length-1)+'/4':'Rejoue les notes dans l’ordre. À chaque tour, une étoile de plus.'}</p>
    <div className="defi-notes">{['☾','✧','☼','♢'].map((n,i)=><button key={n} disabled={etat!=='À toi'} aria-label={'Note '+(i+1)} data-actif={lampe===i} onClick={()=>jouer(i)}>{n}</button>)}</div>
    {(!suite.length||!['À toi','Écoute'].includes(etat))&&<button onClick={()=>{
      if(document.querySelector('.gen-son[aria-pressed=true]')&&window.AudioContext){
        son.current??=new AudioContext();void son.current.resume();
      }
      avancer(0);dire('Écoute');ecrire([Math.floor(Math.random()*4),Math.floor(Math.random()*4)]);
    }}>{suite.length?'Rejouer':'Commencer'}</button>}
  </>;
}