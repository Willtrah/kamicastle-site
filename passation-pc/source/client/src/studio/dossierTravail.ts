import { analyseValide, type AnalyseTravail, type DemandeCoaching } from './coachingModel';

export const CLE_DOSSIERS = 'kami-dossiers-travail-v1';
export const MAX_DOSSIERS = 8;
export const MAX_ECHANGES = 12;
export const MAX_DOSSIER_JSON = 1_500_000;
export interface ContexteTravail { brief: string; logiciel: string; contraintes: string; ips: number }
export interface RepereTravail { id: string; x: number; y: number; texte: string }
export interface ReferenceTravail { id: string; data: string }
export interface EchangeTravail {
  id: string; question: string; contexte: ContexteTravail; referenceId: string | null; reperes: RepereTravail[];
  analyse: AnalyseTravail; modele: string; cout: number;
}
export interface DossierTravail {
  v: 1; id: string; titre: string; maj: string; question: string; contexte: ContexteTravail;
  referenceId: string | null; reference?: ReferenceTravail; reperes: RepereTravail[]; echanges: EchangeTravail[];
}
export const idTravail = () => crypto.randomUUID();
export const nouveauDossier = (): DossierTravail => ({ v: 1, id: idTravail(), titre: 'Mon plan', maj: new Date().toISOString(), question: '', contexte: { brief: '', logiciel: 'Toon Boom Harmony', contraintes: '', ips: 24 }, referenceId: null, reperes: [], echanges: [] });
const objet = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const chaine = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const identifiant = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,64}$/.test(v);
const referenceIdValide = (v: unknown): v is string | null => v === null || (typeof v === 'string' && /^[a-f0-9]{64}$/.test(v));
function contexteValide(v: unknown): v is ContexteTravail {
  return objet(v) && chaine(v.brief, 3000) && chaine(v.logiciel, 120) && chaine(v.contraintes, 1200) && Number.isInteger(v.ips) && Number(v.ips) >= 6 && Number(v.ips) <= 60;
}
const copierContexte = (v: ContexteTravail): ContexteTravail => ({ brief: v.brief, logiciel: v.logiciel, contraintes: v.contraintes, ips: v.ips });
function reperesPropres(v: unknown): RepereTravail[] | null {
  if (!Array.isArray(v) || v.length > 8) return null;
  const ids = new Set<string>(); const r: RepereTravail[] = [];
  for (const p of v) {
    if (!objet(p) || !identifiant(p.id) || ids.has(p.id) || typeof p.x !== 'number' || typeof p.y !== 'number' || !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1 || !chaine(p.texte, 240)) return null;
    ids.add(p.id); r.push({ id: p.id, x: p.x, y: p.y, texte: p.texte });
  }
  return r;
}
function copierAnalyse(a: AnalyseTravail): AnalyseTravail {
  return { objectif: a.objectif, observations: a.observations.map(o => ({ fait: o.fait, incertitude: o.incertitude })), etapes: a.etapes.map(e => ({ action: e.action, resultat: e.resultat })), timing: a.timing.map(t => ({ pose: t.pose, debut: t.debut, fin: t.fin, note: t.note })), controles: [...a.controles], limites: [...a.limites] };
}

/** Reconstruit uniquement les champs connus. Aucun accord ou appel en cours ne se restaure. */
export function lireDossier(brut: string): DossierTravail | null {
  if (brut.length > MAX_DOSSIER_JSON) return null;
  try {
    const d: unknown = JSON.parse(brut);
    if (!objet(d) || d.v !== 1 || !identifiant(d.id) || !chaine(d.titre, 80) || !chaine(d.question ?? '', 1200) || !chaine(d.maj, 40) || !Number.isFinite(Date.parse(d.maj)) || !contexteValide(d.contexte) || !referenceIdValide(d.referenceId)) return null;
    const reperes = reperesPropres(d.reperes); if (reperes === null || (d.referenceId === null && reperes.length > 0)) return null;
    let reference: ReferenceTravail | undefined;
    if (d.reference !== undefined) {
      if (d.referenceId === null || !objet(d.reference) || d.reference.id !== d.referenceId || !chaine(d.reference.data, 240000) || !/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(d.reference.data)) return null;
      reference = { id: d.referenceId as string, data: d.reference.data };
    }
    if (!Array.isArray(d.echanges) || d.echanges.length > MAX_ECHANGES) return null;
    const ids = new Set<string>(); const echanges: EchangeTravail[] = [];
    for (const e of d.echanges) {
      if (!objet(e) || !identifiant(e.id) || ids.has(e.id) || !chaine(e.question, 1200) || !contexteValide(e.contexte) || !referenceIdValide(e.referenceId) || !analyseValide(e.analyse) || !chaine(e.modele, 120) || typeof e.cout !== 'number' || !Number.isFinite(e.cout) || e.cout < 0 || e.cout > 100) return null;
      const points = reperesPropres(e.reperes); if (points === null || (e.referenceId === null && points.length > 0)) return null;
      ids.add(e.id); echanges.push({ id: e.id, question: e.question, contexte: copierContexte(e.contexte), referenceId: e.referenceId, reperes: points, analyse: copierAnalyse(e.analyse), modele: e.modele, cout: e.cout });
    }
    return { v: 1, id: d.id, titre: d.titre, maj: d.maj, question: (d.question ?? '') as string, contexte: copierContexte(d.contexte), referenceId: d.referenceId, ...(reference ? { reference } : {}), reperes, echanges };
  } catch { return null; }
}

