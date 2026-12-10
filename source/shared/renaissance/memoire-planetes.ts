/**
 * Coffre de Mémoire Persistante, Contrôlable & Souveraine des Planètes Communicantes
 * (Opération Incarnation · Acte I — Planète Kami & Dark Kami).
 *
 * Garanties :
 * 1. Persistance locale durable (`localStorage` avec repli mémoire transparent si stockage bloqué ou privé).
 * 2. Isolation stricte : ne touche jamais aux offres, aux statuts de candidatures, ni aux clés/notes privées de la Chambre.
 * 3. Filtrage anti-secrets absolu : refuse tout jeton (`sk-`, `ghp_`, `github_pat_`), mot de passe, IBAN ou carte bancaire.
 * 4. Souveraineté de Joanna : chaque souvenir affiche sa provenance, peut être activé/désactivé pour enrichir les recherches,
 *    exporté en JSON, supprimé individuellement ou effacé intégralement en un geste (ou par commande vocale/écrite).
 */

import { normaliser } from '../../collector/scoring/normaliser';
import { VILLES } from '../../collector/scoring/vocabulaire';
import { comprendre, type Critere, type Demande } from '../dialogue-planete';
import { typo } from '../texte-fr';
import type { Contrat } from '../types';

export type PersonaPlanete = 'kami' | 'dark';

export type CategorieSouvenir =
  | 'ville'
  | 'contrat'
  | 'mode_travail'
  | 'specialite'
  | 'exclusion'
  | 'style_reponse'
  | 'actualite'
  | 'univers'
  | 'note';

export interface SouvenirPlanete {
  id: string;
  categorie: CategorieSouvenir;
  libelle: string;
  valeur: string;
  extraitSource: string;
  creeLe: string;
  parPersona: PersonaPlanete;
}

export interface EtatMemoirePlanetes {
  version: 1;
  autoEnrichir: boolean;
  souvenirs: SouvenirPlanete[];
  dernierOubliLe: string | null;
}

export interface BullePersistante {
  id: string;
  de: 'toi' | 'kami' | 'dark';
  texte: string;
  heure: string;
  avance?: boolean;
  exact?: boolean;
  annonces?: Array<{ id: string; raison?: string }>;
  offresIds?: string[];
  navigationCible?: string;
}

export const CLE_STOCKAGE_MEMOIRE = 'kami-incarnation-memoire-v1';
export const CLE_FIL_KAMI = 'kami-incarnation-fil-kami-v1';
export const CLE_FIL_DARK = 'kami-incarnation-fil-dark-v1';
const MAX_SOUVENIRS = 24;
const MAX_BULLES_PERSISTANTES = 60;

export const LIBELLE_CATEGORIE_SOUVENIR: Readonly<Record<CategorieSouvenir, string>> = {
  ville: 'Ville / région',
  contrat: 'Contrat préféré',
  mode_travail: 'Mode de travail',
  specialite: 'Spécialité / outil',
  exclusion: 'À écarter',
  style_reponse: 'Style de réponse',
  actualite: 'Moment marquant',
  univers: 'Univers aimé',
  note: 'Note confiée',
};

/** Mémoire tampon de secours si le navigateur bloque `localStorage` (navigation privée stricte). */
let memoireSecours: EtatMemoirePlanetes | null = null;
const filsSecours: Record<PersonaPlanete, BullePersistante[]> = { kami: [], dark: [] };

export function etatMemoireVide(): EtatMemoirePlanetes {
  return {
    version: 1,
    autoEnrichir: true,
    souvenirs: [],
    dernierOubliLe: null,
  };
}

/** Détecte et bloque toute chaîne ressemblant à un secret, mot de passe, jeton API ou donnée bancaire. */
export function contientDonneeSensible(texte: string): boolean {
  const brut = texte.trim();
  if (!brut) return false;
  return /(sk-ant-|sk-[A-Za-z0-9]{16,}|github_pat_|ghp_[A-Za-z0-9]{16,}|gho_[A-Za-z0-9]{16,}|Bearer\s+[A-Za-z0-9._-]{12,}|\b(?:mot\s+de\s+passe|password|secret|api[_ -]?key|jeton)\b|\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b|\b(?:\d[ -]*?){13,19}\b)/i.test(
    brut,
  );
}

