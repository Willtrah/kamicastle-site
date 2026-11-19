import { useId, useRef, type PointerEvent } from 'react';
type Personnage = 'dark' | 'planete';
export type Pose = 'recueillie' | 'arrive' | 'fige' | 'jauge' | 'lateral' | 'pudique' | 'demi-sourire' | 'retour' | 'toc' | 'garde' | 'repos' | 'vexe' | 'rose' | 'baille' | 'dort' | 'ecoute' | 'clin' | 'concentre' | 'porte' | 'sourit' | 'curieuse' | 'reconfort';

export function Visage({ qui, pose, parle=false, mobile=true, cadrage='planete' }: {qui: Personnage; pose: Pose; parle?: boolean; mobile?: boolean; cadrage?: 'planete' | 'regard'}) {
  const id = 'k' + useId().replace(/[^a-z0-9]/gi, '');
  const pupilles = useRef<SVGGElement>(null);
  const rose = qui === 'planete';
  function regarder(e: PointerEvent<SVGSVGElement>) {
    if (!mobile || !pupilles.current || e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.max(-3, Math.min(3, ((e.clientX-r.left)/r.width-0.5)*9));
    const y = Math.max(-2, Math.min(2, ((e.clientY-r.top)/r.height-0.5)*7));
    pupilles.current.style.setProperty('--bf-visee', 'translate('+x+'px,'+y+'px)');
  }
  const grad = (nom: string) => 'url(#'+id+nom+')';
  return <svg className="bf-planete" viewBox={cadrage==='regard'?'99 94 101 36':'39 33 222 176'} aria-hidden="true" data-qui={qui} data-pose={pose} data-parle={parle}
    onPointerMove={regarder} onPointerLeave={()=>pupilles.current?.style.removeProperty('--bf-visee')}>
    <defs>
      <radialGradient id={id+'corps'} cx="33%" cy="23%" r="82%"><stop stopColor="var(--astre-lumiere)"/><stop offset=".55" stopColor="var(--astre)"/><stop offset="1" stopColor="var(--astre-ombre)"/></radialGradient>
      <radialGradient id={id+'rose'} cx="32%" cy="24%" r="78%"><stop stopColor="#ffe5ef"/><stop offset=".6" stopColor="#ff9fc7"/><stop offset="1" stopColor="#cc628f"/></radialGradient>
      <linearGradient id={id+'anneau'} x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#fbe2af"/><stop offset=".52" stopColor="#fff5d2"/><stop offset="1" stopColor="#c9917b"/></linearGradient>
      <linearGradient id={id+'reflet'} x1=".12" y1=".12" x2=".88" y2=".85"><stop stopColor="#fff6dc" stopOpacity=".78"/><stop offset=".39" stopColor="#fff2cf" stopOpacity="0"/><stop offset=".76" stopColor="#795e89" stopOpacity=".09"/><stop offset="1" stopColor="#815477" stopOpacity=".46"/></linearGradient>
      <pattern id={id+'grain'} width="15" height="11" patternUnits="userSpaceOnUse"><path d="m2 3 2-.4m4 5 1.3-.2" stroke="#fff9e9" strokeOpacity=".24" strokeWidth=".7" strokeLinecap="round"/><circle cx="12" cy="5" r=".55" fill="#6a4d67" opacity=".19"/></pattern>
      <clipPath id={id+'masque'}><circle cx="150" cy="118" r="73"/></clipPath>
    </defs>
    <g className="bf-ombre"><ellipse cx="151" cy="214" rx="56" ry="6" fill="#624f72" opacity=".1"/><ellipse cx="151" cy="213" rx="36" ry="3.2" fill="#624f72" opacity=".15"/></g>
    <g className="bf-flotte"><g className="bf-bascule">
      {!rose && <ellipse cx="150" cy="119" rx="108" ry="28" transform="rotate(-15 150 119)" fill="none" stroke={grad('anneau')} strokeWidth="8"/>}
      <circle cx="150" cy="119" r="75" fill="#74596f" opacity=".2"/>
      <circle cx="150" cy="118" r="73" fill={grad(rose?'rose':'corps')} stroke="var(--astre-contour)" strokeWidth="2.4"/>
      <circle className="bf-fard" cx="150" cy="118" r="72" fill={grad('rose')}/>
      {!rose && <g clipPath={grad('masque')}><circle cx="150" cy="118" r="72" fill={grad('reflet')}/><circle cx="150" cy="118" r="72" fill={grad('grain')}/>
        <g fill="none" strokeLinecap="round"><path d="M84 87Q99 48 147 48" stroke="#ffedcc" strokeWidth="2.3" opacity=".9"/><path d="M93 151Q125 190 178 173M104 160Q141 188 177 177" stroke="#f7d7b7" strokeWidth=".95" opacity=".58"/>
        <path d="M79 100Q89 81 109 72M82 103Q94 85 101 83M183 60q24 11 29 34M194 71l5 4" stroke="#ac819f" strokeWidth="1.1" opacity=".48"/></g>
      </g>}
      <g clipPath={grad('masque')} fill="none" strokeLinecap="round">
        <path d="M95 82q14-24 39-27" stroke="#fff" strokeOpacity=".5" strokeWidth="5"/>
        <path d="M98 154q43 43 102 2M108 164q25 20 62 16" stroke="#513747" strokeOpacity=".12" strokeWidth="3"/>
        <g fill="#493451" stroke="none" opacity=".14"><ellipse cx="94" cy="116" rx="5" ry="8"/><circle cx="103" cy="103" r="2.8"/><ellipse cx="200" cy="85" rx="7" ry="4" transform="rotate(38 200 85)"/><circle cx="206" cy="97" r="2.3"/></g>
      </g>
      {rose && <g className="bf-fleur-reponse" transform="translate(101 72)"><g>{[0,72,144,216,288].map(a=><ellipse key={a} cx="0" cy="-6.2" rx="3" ry="5" transform={'rotate('+a+')'} fill="#ffedf3" stroke="#a7587c" strokeWidth=".9"/>)}<circle r="3" fill="#ffda91"/></g></g>}
      <g className="bf-joues" fill="#fa7caa"><ellipse cx="111" cy="137" rx="10" ry="5"/><ellipse cx="190" cy="137" rx="10" ry="5"/></g>
      <g ref={pupilles}><g className="bf-regard">
        {[127,173].map((x,i)=>{
          const ouverture='M'+(x-12)+' 111q13 3 24-2 1 18-12 18-12-1-12-16z';
          return <g key={x} className={'bf-oeil oeil-'+i} style={{transformOrigin:x+'px 117px'}}>
          {!rose && <><clipPath id={id+'oeil'+i}><path d={ouverture}/></clipPath>
            <path d={ouverture} fill="#fff5e1" stroke="#533546" strokeWidth="1.5"/></>}
          <g clipPath={rose?undefined:grad('oeil'+i)}><g className="bf-iris-pose"><g className="bf-pupille">
            <ellipse cx={x} cy="117" rx={rose?8:7} ry={rose?13:8.5} fill="#39283f"/>
            <circle cx={x-2.5} cy="113.5" r={rose?3.4:2.4} fill="#fff8f7"/>
          </g></g></g>
          {!rose && <path d={'M'+(x-12)+' 111q13 2 24-2'} fill="none" stroke="#4b344b" strokeWidth="2.2" strokeLinecap="round"/>}
        </g>;})}
      </g></g>
      <g className="bf-sourcils" fill="none" stroke="#463347" strokeWidth={rose?2.5:4.5} strokeLinecap="round">
        <path className="sourcil-g" d={rose?'M118 99Q126 94 133 98':'M116 101Q125 100 136 105'} style={{transformOrigin:'126px 103px'}}/>
        <path className="sourcil-d" d={rose?'M165 98Q174 94 182 100':'M163 103Q174 97 184 97'} style={{transformOrigin:'175px 101px'}}/>
      </g>
      <g className="bf-sommeil" fill="#55445f" fontFamily="Georgia,serif" fontStyle="italic"><text x="206" y="84" fontSize="17">z</text><text x="220" y="72" fontSize="24">z</text></g>
      <path className="bf-moue" d={rose?'M141 138q5 8 10 1 6 6 11-1':'M142 139q7 2 15-2'} fill="none" stroke="#513547" strokeWidth="3.2" strokeLinecap="round"/>
      <path className="bf-sourire-cache" d="M142 138q6 4 12 0l4-3" fill="none" stroke="#573849" strokeWidth="2.8" strokeLinecap="round"/>
      <g className="bf-bouche"><ellipse cx="150" cy="140" rx="10" ry="11" fill="#633c51"/><path d="M144 145q6-4 12-1-5 7-12 1" fill="#ef97a6"/></g>
      <g className="bf-embarras" fill="none" stroke="#b85e81" strokeWidth="1.6" strokeLinecap="round"><path d="m104 137 3-5m3 6 3-6m73 5 3-5m3 6 3-6"/></g>
      {rose ? <g transform="translate(191 67) rotate(24)" fill="#e7659d" stroke="#a74777" strokeWidth="2"><path d="M0 0Q-22-22-19 3T0 2Q23 21 19-5T0 0"/><circle r="4" fill="#ffe6a1"/></g> : <g fill="none" strokeLinecap="round"><path d="M48 146C50 165 118 159 175 144S258 111 252 97" stroke="#8c6c76" strokeWidth="9"/><path d="M48 145C50 164 118 158 175 143S258 110 252 97" stroke={grad('anneau')} strokeWidth="6.8"/><path d="M57 152Q83 157 128 146M214 126q15-8 22-15" stroke="#fff6dc" strokeWidth="1.4"/></g>}
    </g></g>
  </svg>;
}
