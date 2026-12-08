/**
 * Parole fidèle de Planète Kami & Dark Kami (intégration de l'architecture Claude Code PR #99 · c381f48bd2).
 *
 * Principes :
 * - Séparation nette entre les 40 répliques MP3 fixes (`parlerVoixKami(cle)`) et la lecture fidèle
 *   des réponses dynamiques (`parlerReponseKami` / `parlerReponseDarkKami`).
 * - Découpe par phrases sans altérer les nombres, abréviations (« M. », « Mme ») ni noms de studios,
 *   avec nettoyage des pictogrammes purement décoratifs uniquement à l'oral.
 * - Nuances prosodiques très légères : la voix française locale garde son timbre naturel sans
 *   distorsion métallique ni effet robotisé.
 */

export const EMOTIONS_KAMI = ['douce', 'joyeuse', 'rassurante', 'curieuse', 'timide', 'surprise'] as const;
export type EmotionKami = (typeof EMOTIONS_KAMI)[number];

export function estEmotionKami(valeur: unknown): valeur is EmotionKami {
  return EMOTIONS_KAMI.some(e => e === valeur);
}

export interface SegmentKami {
  texte: string;
  debut: number;
  emotion: EmotionKami;
}

export type RythmeKami = 'pose' | 'naturel' | 'vivant';

export function normaliserRythmeKami(valeur: unknown): RythmeKami {
  return valeur === 'pose' || valeur === 'vivant' ? valeur : 'naturel';
}

/** Retire les symboles décoratifs que la synthèse lirait à voix haute (« étincelles », « losange ») sans toucher au français. */
export function nettoyerPourLectureOrale(texte: string): string {
  return texte
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}◈✿✦◆◇]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Découpe sans réécrire, résumer ni perdre les chiffres, accents ou noms de studios. */
export function preparerParoleKami(texteBrut: string, emotion: EmotionKami = 'douce'): SegmentKami[] {
  const texte = nettoyerPourLectureOrale(texteBrut);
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
    } while (
      phrase &&
      /(?:\b(?:M|Mme|Mlle|Dr|Pr|Me|St|Ste|etc)|\b[A-ZÀ-ÖØ-Þ])\.$/.test(reste.slice(0, phrase.index + 1))
    );
    let longueur = phrase ? phrase.index + phrase[0].length : reste.length;
    if (longueur > 180) {
      const fenetre = reste.slice(0, 180);
      const propositions = [...fenetre.matchAll(/[,;:]\s+/g)];
      const pause = propositions.at(-1);
      const espace =
        pause && pause.index !== undefined && pause.index >= 90
          ? pause.index + pause[0].length - 1
          : fenetre.lastIndexOf(' ');
      longueur = espace > 0 ? espace + 1 : reste.indexOf(' ') + 1 || reste.length;
    }
    const morceau = reste.slice(0, longueur);
    const origine = segments.length ? debut : 0;
    if (morceau.trim()) {
      const estQuestion = /\?[»”"']*\s*$/.test(morceau);
      segments.push({
        texte: texte.slice(origine, debut + longueur),
        debut: origine,
        emotion: estQuestion && (emotion === 'douce' || emotion === 'joyeuse') ? 'curieuse' : emotion,
      });
    } else if (segments.length) {
      segments[segments.length - 1]!.texte += morceau;
    }
    debut += longueur;
  }
  return segments;
}

