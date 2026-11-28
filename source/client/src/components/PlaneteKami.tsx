import { Component, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { LIBELLE_CONTRAT, type OffreAnalysee, type Specialite } from '../../../shared/types';
import { emotionRecherche, chercher, comprendre, lexiqueOffres, reponse, typo, type Demande, type Recherche } from '../../../shared/dialogue-planete';
import { profil } from '../../../shared/profil-joanna';
import { isStudioSoundEnabled, playPlaneteBulleSound } from '../utils/sound';
import { arreterVoixKami } from '../utils/voix-kami';
import { normaliserRythmeKami, ouvertureBoucheKami, visageParoleKami, type EmotionKami } from '../../../shared/parole-kami';
import { jouerTourLocal, DIALOGUE_PLANETE } from '../../../shared/kami-soul/tour-local';
import { emotionContexteKami, estEmotionKami } from '../../../shared/kami-soul/personnalite';
import { appliquerCarnet, intentionCarnet, libelleFait } from '../../../shared/kami-soul/dialogue-carnet';
import { CarnetKami, type OubliCarnet } from './memoire/CarnetKami';
import { choisirProfilOnglet, lireProfilOnglet, useCarnetKami, type ProfilCarnet } from './memoire/useCarnetKami';
import { PortraitPlanete } from './PortraitPlanete';
import { useParoleKami } from './voix/useParoleKami';
import { commentairesEnSession, commenterAvance, compacter, demanderAvance, modeAvanceDisponible, resumeProfil, type Echange } from './planete-avancee';
import { comprendreChambre } from '../../../shared/assistant-chambre';
import { useStudio } from '../studio/Studio';
import { commenter } from '../../../shared/commentaires-planete';
import { casseTitre } from '../../../shared/texte-fr';
import './planete-kami.css';
import { IconeEnvoyer, IconeVoix, MicroIrise, SceneEcoute, styleVoix, useEnergieVoix } from './voix/VoixIrisee';
import { dprScene, enDefilement, pasScene } from '../utils/sobriete';

/**
 * Planète Kami — la scène du mode Nexus.
 * Une petite planète kawaii (yeux brillants, joues roses, nœud) et, autour d'elle, un manège d'îles-nuages.
 * Chaque île porte une vraie offre : maisonnette et cerisier (cut-out 2D), tour (layout), dôme à projecteurs
 * (vidéo mapping), maison-champignon (autre). Les offres nouvelles ont un ballon en cœur.
 * Le manège est sans fin : une île qui passe derrière la planète revient avec l'offre suivante.
 * Glisser fait tourner ; toucher une île l'amène devant ; toucher celle de devant ouvre la fiche.
 * Dessin 2D façon papier découpé (« kami », c'est aussi le papier).
 *
 * On lui parle : son moteur local comprend les fautes, les thèmes (« chevalier » → fantasy, histoire) et les
 * petites phrases. Quand une clé Anthropic est réglée sur le serveur, elle passe en raisonnement avancé (Claude)
 * et garde le moteur local en repli.
 */

const TAU = Math.PI * 2;
const propre = (t: string) => t.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '');
const mod = (a: number, n: number) => ((a % n) + n) % n;
const TOITS = ['#ff8cc6', '#b9a4ff', '#8fd3ff', '#ffb38a', '#7fe0c4'] as const;
const ENCRE = '#2b1d52';
const MAX_ILES_ANNEAU = 10;
/** Voiles de nuages sur la planète : hauteur, longueur, épaisseur, vitesse (en rayons/s), opacité, départ. */
const VOILES: Array<[number, number, number, number, number, number]> = [[-0.5, 0.34, 0.06, 0.055, 0.2, 0.3], [0.36, 0.42, 0.07, 0.04, 0.16, 1.6], [0.66, 0.3, 0.05, 0.07, 0.14, 2.3], [-0.78, 0.22, 0.04, 0.05, 0.12, 1.1]];
type Batisse = 'maisonnette' | 'tour' | 'dome' | 'champignon';

interface Ile { o: OffreAnalysee; neuve: boolean; type: Batisse; toit: string; graine: number; nom: string }
interface Props { onEscale?: (el: HTMLDivElement | null) => void; offres: OffreAnalysee[]; depuisVisite: string | null }
type Humeur = 'pense' | 'contente' | 'desolee' | 'neutre';
interface Api { aller: (delta: number) => void; ouvrir: () => void; recentrer: () => void; humeur: (h: Humeur) => void; tournee: (active: boolean) => void }

function hachage(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967295;
}
const hachageEntier = (s: string) => Math.floor(hachage(s) * 997);
const batisse = (s: Specialite | null | undefined): Batisse =>
  s === 'cut_out_2d' ? 'maisonnette' : s === 'layout_posing' ? 'tour' : s === 'video_mapping' ? 'dome' : 'champignon';

function estNeuve(o: OffreAnalysee, depuis: string | null): boolean {
  return depuis ? o.dateCollecte > depuis : Date.now() - new Date(o.dateCollecte).getTime() < 2 * 86400000;
}

// ─── Petits dessins (unités locales : l'île mesure 1 de large) ────────────────────────────────

