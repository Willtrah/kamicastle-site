import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const source = path.resolve(import.meta.dirname, '..');
const client = path.join(source, 'client');
export async function exporterPage(nom, entree, modeleHtml, chemin, adapter = html => html) {
  const cible = path.resolve(chemin ?? path.join(source, 'dist-recette', nom));
  const sortie = await build({
    configFile: false, root: client, publicDir: false, plugins: [react()],
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: { write: false, assetsInlineLimit: Infinity, lib: {
      entry: path.join(client,entree), name: 'AtelierKami', formats: ['iife'],
    } },
  });
  const fichiers = (Array.isArray(sortie) ? sortie : [sortie]).flatMap(s => s.output);
  const js = fichiers.find(f=>f.type==='chunk').code;
  const css = fichiers.filter(f=>f.type==='asset' && f.fileName.endsWith('.css')).map(f=>f.source).join('\n');
  const modele = await readFile(path.join(client,modeleHtml),'utf8');
  const page = modele.replace('</head>',()=>'<style>'+css+'</style></head>').replace(/<script type="module"[^>]*><\/script>/,()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
  await mkdir(path.dirname(cible), {recursive:true}); await writeFile(cible,adapter(page));
  console.log(cible);
}
