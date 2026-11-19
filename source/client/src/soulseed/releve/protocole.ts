export type Domaine = 'registre' | 'offres';
export type Fiche = { cle: string; champs: string[] };
export type Lot = { domaine: Domaine; edition: string; fiches: Fiche[] };
type Ligne = [cle: string, empreinte: string];
export type Recu = { version: 1; domaine: Domaine; edition: string; lignes: Ligne[]; sceau: string };
export type Ecarts = { ajouts: string[]; changements: string[]; retraits: string[]; stables: number };
export const LIMITE_FICHES = 2000;
export const LIMITE_RECU = 520_000;
const hex = /^[a-f0-9]{64}$/;
const encodeur = new TextEncoder();

async function hacher(octets: Uint8Array<ArrayBuffer>, algo = 'SHA-256') {
  const somme = await crypto.subtle.digest(algo, octets);
  return Array.from(new Uint8Array(somme), b => b.toString(16).padStart(2, '0')).join('');
}
export const empreinte = (texte: string) => hacher(encodeur.encode(texte));
export function blobGit(texte: string) {
  return hacher(encodeur.encode('blob ' + encodeur.encode(texte).length + '\0' + texte), 'SHA-1');
}
function cleValide(domaine: Domaine, cle: unknown): cle is string {
  return typeof cle === 'string' && (domaine === 'registre'
    ? /^(entite|lien):[a-z][a-z0-9-]{0,63}$/.test(cle) : /^offre:[a-f0-9]{64}$/.test(cle));
}
function editionValide(domaine: Domaine, edition: unknown): edition is string {
  if (typeof edition !== 'string') return false;
  if (domaine === 'registre') return /^[0-9a-f]{40}$/.test(edition);
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(edition) &&
    Number.isFinite(Date.parse(edition)) && new Date(edition).toISOString() === edition;
}
function sceller(domaine: Domaine, edition: string, lignes: Ligne[]) {
  return empreinte(JSON.stringify(['kami-soulseed/releve', 1, domaine, edition, lignes]));
}
export async function indexer({ domaine, edition, fiches }: Lot): Promise<Recu> {
  if (!editionValide(domaine, edition) || fiches.length > LIMITE_FICHES) throw Error('Lot hors format.');
  const trie = [...fiches].sort((a, b) => a.cle < b.cle ? -1 : a.cle > b.cle ? 1 : 0);
  const lignes = await Promise.all(trie.map(async ({ cle, champs }, i): Promise<Ligne> => {
    if (!cleValide(domaine, cle) || trie[i - 1]?.cle === cle || !champs.length || champs.length > 12 ||
        !champs.every(v => typeof v === 'string' && v.length <= 2048)) throw Error('Fiche ambiguë ou hors format.');
    return [cle, await empreinte(JSON.stringify(champs))];
  }));
  return { version: 1, domaine, edition, lignes, sceau: await sceller(domaine, edition, lignes) };
}
export async function verifierRecu(brut: unknown, domaine: Domaine): Promise<Recu> {
  if (!brut || typeof brut !== 'object' || Array.isArray(brut)) throw Error('Reçu illisible.');
  const r = brut as Partial<Recu>;
  if (Object.keys(r).sort().join(',') !== 'domaine,edition,lignes,sceau,version' ||
      r.version !== 1 || r.domaine !== domaine || !editionValide(domaine, r.edition) ||
      !Array.isArray(r.lignes) || r.lignes.length > LIMITE_FICHES || typeof r.sceau !== 'string' || !hex.test(r.sceau))
    throw Error('Format ou source du reçu incompatible.');
  const lignes = r.lignes;
  for (const [i, v] of lignes.entries()) {
    if (!Array.isArray(v) || v.length !== 2 || !cleValide(domaine, v[0]) || typeof v[1] !== 'string' ||
        !hex.test(v[1]) || (i > 0 && v[0] <= lignes[i - 1]![0])) throw Error('Index du reçu invalide.');
  }
  if (r.sceau !== await sceller(domaine, r.edition, lignes)) throw Error('Empreinte du reçu incorrecte.');
  return { version: 1, domaine, edition: r.edition, lignes, sceau: r.sceau };
}
export function comparer(actuel: Recu, precedent: Recu): Ecarts {
  if (actuel.domaine !== precedent.domaine) throw Error('Sources différentes.');
  if (actuel.domaine === 'offres' && precedent.edition > actuel.edition) throw Error('Le repère est plus récent que la publication lue.');
  const avant = new Map(precedent.lignes), apres = new Map(actuel.lignes);
  const ajouts: string[] = [], changements: string[] = [], retraits: string[] = [];
  let stables = 0;
  for (const [cle, valeur] of apres) {
    if (!avant.has(cle)) ajouts.push(cle);
    else if (avant.get(cle) !== valeur) changements.push(cle);
    else stables++;
  }
  for (const cle of avant.keys()) if (!apres.has(cle)) retraits.push(cle);
  return { ajouts, changements, retraits, stables };
}
export type Depart = { id: string; lot: Lot; canal: MessagePort; precedent?: unknown };
export type Signal =
  | { type: 'indexe' | 'recu'; id: string }
  | { type: 'termine'; id: string; recu: Recu; ecarts: Ecarts | null }
  | { type: 'erreur'; id: string; motif: string };
export function erreurPublique(e: unknown) {
  return e instanceof Error ? e.message : 'Opération interrompue.';
}
