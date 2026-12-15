import { FICHIERS_VOIX_DARK, priseDark, texteDark, type CleVoixDarkKami } from '../../../shared/renaissance/repliques-dark';
export { FICHIERS_VOIX_DARK, type CleVoixDarkKami };
import {
  normaliserRythmeKami,
  pauseEntreSegments,
  preparerParoleKami,
  prosodieDarkKami,
  prosodieKami,
  type EmotionKami,
  type RythmeKami,
  type SegmentKami,
} from '../../../shared/parole-kami';
import { isStudioSoundEnabled } from './sound';

// Un seul canal de parole pour les deux planètes et Sakura.
// Chaque appel reçoit son propre arrêt : démonter l'ancien locuteur ne coupe pas le suivant.
let arretCourant: (() => void) | null = null;
/** Le fichier que Kami ou Dark Kami est en train de dire (pour couper seulement la voix d'une dimension qu'on quitte). */
let fichierCourant: string | null = null;
let arretCarillon: (() => void) | null = null;

/** Carillon cristallin pentatonique kawaii quand Planète Kami prend la parole */
export function jouerCarillonKawaii(longueur = 3) {
  try {
    arretCarillon?.();
    if (!isStudioSoundEnabled() || document.hidden || arretCourant) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];
    const nb = Math.min(7, Math.max(2, longueur));
    for (let i = 0; i < nb; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      const freq = notes[(i * 2 + Math.floor(Math.random() * 2)) % notes.length]!;
      const start = ctx.currentTime + i * 0.062;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.05, start + 0.052);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.048, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.105);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.115);
    }
    let ferme = false;
    const fermer = () => {
      if (ferme) return;
      ferme = true;
      clearTimeout(timer);
      window.removeEventListener('kami-studio-sound-change', surSon);
      document.removeEventListener('visibilitychange', surVisibilite);
      if (arretCarillon === fermer) arretCarillon = null;
      void ctx.close().catch(() => {});
    };
    const surSon = () => { if (!isStudioSoundEnabled()) fermer(); };
    const surVisibilite = () => { if (document.hidden) fermer(); };
    const timer = setTimeout(fermer, nb * 85 + 220);
    arretCarillon = fermer;
    window.addEventListener('kami-studio-sound-change', surSon);
    document.addEventListener('visibilitychange', surVisibilite);
  } catch {
    /* Audio bloqué ou indisponible */
  }
}

/** Accord grave d'obsidienne dorée quand Dark Kami prend la parole */
export function jouerAccordEclipse() {
  try {
    arretCarillon?.();
    if (!isStudioSoundEnabled() || document.hidden || arretCourant) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [196.0, 293.66, 369.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = ctx.currentTime + i * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.036, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.19);
    });
    const timer = setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 340);
    arretCarillon = () => {
      clearTimeout(timer);
      void ctx.close().catch(() => {});
    };
  } catch {
    /* Audio bloqué */
  }
}

export type CleVoixKami =
  | 'bienvenue'
  | 'balade-1'
  | 'balade-2'
  | 'balade-3'
  | 'balade-4'
  | 'zero-hz'
  | 'max-hz'
  | 'glace'
  | 'nexus'
  | 'clair'
  | 'sombre'
  | 'bleu'
  | 'rouge'
  | 'palette-sakura'
  | 'palette-emeraude'
  | 'palette-amethyste'
  | 'palette-ambre'
  | 'cutout'
  | 'layout'
  | 'mapping'
  | 'titre'
  | 'aide'
  | 'planete-bonjour'
  | 'planete-trouve-exact'
  | 'planete-trouve-proche'
  | 'planete-cutout'
  | 'planete-layout'
  | 'planete-mapping'
  | 'planete-profil'
  | 'planete-france'
  | 'planete-teletravail'
  | 'planete-recentes'
  | 'planete-tout'
  | 'planete-aucun'
  | 'planete-site'
  | 'planete-ile-posecle'
  | 'planete-ile-visite'
  | 'planete-chatouille'
  | 'eden-bienvenue'
  | 'pantin-bravo'
  | 'duel_kami_1'
  | 'duel_kami_2';

