import { ecrireFrequence } from './frequence-nexus';

/**
 * Le Nexus du site : un seul état partagé par toutes les pages (le site, le studio) et tous les onglets ouverts.
 * Il est allumé ou éteint, avec une intensité visuelle indépendante de la simulation du plasma.
 * Allumer le Nexus depuis l'hologramme allume le vrai : le fond plein écran, le portail, les couleurs de nuit, partout.
 * Sa teinte (rouge par défaut, ou le bleu d'origine) est un réglage du site, choisi dans la chambre ;
 * chaque visiteur peut la changer pour lui depuis l'hologramme (gardée dans son navigateur).
 */
export const CLE_NEXUS = 'kami-nexus-v1';
export const CLE_FUSION = 'kami-nexus-fusion-v1';
const EVENEMENT = 'kami-nexus';
export const FUSION_DEFAUT = 87;

/** API historique des couleurs. Aucune charge physique n'est conservée ici. */
export function intensite(f: number): number {
  return Number.isFinite(f) ? Math.min(100, Math.max(0, f)) : FUSION_DEFAUT;
}

export function nomFusion(f: number): string {
  return intensite(f) === 0 ? 'Repos' : intensite(f) >= 60 ? 'Vif' : 'Doux';
}

export function lireNexus(): boolean {
  try { return localStorage.getItem(CLE_NEXUS) === 'true'; } catch { return false; }
}

export function lireFusion(): number {
  try {
    const brut = localStorage.getItem(CLE_FUSION);
    const n = brut === null ? NaN : Number(brut);
    return intensite(n);
  } catch { return FUSION_DEFAUT; }
}

/** Le fond plein écran (NexusCanvas) et les effets CSS lisent ces valeurs. */
export function appliquerFusion(f: number): void {
  const d = document.documentElement;
  d.style.setProperty('--nexus-fusion', String(Math.round(intensite(f))));
}

export function ecrireNexus(actif: boolean): void {
  try { localStorage.setItem(CLE_NEXUS, actif ? 'true' : 'false'); } catch { /* Nexus en mémoire */ }
  window.dispatchEvent(new CustomEvent(EVENEMENT));
}

export function ecrireFusion(f: number, garder = true): void {
  const sain = intensite(f);
  appliquerFusion(sain);
  if (garder) {
    try { localStorage.setItem(CLE_FUSION, String(Math.round(sain))); } catch { /* intensité en mémoire */ }
    window.dispatchEvent(new CustomEvent(EVENEMENT));
  }
}

/** Ramène le décor à son intensité minimale. */
export function reinitialiserFusionZero(): void {
  ecrireFrequence(0n);
  ecrireFusion(0, true);
}

// ─── Teinte du Nexus ─────────────────────────────────────────────────────────
export type TeinteNexus = 'rouge' | 'bleu';
export const TEINTE_DEFAUT: TeinteNexus = 'rouge';
export const TEINTES_NEXUS: readonly { id: TeinteNexus; nom: string; mot: string; puces: readonly string[] }[] = [
  { id: 'rouge', nom: 'Nexus rouge', mot: 'Braise et cœur en fusion', puces: ['#ff2e4d', '#ff9548', '#ffd2d6'] },
  { id: 'bleu', nom: 'Nexus bleu', mot: 'Le bleu électrique d’origine', puces: ['#4585ff', '#00ffe1', '#a0c0ff'] },
];
export const estTeinte = (v: unknown): v is TeinteNexus => v === 'rouge' || v === 'bleu';

export function appliquerTeinte(t: TeinteNexus): void {
  document.documentElement.dataset.nexusTeinte = t;
}

export const CLE_TEINTE_VISITEUR = 'kami-nexus-teinte-v1';
const EVENEMENT_TEINTE = 'kami-nexus-teinte';

export function teinteAffichee(visiteur: unknown, reglage: TeinteNexus): TeinteNexus {
  return estTeinte(visiteur) ? visiteur : reglage;
}

export function teinteSuivante(t: TeinteNexus): TeinteNexus {
  return t === 'rouge' ? 'bleu' : 'rouge';
}

export function lireTeinteVisiteur(): TeinteNexus | null {
  try {
    const t = localStorage.getItem(CLE_TEINTE_VISITEUR);
    return estTeinte(t) ? t : null;
  } catch { return null; }
}

export function ecrireTeinteVisiteur(t: TeinteNexus): void {
  try { localStorage.setItem(CLE_TEINTE_VISITEUR, t); } catch { /* choix en mémoire pour cette page */ }
  appliquerTeinte(t);
  window.dispatchEvent(new CustomEvent<TeinteNexus>(EVENEMENT_TEINTE, { detail: t }));
}