/** Silence respiratoire entre deux énoncés. Une coupure de longueur sans ponctuation ne crée pas de pause. */
export function pauseEntreSegments(segment: SegmentKami, rythme: RythmeKami = 'naturel'): number {
  const fin = segment.texte.trimEnd().replace(/[»”"']+$/, '').trimEnd();
  const base = /[?!…]$/.test(fin) ? 155 : /[.]$/.test(fin) ? 115 : /[,;:]$/.test(fin) ? 55 : 0;
  const facteur = rythme === 'vivant' ? 0.85 : rythme === 'pose' ? 1.15 : 1;
  return Math.round(base * facteur * (segment.emotion === 'rassurante' ? 1.12 : 1));
}

/** Nuances modestes : la voix installée garde son timbre naturel, sans effet aigu ou robotique artificiel. */
export const PROSODIE_KAMI: Readonly<Record<EmotionKami, { rate: number; pitch: number }>> = {
  douce: { rate: 0.98, pitch: 1.04 },
  joyeuse: { rate: 1.03, pitch: 1.08 },
  rassurante: { rate: 0.93, pitch: 1.01 },
  curieuse: { rate: 0.99, pitch: 1.06 },
  timide: { rate: 0.95, pitch: 1.04 },
  surprise: { rate: 1.02, pitch: 1.07 },
};

/** Prosodie sobre et posée de Dark Kami : grave naturel (0.95), jamais de pitch écrasé qui robotise le grain. */
export const PROSODIE_DARK_KAMI: Readonly<Record<EmotionKami, { rate: number; pitch: number }>> = {
  douce: { rate: 0.95, pitch: 0.95 },
  joyeuse: { rate: 0.98, pitch: 0.97 },
  rassurante: { rate: 0.92, pitch: 0.94 },
  curieuse: { rate: 0.96, pitch: 0.96 },
  timide: { rate: 1.01, pitch: 0.99 },
  surprise: { rate: 0.99, pitch: 0.97 },
};

export function prosodieKami(emotion: EmotionKami, rythme: RythmeKami = 'naturel') {
  const base = PROSODIE_KAMI[emotion];
  const facteur = rythme === 'pose' ? 0.91 : rythme === 'vivant' ? 1.07 : 1;
  return { rate: Number((base.rate * facteur).toFixed(3)), pitch: base.pitch };
}

export function prosodieDarkKami(emotion: EmotionKami, rythme: RythmeKami = 'naturel') {
  const base = PROSODIE_DARK_KAMI[emotion];
  const facteur = rythme === 'pose' ? 0.91 : rythme === 'vivant' ? 1.06 : 1;
  return { rate: Number((base.rate * facteur).toFixed(3)), pitch: base.pitch };
}

export interface ExpressionParoleKami {
  active: boolean;
  emotion: EmotionKami;
  /** Instant du dernier début/mot sur performance.now(). */
  impulsion: number;
}

export const VISAGES_KAMI: Readonly<
  Record<
    EmotionKami,
    {
      joie: number;
      souci: number;
      regard: readonly [number, number] | null;
      rougeur: number;
      yeux: number;
      sourcil: number;
    }
  >
> = {
  douce: { joie: 0.2, souci: 0, regard: null, rougeur: 0, yeux: 1, sourcil: 0 },
  joyeuse: { joie: 0.7, souci: 0, regard: null, rougeur: 0, yeux: 1, sourcil: 0 },
  rassurante: { joie: 0.15, souci: 0.4, regard: null, rougeur: 0, yeux: 1, sourcil: 0 },
  curieuse: { joie: 0.2, souci: 0, regard: [0.2, -0.35], rougeur: 0, yeux: 1, sourcil: 0.55 },
  timide: { joie: 0.25, souci: 0, regard: [-0.25, 0.45], rougeur: 0.2, yeux: 0.95, sourcil: -0.35 },
  surprise: { joie: 0.25, souci: 0, regard: [0, -0.2], rougeur: 0, yeux: 1.15, sourcil: 1 },
};

export function visageParoleKami(etat: ExpressionParoleKami, maintenant: number) {
  return etat.active || maintenant - etat.impulsion < 3200 ? VISAGES_KAMI[etat.emotion] : null;
}

/** Utilise la boucle Canvas existante sans timer ni re-render React par syllabe. */
export function ouvertureBoucheKami(etat: ExpressionParoleKami, maintenant: number, reduit: boolean): number {
  if (!etat.active || reduit) return 0;
  const age = Math.max(0, maintenant - etat.impulsion);
  return age < 180 ? 0.35 + 0.65 * (1 - age / 180) : 0.25;
}
