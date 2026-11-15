import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErreurApplication } from './components/ErrorBoundary';
import { StudioProvider } from './studio/Studio';
import { SessionPSDProvider } from './studio/SessionPSD';
import { DossierTravailProvider } from './studio/DossierTravailProvider';
import './studio/studio.css';
import './index.css';
import './light.css';
import './finition.css';
import './immersion.css';
import './lecture.css';
import './sobriete.css';
import './tableau-prioritaire.css';
import { demarrerSobriete } from './utils/sobriete';
import { lirePresentation } from './components/PresentationSite';
document.documentElement.dataset.presentation=lirePresentation();
// Sobriété graphique : niveau posé avant le premier rendu (téléphone ou appareil lent : même rendu, moins de pixels).
demarrerSobriete();
// Préférence avant le premier rendu : identique à App, aucun flash de thème.
try{document.documentElement.dataset.theme=localStorage.getItem('kami-cosmos-v5')==='light'?'light':'dark';}catch{document.documentElement.dataset.theme='dark';}
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><ErreurApplication><StudioProvider><DossierTravailProvider><SessionPSDProvider><App/></SessionPSDProvider></DossierTravailProvider></StudioProvider></ErreurApplication></React.StrictMode>);

// Mode hors-ligne : le site s'installe sur le téléphone et reste consultable sans réseau
// (dernières annonces reçues comprises). La chambre et les envois restent en ligne uniquement.
if('serviceWorker' in navigator&&import.meta.env.PROD){window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{});});}
