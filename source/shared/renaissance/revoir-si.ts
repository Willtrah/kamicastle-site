import type { OffreAnalysee } from '../types';

export const STOCKAGE_REVOIR_SI = 'kami-revoir-si-v1';

export interface PresetQuestionRevoirSi {
  readonly id: string;
  readonly libelleCourt: string;
  readonly question: string;
  readonly motsCles: readonly string[];
}

export const PRESETS_REVOIR_SI: readonly PresetQuestionRevoirSi[] = [
  {
    id: 'etude-personnelle',
    libelleCourt: 'Étude personnelle admise ?',
    question: 'Le studio précise-t-il si une étude personnelle est admise ?',
    motsCles: ['etude', 'personnelle', 'demo', 'demoreel', 'portfolio', 'extrait', 'reel', 'exercice', 'test'],
  },
  {
    id: 'teletravail-jours',
    libelleCourt: 'Télétravail / hybride précisé ?',
    question: 'Le télétravail ou le nombre de jours sur place est-il précisé ?',
    motsCles: ['teletravail', 'remote', 'hybride', 'distance', 'sur site', 'presentiel', 'jours'],
  },
  {
    id: 'logiciels-exiges',
    libelleCourt: 'Logiciels précisés ?',
    question: 'Les logiciels demandés (Harmony, TVPaint, Blender) sont-ils précisés ?',
    motsCles: ['harmony', 'toon boom', 'tvpaint', 'blender', 'animate', 'storyboard', 'after effects', 'logiciel'],
  },
  {
    id: 'contrat-duree',
    libelleCourt: 'Contrat ou durée précisé ?',
    question: 'Le type de contrat, la durée ou le calendrier est-il précisé ?',
    motsCles: ['cdi', 'cdd', 'intermittent', 'freelance', 'duree', 'mois', 'debut', 'calendrier', 'date'],
  },
];

export interface ObservationOffre {
  observeLe: string;
  source: string;
  extrait: string;
  empreinte: string;
}

export type EtatQuestionRevoirSi = 'ouverte' | 'relue';

export interface QuestionRevoirSi {
  offreId: string;
  titre: string;
  entreprise: string;
  question: string;
  creeLe: string;
  etat: EtatQuestionRevoirSi;
  observations: ObservationOffre[];
}

export type RegistreRevoirSi = Record<string, QuestionRevoirSi>;

