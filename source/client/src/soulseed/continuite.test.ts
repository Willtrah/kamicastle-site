import { expect, it, vi } from 'vitest';
import { Coeur, CONSERVATION } from './coeur';
import { ouvrirContinuite } from './continuite';
import { lireCatalogue } from './lectures';
function onglet() {
  const cache=new Map<string,string>();
  return {cache,getItem:(k:string)=>cache.get(k)??null,setItem:(k:string,v:string)=>{cache.set(k,v);},removeItem:(k:string)=>{cache.delete(k);}};
}
it('reprend une opération interrompue, écarte une entrée étrangère et honore la révocation',()=>{
  const stock=onglet();let date=10_000;
  const a=new Coeur('reel',()=>date),un=ouvrirContinuite(a,()=>stock,()=>date);
  a.constater('nuit');expect(stock.cache.size).toBe(0);
  un.autoriser(true);const op=a.demarrer('offres');un.fermer();
  const [cle,brut]=[...stock.cache][0]!;
  const copie=JSON.parse(brut);copie.traces.push({...copie.traces[0],conversation:'texte privé'});stock.setItem(cle,JSON.stringify(copie));
  const b=new Coeur('reel',()=>date),deux=ouvrirContinuite(b,()=>stock,()=>date);
  expect(b.lire().traces.at(-1)).toMatchObject({op:op.id,phase:'interrompu',motif:'reprise'});
  expect(deux.lire().avis).toContain('invalides');expect(stock.getItem(cle)).not.toContain('texte privé');
  date+=CONSERVATION+1;b.perimer();expect(b.lire().traces).toEqual([]);
  deux.autoriser(false);expect(stock.cache.size).toBe(0);deux.fermer();
  stock.setItem(cle,'{');const trois=ouvrirContinuite(new Coeur(),()=>stock);expect(trois.lire().avis).toContain('illisible');trois.fermer();
});
it('relie une seule reprise de lecture au premier échec et ne réessaie pas un fichier invalide',async()=>{
  const c=new Coeur();const requete=vi.fn().mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValue(new Response('{'));
  vi.stubGlobal('fetch',requete);
  try {
    await expect(lireCatalogue(new AbortController().signal,c,true)).rejects.toThrow();
    const echecs=c.lire().traces.filter(t=>t.phase==='rupture');
    expect(echecs.map(t=>t.motif)).toEqual(['http','format']);expect(echecs[1]?.precedente).toBe(echecs[0]?.op);expect(requete).toHaveBeenCalledTimes(2);
  } finally {vi.unstubAllGlobals();}
});