export function ecouterTeinteVisiteur(rappel: (t: TeinteNexus | null) => void): () => void {
  const stockage = (e: StorageEvent) => { if (e.key === CLE_TEINTE_VISITEUR || e.key === null) rappel(lireTeinteVisiteur()); };
  const local = (e: Event) => { const t = (e as CustomEvent<unknown>).detail; rappel(estTeinte(t) ? t : lireTeinteVisiteur()); };
  window.addEventListener('storage', stockage);
  window.addEventListener(EVENEMENT_TEINTE, local);
  return () => { window.removeEventListener('storage', stockage); window.removeEventListener(EVENEMENT_TEINTE, local); };
}

export function teinteMemorisee(): TeinteNexus {
  try {
    const t = (JSON.parse(localStorage.getItem('kami-contenu-v1') ?? '{}') as { theme?: { nexus?: unknown } }).theme?.nexus;
    return estTeinte(t) ? t : TEINTE_DEFAUT;
  } catch { return TEINTE_DEFAUT; }
}

export interface EncresNexus {
  a: number; b: number;
  milieu: number;
  derive: number;
  coeur: string; tete: string; secondaire: string; ligne: string;
  fond: (chaos: number) => [string, string, string];
  parasite: (chaos: number) => string;
  holo: string; holoFond: [string, string, string]; holoLueur: string; holoRayons: [number, number]; holoAnneau: number;
  holoCoeur: (chaos: number) => string; holoChaud: (chaos: number) => string; holoParasite: (chaos: number) => string;
}

export const ENCRES: Record<TeinteNexus, EncresNexus> = {
  bleu: {
    a: 224, b: 185, milieu: 200, derive: 1,
    coeur: '180,210,255', tete: '200,235,255', secondaire: '0,255,220', ligne: '#4585ff',
    fond: c => [`${Math.round(2 + c * 8)},${Math.round(6 + c * 4)},32`, '1,4,16', '0,1,8'],
    parasite: c => `${Math.floor(c * 90)},${Math.floor(200 * (1 - c))},255`,
    holo: '0,255,225', holoFond: ['4,38,52', '2,14,24', '1,4,10'], holoLueur: '14,165,233', holoRayons: [188, 174], holoAnneau: 182,
    holoCoeur: c => `${Math.floor(224 + c * 31)},${Math.floor(255 * (1 - c * 0.85))},${Math.floor(255 * (1 - c * 0.2))}`,
    holoChaud: c => `${Math.floor(200 + c * 55)},${Math.floor(50 * (1 - c))},${Math.floor(255 * (0.4 + c * 0.6))}`,
    holoParasite: c => `${c > 0.6 ? Math.floor(Math.random() * 256) : 0},${c > 0.6 ? Math.floor(Math.random() * 256) : Math.floor(255 * (1 - c))},${Math.floor(180 + c * 75)}`,
  },
  rouge: {
    a: 352, b: 18, milieu: 5, derive: 0.3,
    coeur: '255,214,206', tete: '255,226,220', secondaire: '255,138,60', ligne: '#ff2e4d',
    fond: c => [`${Math.round(34 + c * 16)},${Math.round(3 + c * 6)},8`, '14,1,4', '6,0,2'],
    parasite: c => `255,${Math.floor(60 + 150 * c)},${Math.floor(50 * (1 - c))}`,
    holo: '255,90,110', holoFond: ['56,6,16', '24,2,7', '10,1,3'], holoLueur: '233,40,70', holoRayons: [356, 12], holoAnneau: 352,
    holoCoeur: c => `255,${Math.floor(226 - c * 70)},${Math.floor(214 - c * 150)}`,
    holoChaud: c => `255,${Math.floor(110 + c * 110)},${Math.floor(40 + c * 30)}`,
    holoParasite: c => `${Math.floor(180 + c * 75)},${c > 0.6 ? Math.floor(Math.random() * 200) : Math.floor(90 * (1 - c))},${c > 0.6 ? Math.floor(Math.random() * 120) : 40}`,
  },
};

export function encresNexus(): EncresNexus {
  return ENCRES[document.documentElement.dataset.nexusTeinte === 'bleu' ? 'bleu' : 'rouge'];
}

export function ecouterNexus(rappel: () => void): () => void {
  const stockage = (e: StorageEvent) => { if (e.key === CLE_NEXUS || e.key === CLE_FUSION) rappel(); };
  window.addEventListener('storage', stockage);
  window.addEventListener(EVENEMENT, rappel);
  return () => { window.removeEventListener('storage', stockage); window.removeEventListener(EVENEMENT, rappel); };
}
