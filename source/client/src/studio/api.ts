/**
 * Le contenu qui appartient à Joanna : textes, ambiance, mur d'œuvres, commissions, carnet.
 * Tout est gardé sur le serveur (chambre/api.php), à côté du site, et jamais écrasé
 * par une mise en ligne. Ce fichier ne contient que les types et les appels réseau.
 */
import { estDecor } from '../../../shared/decors';
import { palettePropre, type PalettePerso } from '../../../shared/palette-perso';
import { estTeinte, type TeinteNexus } from '../nexus';

export const PALETTES = [
  { id: 'nuit', nom: 'Nuit étoilée', mot: 'Le ciel d’origine', puces: ['#38bdf8', '#ff4d8d', '#f2d59b'] },
  { id: 'sakura', nom: 'Sakura', mot: 'Pétales & porcelaine', puces: ['#f48fb1', '#ec4899', '#fde1c8'] },
  { id: 'elfique', nom: 'Forêt elfique', mot: 'Mousse, or & lierre', puces: ['#34d399', '#f5b335', '#f3e5ab'] },
  { id: 'braise', nom: 'Braise', mot: 'Forge & lanternes', puces: ['#fb923c', '#ef4444', '#fcd34d'] },
  { id: 'aurore', nom: 'Aurore', mot: 'Lueurs boréales', puces: ['#2dd4bf', '#d946ef', '#d9f99d'] },
  { id: 'argent', nom: 'Lune d’argent', mot: 'Sobre & lunaire', puces: ['#b6c4e0', '#e2e8f0', '#f1f5f9'] },
] as const;
export type PaletteId = (typeof PALETTES)[number]['id'];
/** Une des six lumières, ou « perso » : la palette sur mesure (theme.perso). */
export type PaletteChoisie = PaletteId | 'perso';

export const CATEGORIES = [
  { id: 'dessin', nom: 'Dessins', signe: '✎' },
  { id: 'cosplay', nom: 'Cosplay', signe: '♛' },
  { id: 'animation', nom: 'Animation', signe: '▷' },
  { id: 'wip', nom: 'En cours', signe: '✂' },
  { id: 'medieval', nom: 'Médiéval', signe: '⚔' },
  { id: 'vie', nom: 'Vie d’artiste', signe: '☾' },
  { id: 'autre', nom: 'Autre', signe: '✦' },
] as const;
export type CatId = (typeof CATEGORIES)[number]['id'];
export const nomCategorie = (id: string) => CATEGORIES.find(c => c.id === id)?.nom ?? 'Autre';

export interface Liens { instagram: string; linkedin: string; email: string; reel: string; portfolio: string }
export interface Tarif { id: string; titre: string; prix: string; note: string }
export interface MurItem {
  id: string; type: 'image' | 'gif' | 'video'; fichier: string; mini: string; w: number; h: number;
  titre: string; cat: CatId; public: boolean; date: string;
}
export interface Contenu {
  v: 1; maj: string | null;
  site: { nom: string; accroche: string; bio: string; dispo: string; liens: Liens };
  theme: { palette: PaletteChoisie; mode: '' | 'dark' | 'light'; nexus: TeinteNexus; perso: PalettePerso | null; fond: string; photo: string };
  textes: Record<string, string>;
  commissions: { ouvert: boolean; intro: string; tarifs: Tarif[]; conditions: string; places: string };
  mur: MurItem[];
}
export interface Note { id: string; texte: string; fait: boolean; maj: string }
export interface Carnet { notes: Note[] }
export interface Idee { id: string; texte: string; source: 'voix' | 'clavier'; date: string; fait: boolean }
export interface CandidatureServeur { id: string; offre: string; to: string; titre: string; entreprise: string; t: number; etat: string; source: string }

