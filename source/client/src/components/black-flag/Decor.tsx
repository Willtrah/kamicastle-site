/** Quatre plans de papier fixes. La lumière de la porte ne répond qu'à son propre gag. */
export function Decor({ personnage }: { personnage: 'planete' | 'dark' }) {
  if (personnage === 'planete') return <svg className="bf-decor" viewBox="0 0 580 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle cx="467" cy="71" r="35" fill="#fff5ce"/>
    <g fill="#fff8f3"><path d="M8 88q18-16 33-9 13-22 34-7 12 0 23 16zM352 99q11-16 29-9 14-21 34-8 10 1 28 17z"/></g>
    <path d="M-20 212Q72 168 134 195T290 208 466 181 612 194V360H-20Z" fill="#c5c7c2"/>
    <path d="M-20 243Q68 215 150 231T319 248 480 222 612 235V360H-20Z" fill="#bbdcd9"/>
    <g fill="none" stroke="#f6f4e1" strokeWidth="2"><path d="M18 245q48-7 79 0M168 258q33 3 67 0M348 250q46-5 83 1M468 242q31-6 69-1"/></g>
    <path d="M0 289q52-20 96-11l39 12-22 13-35 8-17 14-44-14-17-10zM430 261q46-20 88-10l46 13-21 10-35 7-10 16-33-14-20-6z" fill="#a78f9b"/>
    <g fill="#d4d6b3"><ellipse cx="57" cy="285" rx="76" ry="11"/><ellipse cx="496" cy="260" rx="63" ry="9"/></g>
    <g stroke="#876579" fill="none" strokeWidth="4" strokeLinecap="round"><path d="M58 283q4-19-5-39m6 24 12-16m-15 4-13-7M505 257q-4-18 6-32m-6 23-9-11"/></g>
    <g fill="#e8afc6"><circle cx="44" cy="243" r="14"/><circle cx="57" cy="238" r="17"/><circle cx="71" cy="248" r="12"/><circle cx="494" cy="231" r="10"/><circle cx="511" cy="222" r="12"/><circle cx="520" cy="230" r="9"/></g>
    <g fill="#fbe4d9"><circle cx="48" cy="235" r="3"/><circle cx="67" cy="241" r="2"/><circle cx="506" cy="217" r="2.5"/></g>
  </svg>;
  return <svg className="bf-decor" viewBox="0 0 580 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g fill="none" stroke="#ad7e91" opacity=".36">
      <path d="M-70 252Q160-90 668 65M-80 262Q146-74 676 75" strokeWidth=".9"/>
      <path d="M60 57l37 19 29-33 35 8" strokeDasharray="2 4"/>
      <g fill="#fff3d8">{[[60,57],[97,76],[126,43],[161,51]].map(([x,y])=><circle key={x} cx={x} cy={y} r="3"/>)}</g>
    </g>
    <g fill="#ffeed3"><path d="M0 119q9-11 20-6 13-13 27-1 13-2 17 7zM399 82q12-7 22-5 6-13 16-8 10 1 14 10 14-2 20 3zM475 151q14-14 25-9 15-16 27-1 15-1 25 10z"/></g>
    <g fill="#b69cbe" opacity=".65"><path d="M0 222q50-14 88-33l30 7 50-26 27 9 48-15 50 24 38-17 46 22 39-12 40 7 38-20 18 10 68-28v130H0z"/></g>
    <g fill="#b099af" stroke="#957f96" strokeWidth="1.3"><path d="M386 205v-46h6q2-26 27-30 24 4 27 30h5v46z"/><path d="M390 159h57m-29-29 1-10m-11 36q1-17 10-24m13 24q-2-18-12-24" fill="none"/><path d="M403 180v-9q4-7 8 0v9m13 0v-9q4-7 8 0v9" fill="#fbe1b5"/></g>
    <g fill="#927893" stroke="#78637c" strokeLinejoin="round" strokeWidth="1.4">
      <path d="M0 239v-24l10-12 14 5v27h6v-37l15-12 16 12v26h9v-53l20-18 18 18v55l16-3v-41l16-13 20 13v25l21 8v60H0z"/>
      <path d="M402 239v-32l13-12 14 9v19h10v-35l14-13 21 13v32h9v-56l19-18 23 18v42l12-4v-25l16-13 23 13v65z"/>
    </g>
    <g fill="#ffe8b5">{[[11,215],[42,200],[53,204],[83,178],[94,173],[82,190],[136,181],[449,190],[461,196],[493,168],[505,164],[504,181],[551,180]].map(([x,y])=><rect key={x+'-'+y} x={x} y={y} width="3" height="7" rx="1.5"/>)}</g>
    <path d="M-18 284q164-38 320-22t305 9v100H-18z" fill="#b29aab"/>
    <path d="M-10 281q157-38 324-18t299 2" stroke="#f6d9bb" strokeWidth="7" fill="none"/>
    <path d="M-5 318Q137 292 311 302T591 297v68H-5z" fill="#ac8890"/><path d="M-5 318Q137 292 311 302T591 297" fill="none" stroke="#f5d6b7" strokeWidth="2"/><g stroke="#885f77" opacity=".45" fill="none"><path d="m13 321-39 19m102-30-51 45m124-47-26 40m108-42-10 28m111-25 9 28m99-27 24 28m68-36 38 30M0 337q151-23 300-20t286 0"/></g>
    <g fill="#725e78"><path d="M-6 293q26-24 44-43l-12-23 22 12 9-25 4 27 18-9-12 18 19-3-23 13-42 38zM588 296q-34-22-50-49l2-28-13 18-17-22 6 25-21-4 19 15-24 2 27 6 38 45z"/></g>
    <g fill="#eab4bd"><circle cx="44" cy="234" r="4"/><circle cx="57" cy="223" r="3"/><circle cx="521" cy="236" r="4"/><circle cx="536" cy="222" r="4"/></g>
  </svg>;
}
