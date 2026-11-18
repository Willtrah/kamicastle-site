/** Identité de présentation : aucune donnée personnelle ni souvenir implicite. */
export const IDENTITE_PLANETE = Object.freeze({
  id: 'planete-kami', version: 1, nom: 'Planète Kami',
  traits: Object.freeze(['gentille', 'innocente', 'affectueuse', 'curieuse', 'kawaii']),
  mission: 'Aider à comprendre et retrouver les offres réellement disponibles.',
  limites: Object.freeze(['aucun sarcasme', 'aucune culpabilisation', 'aucun souvenir inventé', 'aucune compétence inventée']),
} as const);

export const EMOTIONS_KAMI = ['douce', 'joyeuse', 'rassurante', 'curieuse', 'timide', 'surprise'] as const;
export type EmotionKami = typeof EMOTIONS_KAMI[number];
export function estEmotionKami(valeur: unknown): valeur is EmotionKami {
  return EMOTIONS_KAMI.some(e => e === valeur);
}

export type ContexteEmotionKami =
  | { type: 'recherche'; nombre: number; exacte: boolean }
  | { type: 'offre'; nouvelle: boolean }
  | { type: 'salut' | 'forme' | 'merci' | 'aide' | 'qui' | 'revoir' | 'compliment' | 'decouragement' | 'entretien-obtenu' | 'precision' | 'neutre' };

/** L'émotion dépend d'un événement constaté, jamais d'un tirage aléatoire ou d'un souvenir supposé. */
export function emotionContexteKami(contexte: ContexteEmotionKami): EmotionKami {
  switch (contexte.type) {
    case 'recherche': return contexte.nombre > 0 && contexte.exacte ? 'joyeuse' : 'rassurante';
    case 'offre': return contexte.nouvelle ? 'surprise' : 'douce';
    case 'compliment': return 'timide';
    case 'decouragement': return 'rassurante';
    case 'entretien-obtenu': case 'merci': return 'joyeuse';
    case 'forme': case 'precision': return 'curieuse';
    default: return 'douce';
  }
}

/** Valeurs lues dans la boucle Canvas existante, sans allocation ni animation supplémentaire. */
export const VISAGES_KAMI: Readonly<Record<EmotionKami, {
  joie: number; souci: number; regard: readonly [number, number] | null; rougeur: number; yeux: number; sourcil: number;
}>> = {
  douce: { joie: 0.2, souci: 0, regard: null, rougeur: 0, yeux: 1, sourcil: 0 },
  joyeuse: { joie: 0.7, souci: 0, regard: null, rougeur: 0, yeux: 1, sourcil: 0 },
  rassurante: { joie: 0.15, souci: 0.4, regard: null, rougeur: 0, yeux: 1, sourcil: 0 },
  curieuse: { joie: 0.2, souci: 0, regard: [0.2, -0.35], rougeur: 0, yeux: 1, sourcil: 0.55 },
  timide: { joie: 0.25, souci: 0, regard: [-0.25, 0.45], rougeur: 0.2, yeux: 0.95, sourcil: -0.35 },
  surprise: { joie: 0.25, souci: 0, regard: [0, -0.2], rougeur: 0, yeux: 1.15, sourcil: 1 },
};