const BOSSES: Array<[number, number, number]> = [[-0.3, 0.03, 0.17], [-0.11, -0.05, 0.21], [0.12, -0.04, 0.2], [0.31, 0.04, 0.15], [0, 0.09, 0.2], [-0.2, 0.11, 0.14], [0.2, 0.11, 0.14]];
function nuage(g: CanvasRenderingContext2D, dx: number, dy: number) {
  g.beginPath();
  for (const [x, y, r] of BOSSES) { g.moveTo(x + dx + r, y + dy); g.arc(x + dx, y + dy, r, 0, TAU); }
}
function rect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | [number, number, number, number]) {
  const [a, b, c, d] = typeof r === 'number' ? [r, r, r, r] : r;
  g.beginPath();
  g.moveTo(x + a, y); g.lineTo(x + w - b, y); g.arcTo(x + w, y, x + w, y + b, b);
  g.lineTo(x + w, y + h - c); g.arcTo(x + w, y + h, x + w - c, y + h, c);
  g.lineTo(x + d, y + h); g.arcTo(x, y + h, x, y + h - d, d);
  g.lineTo(x, y + a); g.arcTo(x, y, x + a, y, a); g.closePath();
}
function rond(g: CanvasRenderingContext2D, x: number, y: number, r: number, couleur: string) {
  g.fillStyle = couleur; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
/** Étoile à cinq branches (le ballon des offres nouvelles). */
function etoile(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.5 : r;
    if (i) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
}
function etincelle(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath();
  g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.closePath();
}
/** Assombrit (k < 0) ou éclaircit (k > 0) une couleur #rrggbb. */
function nuance(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Une île-nuage avec son bâtiment. (x, y) : centre du nuage ; s : largeur en pixels. */
function dessinerIle(g: CanvasRenderingContext2D, x: number, y: number, s: number, I: Ile, t: number, avant: number, survol: number, alpha: number) {
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y - survol * 0.07 * s);
  g.scale(s, s);
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (avant > 0.02) {
    const gl = g.createRadialGradient(0, -0.25, 0, 0, -0.25, 0.8);
    gl.addColorStop(0, `rgba(255,214,240,${0.55 * avant})`);
    gl.addColorStop(1, 'rgba(255,214,240,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(0, -0.25, 0.8, 0, TAU); g.fill();
  }
  // Nuage (ombre de papier décalée, puis le nuage).
  g.fillStyle = 'rgba(18,8,52,0.3)'; nuage(g, 0.035, 0.05); g.fill();
  const cg = g.createLinearGradient(0, -0.28, 0, 0.3);
  cg.addColorStop(0, '#ffffff'); cg.addColorStop(1, '#d8cbff');
  nuage(g, 0, 0); g.strokeStyle = 'rgba(150,118,230,0.55)'; g.lineWidth = 0.03; g.stroke();
  g.fillStyle = cg; g.fill();
  // Pelouse et fleurs.
  g.fillStyle = '#8fe3bf'; g.beginPath(); g.ellipse(0, -0.17, 0.3, 0.075, 0, 0, TAU); g.fill();
  g.fillStyle = '#c3f7df'; g.beginPath(); g.ellipse(-0.05, -0.195, 0.2, 0.035, 0, 0, TAU); g.fill();
  const fleurs: Array<[number, number, string]> = [[-0.24, -0.15, '#ff9cc9'], [0.22, -0.16, '#ffffff'], [0.26, -0.13, '#ffd36e'], [-0.18, -0.12, '#ffffff']];
  for (const [fx, fy, fc] of fleurs) rond(g, fx, fy, 0.018, fc);

  const toit = I.toit, toitSombre = nuance(toit, -0.22), fenetre = avant > 0.5 ? '#fff3b8' : '#ffd98a';
  const creme = '#fff7ec', trait = 'rgba(110,70,160,0.4)';
  let sommet = -0.6;
  if (I.type === 'maisonnette') {
    // Cerisier.
    g.strokeStyle = '#9b6a58'; g.lineWidth = 0.026;
    g.beginPath(); g.moveTo(-0.25, -0.19); g.lineTo(-0.25, -0.33); g.moveTo(-0.25, -0.28); g.lineTo(-0.2, -0.33); g.stroke();
    for (const [bx, by, br] of [[-0.29, -0.38, 0.065], [-0.21, -0.4, 0.07], [-0.25, -0.46, 0.06]] as const) rond(g, bx, by, br, '#ffb7d8');
    for (const [bx, by, br] of [[-0.3, -0.4, 0.025], [-0.22, -0.43, 0.028], [-0.26, -0.48, 0.022]] as const) rond(g, bx, by, br, '#ffe0ef');
    rect(g, -0.13, -0.42, 0.26, 0.23, 0.025); g.fillStyle = creme; g.fill(); g.strokeStyle = trait; g.lineWidth = 0.01; g.stroke();
    g.beginPath(); g.moveTo(-0.19, -0.4); g.lineTo(0, -0.6); g.lineTo(0.19, -0.4); g.closePath();
    g.fillStyle = toit; g.fill(); g.strokeStyle = toit; g.lineWidth = 0.03; g.stroke();
    g.beginPath(); g.moveTo(0, -0.6); g.lineTo(0.19, -0.4); g.lineTo(0, -0.4); g.closePath(); g.fillStyle = toitSombre; g.globalAlpha = alpha * 0.35; g.fill(); g.globalAlpha = alpha;
    rond(g, -0.055, -0.33, 0.042, fenetre); g.strokeStyle = trait; g.lineWidth = 0.01; g.stroke();
    rect(g, 0.03, -0.31, 0.065, 0.12, [0.032, 0.032, 0, 0]); g.fillStyle = toitSombre; g.fill();
    sommet = -0.6;
  } else if (I.type === 'tour') {
    rect(g, -0.085, -0.56, 0.17, 0.37, 0.02); g.fillStyle = creme; g.fill(); g.strokeStyle = trait; g.lineWidth = 0.01; g.stroke();
    for (const bx of [-0.085, -0.03, 0.025]) { rect(g, bx, -0.6, 0.06, 0.05, 0.012); g.fillStyle = creme; g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(-0.11, -0.585); g.lineTo(0, -0.8); g.lineTo(0.11, -0.585); g.closePath();
    g.fillStyle = toit; g.fill(); g.strokeStyle = toit; g.lineWidth = 0.025; g.stroke();
    rect(g, -0.026, -0.49, 0.052, 0.085, [0.026, 0.026, 0, 0]); g.fillStyle = fenetre; g.fill();
    rect(g, -0.042, -0.3, 0.084, 0.11, [0.042, 0.042, 0, 0]); g.fillStyle = toitSombre; g.fill();
    sommet = -0.8;
  } else if (I.type === 'dome') {
    // Deux projecteurs qui balaient le ciel (le vidéo mapping).
    const balaye = Math.sin(t * 0.9 + I.graine * TAU) * 0.12;
    for (const sx of [-1, 1]) {
      const fx = sx * 0.04, hx = sx * 0.3 + balaye;
      const fl = g.createLinearGradient(fx, -0.4, hx, -0.95);
      fl.addColorStop(0, nuance(toit, 0.2)); fl.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalAlpha = alpha * 0.55; g.fillStyle = fl;
      g.beginPath(); g.moveTo(fx - 0.02, -0.4); g.lineTo(hx - 0.1, -0.95); g.lineTo(hx + 0.1, -0.95); g.lineTo(fx + 0.02, -0.4); g.closePath(); g.fill();
    }
    g.globalAlpha = alpha;
    const dg = g.createLinearGradient(0, -0.42, 0, -0.2);
    dg.addColorStop(0, '#ffffff'); dg.addColorStop(1, '#e4dcff');
    g.beginPath(); g.ellipse(0, -0.2, 0.2, 0.22, 0, Math.PI, TAU); g.closePath(); g.fillStyle = dg; g.fill(); g.strokeStyle = trait; g.lineWidth = 0.01; g.stroke();
    g.beginPath(); g.ellipse(0, -0.2, 0.2, 0.22, 0, Math.PI * 1.08, Math.PI * 1.92); g.strokeStyle = toit; g.lineWidth = 0.035; g.stroke();
    rond(g, 0, -0.415, 0.04, toit);
    rond(g, 0.105, -0.27, 0.026, fenetre);
    rect(g, -0.04, -0.3, 0.08, 0.1, [0.04, 0.04, 0, 0]); g.fillStyle = toitSombre; g.fill();
    sommet = -0.45;
  } else {
    rect(g, -0.075, -0.37, 0.15, 0.18, 0.03); g.fillStyle = creme; g.fill(); g.strokeStyle = trait; g.lineWidth = 0.01; g.stroke();
    g.beginPath(); g.ellipse(0, -0.35, 0.21, 0.16, 0, Math.PI, TAU); g.quadraticCurveTo(0, -0.31, -0.21, -0.35); g.closePath();
    g.fillStyle = toit; g.fill(); g.strokeStyle = toitSombre; g.lineWidth = 0.012; g.stroke();
    for (const [bx, by, br] of [[-0.11, -0.42, 0.032], [0.04, -0.46, 0.036], [0.13, -0.39, 0.024]] as const) rond(g, bx, by, br, '#ffffff');
    rect(g, -0.03, -0.29, 0.06, 0.1, [0.03, 0.03, 0, 0]); g.fillStyle = '#c48a6a'; g.fill();
    rond(g, 0.045, -0.33, 0.018, fenetre);
    sommet = -0.51;
  }
  // Fanion sur le toit.
  g.strokeStyle = '#7d6aa8'; g.lineWidth = 0.012;
  g.beginPath(); g.moveTo(0, sommet); g.lineTo(0, sommet - 0.13); g.stroke();
  const vent = Math.sin(t * 3 + I.graine * 9) * 0.012;
  g.beginPath(); g.moveTo(0, sommet - 0.13); g.lineTo(0.12, sommet - 0.105 + vent); g.lineTo(0, sommet - 0.075); g.closePath();
  g.fillStyle = I.neuve ? '#ff5fa2' : '#ffd36e'; g.fill();
  // Offre nouvelle : un ballon en étoile rose.
  if (I.neuve) {
    const bx = 0.27, by = sommet + 0.02 + Math.sin(t * 1.6 + I.graine * 7) * 0.025;
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.008;
    g.beginPath(); g.moveTo(bx, by + 0.07); g.quadraticCurveTo(bx - 0.06, by + 0.16, 0.12, -0.36); g.stroke();
    const hg = g.createLinearGradient(bx, by - 0.08, bx, by + 0.07);
    hg.addColorStop(0, '#ffa6d2'); hg.addColorStop(1, '#ff4f97');
    etoile(g, bx, by, 0.085); g.fillStyle = hg; g.fill(); g.strokeStyle = '#ff6aab'; g.lineWidth = 0.03; g.stroke();
    rond(g, bx - 0.022, by - 0.02, 0.014, 'rgba(255,255,255,0.9)');
  }
  g.restore();
}

/**
 * L'étiquette du studio, sous le nuage (taille de texte en pixels, jamais sous 9 px).
 * Elle est nette ou absente, jamais à moitié transparente : un nom pâli sur la pluie de lumière ne se lit plus.
 */
const opaciteNom =(visibilite: number): number => (visibilite >= 0.5 ? 1 : 0);
function mesurerNom(g: CanvasRenderingContext2D, s: number, I: Ile, largeurMax: number, cache: Map<string, string>) {
  const taille = Math.max(9, Math.min(13, s * 0.15));
  g.font = `700 ${taille}px "Space Grotesk", system-ui, sans-serif`;
  const cle = `${I.nom}|${taille}|${Math.round(largeurMax)}`;
  let texte = cache.get(cle);
  if (texte === undefined) {
    texte = I.nom;
    const max = largeurMax - taille;
    if (g.measureText(texte).width > max) {
      while (texte.length > 2 && g.measureText(`${texte}…`).width > max) texte = texte.slice(0, -1);
      texte = `${texte.trimEnd()}…`;
    }
    cache.set(cle, texte);
  }
  return { texte, taille, w: g.measureText(texte).width + taille, h: taille * 1.55 };
}
function dessinerNom(g: CanvasRenderingContext2D, x: number, y: number, s: number, I: Ile, visibilite: number, largeurMax: number, cache: Map<string, string>) {
  if (!opaciteNom(visibilite)) return;
  g.save();
  g.globalAlpha = 1;
  const { texte, w, h } = mesurerNom(g, s, I, largeurMax, cache);
  const yy = y + s * 0.27;
  rect(g, x - w / 2, yy, w, h, h / 2);
  g.fillStyle = '#ffffff'; g.fill();
  g.lineWidth = 1.5; g.strokeStyle = I.neuve ? 'rgba(255,95,162,0.9)' : 'rgba(185,164,255,0.8)'; g.stroke();
  g.fillStyle = ENCRE; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(texte, x, yy + h / 2 + 0.5);
  g.restore();
}

/** Le corps de la planète (halo, dégradé, bandes, cratères, reflet, nœud), préparé une fois par taille. */
function dessinerCorps(R: number, dpr: number): HTMLCanvasElement {
  const taille = Math.ceil(R * 3);
  const c = document.createElement('canvas');
  c.width = Math.ceil(taille * dpr); c.height = Math.ceil(taille * dpr);
  const g = c.getContext('2d');
  if (!g) return c;
  g.scale(dpr, dpr);
  const cx = taille / 2, cy = taille / 2;
  const halo = g.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.48);
  halo.addColorStop(0, 'rgba(255,150,210,0.42)'); halo.addColorStop(0.45, 'rgba(185,150,255,0.16)'); halo.addColorStop(1, 'rgba(185,150,255,0)');
  g.fillStyle = halo; g.fillRect(0, 0, taille, taille);
  g.save();
  g.shadowColor = 'rgba(12,6,40,0.55)'; g.shadowBlur = R * 0.09; g.shadowOffsetX = R * 0.02; g.shadowOffsetY = R * 0.05;
  const base = g.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.04, cx - R * 0.1, cy - R * 0.1, R * 1.25);
  base.addColorStop(0, '#fff5fb'); base.addColorStop(0.3, '#ffcfe7'); base.addColorStop(0.64, '#f5a8d6'); base.addColorStop(1, '#a88cf0');
  g.fillStyle = base; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  g.restore();
  g.save();
  g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
  const bande = (y0: number, amp: number, ep: number, couleur: string) => {
    g.beginPath();
    for (let i = 0; i <= 40; i++) { const x = cx - R + (i / 40) * 2 * R; const y = cy + y0 * R + Math.sin((i / 40) * TAU * 1.2 + y0 * 9) * amp * R; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    for (let i = 40; i >= 0; i--) { const x = cx - R + (i / 40) * 2 * R; const y = cy + (y0 + ep) * R + Math.sin((i / 40) * TAU * 1.2 + y0 * 9 + 0.6) * amp * R; g.lineTo(x, y); }
    g.closePath(); g.fillStyle = couleur; g.fill();
  };
  bande(-0.66, 0.05, 0.09, 'rgba(255,255,255,0.17)');
  bande(0.42, 0.06, 0.13, 'rgba(150,110,240,0.15)');
  bande(0.66, 0.04, 0.08, 'rgba(255,255,255,0.1)');
  for (const [x, y, r] of [[-0.66, -0.3, 0.075], [0.7, 0.32, 0.06], [-0.34, 0.66, 0.05], [0.56, -0.5, 0.045], [-0.7, 0.3, 0.035]] as const) {
    const gr = g.createRadialGradient(cx + x * R - r * R * 0.3, cy + y * R - r * R * 0.3, 0, cx + x * R, cy + y * R, r * R);
    gr.addColorStop(0, 'rgba(255,255,255,0.4)'); gr.addColorStop(0.6, 'rgba(200,150,240,0.25)'); gr.addColorStop(1, 'rgba(200,150,240,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx + x * R, cy + y * R, r * R, 0, TAU); g.fill();
  }
  const ombre = g.createLinearGradient(cx - R * 0.6, cy - R * 0.6, cx + R, cy + R);
  ombre.addColorStop(0.45, 'rgba(90,60,180,0)'); ombre.addColorStop(1, 'rgba(90,60,180,0.4)');
  g.fillStyle = ombre; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  g.lineWidth = R * 0.07; g.strokeStyle = 'rgba(140,180,255,0.38)';
  g.beginPath(); g.arc(cx, cy, R * 0.98, -0.95, 0.95); g.stroke();
  g.restore();
  g.lineWidth = Math.max(1, R * 0.018); g.strokeStyle = 'rgba(120,70,190,0.5)';
  g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  // Reflet brillant.
  g.save(); g.translate(cx - R * 0.42, cy - R * 0.52); g.rotate(-0.6); g.scale(1, 0.5);
  const brille = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.32);
  brille.addColorStop(0, 'rgba(255,255,255,0.75)'); brille.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = brille; g.beginPath(); g.arc(0, 0, R * 0.32, 0, TAU); g.fill();
  g.restore();
  // Petites étincelles posées sur la planète.
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y, r] of [[-0.55, -0.62, 0.05], [0.18, -0.78, 0.035], [-0.8, 0.05, 0.03]] as const) { etincelle(g, cx + x * R, cy + y * R, r * R); g.fill(); }
  // Le nœud.
  g.save(); g.translate(cx + R * 0.6, cy - R * 0.76); g.rotate(0.45);
  const s = R * 0.4;
  const boucle = (sx: number) => {
    g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(sx * s * 0.16, -s * 0.36, sx * s * 0.58, -s * 0.4, sx * s * 0.52, 0);
    g.bezierCurveTo(sx * s * 0.58, s * 0.4, sx * s * 0.16, s * 0.36, 0, 0); g.closePath();
  };
  g.fillStyle = 'rgba(40,10,60,0.25)';
  g.save(); g.translate(s * 0.04, s * 0.06); boucle(-1); g.fill(); boucle(1); g.fill(); g.restore();
  const ng = g.createLinearGradient(0, -s * 0.4, 0, s * 0.4);
  ng.addColorStop(0, '#ffb8d9'); ng.addColorStop(1, '#ff6aab');
  for (const sx of [-1, 1]) {
    g.beginPath(); g.moveTo(0, s * 0.05); g.lineTo(sx * s * 0.2, s * 0.52); g.lineTo(sx * s * 0.08, s * 0.44); g.lineTo(sx * s * 0.02, s * 0.52); g.closePath();
    g.fillStyle = '#ff7fb8'; g.fill();
    boucle(sx); g.fillStyle = ng; g.fill(); g.strokeStyle = 'rgba(200,60,130,0.5)'; g.lineWidth = Math.max(1, s * 0.03); g.stroke();
    g.beginPath(); g.moveTo(sx * s * 0.12, -s * 0.12); g.quadraticCurveTo(sx * s * 0.32, -s * 0.2, sx * s * 0.42, -s * 0.04);
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = Math.max(1, s * 0.035); g.stroke();
  }
  g.beginPath(); g.ellipse(0, 0, s * 0.12, s * 0.14, 0, 0, TAU); g.fillStyle = '#ff5fa2'; g.fill();
  g.restore();
  return c;
}

