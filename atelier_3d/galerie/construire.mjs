import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] || join(base, 'dist'));
const entree = await readFile(join(base, 'page.html'), 'utf8');
const licence = await readFile(resolve(dirname(createRequire(import.meta.url).resolve('three')), '../LICENSE'), 'utf8');
const bundle = await build({entryPoints:[join(base,'monde.mjs')],bundle:true,write:false,minify:true,
  format:'iife',target:'es2020',legalComments:'inline',loader:{'.glb':'binary'}});
const code=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await mkdir(out,{recursive:true});
await writeFile(join(out,'index.html'), entree.replace('<!-- JEU -->', ()=>
  '<script>/*\n'+licence.replace(/\*\//g,'* /')+'\n*/\n'+code+'</script>'));
