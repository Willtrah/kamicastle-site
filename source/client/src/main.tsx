import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErreurApplication } from './components/ErrorBoundary';
import { StudioProvider } from './studio/Studio';
import './studio/studio.css';
import './index.css';
import './light.css';
import './finition.css';
import './immersion.css';
import './lecture.css';
import './sobriete.css';
import './renaissance/neon-refonte.css';
import './renaissance/chambre-verre-carbon.css';
import './renaissance/firmament.css';

import { demarrerSobriete } from './utils/sobriete';
import { lirePresentation } from './components/PresentationSite';
document.documentElement.dataset.presentation=lirePresentation();
// Disposition spatiale « Chambre réaménagée · Cockpit Liquid Glass » active par défaut (réversible en 1 clic).
try {
  document.documentElement.dataset.chambreAmenagee =
    localStorage.getItem('kami-chambre-amenagee-v1') === 'false' ? 'false' : 'true';
} catch {
  document.documentElement.dataset.chambreAmenagee = 'true';
}

// Sobriété graphique : niveau posé avant le premier rendu (téléphone ou appareil lent : même rendu, moins de pixels).
demarrerSobriete();
// Une nouvelle visite repart en Nuit étoilée, indépendamment de la dimension quittée.
// Les choix de présentation, de palette et les brouillons restent intacts.
try {
  for (const cle of ['kami-ice-v1', 'kami-nexus-v1', 'kami-eden-v1', 'kami-bureau-v1']) {
    localStorage.setItem(cle, 'false');
  }
} catch { /* stockage indisponible : App démarre tout de même en Nuit */ }
// Préférence avant le premier rendu : identique à App, aucun flash de thème.
try{document.documentElement.dataset.theme=localStorage.getItem('kami-cosmos-v5')==='light'?'light':'dark';}catch{document.documentElement.dataset.theme='dark';}
const DiscussionLocale = React.lazy(() => import('./renaissance/DialogueLocal'));
const Planetes = React.lazy(() => import('./renaissance/DialoguePlanetes'));
function EntreeKami() {
  const [dialogue, changer] = React.useState(() => location.hash);
  React.useEffect(() => {
    const suivre = () => changer(location.hash);
    window.addEventListener('hashchange', suivre);
    suivre();
    return () => window.removeEventListener('hashchange', suivre);
  }, []);
  if (dialogue === '#kami' || dialogue === '#dark-kami') {
    return (
      <React.Suspense fallback={<p role="status">Entrée en orbite…</p>}>
        <Planetes key={dialogue} planete={dialogue === '#kami' ? 'kami' : 'dark'} />
      </React.Suspense>
    );
  }
  return dialogue==='#dark-kami-e5'
    ? <React.Suspense fallback={<p role="status">Ouverture de Dark Kami…</p>}><DiscussionLocale /></React.Suspense>
    : <StudioProvider><App/></StudioProvider>;
}
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><ErreurApplication><EntreeKami/></ErreurApplication></React.StrictMode>);

// Mode hors-ligne : le site s'installe sur le téléphone et reste consultable sans réseau
// (dernières annonces reçues comprises). La chambre et les envois restent en ligne uniquement.
if('serviceWorker' in navigator&&import.meta.env.PROD&&location.hostname!=='127.0.0.1'){window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{});});}
