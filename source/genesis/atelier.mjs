import { mkdir, readFile, rmdir, unlink, writeFile, stat } from 'node:fs/promises';
import { resolve, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coffre, estId, identifiant } from './coffre.mjs';
import { creerCle, signer, controler } from './signatures.mjs';
import { exporter, importer } from './passation.mjs';
import { eprouver } from './contrat.mjs';
import { CHEMINS, lireBrouillon, lireEdition, lireGit, shaGit } from './lire-sources.mjs';

const EXEMPLES = new URL('./editions/', import.meta.url);
export const editionsPubliees = () => Promise.all(['fable','medias'].map(async nom => JSON.parse(await readFile(new URL(nom+'.json', EXEMPLES), 'utf8'))));
async function edition(c, id) {
  const e = await c.lire(id);
  if (e.v !== 1 || e.type !== 'edition') throw Error('Une édition observée est nécessaire.');
  return e;
}
export async function observer(c, origine, octets, parent) {
  if (parent) await edition(c, parent);
  const e = lireEdition(origine, ...octets);
  await c.garderSource(e.dessin.blob, octets[0]);
  await c.garderSource(e.style.blob, octets[1]);
  const id = await c.mettre(e);
  if (parent && parent !== id) {
    await c.mettre({ v: 1, type: 'filiation-declaree', de: parent, vers: id });
  }
  return id;
}
export async function essayer(c, dessin, style) {
  const [a,b] = await Promise.all([edition(c,dessin), edition(c,style)]);
  const verdict = eprouver(a.dessin, b.style);
  const essai = { v: 1, type: 'epreuve', contrat: 'ancrage-css/1', dessin, style, verdict };
  return { id: await c.mettre(essai), ...verdict };
}
export async function conserver(c, essais, media = null) {
  if (!essais.length || essais.length > 8 || new Set(essais).size !== essais.length) throw Error('Choisir des épreuves distinctes.');
  const retenus = [];
  for (const id of essais) {
    const e = await c.lire(id);
    if (e.type !== 'epreuve') throw Error('Une épreuve est nécessaire.');
    const verifie = await essayer(c, e.dessin, e.style);
    if (verifie.id !== id || verifie.etat !== 'raccorde') throw Error('Le raccord doit être établi pour entrer dans la collection.');
    retenus.push(e);
  }
  const autres = new Set();
  for (const dessin of new Set(retenus.map(e => e.dessin))) for (const style of new Set(retenus.map(e => e.style))) {
    const essai = await essayer(c, dessin, style);
    if (!essais.includes(essai.id)) autres.add(essai.id);
  }
  if (media && !(await edition(c,media)).catalogue) throw Error('Cette édition ne fournit pas de catalogue média.');
  return c.mettre({ v: 1, type: 'collection', essais: [...essais].sort(), autresEssais: [...autres].sort(), media });
}
export async function rejouer(c) {
  const ids = [];
  for (const e of await editionsPubliees()) ids.push(await c.mettre(e));
  const resultats = [];
  for (const dessin of ids) for (const style of ids) {
    resultats.push({ dessin, style, ...await essayer(c, dessin, style) });
  }
  return { editions: ids, resultats };
}
export async function restituer(c, id, destination) {
  const e = await edition(c, id);
  const fichiers = [];
  for (const role of ['dessin','style']) {
    let octets;
    try { octets = await c.ouvrirSource(e[role].blob); } catch (err) {
      if (err.code === 'ENOENT') throw Error('Sources absentes de ce coffre. Observer les fichiers sur la machine qui les possède.');
      throw err;
    }
    if (shaGit(octets) !== e[role].blob) throw Error('Source conservée endommagée.');
    fichiers.push([basename(CHEMINS[role]), octets]);
  }
  // mkdir sans recursive réserve exclusivement un nouveau nom. Aucune cible existante ne sera remplacée.
  const dir = resolve(destination);
  await mkdir(dir, { mode: 0o700 });
  const ecrits = [];
  try { for (const [nom, octets] of fichiers) {
    await writeFile(join(dir,nom),octets,{flag:'wx',mode:0o600}); ecrits.push(nom);
  } } catch (err) {
    for (const nom of ecrits) await unlink(join(dir,nom)).catch(()=>{});
    await rmdir(dir).catch(()=>{}); throw err;
  }
}
export async function proposer(c, base, role, intention) {
  await edition(c, base);
  if (!['dessin','style','catalogue'].includes(role) || !['adapter','enrichir','remplacer'].includes(intention)) throw Error('Intention ou rôle non reconnu.');
  return c.mettre({ v: 1, type: 'proposition', base, role, intention });
}
async function cli(args) {
  const [action, dossier, ...a] = args;
  if (!action || !dossier) throw Error('Usage : node atelier.mjs COMMANDE COFFRE [arguments]. Voir README.md.');
  const c = coffre(dossier);
  switch (action) {
    case 'rejouer': return rejouer(c);
    case 'observer': {
      const [depot, revision, parent] = a;
      return observer(c, { mode: 'git', revision }, lireGit(depot, revision), parent);
    }
    case 'brouillon': {
      const { origine, octets } = await lireBrouillon(a[0]);
      return observer(c, origine, octets, a[1]);
    }
    case 'cle': return creerCle(c);
    case 'signer': return signer(c,a[0]);
    case 'controler': return controler(c,a[0],a[1]);
    case 'verifier': {
      const [id,depot] = a, e=await edition(c,id);
      if (e.origine.mode!=='git') throw Error('Le brouillon provient de fichiers locaux.');
      const octets=lireGit(depot,e.origine.revision);
      if (identifiant(lireEdition(e.origine,...octets))!==id) throw Error('Les sources Git divergent de cette observation.');
      await observer(c,e.origine,octets);
      return {edition:id,controle:'objets Git relus'};
    }
    case 'comparer': {
      const [g, d] = await Promise.all(a.map(id=>edition(c,id)));
      if (a.length !== 2) throw Error('Deux éditions sont nécessaires.');
      return Object.fromEntries(Object.keys(CHEMINS).map(k=>[k,{avant:g[k]?.blob ?? null,apres:d[k]?.blob ?? null}]));
    }
    case 'proposer': return proposer(c, ...a);
    case 'eprouver': return essayer(c, ...a);
    case 'conserver': {
      const index = a.indexOf('--catalogue');
      if (index >= 0 && index !== a.length-2) throw Error('Une édition doit suivre --catalogue.');
      return conserver(c, index < 0 ? a : a.slice(0,index), index < 0 ? null : a.at(-1));
    }
    case 'restituer': await restituer(c, a[0], a[1]); return { restaure: true };
    case 'exporter': {
      const [sortie,...racines]=a;
      const paquet=await exporter(c,racines);
      await writeFile(sortie,JSON.stringify(paquet,null,2)+'\n',{flag:'wx',mode:0o600});
      return { fichier:sortie, objets:Object.keys(paquet.objets).length };
    }
    case 'importer': {
      if ((await stat(a[0])).size>2_000_000) throw Error('Passation trop grande.');
      return importer(c,JSON.parse(await readFile(a[0],'utf8')));
    }
    case 'journal': return c.journal();
    case 'lire': return c.lire(a[0]);
    case 'lister': return c.liste();
    case 'verifier-exemples': {
      const editions = await editionsPubliees();
      for (const e of editions) {
        const id = await observer(c, e.origine, lireGit(a[0],e.origine.revision));
        if (id !== identifiant(e)) throw Error('Les faits embarqués diffèrent des blobs Git.');
      }
      return { editionsVerifieesDansGit: editions.length };
    }
    default: throw Error('Commande inconnue.');
  }
}
const operations = new Set(['rejouer','observer','brouillon','proposer','eprouver','conserver',
  'exporter','importer','restituer','verifier','verifier-exemples','cle','signer','controler']);
async function lancement(args) {
  const [commande,dossier]=args, debut=Date.now();
  let resultat, issue='echec';
  try { resultat=await cli(args); issue='achevee'; return resultat; }
  finally {
    if (dossier && operations.has(commande)) {
      const trace={v:1,origine:'processus-cli-local',commande,debut,fin:Date.now(),issue};
      const id=typeof resultat==='string' ? resultat : resultat?.id ?? resultat?.objet ?? resultat?.edition;
      if(estId(id)) trace.objet=id;
      if (Array.isArray(resultat?.racines)) trace.racines=resultat.racines;
      if(Number.isSafeInteger(resultat?.objets)) trace.nombre=resultat.objets;
      try { await coffre(dossier).consigner(trace); }
      catch { console.error('Journal local indisponible. Le résultat de la commande est indiqué séparément.'); }
    }
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  lancement(process.argv.slice(2)).then(resultat=>console.log(JSON.stringify(resultat,null,2))).catch(e=>{
    console.error(e instanceof Error ? e.message : 'Échec de l’opération.'); process.exitCode=1;
  });
}
