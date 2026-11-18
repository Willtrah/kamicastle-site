import { createRoot } from 'react-dom/client';
import Observatoire from './Observatoire';
import { coeurReel } from './coeur';
import { ROUTES, verifierRegistre } from './registre';

const index=coeurReel.demarrer('index');
index.passage();
if(verifierRegistre())index.finir('resolution',ROUTES.length);
else index.finir('rupture',undefined,'format');
createRoot(document.getElementById('root')!).render(<Observatoire/>);
