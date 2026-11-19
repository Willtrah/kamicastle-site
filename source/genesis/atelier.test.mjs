import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { coffre } from './coffre.mjs';
import { conserver, editionsPubliees, essayer, observer, proposer, rejouer, restituer } from './atelier.mjs';
import { lireEdition } from './lire-sources.mjs';
import { eprouver } from './contrat.mjs';

test('les deux éditions publiées restent sélectionnables, chaque croisement fournit son témoin', async t => {
  const dir = await mkdtemp(join(tmpdir(),'kami-genesis-')); t.after(()=>rm(dir,{recursive:true,force:true}));
  const c = coffre(dir);
  const [r, concurrent] = await Promise.all([rejouer(c), rejouer(c)]);
  assert.deepEqual(r,concurrent);
  assert.deepEqual(r.resultats.map(x=>x.etat), ['raccorde','incompatible','incompatible','raccorde']);
  assert.equal(r.resultats[2].temoin, 'chateau-papier-plateau');
  assert.equal((await c.liste()).length,6);
  const intent = await proposer(c,r.editions[0],'style','enrichir');
  await assert.rejects(essayer(c,intent,r.editions[0]),/édition observée/);
  await assert.rejects(conserver(c,[r.resultats[1].id]),/raccord/);
  const id = await conserver(c,[r.resultats[0].id,r.resultats[3].id],r.editions[1]);
  assert.equal((await c.lire(id)).essais.length,2);
  assert.equal((await editionsPubliees())[1].catalogue.suivi,45);
  await assert.rejects(restituer(c,r.editions[0],join(dir,'absent')),/Sources absentes/);
});

test('un brouillon local reste récupérable octet par octet, même après modification de l’original',async t=>{
  const dir = await mkdtemp(join(tmpdir(),'kami-draft-')); t.after(()=>rm(dir,{recursive:true,force:true}));
  const c = coffre(dir), origine={mode:'brouillon',revision:'a'.repeat(40)};
  const dessin=Buffer.from('export function ChateauPapier(){return <section className="pop"/>;}');
  const style=Buffer.from('.pop .enfant { color: red } :not(.pop) { color: blue }');
  const r = lireEdition(origine,dessin,style);
  assert.equal(eprouver(r.dessin,r.style).etat,'incompatible');
  const dynamic = lireEdition(origine,Buffer.from('export function ChateauPapier(){return <div className={choix}/>;}'),style);
  assert.equal(eprouver(dynamic.dessin,r.style).etat,'inconnu');
  const id = await observer(c,origine,[dessin,style]);
  const destination=join(dir,'reprise');
  await restituer(c,id,destination);
  assert.deepEqual(await readFile(join(destination,'ChateauPapier.tsx')),dessin);
  await assert.rejects(restituer(c,id,destination),{code:'EEXIST'});
  await writeFile(join(dir,'sources',r.style.blob),'modifié');
  await assert.rejects(restituer(c,id,join(dir,'autre')),/endommagée/);
});
