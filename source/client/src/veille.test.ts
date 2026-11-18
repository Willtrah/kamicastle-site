import { afterEach, expect, it, vi } from 'vitest';
import { Coeur } from './soulseed/coeur';
import { chargerVeille } from './veille';
import fichier from '../public/data/offres.json';
afterEach(()=>vi.unstubAllGlobals());
it('sépare l’historique des offres courantes et tolère son absence',async()=>{
 const base={ok:true,maj:'2026-10-26T12:00:00Z',offres:{...fichier,offres:[]}};
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({...base,historique:fichier})}));
 const coeur=new Coeur();
 const etat=await chargerVeille(undefined,coeur);
 expect(coeur.lire().traces.at(-1)).toMatchObject({lien:'veille',phase:'resolution',nombre:0});
 expect(etat?.offres.offres).toHaveLength(0);
 expect(etat?.historique?.offres.length).toBe(fichier.offres.length);
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>base}));
 expect((await chargerVeille())?.historique).toBeUndefined();
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('',{status:503})));
 expect(await chargerVeille(undefined,coeur)).toBeNull();
 expect(coeur.lire().traces.at(-1)).toMatchObject({lien:'veille',phase:'rupture',motif:'http'});
});