export function serialiserDossier(d: DossierTravail, inclureReference: boolean): string {
  const copie = { ...d, reference: inclureReference ? d.reference : undefined };
  const json = JSON.stringify(copie);
  const propre = lireDossier(json);
  if (!propre) throw new Error('Ce dossier dépasse les limites du format. Télécharge les conseils séparément.');
  return JSON.stringify(propre);
}
export async function empreinteReference(data: string): Promise<string> {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return [...new Uint8Array(octets)].map(n => n.toString(16).padStart(2, '0')).join('');
}

/** Trois échanges textuels récents, seulement si la référence est encore effectivement jointe. */
export function contexteRecent(d: DossierTravail): NonNullable<DemandeCoaching['historique']> {
  const referenceId = d.reference?.id ?? null;
  return d.echanges.filter(e => e.referenceId === referenceId).slice(-3).map(e => ({ referenceId, question: e.question.slice(0, 800), conseil: ["Contexte de cet échange : logiciel=" + e.contexte.logiciel + " ; cadence=" + e.contexte.ips + " images/s ; consigne=" + e.contexte.brief.slice(0, 500), e.analyse.objectif, ...e.analyse.etapes.slice(0, 4).map(x => `${x.action} : ${x.resultat}`), ...e.analyse.timing.slice(0, 3).map(t => `${t.debut}–${t.fin} : ${t.pose}`), ...e.analyse.limites.slice(0, 2)].join('\n').slice(0, 3000) }));
}

export function lireDossiers(stockage: Pick<Storage, 'getItem'>): DossierTravail[] {
  const texte = stockage.getItem(CLE_DOSSIERS); if (!texte) return [];
  if (texte.length > 3_500_000) throw new Error('La sauvegarde locale est trop volumineuse. Elle n’a pas été remplacée.');
  const brut: unknown = JSON.parse(texte);
  if (!Array.isArray(brut) || brut.length > MAX_DOSSIERS) throw new Error('La liste des dossiers est illisible. Elle n’a pas été remplacée.');
  const ids = new Set<string>();
  return brut.map(v => { const d = lireDossier(JSON.stringify(v)); if (!d || ids.has(d.id)) throw new Error('Un dossier local est illisible. La sauvegarde reste intacte.'); ids.add(d.id); return d; });
}
export function conserverDossier(stockage: Pick<Storage, 'getItem' | 'setItem'>, dossier: DossierTravail, inclureReference: boolean): DossierTravail[] {
  const precedent = lireDossiers(stockage);
  const propre = lireDossier(serialiserDossier(dossier, inclureReference))!;
  const suivant = [propre, ...precedent.filter(d => d.id !== propre.id)];
  if (suivant.length > MAX_DOSSIERS) throw new Error('Huit dossiers sont déjà conservés. Exporte ou retire un ancien dossier.');
  const json = JSON.stringify(suivant);
  if (json.length > 3_500_000) throw new Error('Le stockage de travail est plein. Télécharge le dossier JSON.');
  stockage.setItem(CLE_DOSSIERS, json); return suivant;
}
export function retirerDossier(stockage: Pick<Storage, 'getItem' | 'setItem'>, id: string): DossierTravail[] {
  const suivant = lireDossiers(stockage).filter(d => d.id !== id); stockage.setItem(CLE_DOSSIERS, JSON.stringify(suivant)); return suivant;
}
