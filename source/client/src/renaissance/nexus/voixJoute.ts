import { lignes, type Camp, type Ligne } from './repliques';

import prises from './prises.json';
import { jouerFichierAudioNeural, vitesseVoix } from '../../utils/voix-kami';

export function etatVoix(son: boolean) {
  return son ? 'Kami et Dark Kami' : 'Texte seul · son coupé';
}

export function declamer(
  ligne: Ligne,
  son: boolean,
  fin: () => void,
  etat: (texte: string) => void,
  debut: () => void,
) {
  const fichier = (prises as Record<string, string>)[ligne.camp + '|' + ligne.texte];
  let stop = false, commence = false;
  let minuterie: ReturnType<typeof setTimeout>;
  function texte() {
    etat(son ? 'Texte seul · lecture indisponible' : etatVoix(false));
    debut();
    minuterie = setTimeout(fin, Math.max(2100, Math.min(5300, 900 + ligne.texte.length * 51)));
  }
  let couper: (() => void) | undefined;
  if (!son || !fichier) texte();
  else couper = jouerFichierAudioNeural('nexus', fichier, {
    vitesse: vitesseVoix(ligne.camp),
    onDebut() {
      commence = true;
      etat(ligne.camp === 'kami' ? 'Kami' : 'Dark Kami');
      debut();
    },
    onFin() {
      if (!stop) commence ? fin() : texte();
    },
  });
  return () => {
    stop = true;
    clearTimeout(minuterie);
    couper?.();
  };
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
