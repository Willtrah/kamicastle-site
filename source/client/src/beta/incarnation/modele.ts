import type { Qui } from './decisions';

type Options = {expectedInputs:{type:'text';languages:string[]}[];expectedOutputs:{type:'text';languages:string[]}[]};
interface Session { prompt(texte:string, options:{signal:AbortSignal}):Promise<string>; destroy():void }
export interface FabriqueLocale {
  availability(options:Options):Promise<string>;
  create(options:Options & {signal:AbortSignal;initialPrompts:{role:'system';content:string}[]}):Promise<Session>;
}
export interface Modele {
  disponible():Promise<boolean>;
  choisir(qui:Qui, contexte:string, choix:readonly string[], signal:AbortSignal):Promise<string>;
}
const langues:Options={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
const identites={pk:'You are Planete Kami, a curious and gentle paper artist. Select a colour to suit the intent and setting.',
  dk:'You are Dark Kami, a dry, exacting technical editor. Select a legible ink; the tool will verify your choice.'};
// Les seules données transmises sont des énumérations de la scène et la taille arrondie du lien.
export function modeleLocal(fabrique?: FabriqueLocale):Modele {
  const disponible=async()=>{try{return !!fabrique && await fabrique.availability(langues)==='available';}catch{return false;}};
  return {disponible,async choisir(qui,contexte,choix,signal) {
    if (!fabrique || !await disponible() || signal.aborted) throw Error('Modèle installé indisponible.');
    let session:Session|undefined;
    try {
      session=await fabrique.create({...langues,signal,initialPrompts:[{role:'system',content:identites[qui]+' Answer with exactly one permitted identifier.'}]});
      signal.throwIfAborted();
      const sortie=(await session.prompt(contexte+' Choices: '+choix.join(', '),{signal})).trim();
      if(!choix.includes(sortie))throw Error('Choix du modèle hors contrat.');
      return sortie;
    } finally {session?.destroy();}
  }};
}
export function modeleDuNavigateur() {
  return modeleLocal((globalThis as typeof globalThis & {LanguageModel?:FabriqueLocale}).LanguageModel);
}
