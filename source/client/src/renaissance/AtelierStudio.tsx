import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { WebGLRenderer } from 'three';
import { LIBELLE_CONTRAT, type OffreAnalysee } from '../../../shared/types';
import { choisirManette } from './genesis-manette';
import { annoncesDuStudio, type EntreeAtelier } from './atelier-studios';
import './atelier-studio.css';

interface Props {
  moteur?: WebGLRenderer;
  entree: EntreeAtelier;
  offres: readonly OffreAnalysee[];
  sortir: () => void;
  sauver: (hash:string)=>void;
}

export function AtelierStudio({moteur, entree, offres, sortir, sauver}:Props) {
  const cadre=useRef<HTMLDialogElement>(null), lien=useRef<HTMLAnchorElement>(null);
  const cibles=useMemo(()=>annoncesDuStudio(offres,entree.entreprise),[offres,entree.entreprise]);
  const [choix,choisir]=useState(entree.selection);
  const index=Math.max(0,cibles.findIndex(o=>o.id===choix)), fiche=cibles[index];
  const [etat,afficher]=useState<'arrivee'|'ouvert'|'papier'>(moteur?'arrivee':'papier');
  const regard=useRef(0),historique=useRef<{id:string;vue:number}[]>([]);
  const glisse=useRef<{x:number;vue:number}|null>(null);
  const limite=(v:number)=>Math.max(-1,Math.min(1,v));
  const garder=()=>{
    if(historique.current.length===32)historique.current.shift();
    historique.current.push({id:fiche?.id??'',vue:regard.current});
  };
  const changer=(delta:number)=>{
    if(cibles.length<2)return;
    garder();
    choisir(cibles[(index+delta+cibles.length)%cibles.length]!.id);
    regard.current=delta*.34;
  };
  const annuler=()=>{
    const precedent=historique.current.pop();
    if(!precedent){sortir();return}
    choisir(precedent.id);regard.current=precedent.vue;
  };
  useLayoutEffect(()=>{
    const d=cadre.current!;
    d.showModal();
    return ()=>d.close();
  },[]);
  useEffect(()=>{
    if(!moteur)return;
    let actif=true, frame=0, nettoyer:(()=>void)|undefined;
    void import('./atelier-scene').then(({construireAtelier})=>{
      if(!actif)return;
      const salon=construireAtelier(entree.entreprise);
      nettoyer=salon.detruire;
      const calme=matchMedia('(prefers-reduced-motion: reduce)').matches;
      let vue=0,avant=0,w=0,h=0;
      const debut=performance.now();
      function tour(t:number){
        if(!actif||!moteur)return;
        frame=requestAnimationFrame(tour);
        const dt=t-avant;
        if(document.hidden||dt<32&&avant)return;
        if(calme&&avant&&w===moteur.domElement.width&&h===moteur.domElement.height&&vue===regard.current)return;
        w=moteur.domElement.width;h=moteur.domElement.height;
        vue=calme?regard.current:vue+(regard.current-vue)*(1-Math.exp(-dt/105));
        try{
          salon.rendre(moteur,vue,calme?0:Math.pow(Math.max(0,1-(t-debut)/1100),3),calme?0:t/1000);
          if(!avant)afficher('ouvert');
          avant=t;
        }catch{cancelAnimationFrame(frame);afficher('papier')}
      }
      tour(debut);
    }).catch(()=>{if(actif)afficher('papier')});
    return ()=>{actif=false;cancelAnimationFrame(frame);nettoyer?.()};
  },[moteur,entree.entreprise]);

  // Consommer la pression qui a ouvert la pièce, même si X reste enfoncé.
  const commandes=useRef({sortir,changer,annuler});
  commandes.current={sortir,changer,annuler};
  useEffect(()=>{
    let avant:Set<number>|undefined;
    const manette=()=>{
      if(document.hidden||!navigator.getGamepads)return;
      let m:Gamepad|null;
      try{m=choisirManette(Array.from(navigator.getGamepads()))}catch{return}
      if(!m){avant=undefined;return}
      const actuel=new Set(m.buttons.flatMap((b,i)=>b.pressed?[i]:[]));
      const front=(i:number)=>!!avant&&actuel.has(i)&&!avant.has(i);
      if(front(1))commandes.current.sortir();
      else if(front(14)||front(4))commandes.current.changer(-1);
      else if(front(15)||front(5))commandes.current.changer(1);
      else if(front(0)||front(2))lien.current?.click();
      avant=actuel;
    };
    manette(); const timer=window.setInterval(manette,50);
    return ()=>clearInterval(timer);
  },[]);
  return createPortal(<dialog className="atelier-vue" data-etat={etat} ref={cadre} aria-labelledby="atelier-nom"
    onCancel={e=>{e.preventDefault();sortir()}}
    onKeyDown={e=>{
      if(e.altKey||e.repeat)return;
      if(e.ctrlKey||e.metaKey){
        if(e.key.toLowerCase()==='z'&&!e.shiftKey){e.preventDefault();annuler()}
        return;
      }
      if(e.code==='KeyX'){e.preventDefault();lien.current?.click()}
      if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();changer(e.code==='ArrowRight'?1:-1)}
    }}>
    <header>
      <button type="button" onClick={sortir}><span aria-hidden="true">‹</span> Sortir</button>
      <div><small>STUDIO IMAGINÉ</small><h2 id="atelier-nom">{entree.entreprise}</h2></div>
      <button type="button" title="Annuler le dernier geste (Ctrl Z)" aria-label="Annuler le dernier geste" onClick={annuler}>↶</button>
    </header>
    <div className="atelier-regard" aria-hidden="true"
      onPointerDown={e=>{garder();glisse.current={x:e.clientX,vue:regard.current};e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(glisse.current)regard.current=limite(glisse.current.vue+(glisse.current.x-e.clientX)/Math.min(400,innerWidth*.45))}}
      onLostPointerCapture={()=>{glisse.current=null}}>
      {etat!=='ouvert'&&<span>{etat==='papier'?'Vue 3D indisponible':'Ouverture de l’atelier…'}</span>}
    </div>
    <section aria-label="Table des annonces">
      {etat==='ouvert'&&<div className="atelier-vues">
        {[-1,0,1].map((v,i)=><button type="button" key={v} onClick={()=>{garder();regard.current=v}}>
          {['Esquisses','Animation','Planches'][i]}</button>)}
      </div>}
      <div className="atelier-fiche" aria-live="polite">
        {fiche?<><div className="atelier-source"><small>OFFRE {index+1} / {cibles.length}</small><strong>{fiche.analyse.score} %</strong></div>
          <h3>{fiche.titre}</h3>
          <p>{[fiche.entreprise,fiche.lieu.ville??fiche.lieu.pays,LIBELLE_CONTRAT[fiche.contrat]].filter(Boolean).join(' · ')}</p>
          <nav aria-label="Parcourir les offres">
            {cibles.length>1&&<button type="button" aria-label="Offre précédente" onClick={()=>changer(-1)}>‹</button>}
            <a ref={lien} href={'#offre/'+encodeURIComponent(fiche.id)} onClick={e=>{
              if(!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey)sauver(e.currentTarget.hash)
            }}><kbd>X</kbd> Ouvrir l’offre</a>
            {cibles.length>1&&<button type="button" aria-label="Offre suivante" onClick={()=>changer(1)}>›</button>}
          </nav></>:<><h3>Aucune offre dans la sélection</h3><p>Tu peux explorer l’atelier ou revenir à la Chambre.</p></>}
      </div>
    </section>
  </dialog>,document.body);
}
