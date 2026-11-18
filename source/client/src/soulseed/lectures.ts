import { offresFichierSchema, sourcesFichierSchema, type OffresFichier } from '../../../shared/types';
import { coeurReel, type Coeur, type Motif } from './coeur';
type Flux='offres'|'bulletin';
async function lire<T>(flux:Flux, fichier:string, analyser:(v:unknown)=>T, compter:(v:T)=>number|null, signal:AbortSignal, coeur:Coeur) {
  const operation=coeur.demarrer(flux);
  const arreter=()=>operation.finir('interrompu',undefined,'sortie');
  if(signal.aborted) arreter();
  signal.addEventListener('abort',arreter,{once:true});
  let motif:Motif='acces';
  try {
    const reponse=await fetch(import.meta.env.BASE_URL+'data/'+fichier,{signal,cache:'no-store'});
    if(!reponse.ok) { motif='http'; throw Error('Fichier inaccessible'); }
    operation.passage();
    motif='format';
    const valide=analyser(await reponse.json());
    const nombre=compter(valide);
    if(nombre===null) operation.finir('inconnu',undefined,'exemple');
    else operation.finir('resolution',nombre);
    return valide;
  } catch(e) {
    if(signal.aborted) arreter(); else operation.finir('rupture',undefined,motif);
    throw e;
  } finally { signal.removeEventListener('abort',arreter); }
}
export const lireCatalogue=(signal:AbortSignal,coeur=coeurReel)=>lire('offres','offres.json',v=>offresFichierSchema.parse(v),(f:OffresFichier)=>f.origine==='exemple'?null:f.offres.filter(o=>o.origine==='reelle').length,signal,coeur);
export const lireBulletin=(signal:AbortSignal,coeur=coeurReel)=>lire('bulletin','sources_status.json',v=>sourcesFichierSchema.parse(v),f=>f.origine==='exemple'?null:f.sources.length,signal,coeur);
