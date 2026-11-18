import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Atelier } from './components/black-flag/Atelier';
import { ChoixInterlocuteur, useChoixInterlocuteur } from './components/black-flag/Choix';
import { CV_VIDE } from './components/black-flag/CoachCV';

function Demo() {
  const choix=useChoixInterlocuteur('dark');
  const [cv,setCV]=useState(CV_VIDE);
  return <main className="bf-portable"><ChoixInterlocuteur choix={choix}/>
    <Atelier key={choix.qui} qui={choix.qui} coach={choix.qui==='dark'?{brouillon:cv,modifier:setCV}:undefined}/>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Demo/>);
