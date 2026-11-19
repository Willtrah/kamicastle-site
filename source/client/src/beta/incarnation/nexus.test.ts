import { afterEach, expect, it, vi } from 'vitest';
import { Nexus } from './nexus';
import type { Application, Pont } from './pont';
import { presence } from './monde';
import { modeleLocal, type Modele } from './modele';
import type { Support } from './memoire';

afterEach(()=>vi.useRealTimers());
function banc(modele:Modele=modeleLocal()){
  vi.useFakeTimers(); const donnees=new Map<string,string>();
  const stock:Support={getItem:k=>donnees.get(k)??null,setItem:(k,v)=>{donnees.set(k,v);},removeItem:k=>{donnees.delete(k);}};
  const tx:Application={conforme:()=>true,retirer:vi.fn(()=>true),veiller:vi.fn(()=>()=>{})};
  const pont:Pont={mesurer:()=>({largeur:60,hauteur:34}),appliquer:vi.fn(()=>tx)};
  const temps={creation:1,appel:1,expertise:1,prise:1,geste:1,exil:30,transit:15,retour:2,rencontre:80};
  const n=new Nexus(pont,stock,modele,temps);
  return {n,pont,tx,donnees,stock,temps};
}
it('relie le contact, la permission, le vrai pont et le retour à une opération rejouable',async()=>{
  const {n,pont,tx,stock,temps}=banc();
  expect(n.demander('douceur')).toBe(false);
  n.connecter(true);n.demander('douceur');await vi.advanceTimersByTimeAsync(4);
  const id=n.lire().id!;
  expect(n.lire()).toMatchObject({phase:'accord',plan:{corrige:true,minHauteur:44}});
  n.contact(id,0,25);expect(pont.appliquer).not.toHaveBeenCalled();
  n.autoriser(id);n.contact(id,80,25);expect(n.lire().phase).toBe('approche');
  n.contact(id,18,25);await vi.advanceTimersByTimeAsync(3);
  expect(pont.appliquer).toHaveBeenCalledTimes(1);expect(tx.veiller).toHaveBeenCalledTimes(1);
  expect(presence(n.lire(),'pk')).toMatchObject({couleur:'rouge',corps:'Expulsée'});
  expect(presence(n.lire(),'dk').processus).toMatch(/Surveille/);
  n.voyager('glace');n.rappeler();expect(presence(n.lire(),'pk').couleur).toBe('jaune');
  await vi.advanceTimersByTimeAsync(18);expect(n.lire()).toMatchObject({phase:'fini',dimension:'glace',connecte:true});
  n.memoriser('pk');n.memoriser('dk');n.effacer('pk');expect(n.memoir('pk')).toBeNull();expect(n.memoir('dk')?.operation).toBe(id);
  const historique=n.traces().find(t=>t.fait.type==='expulsion')!;
  expect(n.historique(historique.numero).phase).toBe('expulsion');expect(pont.appliquer).toHaveBeenCalledTimes(1);
  const autre=new Nexus(pont,stock,modeleLocal(),temps);autre.monter();expect(autre.lire()).toMatchObject({connecte:true,phase:'repos'});
  n.connecter(false);expect(tx.retirer).toHaveBeenCalledTimes(1);
});
it('arrête les calculs tardifs et empêche un ancien accord ou un refus de poser le repère',async()=>{
  let finir!:(s:string)=>void;
  const {n,pont}=banc({disponible:async()=>true,choisir:()=>new Promise(r=>{finir=r;})});
  n.connecter(true);n.demander('douceur',true);const ancien=n.lire().id!;
  await vi.advanceTimersByTimeAsync(1);n.connecter(false);finir('peche');await vi.advanceTimersByTimeAsync(100);
  expect(n.lire()).toMatchObject({connecte:false,phase:'repos'});
  n.connecter(true);n.demander('tactile');await vi.advanceTimersByTimeAsync(4);
  n.autoriser(ancien);expect(n.lire().phase).toBe('accord');
  n.refuser(n.lire().id!);await vi.advanceTimersByTimeAsync(90);
  expect(pont.appliquer).not.toHaveBeenCalled();expect(n.lire().phase).toBe('refus');
});
it('crée une session par identité, détruit les sessions et refuse un identifiant hors contrat',async()=>{
  const detruire=vi.fn(), sorties=['lilas','commande libre'];
  const creer=vi.fn(async()=>({prompt:async()=>sorties.shift()!,destroy:detruire}));
  const mode=modeleLocal({availability:async()=>'available',create:creer});
  const c=new AbortController();
  await expect(mode.choisir('pk','atelier',['lilas'],c.signal)).resolves.toBe('lilas');
  await expect(mode.choisir('dk','atelier',['nuit'],c.signal)).rejects.toThrow(/contrat/);
  expect(creer).toHaveBeenCalledTimes(2);expect(detruire).toHaveBeenCalledTimes(2);
  const absente=modeleLocal({availability:async()=>'downloadable',create:creer});
  await expect(absente.choisir('pk','atelier',['lilas'],c.signal)).rejects.toThrow(/indisponible/);
  expect(creer).toHaveBeenCalledTimes(2);
});