export const CONTENU_DEFAUT: Contenu = {
  v: 1, maj: null,
  site: {
    nom: 'Kami', accroche: 'Animatrice 2D cut-out · artiste · cosplayeuse', bio: '', dispo: '',
    liens: { instagram: 'https://www.instagram.com/kamikami_art_cos/', linkedin: '', email: '', reel: '', portfolio: '' },
  },
  theme: { palette: 'nuit', mode: '', nexus: 'rouge', perso: null, fond: 'ciel', photo: '' },
  textes: {},
  commissions: { ouvert: false, intro: '', tarifs: [], conditions: '', places: '' },
  mur: [],
};

const chaine = (v: unknown, def = '') => (typeof v === 'string' ? v : def);

/** Rend le contenu reçu du serveur sûr à utiliser, même s'il est incomplet. */
export function normaliserContenu(brut: unknown): Contenu {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Record<string, any>;
  const s = (b.site && typeof b.site === 'object' ? b.site : {}) as Record<string, any>;
  const l = (s.liens && typeof s.liens === 'object' ? s.liens : {}) as Record<string, any>;
  const d = CONTENU_DEFAUT;
  const perso = palettePropre(b.theme?.perso);
  const palette: PaletteChoisie = PALETTES.some(p => p.id === b.theme?.palette) ? (b.theme.palette as PaletteId) : b.theme?.palette === 'perso' && perso ? 'perso' : 'nuit';
  const mode = b.theme?.mode === 'dark' || b.theme?.mode === 'light' ? b.theme.mode : '';
  const nexus: TeinteNexus = estTeinte(b.theme?.nexus) ? b.theme.nexus : 'rouge';
  const fond = estDecor(b.theme?.fond) ? b.theme.fond : 'ciel';
  const photo = typeof b.theme?.photo === 'string' && /^medias[\w-]*\/[\w-]+\.(webp|jpe?g|png)$/.test(b.theme.photo) ? b.theme.photo : '';
  const textes: Record<string, string> = {};
  if (b.textes && typeof b.textes === 'object' && !Array.isArray(b.textes)) {
    for (const [k, v] of Object.entries(b.textes)) if (typeof v === 'string') textes[k] = v;
  }
  const c = (b.commissions && typeof b.commissions === 'object' ? b.commissions : {}) as Record<string, any>;
  const mur: MurItem[] = (Array.isArray(b.mur) ? b.mur : [])
    .filter((m: any) => m && typeof m.id === 'string' && typeof m.fichier === 'string')
    .map((m: any): MurItem => ({
      id: m.id, type: m.type === 'video' || m.type === 'gif' ? m.type : 'image', fichier: m.fichier, mini: chaine(m.mini),
      w: Number(m.w) || 0, h: Number(m.h) || 0, titre: chaine(m.titre),
      cat: CATEGORIES.some(x => x.id === m.cat) ? m.cat : 'autre', public: m.public !== false, date: chaine(m.date),
    }));
  return {
    v: 1, maj: typeof b.maj === 'string' ? b.maj : null,
    site: {
      nom: chaine(s.nom, d.site.nom), accroche: chaine(s.accroche, d.site.accroche), bio: chaine(s.bio), dispo: chaine(s.dispo),
      liens: {
        instagram: chaine(l.instagram, d.site.liens.instagram), linkedin: chaine(l.linkedin), email: chaine(l.email),
        reel: chaine(l.reel), portfolio: chaine(l.portfolio),
      },
    },
    theme: { palette, mode, nexus, perso, fond, photo },
    textes,
    commissions: {
      ouvert: Boolean(c.ouvert), intro: chaine(c.intro), conditions: chaine(c.conditions), places: chaine(c.places),
      tarifs: (Array.isArray(c.tarifs) ? c.tarifs : []).filter((t: any) => t && typeof t.titre === 'string').map((t: any): Tarif => ({
        id: chaine(t.id, Math.random().toString(36).slice(2, 10)), titre: t.titre, prix: chaine(t.prix), note: chaine(t.note),
      })),
    },
    mur,
  };
}

