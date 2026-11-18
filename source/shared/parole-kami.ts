import { VISAGES_KAMI, type EmotionKami } from './kami-soul/personnalite';
export type { EmotionKami } from './kami-soul/personnalite';
export interface SegmentKami { texte: string; debut: number; emotion: EmotionKami }
export type RythmeKami = 'pose' | 'naturel' | 'vivant';
export function normaliserRythmeKami(valeur: unknown): RythmeKami {
  return valeur === 'pose' || valeur === 'vivant' ? valeur : 'naturel';
}

/** Découpe sans réécrire, résumer ni perdre les chiffres, accents ou noms de studios. */
export function preparerParoleKami(texte: string, emotion: EmotionKami = 'douce'): SegmentKami[] {
  const segments: SegmentKami[] = [];
  let debut = 0;
  while (debut < texte.length) {
    const reste = texte.slice(debut);
    // Une ponctuation suivie d'une espace : ne coupe pas les décimaux ni les URL.
    // Conserve les titres et initiales avec le nom qui suit : pas de pause après « M. ».
    const fins = /[.!?…](?:[»”"']*)\s+/g;
    let phrase: RegExpExecArray | null;
    do {
      phrase = fins.exec(reste);
    } while (phrase && /(?:\b(?:M|Mme|Mlle|Dr|Pr|Me|St|Ste|etc)|\b[A-ZÀ-ÖØ-Þ])\.$/.test(reste.slice(0, phrase.index + 1)));
    let longueur = phrase ? phrase.index + phrase[0].length : reste.length;
    if (longueur > 180) {
      const fenetre = reste.slice(0, 180);
      const propositions = [...fenetre.matchAll(/[,;:]\s+/g)];
      const pause = propositions.at(-1);
      const espace = pause && pause.index! >= 90 ? pause.index! + pause[0].length - 1 : fenetre.lastIndexOf(' ');
      // Un mot/URL très long reste entier (pas de coupure de paire Unicode).
      longueur = espace > 0 ? espace + 1 : (reste.indexOf(' ') + 1 || reste.length);
    }
    const morceau = reste.slice(0, longueur);
    const origine = segments.length ? debut : 0;
    if (morceau.trim()) segments.push({ texte: texte.slice(origine, debut + longueur), debut: origine, emotion: /\?[»”"']*\s*$/.test(morceau) && (emotion === 'douce' || emotion === 'joyeuse') ? 'curieuse' : emotion });
    else if (segments.length) segments[segments.length - 1]!.texte += morceau;
    debut += longueur;
  }
  return segments;
}

/** Silence entre deux énoncés. Une limite de longueur sans ponctuation ne crée pas de pause. */
export function pauseEntreSegments(segment: SegmentKami, rythme: RythmeKami = 'naturel'): number {
  const fin = segment.texte.trimEnd().replace(/[»”"']+$/, '').trimEnd();
  const base = /[?!…]$/.test(fin) ? 155 : /[.]$/.test(fin) ? 115 : /[,;:]$/.test(fin) ? 55 : 0;
  const facteur = rythme === 'vivant' ? 0.85 : rythme === 'pose' ? 1.15 : 1;
  return Math.round(base * facteur * (segment.emotion === 'rassurante' ? 1.12 : 1));
}

/** Nuances modestes : la voix installée garde son timbre, sans effet aigu artificiel. */
export const PROSODIE_KAMI: Readonly<Record<EmotionKami, { rate: number; pitch: number }>> = {
  douce: { rate: 0.96, pitch: 1.06 },
  joyeuse: { rate: 1.03, pitch: 1.12 },
  rassurante: { rate: 0.9, pitch: 1.02 },
  curieuse: { rate: 0.98, pitch: 1.09 },
  timide: { rate: 0.94, pitch: 1.07 },
  surprise: { rate: 1.01, pitch: 1.1 },
};

/** Le réglage personnel ajuste le débit ; il ne change pas le timbre à chaque réponse. */
export function prosodieKami(emotion: EmotionKami, rythme: RythmeKami = 'naturel') {
  const base = PROSODIE_KAMI[emotion];
  const facteur = rythme === 'pose' ? 0.9 : rythme === 'vivant' ? 1.08 : 1;
  return { rate: base.rate * facteur, pitch: base.pitch };
}

export interface ExpressionParoleKami {
  active: boolean;
  emotion: EmotionKami;
  /** Instant du dernier début/mot, sur l'horloge performance.now(). */
  impulsion: number;
}

/** Présence aussi à l'écrit ; une pause vocale ferme la bouche sans effacer l'émotion. */
export function visageParoleKami(etat: ExpressionParoleKami, maintenant: number) {
  return etat.active || maintenant - etat.impulsion < 3200 ? VISAGES_KAMI[etat.emotion] : null;
}

/** Utilise la boucle Canvas existante. Aucun timer, analyseur audio ou rendu React par syllabe. */
export function ouvertureBoucheKami(etat: ExpressionParoleKami, maintenant: number, reduit: boolean): number {
  if (!etat.active || reduit) return 0;
  const age = Math.max(0, maintenant - etat.impulsion);
  // Sans événements de mots, la bouche reste discrètement ouverte ; pas de fausse synchronisation phonétique.
  return age < 180 ? 0.35 + 0.65 * (1 - age / 180) : 0.25;
}