const fichiersDarkSet = new Set<string>(FICHIERS_VOIX_DARK);

/** Choisit automatiquement le fichier vocal neural kawaii le plus adapté au texte ou à l'intention */
export function choisirCleVoixKami(texte: string, defaut: CleVoixKami = 'planete-trouve-exact'): CleVoixKami {
  const q = texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (q.includes('sanctuaire') || q.includes('sakura') || q.includes('cerisier') || q.includes('eden')) {
    return 'eden-bienvenue';
  }
  if (q.includes('pantin') || q.includes('bravo animatrice') || q.includes('trois poses cles')) {
    return 'pantin-bravo';
  }
  if (q.includes('chatouille')) return 'planete-chatouille';
  if (q.includes('pour ton site') || q.includes('code source') || q.includes('m’en occupe avec toi') || q.includes("m'en occupe avec toi")) {
    return 'planete-site';
  }
  if (q.includes('toutes les offres') || q.includes('montre-moi tout') || q.includes('tout voir') || q.includes('de retour en orbite')) {
    return 'planete-tout';
  }
  if (q.includes('cut-out') || q.includes('cut out') || q.includes('harmony') || q.includes('rigging') || q.includes('wakfu')) {
    return 'planete-cutout';
  }
  if (q.includes('layout') || q.includes('posing') || q.includes('storyboard') || q.includes('bestiale') || q.includes('tyler cross')) {
    return 'planete-layout';
  }
  if (q.includes('mapping') || q.includes('cabaret') || q.includes('krokis') || q.includes('motion')) {
    return 'planete-mapping';
  }
  if (q.includes('teletravail') || q.includes('hybride') || q.includes('distance')) {
    return 'planete-teletravail';
  }
  if (q.includes('france') || q.includes('paris') || q.includes('lille') || q.includes('nantes') || q.includes('angouleme') || q.includes('lyon')) {
    return 'planete-france';
  }
  if (q.includes('recente') || q.includes('nouvelle') || q.includes('veille')) {
    return 'planete-recentes';
  }
  if (q.includes('profil') || q.includes('pose cle') || q.includes('poses cles') || q.includes('70 %') || q.includes('correspondance')) {
    return 'planete-profil';
  }
  if (q.includes('aucune') || q.includes('pas trouve') || q.includes('plus proche')) {
    return 'planete-trouve-proche';
  }
  if (q.includes('dis-moi ce que tu cherches') || q.includes('coucou') || q.includes('bonjour') || q.includes('salut')) {
    return 'planete-bonjour';
  }
  return defaut;
}

export function choisirCleVoixDarkKami(texte: string): CleVoixDarkKami | undefined {
  return fichiersDarkSet.has(texte) ? texte as CleVoixDarkKami : priseDark(texte)?.cle;
}

/** Arrête toute voix en cours (neurale MP3 ou synthèse navigateur) */
export function arreterVoixKami() {
  arretCourant?.();
  arretCarillon?.();
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    /* silencieux */
  }
}

/**
 * Coupe la voix seulement si elle dit encore cette réplique. Sert quand on quitte une dimension :
 * la présentation de Sakura se tait, sans couper la voix de la dimension où l'on entre.
 */
export function arreterVoixKamiSi(cleOuTexte: CleVoixKami | string) {
  const fichier = fichierVoixKami(cleOuTexte);
  if (fichier && arretCourant && fichierCourant === fichier) arreterVoixKami();
}

