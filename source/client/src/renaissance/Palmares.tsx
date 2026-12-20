import {useEffect,useState} from 'react';
import {medailles,palmares,signal,noms} from './medailles';
import './palmares.css';

export function Palmares({tout=false}:{tout?:boolean}){
  const [liste,lire]=useState(palmares);
  useEffect(()=>{
    const maj=()=>lire(palmares());
    window.addEventListener(signal,maj);window.addEventListener('storage',maj);
    return ()=>{window.removeEventListener(signal,maj);window.removeEventListener('storage',maj);};
  },[]);
  if(!tout&&!liste.length)return null;
  return <section className="kc-prix" aria-label="Collection de médailles">
    <strong>Médailles de la Chambre · {liste.length}/{noms.length}</strong>
    <ul>{(tout?noms:liste).map(n=><li key={n} data-gagne={liste.includes(n)}>
      <i aria-hidden>{medailles[n][2]}</i><span>{medailles[n][0]}<small>{liste.includes(n)?'Obtenue sur cet appareil':medailles[n][1]}</small></span>
    </li>)}</ul>
  </section>;
}