/** Le visage : yeux brillants qui suivent, clignements, joie (yeux ^ ^), réflexion, inquiétude, sommeil s'il n'y a aucune offre. */
function dessinerVisage(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, rx: number, ry: number, cligne: number, joie: number, dort: boolean, pense = false, souci = 0, bouche = 0, rougeur = 0, yeux = 1, sourcil = 0) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sx of [-1, 1]) {
    const ex = cx + sx * 0.31 * R + rx * 0.035 * R, ey = cy - 0.13 * R + ry * 0.03 * R;
    if (souci > 0.3 && !dort) {
      // Sourcils inquiets : le bout intérieur remonte.
      g.strokeStyle = ENCRE; g.lineWidth = 0.022 * R;
      g.beginPath(); g.moveTo(ex - sx * 0.05 * R, ey - 0.225 * R); g.lineTo(ex + sx * 0.075 * R, ey - 0.18 * R); g.stroke();
    }
    if (!dort && souci <= 0.3 && Math.abs(sourcil) > 0.1) {
      const hauteur = ey - (0.18 + 0.075 * sourcil * (sx < 0 ? 1 : 0.7)) * R;
      g.strokeStyle = ENCRE; g.lineWidth = 0.018 * R;
      g.beginPath(); g.moveTo(ex - 0.061 * R, hauteur);
      g.quadraticCurveTo(ex, hauteur - 0.03 * R, ex + 0.061 * R, hauteur); g.stroke();
    }
    if (dort || (joie > 0.5 && souci <= 0.3 && !pense)) {
      g.strokeStyle = ENCRE; g.lineWidth = 0.034 * R;
      g.beginPath();
      if (dort) g.arc(ex, ey - 0.03 * R, 0.075 * R, 0.15 * Math.PI, 0.85 * Math.PI);
      else g.arc(ex, ey + 0.05 * R, 0.08 * R, 1.15 * Math.PI, 1.85 * Math.PI);
      g.stroke();
      continue;
    }
    const hy = 0.135 * R * yeux * Math.max(0.08, 1 - cligne);
    const ir = g.createRadialGradient(ex, ey + 0.06 * R, 0.01 * R, ex, ey, 0.15 * R);
    ir.addColorStop(0, '#8a6be0'); ir.addColorStop(0.55, '#3e2a7c'); ir.addColorStop(1, '#22163f');
    g.fillStyle = ir; g.beginPath(); g.ellipse(ex, ey, 0.1 * R, hy, 0, 0, TAU); g.fill();
    if (cligne < 0.5) {
      const k = hy / (0.135 * R);
      rond(g, ex - 0.036 * R, ey - 0.05 * R * k, 0.038 * R, '#ffffff');
      rond(g, ex + 0.036 * R, ey + 0.046 * R * k, 0.018 * R, 'rgba(255,255,255,0.9)');
      g.strokeStyle = ENCRE; g.lineWidth = 0.018 * R;
      const lx = ex + sx * 0.083 * R, ly = ey - hy * 0.62;
      g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + sx * 0.05 * R, ly - 0.045 * R); g.stroke();
      g.beginPath(); g.moveTo(lx - sx * 0.022 * R, ly - 0.035 * R); g.lineTo(lx + sx * 0.012 * R, ly - 0.085 * R); g.stroke();
    }
  }
  for (const sx of [-1, 1]) {
    const bx = cx + sx * 0.52 * R, by = cy + 0.03 * R;
    const b = g.createRadialGradient(bx, by, 0, bx, by, 0.16 * R);
    b.addColorStop(0, `rgba(255,105,168,${Math.min(1, 0.55 + 0.3 * joie + rougeur)})`); b.addColorStop(1, 'rgba(255,105,168,0)');
    g.fillStyle = b; g.beginPath(); g.ellipse(bx, by, 0.16 * R, 0.1 * R, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.012 * R;
    for (const d of [-0.05, 0, 0.05]) { g.beginPath(); g.moveTo(bx + d * R - 0.012 * R, by + 0.02 * R); g.lineTo(bx + d * R + 0.012 * R, by - 0.02 * R); g.stroke(); }
  }
  const mx = cx + rx * 0.015 * R, my = cy + 0.03 * R;
  g.strokeStyle = ENCRE; g.lineWidth = 0.022 * R;
  if (bouche > 0) {
    g.fillStyle = '#7a2752';
    g.beginPath(); g.ellipse(mx, my + 0.035 * R, 0.055 * R, (0.018 + bouche * 0.045) * R, 0, 0, TAU); g.fill();
    g.stroke();
  } else if (pense && !dort) {
    g.beginPath(); g.arc(mx + 0.01 * R, my + 0.02 * R, 0.026 * R, 0, TAU); g.stroke();
  } else if (souci > 0.3 && !dort) {
    g.beginPath(); g.arc(mx, my + 0.07 * R, 0.05 * R, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
  } else if (joie > 0.3 && !dort) {
    g.beginPath(); g.moveTo(mx - 0.07 * R, my - 0.005 * R); g.quadraticCurveTo(mx, my + 0.12 * R, mx + 0.07 * R, my - 0.005 * R); g.closePath();
    g.fillStyle = '#7a2752'; g.fill(); g.stroke();
    g.fillStyle = '#ff8fb8'; g.beginPath(); g.ellipse(mx, my + 0.055 * R, 0.032 * R, 0.02 * R, 0, 0, TAU); g.fill();
  } else {
    g.beginPath(); g.arc(mx - 0.031 * R, my, 0.031 * R, 0, Math.PI); g.stroke();
    g.beginPath(); g.arc(mx + 0.031 * R, my, 0.031 * R, 0, Math.PI); g.stroke();
  }
  g.restore();
}

// ─── Parler à la planète ──────────────────────────────────────────────────────────────────────

/** Dictée du navigateur (Chrome, Safari) : seulement quand on touche le micro. */
interface ResultatDictee { isFinal: boolean; readonly length: number; [i: number]: { transcript: string } | undefined }
interface EvenementDictee { results: { readonly length: number; [i: number]: ResultatDictee | undefined } }
interface Dictee {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: EvenementDictee) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}
type ConstructeurDictee = new () => Dictee;
function dicteeDisponible(): ConstructeurDictee | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: ConstructeurDictee; webkitSpeechRecognition?: ConstructeurDictee };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
const IDEES_DEPART = ['Cut-out', 'Layout', 'Vidéo mapping', 'Storyboard', 'Fantasy', 'Jeunesse', 'En France', 'Télétravail', 'Les plus récentes', 'Pour mon profil'];
const IDEES_SUITE = ['En France', 'En CDI', 'En télétravail', 'Avec Harmony', 'Sans 3D', 'Pour mon profil', 'Tout voir'];
const ACCUEIL = typo('Dis-moi ce que tu cherches : un métier, une ville, un contrat ou même un thème.');

/** Une bulle de la discussion en cours, gardée le temps de la session de l'onglet (rien n'est envoyé ailleurs). */
interface Bulle {
  id: string;
  de: 'toi' | 'kami';
  texte: string;
  heure: string;
  emotion?: EmotionKami;
  avance?: boolean;
  recherche?: boolean;
  reset?: boolean;
  exact?: boolean;
  annonces?: Array<{ id: string; raison?: string }>;
}
const FIL = 'kami-planete-fil-v1';
const MAX_BULLES = 80;
function lireFil(cle: string): Bulle[] {
  try {
    const j: unknown = JSON.parse(sessionStorage.getItem(cle) ?? '[]');
    if (!Array.isArray(j)) return [];
    return j.filter((b): b is Bulle => Boolean(b) && typeof b === 'object' && typeof b.texte === 'string' && (b.de === 'toi' || b.de === 'kami')).slice(-MAX_BULLES);
  } catch { return []; }
}
function ecrireFil(cle: string, f: Bulle[]) {
  try { if (f.length) sessionStorage.setItem(cle, JSON.stringify(f.slice(-MAX_BULLES))); else sessionStorage.removeItem(cle); } catch { /* stockage indisponible : le fil reste en mémoire */ }
}
/** Les derniers échanges (question, réponse, annonces) : le contexte du raisonnement avancé. */
function echangesDepuis(fil: Bulle[]): Echange[] {
  const r: Echange[] = [];
  fil.forEach((b, i) => {
    const q = fil[i - 1];
    if (b.de === 'kami' && q?.de === 'toi') r.push({ question: q.texte, reponse: b.texte, annonces: (b.annonces ?? []).map(a => a.id).slice(0, 8) });
  });
  return r.slice(-10);
}
/** Rejoue seulement les questions auxquelles Kami a effectivement répondu, dans cet onglet. */
function reprendreRecherche(fil: Bulle[], lexique: ReadonlySet<string>): Demande | null {
  let derniere: Demande | null = null;
  for (let i = 1; i < fil.length; i++) {
    const avant = fil[i - 1]!, bulle = fil[i]!;
    if (bulle.de !== 'kami') continue;
    if (bulle.reset) { derniere = null; continue; }
    if (avant.de !== 'toi' || bulle.recherche === false) continue;
    const demande = comprendre(avant.texte, derniere, lexique);
    if (demande.tout) derniere = null;
    else if (demande.criteres.length) derniere = demande;
  }
  return derniere;
}
const heureCourte = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

// ─── La scène ─────────────────────────────────────────────────────────────────────────────────

interface Scintille { x: number; y: number; r: number; p: number; v: number }
interface Goutte { x: number; y: number; v: number; l: number; c: string }
interface Filante { t0: number; x: number; y: number; dx: number; dy: number; d: number }
interface Cible { k: number; x: number; y: number; x0: number; x1: number; y0: number; y1: number; prof: number }