function jouerFichierAudioNeural(
  dossier: 'kami-voix' | 'dark-voix',
  fichier: string,
  options?: {
    carillon?: 'kami' | 'dark' | false;
    vitesse?: number;
    onErreur?: (raison: RepliParoleKami) => void;
    onDebut?: () => void;
    onFin?: () => void;
  },
): () => void {
  if (!isStudioSoundEnabled() || document.hidden) {
    arreterVoixKami();
    options?.onFin?.();
    return () => {};
  }

  arreterVoixKami();
  if (options?.carillon === 'kami') {
    jouerCarillonKawaii(3);
  } else if (options?.carillon === 'dark') {
    jouerAccordEclipse();
  }

  let termine = false;
  let commence = false;
  let audio: HTMLAudioElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const surSon = () => { if (!isStudioSoundEnabled()) finir(); };
  const surVisibilite = () => { if (document.hidden) finir(); };
  const finir = () => {
    if (termine) return;
    termine = true;
    clearTimeout(timer);
    window.removeEventListener('kami-studio-sound-change', surSon);
    document.removeEventListener('visibilitychange', surVisibilite);
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
      audio.pause();
      try { audio.currentTime = 0; } catch { /* média pas encore chargé */ }
    }
    if (arretCourant === finir) { arretCourant = null; fichierCourant = null; arretCarillon?.(); }
    options?.onFin?.();
  };
  const erreur = (raison: RepliParoleKami) => {
    if (termine) return;
    finir();
    options?.onErreur?.(raison);
  };
  const debut = () => {
    if (termine || arretCourant !== finir) { audio?.pause(); return; }
    if (!isStudioSoundEnabled() || document.hidden) { finir(); return; }
    if (!commence) { commence = true; options?.onDebut?.(); }
  };
  arretCourant = finir;
  fichierCourant = fichier;
  window.addEventListener('kami-studio-sound-change', surSon);
  document.addEventListener('visibilitychange', surVisibilite);
  try {
    // Les mêmes noms existaient avec d’autres paroles dans le cache du château.
    const version = dossier === 'dark-voix' ? '?v=dk-20261213' : '';
    const src = `${import.meta.env.BASE_URL}audio/${dossier}/${fichier}.mp3${version}`;
    audio = new Audio(src);
    audio.preload = 'auto';
    if (options?.vitesse) {
      audio.preservesPitch = true;
      audio.playbackRate = options.vitesse;
    }
    audio.onended = finir;
    audio.onerror = () => erreur('erreur');
    audio.onplaying = debut;
    timer = setTimeout(() => erreur('delai'), 30000);
    const p = audio.play();
    if (p !== undefined) void p.then(debut, e => erreur(e?.name === 'NotAllowedError' ? 'bloquee' : 'erreur'));
  } catch {
    erreur('erreur');
  }
  return finir;
}

/**
 * Fait parler Planète Kami avec sa vraie voix neurale kawaii (`fr-FR-EloiseNeural` +24Hz +10%).
 */
export function parlerVoixKami(
  cleOuTexte: CleVoixKami | string,
  options?: {
    forcer?: boolean;
    carillon?: boolean;
    onDebut?: () => void;
    onFin?: () => void;
  },
): () => void {
  const fichier = fichierVoixKami(cleOuTexte);
  if (!fichier) {
    if (!isStudioSoundEnabled() || document.hidden) arreterVoixKami();
    options?.onFin?.();
    return () => {};
  }
  return jouerFichierAudioNeural('kami-voix', fichier, {
    carillon: options?.carillon === true ? 'kami' : false,
    onDebut: options?.onDebut,
    onFin: options?.onFin,
  });
}

export function parlerVoixDarkKami(
  cleOuTexte: CleVoixDarkKami | string,
  options?: {
    accord?: boolean;
    rythme?: RythmeKami;
    onDebut?: () => void;
    onFin?: () => void;
    onErreur?: (raison: RepliParoleKami) => void;
  },
): () => void {
  const fichier = choisirCleVoixDarkKami(cleOuTexte);
  if (!fichier) {
    options?.onFin?.();
    return () => {};
  }
  const rythme = options?.rythme ?? lirePreferenceVoixLocale('dark').rythme;
  return jouerFichierAudioNeural('dark-voix', fichier, {
    carillon: options?.accord ? 'dark' : false,
    vitesse: rythme === 'pose' ? 0.92 : rythme === 'vivant' ? 1.07 : 1,
    onDebut: options?.onDebut,
    onFin: options?.onFin,
    onErreur: options?.onErreur,
  });
}

export interface EtapeJouteVocale {
  etape: number;
  total: number;
  locuteur: 'dark' | 'kami';
  texte: string;
}

