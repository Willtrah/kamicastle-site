import { BUTS, ENCRES, PIGMENTS, type SouvenirDK, type SouvenirPK } from './decisions';
export type Support = Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export const CLE_LIAISON = 'kami.genesis3.liaison.v1';
const cle = (qui:'pk'|'dk') => 'kami.genesis3.'+qui+'.v1';
const AGE = 30*24*60*60*1000;
type Memoire = {pk:SouvenirPK;dk:SouvenirDK};
export function souvenir<K extends keyof Memoire>(stock: Support | null, qui:K): Memoire[K] | null {
  try {
    const brut = stock?.getItem(cle(qui));
    if (!brut || brut.length>512) return null;
    const {date, valeur:v} = JSON.parse(brut);
    if (!Number.isSafeInteger(date) || date>Date.now() || Date.now()-date>AGE) { stock?.removeItem(cle(qui)); return null; }
    if (!v || typeof v.operation!=='string' || !/^[a-f0-9-]{32,36}$/i.test(v.operation) ||
        !Object.hasOwn(PIGMENTS,v.pigment) || (qui==='pk' ? !Object.hasOwn(BUTS,v.but) : !Object.hasOwn(ENCRES,v.encre))) return null;
    return (qui==='pk' ? {but:v.but,pigment:v.pigment,operation:v.operation} : {pigment:v.pigment,encre:v.encre,operation:v.operation}) as Memoire[K];
  } catch { return null; }
}
export function retenir<K extends keyof Memoire>(stock:Support|null,qui:K,valeur:Memoire[K]) {
  if(!stock)throw Error('Stockage local indisponible.');
  stock.setItem(cle(qui),JSON.stringify({date:Date.now(),valeur}));
}
export function oublier(stock:Support|null,qui:'pk'|'dk') {
  if(!stock)throw Error('Stockage local indisponible.');
  stock.removeItem(cle(qui));
}
