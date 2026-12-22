import { writeFile, readFile } from 'node:fs/promises';
import { jobotropo, lireStudio, studios } from './sources';
import { preparer, type Carte } from './fiches';
import { classer } from './semantique';
import { lotSchema, comparer, type Lot, type Piste } from './lot';
import { offreSchema, type Offre } from '../../shared/types';

const sortie = process.argv[2];
if (!sortie || !sortie.endsWith('prospecteur.json'))
  throw Error('Indiquer un dossier de travail et le nom prospecteur.json');
const genereLe = new Date().toISOString();
const sources: Lot['sources'] = [];
let pistes: Piste[] = [];
const uniques=new Set<string>();
async function lire(nom: string, ouvrir: (repli:()=>void) => Promise<Carte[]>) {
  let voie:'navigateur'|'api'='navigateur';
  try {
    const cartes = await ouvrir(()=>{voie='api';});
    for (const c of cartes) {
      const p = preparer(c, genereLe);
      if (p&&!uniques.has(p.offre.urlOrigine)) {uniques.add(p.offre.urlOrigine);pistes.push(p);}
    }
    sources.push({ nom, voie, lues: cartes.length, indisponible: false });
  } catch {
    sources.push({ nom, voie, lues: 0, indisponible: true });
  }
}
await lire('Jobotropo', jobotropo);
for(const [nom,slug] of [['Socialpoint','spcareers'],['NaturalMotion','nmcareers']] as const){
  await lire(nom,async(repli)=>{
    try {
      const fiches=await lireStudio(slug);
      console.log(nom,'· navigateur ·',fiches.length,'fiches publiques détaillées');
      return fiches;
    } catch (e) {
      repli();
      console.warn(nom,'· vitrine indisponible ou incomplète · repli API');
      return (await studios())(slug);
    }
  });
}
console.log(sources);
if (sources.every((s) => s.indisponible)) throw Error('Aucune source lisible, conserver le dernier lot.');
if(!pistes.length && sources.some(s=>s.indisponible)) throw Error('Relevé partiel sans pistes, conserver le dernier lot.');
let moteur: Lot['moteur'] = 'E5';
try {
  pistes = await classer(pistes);
} catch (e) {
  moteur = 'lexical';
  console.warn('::warning::E5 indisponible, sélection par métier.', e instanceof Error ? e.name : '');
}
const fichier = lotSchema.parse({ genereLe, sources, moteur, pistes: pistes.slice(0, 40) });
await writeFile(sortie, JSON.stringify(fichier), { encoding: 'utf8', mode: 0o600 });
console.log(moteur, fichier.pistes.length, 'pistes avant comparaison avec le catalogue du navigateur.');
if (process.argv.length > 3) {
  const catalogue: Offre[] = [];
  for (const f of process.argv.slice(3)) {
    const json = JSON.parse(await readFile(f, 'utf8'));
    for (const x of json.offres) catalogue.push(offreSchema.parse(x));
  }
  const { aVoir, douteuses, dejaVues } = comparer(fichier.pistes, catalogue);
  console.log(
    catalogue.length,
    'fiches de référence,',
    douteuses.length,
    'similaires,',
    dejaVues,
    'déjà connues.',
  );
  for (const { offre: o, proche } of aVoir)
    console.log(o.entreprise, o.titre, o.lieu.ville || o.lieu.pays, o.datePublication, o.urlOrigine, proche);
}
