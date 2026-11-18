import { expect, it } from 'vitest';
import { activite, Coeur, FRAICHEUR } from './coeur';
import { projeterRegistre, verifierRegistre } from './registre';
it('relie le résultat à son départ, ignore une fin tardive et signale une observation périmée',()=>{
  let t=100; const c=new Coeur('reel',()=>t); const op=c.demarrer('offres'); op.passage();
  expect(activite(c.lire(),t)).toBe('circulation'); op.finir('rupture',undefined,'format'); op.finir('resolution',18);
  expect(c.lire().traces.map(e=>e.phase)).toEqual(['debut','circulation','rupture']);
  expect(new Set(c.lire().traces.map(e=>e.op)).size).toBe(1);
  expect(activite(c.lire(),t)).toBe('rupture'); t+=FRAICHEUR;expect(activite(c.lire(),t)).toBe('incertitude');
  expect(new Coeur('demo').lire().traces).toEqual([]);
  expect(projeterRegistre({}, {archive:{de:'a',vers:'b',source:'registre test'}}).b).toMatchObject({manquante:true,source:'registre test'});
  expect(verifierRegistre()).toBe(true);expect(verifierRegistre({a:{}},{deplace:{de:'a',vers:'b'}})).toBe(false);
});