const SCRIPT_JOUTE_KAMI_DARK: ReadonlyArray<{
  locuteur: 'dark' | 'kami';
  cle: string;
  texte: string;
}> = [
  {
    locuteur: 'dark',
    cle: 'duel-dark-1',
    texte: texteDark('duel-dark-1'),
  },
  {
    locuteur: 'kami',
    cle: 'duel_kami_1',
    texte:
      'Ne fais pas ton grognon Dark Kami ! On a gardé ses préférences dans le carnet, et toutes les portes du Château vivant sont prêtes !',
  },
  {
    locuteur: 'dark',
    cle: 'duel-dark-2',
    texte: texteDark('duel-dark-2'),
  },
  {
    locuteur: 'kami',
    cle: 'duel_kami_2',
    texte:
      'Hi hi, je savais bien que tu veillais sur elle en secret ! Allez Joanna, choisis ta planète ou franchis une porte du Château !',
  },
];

/* Scène à deux voix déclenchée uniquement par le bouton de joute. */
export function jouerJouteKamiDark(callbacks?: {
  onTour?: (info: EtapeJouteVocale) => void;
  onFin?: () => void;
}): () => void {
  if (!isStudioSoundEnabled() || (typeof document !== 'undefined' && document.hidden)) {
    callbacks?.onFin?.();
    return () => {};
  }
  let annule = false;
  let stopActuel: (() => void) | null = null;
  let timerPause: ReturnType<typeof setTimeout> | undefined;
  const verifier = () => { if (!isStudioSoundEnabled() || document.hidden) annuler(); };
  const annuler = () => {
    if (annule) return;
    annule = true;
    clearTimeout(timerPause);
    window.removeEventListener('kami-studio-sound-change', verifier);
    document.removeEventListener('visibilitychange', verifier);
    stopActuel?.();
    callbacks?.onFin?.();
  };
  const lancerEtape = (idx: number) => {
    if (annule) return;
    const ligne = SCRIPT_JOUTE_KAMI_DARK[idx];
    if (!ligne) { annuler(); return; }
    callbacks?.onTour?.({
      etape: idx + 1, total: SCRIPT_JOUTE_KAMI_DARK.length,
      locuteur: ligne.locuteur, texte: ligne.texte,
    });
    const jouer = ligne.locuteur === 'dark' ? parlerVoixDarkKami : parlerVoixKami;
    stopActuel = jouer(ligne.cle, {
      onFin: () => {
        if (annule) return;
        timerPause = setTimeout(() => lancerEtape(idx + 1), 240);
      },
    });
  };
  window.addEventListener('kami-studio-sound-change', verifier);
  document.addEventListener('visibilitychange', verifier);
  lancerEtape(0);
  return annuler;
}

/** Inventaire réel : pas de 404 ni de confirmation vocale inventée pour une clé inconnue. */
export const FICHIERS_VOIX_KAMI = [
  'aide', 'bienvenue', 'boost_infini', 'duel_kami_1', 'duel_kami_2', 'eden-bienvenue',
  'filtre_cutout', 'filtre_layout', 'filtre_lille', 'filtre_mapping', 'filtre_tout',
  'mode_clair', 'mode_glace', 'mode_sombre', 'nexus_bleu', 'nexus_rouge', 'palette_argent',
  'palette_aurore', 'palette_braise', 'palette_elfique', 'palette_nuit', 'palette_sakura',
  'pantin-bravo', 'planete-aucun', 'planete-bonjour', 'planete-chatouille', 'planete-cutout',
  'planete-france', 'planete-ile-posecle', 'planete-ile-visite', 'planete-layout',
  'planete-mapping', 'planete-profil', 'planete-recentes', 'planete-site',
  'planete-teletravail', 'planete-tout', 'planete-trouve-exact', 'planete-trouve-proche',
  'rappel_code', 'titre_modifie', 'zero_hz',
] as const;