function estCategorieValide(c: unknown): c is CategorieSouvenir {
  return (
    c === 'ville' ||
    c === 'contrat' ||
    c === 'mode_travail' ||
    c === 'specialite' ||
    c === 'exclusion' ||
    c === 'style_reponse' ||
    c === 'actualite' ||
    c === 'univers' ||
    c === 'note'
  );
}

function obtenirStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) return storage;
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis ? globalThis.localStorage ?? null : null;
  } catch {
    return null;
  }
}

export function lireMemoirePlanetes(storage?: Storage | null): EtatMemoirePlanetes {
  const st = obtenirStorage(storage);
  if (!st) return memoireSecours ? { ...memoireSecours, souvenirs: [...memoireSecours.souvenirs] } : etatMemoireVide();
  try {
    const brut = st.getItem(CLE_STOCKAGE_MEMOIRE);
    if (!brut) return etatMemoireVide();
    const j = JSON.parse(brut) as Partial<EtatMemoirePlanetes>;
    if (!j || j.version !== 1 || !Array.isArray(j.souvenirs)) return etatMemoireVide();
    const souvenirs: SouvenirPlanete[] = [];
    for (const s of j.souvenirs) {
      if (
        s &&
        typeof s === 'object' &&
        typeof s.id === 'string' &&
        estCategorieValide(s.categorie) &&
        typeof s.libelle === 'string' &&
        typeof s.valeur === 'string' &&
        !contientDonneeSensible(s.valeur) &&
        !contientDonneeSensible(s.libelle)
      ) {
        souvenirs.push({
          id: s.id.slice(0, 32),
          categorie: s.categorie,
          libelle: s.libelle.slice(0, 120),
          valeur: s.valeur.slice(0, 160),
          extraitSource: typeof s.extraitSource === 'string' ? s.extraitSource.slice(0, 180) : '',
          creeLe: typeof s.creeLe === 'string' ? s.creeLe.slice(0, 32) : new Date().toISOString(),
          parPersona: s.parPersona === 'dark' ? 'dark' : 'kami',
        });
      }
    }
    return {
      version: 1,
      autoEnrichir: j.autoEnrichir !== false,
      souvenirs: souvenirs.slice(-MAX_SOUVENIRS),
      dernierOubliLe: typeof j.dernierOubliLe === 'string' ? j.dernierOubliLe : null,
    };
  } catch {
    return memoireSecours ? { ...memoireSecours, souvenirs: [...memoireSecours.souvenirs] } : etatMemoireVide();
  }
}

export function ecrireMemoirePlanetes(etat: EtatMemoirePlanetes, storage?: Storage | null): boolean {
  const propre: EtatMemoirePlanetes = {
    version: 1,
    autoEnrichir: etat.autoEnrichir,
    souvenirs: etat.souvenirs
      .filter(s => !contientDonneeSensible(s.valeur) && !contientDonneeSensible(s.libelle))
      .slice(-MAX_SOUVENIRS),
    dernierOubliLe: etat.dernierOubliLe,
  };
  memoireSecours = propre;
  const st = obtenirStorage(storage);
  if (!st) return false;
  try {
    st.setItem(CLE_STOCKAGE_MEMOIRE, JSON.stringify(propre));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('kami:memoire-planetes-maj'));
    }
    return true;
  } catch {
    return false;
  }
}

