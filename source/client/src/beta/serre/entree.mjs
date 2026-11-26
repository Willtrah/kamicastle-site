import { demarrer } from './atelier.mjs'
const adresse = new URL('./genesis-v/moteur.mjs', document.baseURI).href
import(/* @vite-ignore */ adresse).then(demarrer).catch(() => {
  document.getElementById('etat').textContent =
    'Le moteur des marées est indisponible. Réessaie depuis l’Observatoire.'
})
