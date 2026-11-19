import { ENCRES, PIGMENTS, type Expertise, type Mesure } from './decisions';

export interface Application { retirer():boolean; conforme():boolean; veiller(alerte:()=>void):()=>void }
export interface Pont { mesurer():Mesure; appliquer(plan:Expertise):Application }
const ATTR='data-soulseed-repere';
function rgb(hex:string){return 'rgb('+[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16)).join(', ')+')';}
export function pontOffres(ancre:()=>HTMLAnchorElement|null):Pont {
  function lire() {
    const a=ancre();
    if (!a?.isConnected || a.tagName!=='A' || a.getAttribute('href')!=='#offres') throw Error('Le lien Offres est indisponible.');
    return a;
  }
  return {
    mesurer(){const r=lire().getBoundingClientRect();if(r.width<=0 || r.height<=0)throw Error('Le lien Offres est masqué.'); return {largeur:Math.round(r.width),hauteur:Math.round(r.height)};},
    appliquer(plan) {
      const a=lire();
      if(a.hasAttribute(ATTR))throw Error('Un autre repère occupe déjà ce lien.');
      const valeur=[plan.pigment,plan.encre,plan.minHauteur===44?'tactile':'simple'].join(' ');
      a.setAttribute(ATTR,valeur);
      function conforme(){
        if(ancre()!==a || !a.isConnected || a.getAttribute('href')!=='#offres' || a.getAttribute(ATTR)!==valeur) return false;
        const style=getComputedStyle(a);
        return style.backgroundColor===rgb(PIGMENTS[plan.pigment]) && style.color===rgb(ENCRES[plan.encre]) &&
          (plan.minHauteur===0 || a.getBoundingClientRect().height>=plan.minHauteur-.5);
      }
      function retirer(){if(a.getAttribute(ATTR)!==valeur)return false;a.removeAttribute(ATTR);return true;}
      if(!conforme()){retirer();throw Error('La présentation mesurée diffère de la proposition.');}
      return {retirer,conforme,veiller(alerte) {
        const observer=new MutationObserver(()=>{if(!conforme())alerte();});
        observer.observe(a,{attributes:true,attributeFilter:[ATTR,'href','style','class']});
        const parent=a.parentElement;if(parent)observer.observe(parent,{childList:true});
        return ()=>observer.disconnect();
      }};
    },
  };
}