const fichiers = new Set<string>(FICHIERS_VOIX_KAMI);
const alias: Readonly<Record<string, string>> = {
  'zero-hz': 'zero_hz', 'max-hz': 'boost_infini', glace: 'mode_glace', clair: 'mode_clair',
  sombre: 'mode_sombre', bleu: 'nexus_bleu', rouge: 'nexus_rouge', nexus: 'nexus_bleu',
  'palette-sakura': 'palette_sakura', 'palette-emeraude': 'palette_elfique',
  'palette-amethyste': 'palette_nuit', 'palette-ambre': 'palette_braise',
  'balade-1': 'rappel_code', 'balade-2': 'planete-bonjour',
  'balade-3': 'aide', 'balade-4': 'planete-recentes',
  cutout: 'filtre_cutout', layout: 'filtre_layout',
  mapping: 'filtre_mapping', titre: 'titre_modifie',
};

export function fichierVoixKami(cleOuTexte: string): string | null {
  if (fichiers.has(cleOuTexte)) return cleOuTexte;
  if (Object.hasOwn(alias, cleOuTexte)) return alias[cleOuTexte]!;
  if (/^[a-z0-9_-]+$/i.test(cleOuTexte)) return null;
  return choisirCleVoixKami(cleOuTexte);
}

export type EtatParoleKami = 'attente' | 'parle' | 'pause' | 'termine' | 'texte';
export type RepliParoleKami = 'indisponible' | 'sans-voix' | 'bloquee' | 'delai' | 'erreur';

export interface EvenementParoleKami {
  etat: EtatParoleKami;
  emotion: EmotionKami;
  index: number;
  raison?: RepliParoleKami;
}

function scoreQualiteVoix(v: SpeechSynthesisVoice): number {
  let s = 0;
  if (/natural|neural|online/i.test(v.name)) s += 100;
  if (/remy|henri|vivienne|denise|eloise/i.test(v.name)) s += 60;
  if (/google/i.test(v.name)) s += 45;
  if (/thomas|amelie|audrey|aurelie/i.test(v.name)) s += 25;
  if (/hortense|paul|hedda|desktop/i.test(v.name)) s -= 40;
  if (v.default) s += 5;
  return s;
}

/**
 * Retourne toutes les voix françaises disponibles en classant EN TÊTE les voix Neurales / Natural
 * (Microsoft Remy/Henri/Denise Online Natural, Google français, Apple) avant les anciennes voix SAPI5 Desktop.
 */
export function voixFrancaisesLocales(): SpeechSynthesisVoice[] {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    return window.speechSynthesis
      .getVoices()
      .filter(v => /^fr(?:[-_]|$)/i.test(v.lang))
      .sort((a, b) => scoreQualiteVoix(b) - scoreQualiteVoix(a) || a.name.localeCompare(b.name, 'fr'));
  } catch {
    return [];
  }
}

/** Vérifie s'il existe une vraie voix masculine neurale (non-SAPI5 robotique) dans le navigateur */
export function trouverVoixMasculineNeurale(
  catalogue: readonly SpeechSynthesisVoice[],
  uri?: string,
): SpeechSynthesisVoice | undefined {
  if (uri) {
    const exacte = catalogue.find(v => v.voiceURI === uri);
    if (exacte) return exacte;
  }
  return catalogue.find(
    v =>
      /natural|neural/i.test(v.name) &&
      /remy|henri|yves|antoine|thierry|gerard|fabrice|jean/i.test(v.name),
  );
}

export interface ReglagesParoleLocale {
  emotion?: EmotionKami;
  voixURI?: string;
  rythme?: RythmeKami;
  onExtrait?: () => void;
  onEtat?: (evenement: EvenementParoleKami) => void;
}

export interface PreferenceVoixLocale {
  voixURI: string;
  rythme: RythmeKami;
  autoParole?: boolean;
}

const CLE_PREF_KAMI = 'kami-voix-locale-v1';
const CLE_PREF_DARK = 'kami-voix-dark-v1';

