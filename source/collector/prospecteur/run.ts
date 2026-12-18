import { writeFile, readFile } from 'node:fs/promises';
import { jobotropo, studios } from './sources';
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
async function lire(nom: string, ouvrir: () => Promise<Carte[]>) {
  try {
    const cartes = await ouvrir();
    for (const c of cartes) {
      const p = preparer(c, genereLe);
      if (p) pistes.push(p);
    }
    sources.push({ nom, lues: cartes.length, indisponible: false });
  } catch {
    sources.push({ nom, lues: 0, indisponible: true });
  }
}
await lire('Jobotropo', jobotropo);
const agence = await studios().catch(() => null);
await lire('Socialpoint', () => agence!('spcareers'));
await lire('NaturalMotion', () => agence!('nmcareers'));
console.log(sources);
if (sources.every((s) => s.indisponible)) throw Error('Aucune source lisible, conserver le dernier lot.');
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