function normaliserSimple(texte: string): string {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Empreinte déterministe FNV-1a 32 bits sur le texte normalisé (détecte un vrai changement de texte). */
export function empreinteTexte(texte: string): string {
  const n = normaliserSimple(texte);
  let h = 0x811c9dc5;
  for (let i = 0; i < n.length; i++) {
    h ^= n.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Extrait un passage verbatim datable de la description qui se rapproche le plus de la question.
 * Ne reformule jamais les mots du studio : cite uniquement des phrases réellement présentes.
 */
export function extrairePassageVerbatim(description: string, question: string): string {
  const propre = description.replace(/\s+/g, ' ').trim();
  if (!propre) return 'Aucun texte descriptif disponible dans cette observation.';

  const preset = PRESETS_REVOIR_SI.find(p => p.question === question);
  const motsQuestion = preset
    ? [...preset.motsCles]
    : normaliserSimple(question)
        .split(/[^a-z0-9]+/)
        .filter(m => m.length >= 4);

  const phrases = propre
    .split(/(?<=[.!?…])\s+|\n+/)
    .map(p => p.trim())
    .filter(Boolean);

  if (phrases.length > 0 && motsQuestion.length > 0) {
    let meilleurScore = 0;
    let meilleurIndex = -1;
    for (let i = 0; i < phrases.length; i++) {
      const pNorm = normaliserSimple(phrases[i]!);
      let score = 0;
      for (const mot of motsQuestion) {
        if (pNorm.includes(mot)) score += 1;
      }
      if (score > meilleurScore) {
        meilleurScore = score;
        meilleurIndex = i;
      }
    }
    if (meilleurScore > 0 && meilleurIndex >= 0) {
      const extrait = phrases.slice(meilleurIndex, meilleurIndex + 2).join(' ');
      return extrait.length > 280 ? `${extrait.slice(0, 277).trimEnd()}…` : extrait;
    }
  }

  return propre.length > 240 ? `${propre.slice(0, 237).trimEnd()}…` : propre;
}

function sourcePrincipale(offre: OffreAnalysee): string {
  return offre.sources[0]?.nom || offre.entreprise || 'Annonce locale';
}

export function creerObservation(
  offre: OffreAnalysee,
  question: string,
  maintenant = new Date().toISOString(),
): ObservationOffre {
  const texteComplet = `${offre.titre}\n${offre.description}`;
  return {
    observeLe: maintenant,
    source: sourcePrincipale(offre),
    extrait: extrairePassageVerbatim(offre.description, question),
    empreinte: empreinteTexte(texteComplet),
  };
}

export function creerQuestionRevoirSi(
  offre: OffreAnalysee,
  question: string,
  maintenant = new Date().toISOString(),
): QuestionRevoirSi {
  const q = question.trim();
  return {
    offreId: offre.id,
    titre: offre.titre.replace(/^\[EXEMPLE\]\s*/i, '').trim(),
    entreprise: offre.entreprise.replace(/\s*\(fictif\)/gi, '').trim(),
    question: q,
    creeLe: maintenant,
    etat: 'ouverte',
    observations: [creerObservation(offre, q, maintenant)],
  };
}

/**
 * Compare la version courante d'une offre avec la dernière observation consignée.
 * Ajoute une nouvelle observation datée uniquement si le texte source a réellement changé.
 */
export function synchroniserObservation(
  entree: QuestionRevoirSi,
  offre: OffreAnalysee,
  maintenant = new Date().toISOString(),
): { entree: QuestionRevoirSi; modifiee: boolean } {
  const obs = creerObservation(offre, entree.question, maintenant);
  const derniere = entree.observations[entree.observations.length - 1];
  if (derniere && derniere.empreinte === obs.empreinte) {
    return { entree, modifiee: false };
  }
  return {
    modifiee: true,
    entree: {
      ...entree,
      observations: [...entree.observations.slice(-5), obs],
    },
  };
}

export function aNouvelleObservation(entree: QuestionRevoirSi): boolean {
  return entree.observations.length >= 2 && entree.etat === 'ouverte';
}

function estObservationValide(x: unknown): x is ObservationOffre {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.observeLe === 'string' &&
    typeof o.source === 'string' &&
    typeof o.extrait === 'string' &&
    typeof o.empreinte === 'string'
  );
}

function estQuestionValide(x: unknown): x is QuestionRevoirSi {
  if (!x || typeof x !== 'object') return false;
  const q = x as Record<string, unknown>;
  return (
    typeof q.offreId === 'string' &&
    typeof q.titre === 'string' &&
    typeof q.entreprise === 'string' &&
    typeof q.question === 'string' &&
    typeof q.creeLe === 'string' &&
    (q.etat === 'ouverte' || q.etat === 'relue') &&
    Array.isArray(q.observations) &&
    q.observations.length > 0 &&
    q.observations.every(estObservationValide)
  );
}

export function lireQuestionsRevoirSi(storage: Pick<Storage, 'getItem'>): {
  registre: RegistreRevoirSi;
  erreur: string;
} {
  try {
    const brut = storage.getItem(STOCKAGE_REVOIR_SI);
    if (!brut) return { registre: {}, erreur: '' };
    const parsed: unknown = JSON.parse(brut);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { registre: {}, erreur: 'Registre « Revoir si… » illisible.' };
    }
    const propre: RegistreRevoirSi = {};
    for (const [id, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (estQuestionValide(val)) propre[id] = val;
    }
    return { registre: propre, erreur: '' };
  } catch {
    return { registre: {}, erreur: 'Stockage local indisponible pour « Revoir si… ».' };
  }
}

export function ecrireQuestionsRevoirSi(
  storage: Pick<Storage, 'setItem'>,
  registre: RegistreRevoirSi,
): boolean {
  try {
    storage.setItem(STOCKAGE_REVOIR_SI, JSON.stringify(registre));
    return true;
  } catch {
    return false;
  }
}
