import { useEffect, useState } from 'react';
import { soleilAnnemasse } from './soleil-annemasse';
import type { Saison } from './genesis-saisons';

const traits = {
  Jade: 'M3 9 7 4h10l4 5-9 12L3 9Zm0 0h18M10 4 8 9l4 12 4-12-2-5',
  Sakura: 'M12 9C5 1 4 10 5 10c-7 0-3 9 3 6-2 9 10 7 7 0 7 3 10-7 3-6 2-8-7-8-6-1ZM12 12v.5M9 10l1 1m5-1-1 1m-2 4v2',
  Glace: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l3-1 1-3m8 12 1-3 3-1M4 14l3 1 1 3m8-12 1 3 3 1',
  Nexus: 'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-3-5C27 3 21 11 13 15S-4 20 5 12M18 3h4m-2-2v4',
  chateau:'M4 21V8L2 6V3h3v2h3V3h3v3L9 8v3h6V8l-2-2V3h3v2h3V3h3v3l-2 2v13h-6v-4a2 2 0 0 0-4 0v4ZM4 9h5m6 0h5',
  eclair:'M14 2 4 14h7l-1 8 10-13h-7z',
  plan:'m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15',
  definition:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5M8 9h8v6H8z',
  soleil:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m11 9h-2M3 12H1m11 9v2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  lune:'M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Zm-2-13v6m-3-3h6',
} satisfies Record<Saison | 'chateau'|'eclair'|'plan'|'definition'|'soleil'|'lune',string>;

export function Insigne({nom}:{nom:keyof typeof traits}) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={traits[nom]}/></svg>;
}

export function CadranChambre() {
  const [soleil, regler]=useState(()=>soleilAnnemasse(Date.now()));
  useEffect(()=>{
    const synchroniser=()=>regler(soleilAnnemasse(Date.now()));
    const cycle=window.setInterval(synchroniser,10000);
    document.addEventListener('visibilitychange',synchroniser);
    return ()=>{clearInterval(cycle);document.removeEventListener('visibilitychange',synchroniser)};
  },[]);
  return <div className="em-heure" title={'Annemasse · '+soleil.phase}>
    <Insigne nom={soleil.altitude<-.833?'lune':'soleil'}/>
    <time aria-label={'Heure à Annemasse '+soleil.heure}>{soleil.heure}</time>
    <span>{soleil.phase}</span>
  </div>;
}

export function OndeRadio({joue}:{joue:boolean}) {
  return <svg width="23" height="23" viewBox="0 0 24 24" className="em-onde" data-joue={joue} aria-hidden="true">
    {[6,14,20,10,16,6].map((h,i)=><rect key={i} x={1+i*4} y={12-h/2} width="2.25"
      height={h} rx="1" fill="currentColor" style={{animationDelay:-i*.18+'s'}}/>)}
  </svg>;
}