function creerIdSouvenir(): string {
  return `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Ajoute ou met à jour un souvenir dans le coffre.
 * Pour les catégories singulières (`ville`, `contrat`, `mode_travail`, `style_reponse`), remplace l'ancienne valeur.
 * Pour les catégories cumulables (`specialite`, `exclusion`, `actualite`, `univers`, `note`), évite les doublons.
 */
export function enregistrerSouvenirPlanete(
  etat: EtatMemoirePlanetes,
  entree: {
    categorie: CategorieSouvenir;
    valeur: string;
    libelle?: string;
    extraitSource: string;
    parPersona: PersonaPlanete;
  },
  storage?: Storage | null,
): { etat: EtatMemoirePlanetes; souvenir: SouvenirPlanete | null; refuseSecret?: boolean } {
  if (
    contientDonneeSensible(entree.valeur) ||
    contientDonneeSensible(entree.extraitSource) ||
    (entree.libelle && contientDonneeSensible(entree.libelle))
  ) {
    return { etat, souvenir: null, refuseSecret: true };
  }
  const valeur = typo(entree.valeur.trim().slice(0, 150));
  if (valeur.length < 2) return { etat, souvenir: null };

  const libelle = typo((entree.libelle ?? `${LIBELLE_CATEGORIE_SOUVENIR[entree.categorie]} : ${valeur}`).slice(0, 120));
  const singulieres = new Set<CategorieSouvenir>(['ville', 'contrat', 'mode_travail', 'style_reponse']);
  const valNorm = normaliser(valeur);

  const filtres = etat.souvenirs.filter(s => {
    if (singulieres.has(entree.categorie) && s.categorie === entree.categorie) return false;
    if (s.categorie === entree.categorie && normaliser(s.valeur) === valNorm) return false;
    return true;
  });

  const souvenir: SouvenirPlanete = {
    id: creerIdSouvenir(),
    categorie: entree.categorie,
    libelle,
    valeur,
    extraitSource: typo(entree.extraitSource.trim().slice(0, 160)),
    creeLe: new Date().toISOString(),
    parPersona: entree.parPersona,
  };

  const suivant: EtatMemoirePlanetes = {
    ...etat,
    souvenirs: [...filtres, souvenir].slice(-MAX_SOUVENIRS),
  };
  ecrireMemoirePlanetes(suivant, storage);
  return { etat: suivant, souvenir };
}

export function supprimerSouvenirPlanete(
  etat: EtatMemoirePlanetes,
  cible: { id?: string; categorie?: CategorieSouvenir; tout?: boolean },
  storage?: Storage | null,
): { etat: EtatMemoirePlanetes; nbSupprimes: number } {
  const maintenant = new Date().toISOString();
  if (cible.tout) {
    const nb = etat.souvenirs.length;
    const suivant: EtatMemoirePlanetes = {
      ...etat,
      souvenirs: [],
      dernierOubliLe: maintenant,
    };
    ecrireMemoirePlanetes(suivant, storage);
    return { etat: suivant, nbSupprimes: nb };
  }
  const reste = etat.souvenirs.filter(s => {
    if (cible.id && s.id === cible.id) return false;
    if (cible.categorie && s.categorie === cible.categorie) return false;
    return true;
  });
  const nbSupprimes = etat.souvenirs.length - reste.length;
  const suivant: EtatMemoirePlanetes = {
    ...etat,
    souvenirs: reste,
    dernierOubliLe: nbSupprimes > 0 ? maintenant : etat.dernierOubliLe,
  };
  if (nbSupprimes > 0) ecrireMemoirePlanetes(suivant, storage);
  return { etat: suivant, nbSupprimes };
}

export function basculerAutoEnrichirMemoire(
  etat: EtatMemoirePlanetes,
  actif: boolean,
  storage?: Storage | null,
): EtatMemoirePlanetes {
  const suivant: EtatMemoirePlanetes = { ...etat, autoEnrichir: actif };
  ecrireMemoirePlanetes(suivant, storage);
  return suivant;
}

export function exporterMemoireJson(etat: EtatMemoirePlanetes): string {
  return JSON.stringify(
    {
      exporteLe: new Date().toISOString(),
      autoEnrichir: etat.autoEnrichir,
      souvenirs: etat.souvenirs.map(s => ({
        categorie: s.categorie,
        libelle: s.libelle,
        valeur: s.valeur,
        creeLe: s.creeLe,
        parPersona: s.parPersona,
      })),
    },
    null,
    2,
  );
}

// ─── Analyse en langage naturel des intentions mémorielles ──────────────────────────────────

export type CommandeMemoireDetectee =
  | {
      type: 'memoriser';
      entrees: Array<{ categorie: CategorieSouvenir; valeur: string; libelle?: string }>;
    }
  | { type: 'refus_secret' }
  | { type: 'consulter'; categorie?: CategorieSouvenir }
  | { type: 'oublier'; tout: boolean; categorie?: CategorieSouvenir };

const CONTRATS_RECONNUS: ReadonlyArray<{ motif: RegExp; valeur: Contrat | string }> = [
  { motif: /\bcdi\b/, valeur: 'CDI' },
  { motif: /\bcdd\b/, valeur: 'CDD' },
  { motif: /\b(cddu|intermitten\w*)\b/, valeur: 'Intermittent' },
  { motif: /\bfreelance\w*\b/, valeur: 'Freelance' },
  { motif: /\balternan\w*\b/, valeur: 'Alternance' },
  { motif: /\bstage\w*\b/, valeur: 'Stage' },
];

function extraireEntreesDepuisProposition(texteBrut: string): Array<{ categorie: CategorieSouvenir; valeur: string; libelle?: string }> {
  const n = normaliser(texteBrut);
  const entrees: Array<{ categorie: CategorieSouvenir; valeur: string; libelle?: string }> = [];

  // 1. Exclusions (« sans stage », « pas de 3D », « hors Paris »)
  if (/\b(sans|pas de|jamais de|evite\w*|hors)\s+(3d|stage\w*|alternance|freelance|paris)\b/.test(n)) {
    const m = n.match(/\b(?:sans|pas de|jamais de|evite\w*|hors)\s+(3d|stage\w*|alternance|freelance|paris)\b/);
    if (m?.[1]) {
      const brutEx = m[1].startsWith('stage') ? 'stage' : m[1] === '3d' ? '3D' : m[1] === 'paris' ? 'Paris' : m[1];
      entrees.push({
        categorie: 'exclusion',
        valeur: `sans ${brutEx}`,
        libelle: `À écarter : sans ${brutEx}`,
      });
    }
  }

  // 2. Ville reconnue (hors exclusion « pas à Paris »)
  for (const v of VILLES) {
    const vn = normaliser(v.ville);
    if (vn.length >= 3 && new RegExp(`\\b${vn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(n)) {
      if (!new RegExp(`\\b(?:pas|sans|hors)\\s+(?:a\\s+)?${vn}\\b`).test(n)) {
        entrees.push({ categorie: 'ville', valeur: v.ville, libelle: `Ville préférée : ${v.ville}` });
        break;
      }
    }
  }
  if (!entrees.some(e => e.categorie === 'ville')) {
    for (const [nom, rx] of [
      ['Belgique', /\bbelgique|bruxelles\b/],
      ['Suisse', /\bsuisse|geneve|lausanne\b/],
      ['Canada / Montréal', /\bcanada|montreal\b/],
      ['Île-de-France', /\bile de france|region parisienne\b/],
    ] as const) {
      if (rx.test(n)) {
        entrees.push({ categorie: 'ville', valeur: nom, libelle: `Région préférée : ${nom}` });
        break;
      }
    }
  }

  // 3. Mode de travail
  if (/\b(full remote|100\s*%\s*teletravail|teletravail complet|tout a distance)\b/.test(n)) {
    entrees.push({ categorie: 'mode_travail', valeur: 'Full remote', libelle: 'Mode : Full remote' });
  } else if (/\b(teletravail|remote|a distance|distanciel)\b/.test(n) && !/\b(pas de|sans)\s+teletravail\b/.test(n)) {
    entrees.push({ categorie: 'mode_travail', valeur: 'Télétravail', libelle: 'Mode : Télétravail' });
  } else if (/\bhybride\b/.test(n)) {
    entrees.push({ categorie: 'mode_travail', valeur: 'Hybride', libelle: 'Mode : Hybride' });
  } else if (/\b(sur place|presentiel|sur site)\b/.test(n)) {
    entrees.push({ categorie: 'mode_travail', valeur: 'Sur place', libelle: 'Mode : Sur place' });
  }

  // 4. Contrat (hors exclusion « sans stage »)
  for (const c of CONTRATS_RECONNUS) {
    if (c.motif.test(n)) {
      const estExclu = /\b(sans|pas de|jamais de)\s+(stage\w*|alternan\w*|freelance\w*|cdd|cdi)\b/.test(n);
      if (!estExclu || !String(c.valeur).toLowerCase().startsWith('stage')) {
        if (!(estExclu && n.includes(`sans ${normaliser(String(c.valeur))}`))) {
          entrees.push({ categorie: 'contrat', valeur: String(c.valeur), libelle: `Contrat : ${c.valeur}` });
          break;
        }
      }
    }
  }

  // 5. Spécialités / logiciels
  for (const [label, rx] of [
    ['Cut-out 2D', /\b(cut[- ]?out|marionnette\w*|pantin\w*)\b/],
    ['Layout / posing', /\b(layout|posing)\b/],
    ['Vidéo mapping', /\b(video\s*mapping|mapping|madmapper|resolume)\b/],
    ['Toon Boom Harmony', /\b(harmony|toon\s*boom)\b/],
    ['Storyboard', /\bstoryboard\b/],
    ['TVPaint / 2D tradi', /\btvpaint\b/],
  ] as const) {
    if (rx.test(n)) {
      entrees.push({ categorie: 'specialite', valeur: label, libelle: `Spécialité : ${label}` });
    }
  }

  // 6. Style de réponse
  if (/\b(reponses?\s+(?:courtes?|concises?|breves?)|sois\s+(?:court|concis|bref))\b/.test(n)) {
    entrees.push({ categorie: 'style_reponse', valeur: 'concis', libelle: 'Style : réponses concises' });
  } else if (/\b(reponses?\s+detaillees?|plus de details)\b/.test(n)) {
    entrees.push({ categorie: 'style_reponse', valeur: 'détaillé', libelle: 'Style : réponses détaillées' });
  }

  // 7. Univers créatifs / studios favoris
  for (const [label, rx] of [
    ['Univers fantasy & médiéval', /\b(fantasy|medieval|dragon\w*|chevalier\w*|magie)\b/],
    ['Animation jeunesse & poétique', /\b(jeunesse|ghibli|poetique|enfants)\b/],
    ['Ankama / Wakfu', /\b(ankama|wakfu)\b/],
    ['Fortiche / Arcane', /\b(fortiche|arcane)\b/],
    ['Sakuga & action 24 ips', /\b(sakuga|action|anime japonais)\b/],
  ] as const) {
    if (rx.test(n)) {
      entrees.push({ categorie: 'univers', valeur: label, libelle: `Univers aimé : ${label}` });
    }
  }

  // 8. Si aucune catégorie fermée n'a matché mais que Joanna a explicitement demandé de retenir une note sûre
  if (!entrees.length) {
    const noteNettoyee = texteBrut
      .replace(
        /^(?:s['’]?il te pla[iî]t\s*,?\s*)?(?:retiens|souviens[- ]toi|m[eé]morise|garde en m[eé]moire|rappelle[- ]toi|note|n['’]oublie pas)\s+(?:bien\s+)?(?:que\s+|qu['’])?/i,
        '',
      )
      .trim()
      .replace(/[.!]+$/, '');
    if (noteNettoyee.length >= 3 && noteNettoyee.length <= 140) {
      entrees.push({
        categorie: 'note',
        valeur: noteNettoyee,
        libelle: `Souvenir : ${noteNettoyee}`,
      });
    }
  }

  return entrees;
}

function categorieCibleeDansTexte(n: string): CategorieSouvenir | undefined {
  if (/\b(ville|lieu|region)\b/.test(n)) return 'ville';
  if (/\bcontrat\b/.test(n)) return 'contrat';
  if (/\b(teletravail|distance|mode de travail)\b/.test(n)) return 'mode_travail';
  if (/\b(specialite|logiciel|outil)\b/.test(n)) return 'specialite';
  if (/\b(exclusion|ecarte)\b/.test(n)) return 'exclusion';
  if (/\b(style|ton)\b/.test(n)) return 'style_reponse';
  if (/\b(entretien|actualite)\b/.test(n)) return 'actualite';
  if (/\b(univers|gout)\b/.test(n)) return 'univers';
  return undefined;
}

/**
 * Détecte si l'énoncé de Joanna est une commande explicite de mémorisation, de lecture des souvenirs ou d'oubli.
 */
export function detecterCommandeMemoire(texteBrut: string): CommandeMemoireDetectee | null {
  const t = texteBrut.trim();
  const n = normaliser(t);
  if (!n) return null;

  // 1. Oubli / Effacement (« oublie tout », « efface ta mémoire », « oublie ma ville », « supprime mes souvenirs »)
  if (
    /^(?:s il te plait\s+)?(?:oublie|efface|supprime|vide|reinitialise|purge)\s+(?:tout(?:e)?(?:\s+ta\s+memoire|\s+mon\s+carnet|\s+mes\s+souvenirs)?|ta\s+memoire|mes\s+souvenirs|mes\s+preferences|mon\s+carnet|ce\s+que\s+tu\s+sais|ma\s+ville|mon\s+contrat|mon\s+mode\s+de\s+travail|ma\s+specialite|mon\s+style|mes\s+exclusions|mon\s+entretien)\b/.test(
      n,
    ) ||
    /^(?:oublie tout|efface tout)$/.test(n)
  ) {
    const cat = categorieCibleeDansTexte(n);
    const tout = !cat || /\b(tout|toute|memoire|souvenirs|carnet|preferences)\b/.test(n);
    return { type: 'oublier', tout, ...(cat && !tout ? { categorie: cat } : {}) };
  }

  // 2. Consultation de la mémoire (« que sais-tu de moi ? », « tu sais quelle ville je préfère ? », « qu'as-tu retenu ? »)
  if (
    /\b(?:que sais[- ]tu (?:de|sur) moi|qu est[- ]ce que tu (?:sais|retiens|as retenu)|qu as[- ]tu retenu|tu te souviens de quoi|de quoi tu te souviens|te souviens[- ]tu de moi|montre[- ]moi (?:ta memoire|mes souvenirs|mon carnet|mes preferences)|rappelle[- ]moi (?:mes preferences|mes souvenirs|mon carnet)|quels? sont mes souvenirs|quelle (?:est )?(?:ma ville|ma specialite|mon contrat|mon univers) prefere\w*|quelle (?:ville|specialite) je prefere|tu (?:sais|connais|te souviens) (?:de )?(?:quelle ville je prefere|ma ville preferee|mes preferences|ce que j aime|ce que je prefere))\b/.test(
      n,
    )
  ) {
    return { type: 'consulter', categorie: categorieCibleeDansTexte(n) };
  }

  // 3. Mémorisation explicite (« souviens-toi que… », « retiens que… », « mémorise… », « note dans ta mémoire… »)
  if (
    /^(?:s il te plait\s+)?(?:retiens|souviens[- ]toi|memorise|garde en memoire|rappelle[- ]toi|n oublie pas)\b/.test(
      n,
    ) ||
    /^note\s+(?:bien\s+)?(?:que|dans\s+ta\s+memoire|dans\s+mon\s+carnet)\b/.test(n)
  ) {
    if (contientDonneeSensible(t)) return { type: 'refus_secret' };
    const entrees = extraireEntreesDepuisProposition(t);
    if (entrees.length > 0) return { type: 'memoriser', entrees };
  }

  return null;
}

/**
 * Enrichit une demande d'offres avec les préférences confirmées de Joanna :
 * - uniquement lorsque `etatMemoire.autoEnrichir` est actif (ou demande explicite « avec mes préférences »),
 * - et seulement sur les axes absents de la question courante (la parole immédiate de Joanna prime toujours !).
 */
export function enrichirDemandeAvecMemoire(
  demande: Demande,
  etatMemoire: EtatMemoirePlanetes | null | undefined,
  forceExplicite = false,
): { demande: Demande; utilises: SouvenirPlanete[]; styleConcis: boolean } {
  if (!etatMemoire || !etatMemoire.souvenirs.length) {
    return { demande, utilises: [], styleConcis: false };
  }
  const styleConcis = etatMemoire.souvenirs.some(
    s => s.categorie === 'style_reponse' && s.valeur === 'concis',
  );
  if (!forceExplicite && !etatMemoire.autoEnrichir) {
    return { demande, utilises: [], styleConcis };
  }
  if (demande.tout) {
    return { demande, utilises: [], styleConcis };
  }

  const criteres: Critere[] = [...demande.criteres];
  const utilises: SouvenirPlanete[] = [];

  for (const s of etatMemoire.souvenirs) {
    if (s.categorie === 'ville' && !criteres.some(c => c.type === 'lieu')) {
      const c = comprendre(s.valeur).criteres.find(x => x.type === 'lieu' && !x.negatif);
      if (c) {
        criteres.push(c);
        utilises.push(s);
      }
    } else if (s.categorie === 'contrat' && !criteres.some(c => c.type === 'contrat')) {
      const c = comprendre(s.valeur).criteres.find(x => x.type === 'contrat' && !x.negatif);
      if (c) {
        criteres.push(c);
        utilises.push(s);
      }
    } else if (s.categorie === 'mode_travail' && !criteres.some(c => c.type === 'distance')) {
      const c = comprendre(s.valeur).criteres.find(x => x.type === 'distance' && !x.negatif);
      if (c) {
        criteres.push(c);
        utilises.push(s);
      }
    } else if (s.categorie === 'exclusion') {
      const parsed = comprendre(s.valeur).criteres.filter(x => x.negatif);
      for (const c of parsed) {
        if (!criteres.some(existing => existing.cle === c.cle)) {
          criteres.push(c);
          if (!utilises.includes(s)) utilises.push(s);
        }
      }
    } else if (
      forceExplicite &&
      s.categorie === 'specialite' &&
      !criteres.some(c => c.type === 'specialite' || c.type === 'logiciel' || c.type === 'metier')
    ) {
      const c = comprendre(s.valeur).criteres.find(x => !x.negatif);
      if (c) {
        criteres.push(c);
        utilises.push(s);
      }
    }
  }

  return {
    demande: utilises.length ? { ...demande, criteres } : demande,
    utilises,
    styleConcis,
  };
}

// ─── Persistance des fils de discussion multi-sessions ──────────────────────────────────────

export function lireFilPlanetePersistant(persona: PersonaPlanete, storage?: Storage | null): BullePersistante[] {
  const cle = persona === 'dark' ? CLE_FIL_DARK : CLE_FIL_KAMI;
  const st = obtenirStorage(storage);
  if (!st) return [...filsSecours[persona]];
  try {
    const brut = st.getItem(cle);
    if (!brut) return [];
    const j: unknown = JSON.parse(brut);
    if (!Array.isArray(j)) return [];
    return j
      .filter(
        (b): b is BullePersistante =>
          Boolean(b) &&
          typeof b === 'object' &&
          typeof b.id === 'string' &&
          typeof b.texte === 'string' &&
          (b.de === 'toi' || b.de === 'kami' || b.de === 'dark'),
      )
      .slice(-MAX_BULLES_PERSISTANTES);
  } catch {
    return [...filsSecours[persona]];
  }
}

export function ecrireFilPlanetePersistant(
  persona: PersonaPlanete,
  bulles: readonly BullePersistante[],
  storage?: Storage | null,
): void {
  const coupe = bulles.slice(-MAX_BULLES_PERSISTANTES);
  filsSecours[persona] = [...coupe];
  const cle = persona === 'dark' ? CLE_FIL_DARK : CLE_FIL_KAMI;
  const st = obtenirStorage(storage);
  if (!st) return;
  try {
    if (coupe.length > 0) st.setItem(cle, JSON.stringify(coupe));
    else st.removeItem(cle);
  } catch {
    /* mémoire seule */
  }
}

export function viderFilPlanetePersistant(persona: PersonaPlanete, storage?: Storage | null): void {
  filsSecours[persona] = [];
  const cle = persona === 'dark' ? CLE_FIL_DARK : CLE_FIL_KAMI;
  const st = obtenirStorage(storage);
  if (!st) return;
  try {
    st.removeItem(cle);
  } catch {
    /* mémoire seule */
  }
}