interface PropsCarnet {
  profilCarnet: ProfilCarnet | null; choisirCarnet: (p: ProfilCarnet | null) => void;
  carnetOuvert: boolean; ouvrirCarnet: (ouvert: boolean) => void;
}
function Planete({ onEscale, offres, depuisVisite, profilCarnet, choisirCarnet, carnetOuvert, ouvrirCarnet }: Props & PropsCarnet) {
  const carnet = useCarnetKami(profilCarnet);
  const [oubli, demanderOubli] = useState<OubliCarnet | null>(null);
  const boutonCarnet = useRef<HTMLButtonElement>(null);
  const revisionAffichee = useRef<number | null>(null);
  const cleFil = profilCarnet ? FIL + ':' + profilCarnet : FIL;
  const boite = useRef<HTMLDivElement | null>(null);
  const escale = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement | null>(null);
  const bas = useRef<HTMLDivElement | null>(null);
  const grain = useRef<HTMLDivElement | null>(null);
  const api = useRef<Api | null>(null);
  const [repli, setRepli] = useState(false);
  const [courant, setCourant] = useState(0);
  const [astuce, setAstuce] = useState(true);
  const [recherche, setRecherche] = useState<Recherche<OffreAnalysee> | null>(null);
  const [parole, setParole] = useState(ACCUEIL);
  const reposRef = useRef(false);
  const [reposDoux, setReposDoux] = useState(false);
  const voixKami = useParoleKami(reposRef);
  const debutPhrase = voixKami.debutPhrase;
  const { dire, arreter: arreterParole, expression } = voixKami;
  const [saisie, setSaisie] = useState('');
  const [pense, setPense] = useState(false);
  const [ecoute, setEcoute] = useState(false);
  const [idees, setIdees] = useState(false);
  /** Mode avancé (Claude) : réglé sur le serveur ? La réponse affichée en vient-elle ? Ses raisons, offre par offre. */
  const [avance, setAvance] = useState(false);
  const [parAvance, setParAvance] = useState(false);
  /** Chambre ouverte sur cet appareil : Kami a la main sur le site. Une demande de changement lui est confiée (panneau Kami). */
  const { admin, avecCle, contenu } = useStudio();
  const [aConfier, setAConfier] = useState<string | null>(null);
  const [raisons, setRaisons] = useState<Map<string, string> | null>(null);
  /** Moment du dernier geste qui a fait tourner le manège (glisser, flèche, toucher d'une île) : la planète commente alors l'île de devant. */
  const rotationUtilisateur = useRef(-Infinity);
  const minuteurCommentaire = useRef<number | undefined>(undefined);
  const nbCommentaires = useRef(0);
  const penseRef = useRef(false);
  /** Commentaires écrits par Claude (mode avancé), demandés une fois par session au premier tour de manège. */
  const commentairesIA = useRef(new Map<string, string>());
  const commentairesDemandes = useRef(false);
  const requeteCommentaires = useRef<AbortController | null>(null);
  const [fil, setFil] = useState<Bulle[]>(() => lireFil(cleFil));
  const [filOuvert, setFilOuvert] = useState(false);
  const histoire = useRef<Echange[]>(echangesDepuis(fil));
  const boutonFil = useRef<HTMLButtonElement | null>(null);
  const panneauFil = useRef<HTMLDivElement | null>(null);
  useEffect(() => { ecrireFil(cleFil, fil); }, [cleFil, fil]);
  const ajouterBulle = (b: Omit<Bulle, 'id' | 'heure'>) =>
    setFil(f => [...f, { ...b, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, heure: heureCourte() }].slice(-MAX_BULLES));
  const enCours = useRef<AbortController | null>(null);
  const dicteeRef = useRef<Dictee | null>(null);
  const champ = useRef<HTMLInputElement | null>(null);
  const minuteur = useRef<number | undefined>(undefined);
  const Micro = useMemo(dicteeDisponible, []);
  const energieVoix = useEnergieVoix(ecoute ? saisie : '', ecoute);
  useEffect(() => { const id = window.setTimeout(() => setAstuce(false), 6500); return () => window.clearTimeout(id); }, []);
  useEffect(() => {
    const c = new AbortController();
    void modeAvanceDisponible(c.signal).then(ok => { if (!c.signal.aborted) setAvance(ok); });
    return () => c.abort();
  }, []);

  const iles = useMemo<Ile[]>(() => offres
    .filter(o => o.origine !== 'exemple')
    .slice()
    .sort((a, b) => b.dateCollecte.localeCompare(a.dateCollecte))
    .map(o => {
      const gr = hachage(o.id);
      return { o, neuve: estNeuve(o, depuisVisite), type: batisse(o.analyse?.specialitePrincipale), toit: TOITS[Math.floor(gr * TOITS.length) % TOITS.length]!, graine: gr, nom: propre(o.entreprise) };
    }), [offres, depuisVisite]);
  const resultats = recherche ? (recherche.complets.length ? recherche.complets : recherche.proches) : null;
  const affichees = useMemo<Ile[]>(() => {
    if (!resultats) return iles;
    const parId = new Map(iles.map(i => [i.o.id, i]));
    return resultats.map(r => parId.get(r.offre.id)).filter((x): x is Ile => Boolean(x));
  }, [resultats, iles]);
  const ilesRef = useRef(affichees);
  ilesRef.current = affichees;
  const tousRef = useRef(iles);
  tousRef.current = iles;
  /** Les mots des annonces : un mot écrit tel quel n'est jamais « corrigé ». */
  const lexique = useMemo(() => lexiqueOffres(iles.map(i => i.o)), [iles]);
  const [reprise] = useState(() => reprendreRecherche(fil, lexique));
  const demandeRef = useRef<Demande | null>(reprise);

  useEffect(() => {
    if (!onEscale || !boite.current) return;
    const observer = new IntersectionObserver(([entree]) => onEscale(entree?.isIntersecting ? escale.current : null));
    observer.observe(boite.current);
    return () => { observer.disconnect(); onEscale(null); };
  }, [onEscale]);

  useEffect(() => {
    const el = boite.current, cv = toile.current;
    if (!el || !cv) return;
    const g = cv.getContext('2d');
    if (!g) { setRepli(true); return; }
    const mouvement = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduit = mouvement.matches;
    const surMouvement = () => { reduit = mouvement.matches; };
    mouvement.addEventListener('change', surMouvement);
    const tactile = !window.matchMedia('(hover: hover)').matches;

    // Grain de papier (une fois).
    try {
      const n = document.createElement('canvas'); n.width = n.height = 96;
      const ng = n.getContext('2d');
      if (ng && grain.current) {
        const img = ng.createImageData(96, 96);
        for (let i = 0; i < img.data.length; i += 4) { const v = 110 + Math.random() * 120; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 46; }
        ng.putImageData(img, 0, 0);
        grain.current.style.backgroundImage = `url(${n.toDataURL()})`;
      }
    } catch { /* pas de grain */ }

    let W = 0, H = 0, dpr = 1, R = 80, cx = 0, cy = 0, cyA = 0, ax = 0, ay = 0, tIle = 60;
    let fond: HTMLCanvasElement | null = null, corps: HTMLCanvasElement | null = null;
    let scint: Scintille[] = [], pluie: Goutte[] = [];
    const MARGE = 16;
    const noms = new Map<string, string>();

    const preparerFond = () => {
      const c = document.createElement('canvas');
      const w = W + MARGE * 2, h = H + MARGE * 2;
      c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
      const f = c.getContext('2d');
      if (!f) return null;
      f.scale(dpr, dpr);
      const ciel = f.createLinearGradient(0, 0, 0, h);
      ciel.addColorStop(0, '#090c2c'); ciel.addColorStop(0.55, '#1a1349'); ciel.addColorStop(1, '#2d1858');
      f.fillStyle = ciel; f.fillRect(0, 0, w, h);
      const tache = (x: number, y: number, r: number, couleur: string) => {
        const gr = f.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, couleur); gr.addColorStop(1, 'rgba(0,0,0,0)');
        f.fillStyle = gr; f.fillRect(x - r, y - r, r * 2, r * 2);
      };
      tache(w * 0.22, h * 0.2, w * 0.5, 'rgba(255,120,200,0.16)');
      tache(w * 0.85, h * 0.35, w * 0.45, 'rgba(120,150,255,0.16)');
      tache(w * 0.5, h * 0.95, w * 0.6, 'rgba(160,110,255,0.2)');
      tache(w * 0.1, h * 0.75, w * 0.3, 'rgba(110,240,210,0.08)');
      for (let i = 0; i < Math.round((w * h) / 2600); i++) {
        f.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.55})`;
        f.beginPath(); f.arc(Math.random() * w, Math.random() * h * 0.92, Math.random() < 0.9 ? 0.6 + Math.random() * 0.6 : 1.4, 0, TAU); f.fill();
      }
      return c;
    };

    const mesurer = () => {
      W = el.clientWidth || 1; H = el.clientHeight || 1;
      dpr = dprScene(2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const reserve = (bas.current?.offsetHeight ?? 150) + 22, haut = 72;
      const dispo = H - haut - reserve;
      R = Math.max(42, Math.min(0.29 * W, dispo / 2.2));
      cx = W / 2;
      cy = haut + R * 1.04 + Math.max(0, (dispo - 2.2 * R) * 0.4);
      cyA = cy + 0.28 * R; ax = 1.4 * R; ay = 0.6 * R;
      tIle = 0.86 * R;
      fond = preparerFond();
      corps = dessinerCorps(R, dpr);
      noms.clear();
      scint = Array.from({ length: Math.round((W * H) / 9000) + 8 }, () => ({ x: Math.random() * W, y: Math.random() * H * 0.85, r: 1.6 + Math.random() * 3.2, p: Math.random() * TAU, v: 0.6 + Math.random() * 1.6 }));
      pluie = Array.from({ length: Math.round(W / 11) }, () => nouvelleGoutte(true));
    };
    const COULEURS_PLUIE = ['200,220,255', '255,190,230', '210,190,255', '190,255,240'];
    const nouvelleGoutte = (partout: boolean): Goutte => ({ x: Math.random() * (W + 80) - 40, y: partout ? Math.random() * H : -60 - Math.random() * 80, v: 50 + Math.random() * 70, l: 18 + Math.random() * 46, c: COULEURS_PLUIE[Math.floor(Math.random() * COULEURS_PLUIE.length)]! });
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    if (bas.current) ro.observe(bas.current);

    // Manège : position continue (en « places »), vitesse, cible d'arrêt.
    let pos = 0, vel = 0, cible: number | null = 0;
    let glisse = false, x0 = 0, pos0 = 0, bouge = false, vx = 0, xPrec = 0, tPrec = 0;
    let dernierGeste = -10, prochainTour = 5;
    let survol = -1, pointeur: { x: number; y: number } | null = null;
    let cligne = 0, prochainCligne = 2.5, joie = 0, rebond = 0, pense = false, souci = 0, tourneeActive = true;
    let filante: Filante | null = null, prochaineFilante = 3 + Math.random() * 4;
    let coeurs: Array<{ x: number; y: number; vx: number; vy: number; t0: number; c: string }> = [];
    let nbChatouilles = 0;
    let iCourant = -1;
    let cibles: Cible[] = [];

    const n = () => ilesRef.current.length;
    const nbPlaces = () => Math.max(1, Math.min(MAX_ILES_ANNEAU, n()));
    /** Distance du doigt pour avancer d'une place. */
    /** Écart entre deux îles : un tour complet, ou un arc devant la planète quand il y en a peu (toutes visibles). */
    const pasAngle = () => { const S = nbPlaces(); return S <= 3 ? Math.min(TAU / S, 1.15) : TAU / S; };
    const pxSlot = () => Math.max(30, ax * Math.sin(Math.min(pasAngle(), 1.4)));
    const viser = (k: number) => { cible = k; dernierGeste = horloge(); };
    const aller = (delta: number) => { if (n() < 2) return; rotationUtilisateur.current = performance.now(); viser(Math.round(cible ?? pos) + delta); playPlaneteBulleSound(); joie = Math.max(joie, 0.6); };
    // Ouvrir : on plonge vers l'île de devant (on « entre » dans le studio), puis la fiche s'ouvre.
    let plongee: { t0: number; id: string } | null = null;
    const ouvrir = () => {
      const I = ilesRef.current[mod(Math.round(pos), Math.max(1, n()))];
      if (!I || plongee) return;
      playPlaneteBulleSound(true);
      if (reduit) { location.hash = `#offre/${I.o.id}`; return; }
      joie = 1.4;
      plongee = { t0: horloge(), id: I.o.id };
      cv.style.transformOrigin = `${cx}px ${cyA + ay - tIle * 0.25}px`;
      el.classList.add('est-plongee');
    };
    api.current = {
      aller, ouvrir,
      // Nouvelle liste (réponse de la planète) : la meilleure offre devant, avec un petit rebond.
      recentrer: () => { pos = 0; vel = 0; cible = 0; iCourant = -1; rebond = 0.6; dernierGeste = horloge(); rotationUtilisateur.current = -Infinity; },
      humeur: h => {
        pense = h === 'pense';
        if (h === 'contente') { joie = 1.6; souci = 0; rebond = Math.max(rebond, 0.5); }
        if (h === 'desolee') { souci = 2.2; joie = 0; }
      },
      tournee: active => { tourneeActive = active; },
    };

    const debut = performance.now();
    const horloge = () => (performance.now() - debut) / 1000;

    const toucher = (x: number, y: number) => {
      // Îles d'abord (de la plus proche à la plus lointaine), puis la planète.
      for (const c of [...cibles].sort((a, b) => b.prof - a.prof)) {
        if (x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1) {
          if (c.k === Math.round(pos) && Math.abs(pos - c.k) < 0.2) ouvrir();
          else { rotationUtilisateur.current = performance.now(); viser(c.k); playPlaneteBulleSound(); joie = Math.max(joie, 0.5); }
          return;
        }
      }
      if (Math.hypot(x - cx, y - cy) < R) {
        joie = 1.6; rebond = reduit ? 0 : 1.15; playPlaneteBulleSound(true); dernierGeste = horloge();
        const tNow = horloge();
        const teintesCoeur = ['#ff7ab8', '#fde047', '#f9a8d4', '#7dd3fc'];
        for (let i = 0; i < (reduit ? 0 : 6); i++) {
          const ang = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7 + (Math.random() - 0.5) * 0.2;
          coeurs.push({
            x: cx + Math.cos(ang) * R * 0.65,
            y: cy + Math.sin(ang) * R * 0.55,
            vx: Math.cos(ang) * (18 + Math.random() * 22),
            vy: -36 - Math.random() * 28,
            t0: tNow,
            c: teintesCoeur[i % teintesCoeur.length]!,
          });
        }
        const repliques = [
          'Hihi, ça chatouille ! Dis-moi quel studio ou quelle ville te fait rêver ✨',
          'Mes petites îles tournent avec toi. On regarde les pistes ensemble ?',
          `Il y a ${ilesRef.current.length} offres en orbite autour de moi. On les regarde ?`,
        ];
        const phrase = typo(repliques[nbChatouilles++ % repliques.length]!);
        setParole(phrase);
        dire(phrase, 'joyeuse', true);
      }
    };
    const local = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const dansScene = (e: Event) => e.target instanceof Node && el.contains(e.target) && !(e.target instanceof Element && e.target.closest('a, button, input, form, .kami-bas, .kami-fil, .kami-fil-actions'));
    const surDown = (e: PointerEvent) => {
      if (!dansScene(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
      glisse = true; bouge = false; x0 = e.clientX; xPrec = e.clientX; tPrec = performance.now(); pos0 = pos; vx = 0;
      cible = null; vel = 0;
      if (e.pointerType === 'mouse') el.style.cursor = 'grabbing';
    };
    const surMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && dansScene(e)) pointeur = local(e);
      if (!glisse) {
        if (e.pointerType === 'mouse' && dansScene(e)) {
          const p = local(e);
          const touche = [...cibles].sort((a, b) => b.prof - a.prof).find(c => p.x >= c.x0 && p.x <= c.x1 && p.y >= c.y0 && p.y <= c.y1);
          survol = touche ? touche.k : -1;
          el.style.cursor = touche || Math.hypot(p.x - cx, p.y - cy) < R ? 'pointer' : 'grab';
        }
        return;
      }
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 7) bouge = true;
      if (bouge) {
        rotationUtilisateur.current = performance.now();
        pos = pos0 - dx / pxSlot();
        const tn = performance.now(), dtm = Math.max(1, tn - tPrec);
        vx = vx * 0.6 + ((e.clientX - xPrec) / dtm) * 1000 * 0.4;
        xPrec = e.clientX; tPrec = tn;
      }
    };
    const surUp = (e: PointerEvent) => {
      if (!glisse) return;
      glisse = false;
      if (e.pointerType === 'mouse') el.style.cursor = 'grab';
      dernierGeste = horloge();
      if (e.type === 'pointercancel') { cible = Math.round(pos); return; }
      if (!bouge) { cible = Math.round(pos); if (dansScene(e)) { const p = local(e); toucher(p.x, p.y); } return; }
      vel = -vx / pxSlot();                        // l'élan du geste
      cible = null;
    };
    const surLeave = () => { pointeur = null; survol = -1; };
    el.addEventListener('pointerdown', surDown);
    window.addEventListener('pointermove', surMove);
    window.addEventListener('pointerup', surUp);
    window.addEventListener('pointercancel', surUp);
    el.addEventListener('pointerleave', surLeave);

    let visible = true;

    let raf = 0, tAvant = 0, derniereImage = 0;
    let regardX = 0, regardY = 0.8, sourcil = 0, rougeur = 0, yeux = 1;
    const image = (maintenantMs: number = performance.now()) => {
      raf = 0;
      if (!visible || document.hidden) return;
      raf = requestAnimationFrame(image);
      if (!fond || !corps) return;
      // Sobriété : 30 images par seconde au plus sur téléphone (60 sur ordinateur), et la planète garde
      // son image pendant le défilement du doigt ; le temps de l'animation suit l'horloge.
      if (maintenantMs - derniereImage < pasScene(60) || (derniereImage > 0 && enDefilement(maintenantMs))) return;
      derniereImage = maintenantMs;
      const t = horloge();
      const dt = Math.min(0.05, Math.max(0, t - tAvant)); tAvant = t;
      // Ce qui est dessiné (fanions, ballons, nuages, scintillements) avance par paliers, à 12 images/s, comme en animation.
      const td = reduit ? 0 : Math.floor(t * 12) / 12;
      if (plongee) {
        const k = Math.min(1, (t - plongee.t0) / 0.45), e = k * k * (3 - 2 * k);
        cv.style.transform = `scale(${1 + 1.1 * e})`;
        cv.style.opacity = String(1 - 0.85 * e);
        if (k >= 1) { const id = plongee.id; plongee = null; location.hash = `#offre/${id}`; cv.style.transform = ''; cv.style.opacity = ''; el.classList.remove('est-plongee'); }
      }
      const N = n(), S = nbPlaces();

      // Le manège : élan, ressort vers la place visée, tournée automatique quand personne ne touche.
      if (!glisse) {
        if (cible === null) {
          pos += vel * dt; vel *= Math.pow(0.03, dt);
          if (Math.abs(vel) < 0.7) cible = Math.round(pos + vel * 0.25);
        } else if (reduit) { pos = cible; vel = 0; }
        else {
          const a = 26 * (cible - pos) - 2 * Math.sqrt(26) * vel;
          vel += a * dt; pos += vel * dt;
          if (Math.abs(cible - pos) < 0.0015 && Math.abs(vel) < 0.01) { pos = cible; vel = 0; }
        }
        if (!reduit && tourneeActive && N > 1 && cible !== null && t - dernierGeste > 7 && t > prochainTour) { cible = Math.round(cible) + 1; prochainTour = t + 4.2; }
      }
      const front = Math.round(pos);
      const iF = N > 0 ? mod(front, N) : -1;
      if (iF !== iCourant) {
        iCourant = iF;
        setCourant(Math.max(0, iF));
        if (iF >= 0 && ilesRef.current[iF]?.neuve) joie = Math.max(joie, 0.9);
      }

      // Visage : clignements, joie qui retombe, petit rebond.
      if (!reduit && t > prochainCligne) { cligne = 1; prochainCligne = t + 2.2 + Math.random() * 3.8; }
      cligne = Math.max(0, cligne - dt * 7);
      joie = Math.max(0, joie - dt * 0.9);
      souci = Math.max(0, souci - dt * 0.45);
      rebond = Math.max(0, rebond - dt * 2.2);

      // Parallaxe : le pointeur (ordinateur) ou une lente dérive.
      const px = reduit ? 0 : pointeur ? (pointeur.x / W - 0.5) : Math.sin(t * 0.13) * 0.35, py = reduit ? 0 : pointeur ? (pointeur.y / H - 0.5) : Math.cos(t * 0.11) * 0.25;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.drawImage(fond, -MARGE - px * 10, -MARGE - py * 8, W + MARGE * 2, H + MARGE * 2);

      // Étincelles qui scintillent.
      for (const s of scint) {
        const a = reduit ? 0.6 : 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(td * s.v + s.p), 3);
        g.fillStyle = `rgba(255,248,255,${a})`;
        etincelle(g, s.x - px * 16, s.y - py * 12, s.r * (0.6 + 0.4 * a)); g.fill();
      }
      // Pluie de lumière.
      if (!reduit) {
        g.lineCap = 'round';
        for (const d of pluie) {
          d.y += d.v * dt; d.x -= d.v * dt * 0.22;
          if (d.y - d.l > H) Object.assign(d, nouvelleGoutte(false));
          const x = d.x - px * 22, gr = g.createLinearGradient(x + d.l * 0.22, d.y - d.l, x, d.y);
          gr.addColorStop(0, `rgba(${d.c},0)`); gr.addColorStop(1, `rgba(${d.c},0.55)`);
          g.strokeStyle = gr; g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(x + d.l * 0.22, d.y - d.l); g.lineTo(x, d.y); g.stroke();
        }
        // Étoile filante de temps en temps.
        if (!filante && t > prochaineFilante) {
          const gauche = Math.random() < 0.5;
          filante = { t0: t, x: gauche ? W * (0.05 + Math.random() * 0.3) : W * (0.65 + Math.random() * 0.3), y: H * (0.05 + Math.random() * 0.18), dx: (gauche ? 1 : -1) * W * 0.5, dy: H * 0.22, d: 1.1 };
        }
        if (filante) {
          const k = (t - filante.t0) / filante.d;
          if (k >= 1) { filante = null; prochaineFilante = t + 4 + Math.random() * 6; }
          else {
            const e = 1 - Math.pow(1 - k, 2), hx = filante.x + filante.dx * e, hy = filante.y + filante.dy * e;
            const qx = hx - filante.dx * 0.28, qy = hy - filante.dy * 0.28;
            const gr = g.createLinearGradient(qx, qy, hx, hy);
            gr.addColorStop(0, 'rgba(255,220,250,0)'); gr.addColorStop(1, `rgba(255,240,255,${0.9 * (1 - k)})`);
            g.strokeStyle = gr; g.lineWidth = 2.4; g.beginPath(); g.moveTo(qx, qy); g.lineTo(hx, hy); g.stroke();
            g.fillStyle = `rgba(255,255,255,${1 - k})`; etincelle(g, hx, hy, 6); g.fill();
          }
        }
      }

      // Les îles du manège : places k autour de pos ; profondeur par l'angle.
      const visibles: Array<{ k: number; phi: number; x: number; y: number; s: number; prof: number; bord: number }> = [];
      if (N > 0) {
        // Beaucoup d'îles : un tour complet (elles changent derrière la planète).
        // Trois au plus : un arc devant la planète, toutes visibles ; aux deux bouts elles apparaissent et s'effacent en douceur.
        const pas = pasAngle(), arc = S <= 3;
        const debutFenetre = arc ? pos - S / 2 + (S % 2 === 0 ? 0.5 : 0) : pos - S / 2;
        for (let k = Math.ceil(debutFenetre); k < debutFenetre + S; k++) {
          const phi = (k - pos) * pas;
          const bord = arc ? Math.max(0, Math.min(1, Math.min(k - debutFenetre, debutFenetre + S - k) / 0.5)) : 1;
          const prof = (1 + Math.cos(phi)) / 2;
          const I = ilesRef.current[mod(k, N)];
          if (!I) continue;
          const flotte = Math.sin(td * 1.1 + I.graine * TAU) * 0.025 * tIle;
          if (bord > 0.01) visibles.push({ k, phi, x: cx + ax * Math.sin(phi), y: cyA + ay * Math.cos(phi) + flotte, s: tIle * (0.55 + 0.45 * prof), prof, bord });
        }
      }
      visibles.sort((a, b) => a.prof - b.prof);
      cibles = visibles.filter(v => v.prof > 0.25 && v.bord > 0.4).map(v => ({ k: v.k, x: v.x, y: v.y, prof: v.prof, x0: v.x - v.s * 0.48, x1: v.x + v.s * 0.48, y0: v.y - v.s * 0.85, y1: v.y + v.s * 0.32 }));

      const anneau = (devant: boolean) => {
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * TAU + td * 0.05;
          const c = Math.cos(a);
          if (devant !== c >= 0) continue;
          const tw = 0.5 + 0.5 * Math.sin(td * 2 + i * 1.7);
          g.fillStyle = `rgba(255,240,255,${(devant ? 0.32 : 0.16) + tw * 0.25})`;
          g.beginPath(); g.arc(cx + ax * Math.sin(a), cyA + ay * c, devant ? 1.5 : 1.1, 0, TAU); g.fill();
        }
      };
      const premiere = visibles[visibles.length - 1];
      const iPremiere = premiere ? ilesRef.current[mod(premiere.k, N)] : undefined;
      const demiPremiere = premiere && iPremiere ? mesurerNom(g, premiere.s, iPremiere, Math.min(premiere.s * 1.5, 2 * Math.min(premiere.x, W - premiere.x)), noms).w / 2 : 0;
      const ile = (v: (typeof visibles)[number]) => {
        const I = ilesRef.current[mod(v.k, N)];
        if (!I) return;
        const avant = Math.pow(Math.max(0, Math.cos(v.phi)), 10);
        dessinerIle(g, v.x, v.y, v.s, I, td, avant, v.k === survol ? 1 : 0, (0.55 + 0.45 * v.prof) * v.bord);
        if (v.prof <= 0.7) return;
        let largeur = Math.min(v.s * 1.5, 2 * Math.min(v.x, W - v.x));
        if (v !== premiere && premiere) {
          largeur = Math.min(largeur, 2 * (Math.abs(v.x - premiere.x) - demiPremiere - 6));
          if (largeur < 44) return;
        }
        dessinerNom(g, v.x, v.y, v.s, I, Math.min(1, (v.prof - 0.7) / 0.2) * v.bord, largeur, noms);
      };

      anneau(false);
      for (const v of visibles) if (Math.cos(v.phi) < 0) ile(v);

      // La planète (léger rebond quand on la touche) et son visage.
      const echelle = reduit ? 1 : 1 + Math.sin(rebond * Math.PI * 3) * 0.04 * rebond + Math.sin(td * 1.3) * 0.006;
      g.save();
      g.translate(cx - px * 4, cy - py * 3); g.scale(echelle, echelle);
      const tc = corps.width / dpr;
      g.drawImage(corps, -tc / 2, -tc / 2, tc, tc);
      // Voiles de nuages qui passent lentement sur la planète (derrière le visage).
      g.save(); g.beginPath(); g.arc(0, 0, R * 0.985, 0, TAU); g.clip();
      for (const [y0, l, h, v, a, d] of VOILES) {
        const x = ((td * v + d) % 2.8) * R - 1.4 * R;
        g.globalAlpha = a; g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(x, y0 * R, l * R, h * R, 0, 0, TAU); g.ellipse(x + l * R * 0.45, (y0 - h * 0.6) * R, l * R * 0.55, h * R * 0.95, 0, 0, TAU); g.fill();
      }
      g.globalAlpha = 1; g.restore();
      // Regard : l'étoile filante, sinon le pointeur, sinon l'île de devant.
      let lx = 0, ly = 0.8;
      const voix = expression.current;
      const nuance = pense ? null : visageParoleKami(voix, maintenantMs);
      if (reposRef.current) { lx=0; ly=0.3; }
      else if (pense) { lx = -0.55; ly = -1; }
      else if (nuance?.regard) { [lx, ly] = nuance.regard; }
      else if (filante) { const k = (t - filante.t0) / filante.d; lx = (filante.x + filante.dx * k - cx) / W * 2; ly = (filante.y + filante.dy * k - cy) / H * 2; }
      else if (pointeur) { lx = (pointeur.x - cx) / (W * 0.5); ly = (pointeur.y - cy) / (H * 0.5); }
      else if (survol >= 0) { const v = visibles.find(w => w.k === survol); if (v) { lx = (v.x - cx) / (W * 0.5); ly = (v.y - cy) / (H * 0.5); } }
      const ln = Math.hypot(lx, ly) || 1, lk = Math.min(1, ln);
      const parle = voix.active;
      const joieVoix = nuance?.joie ?? joie;
      const souciVoix = nuance?.souci ?? souci;
      const lissage = reduit ? 1 : 1 - Math.exp(-dt * 12);
      regardX += ((lx / ln) * lk - regardX) * lissage;
      regardY += ((ly / ln) * lk - regardY) * lissage;
      sourcil += ((nuance?.sourcil ?? 0) - sourcil) * lissage;
      rougeur += ((nuance?.rougeur ?? 0) - rougeur) * lissage;
      yeux += ((nuance?.yeux ?? 1) - yeux) * lissage;
      dessinerVisage(g, 0, 0, R, regardX, regardY, cligne, joieVoix, reposRef.current || (N === 0 && !pense && !parle && !nuance), pense, souciVoix, ouvertureBoucheKami(voix, maintenantMs, reduit), rougeur, yeux, sourcil);
      const ageReponse = maintenantMs - debutPhrase.current;
      if (!reposRef.current && !pense && ageReponse<1800 && (voix.emotion==='joyeuse' || voix.emotion==='timide')) {
        const k = reduit ? 1 : Math.min(1, ageReponse/480);
        const taille = R*(voix.emotion==='timide'?.093:.14);
        g.save(); g.translate(-.68*R, -.63*R); g.scale(.54+.46*k,.54+.46*k);
        g.globalAlpha=reduit ? 1 : Math.min(1,(1800-ageReponse)/360);
        for (let i=0;i<5;i++) {
          g.rotate(TAU/5); g.beginPath(); g.ellipse(0,-taille*.56,taille*.33,taille*.61,0,0,TAU);
          g.fillStyle='#ffeaf3';g.fill();g.strokeStyle='#a76399';g.lineWidth=R*.009;g.stroke();
        }
        rond(g,0,0,taille*.28,'#ffd68b');g.restore();
      }
      if (!reposRef.current && N === 0 && !pense && !parle && !nuance && !reduit) {
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = `700 ${Math.round(R * 0.18)}px "Space Grotesk", sans-serif`;
        for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; g.globalAlpha = 1 - k; g.fillText('z', R * (0.55 + k * 0.4), -R * (0.55 + k * 0.6)); }
        g.globalAlpha = 1;
      }
      g.restore();

      anneau(true);
      for (const v of visibles) if (Math.cos(v.phi) >= 0) ile(v);

      // Cœurs et étincelles quand on chatouille la planète
      if (!reduit && coeurs.length > 0) {
        coeurs = coeurs.filter(c => t - c.t0 < 1.15);
        for (const c of coeurs) {
          const age = (t - c.t0) / 1.15;
          const hx = c.x + c.vx * age;
          const hy = c.y + c.vy * age;
          g.save();
          g.globalAlpha = Math.max(0, 1 - age);
          g.fillStyle = c.c;
          etincelle(g, hx, hy, R * 0.085 * (1 - age * 0.3));
          g.fill();
          g.restore();
        }
      }
    };
    const synchroniser = () => {
      if (visible && !document.hidden) {
        if (!raf) { tAvant = 0; raf = requestAnimationFrame(image); }
      } else { cancelAnimationFrame(raf); raf = 0; }
    };
    const io = new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); synchroniser(); }, { threshold: 0.01 });
    io.observe(el);
    document.addEventListener('visibilitychange', synchroniser);
    synchroniser();
    return () => {
      document.removeEventListener('visibilitychange', synchroniser);
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      mouvement.removeEventListener('change', surMouvement);
      el.removeEventListener('pointerdown', surDown);
      window.removeEventListener('pointermove', surMove);
      window.removeEventListener('pointerup', surUp);
      window.removeEventListener('pointercancel', surUp);
      el.removeEventListener('pointerleave', surLeave);
      api.current = null;
    };
  }, []);

  // Nouvelle réponse : la meilleure offre vient devant ; pas de tournée automatique pendant qu'on lit les résultats.
  useEffect(() => { setCourant(0); api.current?.recentrer(); api.current?.tournee(!recherche && !reposRef.current); }, [affichees, recherche]);
  useEffect(() => () => {
    const dictee = dicteeRef.current;
    dicteeRef.current = null;
    if (dictee) {
      dictee.onresult = dictee.onerror = dictee.onend = null;
      dictee.abort();
    }
    requeteCommentaires.current?.abort();
    const question = enCours.current;
    enCours.current = null; // invalide une réponse tardive avant son callback
    question?.abort();
    window.clearTimeout(minuteur.current);
    arreterParole();
  }, [arreterParole]);

  useEffect(() => {
    // Un oubli dans un autre onglet retire aussi le dernier rappel affiché et sa lecture.
    if (revisionAffichee.current !== null && revisionAffichee.current !== carnet.doc?.revision) {
      revisionAffichee.current = null; arreterParole(); setParole(ACCUEIL);
      setRecherche(null); setRaisons(null); demandeRef.current = null;
    }
  }, [carnet.doc?.revision, arreterParole]);
  const fermerCarnet = () => {
    carnet.annuler(); demanderOubli(null); ouvrirCarnet(false); boutonCarnet.current?.focus();
  };

  /**
   * On parle à la planète : elle réfléchit, comprend, cherche, répond, et amène les offres devant.
   * En mode avancé, la question part vers Claude ; si la réponse n'arrive pas (réseau, quota, erreur), le moteur local répond.
   */
  const changerRepos = (actif: boolean) => {
    if (reposRef.current===actif) return;
    reposRef.current=actif; setReposDoux(actif);
    arreterParole(); window.clearTimeout(minuteur.current); window.clearTimeout(minuteurCommentaire.current);
    enCours.current?.abort(); enCours.current=null;
    if (actif && dicteeRef.current) {
      const dictee=dicteeRef.current;
      dictee.onresult=dictee.onend=dictee.onerror=null; dicteeRef.current=null; setEcoute(false);
      try { dictee.stop(); } catch { /* dictée déjà arrêtée */ }
    }
    api.current?.tournee(!actif && !recherche); api.current?.humeur('neutre');
    setPense(false); setParAvance(false); setAConfier(null); setIdees(false);
    setParole(actif ? 'On se pose un petit moment. Tes pistes restent là, je te laisse respirer.' : 'Je suis là. Tu peux reprendre la fiche ou me donner un autre critère.');
  };
  const envoyer = (texte: string) => {
    const t = texte.trim().slice(0, 200);
    if (!t) return;
    if (/^(?:on fait une (?:petite )?pause|petite pause|faisons une pause)[.!… ]*$/iu.test(t)) { setSaisie(''); changerRepos(true); return; }
    if (reposRef.current) {
      changerRepos(false);
      if (/^(?:on reprend|reprendre)[.!… ]*$/iu.test(t)) { setSaisie(''); return; }
    }
    arreterParole();
    setSaisie(''); setIdees(false); setAstuce(false);
    champ.current?.blur();
    setPense(true);
    api.current?.humeur('pense');
    window.clearTimeout(minuteur.current);
    enCours.current?.abort();
    enCours.current = null;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const offresDispo = tousRef.current.map(i => i.o);
    const provenanceCarnet = revisionAffichee.current;
    const demandeCarnet = intentionCarnet(t);
    setAConfier(null);
    if (demandeCarnet) {
      // Les tours du carnet restent sur l'appareil. Ils ne rejoignent ni le fil ni le contexte du serveur.
      const controle = new AbortController();
      enCours.current = controle;
      const afficher = (message: string, emotion: EmotionKami = 'douce') => {
        if (enCours.current !== controle) return;
        enCours.current = null; setPense(false); setParAvance(false);
        const phrase = typo(message); setParole(phrase); dire(phrase, emotion, true);
        api.current?.humeur(emotion === 'rassurante' ? 'desolee' : 'contente');
      };
      void carnet.lire().then(doc => {
        if (enCours.current !== controle) return;
        if (!doc) {
          afficher(profilCarnet ? 'Je ne peux pas lire le carnet sur cet appareil. On peut continuer la recherche ensemble.' : 'Choisis un carnet dans « Mon carnet », puis redis-moi ta préférence.', 'rassurante');
          ouvrirCarnet(true); return;
        }
        revisionAffichee.current = doc.revision;
        if (demandeCarnet.type === 'proposer') {
          void carnet.proposer(demandeCarnet.fait, doc, demandeCarnet.extrait);
          ouvrirCarnet(true); afficher('Tu peux vérifier la préférence avant de la garder.'); return;
        }
        if (demandeCarnet.type === 'preciser') {
          ouvrirCarnet(true); afficher('Laquelle veux-tu garder ? Choisis une ville, un contrat ou le détail de mes réponses.'); return;
        }
        if (demandeCarnet.type === 'consulter' || demandeCarnet.type === 'oublier') {
          const notes = doc.souvenirs.filter(s => !demandeCarnet.cle || s.fait.cle === demandeCarnet.cle);
          if (!notes.length) { afficher('Je n’ai aucune préférence enregistrée pour cette demande dans ton carnet.'); return; }
          if (demandeCarnet.type === 'oublier') {
            demanderOubli({ id: demandeCarnet.cle ? notes[0]!.id : null, revision: doc.revision });
            ouvrirCarnet(true); afficher('Tu peux vérifier ce que tu veux oublier.'); return;
          }
          afficher('Dans ton carnet : ' + notes.map(s => libelleFait(s.fait)).join(' ; ') + '.'); return;
        }
        if (demandeCarnet.type === 'chercher') {
          if (!doc.souvenirs.length) { afficher('Ton carnet est vide. Dis-moi le métier, la ville ou le contrat que tu cherches.'); return; }
          const rechercheCarnet = appliquerCarnet(comprendre(demandeCarnet.recherche, null, lexique), doc.souvenirs);
          if (!rechercheCarnet.demande.criteres.length) { afficher('Quel métier ou quel lieu veux-tu chercher avec ce carnet ?', 'curieuse'); return; }
          const r = chercher(offresDispo, rechercheCarnet.demande);
          setRecherche(r); setRaisons(null); demandeRef.current = null;
          const utilisees = rechercheCarnet.utilises.map(s => libelleFait(s.fait));
          const source = utilisees.length ? 'Carnet · ' + utilisees.join(' ; ') + '. ' : '';
          afficher(source + reponse(r, rechercheCarnet.detail), emotionRecherche(r));
        }
      });
      return;
    }
    const d = comprendre(t, demandeRef.current, lexique);
    const fichePrivee = Boolean(d.fiche && provenanceCarnet !== null);
    if (!fichePrivee) {
      revisionAffichee.current = null;
      ajouterBulle({ de: 'toi', texte: t });
    }
    const finir = (phrase: string, emotion: EmotionKami, humeur: Humeur, annonces: Array<{ id: string; raison?: string }>, extra: { avance: boolean; exact: boolean; recherche?: boolean }) => {
      setPense(false);
      setParole(phrase);
      api.current?.humeur(humeur);
      playPlaneteBulleSound();
      dire(phrase, emotion, true);
      if (fichePrivee) return;
      histoire.current = [...histoire.current, { question: t, reponse: phrase, annonces: annonces.map(a => a.id).slice(0, 8) }].slice(-10);
      ajouterBulle({ de: 'kami', texte: phrase, emotion, annonces: annonces.slice(0, 12), ...extra });
    };
    const local = () => {
      const tour = jouerTourLocal(DIALOGUE_PLANETE, d, offresDispo, (affichees[courant] ?? affichees[0])?.o);
      const r = tour.recherche;
      const trouve = r.complets.length + r.proches.length > 0;
      // Une petite phrase seule (« merci ») laisse la recherche en cours telle quelle.
      if (d.tout) { demandeRef.current = null; setRecherche(null); setRaisons(null); }
      else if (d.criteres.length) { demandeRef.current = d; setRecherche(r); setRaisons(null); }
      setParAvance(false);
      finir(tour.texte, tour.emotion, d.tout || trouve || d.intention || d.fiche || d.precision ? 'contente' : 'desolee',
        tour.references.map(id => ({ id })), { avance: false, exact: r.complets.length > 0, recherche: Boolean(d.tout || d.criteres.length) });
    };
    // Chambre ouverte : une demande nette de changement du site part tout de suite vers Kami ; sans raisonnement
    // avancé, les demandes à composer (« une palette vert sapin ») et les idées de structure aussi.
    if (admin && !d.tout) {
      const c = comprendreChambre(t, contenu);
      if ((c.genre === 'modification' && c.confiance === 'haute') || (!avance && (c.genre === 'composer' || (c.genre === 'idee' && c.idee)))) {
        minuteur.current = window.setTimeout(() => {
          setAConfier(t);
          finir('C’est pour ton site : je m’en occupe avec toi, avant et après sous les yeux.', 'douce', 'contente', [], { avance: false, exact: true, recherche: false });
        }, reduit ? 120 : 500);
        return;
      }
    }
    // Sans mode avancé, ou pour « montre-moi tout », le moteur local suffit.
    if (!avance || d.tout || d.suite || d.precision || d.fiche || (!d.criteres.length && d.intention)) { minuteur.current = window.setTimeout(local, reduit ? 120 : 700); return; }
    const ctrl = new AbortController();
    enCours.current = ctrl;
    const garde = window.setTimeout(() => ctrl.abort(), 95000);
    ctrl.signal.addEventListener('abort', () => window.clearTimeout(garde), { once: true });
    const debut = Date.now();
    const corps = { question: t, historique: histoire.current, offres: compacter(offresDispo), profil: resumeProfil(profil) };
    const question = admin
      ? avecCle(c => demanderAvance(corps, ctrl.signal, c)).then(x => (x && 'reponse' in x ? x : null))
      : demanderAvance(corps, ctrl.signal);
    void question.then(rep => {
      window.clearTimeout(garde);
      if (enCours.current !== ctrl) return; // une autre question est partie entre-temps
      enCours.current = null;
      minuteur.current = window.setTimeout(() => {
        if (!rep) { local(); return; }
        const parId = new Map(offresDispo.map(o => [o.id, o]));
        const choisies = rep.sujet === 'site' ? [] : rep.annonces.filter(a => parId.has(a.id));
        const phrase = typo(rep.reponse);
        if (rep.sujet === 'site') setAConfier(t);
        if (rep.sujet === 'annonces' && d.criteres.length) demandeRef.current = d;
        if (choisies.length) {
          const resultats = choisies.map(a => ({ offre: parId.get(a.id)!, part: 1, trouves: [], manques: [] }));
          setRecherche({ demande: { texte: t, criteres: d.criteres, tout: false }, complets: rep.exact ? resultats : [], proches: rep.exact ? [] : resultats, inconnus: [], pistes: [], total: offresDispo.length });
          setRaisons(new Map(choisies.map(a => [a.id, a.raison])));
        } else if (rep.sujet === 'annonces') {
          setRecherche({ demande: d, complets: [], proches: [], inconnus: [], pistes: [], total: offresDispo.length }); setRaisons(null);
        }
        setParAvance(true);
        finir(phrase, rep.sujet === 'annonces'
          ? emotionContexteKami({ type: 'recherche', nombre: choisies.length, exacte: rep.exact })
          : emotionContexteKami({ type: !d.criteres.length && d.intention ? d.intention : 'neutre' }),
          choisies.length || rep.sujet !== 'annonces' ? 'contente' : 'desolee', choisies, { avance: true, exact: rep.exact, recherche: rep.sujet === 'annonces' });
      }, Math.max(0, (reduit ? 120 : 700) - (Date.now() - debut)));
    });
  };
  const toutVoir = () => {
    revisionAffichee.current = null;
    arreterParole();
    window.clearTimeout(minuteur.current);
    enCours.current?.abort();
    enCours.current = null;
    setPense(false);
    demandeRef.current = null;
    setRecherche(null);
    setRaisons(null);
    setParAvance(false);
    const phrase = `Voici toutes les offres (${iles.length}).`;
    ajouterBulle({ de: 'kami', texte: phrase, reset: true });
    setParole(phrase);
    dire(phrase, 'douce', true);
    api.current?.humeur('contente');
  };
  // Après un geste qui fait tourner le manège, la planète commente l'annonce de devant (une fois le manège posé).
  penseRef.current = pense;
  useEffect(() => {
    if (reposRef.current || performance.now() - rotationUtilisateur.current > 4000) return;
    window.clearTimeout(minuteurCommentaire.current);
    const ile = affichees[courant];
    if (!ile) return;
    // Mode avancé : au premier tour, un seul appel donne un commentaire de Claude pour chaque annonce.
    if (avance && !commentairesDemandes.current) {
      commentairesDemandes.current = true;
      const toutes = tousRef.current.map(i => i.o);
      const garde = commentairesEnSession(toutes);
      if (garde) commentairesIA.current = garde;
      else {
        const ctrl = new AbortController();
        requeteCommentaires.current = ctrl;
        const delai = window.setTimeout(() => ctrl.abort(), 60000);
        ctrl.signal.addEventListener('abort', () => window.clearTimeout(delai), { once: true });
        void commenterAvance({ offres: compacter(toutes), profil: resumeProfil(profil) }, ctrl.signal).then(m => { if (m && !ctrl.signal.aborted) commentairesIA.current = m; }).finally(() => { window.clearTimeout(delai); requeteCommentaires.current = null; });
      }
    }
    minuteurCommentaire.current = window.setTimeout(() => {
      if (reposRef.current || penseRef.current || expression.current.active) return;
      arreterParole();
      const n = nbCommentaires.current++;
      const ia = commentairesIA.current.get(ile.o.id);
      const phrase = typo(ia ?? commenter(ile.o, { neuve: ile.neuve, variante: n + hachageEntier(ile.o.id), seuil: profil.score.seuil_pose_cle }));
      setParole(phrase);
      dire(phrase, emotionContexteKami({ type: 'offre', nouvelle: ile.neuve }), true);
      setParAvance(Boolean(ia));
      if (ile.o.analyse.poseCle || ile.neuve) api.current?.humeur('contente');
    }, 420);
    return () => window.clearTimeout(minuteurCommentaire.current);
  }, [courant, affichees, avance]);

  /** Repartir de zéro : le fil, le contexte du raisonnement et la sélection d'annonces sont effacés. */
  const nouvelleDiscussion = () => {
    revisionAffichee.current = null;
    window.clearTimeout(minuteur.current);
    enCours.current?.abort();
    enCours.current = null;
    arreterParole();
    setFil([]);
    histoire.current = [];
    demandeRef.current = null;
    setRecherche(null);
    setRaisons(null);
    setParAvance(false);
    setPense(false);
    setParole(ACCUEIL);
    setFilOuvert(false);
    api.current?.humeur('contente');
    playPlaneteBulleSound();
    dire(ACCUEIL, 'douce', true);
    champ.current?.focus({ preventScroll: true });
  };
  /** Revoir les annonces d'une ancienne réponse, telles qu'elles avaient été proposées. */
  const revoir = (b: Bulle) => {
    revisionAffichee.current = null;
    arreterParole();
    window.clearTimeout(minuteur.current);
    enCours.current?.abort();
    enCours.current = null;
    setPense(false);
    const parId = new Map(tousRef.current.map(i => [i.o.id, i.o]));
    const choix = (b.annonces ?? []).filter(a => parId.has(a.id));
    if (!choix.length) return;
    const resultats = choix.map(a => ({ offre: parId.get(a.id)!, part: 1, trouves: [], manques: [] }));
    const index = fil.findIndex(bulle => bulle.id === b.id);
    demandeRef.current = reprendreRecherche(fil.slice(0, index + 1), lexique);
    setRecherche({ demande: demandeRef.current ?? { texte: b.texte, criteres: [], tout: false }, complets: b.exact === false ? [] : resultats, proches: b.exact === false ? resultats : [], inconnus: [], pistes: [], total: parId.size });
    const avecRaison = choix.filter(a => a.raison);
    setRaisons(avecRaison.length ? new Map(avecRaison.map(a => [a.id, a.raison!])) : null);
    setParAvance(Boolean(b.avance));
    setParole(b.texte);
    dire(b.texte, estEmotionKami(b.emotion) ? b.emotion : b.exact === false ? 'rassurante' : 'joyeuse', true);
    setFilOuvert(false);
    api.current?.humeur('contente');
  };
  // Le panneau du fil : Échap le ferme, le focus revient au bouton qui l'a ouvert.
  useEffect(() => {
    if (!filOuvert) return;
    const panneau = panneauFil.current;
    panneau?.querySelector<HTMLElement>('.kami-fil-fermer')?.focus({ preventScroll: true });
    panneau?.querySelector('.kami-fil-liste')?.scrollTo?.({ top: 1e6 });
    const clavier = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setFilOuvert(false); } };
    document.addEventListener('keydown', clavier);
    return () => { document.removeEventListener('keydown', clavier); boutonFil.current?.focus({ preventScroll: true }); };
  }, [filOuvert]);
  const nbEchanges = fil.filter(b => b.de === 'toi').length;

  const basculerDictee = () => {
    if (ecoute) { dicteeRef.current?.stop(); return; }
    if (!Micro) return;
    arreterVoixKami();
    try {
      const r = new Micro();
      r.lang = 'fr-FR'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      let final = '';
      r.onresult = e => {
        let txt = '';
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i], alt = res?.[0];
          if (!res || !alt) continue;
          txt += alt.transcript;
          if (res.isFinal) final = txt;
        }
        setSaisie(txt);
      };
      r.onerror = e => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setParole('Je n’ai pas accès au micro. Tu peux m’écrire.');
        else if (e.error === 'no-speech') setParole('Je n’ai rien entendu. Réessaie, ou écris-moi.');
      };
      r.onend = () => { setEcoute(false); dicteeRef.current = null; if (final.trim()) envoyer(final); };
      dicteeRef.current = r;
      r.start();
      setEcoute(true); setAstuce(false);
    } catch {
      setEcoute(false);
      setParole('Le micro n’est pas disponible ici. Tu peux m’écrire.');
    }
  };

  const I = affichees[courant] ?? affichees[0];
  const res = I && resultats ? resultats.find(r => r.offre.id === I.o.id) : undefined;
  const raison = I ? raisons?.get(I.o.id) : undefined;
  const nbNeuves = iles.filter(i => i.neuve).length;
  const lieu = I ? [I.o.lieu.ville, I.o.lieu.pays].filter(Boolean).join(', ') : '';
  const contrat = I && I.o.contrat !== 'Inconnu' ? LIBELLE_CONTRAT[I.o.contrat] : '';
  const tactileRendu = typeof window !== 'undefined' && !window.matchMedia('(hover: hover)').matches;
  const titreCarte = recherche ? (recherche.complets.length ? 'Résultat' : 'Plus proche') : I?.neuve ? '✦ Nouvelle offre' : 'Offre vérifiée';
  const tourner = (sens: -1 | 1) => {
    if (api.current) api.current.aller(sens);
    else if (affichees.length) setCourant(i => (i + sens + affichees.length) % affichees.length);
  };
  const clavier = (e: KeyboardEvent<HTMLDivElement>) => {
    setAstuce(false);
    if (e.target !== e.currentTarget) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); tourner(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); tourner(-1); }
    if (e.key === 'Enter' && I) { e.preventDefault(); if (api.current) api.current.ouvrir(); else location.hash = '#offre/' + I.o.id; }
  };
  const fleche = (sens: -1 | 1) => (
    <button type="button" className="kami-fleche" onClick={() => tourner(sens)} aria-label={sens < 0 ? 'Offre précédente' : 'Offre suivante'}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={sens < 0 ? 'M14.5 5.5 8 12l6.5 6.5' : 'M9.5 5.5 16 12l-6.5 6.5'} /></svg>
    </button>
  );

  return (<>
    <div className={'kami-planete' + (repli ? ' kami-sans-toile' : '')} data-parole={voixKami.etat} ref={boite} tabIndex={0} onKeyDown={clavier} onPointerDown={() => setAstuce(false)}
      aria-label={`Planète Kami : ${affichees.length} offres en manège. Flèches gauche et droite pour tourner, Entrée pour ouvrir l’offre de devant.`}>
      <canvas ref={toile} aria-hidden="true" />
      <div className="kami-grain" ref={grain} aria-hidden="true" />
      <div className="kami-legende">
        <strong>Planète Kami <i aria-hidden="true">カミの星</i></strong>
        <span>{iles.length} offres{nbNeuves > 0 ? <>, dont <b>{nbNeuves} nouvelle{nbNeuves > 1 ? 's' : ''} en rose</b></> : ' à découvrir'}</span>
      </div>
      {fil.length > 0 && (
        <div className="kami-fil-actions">
          <button type="button" ref={boutonFil} className="kami-fil-bouton" aria-expanded={filOuvert} aria-controls="kami-fil" onClick={() => setFilOuvert(o => !o)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h14v10H10l-4.5 3.5V15.5H5z" /></svg>
            Historique <b>{nbEchanges}</b>
          </button>
          <button type="button" className="kami-nouvelle" onClick={nouvelleDiscussion} aria-label="Nouvelle discussion">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" /></svg>
            <span className="kami-libelle-long">Nouvelle discussion</span>
            <span className="kami-libelle-court">Recommencer</span>
          </button>
        </div>
      )}
      {filOuvert && (
        <div className="kami-fil" id="kami-fil" ref={panneauFil} role="dialog" aria-modal="false" aria-label="Historique de la discussion">
          <header className="kami-fil-tete">
            <strong>Historique de la discussion</strong>
            <span>{nbEchanges} échange{nbEchanges > 1 ? 's' : ''}, gardé{nbEchanges > 1 ? 's' : ''} tant que l’onglet reste ouvert</span>
            <button type="button" className="kami-fil-fermer" onClick={() => setFilOuvert(false)} aria-label="Fermer l’historique">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </header>
          <ol className="kami-fil-liste">
            {fil.map(b => (
              <li key={b.id} className={b.de === 'toi' ? 'de-toi' : 'de-kami'}>
                {b.de === 'kami' ? <span className="kami-portrait"><PortraitPlanete emotion={estEmotionKami(b.emotion) ? b.emotion : 'douce'} /></span> : null}
                <div>
                  <p>{b.texte}</p>
                  <small>
                    <time>{b.heure}</time>
                    {b.avance ? <span className="kami-fil-avance">Raisonnement avancé</span> : null}
                    {b.de === 'kami' && b.annonces?.length ? (
                      <button type="button" onClick={() => revoir(b)}>Revoir {b.annonces.length > 1 ? `les ${b.annonces.length} annonces` : 'l’annonce'}</button>
                    ) : null}
                  </small>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" className="kami-nouvelle est-large" onClick={nouvelleDiscussion}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" /></svg>
            Nouvelle discussion
          </button>
        </div>
      )}
      {iles.length > 1 && <p className={`kami-astuce${astuce ? '' : ' est-cachee'}`} aria-hidden="true">{tactileRendu ? '← Glisse pour visiter les studios →' : 'Glisse ou clique une île pour visiter les studios'}</p>}
      <div className="kami-bas" ref={bas}>
        <div className={`kami-dit${pense ? ' est-pensif' : ''}`}>
          <span className="kami-portrait"><PortraitPlanete calme={reposDoux} emotion={reposDoux ? 'douce' : pense ? 'curieuse' : parole === ACCUEIL ? 'douce' : voixKami.emotionAffichee} parle={!pense && voixKami.etat === 'parle'} /></span>
          <p aria-live="polite">
            {pense ? <span className="kami-points" role="img" aria-label="La planète réfléchit"><i /><i /><i /></span> : parole}
            {parAvance && !pense ? <span className="kami-source" title="Réponse de Claude (Anthropic), à partir des annonces affichées">Raisonnement avancé</span> : null}
          </p>
          <div className="kami-dit-actions">
          {!pense && (
            <button
              type="button"
              className="vi-pastille kami-voix-btn"
              onClick={() => voixKami.etat === 'parle' || voixKami.etat === 'attente' || voixKami.etat === 'pause' ? arreterParole() : dire(parole)}
              disabled={!voixKami.son || reposDoux}
              aria-label={voixKami.etat === 'parle' || voixKami.etat === 'attente' || voixKami.etat === 'pause' ? 'Arrêter la lecture de Kami' : 'Écouter la réponse de Kami'}
            >
              <IconeVoix />{voixKami.etat === 'parle' || voixKami.etat === 'attente' || voixKami.etat === 'pause' ? 'Arrêter' : 'Écouter'}
            </button>
          )}
          <button type="button" className="kami-dit-tout" aria-pressed={reposDoux} onClick={()=>changerRepos(!reposDoux)}>{reposDoux?'Reprendre avec Kami':'Petite pause'}</button>
          <button type="button" className="kami-dit-tout" ref={boutonCarnet} aria-haspopup="dialog"
            onClick={() => { arreterParole(); ouvrirCarnet(true); }}>Mon carnet</button>
          {aConfier && !pense ? (
            <button type="button" className="kami-dit-tout est-confier" onClick={() => { window.dispatchEvent(new CustomEvent('kami:demande', { detail: aConfier })); setAConfier(null); }}>Le faire avec Kami</button>
          ) : recherche && !pense ? <button type="button" className="kami-dit-tout" onClick={toutVoir}>Tout voir</button> : null}
          </div>
        </div>
        <div className="kami-reglages-voix">
          <p className="kami-statut-voix" role="status">{voixKami.statut}</p>
          <details onToggle={e => { if (e.currentTarget.open) voixKami.actualiserVoix(); }}>
            <summary>Réglages de voix</summary>
            <label><input type="checkbox" checked={voixKami.preferences.automatique} onChange={e => voixKami.regler({ automatique: e.target.checked })} /> Lire les réponses à voix haute</label>
            <label>Voix française sur cet appareil
              <select value={voixKami.voix.some(v => v.voiceURI === voixKami.preferences.voixURI) ? voixKami.preferences.voixURI : ''} onChange={e => voixKami.regler({ voixURI: e.target.value })}>
                <option value="">Choix automatique</option>
                {voixKami.voix.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
              </select>
            </label>
            <label>Rythme de la voix
              <select value={voixKami.preferences.rythme} onChange={e => voixKami.regler({ rythme: normaliserRythmeKami(e.target.value) })}>
                <option value="pose">Plus posé</option>
                <option value="naturel">Naturel</option>
                <option value="vivant">Plus enjoué</option>
              </select>
            </label>
            <div className="kami-dit-actions">
              <button type="button" className="kami-dit-tout" onClick={voixKami.actualiserVoix}>Actualiser les voix</button>
              <button type="button" className="kami-dit-tout" disabled={!voixKami.son || pense} onClick={() => dire(parole)}>Écouter avec ces réglages</button>
            </div>
            <p>Voix locale en essai. Le timbre dépend de ton appareil. Tu peux toujours lire mes réponses et arrêter ma voix.</p>
          </details>
        </div>
        {I ? (
          <article className={`kami-carte${I.neuve ? ' est-neuve' : ''}`}>
            <header className="kami-carte-tete">
              {affichees.length > 1 ? fleche(-1) : null}
              <em>{titreCarte} <span className="kami-rang">{courant + 1} sur {affichees.length}</span></em>
              {affichees.length > 1 ? fleche(1) : null}
            </header>
            <a className="kami-carte-corps" href={`#offre/${I.o.id}`} onClick={e => { if (api.current) { e.preventDefault(); api.current.ouvrir(); } }}>
              <b>{I.nom}</b>
              <span className="kami-poste">{casseTitre(propre(I.o.titre))}</span>
              {raison ? <span className="kami-raison">{raison}</span> : res && (res.trouves.length || res.manques.length) ? (
                <span className="kami-criteres">
                  {res.trouves.map(c => <span key={c.cle} className="oui">✓ {c.libelle}</span>)}
                  {res.manques.map(c => <span key={c.cle} className="non">✗ {c.libelle}</span>)}
                </span>
              ) : null}
              <small><span className="kami-lieu">{lieu || 'Lieu non précisé'}{contrat ? <span className="kami-contrat">{contrat}</span> : null}</span><span className="kami-voir">Voir l’annonce</span></small>
            </a>
          </article>
        ) : (
          <p className="kami-carte kami-vide">{recherche && iles.length ? 'Aucune fiche pour cette recherche. Tu peux changer un critère ou revoir toutes les offres.' : 'Aucune offre vérifiée pour l’instant.'}</p>
        )}
        {idees && (
          <div className="kami-idees" aria-label="Idées de demandes">
            {(recherche ? IDEES_SUITE : IDEES_DEPART).map(idee => (
              <button key={idee} type="button" onPointerDown={e => e.preventDefault()} onClick={() => envoyer(idee)}>{idee}</button>
            ))}
          </div>
        )}
        <form className={`kami-parler vi-barre${ecoute ? ' est-a-l-ecoute' : ''}`} style={styleVoix(energieVoix)} onSubmit={e => { e.preventDefault(); envoyer(saisie); }}>
          {Micro ? (
            <MicroIrise ecoute={ecoute} onClick={basculerDictee} labelRepos="Parler à la planète (dictée du navigateur)" labelEcoute="Arrêter la dictée" />
          ) : null}
          <span className="vi-champ">
            <input ref={champ} type="text" value={saisie} onChange={e => setSaisie(e.target.value)} onFocus={() => { setIdees(true); setAstuce(false); }} onBlur={() => setIdees(false)}
              placeholder="Je cherche…" aria-label="Dis à la planète ce que tu cherches" maxLength={200} autoComplete="off" enterKeyHint="send" />
            {ecoute && <SceneEcoute entendu={saisie} />}
          </span>
          <button type="submit" className="vi-envoyer" aria-label="Envoyer à la planète" disabled={!saisie.trim() || pense}>
            <IconeEnvoyer />
          </button>
        </form>
      </div>
      {carnetOuvert && <CarnetKami profil={profilCarnet} choisir={choisirCarnet} carnet={carnet}
        fermer={fermerCarnet} oubli={oubli} demanderOubli={demanderOubli}
        utiliser={() => { fermerCarnet(); envoyer('Chercher avec mes préférences'); }} />}
      <ul className="sr-only">
        {affichees.map(i => <li key={i.o.id}><a href={`#offre/${i.o.id}`}>{i.nom} — {propre(i.o.titre)}</a></li>)}
      </ul>
    </div>
    {onEscale && <div ref={escale} className="kami-escale" />}
  </>);
}

function PlaneteRepli({ total }: { total: number }) {
  return (
    <div className="kami-planete kami-repli" role="img" aria-label="Planète Kami">
      <p><strong>Planète Kami</strong>{total} vraies offres t’attendent dans la liste juste en dessous.</p>
    </div>
  );
}

/** Filet de sécurité : si la scène plante, le reste du site continue de marcher. */
class GardePlanete extends Component<{ total: number; children: ReactNode }, { erreur: boolean }> {
  override state = { erreur: false };
  static getDerivedStateFromError() { return { erreur: true }; }
  override render() { return this.state.erreur ? <PlaneteRepli total={this.props.total} /> : this.props.children; }
}

export default function PlaneteKami(props: Props) {
  const [profilCarnet, setProfilCarnet] = useState(lireProfilOnglet);
  const [carnetOuvert, ouvrirCarnet] = useState(false);
  const choisirCarnet = (v: ProfilCarnet | null) => { choisirProfilOnglet(v); setProfilCarnet(v); };
  return (
    <GardePlanete total={props.offres.filter(o => o.origine !== 'exemple').length}>
      <Planete key={profilCarnet ?? 'sans-carnet'} {...props} profilCarnet={profilCarnet} choisirCarnet={choisirCarnet} carnetOuvert={carnetOuvert} ouvrirCarnet={ouvrirCarnet} />
    </GardePlanete>
  );
}
