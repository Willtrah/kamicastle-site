import { normaliser } from '../collector/scoring/normaliser';
import { offreSchema, type Offre, type OffreAnalysee, type OffresFichier, type Statut, type Specialite } from './types';
import { passeFiltreSalaire } from './salaires';

export function urlCanonique(url: string): string {
  const u = new URL(url);
  u.hash = '';
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$)/i.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  return u.toString().replace(/\/$/, '');
}

export function signatureOffre(o: Pick<Offre, 'entreprise' | 'titre' | 'lieu'>): string {
  return [o.entreprise, o.titre, o.lieu.ville ?? '', o.lieu.codePays ?? ''].map(normaliser).join('|');
}

export function identifiantOffre(signature: string): string {
  let hash = 2166136261;
  for (const c of signature) { hash ^= c.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return `offre-${(hash >>> 0).toString(16)}`;
}

export function memeOffre(a: Offre, b: Offre): boolean {
  if (a.origine === 'exemple' || b.origine === 'exemple') return a.origine === b.origine && a.id === b.id && signatureOffre(a) === signatureOffre(b);
  return urlCanonique(a.urlOrigine) === urlCanonique(b.urlOrigine) || (
    a.entreprise !== 'Entreprise non précisée' && b.entreprise !== 'Entreprise non précisée' &&
    Boolean(a.lieu.ville || a.lieu.codePays) && Boolean(b.lieu.ville || b.lieu.codePays) &&
    signatureOffre(a) === signatureOffre(b)
  );
}

/** Ce qui permet de reconnaître une offre réelle : son adresse, et sa signature quand l'employeur et le lieu sont connus. */
function clesOffre(o: Offre): { url: string; sig: string | null } {
  const sigOk = o.entreprise !== 'Entreprise non précisée' && Boolean(o.lieu.ville || o.lieu.codePays);
  return { url: urlCanonique(o.urlOrigine), sig: sigOk ? signatureOffre(o) : null };
}

/**
 * Index des offres pour savoir vite si une autre est la même (mêmes règles que memeOffre) : au lieu de comparer
 * chaque offre à toutes les autres (des centaines de milliers de comparaisons avec l'historique, de quoi figer
 * un téléphone), on range leurs clés une fois.
 */
export function indexOffres(offres: Offre[]): (o: Offre) => boolean {
  const urls = new Set<string>(), sigs = new Set<string>(), exemples: Offre[] = [];
  for (const o of offres) {
    if (o.origine === 'exemple') { exemples.push(o); continue; }
    const k = clesOffre(o);
    urls.add(k.url);
    if (k.sig) sigs.add(k.sig);
  }
  return (o: Offre) => {
    if (o.origine === 'exemple') return exemples.some(e => memeOffre(e, o));
    const k = clesOffre(o);
    return urls.has(k.url) || (k.sig !== null && sigs.has(k.sig));
  };
}

export function dedoublonner(offres: Offre[]): Offre[] {
  const result: Offre[] = [];
  const ids = new Set<string>();
  const parUrl = new Map<string, number>(), parSig = new Map<string, number>();
  const exemples: number[] = [];
  for (const brut of offres) {
    const offre = offreSchema.parse(brut);
    let rang: number | undefined;
    let k: { url: string; sig: string | null } | null = null;
    if (offre.origine === 'exemple') {
      rang = exemples.find(i => memeOffre(result[i]!, offre));
    } else {
      k = clesOffre(offre);
      const a = parUrl.get(k.url), b = k.sig !== null ? parSig.get(k.sig) : undefined;
      // La première offre rangée l'emporte, comme avant.
      rang = a === undefined ? b : b === undefined ? a : Math.min(a, b);
    }
    const existante = rang === undefined ? undefined : result[rang];
    if (!existante) {
      if (ids.has(offre.id)) throw new Error('Collision d’identifiant : données non écrites.');
      ids.add(offre.id);
      const i = result.push({ ...offre, sources: [...offre.sources], contacts: [...offre.contacts] }) - 1;
      if (k) {
        if (!parUrl.has(k.url)) parUrl.set(k.url, i);
        if (k.sig !== null && !parSig.has(k.sig)) parSig.set(k.sig, i);
      } else exemples.push(i);
    } else {
      for (const s of offre.sources) {
        const canon = urlCanonique(s.url);
        const dejaUrl = existante.sources.some(x => urlCanonique(x.url) === canon);
        const nbMemeSource = existante.sources.filter(x => x.sourceId === s.sourceId).length;
        if (!dejaUrl && nbMemeSource < 4) existante.sources.push(s);
      }
      for (const c of offre.contacts) if (!existante.contacts.some(x => x.type === c.type && x.valeur === c.valeur)) existante.contacts.push(c);
    }
  }
  return result;
}

/** Villes où Joanna veut chercher en priorité (animation 2D) : leurs offres passent devant les autres. */
export const VILLES_PRIORITAIRES = ['Paris', 'Lille', 'Roubaix', 'Angoulême', 'Angers', 'Nantes', 'Lyon', 'Bordeaux', 'Avignon', 'Valence', 'Rennes'] as const;
/** Pays prioritaires pour Joanna : France (outre-mer compris) et Belgique. Le reste de l'Europe vient ensuite. */
export const PAYS_PRIORITAIRES = ['FR', 'BE', 'RE', 'GP', 'MQ', 'GF', 'YT', 'PF', 'NC', 'PM', 'BL', 'MF', 'WF'] as const;
/** Compteur « en France » : métropole et territoires français, sans déduire de pays pour les offres sans localisation. */
const CODES_FRANCE = new Set(['FR', 'RE', 'GP', 'MQ', 'GF', 'YT', 'PF', 'NC', 'PM', 'BL', 'MF', 'WF']);
const NOMS_FRANCE = new Set(['france', 'la reunion', 'guadeloupe', 'martinique', 'guyane francaise', 'mayotte', 'polynesie francaise', 'nouvelle caledonie', 'saint pierre et miquelon', 'saint barthelemy', 'saint martin', 'wallis et futuna']);
export function estOffreEnFrance(o: Pick<Offre, 'lieu'>): boolean {
  const code = o.lieu.codePays?.toUpperCase();
  if (code) return CODES_FRANCE.has(code);
  return NOMS_FRANCE.has(normaliser(o.lieu.pays ?? ''));
}

/** Ville exploitable dans les annonces françaises ; jamais de ville inventée pour une offre « France » / remote. */
export function villeOffreEnFrance(o: Pick<Offre, 'lieu'>): string | null {
  if (!estOffreEnFrance(o)) return null;
  const ville = (o.lieu.ville ?? '').replace(/,\s*France$/i, '').replace(/\s+/g, ' ').trim();
  const cle = normaliser(ville);
  if (!cle || ['france', 'toute la france', 'france entiere', 'partout en france', 'a distance',
    'remote', 'teletravail', 'sans localisation', 'non precise', 'non renseigne'].includes(cle)) return null;
  return ville;
}

/** Décompte sur les offres actuelles uniquement (pas les archives), regroupement sans doublons d'accents/casse. */
export function repartitionVillesFrance(offres: readonly Pick<Offre, 'lieu'>[]): {
  villes: { ville: string; cle: string; nombre: number }[];
  sansVille: number;
} {
  const villes = new Map<string, { ville: string; cle: string; nombre: number }>();
  let sansVille = 0;
  for (const offre of offres) {
    if (!estOffreEnFrance(offre)) continue;
    const ville = villeOffreEnFrance(offre);
    if (!ville) { sansVille++; continue; }
    const cle = normaliser(ville);
    const groupe = villes.get(cle);
    if (groupe) groupe.nombre++;
    else villes.set(cle, { ville, cle, nombre: 1 });
  }
  return {
    villes: [...villes.values()].sort((a, b) => b.nombre - a.nombre || a.ville.localeCompare(b.ville, 'fr')),
    sansVille
  };
}

/** 0 = ville prioritaire, 1 = ailleurs en France, outre-mer ou Belgique, 2 = reste de l'Europe. */
export function rangLieu(o: Pick<Offre, 'lieu'>): number {
  const ville = normaliser(o.lieu.ville ?? '');
  if (ville && VILLES_PRIORITAIRES.some(v => ville.includes(normaliser(v)))) return 0;
  const code = (o.lieu.codePays ?? '').toUpperCase();
  if ((PAYS_PRIORITAIRES as readonly string[]).includes(code)) return 1;
  return /\b(france|belgique|belgium)\b/.test(normaliser(o.lieu.pays ?? '')) ? 1 : 2;
}

export interface Filtres {
  recherche: string; specialites: Specialite[]; scoreMin: number; lieu: string;
  contrat: string; teletravail: string; source: string; statut: string; origine: string; depuis: string;
  /** '' : tous ; 'publie' : salaire publié seulement ; sinon un seuil annuel en euros (« 30000 »). */
  salaire: string;
}
export const filtresInitiaux: Filtres = { recherche: '', specialites: [], scoreMin: 0, lieu: '', contrat: '', teletravail: '', source: '', statut: '', origine: '', depuis: '', salaire: '' };
export function filtrer(offres: OffreAnalysee[], f: Filtres, statuts: Record<string, Statut>): OffreAnalysee[] {
  const termes = f.recherche ? normaliser(f.recherche).split(' ') : null;
  const lieu = f.lieu ? normaliser(f.lieu) : '';
  return offres.filter(o => {
    if (termes) {
      const texte = normaliser(`${o.titre} ${o.entreprise} ${o.description}`);
      if (!termes.every(m => texte.includes(m))) return false;
    }
    return (!f.specialites.length || f.specialites.some(s => o.analyse.specialites.includes(s))) &&
      o.analyse.score >= f.scoreMin && (!f.lieu || normaliser(`${o.lieu.ville ?? ''} ${o.lieu.pays ?? ''}`).includes(lieu)) &&
      (!f.contrat || o.contrat === f.contrat) && (!f.teletravail || o.teletravail === f.teletravail) &&
      (!f.source || o.sources.some(s => s.sourceId === f.source)) && (!f.statut || (statuts[o.id] ?? 'nouvelle') === f.statut) &&
      (!f.origine || o.origine === f.origine) && (!f.depuis || Boolean(o.datePublication && o.datePublication.slice(0, 10) >= f.depuis)) &&
      passeFiltreSalaire(o, f.salaire ?? '');
  }).sort((a, b) => b.analyse.score - a.analyse.score || rangLieu(a) - rangLieu(b) || b.dateCollecte.localeCompare(a.dateCollecte) || a.id.localeCompare(b.id));
}

/**
 * Fusionne la veille serveur avec le catalogue statique et les imports manuels.
 * En fonctionnement normal la veille serveur fait autorité ; si elle chute brutalement (< 50 % d'un catalogue établi >= 100 offres),
 * on préserve additivement le secours statique pour qu'aucune panne d'API n'efface l'affichage.
 */
export function fusionnerOffresActives(
  offresVeille: readonly Offre[] | null,
  donnees: Pick<OffresFichier, 'origine' | 'offres'> | null,
  imports: readonly Offre[],
): Offre[] {
  const reelles = donnees?.origine === 'reelle' ? donnees.offres : [];
  const veilleReelles = (offresVeille ?? []).filter(o => o.origine === 'reelle');
  if (veilleReelles.length === 0) return dedoublonner([...reelles, ...imports]);
  const chuteDegradee = reelles.length >= 100 && veilleReelles.length < Math.floor(reelles.length * 0.5);
  const sel = chuteDegradee ? [...veilleReelles, ...reelles, ...imports] : [...veilleReelles, ...imports];
  return dedoublonner(sel);
}

