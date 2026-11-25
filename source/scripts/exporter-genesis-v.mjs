import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const origine=new URL('../client/public/genesis-v/',import.meta.url);
const sortie=process.argv[2]||fileURLToPath(new URL('../dist-recette/Reveil_du_Nexus.html',import.meta.url));
const lire=nom=>readFile(new URL(nom,origine),'utf8');
let html=await lire('index.html');
const sources=await Promise.all(['moteur.mjs','carte.mjs','scene.mjs'].map(lire));
const js=sources.map(s=>s.replace(/^import [^\n]+ from '[.][/][^']+';\n/gm,'').replace(/^export (?=(class|const|function) )/gm,'')).join('\n');
if(/^import |^export /m.test(js)||/<\/script/i.test(js))throw Error('Format de module inattendu');
html=html.replace('<link rel="stylesheet" href="./atelier.css">','<style>'+await lire('atelier.css')+'</style>')
  .replace('<script type="module" src="./scene.mjs"></script>',()=>'<script>\n(()=>{\n'+js+'\n})();\n</script>');
await mkdir(dirname(sortie),{recursive:true});await writeFile(sortie,html);
console.log(sortie);
