import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { coffre, identifiant } from './coffre.mjs';
import { conserver, rejouer } from './atelier.mjs';
import { exporter, importer } from './passation.mjs';
import { creerCle, signer, controler } from './signatures.mjs';

test('deux ateliers indépendants attestent un montage, le destinataire conserve aussi les désaccords', async t=>{
  const dir=await mkdtemp(join(tmpdir(),'genesis-passage-')); t.after(()=>rm(dir,{recursive:true,force:true}));
  const [a,b,lecteur,essai]=['a','b','lecteur','essai'].map(n=>coffre(join(dir,n)));
  const {editions,resultats}=await rejouer(a);
  const selection=await conserver(a,[resultats[0].id,resultats[3].id],editions[1]);
  const [ka,kb]=await Promise.all([creerCle(a),creerCle(b)]);
  assert.notEqual(ka.empreintePublique,kb.empreintePublique);
  const sa=await signer(a,selection);
  await importer(b,await exporter(a,[sa]));
  const sb=await signer(b,selection);
  const paquet=await exporter(b,[sa,sb]);
  assert.equal((await importer(lecteur,paquet)).objets,9);
  assert.equal((await controler(lecteur,sa,ka.empreintePublique)).objet,selection);
  assert.equal((await controler(lecteur,sb,kb.empreintePublique)).objet,selection);
  await assert.rejects(controler(lecteur,sb,ka.empreintePublique),/diffère/);
  const collection=await lecteur.lire(selection);
  assert.equal(collection.autresEssais.length,2);
  // Un paquet réadressé peut encore mentir. Recalculer les empreintes ne suffit pas.
  const faux={...paquet.objets[selection],autresEssais:[]}, fid=identifiant(faux);
  const incomplet={format:'kami-genesis/1',racines:[fid],objets:{...paquet.objets,[fid]:faux}};
  await assert.rejects(importer(essai,incomplet),/Preuve/);
  const attestation={...paquet.objets[sa],objet:editions[1]}, fa=identifiant(attestation);
  await assert.rejects(importer(essai,{format:'kami-genesis/1',racines:[fa],objets:{[fa]:attestation,[editions[1]]:paquet.objets[editions[1]]}}),/Preuve/);
  assert.deepEqual(await essai.liste(),[]);
});
