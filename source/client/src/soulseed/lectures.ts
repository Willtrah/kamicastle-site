import { offresFichierSchema, sourcesFichierSchema, type OffresFichier } from '../../../shared/types';
import { coeurReel, type Coeur, type Motif } from './coeur';

type Flux='offres'|'bulletin';
async function lire<T extends {genereLe:string}>(flux:Flux, fichier:string, analyser:(v:unknown)=>T, compter:(v:T)=>number|null, signal:AbortSignal, coeur:Coeur, reprise=false, fiches?:(valide:T)=>readonly unknown[]) {
  async function essai(precedente?:string):Promise<T> {
    const operation=coeur.demarrer(flux,{apres:precedente});
    const arreter=()=>operation.finir('interrompu',undefined,'sortie');
    if(signal.aborted) arreter();
    signal.addEventListener('abort',arreter,{once:true});
    let motif:Motif='acces', transitoire=true;
    try {
      const reponse=await fetch(import.meta.env.BASE_URL+'data/'+fichier,{signal,cache:'no-store'});
      if(!reponse.ok) { motif='http';transitoire=reponse.status>=500;throw Error('Fichier inaccessible'); }
      operation.passage();motif='format';transitoire=false;
      const valide=analyser(await reponse.json());
      const nombre=compter(valide);
      const publication=Date.parse(valide.genereLe);
      if(nombre===null) operation.finir('inconnu',undefined,'exemple',publication);
      else operation.finir('resolution',nombre,undefined,publication);
      if(fiches)coeur.associerLecture(fiches(valide),operation.id);
      return valide;
    } catch(e) {
      if(signal.aborted) arreter(); else operation.finir('rupture',undefined,motif);
      if(reprise && !precedente && transitoire && !signal.aborted) return essai(operation.id);
      throw e;
    } finally { signal.removeEventListener('abort',arreter); }
  }
  return essai();
}
export const lireCatalogue=(signal:AbortSignal,coeur=coeurReel,reprise=false)=>
  lire('offres','offres.json',v=>offresFichierSchema.parse(v),(f:OffresFichier)=>f.origine==='exemple'?null:f.offres.filter(o=>o.origine==='reelle').length,signal,coeur,reprise,f=>f.offres);
export const lireBulletin=(signal:AbortSignal,coeur=coeurReel)=>
  lire('bulletin','sources_status.json',v=>sourcesFichierSchema.parse(v),f=>f.origine==='exemple'?null:f.sources.length,signal,coeur);
