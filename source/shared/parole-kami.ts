/** Une palette volontairement tendre : aucune humeur sarcastique ni agressive. */
export type EmotionKami = 'douce' | 'joyeuse' | 'rassurante' | 'curieuse';
export interface SegmentKami { texte: string; debut: number; emotion: EmotionKami }

/** Découpe sans réécrire, résumer ni perdre les chiffres, accents ou noms de studios. */
export function preparerParoleKami(texte: string, emotion: EmotionKami = 'douce'): SegmentKami[] {
  const segments: SegmentKami[] = [];
  let debut = 0;
  while (debut < texte.length) {
    const reste = texte.slice(debut);
    // Une ponctuation suivie d'une espace : ne coupe pas les décimaux ni les URL.
    const phrase = /[.!?…](?:[»”"']*)\s+/.exec(reste);
    let longueur = phrase ? phrase.index + phrase[0].length : reste.length;
    if (longueur > 180) {
      const espace = reste.slice(0, 180).lastIndexOf(' ');
      // Un mot/URL très long reste entier (pas de coupure de paire Unicode).
      longueur = espace > 0 ? espace + 1 : (reste.indexOf(' ') + 1 || reste.length);
    }
    const morceau = reste.slice(0, longueur);
    if (morceau.trim()) segments.push({ texte: morceau, debut, emotion: /\?[»”"']*\s*$/.test(morceau) && emotion !== 'rassurante' ? 'curieuse' : emotion });
    else if (segments.length) segments[segments.length - 1]!.texte += morceau;
    debut += longueur;
  }
  return segments;
}

/** Nuances modestes : la voix installée garde son timbre, sans effet aigu artificiel. */
export const PROSODIE_KAMI: Readonly<Record<EmotionKami, { rate: number; pitch: number }>> = {
  douce: { rate: 0.96, pitch: 1.06 },
  joyeuse: { rate: 1.03, pitch: 1.12 },
  rassurante: { rate: 0.9, pitch: 1.02 },
  curieuse: { rate: 0.98, pitch: 1.09 },
};

export interface ExpressionParoleKami {
  active: boolean;
  emotion: EmotionKami;
  /** Instant du dernier début/mot, sur l'horloge performance.now(). */
  impulsion: number;
}

/** Utilise la boucle Canvas existante. Aucun timer, analyseur audio ou rendu React par syllabe. */
export function ouvertureBoucheKami(etat: ExpressionParoleKami, maintenant: number, reduit: boolean): number {
  if (!etat.active || reduit) return 0;
  const age = Math.max(0, maintenant - etat.impulsion);
  // Sans événements de mots, la bouche reste discrètement ouverte ; pas de fausse synchronisation phonétique.
  return age < 180 ? 0.35 + 0.65 * (1 - age / 180) : 0.25;
}
