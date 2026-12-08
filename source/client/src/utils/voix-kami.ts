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
/** Le fichier que Kami est en train de dire (pour couper seulement la voix d'une dimension qu'on quitte). */
let fichierCourant: string | null = null;
let arretCarillon: (() => void) | null = null;

/** Carillon cristallin pentatonique kawaii quand Kami prend la parole */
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
  | 'pantin-bravo';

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
  if (q.includes('dis-moi ce que tu cherches') || q.includes('coucou') || q.includes('bonjour')) {
    return 'planete-bonjour';
  }
  return defaut;
}

/** Arrête toute voix en cours (neurale ou synthèse navigateur) */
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

/**
 * Fait parler Kami avec sa vraie voix neurale kawaii (fr-FR-EloiseNeural +24Hz +10%).
 * Identique sur la petite planète baladeuse, la grande Planète Kami et le Sanctuaire Sakura.
 */
export function parlerVoixKami(
  cleOuTexte: CleVoixKami | string,
  options?: {
    forcer?: boolean;
    carillon?: boolean;
    onDebut?: () => void;
    onFin?: () => void;
  },
) : () => void {
  // « Relire » peut outrepasser le silence propre au personnage, jamais le bouton Son coupé.
  if (!isStudioSoundEnabled() || document.hidden) {
    arreterVoixKami();
    options?.onFin?.();
    return () => {};
  }

  const fichier = fichierVoixKami(cleOuTexte);
  if (!fichier) { options?.onFin?.(); return () => {}; }

  arreterVoixKami();
  if (options?.carillon === true) {
    jouerCarillonKawaii(3);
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
  const debut = () => {
    // Une promesse play() de l'ancien locuteur peut se résoudre après son remplacement.
    if (termine || arretCourant !== finir) { audio?.pause(); return; }
    if (!isStudioSoundEnabled() || document.hidden) { finir(); return; }
    if (!commence) { commence = true; options?.onDebut?.(); }
  };
  arretCourant = finir;
  fichierCourant = fichier;
  window.addEventListener('kami-studio-sound-change', surSon);
  document.addEventListener('visibilitychange', surVisibilite);
  try {
    const src = `${import.meta.env.BASE_URL}audio/kami-voix/${fichier}.mp3`;
    audio = new Audio(src);
    audio.preload = 'auto';
    audio.onended = finir;
    audio.onerror = finir;
    audio.onplaying = debut;
    timer = setTimeout(finir, 30000);
    const p = audio.play();
    if (p !== undefined) void p.then(debut, finir);
  } catch {
    finir();
  }
  return finir;
}

/** Inventaire réel : pas de 404 ni de confirmation vocale inventée pour une clé inconnue. */
export const FICHIERS_VOIX_KAMI = [
  'aide', 'bienvenue', 'boost_infini', 'eden-bienvenue', 'filtre_cutout', 'filtre_layout',
  'filtre_lille', 'filtre_mapping', 'filtre_tout', 'mode_clair', 'mode_glace', 'mode_sombre',
  'nexus_bleu', 'nexus_rouge', 'palette_argent', 'palette_aurore', 'palette_braise',
  'palette_elfique', 'palette_nuit', 'palette_sakura', 'pantin-bravo', 'planete-aucun',
  'planete-bonjour', 'planete-chatouille', 'planete-cutout', 'planete-france',
  'planete-ile-posecle', 'planete-ile-visite', 'planete-layout', 'planete-mapping',
  'planete-profil', 'planete-recentes', 'planete-site', 'planete-teletravail', 'planete-tout',
  'planete-trouve-exact', 'planete-trouve-proche', 'rappel_code', 'titre_modifie', 'zero_hz',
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

/**
 * Seules les voix françaises locales installées sur l'appareil (`localService === true`) sont retenues :
 * aucun envoi du texte à un serveur distant et aucune voix étrangère lisant du français avec un accent robotique.
 */
export function voixFrancaisesLocales(): SpeechSynthesisVoice[] {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    return window.speechSynthesis
      .getVoices()
      .filter(v => v.localService === true && /^fr(?:[-_]|$)/i.test(v.lang))
      .sort((a, b) => Number(b.default) - Number(a.default) || a.name.localeCompare(b.name, 'fr'));
  } catch {
    return [];
  }
}

export interface ReglagesParoleLocale {
  emotion?: EmotionKami;
  voixURI?: string;
  rythme?: RythmeKami;
  onEtat?: (evenement: EvenementParoleKami) => void;
}

export interface PreferenceVoixLocale {
  voixURI: string;
  rythme: RythmeKami;
}

const CLE_PREF_KAMI = 'kami-voix-locale-v1';
const CLE_PREF_DARK = 'kami-voix-dark-v1';

export function lirePreferenceVoixLocale(persona: 'kami' | 'dark' = 'kami'): PreferenceVoixLocale {
  try {
    const brut = localStorage.getItem(persona === 'dark' ? CLE_PREF_DARK : CLE_PREF_KAMI);
    if (!brut) return { voixURI: '', rythme: 'naturel' };
    const j = JSON.parse(brut) as { voixURI?: unknown; rythme?: unknown };
    return {
      voixURI: typeof j.voixURI === 'string' ? j.voixURI : '',
      rythme: normaliserRythmeKami(j.rythme),
    };
  } catch {
    return { voixURI: '', rythme: 'naturel' };
  }
}

export function ecrirePreferenceVoixLocale(persona: 'kami' | 'dark', pref: PreferenceVoixLocale): void {
  try {
    localStorage.setItem(
      persona === 'dark' ? CLE_PREF_DARK : CLE_PREF_KAMI,
      JSON.stringify({ voixURI: pref.voixURI, rythme: normaliserRythmeKami(pref.rythme) }),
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
    const douce = catalogue.find(v =>
      /eloise|denise|amelie|audrey|aurelie|julie|marie|lea|chloe|hortense|celeste|brigitte|female|femme/i.test(v.name),
    );
    return douce ?? catalogue[0];
  },
  prosodie: prosodieKami,
};

const INTERPRETATION_DARK: InterpretationLocale = {
  choisir: (catalogue, uri) => {
    if (uri) {
      const exacte = catalogue.find(v => v.voiceURI === uri);
      if (exacte) return exacte;
    }
    const grave = catalogue.find(v =>
      /thomas|nicolas|henri|paul|claude|antoine|remy|jerome|mathieu|lucas|male|homme/i.test(v.name),
    );
    return grave ?? catalogue[0];
  },
  prosodie: prosodieDarkKami,
};

/**
 * Lecture fidèle du texte dynamique de Planète Kami sur le canal vocal partagé.
 * Jamais de MP3 approximatif choisi par mot-clé : sans voix française locale, le texte écrit fait foi.
 */
export function parlerReponseKami(texte: string, options: ReglagesParoleLocale = {}): () => void {
  const pref = lirePreferenceVoixLocale('kami');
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

/** Lecture fidèle du texte dynamique de Dark Kami avec prosodie naturelle sobre (sans distorsion robotique). */
export function parlerReponseDarkKami(texte: string, options: ReglagesParoleLocale = {}): () => void {
  const pref = lirePreferenceVoixLocale('dark');
  return parlerTexteLocal(
    texte,
    {
      ...options,
      voixURI: options.voixURI ?? pref.voixURI,
      rythme: options.rythme ?? pref.rythme,
    },
    INTERPRETATION_DARK,
  );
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
      return 'Lecture écrite : aucune voix française locale n’est installée sur cet appareil.';
    case 'bloquee':
      return 'Lecture vocale bloquée par le navigateur : touche à nouveau « Voix ».';
    case 'indisponible':
      return 'Synthèse vocale locale indisponible sur ce navigateur (texte affiché fidèlement).';
    default:
      return 'Réponse affichée à l’écrit (sans voix synthétique de secours).';
  }
}
