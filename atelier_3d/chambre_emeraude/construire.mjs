import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve,dirname } from 'node:path';

const dossier=dirname(fileURLToPath(import.meta.url));
const chemin=nom=>resolve(dossier,nom);
const html=await readFile(chemin('page.html'),'utf8');
const licence=await readFile(resolve(dirname(createRequire(import.meta.url).resolve('three')),'../LICENSE'),'utf8');
const {outputFiles}=await build({entryPoints:[chemin('jeu.mjs')],bundle:true,write:false,
  minify:true,format:'iife',target:'es2020',legalComments:'inline',loader:{'.glb':'binary'}});
const js=outputFiles[0].text.replace(/<\/script/gi,'<\\/script').replace(/[ \t]+$/gm,'');
const doc=html.replace('<!-- KAMI_JEU -->',()=>'<script nonce="__KAMI_NONCE__">/*\n'+licence+'\n*/\n'+js+'</script>');
await writeFile(process.argv[2]||chemin('../../source/porte/chambre-emeraude.html'),doc);