// ─── Réseau ──────────────────────────────────────────────────────────────────
const racine = () => new URL('./chambre/', document.baseURI);
export const urlMedia = (rel: string) => (rel ? new URL(rel, racine()).toString() : '');

/** Même règle que normaliser_cle() côté serveur : la casse, les accents et les tirets ne comptent pas. */
export function normaliserCle(s: string): string {
  const t: Record<string, string> = { à: 'a', â: 'a', ä: 'a', ç: 'c', é: 'e', è: 'e', ê: 'e', ë: 'e', î: 'i', ï: 'i', ô: 'o', ö: 'o', ù: 'u', û: 'u', ü: 'u', ÿ: 'y', œ: 'oe', æ: 'ae' };
  return s.trim().toLowerCase().replace(/[àâäçéèêëîïôöùûüÿœæ]/g, c => t[c] ?? c).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export type Echec = { ok: false; err: string; attente?: number };
type Succes<T> = { ok: true } & T;

async function appeler<T extends object>(action: string, o: { cle?: string; corps?: unknown; form?: FormData; get?: boolean } = {}): Promise<Succes<T> | Echec> {
  const entetes: Record<string, string> = {};
  // En développement, on travaille dans un bac d'essai séparé : le vrai contenu n'est jamais touché.
  if (import.meta.env.DEV) entetes['X-Kami-Bac'] = 'test';
  if (o.cle) entetes['X-Kami-Cle'] = normaliserCle(o.cle);
  let body: BodyInit | undefined;
  if (o.form) body = o.form;
  else if (o.corps !== undefined) { entetes['Content-Type'] = 'application/json'; body = JSON.stringify(o.corps); }
  try {
    const r = await fetch(new URL(`api.php?a=${action}`, racine()).toString(), { method: o.get ? 'GET' : 'POST', headers: entetes, body, cache: 'no-store' });
    const texte = await r.text();
    try { return JSON.parse(texte); } catch { return { ok: false, err: 'indisponible' }; }
  } catch { return { ok: false, err: 'reseau' }; }
}

export const lireContenuPublic = () => appeler<{ contenu: unknown }>('contenu', { get: true });
export const ouvrirChambre = (cle: string) => appeler<{ contenu: unknown; carnet: unknown; idees: unknown; candidatures?: unknown }>('ouvrir', { cle });
export const sauverSite = (cle: string, patch: unknown) => appeler<{ contenu: unknown }>('sauver', { cle, corps: patch });
export const majMur = (cle: string, patch: unknown) => appeler<{ contenu: unknown }>('mur_maj', { cle, corps: patch });
export const supprimerOeuvre = (cle: string, id: string) => appeler<{ contenu: unknown }>('supprimer', { cle, corps: { id } });
export const sauverCarnet = (cle: string, notes: Note[]) => appeler<{ carnet: unknown }>('carnet_sauver', { cle, corps: { notes } });
export const changerCle = (cle: string, nouvelle: string) => appeler<object>('changer_cle', { cle, corps: { nouvelle } });

export const ajouterIdee = (cle: string, texte: string, source: Idee['source']) => appeler<{ idee: unknown; idees: unknown }>('idee_ajouter', { cle, corps: { texte, source } });
export const majIdee = (cle: string, id: string, patch: { fait?: boolean; supprimer?: boolean }) => appeler<{ idees: unknown }>('idee_maj', { cle, corps: { id, ...patch } });

// ─── Planète Kami : raisonnement avancé (la clé Anthropic reste sur le serveur) ──
export interface EtatPlanete {
  actif: boolean;
  /** Quatre derniers caractères de la clé : la clé elle-même n'est jamais renvoyée. */
  fin: string;
  modele: string;
  effort: 'low' | 'medium' | 'high';
  plafond: number;
  verifiee: boolean | null;
  maj: string;
  /** Identifiant d'espace de travail Anthropic (wrkspc_…), pour une clé sans espace. */
  espace: string;
  jour: { questions: number; cout: number };
  erreur: string;
}
/** Sans `corps` : lit l'état. Avec : pose ou remplace la clé, change l'effort, ou retire la clé. */
export async function reglagesPlanete(cle: string, corps?: { cle_api?: string; retirer?: boolean; effort?: EtatPlanete['effort']; espace?: string }): Promise<Succes<{ planete: EtatPlanete }> | Echec> {
  const entetes: Record<string, string> = { 'Content-Type': 'application/json', 'X-Kami-Cle': normaliserCle(cle) };
  if (import.meta.env.DEV) entetes['X-Kami-Bac'] = 'test';
  try {
    const r = await fetch(new URL(`planete/api.php?a=${corps ? 'regler' : 'reglages'}`, document.baseURI).toString(), { method: 'POST', headers: entetes, body: JSON.stringify(corps ?? {}), cache: 'no-store' });
    const texte = await r.text();
    try { return JSON.parse(texte); } catch { return { ok: false, err: 'indisponible' }; }
  } catch { return { ok: false, err: 'reseau' }; }
}

// ─── Assistante de la chambre : raisonnement avancé (même clé Anthropic, côté serveur) ──
export interface ReponseAssistante {
  sujet: 'modification' | 'evolution' | 'question' | 'idee' | 'tiroir' | 'autre';
  reponse: string;
  tiroir: string;
  idee: string;
  /** Pour une évolution du code : la consigne complète pour Claude Code (Joanna la lance elle-même). */
  evolution?: string;
  /** Ce que Kami vient de retenir (vide sinon), et si elle vient d'oublier un souvenir. */
  retenu?: string;
  oublie?: boolean;
  /** Une image à créer avec Higgsfield : la description (en anglais), que Joanna relit avant de lancer. */
  image?: string;
  /** Vérifiées par le serveur, puis de nouveau par nettoyerOperations() avant d'être montrées. */
  operations: unknown[];
  modele?: string;
}

/** Un appel à planete/api.php avec la clé de la chambre. */
async function appelerPlanete<T extends object>(action: string, cle: string, corps: unknown = {}, signal?: AbortSignal): Promise<Succes<T> | Echec> {
  const entetes: Record<string, string> = { 'Content-Type': 'application/json', 'X-Kami-Cle': normaliserCle(cle) };
  if (import.meta.env.DEV) entetes['X-Kami-Bac'] = 'test';
  try {
    const r = await fetch(new URL(`planete/api.php?a=${action}`, document.baseURI).toString(), { method: 'POST', headers: entetes, body: JSON.stringify(corps), cache: 'no-store', ...(signal ? { signal } : {}) });
    const texte = await r.text();
    try { return JSON.parse(texte); } catch { return { ok: false, err: 'indisponible' }; }
  } catch { return { ok: false, err: signal?.aborted ? 'delai' : 'reseau' }; }
}

// ─── La mémoire de Kami (privée, sur le serveur) ─────────────────────────────
export interface Souvenir { id: string; texte: string; date: string }
export const lireMemoire = (cle: string) => appelerPlanete<{ notes: Souvenir[] }>('memoire', cle);
export const oublierSouvenir = (cle: string, quoi: { id: string } | { tout: true }) => appelerPlanete<{ notes: Souvenir[] }>('oublier', cle, quoi);

// ─── Les évolutions du code (Claude Code sur GitHub) ─────────────────────────
export interface EtatGithub { actif: boolean; fin: string; verifie: boolean | null; message: string; maj: string; depot: string }
export type EtatEvolution = 'envoyee' | 'en_cours' | 'publiee' | 'echec' | 'sans_changement' | 'refusee' | 'annulation' | 'annulee' | 'perdue';
export interface Evolution {
  ref: string; titre: string; demande: string; etat: EtatEvolution; date: string; maj: string;
  resume: string; fichiers: string[]; commit: string; cout: number | null; lien: string; erreur: string;
}
export const EVOLUTION_FINIE: readonly EtatEvolution[] = ['publiee', 'echec', 'sans_changement', 'refusee', 'annulee', 'perdue'];
export const lireGithub = (cle: string) => appelerPlanete<{ github: EtatGithub }>('github', cle);
export const reglerGithub = (cle: string, corps: { jeton: string } | { retirer: true }) => appelerPlanete<{ github: EtatGithub }>('github_regler', cle, corps);
export const listerEvolutions = (cle: string) => appelerPlanete<{ github: EtatGithub; evolutions: Evolution[] }>('evolutions', cle);
export const lancerEvolution = (cle: string, demande: string, titre: string) => appelerPlanete<{ evolution: Evolution }>('evoluer', cle, { demande, titre });
export const annulerEvolution = (cle: string, ref: string) => appelerPlanete<{ evolution: Evolution }>('annuler_evolution', cle, { ref });

/** Services dont la veille garde une clé (Google Jobs passe par DataForSEO ou SerpApi, payants). */
export type ServiceVeille = 'francetravail' | 'adzuna' | 'careerjet' | 'jooble' | 'reed' | 'dataforseo' | 'serpapi' | 'theirstack';
/** Mes comptes emploi : alertes reçues sur alertes@kamicastle.art, clés des API officielles de la veille. */
export interface EtatComptes {
  api: Record<ServiceVeille, { nom: string; actif: boolean; fin: string; message: string; maj: string }>;
  confirmations: { date: string; de: string; sujet: string; code: string; lien: string }[];
  plateformes: Record<string, { nbEmails: number; dernierEmail: string }>;
  stock: number; maj: string;
  robot?: EtatRobot;
}
/** Le robot de l'ordinateur de Joanna : jeton créé ou non, et ce que chaque site a envoyé. */
export interface EtatRobot { jeton: boolean; fin: string; cree: string; sites: Record<string, { maj: string; annonces: number; arret: string }> }
export const creerJetonRobot = (cle: string) => appelerPlanete<{ jeton: string; comptes: EtatComptes }>('robot_jeton', cle, {});
export const retirerJetonRobot = (cle: string) => appelerPlanete<{ comptes: EtatComptes }>('robot_jeton', cle, { retirer: true });
export const lireComptes = (cle: string) => appelerPlanete<{ comptes: EtatComptes }>('comptes', cle);
export const reglerComptes = (cle: string, corps: { service: ServiceVeille; id: string; secret: string } | { service: ServiceVeille; retirer: true }) =>
  appelerPlanete<{ comptes: EtatComptes }>('comptes_regler', cle, corps);

/** Les images créées par Kami avec Higgsfield (Claude ne génère pas d'image). */
export interface EtatHiggs { actif: boolean; fin: string; modele: string; message: string; maj: string }
export interface ImageKami { ref: string; etat: 'en_cours' | 'prete' | 'echec'; description: string; format: string; fichier: string; erreur: string; date: string }
export const FORMATS_IMAGE = ['16:9', '21:9', '4:3', '1:1', '3:4', '9:16'] as const;
export const lireImages = (cle: string) => appelerPlanete<{ higgsfield: EtatHiggs; images: ImageKami[] }>('images', cle);
export const reglerHiggs = (cle: string, corps: { id: string; secret: string; modele: string } | { retirer: true }) => appelerPlanete<{ higgsfield: EtatHiggs }>('images_regler', cle, corps);
export const creerImage = (cle: string, description: string, format: string) => appelerPlanete<{ image: ImageKami }>('image_creer', cle, { description, format });
/** Une demande de Joanna sur son site : le serveur répond avec des changements proposés (rien n'est écrit). */
export async function demanderAssistante(cle: string, corps: unknown, signal?: AbortSignal): Promise<Succes<ReponseAssistante> | Echec> {
  const entetes: Record<string, string> = { 'Content-Type': 'application/json', 'X-Kami-Cle': normaliserCle(cle) };
  if (import.meta.env.DEV) entetes['X-Kami-Bac'] = 'test';
  try {
    const r = await fetch(new URL('planete/api.php?a=chambre', document.baseURI).toString(), { method: 'POST', headers: entetes, body: JSON.stringify(corps), cache: 'no-store', ...(signal ? { signal } : {}) });
    const texte = await r.text();
    try { return JSON.parse(texte); } catch { return { ok: false, err: 'indisponible' }; }
  } catch { return { ok: false, err: signal?.aborted ? 'delai' : 'reseau' }; }
}

export function normaliserIdees(brut: unknown): Idee[] {
  return (Array.isArray(brut) ? brut : [])
    .filter((i: any) => i && typeof i.texte === 'string' && typeof i.id === 'string')
    .map((i: any): Idee => ({ id: i.id, texte: i.texte, source: i.source === 'voix' ? 'voix' : 'clavier', date: chaine(i.date), fait: Boolean(i.fait) }));
}

export function normaliserCarnet(brut: unknown): Carnet {
  const notes = (brut && typeof brut === 'object' && Array.isArray((brut as any).notes) ? (brut as any).notes : []) as any[];
  return { notes: notes.filter(n => n && typeof n.texte === 'string').map(n => ({ id: chaine(n.id, Math.random().toString(36).slice(2, 10)), texte: n.texte, fait: Boolean(n.fait), maj: chaine(n.maj) })) };
}

export function normaliserCandidaturesServeur(brut: unknown): CandidatureServeur[] {
  return (Array.isArray(brut) ? brut : [])
    .filter((c: any) => c && typeof c.offre === 'string' && c.offre !== '' && typeof c.etat === 'string' && c.etat !== '')
    .map((c: any): CandidatureServeur => ({
      id: chaine(c.id),
      offre: c.offre,
      to: chaine(c.to),
      titre: chaine(c.titre),
      entreprise: chaine(c.entreprise),
      t: Number(c.t) || 0,
      etat: c.etat,
      source: chaine(c.source, 'journal'),
    }));
}

export interface MetaOeuvre { titre: string; cat: CatId; public: boolean }

/** Envoi d'un fichier avec progression (fetch ne sait pas la mesurer, XMLHttpRequest oui). */
export function televerser(cle: string, fichier: Blob, nom: string, meta: MetaOeuvre, extra: { mini?: Blob; w?: number; h?: number } = {}, progression?: (p: number) => void): Promise<Succes<{ item: MurItem; contenu: unknown }> | Echec> {
  return new Promise(resolve => {
    const form = new FormData();
    form.append('fichier', fichier, nom);
    if (extra.mini) form.append('mini', extra.mini, 'mini.jpg');
    form.append('titre', meta.titre);
    form.append('cat', meta.cat);
    form.append('public', meta.public ? '1' : '0');
    if (extra.w) form.append('w', String(extra.w));
    if (extra.h) form.append('h', String(extra.h));
    const xhr = new XMLHttpRequest();
    xhr.open('POST', new URL('api.php?a=televerser', racine()).toString());
    if (import.meta.env.DEV) xhr.setRequestHeader('X-Kami-Bac', 'test');
    xhr.setRequestHeader('X-Kami-Cle', normaliserCle(cle));
    xhr.upload.onprogress = e => { if (e.lengthComputable) progression?.(e.loaded / e.total); };
    xhr.onerror = () => resolve({ ok: false, err: 'reseau' });
    xhr.onload = () => { try { resolve(JSON.parse(xhr.responseText)); } catch { resolve({ ok: false, err: 'indisponible' }); } };
    xhr.send(form);
  });
}

// ─── Préparation des fichiers avant l'envoi ──────────────────────────────────
const blobDepuisCanvas = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>(res => c.toBlob(res, type, q));

/** Réduit une photo (≤ 2000 px), corrige son sens et retire les infos cachées (lieu, appareil…). */
export async function preparerImage(fichier: File): Promise<{ blob: Blob; nom: string }> {
  if (fichier.type === 'image/gif') return { blob: fichier, nom: fichier.name };
  try {
    const bmp = await createImageBitmap(fichier, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const webp = await blobDepuisCanvas(c, 'image/webp', 0.88);
    if (webp && webp.type === 'image/webp') return { blob: webp, nom: 'oeuvre.webp' };
    const jpg = await blobDepuisCanvas(c, 'image/jpeg', 0.9);
    if (jpg) return { blob: jpg, nom: 'oeuvre.jpg' };
  } catch { /* format que le navigateur ne lit pas : on laisse le serveur essayer */ }
  return { blob: fichier, nom: fichier.name };
}

/** Image d'aperçu + dimensions d'une vidéo (première image visible). */
export function apercuVideo(fichier: File): Promise<{ mini: Blob | null; w: number; h: number }> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(fichier);
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url;
    const fin = (r: { mini: Blob | null; w: number; h: number }) => { URL.revokeObjectURL(url); resolve(r); };
    const garde = window.setTimeout(() => fin({ mini: null, w: v.videoWidth || 0, h: v.videoHeight || 0 }), 6000);
    v.onerror = () => { clearTimeout(garde); fin({ mini: null, w: 0, h: 0 }); };
    v.onloadeddata = () => { v.currentTime = Math.min(0.4, (v.duration || 1) / 2); };
    v.onseeked = async () => {
      clearTimeout(garde);
      const k = Math.min(1, 900 / Math.max(v.videoWidth, v.videoHeight, 1));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k));
      c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
      fin({ mini: await blobDepuisCanvas(c, 'image/jpeg', 0.85), w: v.videoWidth, h: v.videoHeight });
    };
  });
}