export function lirePreferenceVoixLocale(persona: 'kami' | 'dark' = 'kami'): PreferenceVoixLocale {
  try {
    const brut = localStorage.getItem(persona === 'dark' ? CLE_PREF_DARK : CLE_PREF_KAMI);
    if (!brut) return { voixURI: '', rythme: 'naturel', autoParole: true };
    const j = JSON.parse(brut) as { voixURI?: unknown; rythme?: unknown; autoParole?: unknown };
    return {
      voixURI: typeof j.voixURI === 'string' ? j.voixURI : '',
      rythme: normaliserRythmeKami(j.rythme),
      autoParole: j.autoParole !== false,
    };
  } catch {
    return { voixURI: '', rythme: 'naturel', autoParole: true };
  }
}

export function ecrirePreferenceVoixLocale(persona: 'kami' | 'dark', pref: PreferenceVoixLocale): void {
  try {
    localStorage.setItem(
      persona === 'dark' ? CLE_PREF_DARK : CLE_PREF_KAMI,
      JSON.stringify({
        voixURI: pref.voixURI,
        rythme: normaliserRythmeKami(pref.rythme),
        autoParole: pref.autoParole !== false,
      }),
    );
  } catch {
    /* stockage indisponible */
  }
}

export interface InterpretationLocale {
  choisir: (catalogue: readonly SpeechSynthesisVoice[], uri?: string) => SpeechSynthesisVoice | undefined;
  prosodie: (emotion: EmotionKami, rythme?: RythmeKami) => { rate: number; pitch: number };
}

const INTERPRETATION_PLANETE: InterpretationLocale = {
  choisir: (catalogue, uri) => {
    if (uri) {
      const exacte = catalogue.find(v => v.voiceURI === uri);
      if (exacte) return exacte;
    }
    const neuraleFemme = catalogue.find(
      v => /natural|neural|google/i.test(v.name) && !/remy|henri|yves|antoine|paul|thomas/i.test(v.name),
    );
    if (neuraleFemme) return neuraleFemme;
    const douce = catalogue.find(v =>
      /eloise|vivienne|denise|amelie|audrey|aurelie|julie|marie|lea|chloe|celeste|brigitte|female|femme/i.test(v.name),
    );
    return douce ?? catalogue[0];
  },
  prosodie: prosodieKami,
};

// Les réponses libres peuvent contenir une note du carnet. Uniquement les voix sur l’appareil.
export function voixLocalesDark(): SpeechSynthesisVoice[] {
  return voixFrancaisesLocales().filter(v => v.localService === true);
}

/**
 * Retourne les `voiceURI` français locaux classés par priorité pour Dark Kami
 * (préférence enregistrée en premier, puis voix masculine neurale/naturelle, puis locales françaises).
 * Renvoie un tableau vide si le son du château est coupé ou si aucune voix locale n'est disponible.
 */
export function urisPreferees(
  voixDisponibles?: readonly SpeechSynthesisVoice[],
  prefURI?: string,
  respecterMuet = true,
): string[] {
  if (respecterMuet && !isStudioSoundEnabled()) return [];
  const source = (voixDisponibles ?? voixLocalesDark()).filter(
    v => v.localService === true && /^fr\b/i.test(v.lang),
  );
  if (source.length === 0) return [];
  const ordonnees: SpeechSynthesisVoice[] = [];
  const ajouter = (v?: SpeechSynthesisVoice) => {
    if (v && !ordonnees.some(x => x.voiceURI === v.voiceURI)) ordonnees.push(v);
  };
  const uriChoisie = prefURI ?? lirePreferenceVoixLocale('dark').voixURI;
  if (uriChoisie) ajouter(source.find(v => v.voiceURI === uriChoisie));
  ajouter(trouverVoixMasculineNeurale(source));
  for (const v of source) {
    if (/\b(r[eé]my|henri|thomas|nicolas|antoine|xavier|aur[eé]lien)\b/i.test(v.name) && !/desktop/i.test(v.name)) {
      ajouter(v);
    }
  }
  for (const v of source) ajouter(v);
  return ordonnees.map(v => v.voiceURI);
}

const INTERPRETATION_DARK: InterpretationLocale = {
  choisir: (catalogue, uri) => {
    const locales = catalogue.filter(v => v.localService === true);
    const uris = urisPreferees(locales, uri, false);
    const premiere = uris[0];
    return premiere ? locales.find(v => v.voiceURI === premiere) : undefined;
  },
  prosodie: prosodieDarkKami,
};

