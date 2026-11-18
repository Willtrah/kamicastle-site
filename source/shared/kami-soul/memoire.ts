import { z } from 'zod';

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const instant = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const faitSchema = z.union([
  z.object({ categorie: z.literal('preference'), cle: z.literal('style-dialogue'), valeur: z.enum(['concis', 'detaille']) }).strict(),
  z.object({ categorie: z.literal('professionnel'), cle: z.literal('ville-recherche'), valeur: z.string().trim().min(1).max(80).regex(/^[\p{L}\p{M} '\u2019.-]+$/u) }).strict(),
  z.object({ categorie: z.literal('professionnel'), cle: z.literal('contrat-recherche'), valeur: z.enum(['CDI', 'CDD', 'CDDU', 'Freelance', 'Stage', 'Alternance']) }).strict(),
  z.object({ categorie: z.literal('relation'), cle: z.literal('fiche-consultee'), valeur: id }).strict(),
]);
export type FaitMemoireKami = z.infer<typeof faitSchema>;

const messageSchema = z.object({ type: z.literal('message'), id, profil: id, auteur: z.enum(['utilisateur', 'kami']), texte: z.string().max(5000), observeLe: instant }).strict();
const evenementSchema = z.object({ type: z.literal('fiche-ouverte'), id, profil: id, offreId: id, resultat: z.enum(['reussi', 'echoue']), observeLe: instant }).strict();
const confirmationSchema = z.object({ type: z.literal('confirmation'), id, profil: id, sourceId: id, fait: faitSchema, confirmeLe: instant }).strict();
const choixSchema = z.object({ type: z.literal('choix'), id, profil: id, fait: faitSchema, observeLe: instant }).strict();
const preuveSchema = z.union([messageSchema, evenementSchema, confirmationSchema, choixSchema]);
/** Fournies par le registre de la conversation ou de l'interface, jamais par la réponse du modèle. */
export type PreuveMemoireKami = z.infer<typeof preuveSchema>;

const sourceSchema = z.union([
  z.object({ type: z.literal('choix'), id, observeLe: instant }).strict(),
  z.object({ type: z.literal('message'), id, extrait: z.string().min(1).max(160), observeLe: instant }).strict(),
  z.object({ type: z.literal('fiche-ouverte'), id, offreId: id, observeLe: instant }).strict(),
]);
const souvenirSchema = z.object({
  id, fait: faitSchema, source: sourceSchema,
  consentement: z.object({ id, confirmeLe: instant }).strict(),
  creeLe: instant, expireLe: instant,
}).strict();
export type SouvenirKami = z.infer<typeof souvenirSchema>;
const documentSchema = z.object({
  version: z.literal(1), personnage: id, profil: id,
  revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER - 1),
  oublieAvant: instant,
  souvenirs: z.array(souvenirSchema).max(100),
}).strict();
export type DocumentMemoireKami = z.infer<typeof documentSchema>;
const demandeSchema = z.object({ fait: faitSchema, sourceId: id, confirmationId: id, extrait: z.string().min(1).max(160).optional(), remplaceId: id.optional() }).strict();
export type DemandeMemoireKami = z.infer<typeof demandeSchema>;

const JOUR = 86400000;
export const CONSERVATION_KAMI = Object.freeze({ preference: 180 * JOUR, professionnel: 90 * JOUR, relation: 30 * JOUR });
const MAX_CARACTERES = 128000;
type CodeErreur = 'donnees-invalides' | 'source-invalide' | 'consentement-absent' | 'conflit' | 'limite' | 'stockage-indisponible';
export type ResultatMemoireKami<T> = { ok: true; valeur: T; portee: 'session' | 'appareil' } | { ok: false; erreur: CodeErreur };
class Refus extends Error { constructor(readonly code: CodeErreur) { super(code); } }
const refuser = (code: CodeErreur): never => { throw new Refus(code); };
const cleFait = (f: FaitMemoireKami) => `${f.categorie}:${f.cle}${f.categorie === 'relation' ? ':' + f.valeur : ''}`;

/** L'adaptateur garantit une lecture/modification/écriture exclusive pour ce profil. */
export interface StockageMemoireKami {
  portee: 'session' | 'appareil';
  transaction<T>(profil: string, operation: (texte: string | null) => { texte: string; valeur: T }): Promise<T>;
}

export function creerDepotMemoireKami(options: {
  profil: string; personnage?: string; stockage: StockageMemoireKami;
  preuve: (id: string) => PreuveMemoireKami | undefined;
  maintenant?: () => number;
}) {
  const { profil, stockage, personnage = 'planete-kami' } = options;
  // La clé historique de la planète reste lisible. Le séparateur est interdit aux identifiants.
  const espace = personnage === 'planete-kami' ? profil : personnage + ':' + profil;
  const maintenant = options.maintenant ?? Date.now;
  function decoder(texte: string | null, date: number): DocumentMemoireKami {
    if (!id.safeParse(profil).success || !instant.safeParse(date).success) return refuser('donnees-invalides');
    if (texte === null) return { version: 1, personnage, profil, revision: 0, oublieAvant: 0, souvenirs: [] };
    if (texte.length > MAX_CARACTERES) return refuser('donnees-invalides');
    let brut: unknown;
    try { brut = JSON.parse(texte); } catch { return refuser('donnees-invalides'); }
    const lu = documentSchema.safeParse(brut);
    if (!lu.success || lu.data.profil !== profil || lu.data.personnage !== personnage || lu.data.oublieAvant > date) return refuser('donnees-invalides');
    const d = lu.data;
    const ids = new Set<string>(), cles = new Set<string>();
    for (const s of d.souvenirs) {
      const cle = cleFait(s.fait);
      if (ids.has(s.id) || cles.has(cle) || s.id !== s.consentement.id || s.source.observeLe > s.consentement.confirmeLe
        || s.consentement.confirmeLe > s.creeLe || s.creeLe > date || s.expireLe <= s.creeLe
        || s.expireLe - s.creeLe > CONSERVATION_KAMI[s.fait.categorie]
        || (s.fait.categorie === 'relation'
          ? s.source.type !== 'fiche-ouverte' || s.source.offreId !== s.fait.valeur
          : s.source.type === 'fiche-ouverte')) return refuser('donnees-invalides');
      ids.add(s.id); cles.add(cle);
    }
    return d;
  }
  async function operation<T>(agir: (d: DocumentMemoireKami, date: number) => T): Promise<ResultatMemoireKami<T>> {
    try {
      // Valider le profil avant de laisser l'adaptateur construire une clé de stockage.
      if (!id.safeParse(profil).success || !id.safeParse(personnage).success) return refuser('donnees-invalides');
      const valeur = await stockage.transaction(espace, texte => {
        const date = maintenant();
        const d = decoder(texte, date);
        const valeur = agir(d, date);
        const nouveau = JSON.stringify(d);
        if (nouveau.length > MAX_CARACTERES) return refuser('limite');
        return { texte: nouveau, valeur };
      });
      return { ok: true, valeur, portee: stockage.portee };
    } catch (e) { return { ok: false, erreur: e instanceof Refus ? e.code : 'stockage-indisponible' }; }
  }
  function revision(d: DocumentMemoireKami, attendue: number) {
    if (!Number.isSafeInteger(attendue) || d.revision !== attendue) refuser('conflit');
  }
  function purger(d: DocumentMemoireKami, date: number) {
    const actuels = d.souvenirs.filter(s => s.expireLe > date);
    if (actuels.length !== d.souvenirs.length) { d.souvenirs = actuels; d.revision++; }
  }
  function lirePreuve(identifiant: string) {
    const p = preuveSchema.safeParse(options.preuve(identifiant));
    return p.success && p.data.id === identifiant && p.data.profil === profil ? p.data : undefined;
  }
  return {
    /** Les expirés sont retirés physiquement au prochain accès ; aucune tâche en arrière-plan. */
    lire: () => operation((d, date) => { purger(d, date); return d; }),
    confirmer: (entree: DemandeMemoireKami, revisionAttendue: number) => operation((d, date) => {
      revision(d, revisionAttendue);
      const validation = demandeSchema.safeParse(entree);
      if (!validation.success) return refuser('donnees-invalides');
      const demande = validation.data;
      const preuve = lirePreuve(demande.sourceId);
      if (!preuve || preuve.type === 'confirmation' || preuve.observeLe > date) return refuser('source-invalide');
      let source: SouvenirKami['source'];
      if (demande.fait.categorie === 'relation') {
        if (preuve.type !== 'fiche-ouverte' || preuve.resultat !== 'reussi' || preuve.offreId !== demande.fait.valeur) return refuser('source-invalide');
        source = { type: preuve.type, id: preuve.id, offreId: preuve.offreId, observeLe: preuve.observeLe };
      } else if (preuve.type === 'choix') {
        if (JSON.stringify(preuve.fait) !== JSON.stringify(demande.fait)) return refuser('source-invalide');
        source = { type: 'choix', id: preuve.id, observeLe: preuve.observeLe };
      } else {
        if (preuve.type !== 'message' || preuve.auteur !== 'utilisateur' || !demande.extrait?.trim() || !preuve.texte.includes(demande.extrait)) return refuser('source-invalide');
        source = { type: preuve.type, id: preuve.id, extrait: demande.extrait, observeLe: preuve.observeLe };
      }
      const confirmation = lirePreuve(demande.confirmationId);
      if (!confirmation || confirmation.type !== 'confirmation' || confirmation.sourceId !== source.id
        || JSON.stringify(confirmation.fait) !== JSON.stringify(demande.fait)
        || confirmation.confirmeLe <= d.oublieAvant || date - confirmation.confirmeLe > 5 * 60000
        || confirmation.confirmeLe < source.observeLe || confirmation.confirmeLe > date) return refuser('consentement-absent');
      purger(d, date);
      const deja = d.souvenirs.find(s => cleFait(s.fait) === cleFait(demande.fait));
      if ((deja && demande.remplaceId !== deja.id) || (demande.remplaceId && demande.remplaceId !== deja?.id)
        || d.souvenirs.some(s => s.id === confirmation.id)) return refuser('conflit');
      if (!deja && d.souvenirs.length >= 100) return refuser('limite');
      // La correction retire l'ancienne valeur et sa source, sans copie cachée.
      d.souvenirs = d.souvenirs.filter(s => s.id !== demande.remplaceId);
      d.souvenirs.push({ id: confirmation.id, fait: demande.fait, source,
        consentement: { id: confirmation.id, confirmeLe: confirmation.confirmeLe },
        creeLe: date, expireLe: date + CONSERVATION_KAMI[demande.fait.categorie] });
      d.revision++;
      return d;
    }),
    oublier: (identifiant: string, revisionAttendue: number) => operation((d, date) => {
      revision(d, revisionAttendue); purger(d, date);
      if (d.souvenirs.some(s => s.id === identifiant)) {
        d.souvenirs = d.souvenirs.filter(s => s.id !== identifiant); d.revision++; d.oublieAvant = date;
      }
      return d;
    }),
    toutOublier: (revisionAttendue: number) => operation((d, date) => {
      revision(d, revisionAttendue); d.souvenirs = []; d.revision++; d.oublieAvant = date;
      // La révision vide empêche un ancien onglet de réécrire après l'oubli.
      return d;
    }),
    exporter: () => operation((d, date) => { purger(d, date); return JSON.stringify({ portee: stockage.portee, ...d }, null, 2); }),
  };
}

/** Adaptateur explicite pour recette : sa portée reste « session », même après un succès. */
export function creerStockageSessionKami(): StockageMemoireKami {
  const textes = new Map<string, string>();
  return { portee: 'session', async transaction(profil, operation) {
    const r = operation(textes.get(profil) ?? null); textes.set(profil, r.texte); return r.valeur;
  } };
}

/** Contrat séparé pour un futur catalogue éditorial, jamais promu en souvenir personnel. */
export interface SouvenirUniversKami {
  id: string; categorie: 'univers'; texte: string;
  source: { cheminDepot: string; revisionGit: string };
}
export const UNIVERS_KAMI: readonly SouvenirUniversKami[] = Object.freeze([]);
