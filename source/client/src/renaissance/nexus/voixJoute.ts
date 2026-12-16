import { lignes, type Camp, type Ligne } from './repliques';

export function paireLocale(voix: readonly SpeechSynthesisVoice[]) {
  // localService est l'indication du moteur. Aucune synthèse en ligne de secours.
  const locales = voix.filter(
    (v) =>
      v.localService === true && /^fr([-_]|$)/i.test(v.lang) && !/online|réseau|network|cloud/i.test(v.name),
  );
  const grave = /paul|henri|thomas|françois|remy|rémy|daniel|nicolas|jacques|antoine|liam|louis|yves/i;
  const claire =
    /julie|hortense|audrey|amelie|amélie|eloise|éloïse|denise|marie|aurelie|aurélie|celine|céline|chloé|siri.*(femme|female)/i;
  const kami =
    locales.find((v) => claire.test(v.name)) ?? locales.find((v) => !grave.test(v.name)) ?? locales[0];
  if (!kami) return null;
  const nom = (s: string) =>
    s
      .toLowerCase()
      .replace(/\(.*?\)|\b(premium|enhanced|compact|améliorée?|standard|desktop)\b/g, '')
      .trim();
  const autres = locales.filter((v) => v.voiceURI !== kami.voiceURI && nom(v.name) !== nom(kami.name));
  const dark = autres.find((v) => grave.test(v.name)) ?? autres[0];
  return dark ? { kami, dark } : null;
}
function voixLocales() {
  try {
    return paireLocale(window.speechSynthesis.getVoices());
  } catch {
    return null;
  }
}
export const raisonVoix = 'Texte seul · deux voix locales françaises requises';
export function etatVoix(son: boolean) {
  if (!son) return 'Texte seul · son coupé';
  return voixLocales() ? 'Deux voix locales' : raisonVoix;
}
export function declamer(
  ligne: Ligne,
  son: boolean,
  fin: () => void,
  etat: (texte: string) => void,
  debut: () => void,
) {
  let stop = false,
    lance = false,
    actif = false;
  let minuterie: ReturnType<typeof setTimeout>;
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  const voix = son && voixLocales();
  const courte = ligne.texte.length;
  const lecture = Math.max(2100, Math.min(5300, 900 + courte * 51));
  function annuler() {
    if (stop) return;
    stop = true;
    clearTimeout(minuterie);
    if (actif) {
      actif = false;
      synth?.cancel();
    }
  }
  function finir() {
    if (stop) return;
    actif = false;
    annuler();
    fin();
  }
  function animer() {
    if (lance) return;
    lance = true;
    debut();
  }
  function muet(message: string) {
    if (stop) return;
    clearTimeout(minuterie);
    if (actif) {
      actif = false;
      synth?.cancel();
    }
    etat(message);
    animer();
    minuterie = setTimeout(finir, lecture);
  }
  if (!voix || !synth || typeof SpeechSynthesisUtterance === 'undefined') {
    muet(son ? raisonVoix : 'Texte seul · son coupé');
    return annuler;
  }
  try {
    const phrase = new SpeechSynthesisUtterance(ligne.texte);
    const voixIncarnée = voix[ligne.camp];
    phrase.voice = voixIncarnée;
    phrase.lang = voixIncarnée.lang;
    const rapide = ['vif', 'en colère', 'triomphant'].includes(ligne.humeur);
    const retenu = ['blessé', 'tendre'].includes(ligne.humeur);
    phrase.rate = (ligne.camp === 'kami' ? 1.04 : 0.95) + (rapide ? 0.085 : retenu ? -0.07 : 0);
    phrase.volume = 0.9;
    phrase.onstart = () => {
      if (!actif || stop) return;
      clearTimeout(minuterie);
      etat('Voix locale · ' + voixIncarnée.name);
      animer();
      minuterie = setTimeout(() => muet('Texte seul · lecture interrompue'), 14000);
    };
    phrase.onend = () => {
      if (actif && lance) finir();
    };
    phrase.onerror = () => {
      if (actif) muet('Texte seul · lecture indisponible');
    };
    actif = true;
    minuterie = setTimeout(() => muet('Texte seul · voix sans réponse'), 1700);
    synth.speak(phrase);
  } catch {
    muet('Texte seul · synthèse indisponible');
  }
  return annuler;
}

const derniere = new Map<string, string>();
function phraseUnique(
  qui: Camp,
  son: boolean,
  moment: 'choix' | 'fusion',
  fin: () => void,
  signaler?: (message: string) => void,
) {
  const cle = qui + moment;
  const variantes = lignes().filter(
    (l) => l.camp === qui && l.moment === moment && l.texte !== derniere.get(cle),
  );
  const ligne = variantes[Math.floor(Math.random() * variantes.length)]!;
  derniere.set(cle, ligne.texte);
  const etat = etatVoix(son);
  const arreter = declamer(ligne, son, fin, signaler ?? (() => {}), () => {});
  return { texte: ligne.texte, etat, arreter };
}
export function voixChoix(
  qui: Camp,
  son: boolean,
  fin: () => void = () => {},
  signaler?: (message: string) => void,
) {
  return phraseUnique(qui, son, 'choix', fin, signaler);
}
export function voixFusion(
  qui: Camp,
  son: boolean,
  fin: () => void = () => {},
  signaler?: (message: string) => void,
) {
  return phraseUnique(qui, son, 'fusion', fin, signaler);
}
