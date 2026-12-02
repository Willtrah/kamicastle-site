import { createHash, randomUUID } from 'node:crypto';
import { link, lstat, mkdir, open, readFile, readdir, realpath, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { canonique } from './contrat.mjs';
export { canonique } from './contrat.mjs';
export const identifiant = doc => createHash('sha256').update(canonique(doc)).digest('hex');
export const estId = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);

// Le lien dur rend visible un fichier complet, y compris avec deux écrivains simultanés.
async function immuable(dir, nom, octets) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  if (await realpath(dir) !== resolve(dir)) throw Error('Le coffre doit être un répertoire local sans redirection.');
  const provisoire = join(dir, '.' + randomUUID());
  const fd = await open(provisoire, 'wx', 0o600);
  try {
    try { await fd.writeFile(octets); await fd.sync(); } finally { await fd.close(); }
    const cible = join(dir, nom);
    try { await link(provisoire, cible); }
    catch (e) {
      if (e.code !== 'EEXIST') throw e;
      if (!(await lstat(cible)).isFile() || !(await readFile(cible)).equals(octets)) throw Error('Objet existant différent ou endommagé.');
    }
  } finally { await unlink(provisoire); }
}
export function coffre(dossier) {
  const base = resolve(dossier), docs = join(base, 'objets'), sources = join(base, 'sources');
  return {
    async mettre(doc) {
      const id = identifiant(doc);
      await immuable(docs, id + '.json', Buffer.from(canonique(doc) + '\n'));
      return id;
    },
    async lire(id) {
      if (!estId(id)) throw Error('Empreinte d’objet invalide.');
      const doc = JSON.parse(await readFile(join(docs, id + '.json'), 'utf8'));
      if (identifiant(doc) !== id) throw Error('Empreinte d’objet incorrecte.');
      return doc;
    },
    async liste() {
      try { return (await readdir(docs)).filter(n => /^[a-f0-9]{64}\.json$/.test(n)).map(n => n.slice(0, -5)).sort(); }
      catch (e) { if (e.code === 'ENOENT') return []; throw e; }
    },
    async consigner(recu) {
      const nom=String(recu.fin).padStart(13,'0')+'-'+randomUUID()+'.json';
      await immuable(join(base,'journal'),nom,Buffer.from(canonique(recu)+'\n'));
    },
    async journal() {
      const dir=join(base,'journal');
      let noms;
      try { noms=await readdir(dir); } catch(e) { if(e.code==='ENOENT') return []; throw e; }
      return Promise.all(noms.filter(n=>/^\d{13}-[a-f0-9-]{36}\.json$/.test(n)).sort().slice(-40)
        .map(async n=>JSON.parse(await readFile(join(dir,n),'utf8'))));
    },
    async garderCle(der) {
      await immuable(base, 'identite-privee.pk8', der);
    },
    async ouvrirCle() {
      const chemin = join(base,'identite-privee.pk8');
      if (await realpath(chemin) !== chemin || !(await lstat(chemin)).isFile()) throw Error('Clé locale inaccessible.');
      return readFile(chemin);
    },
    async garderSource(blob, octets) {
      if (!/^[0-9a-f]{40}$/.test(blob)) throw Error('Empreinte Git invalide.');
      await immuable(sources, blob, octets);
    },
    async ouvrirSource(blob) {
      if (!/^[0-9a-f]{40}$/.test(blob)) throw Error('Empreinte Git invalide.');
      return readFile(join(sources, blob));
    },
  };
}