/**
 * Lecture vocale de Planète Kami : privilégie les voix neurales du navigateur ou sa vraie voix MP3 `EloiseNeural`.
 */
export function parlerReponseKami(texte: string, options: ReglagesParoleLocale = {}): () => void {
  const pref = lirePreferenceVoixLocale('kami');
  const disponibles = voixFrancaisesLocales();
  const aVoixNeurale = disponibles.some(v => /natural|neural|google/i.test(v.name));
  if (!pref.voixURI && !options.voixURI && !aVoixNeurale) {
    const emotion = options.emotion ?? 'douce';
    return parlerVoixKami(choisirCleVoixKami(texte), {
      onDebut: () => options.onEtat?.({ etat: 'parle', emotion, index: 0 }),
      onFin: () => options.onEtat?.({ etat: 'termine', emotion, index: texte.length }),
    });
  }
  return parlerTexteLocal(
    texte,
    {
      ...options,
      voixURI: options.voixURI ?? pref.voixURI,
      rythme: options.rythme ?? pref.rythme,
    },
    INTERPRETATION_PLANETE,
  );
}

/**
 * Lecture fidèle ou réplique enregistrée avec les détails visibles à l'écran.
 * Un mot isolé dans une offre ou dans le carnet ne peut pas déclencher un autre dialogue.
 */
export function parlerReponseDarkKami(texte: string, options: ReglagesParoleLocale = {}): () => void {
  const pref = lirePreferenceVoixLocale('dark');
  const voixURI = options.voixURI ?? pref.voixURI;
  const rythme = options.rythme ?? pref.rythme;
  const emotion = options.emotion ?? 'douce';
  const prise = priseDark(texte);
  const locales = voixLocalesDark();
  // Pour une réponse variable, lire aussi la suite si l'appareil sait la prononcer.
  if (!prise || (prise.partielle && locales.length > 0) || (voixURI && locales.some(v => v.voiceURI === voixURI))) {
    return parlerTexteLocal(texte, { ...options, voixURI, rythme }, INTERPRETATION_DARK);
  }
  return parlerVoixDarkKami(prise.cle, {
    rythme,
    onDebut: () => {
      if (prise.partielle) options.onExtrait?.();
      options.onEtat?.({ etat: 'parle', emotion, index: 0 });
    },
    onFin: () => options.onEtat?.({ etat: 'termine', emotion, index: texteDark(prise.cle).length }),
    onErreur: raison => options.onEtat?.({ etat: 'texte', emotion, index: 0, raison }),
  });
}