// ─── Clé gardée sur l'appareil ───────────────────────────────────────────────
const CLE_SESSION = 'kami-chambre-cle';
export function cleMemorisee(): { cle: string; durable: boolean } | null {
  try {
    const d = localStorage.getItem(CLE_SESSION); if (d) return { cle: d, durable: true };
    const s = sessionStorage.getItem(CLE_SESSION); if (s) return { cle: s, durable: false };
  } catch { /* stockage indisponible */ }
  return null;
}
export function memoriserCle(cle: string, durable: boolean) {
  try { (durable ? localStorage : sessionStorage).setItem(CLE_SESSION, cle); (durable ? sessionStorage : localStorage).removeItem(CLE_SESSION); } catch { /* ignoré */ }
}
export function oublierCle() { try { localStorage.removeItem(CLE_SESSION); sessionStorage.removeItem(CLE_SESSION); } catch { /* ignoré */ } }

/** Lien sûr : uniquement http(s) ou mailto. */
export function lienSur(v: string): string { return /^(https?:\/\/|mailto:)/i.test(v) ? v : ''; }

/** Identifie une vidéo YouTube ou Vimeo à partir d'un lien, pour l'afficher sans rien charger tant qu'on n'a pas cliqué. */
export function lecteurDepuisLien(url: string): { fournisseur: 'youtube' | 'vimeo'; src: string } | null {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^www\./, '');
    if (h === 'youtu.be') return { fournisseur: 'youtube', src: `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}?autoplay=1&rel=0` };
    if (h.endsWith('youtube.com')) {
      const id = u.searchParams.get('v') ?? (u.pathname.startsWith('/embed/') || u.pathname.startsWith('/shorts/') ? u.pathname.split('/')[2] : '');
      if (id) return { fournisseur: 'youtube', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` };
    }
    if (h === 'vimeo.com') { const id = u.pathname.split('/').filter(Boolean)[0]; if (/^\d+$/.test(id ?? '')) return { fournisseur: 'vimeo', src: `https://player.vimeo.com/video/${id}?autoplay=1` }; }
  } catch { /* lien invalide */ }
  return null;
}
