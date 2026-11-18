import { createRoot } from 'react-dom/client';
import { Atelier } from './components/black-flag/Atelier';
import { ChoixInterlocuteur, useChoixInterlocuteur } from './components/black-flag/Choix';

function Demo() {
  const choix=useChoixInterlocuteur('dark');
  return <main className="bf-portable"><ChoixInterlocuteur choix={choix}/>
    <Atelier key={choix.qui} qui={choix.qui}/>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Demo/>);