export function parlerTexteLocal(
  texte: string,
  options: ReglagesParoleLocale,
  interpretation: InterpretationLocale,
): () => void {
  arreterVoixKami();
  const emotion = options.emotion ?? 'douce';
  const segments = preparerParoleKami(texte, emotion);
  let termine = false;
  let synth: SpeechSynthesis | null = null;
  let enonce: SpeechSynthesisUtterance | null = null;
  let segment: SegmentKami | undefined;
  let position = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let voix: SpeechSynthesisVoice | undefined;
  let verificationVoix: ReturnType<typeof setInterval> | undefined;

  const notifier = (etat: EtatParoleKami, raison?: RepliParoleKami, index = segment?.debut ?? 0) =>
    options.onEtat?.({ etat, emotion: segment?.emotion ?? emotion, index, ...(raison ? { raison } : {}) });

  const nettoyerEnonce = () => {
    if (enonce) {
      enonce.onstart = enonce.onend = enonce.onerror = enonce.onboundary = enonce.onpause = enonce.onresume = null;
    }
  };

  const finir = (etat: 'termine' | 'texte' = 'termine', raison?: RepliParoleKami) => {
    if (termine) return;
    termine = true;
    clearTimeout(timer);
    clearInterval(verificationVoix);
    synth?.removeEventListener('voiceschanged', choisir);
    if (typeof window !== 'undefined') window.removeEventListener('kami-studio-sound-change', surSon);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', surVisibilite);
    nettoyerEnonce();
    if (arretCourant === arreter) {
      arretCourant = null;
      fichierCourant = null;
      try {
        if (enonce) synth?.cancel();
      } catch {
        /* moteur indisponible */
      }
    }
    enonce = null;
    notifier(etat, raison);
  };

  const arreter = () => finir();
  const autorise = () => typeof document !== 'undefined' && !document.hidden && isStudioSoundEnabled();
  const surSon = () => {
    if (!autorise()) finir();
  };
  const surVisibilite = () => {
    if (!autorise()) finir();
  };
  const surveiller = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => finir('texte', 'delai'), ms);
  };

  const suivant = () => {
    if (termine || arretCourant !== arreter) return;
    if (!autorise()) {
      finir();
      return;
    }
    segment = segments[position++];
    if (!segment) {
      finir();
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(segment.texte);
      enonce = u;
      u.voice = voix!;
      u.lang = voix!.lang;
      u.volume = 1;
      Object.assign(u, interpretation.prosodie(segment.emotion, options.rythme));
      const actuel = () => !termine && arretCourant === arreter && enonce === u;
      let enLecture = false;
      const lecture = () => {
        if (!actuel()) return;
        if (!autorise()) {
          finir();
          return;
        }
        enLecture = true;
        surveiller(Math.max(12000, (u.text.length * 180) / Math.max(0.5, u.rate)));
        notifier('parle');
      };
      u.onstart = lecture;
      u.onresume = lecture;
      u.onpause = () => {
        if (actuel()) {
          enLecture = false;
          surveiller(60000);
          notifier('pause');
        }
      };
      u.onboundary = e => {
        if (actuel() && enLecture && autorise()) {
          notifier('parle', undefined, segment!.debut + Math.max(0, Math.min(u.text.length, e.charIndex)));
        }
      };
      u.onend = () => {
        if (!actuel()) return;
        clearTimeout(timer);
        nettoyerEnonce();
        enonce = null;
        if (position >= segments.length) {
          finir();
          return;
        }
        notifier('attente');
        const silence = pauseEntreSegments(segment!, options.rythme);
        if (silence) timer = setTimeout(suivant, silence);
        else suivant();
      };
      u.onerror = e => {
        if (actuel()) finir('texte', e.error === 'not-allowed' ? 'bloquee' : 'erreur');
      };
      surveiller(6000);
      synth!.speak(u);
      if (synth!.paused) synth!.resume();
    } catch {
      finir('texte', 'erreur');
    }
  };

  const choisir = () => {
    if (termine || enonce) return;
    const disponibles = voixFrancaisesLocales();
    const proposee = interpretation.choisir(disponibles, options.voixURI);
    voix = disponibles.find(v => v === proposee);
    if (!voix) return;
    clearTimeout(timer);
    clearInterval(verificationVoix);
    synth?.removeEventListener('voiceschanged', choisir);
    suivant();
  };

  if (!autorise() || !segments.length) {
    finir();
    return arreter;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    finir('texte', 'indisponible');
    return arreter;
  }
  arretCourant = arreter;
  fichierCourant = null;
  try {
    synth = window.speechSynthesis;
    window.addEventListener('kami-studio-sound-change', surSon);
    document.addEventListener('visibilitychange', surVisibilite);
    synth.addEventListener('voiceschanged', choisir);
    notifier('attente');
    timer = setTimeout(() => finir('texte', 'sans-voix'), 1200);
    verificationVoix = setInterval(choisir, 250);
    choisir();
  } catch {
    finir('texte', 'indisponible');
  }
  return arreter;
}

export function libelleRepliParole(raison?: RepliParoleKami): string {
  switch (raison) {
    case 'sans-voix':
      return 'Aucune voix compatible sur cet appareil. La réponse reste à l’écran.';
    case 'bloquee':
      return 'Lecture vocale bloquée par le navigateur : touche à nouveau « Voix ».';
    case 'indisponible':
      return 'Synthèse vocale locale indisponible sur ce navigateur.';
    default:
      return 'Réponse affichée à l’écrit.';
  }
}
