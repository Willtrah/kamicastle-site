import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import * as css from 'css-tree';
import { lireGit, shaGit } from './lire-sources.mjs';
import { coffre, identifiant } from './coffre.mjs';
import { conserver, editionsPubliees, observer, rejouer } from './atelier.mjs';
import { exporter, importer } from './passation.mjs';
import { calque } from './specimen.mjs';

const [mode, racine, sortie]=process.argv.slice(2);
if (!['--git','--sources'].includes(mode) || !racine || !sortie) throw Error('Usage : node livrer.mjs --git DEPOT SORTIE ou --sources DOSSIER_VERIFIE SORTIE.');
const editions=await editionsPubliees(), repertoire=await mkdtemp(join(tmpdir(),'genesis-livraison-'));
const lire = url => readFile(new URL(url,import.meta.url),'utf8');
try {
  const c=coffre(join(repertoire,'emetteur')), extraits=[];
  for (const [i,e] of editions.entries()) {
    const base=resolve(racine,i===0?'fable':'medias');
    const octets=mode==='--git' ? lireGit(racine,e.origine.revision) : [
      await readFile(join(base,'ChateauPapier.tsx')),await readFile(join(base,'chateau-papier.css')),
      i===1?await readFile(join(base,'production.json')):null,
    ];
    if (await observer(c,e.origine,octets)!==identifiant(e)) throw Error('Les blobs ou le contrat divergent du repère publié.');
    // Le lecteur reçoit uniquement les sélecteurs et les formes des deux sources épinglées.
    extraits.push({svg:calque(octets[0].toString('utf8')), css:css.generate(css.parse(octets[1].toString('utf8')))});
  }
  const cheminPalette='source/client/src/beta/feuilles.css';
  const palette=mode==='--git' ? execFileSync('git',['-C',racine,'show',editions[0].origine.revision+':'+cheminPalette]) :
    await readFile(resolve(racine,'fable','feuilles.css'));
  if(shaGit(palette)!=='54950492d115081dd7dcee4299a1ee976cdcd637') throw Error('Palette différente de la version observée.');
  const variables=[];
  css.walk(css.parse(palette.toString('utf8')), {visit:'Declaration', enter(d) {
    const val=css.generate(d.value).trim();
    if (/^--b-[a-z-]+$/.test(d.property) && /^#[a-f\d]{3,8}$/i.test(val)) variables.push(d.property+':'+val);
  }});
  const {editions:ids,resultats}=await rejouer(c);
  const selection=await conserver(c,resultats.filter(r=>r.etat==='raccorde').map(r=>r.id),ids[1]);
  const paquet=await exporter(c,[selection]), autre=coffre(join(repertoire,'destinataire'));
  const recus=await importer(autre,paquet);
  const entete={editions,extraits,variables:variables.join(';'),paquet};
  const modele=await lire('./table.html'), noyau=(await lire('./contrat.mjs')).replace(/^export /gm,'');
  const lireLecteur=await lire('./lecteur.js');
  const html=modele.replace('/* NOYAU */',()=>noyau).replace('/* LECTEUR */',()=>lireLecteur);
  async function livrer() {
    const dossier=resolve(sortie); await mkdir(dossier,{recursive:true});
    const json=JSON.stringify(entete).replaceAll('<','\\u003c');
    await writeFile(join(dossier,'Table_Genesis.html'),html.replace('<!-- ÉDITIONS -->',()=>'<script id="editions" type="application/json">'+json+'</script>'));
    await writeFile(join(dossier,'Passation_Genesis.json'),JSON.stringify(paquet,null,2)+'\n');
    console.log(JSON.stringify({collection:selection,objetsRecus:recus.objets,verdicts:resultats.map(r=>r.etat)}));
  }
  await livrer();
} finally { await rm(repertoire,{recursive:true,force:true}); }
