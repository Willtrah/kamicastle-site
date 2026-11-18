import { useId, useState } from 'react';
import type { Personnage } from './personnages';
import './choix.css';
const ONGLET='kami-interlocuteur-session-v1', APPAREIL='kami-interlocuteur-appareil-v1';
const valide=(s:string|null):s is Personnage=>s==='dark'||s==='planete';
function initial(defaut:Personnage) {
  let poste: string|null=null, ici: string|null=null;
  try { poste=localStorage.getItem(APPAREIL); } catch { /* navigation privée */ }
  try { ici=sessionStorage.getItem(ONGLET); } catch { /* choix en mémoire */ }
  return {qui:valide(ici)?ici:valide(poste)?poste:defaut, garder:valide(poste)};
}
export function useChoixInterlocuteur(defaut:Personnage) {
  const [choix,setChoix]=useState(()=>initial(defaut));
  const [avis,setAvis]=useState('');
  function definir(qui:Personnage,garder:boolean) {
    let durable=garder;
    try { if(garder)localStorage.setItem(APPAREIL,qui);else localStorage.removeItem(APPAREIL);setAvis(''); }
    catch { durable=false;setAvis('Le choix est actif pour cette ouverture. Le stockage de cet appareil est inaccessible.'); }
    try { sessionStorage.setItem(ONGLET,qui); } catch { if(!durable)setAvis('Le choix est actif pour cette ouverture.'); }
    setChoix({qui,garder:durable});
  }
  return {...choix,avis,definir};
}
export function ChoixInterlocuteur({choix}:{choix:ReturnType<typeof useChoixInterlocuteur>}) {
  const id=useId();
  return <fieldset className="bf-choix"><legend>Ton interlocuteur</legend>
    <div className="bf-choix-options">{(['dark','planete'] as const).map(p=><label key={p} data-p={p}>
      <input type="radio" name={'personnage-'+id} checked={choix.qui===p} onChange={()=>choix.definir(p,choix.garder)}/>
      <i aria-hidden="true"/>{p==='dark'?'Dark Kami':'Planète Kami'}</label>)}</div>
    <label className="bf-retenir"><input type="checkbox" checked={choix.garder} onChange={e=>choix.definir(choix.qui,e.target.checked)}/>Garder ce choix sur cet appareil</label>
    {choix.avis&&<small role="status">{choix.avis}</small>}
  </fieldset>;
}
