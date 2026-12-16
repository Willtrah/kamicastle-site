/**
 * Cerveau Souverain V2 — Planète Kami & Dark Kami (Opération Incarnation · Acte I · Carbon High).
 *
 * Un patrimoine cognitif commun pour deux personnalités irréductibles :
 * - Planète Kami : lumineuse, douce, innocente, kawaii, enthousiaste et bienveillante (zéro sarcasme).
 * - Dark Kami : masculin, blasé, sarcastique, tsundere attachant et kawaii (Bible PR #97 & Éclipse Noire PR #137),
 *   râle pour la forme mais aide immédiatement et bascule en empathie sincère dès que Joanna doute ou fatigue.
 *
 * Capacités Acte I :
 * 1. Reconnaissance fine des intentions : salutations (« Yo » = zéro recherche déclenchée), conversation libre,
 *    humour, changement de sujet, célébration d'entretiens, navigation dans le Château, mémoire et recherche métier.
 * 2. Continuité discursive multi-tours (`EtatDiscoursKami`) : résolution des références aux offres et sujets précédents
 *    (« la première », « et la deuxième ? », « pourquoi celle-là ? », « qu'est-ce qui manque ? », « de quoi on parlait ? »).
 * 3. Gestion intelligente de l'ambiguïté : clarification naturelle en personnage quand un pronom ou adverbe (« et là-bas ? »,
 *    « celle-ci ») n'a pas d'antécédent, au lieu de plaquer des annonces au hasard.
 * 4. Mémoire persistante contrôlable et effaçable (`memoire-planetes.ts`) intégrée nativement au dialogue.
 * 5. Fonctionnement 100 % souverain hors-ligne / sans clé API exposée, compatible hébergement réel KAMI.
 */

import { improviser, type Recit } from './impro';
import {
  chercher,
  comprendre,
  lexiqueOffres,
  reponse as reponsePlaneteBase,
  resume,
  typo,
  type Demande,
  type Recherche,
} from '../dialogue-planete';
import { avecDetailsDark, texteDark, type CleVoixDarkKami } from './repliques-dark';
import { estOffreEnFrance } from '../offres';
import type { EmotionKami } from '../parole-kami';
import { profil } from '../profil-joanna';
import { comparerSalaires, formaterSalaire, mediane, milieuAnnuel, salaireDeOffre } from '../salaires';
import { LIBELLE_CONTRAT, LIBELLE_SPECIALITE, LIBELLE_TELETRAVAIL, type OffreAnalysee } from '../types';
import {
  detecterCommandeMemoire,
  enrichirDemandeAvecMemoire,
  enregistrerSouvenirPlanete,
  supprimerSouvenirPlanete,
  type EtatMemoirePlanetes,
  type SouvenirPlanete,
} from './memoire-planetes';
import { normaliserNomStudio, STUDIOS_SOURCES } from './studio-sources';

export type PersonaKami = 'kami' | 'dark';

export type HumeurCerveau =
  | 'repos'
  | 'contente'
  | 'jauge'
  | 'pense'
  | 'desolee'
  | 'rose'
  | 'porte'
  | 'vexe'
  | 'clin'
  | 'dort'
  | 'teleporte'
  | 'valise'
  | 'douce';

export type DestinationNavigationChateau =
  | 'chambre'
  | 'vigie'
  | 'atelier'
  | 'mur'
  | 'observatoire'
  | 'chateau'
  | 'salaires'
  | 'prospecteur'
  | 'dark-kami'
  | 'planete-kami';

export interface NavigationChateauSuggeree {
  cible: DestinationNavigationChateau;
  libelle: string;
  href: string;
  cinematique: boolean;
}

export interface EchangeDiscursif {
  question: string;
  reponse: string;
  offresIds?: readonly string[];
}

export interface EtatDiscoursKami {
  recit?: Recit;
  conte?: { lieu: 'mer' | 'ciel'; etape: 'choix' | 'nom' | 'denouement'; nom?: string };
  confidence?: 'jour' | 'dessin';
  // Seul le fil actif garde les filtres. Les fiches sont recalculées à chaque tour.
  pistes?: { france?: boolean; ville?: string; distance?: 'total' | 'souple'; contrat?: string; page: number; selection?: string; proposer?: "comparer"|"detail"|"elargir" };
  dernierSujet:
    | 'accueil'
    | 'discussion'
    | 'recherche'
    | 'studio'
    | 'salaires'
    | 'cv'
    | 'cadence'
    | 'memoire'
    | 'navigation'
    | 'soutien'
    | 'celebration';
  dernieresOffresIds: string[];
  dernierStudio: string | null;
  derniereVille: string | null;
  derniereQuestion: string | null;
  enPauseBoulot: boolean;
  nbTours: number;
}

export function etatDiscoursInitial(): EtatDiscoursKami {
  return {
    dernierSujet: 'accueil',
    dernieresOffresIds: [],
    dernierStudio: null,
    derniereVille: null,
    derniereQuestion: null,
    enPauseBoulot: false,
    nbTours: 0,
  };
}

export interface ContexteCerveau {
  offres: readonly OffreAnalysee[];
  persona: PersonaKami;
  tour?: number;
  historiqueReponses?: readonly string[];
  historiqueEchanges?: readonly EchangeDiscursif[];
  demandePrecedente?: Demande | null;
  discoursPrecedent?: EtatDiscoursKami | null;
  memoire?: EtatMemoirePlanetes | null;
  persisterMemoire?: boolean;
  lexique?: ReadonlySet<string>;
  /** Réservé aux bancs d'essai et à la distillation hors-ligne sur catalogue `origine: 'exemple'`. Jamais activé en production. */
  autoriserExemples?: boolean;
}

export interface SegmentMarqueCv {
  texte: string;
  souligne: boolean;
}

export interface DiagnosticCvDarkKami {
  critique: string;
  proposition: string;
  conseils: string[];
  segmentsMarques: SegmentMarqueCv[];
}

export interface ReponseCerveau {
  texte: string;
  texteOral: string;
  humeur: HumeurCerveau;
  emotionVisage: EmotionKami;
  persona: PersonaKami;
  offresIds: string[];
  exact: boolean;
  demande: Demande | null;
  recherche: Recherche | null;
  discours: EtatDiscoursKami;
  /** Vrai quand l'échange est une pure discussion sociale/personnelle (aucun tri d'offres ne doit écraser la scène). */
  conversationPure?: boolean;
  /** Caméo spontané rare de l’autre planète (uniquement sur moment atypique/drôle). */
  cameo?: { de: PersonaKami; texte: string };
  /** Action éventuelle suggérée à l’interface (rétrocompatible + navigation Château). */
  action?: 'invoquer-dark' | 'retour-kami' | 'ouvrir-prisme' | 'ouvrir-salaires';
  /** Destination précise dans le Château lorsqu'une commande de navigation est comprise. */
  navigationChateau?: NavigationChateauSuggeree;
  /** Diagnostic chirurgical si une phrase CV/lettre a été soumise. */
  coachCv?: DiagnosticCvDarkKami;
  /** Nouvel état de la mémoire lorsque Joanna a ajouté ou effacé un souvenir dans la conversation. */
  memoireMaj?: EtatMemoirePlanetes;
  /** Souvenirs du carnet ayant enrichi la réponse ou la recherche. */
  souvenirsUtilises?: SouvenirPlanete[];
}

const propreNom = (t: string) => t.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '').trim();

function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Détecte si la phrase porte une vraie intention de recherche d'emploi, de métier, d'outil, de contrat ou de lieu. */
const INDICES_EMPLOI_RX =
  /\b(offres?|annonces?|postes?|jobs?|boulots?|travail|stages?|alternances?|apprentissages?|cdi|cdd|intermitten\w*|freelances?|missions?|teletravail|remote|hybrides?|distances?|salaires?|paies?|remunerations?|tjm|studios?|entreprises?|boites?|recrut\w*|embauch\w*|candidatures?|postuler|animat\w*|2d|3d|cut-?out|layouts?|posings?|storyboards?|boards?|mappings?|projections?|sceniques?|harmony|toon\s*boom|tvpaint|after\s*effects|photoshop|illustrator|blender|madmapper|resolume|maya|spine|rigs?|rigging|compositing|vfx|fx|decors?|backgrounds?|charas?|characters?|concepts?|illustrat\w*|motions?|clean-?up|intervalles?|inbetween\w*|sakuga|chevaliers?|fantasy|jeunesse|series?|films?|jeux?|france|paris|lyon|lille|roubaix|tourcoing|nantes|angouleme|bordeaux|montpellier|toulouse|annecy|rennes|strasbourg|marseille|valence|suisse|geneve|lausanne|zurich|belgique|bruxelles|liege|charleroi|irlande|dublin|kilkenny|allemagne|berlin|hambourg|espagne|madrid|barcelone|italie|pays-bas|amsterdam|danemark|copenhague|suede|finlande|pologne|royaume-uni|londres|canada|montreal|quebec|europe|juniors?|seniors?|leads?|superviseurs?|directeurs?)\b/;

function contientIndiceEmploi(n: string): boolean {
  return INDICES_EMPLOI_RX.test(n);
}

function emotionDepuisHumeur(h: HumeurCerveau, estDark: boolean): EmotionKami {
  switch (h) {
    case 'rose':
      return 'timide';
    case 'douce':
    case 'desolee':
      return 'rassurante';
    case 'teleporte':
    case 'porte':
      return 'surprise';
    case 'pense':
    case 'jauge':
      return 'curieuse';
    case 'contente':
    case 'clin':
      return estDark ? 'douce' : 'joyeuse';
    default:
      return 'douce';
  }
}

/** Découpe la phrase soumise au Crayon CV pour surligner les tournures molles ou clichés directement sous les yeux. */
function marquerClichesCv(phrase: string): SegmentMarqueCv[] {
  const rx =
    /(je me permets(?: de vous [eé]crire)?|je suis [aà] la recherche(?: d[’']un poste)?|je vous [eé]cris|je souhaiterais|dans l[’']attente|veuillez agr[eé]er|\b(?:tr[eè]s\s+)?(?:motiv[eé]e?|dynamique|passionn[eé]e?|s[eé]rieuse?|polyvalente?|rigoureuse?|autonome)\b)/gi;
  const segments: SegmentMarqueCv[] = [];
  let curseur = 0;
  for (const m of phrase.matchAll(rx)) {
    const idx = m.index ?? 0;
    if (idx > curseur) {
      segments.push({ texte: phrase.slice(curseur, idx), souligne: false });
    }
    segments.push({ texte: m[0], souligne: true });
    curseur = idx + m[0].length;
  }
  if (curseur < phrase.length) {
    segments.push({ texte: phrase.slice(curseur), souligne: false });
  }
  return segments.length ? segments : [{ texte: phrase, souligne: false }];
}

/** Choisit une variante non présente dans les dernières réponses pour éliminer tout effet « même pavé ». */
function choisirVariante(
  variantes: readonly string[],
  tour: number,
  historique: readonly string[] = [],
  sel = 0,
): string {
  if (!variantes.length) return '';
  const recents = new Set(historique.slice(-8).map(x => norm(x).slice(0, 64)));
  const start = Math.abs(tour + sel) % variantes.length;
  for (let i = 0; i < variantes.length; i++) {
    const candidate = variantes[(start + i) % variantes.length]!;
    if (!recents.has(norm(candidate).slice(0, 64))) {
      return candidate;
    }
  }
  return variantes[start]!;
}

function resumeCourtOffre(o: OffreAnalysee): string {
  const studio = propreNom(o.entreprise);
  const lieu = [o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ');
  return `${studio} (« ${propreNom(o.titre)} »${lieu ? `, ${lieu}` : ''}, ${o.analyse.score} %)`;
}

function detaillerOffreSuivi(o: OffreAnalysee, estDark: boolean): string {
  const studio = propreNom(o.entreprise);
  const titre = propreNom(o.titre);
  const lieu = [o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ') || 'lieu non précisé';
  const contrat = o.contrat !== 'Inconnu' ? LIBELLE_CONTRAT[o.contrat] : 'contrat non précisé';
  const tt = o.teletravail !== 'inconnu' ? LIBELLE_TELETRAVAIL[o.teletravail] : 'télétravail non précisé';
  const spes = o.analyse.specialites.map(s => LIBELLE_SPECIALITE[s]).join(', ');
  const sal = salaireDeOffre(o);
  const salTxt = sal ? ` Salaire affiché : ${formaterSalaire(sal)}.` : '';
  if (estDark) {
    return `${studio} — « ${titre} » (${lieu}, ${contrat}, ${tt}) monte à ${o.analyse.score} %${spes ? ` grâce à : ${spes}` : ''}.${salTxt} Ouvre la fiche pour vérifier les prérequis exacts avant de dégainer ta démo.`;
  }
  return `Sur ${studio} (« ${titre} », ${lieu}), tu es à ${o.analyse.score} % de correspondance (${contrat}, ${tt}${spes ? ` · ${spes}` : ''}).${salTxt} Tu peux cliquer sur sa fiche pour lire tous les détails !`;
}

function trierMeilleures(offres: readonly OffreAnalysee[], autoriserExemples = false): OffreAnalysee[] {
  return offres
    .filter(o => autoriserExemples || o.origine !== 'exemple')
    .slice()
    .sort((a, b) => b.analyse.score - a.analyse.score || b.dateCollecte.localeCompare(a.dateCollecte));
}

function construireRechercheSynth(
  texte: string,
  offresTrouvees: OffreAnalysee[],
  total: number,
  exact = true,
): Recherche {
  const resultats = offresTrouvees.map(offre => ({ offre, part: 1, trouves: [], manques: [] }));
  return {
    demande: { texte, criteres: [], tout: false },
    complets: exact ? resultats : [],
    proches: exact ? [] : resultats,
    inconnus: [],
    pistes: [],
    total,
  };
}

export interface OptionsAnalyseCvDarkKami {
  /** Force une formulation neutre sans aucun titre de production personnel (distillation / bancs synthétiques). */
  neutre?: boolean;
}

/**
 * Crayon Impitoyable de Dark Kami (issu du canon Black Flag PR #100) :
 * détecte clichés, tournures passives et phrases trop longues dans un extrait de CV ou lettre,
 * surligne les passages faibles, puis livre une réécriture studio concrète ancrée sur le `profil` injecté
 * (ou 100 % neutre lorsque `neutre: true`, sans aucune mention codée en dur).
 */
export function analyserPhraseCvDarkKami(
  phraseBrute: string,
  opts?: OptionsAnalyseCvDarkKami,
): DiagnosticCvDarkKami {
  const p = phraseBrute.trim();
  const n = norm(p);
  const conseils: string[] = [];
  const estNeutre = opts?.neutre === true;

  const prodsCutOut = estNeutre
    ? []
    : profil.specialites.cut_out_2d.productions.map(x => x.titre).slice(0, 2);
  const prodsLayout = estNeutre
    ? []
    : profil.specialites.layout_posing.productions.map(x => x.titre).slice(0, 2);
  const prodsMapping = estNeutre
    ? []
    : profil.specialites.video_mapping.productions.map(x => x.titre).slice(0, 2);

  const toutesProds = [...prodsCutOut, ...prodsLayout, ...prodsMapping]
    .map(norm)
    .filter(s => s.length >= 3);

  const aCliche = /\b(motivee?|dynamique|passionnee?|serieuse?|polyvalente?|rigoureuse?|autonome)\b/.test(n);
  const aPassif = /\b(je suis a la recherche|je me permets|je vous ecris|je souhaiterais|dans l'attente|veuillez agreer)\b/.test(n);
  const aTropLong = p.length > 170;
  const aVerbeFort = /\b(anime|pose|realise|livre|rig|decoupe|compose|concois|cadre|synchronise)\b/.test(n);
  const aPreuve =
    /\b(harmony|tvpaint|mapping|layout|cut-?out|24\s*ips|madmapper|resolume|blender)\b/.test(n) ||
    toutesProds.some(titre => n.includes(titre));

  const exempleProdsCutOut = prodsCutOut.length ? ` (${prodsCutOut.join(', ')})` : '';
  const exempleProdsLayout = prodsLayout.length ? ` (${prodsLayout.join(', ')})` : '';
  const exempleProdsMapping = prodsMapping.length ? ` (${prodsMapping.join(', ')})` : '';

  if (aCliche) {
    conseils.push(
      prodsCutOut.length
        ? `Remplace les adjectifs génériques (« motivée », « passionnée ») par une production réelle (${prodsCutOut.join(', ')}) ou un logiciel (Harmony, TVPaint).`
        : 'Remplace les adjectifs génériques (« motivée », « passionnée ») par un projet concret de ta bande démo ou un logiciel (Harmony, TVPaint).',
    );
  }
  if (aPassif) {
    conseils.push('Supprime la formule d’attente (« je me permets », « je suis à la recherche ») : attaque par ton métier et ce que tu livres au studio dès la première ligne.');
  }
  if (aTropLong) {
    conseils.push('Coupe en deux phrases nettes de moins de 20 mots : un directeur d’animation lit une lettre en 12 secondes entre deux retakes.');
  }
  if (!aPreuve) {
    conseils.push('Ancre la phrase sur une preuve vérifiable de ton CV : animation cut-out 2D sous Toon Boom Harmony, layout posing ou vidéo mapping.');
  }
  if (!aVerbeFort) {
    conseils.push('Utilise un verbe d’action d’atelier (« j’anime », « je pose », « je construis », « je tiens la cadence »).');
  }

  let critique: string;
  if (aCliche && aPassif) {
    critique = 'Aïe. « Je me permets » + « motivée et passionnée » : le recruteur a déjà fermé l’onglet. Tu vaux beaucoup mieux qu’un copier-coller générique.';
  } else if (aCliche) {
    critique = 'Trop d’adjectifs creux que tout le monde écrit. Montre ce que tu sais tenir en production au lieu de te décrire.';
  } else if (aPassif) {
    critique = prodsCutOut.length
      ? `Tournure trop timide. Tu as animé sur ${prodsCutOut.join(' et ')} : ne demande pas la permission d’exister dans ta propre lettre.`
      : 'Tournure trop timide. Attaque par ce que tu livres en production au lieu de demander la permission d’exister dans ta propre lettre.';
  } else if (aTropLong) {
    critique = 'Phrase trop longue : on perd le rythme avant le point final. En animation comme à l’écrit, la clarté de la silhouette gagne toujours.';
  } else if (!aPreuve) {
    critique = 'La structure tient, mais il manque une preuve concrète de ton parcours (logiciel ou série) pour accrocher l’œil d’un superviseur.';
  } else {
    critique = 'Honnêtement ? C’est déjà solide. Je serre juste deux vis pour que le rythme claque dès les cinq premiers mots.';
  }

  let proposition: string;
  if (/\b(mapping|projection|scene|madmapper|live)\b/.test(n)) {
    proposition = `Animatrice 2D et technicienne vidéo mapping${exempleProdsMapping}, je conçois des boucles 2D rythmées et lisibles prêtes pour la projection scénique.`;
  } else if (/\b(layout|posing|storyboard|cadre|camera)\b/.test(n)) {
    proposition = `Animatrice 2D et layout poser${exempleProdsLayout}, je construis des poses clés lisibles, un cadrage net et des intentions d’acting immédiatement exploitables en équipe.`;
  } else {
    proposition = `Animatrice cut-out 2D sur Toon Boom Harmony${exempleProdsCutOut}, je produis un acting propre, des silhouettes nettes et une cadence fiable en série.`;
  }

  return {
    critique: typo(critique),
    proposition: typo(proposition),
    conseils: conseils.slice(0, 3).map(typo),
    segmentsMarques: marquerClichesCv(p),
  };
}

/**
 * Recherche floue sur le texte réel des offres uniquement quand la phrase exprime
 * un terme de métier/studio/lieu plausible (jamais sur un « yo » ou une discussion quotidienne).
 */
function rechercheTexteLibre(offres: readonly OffreAnalysee[], question: string): OffreAnalysee[] {
  const qNorm = norm(question);
  const stop = new Set([
    'les', 'des', 'une', 'pour', 'avec', 'dans', 'sur', 'par', 'que', 'qui', 'quoi', 'est', 'sont',
    'moi', 'toi', 'mon', 'ton', 'mes', 'tes', 'pas', 'plus', 'tres', 'tout', 'tous', 'toutes',
    'kami', 'dark', 'offre', 'offres', 'annonce', 'annonces', 'poste', 'postes', 'studio', 'studios',
    'peux', 'veux', 'fais', 'dis', 'montre', 'donne', 'aide', 'comment', 'pourquoi', 'quand', 'quel', 'quelle', 'quels', 'quelles',
    'salut', 'bonjour', 'bonsoir', 'coucou', 'hello', 'wesh', 'bonne', 'journee', 'passe', 'passee', 'auj', 'aujourdhui',
    'hier', 'demain', 'matin', 'soir', 'midi', 'merci', 'bien', 'super', 'cool', 'grave', 'tranquille', 'pause', 'cafe',
  ]);
  const mots = qNorm
    .split(/[^a-z0-9]+/)
    .filter(m => m.length >= 4 && !stop.has(m));
  if (!mots.length) return [];

  const correspondStudio = offres.some(o => {
    const ent = norm(o.entreprise);
    return mots.some(m => ent.includes(m));
  });
  if (!contientIndiceEmploi(qNorm) && !correspondStudio) return [];

  const matches: Array<{ o: OffreAnalysee; hits: number }> = [];
  for (const o of offres) {
    const meule = norm(`${o.titre} ${o.entreprise} ${o.lieu.ville ?? ''} ${o.lieu.pays ?? ''} ${o.description}`);
    let hits = 0;
    for (const m of mots) {
      if (meule.includes(m)) hits++;
    }
    if (hits > 0) matches.push({ o, hits });
  }
  return matches
    .sort((a, b) => b.hits - a.hits || b.o.analyse.score - a.o.analyse.score)
    .slice(0, 12)
    .map(m => m.o);
}

/** Détecte une intention explicite de déplacement / passage vers une pièce du Château. */
function detecterNavigationChateau(n: string, estDark: boolean): NavigationChateauSuggeree | null {
  const verbeNav =
    /\b(emmene|amene|conduis|ouvre|ouvrir|aller|allons|va|vas|entre|entrer|rentre|rentrer|passe|passer|montre|direction|visite|visiter|rejoins|rejoindre|retourne)\b/.test(
      n,
    );
  if (!verbeNav) return null;

  if (/\b(ma chambre|la chambre|chambre de joanna|espace prive)\b/.test(n)) {
    return { cible: 'chambre', libelle: 'Entrer dans la Chambre', href: '#chambre', cinematique: true };
  }
  if (/\b(table lumineuse|table a dessin|table 24\s*ips)\b/.test(n)) {
    return { cible: 'atelier', libelle: 'Traverser vers l’Atelier (Table 24 ips)', href: '#atelier/table', cinematique: true };
  }
  if (/\b(mur d'oeuvres|mur d oeuvres|le mur|galerie|exposition)\b/.test(n)) {
    return { cible: 'mur', libelle: 'Traverser vers le Mur d’œuvres', href: '#atelier', cinematique: true };
  }
  if (/\b(atelier)\b/.test(n) && !/\boffres?\b/.test(n)) {
    return { cible: 'atelier', libelle: 'Traverser vers l’Atelier', href: '#atelier/table', cinematique: true };
  }
  if (/\b(vigie|toutes les offres|catalogue complet)\b/.test(n) && !/\b(paris|lille|lyon|cdi|cdd|cut-?out|layout)\b/.test(n)) {
    return { cible: 'vigie', libelle: 'Traverser vers la Vigie des offres', href: '#offres', cinematique: true };
  }
  if (/\b(observatoire)\b/.test(n)) {
    return { cible: 'observatoire', libelle: 'Traverser vers l’Observatoire', href: '#univers-atelier', cinematique: true };
  }
  if (/\b(chateau de papier|chateau 360|le chateau|maquette du chateau)\b/.test(n)) {
    return { cible: 'chateau', libelle: 'Déplier le Château de papier 360°', href: '#today', cinematique: false };
  }
  if (/\b(lot prospecteur|prospecteur)\b/.test(n)) {
    return { cible: 'prospecteur', libelle: 'Ouvrir le Lot Prospecteur', href: '#offres/prospecteur', cinematique: false };
  }
  if (!estDark && /\b(dark kami|dimension eclipse)\b/.test(n)) {
    return { cible: 'dark-kami', libelle: 'Invoquer Dark Kami', href: '#today', cinematique: false };
  }
  if (estDark && /\b(planete kami|retour nexus)\b/.test(n)) {
    return { cible: 'planete-kami', libelle: 'Rejoindre Planète Kami', href: '#today', cinematique: false };
  }
  return null;
}

/**
 * Point d'entrée unique de l'intelligence conversationnelle locale V2 (Planète Kami & Dark Kami).
 * Garantit une réponse vivante, fidèle à la personnalité, dotée de mémoire et de continuité multi-tours.
 */
export function repondreCerveauKami(questionBrute: string, ctx: ContexteCerveau): ReponseCerveau {
  const question = questionBrute.trim();
  const n = norm(question);
  const {
    offres,
    persona,
    tour = 0,
    historiqueReponses = [],
    historiqueEchanges = [],
    demandePrecedente = null,
    discoursPrecedent = null,
    memoire = null,
    persisterMemoire = false,
  } = ctx;
  const jouer = (...cles: CleVoixDarkKami[]) => choisirVariante(cles.map(texteDark), tour, historiqueReponses);
  const estDark = persona === 'dark';
  const total = offres.length;
  const meilleures = trierMeilleures(offres, ctx.autoriserExemples === true);
  const top1 = meilleures[0] ?? null;
  const top2 = meilleures[1] ?? null;
  const nbFrance = offres.filter(estOffreEnFrance).length;
  const nbPoses = offres.filter(o => o.analyse.poseCle).length;
  const discBase = discoursPrecedent ?? etatDiscoursInitial();
  const offresParId = new Map(offres.map(o => [o.id, o]));

  let pistes: EtatDiscoursKami['pistes'];
  const emballer = (
    texte: string,
    humeur: HumeurCerveau,
    opts: Partial<
      Omit<ReponseCerveau, 'texte' | 'texteOral' | 'humeur' | 'persona' | 'emotionVisage' | 'discours'>
    > & {
      texteOral?: string;
      emotionVisage?: EmotionKami;
      sujetDiscours?: EtatDiscoursKami['dernierSujet'];
      studioDiscours?: string | null;
      villeDiscours?: string | null;
      enPauseBoulot?: boolean;
      conserverListeDiscours?: boolean;
    } = {},
  ): ReponseCerveau => {
    const propre = typo(texte);
    const ids = opts.offresIds ?? [];
    const prochainDiscours: EtatDiscoursKami = {
      ...(pistes ? { pistes } : {}),
      dernierSujet: opts.sujetDiscours ?? (opts.conversationPure ? 'discussion' : ids.length ? 'recherche' : discBase.dernierSujet),
      dernieresOffresIds:
        pistes && !ids.length ? [] : opts.conserverListeDiscours && discBase.dernieresOffresIds.length > 0
          ? discBase.dernieresOffresIds
          : ids.length
            ? ids.slice(0, 10)
            : discBase.dernieresOffresIds,
      dernierStudio: opts.studioDiscours !== undefined ? opts.studioDiscours : discBase.dernierStudio,
      derniereVille: opts.villeDiscours !== undefined ? opts.villeDiscours : discBase.derniereVille,
      derniereQuestion: question,
      enPauseBoulot: opts.enPauseBoulot !== undefined ? opts.enPauseBoulot : discBase.enPauseBoulot,
      nbTours: discBase.nbTours + 1,
    };
    return {
      texte: propre,
      texteOral: typo(opts.texteOral ?? propre),
      humeur,
      emotionVisage: opts.emotionVisage ?? emotionDepuisHumeur(humeur, estDark),
      persona,
      offresIds: ids,
      exact: opts.exact ?? true,
      demande: opts.demande ?? null,
      recherche: opts.recherche ?? null,
      discours: prochainDiscours,
      ...(opts.conversationPure ? { conversationPure: true } : {}),
      ...(opts.cameo ? { cameo: { de: opts.cameo.de, texte: typo(opts.cameo.texte) } } : {}),
      ...(opts.action ? { action: opts.action } : {}),
      ...(opts.navigationChateau ? { navigationChateau: opts.navigationChateau } : {}),
      ...(opts.coachCv ? { coachCv: opts.coachCv } : {}),
      ...(opts.memoireMaj ? { memoireMaj: opts.memoireMaj } : {}),
      ...(opts.souvenirsUtilises?.length ? { souvenirsUtilises: opts.souvenirsUtilises } : {}),
    };
  };

  const aIndiceEmploi = contientIndiceEmploi(n);
  const citeStudioSource = STUDIOS_SOURCES.some(s =>
    s.aliasEntreprise.some(alias => {
      const a = normaliserNomStudio(alias);
      return a.length >= 4 && n.includes(a);
    }),
  );

  // ── 0. Commandes de Mémoire Persistante (écrire / consulter / oublier) ────────────────────
  const cmdMemoire = detecterCommandeMemoire(question);
  if (cmdMemoire) {
    const etatMem = memoire ?? { version: 1, autoEnrichir: true, souvenirs: [], dernierOubliLe: null };
    const storageCible = persisterMemoire ? undefined : null;

    if (cmdMemoire.type === 'refus_secret') {
      const rep = estDark
        ? 'Stop tout de suite. Je ne note JAMAIS un mot de passe, un jeton ou une donnée bancaire dans mon carnet. Garde tes clés à l’abri.'
        : 'Oups, je préfère ne jamais enregistrer quelque chose qui ressemble à un mot de passe, une clé ou un numéro sensible ! Tes secrets restent en sécurité.';
      return emballer(rep, estDark ? 'jauge' : 'rassurante' as HumeurCerveau, {
        conversationPure: true,
        emotionVisage: 'rassurante',
        sujetDiscours: 'memoire',
      });
    }

    if (cmdMemoire.type === 'memoriser') {
      let courant = etatMem;
      const ajoutes: SouvenirPlanete[] = [];
      for (const e of cmdMemoire.entrees) {
        const r = enregistrerSouvenirPlanete(
          courant,
          { ...e, extraitSource: question, parPersona: persona },
          storageCible,
        );
        courant = r.etat;
        if (r.souvenir) ajoutes.push(r.souvenir);
      }
      const resumeAjouts = ajoutes.map(s => s.valeur).join(', ');
      const rep = estDark
        ? ajoutes.length
          ? avecDetailsDark('memoire-note', `« ${resumeAjouts} »`)
          : 'Rien de nouveau dans le carnet.'
        : choisirVariante([
            `C’est bien gardé dans mon carnet : « ${resumeAjouts} » ! Tu peux voir, corriger ou effacer ce souvenir quand tu veux dans l’onglet Mémoire.`,
            `Promis, je m’en souviens : « ${resumeAjouts} » ! Je le garde précieusement pour nos prochaines discussions (et tu peux l’oublier d’un clic si tu changes d’avis).`,
          ], tour, historiqueReponses, 7);
      return emballer(rep, estDark ? 'clin' : 'contente', {
        conversationPure: true,
        emotionVisage: estDark ? 'douce' : 'joyeuse',
        sujetDiscours: 'memoire',
        memoireMaj: courant,
        souvenirsUtilises: ajoutes,
      });
    }

    if (cmdMemoire.type === 'oublier') {
      const r = supprimerSouvenirPlanete(
        etatMem,
        { tout: cmdMemoire.tout, categorie: cmdMemoire.categorie },
        storageCible,
      );
      const rep = r.nbSupprimes > 0
        ? estDark
          ? texteDark('memoire-oubli')
          : cmdMemoire.tout
            ? 'Voilà, j’ai tout effacé de mon carnet ! On repart sur une page toute blanche ensemble.'
            : 'C’est oublié tout de suite ! Mon carnet est mis à jour.'
        : estDark
          ? texteDark('memoire-vide')
          : 'Je n’avais aucun souvenir enregistré là-dessus pour le moment !';
      return emballer(rep, estDark ? 'jauge' : 'contente', {
        conversationPure: true,
        emotionVisage: 'douce',
        sujetDiscours: 'memoire',
        memoireMaj: r.etat,
      });
    }

    if (cmdMemoire.type === 'consulter') {
      const liste = cmdMemoire.categorie
        ? etatMem.souvenirs.filter(s => s.categorie === cmdMemoire.categorie)
        : etatMem.souvenirs;
      if (!liste.length) {
        const rep = estDark
          ? 'Pour l’instant, mon carnet est vierge. Dis-moi « souviens-toi que je préfère Lille » ou « retiens sans stage » si tu veux que je garde un repère.'
          : 'Je n’ai encore rien noté dans mon carnet ! Tu peux me dire par exemple « souviens-toi que je préfère le télétravail » et je le garderai pour toi.';
        return emballer(rep, estDark ? 'jauge' : 'contente', {
          conversationPure: true,
          emotionVisage: 'curieuse',
          sujetDiscours: 'memoire',
        });
      }
      const apercu = liste.slice(-5).map(s => s.libelle).join(' · ');
      const rep = estDark
        ? avecDetailsDark('memoire-lecture', `Carnet (${liste.length}) · ${apercu}. Tu peux corriger ou effacer ces notes dans « Mémoire ».`)
        : `Voici ce que je garde pour toi dans mon carnet (${liste.length}) : ${apercu}. Tu peux tout modifier ou effacer à ta guise !`;
      return emballer(rep, estDark ? 'clin' : 'contente', {
        conversationPure: true,
        emotionVisage: 'douce',
        sujetDiscours: 'memoire',
        souvenirsUtilises: liste.slice(-5),
      });
    }
  }

  if (estDark && discBase.recit && /^(?:de quoi on parlait|on parlait de quoi|rappelle.moi notre discussion)\b/.test(n)) {
    const scene = improviser('résume','resume',discBase.recit)!;
    const rep = emballer(scene.texte,'clin',{conversationPure:true});
    rep.discours.recit=scene.recit;
    return rep;
  }

  // ── 0.5. Rappel de la conversation immédiate (« de quoi on parlait ? », « tu te souviens de ce que je viens de dire ? ») ──
  if (
    /\b(de quoi on parlait|on parlait de quoi|qu[' ]est[- ]ce que je viens de (?:dire|te dire)|tu te souviens de ce que je (?:viens de (?:dire|te dire)|t[' ]ai dit)|rappelle[- ]moi notre discussion)\b/.test(
      n,
    )
  ) {
    const dernierEchange = historiqueEchanges[historiqueEchanges.length - 1];
    const qPrec = dernierEchange?.question ?? discBase.derniereQuestion;
    if (qPrec) {
      const studioNote = discBase.dernierStudio ? ` autour de ${discBase.dernierStudio}` : '';
      const rep = estDark
        ? `Évidemment que j’écoutais (un œil fermé ne veut pas dire sourd) : tu venais de me parler de « ${qPrec.slice(0, 70)} »${studioNote}. On reprend là-dessus ou tu changes d’angle ?`
        : `Bien sûr que j’écoutais ! Juste avant, tu me parlais de « ${qPrec.slice(0, 70)} »${studioNote}. Tu veux qu’on continue sur cette lancée ?`;
      return emballer(rep, estDark ? 'clin' : 'contente', {
        conversationPure: true,
        emotionVisage: 'curieuse',
      });
    }
    const rep = estDark
      ? 'On vient tout juste d’ouvrir la discussion — lance un premier sujet et tu verras si j’oublie une seule syllabe.'
      : 'On commence tout juste notre discussion ! Dis-moi ce que tu as sur le cœur et je suivrai le fil avec toi.';
    return emballer(rep, estDark ? 'jauge' : 'contente', {
      conversationPure: true,
      emotionVisage: 'curieuse',
    });
  }

  // ── 1. Célébration des bonnes nouvelles de Joanna (entretien obtenu, plan fini, démo bouclée) ──
  if (
    /\b(on m'a propose un entretien|j'ai (?:decroche|eu|obtenu) un entretien|entretien demain|entretien prevu|ils m'ont repondu oui|j'ai fini ma (?:demo|bande demo|scene)|j'ai boucle mon plan)\b/.test(
      n,
    )
  ) {
    let memMaj: EtatMemoirePlanetes | undefined;
    if (memoire) {
      const r = enregistrerSouvenirPlanete(
        memoire,
        {
          categorie: 'actualite',
          valeur: /\bentretien\b/.test(n) ? 'Entretien studio en vue' : 'Avancée créative bouclée',
          extraitSource: question,
          parPersona: persona,
        },
        persisterMemoire ? undefined : null,
      );
      memMaj = r.etat;
    }
    const rep = estDark
      ? /\bentretien\b/.test(n)
        ? jouer('entretien-bravo', 'entretien-bis')
        : texteDark('bravo')
      : choisirVariante([
          'OUAAAH Joanna, félicitations !! Je suis tellement heureuse pour toi ! Je le note tout de suite dans mon carnet : tu vas briller, prépare tes plans préférés de Wakfu et Bestiale pour leur raconter tes choix d’acting !',
          'Quelle nouvelle géniale !! Ton travail finit toujours par parler pour toi. Respire un grand coup, montre ta bande démo avec fierté — on peut préparer tes réponses ensemble si tu veux !',
        ], tour, historiqueReponses, 10);
    return emballer(rep, estDark ? 'clin' : 'contente', {
      conversationPure: true,
      emotionVisage: 'joyeuse',
      sujetDiscours: 'celebration',
      ...(memMaj ? { memoireMaj: memMaj } : {}),
    });
  }

  // ── 1.2. Empathie prioritaire (refus, fatigue, doute sur la vitesse) ────────────────────────
  if (/\b(refus|refusee?|rejet|marre|fatiguee?|epuisee?|decouragee?|triste|nulle|trop lente|j'y arrive pas|stress|angoiss)\b/.test(n)) {
    const rep = estDark
      ? avecDetailsDark(tour % 2 ? 'soutien-bis' : 'soutien',
          /\b(refus|refusee?|rejet)\b/.test(n)
            ? 'Un refus ne résume pas ton travail. On peut relire le retour ensemble quand tu voudras.'
            : 'On reprend à ton rythme, un dessin à la fois.')
      : choisirVariante([
          'Un coup dur ou un refus, ça pèse vraiment. Prends le temps de souffler : ton parcours sur Wakfu, Bestiale et en vidéo mapping reste super solide.',
          'Tu n’as rien à prouver dans l’urgence aujourd’hui. Pose ton stylet cinq minutes, bois un truc chaud, je reste là avec toi.',
          'C’est normal d’avoir des journées plus lourdes. On peut juste discuter tranquillement — les annonces attendront que tu aies envie de les ouvrir.',
        ], tour, historiqueReponses, 12);
    return emballer(rep, 'douce', {
      conversationPure: !aIndiceEmploi,
      emotionVisage: 'rassurante',
      sujetDiscours: 'soutien',
      enPauseBoulot: true,
    });
  }

  // ── 1.5. Changement de sujet explicite / Pause hors-boulot ─────────────────────────────────
  if (
    /\b(changeons de sujet|change de sujet|parlons d'autre chose|autre sujet|arrete de parler boulot|pas de boulot|pause boulot|oublie les offres deux minutes)\b/.test(
      n,
    )
  ) {
    const rep = estDark
      ? jouer('pause-boulot', 'pause-bis')
      : choisirVariante([
          'Avec grand plaisir ! Je range les annonces sous les nuages. De quoi tu as envie de papoter : dessin, anime, cosplay, musique ou ta journée ?',
          'Changement de cap ! Zéro boulot promis tant que tu ne m’en redemandes pas. Raconte-moi ce qui te ferait plaisir !',
        ], tour, historiqueReponses, 16);
    return emballer(rep, estDark ? 'clin' : 'contente', {
      conversationPure: true,
      emotionVisage: 'curieuse',
      sujetDiscours: 'discussion',
      enPauseBoulot: true,
      demande: null,
      recherche: null,
    });
  }


  // « Ya du boulot ? » est une intention, pas une expression à rechercher dans les titres.
  const phrase = n.replace(/[^a-z0-9 -]/g, ' ').replace(/\s+/g,' ').trim();
  const avant = discBase.pistes;
  const invitation = /^(?:(?:dis |salut |hey |coucou |alors |dark |kami |bon |et |du coup |est ce qu |il |tu |toi |oui )*)(?:y ?a(?:urait)?(?: t il)?|t ?as|as tu|aurais tu|trouve moi|montre moi|cherche moi|je (?:cherche|veux)|donne moi|il me faut|on a|on trouve|tu as trouve|j ai besoin)(?: quelque chose| quoi| trouve)? (?:un peu |du |un |des |de |le |la |mon |ton |quelques |nouveau |nouveaux |nouvelles |comme )*(?:boulot|boulots|taf|taff|travail|jobs?|postes?|offres?|missions?|pistes?|emploi|trucs?|t[r]?ucs? pour moi)(?: (?:pour moi|la|aujourd hui|ce matin|ce soir|a me proposer|en ce moment|de dispo|de neuf|ou quoi|stp|s il te plait|dans le coin|en france|a paris|en teletravail|en cdi|en cdd|en stage|en remote|en hybride|en freelance))*$/.test(phrase)
     || /^(?:(?:et |alors |du coup |bon )*)(?:ca recrute|qui recrute|tu (?:as|m as) trouve quoi|t as quoi pour moi|tu me conseilles quoi|on postule ou|quoi de neuf (?:cote|comme) (?:taf|boulot|offres)|du (?:taf|boulot|travail)|je cherche du travail|je veux bosser)(?: aujourd hui| pour moi| en france| la| en ce moment)?$/.test(phrase);
  const accord = /^(?:oui|vas y|ok|ouais|d accord|allez|pourquoi pas|oui stp|oui vas y|montre)$/.test(phrase);
  const relance = accord && avant?.proposer==='elargir'?'sans filtre':phrase.replace(/^(?:(?:et|mais|ou|ok|oui|alors|sinon|juste|seulement|plutot|uniquement|cherche|aussi|du coup|pour moi) )+/, '');
  const sans = /^(?:sans|retire|enleve|oublie) (?:le |la |l |filtre )?(?:teletravail|france|contrat|ville|cdi|cdd|stage|remote)$/.test(relance);
  const critere = /^(?:(?:en |a |du |sur |un |100 |full )?(?:france|remote|teletravail|hybride|cdi|cdd|cddu|alternance|stage|freelance|paris|lyon|montreal|toulouse|rennes|bordeaux|lille|nantes|marseille|angouleme|londres|annecy|bruxelles)(?: complet| total| seulement| uniquement| stp| et)? *)+$/.test(relance);
  const avance = /^(?:suivantes?|encore|les autres|la suite|autre chose|montre moi les autres|d autres(?: offres)?|bof|change|quoi d autre|les suivantes)$/.test(relance);
  const raz = /^(?:repars de zero|partout|toutes les offres|tout le catalogue|sans filtre[s]?|on recommence|peu importe)$/.test(relance);
  if (invitation || (avant && (critere || sans || avance || raz))) {
    const f: NonNullable<EtatDiscoursKami['pistes']> = pistes = { ...(raz||invitation?{}:avant), page: avance ? (avant?.page ?? 0)+1 : 0, selection:undefined, proposer:undefined };
    const mode = phrase.match(/\b(cdi|cdd|cddu|stage|freelance|alternance)\b/)?.[1];
    if(mode||/contrat/.test(relance)) f.contrat=sans?undefined:mode;
    if(/\bfrance\b/.test(phrase)) { f.france=!sans;f.ville=undefined; }
    const ville = phrase.match(/\b(paris|lyon|montreal|toulouse|rennes|bordeaux|lille|nantes|marseille|angouleme|londres|annecy|bruxelles)\b/)?.[1];
    if(ville||/ville/.test(relance)){ f.ville=sans?undefined:ville;if(ville)f.france=false; }
    if(/\b(remote|teletravail|hybride)\b/.test(phrase)) f.distance=sans?undefined:/hybride/.test(phrase)?'souple':'total';
    const liste = meilleures.filter(o=>
      (!f.france||estOffreEnFrance(o)) && (!f.ville||norm(o.lieu.ville??'').split(/[,(/]/)[0]?.trim()===f.ville)
      && (!f.contrat||norm(o.contrat)===f.contrat)
      && (!f.distance||o.teletravail===(f.distance==='total'?'total':'hybride')));
    const filtres=[f.france?'France':null, f.ville && f.ville[0]!.toUpperCase()+f.ville.slice(1), f.contrat?.toUpperCase(),f.distance==='total'?'100 % à distance':f.distance?'hybride':null].filter(Boolean).join(' · ');
    const trio=liste.slice(f.page*3,f.page*3+3);
    const premiere=trio[0];
    const meta={offresIds:trio.map(o=>o.id),sujetDiscours:'recherche' as const,enPauseBoulot:false,villeDiscours:f.ville??null,studioDiscours:null};
    if(!premiere){
      if(f.page>0) f.page=-1;
      if(!liste.length) f.proposer="elargir";
      const manque=!meilleures.length?'Je n’ai aucune fiche vérifiée à te montrer pour l’instant.':liste.length?'C’était la dernière fiche. Dis « encore » pour revenir à la première.':'Aucune fiche pour « '+filtres+' ». Essaie « sans filtre » ou change un critère.';
      return emballer(estDark&&!liste.length?avecDetailsDark('trouve-vide',manque):manque,'jauge',{...meta,exact:false});
    }
    const accroche:CleVoixDarkKami = invitation?'clin':f.distance==='total'?'studio-teletravail':f.france?'studio-france':'trouve-exact';
    f.proposer=trio.length>1?'comparer':'detail';
    const bilan=liste.length+' offre'+(liste.length>1?'s':'')+(filtres?' · '+filtres:' dans la vigie')+'. ';
    const details=bilan+(avance?'La suite commence par ':estDark?'Je regarderais d’abord ':'Je te propose ')+resumeCourtOffre(premiere)+'. '+(trio.length>1?'On compare les deux premières ?':'Tu veux le détail ?');
    return emballer(estDark?avecDetailsDark(accroche,details):details,estDark?'clin':'contente',{...meta,recherche:construireRechercheSynth(question,trio,liste.length)});
  }
  if(avant){
    if((avant.proposer==='comparer'&&accord)||/^(?:compare|compare les deux|compare les deux premieres|laquelle|laquelle tu choisirais|laquelle tu me conseilles|tu prendrais laquelle|j hesite entre les deux)$/.test(relance)){
      pistes={...avant,proposer:undefined};
      const [a,b]=discBase.dernieresOffresIds.map(id=>meilleures.find(o=>o.id===id));
      if(!a||!b)return emballer('Il me manque une deuxième fiche. On élargit la sélection ?','jauge',{conserverListeDiscours:true,exact:false});
      const ligne=(o:OffreAnalysee)=>{
        const paie=salaireDeOffre(o);
        return propreNom(o.entreprise)+' · '+o.analyse.score+' % · '+LIBELLE_CONTRAT[o.contrat]+' · '+LIBELLE_TELETRAVAIL[o.teletravail]+(paie?' · '+formaterSalaire(paie):' · salaire non indiqué');
      };
      const avis=a.analyse.score===b.analyse.score?'Même score. Tu privilégies la distance ou le type de contrat ?':'Pour le profil, je commencerais par '+propreNom(a.entreprise)+'. Tu veux creuser la première ou la deuxième ?';
      const detail=ligne(a)+'\n'+ligne(b)+'\n'+avis;
      return emballer(estDark?avecDetailsDark('trouve-exact',detail):detail,'jauge',{offresIds:[a.id,b.id],conserverListeDiscours:true});
    }
    const rang=/(?:^| )(?:la |le |numero |n )?(1ere|1re|1|premiere?|2eme|2e|2|deuxieme|seconde?|3eme|3e|3|troisieme)$/.exec(phrase)?.[1];
    const suite=/^(?:detail|le detail|pourquoi|pourquoi celle la|pourquoi elle|dis m en plus|combien|quel contrat|le salaire|ca paie combien|elle est ou|c est ou|et le salaire|elle paie combien)$/.test(relance);
    if(rang||suite||(accord&&avant.proposer==='detail')){
      pistes={...avant,proposer:undefined};
      const index=rang&&/^(2|deux|sec)/.test(rang)?1:rang&&/^(3|trois)/.test(rang)?2:0;
      const id=!rang&&avant.selection?avant.selection:discBase.dernieresOffresIds[index];
      const o=id&&meilleures.find(o=>o.id===id);
      if(!o)return emballer('Je n’ai pas cette fiche dans la sélection. On repart sans filtre ?','jauge',{exact:false, conserverListeDiscours:true});
      pistes.selection=o.id;
      const sal=salaireDeOffre(o);
      const texte=/paie|salaire|combien/.test(relance)?propreNom(o.entreprise)+(sal?' indique '+formaterSalaire(sal)+'.':' n’indique pas de rémunération exploitable sur cette fiche.'):detaillerOffreSuivi(o,estDark);
      return emballer(estDark?avecDetailsDark('trouve-exact',texte):texte,'jauge',{offresIds:[o.id],conserverListeDiscours:true,studioDiscours:propreNom(o.entreprise)});
    }
    if(/compare|hesite|laquelle/.test(n)) pistes=avant;
  }
  if(estDark&&/^(?:qu est ce que tu sais faire|a quoi tu sers|tu sais faire quoi|tu peux faire quoi|comment tu peux m aider|tu peux m aider)$/.test(phrase)){
    pistes=avant;
    return emballer(avecDetailsDark('identite','Dis « Ya du boulot ? », puis « en France » et « la deuxième ». Je garde le fil. Ou donne-moi une phrase à revoir dans Crayon CV. Pour le reste, on peut aussi papoter.'),'clin',{conversationPure:true});
  }
  if(estDark&&/^(?:salut |hey )?(?:et toi|tu fais quoi|tu as fait quoi|t as fait quoi|quoi de neuf|tu penses a quoi|ta journee|tu racontes quoi)(?: la| aujourd hui| de beau)?$/.test(phrase)){
    pistes=avant;
    return emballer(avecDetailsDark('identite',discBase.enPauseBoulot?'J’ai tenté de dessiner le silence. Kami a ajouté des paillettes. Et toi, tu dessinerais quoi ce soir ?':'Je surveille la porte du coin de l’œil. Si tu promets de ne pas y toucher, on peut papoter. Comment s’est passée ta journée ?'),'clin',{conversationPure:true});
  }
  // ── 1.8. Navigation conversationnelle dans les pièces du Château ──────────────────────────
  const navChateau = detecterNavigationChateau(n, estDark);
  if (navChateau) {
    const phrasesKami: Record<DestinationNavigationChateau, string> = {
      chambre: 'Je t’ouvre le passage vers ta Chambre privée ! Traverse la lumière dorée du château.',
      atelier: 'Direction l’Atelier et ta Table lumineuse 24 ips ! On franchit la porte ensemble.',
      mur: 'Je te guide jusqu’au Mur d’œuvres et de projection du château !',
      vigie: `Cap sur la Vigie pour explorer les ${total} offres vérifiées du château !`,
      observatoire: 'Allons sous la coupole de l’Observatoire contempler tes univers créatifs !',
      chateau: 'Je déplie la maquette 360° du Château de papier devant toi ! Choisis la porte que tu veux traverser.',
      salaires: 'Je t’emmène consulter le tableau comparatif des salaires publiés !',
      prospecteur: 'Cap sur le Lot Prospecteur vérifié du Nexus !',
      'dark-kami': 'J’appelle Dark Kami ! Prépare-toi, il va sûrement prétendre qu’il faisait la sieste.',
      'planete-kami': 'Tu es déjà avec moi au cœur du Nexus !',
    };
    const phrasesDark: Record<DestinationNavigationChateau, string> = {
      chambre: texteDark('passage-chambre'),
      atelier: texteDark('passage-atelier'),
      mur: 'Passage ouvert vers le Mur d’œuvres. Va vérifier ta mise en scène.',
      vigie: `Je t’ouvre la Vigie (${total} annonces en vue). Trie avec méthode.`,
      observatoire: 'Cap sur l’Observatoire. La vue plongeante depuis la table lumineuse vaut le détour.',
      chateau: texteDark('passage-chateau'),
      salaires: 'Allons voir les chiffres réels sur la page Salaires.',
      prospecteur: 'Ouverture du Lot Prospecteur validé (zéro envoi automatique, comme toujours).',
      'dark-kami': 'Je suis déjà juste devant toi, pas besoin de double invocation.',
      'planete-kami': 'Très bien, retourne voir les nuages roses de Planète Kami. Je retourne à ma sieste.',
    };
    const actionCompat =
      navChateau.cible === 'dark-kami'
        ? 'invoquer-dark'
        : navChateau.cible === 'planete-kami'
          ? 'retour-kami'
          : navChateau.cible === 'salaires'
            ? 'ouvrir-salaires'
            : undefined;
    return emballer(estDark ? phrasesDark[navChateau.cible] : phrasesKami[navChateau.cible], estDark ? 'clin' : 'contente', {
      conversationPure: true,
      emotionVisage: 'joyeuse',
      sujetDiscours: 'navigation',
      navigationChateau: navChateau,
      ...(actionCompat ? { action: actionCompat } : {}),
    });
  }

  // ── 1.9. Règle sacrée anti-postulation automatique & Humour direct (avant tout filtre thème !) ──
  if (/\b(postul\w*\s+automatiquement|envoi\s+automatique|postul\w*\s+tout\s+seul|candidat\w*\s+automatique\w*)\b/.test(n)) {
    const repLoi = estDark
      ? texteDark('regle-sacree')
      : 'Jamais de la vie ! Dans le Château KAMI, je cherche, je trie et je prépare tes pistes avec soin, mais c’est toujours toi qui relis et envoies tes candidatures.';
    return emballer(repLoi, estDark ? 'jauge' : 'contente', { conversationPure: true, emotionVisage: 'rassurante' });
  }

  if (
    /\b(blague|drole|rigole|ennuie|fais[- ]moi rire)\b/.test(n) &&
    !/\b(offres?|annonces?|postes?|studios?|cdi|cdd|paris|lille|lyon)\b/.test(n)
  ) {
    const rep = estDark
      ? jouer('humour', 'humour-bis')
      : choisirVariante([
          'Pourquoi un animateur 2D ne s’inquiète jamais en retard ? Parce qu’il suffit de passer le trajet « en deux » à 12 ips ! ✨',
          'Si tu veux te défouler une minute, Dark Kami a refait tout son jeu Casse-Planètes : il prétend que tirer à pleine patate sur des noyaux stellaires est un « exercice de précision » !',
          'L’autre jour j’ai envoyé un pétale rose sur l’anneau de Dark Kami : il a râlé pendant dix minutes mais il l’a gardé en marque-page !',
        ], tour, historiqueReponses, 127);
    return emballer(rep, estDark ? 'clin' : 'contente', { conversationPure: true, emotionVisage: 'joyeuse' });
  }

  // ── 2. Déclencheurs canoniques Dark Kami (Porte Interdite, Rose Intégral, Jalousie, Chakra, Sommeil) ──
  if (estDark && /\b(porte|ouvre(?! (?:la|le) (?:prem|deux|trois|sec|[123]))|derriere|secret|cache|royaume|interdite|cle|verrou)\b/.test(n)) {
    const rep = /\b(deux|2) semaines?\b/.test(n) ? texteDark('porte-marche')
      : /\bpoignee\b/.test(n) ? texteDark('porte-poignee')
      : jouer('porte-toc-1', 'porte-toc-2', 'porte-poignee');
    return emballer(rep, 'porte', { conversationPure: true, emotionVisage: 'surprise' });
  }

  if (estDark && /\b(mignon|adorable|beau|bg|classe|je t'aime|t'aime|gentil|sympa|trop fort|bravo|j'adore|styl[eé])\b/.test(n) && !/\boffres?\b/.test(n)) {
    const rep = jouer('compliment-1', 'compliment-2');
    return emballer(rep, 'rose', {
      conversationPure: true,
      emotionVisage: 'timide',
      cameo: tour % 2 === 0
        ? { de: 'kami', texte: 'OOOOH ! Tu es tout rose ! On est jumeaux maintenant ! ✨' }
        : undefined,
    });
  }

  // Compliment adressé à Planète Kami (émotion timide + rougeur kawaii !)
  if (!estDark && /\b(mignonne|adorable|gentille|belle|je t'aime|t'es choue?|trop choue?|j'adore te parler|merci d'etre la)\b/.test(n) && !/\boffres?\b/.test(n)) {
    const rep = choisirVariante([
      'Oh… tu vas faire briller mes joues encore plus rose que mes nuages ! Merci Joanna, j’adore veiller sur ton atelier.',
      'Hihi, c’est trop gentil ! Tant que tu te sens bien ici pour dessiner, rêver ou explorer à ton rythme, je suis la plus heureuse des planètes.',
    ], tour, historiqueReponses, 25);
    return emballer(rep, 'contente', {
      conversationPure: true,
      emotionVisage: 'timide',
    });
  }

  if (estDark && /\b(prefere l'autre|autre kami|planete kami|elle est mieux|mieux que toi|jaloux)\b/.test(n)) {
    const rep = /\bjaloux\b/.test(n) ? texteDark('jaloux') : texteDark('jaloux-bis');
    return emballer(rep, 'vexe', { conversationPure: true, action: 'retour-kami', emotionVisage: 'surprise' });
  }

  if (estDark && /\b(teleporte|chakra|invoque|viens ici|deplace)\b/.test(n)) {
    const rep = choisirVariante([
      'Aïe… tu sais combien de chakra ça me coûte une téléportation instantanée ?! J’ai une migraine cosmique. Bon, je suis là.',
      'Stop les invocations à la chaîne, mon crâne va exploser. Bref — me voilà en orbite, je t’écoute.',
      'Téléportation réussie, réserve de chakra en baisse. Ça a intérêt à être une discussion intéressante.',
    ], tour, historiqueReponses, 31);
    return emballer(rep, 'teleporte', { conversationPure: true, emotionVisage: 'surprise' });
  }

  if (estDark && /\b(dors|dort|reveille|ecoutes|baille|sieste|flemme)\b/.test(n)) {
    // Le clin d’œil du ping-pong ne ressort qu’une vraie fiche, toujours présente.
    const premiere = discBase.dernieresOffresIds[0];
    const cible = premiere && discBase.dernierSujet === 'recherche' && !discBase.enPauseBoulot
      ? offresParId.get(premiere) : undefined;
    if (cible) {
      return emballer(avecDetailsDark('clin', resumeCourtOffre(cible)), 'clin', {
        offresIds: [cible.id], conserverListeDiscours: true, sujetDiscours: 'recherche',
        demande: demandePrecedente, emotionVisage: 'curieuse',
      });
    }
    const rep = jouer('ecoute', 'reveil');
    return emballer(rep, 'clin', { conversationPure: true, emotionVisage: 'curieuse' });
  }

  // Demande d'invoquer Dark Kami depuis Planète Kami
  if (!estDark && /\b(dark kami|doppelganger|alter ego|invoque.*dark|appelle.*dark)\b/.test(n)) {
    const rep = choisirVariante([
      'Oh ! Tu veux voir Dark Kami ? Il fait toujours semblant de râler, mais il adore discuter en cachette. Clique sur « Dark Kami » pour l’invoquer !',
      'Chut, s’il entend son nom il va encore arriver en bâillant comme s’il faisait la sieste ! Tu peux basculer dans sa dimension juste ici.',
    ], tour, historiqueReponses, 41);
    return emballer(rep, 'contente', {
      conversationPure: true,
      emotionVisage: 'joyeuse',
      action: 'invoquer-dark',
      navigationChateau: { cible: 'dark-kami', libelle: 'Invoquer Dark Kami', href: '#today', cinematique: false },
      cameo: { de: 'dark', texte: 'J’ai entendu mon nom. Pousse-toi, la fraise.' },
    });
  }

  // ── 2.2. Suivi Anaphorique sur les Offres Précédentes & Gestion de l'Ambiguïté ─────────────
  const cibleRangMatch = n.match(/\b(la premiere|le premier|la 1ere|la deuxieme|le deuxieme|la seconde|la 2e|la troisieme|le troisieme|la 3e)\b/);
  const questionSurOffreActive =
    cibleRangMatch !== null ||
    /\b(celle[- ]la|celle[- ]ci|ce poste|cette offre|cette annonce|pourquoi tu me (?:la |le )?conseilles|qu est[- ]ce qui manque dessus|quel contrat sur celle|chez eux c est)\b/.test(
      n,
    );

  if (questionSurOffreActive && !aIndiceEmploi) {
    const idsConnus = discBase.dernieresOffresIds;
    if (idsConnus.length > 0) {
      const rang = cibleRangMatch
        ? /deuxieme|seconde|2e/.test(cibleRangMatch[1]!)
          ? 1
          : /troisieme|3e/.test(cibleRangMatch[1]!)
            ? 2
            : 0
        : 0;
      const idCible = idsConnus[Math.min(rang, idsConnus.length - 1)]!;
      const offreCible = offresParId.get(idCible);
      if (offreCible) {
        return emballer(detaillerOffreSuivi(offreCible, estDark), estDark ? 'jauge' : 'contente', {
          offresIds: [offreCible.id],
          emotionVisage: 'curieuse',
          sujetDiscours: 'recherche',
          studioDiscours: propreNom(offreCible.entreprise),
          conserverListeDiscours: true,
        });
      }
    }
    // Ambiguïté réelle : aucune offre discutée précédemment !
    const repAmbigue = estDark
      ? texteDark('ambigu')
      : 'Tu parles d’une annonce en particulier ? On n’en a pas encore affiché ensemble dans cet échange — dis-moi un métier, une ville ou « meilleures offres » et je te détaille celle que tu veux !';
    return emballer(repAmbigue, estDark ? 'jauge' : 'contente', {
      conversationPure: true,
      emotionVisage: 'curieuse',
    });
  }

  // Question géographique/comparative ambiguë sans contexte (« et là-bas ? », « j'hésite entre les deux », « cherche un truc bien »)
  if (
    (/^(?:et\s+)?(?:la[- ]bas|chez eux|dans cette ville|et pour ca)\s*\??$/.test(n) && !discBase.derniereVille && !discBase.dernierStudio) ||
    (/^(?:j'hesite entre les deux|laquelle est la mieux|tu choisis laquelle)\s*\??$/.test(n) && discBase.dernieresOffresIds.length < 2)
  ) {
    const repClarif = estDark
      ? 'C’est un peu flou, même pour mon radar orbital : tu penses à quelle ville ou quels deux studios exactement ? Donne-moi un nom et je tranche sans détour.'
      : 'J’ai peur de deviner de travers ! Tu penses à quelle ville ou à quels studios exactement ? Dis-moi leurs noms et je compare tout de suite pour toi.';
    return emballer(repClarif, estDark ? 'jauge' : 'contente', {
      conversationPure: true,
      emotionVisage: 'curieuse',
    });
  }

  // Comparaison directe entre les 2 premières offres du tour précédent (« j'hésite entre les deux », « laquelle tu conseilles ? »)
  if (
    /\b(j'hesite entre les deux|laquelle (?:est la mieux|tu conseilles|choisir)|compare les deux)\b/.test(n) &&
    discBase.dernieresOffresIds.length >= 2
  ) {
    const o1 = offresParId.get(discBase.dernieresOffresIds[0]!);
    const o2 = offresParId.get(discBase.dernieresOffresIds[1]!);
    if (o1 && o2) {
      const rep = estDark
        ? `Entre ${propreNom(o1.entreprise)} (${o1.analyse.score} %) et ${propreNom(o2.entreprise)} (${o2.analyse.score} %) : attaque d’abord ${propreNom(o1.entreprise)} (« ${propreNom(o1.titre)} »), son score colle plus directement à tes spécialités, puis garde ${propreNom(o2.entreprise)} en second tir.`
        : `Si tu hésites entre les deux : ${propreNom(o1.entreprise)} (« ${propreNom(o1.titre)} », ${o1.analyse.score} %) colle un tout petit peu mieux à ton profil que ${propreNom(o2.entreprise)} (${o2.analyse.score} %), mais les deux méritent un coup d’œil !`;
      return emballer(rep, estDark ? 'clin' : 'contente', {
        offresIds: [o1.id, o2.id],
        emotionVisage: 'curieuse',
        sujetDiscours: 'recherche',
        conserverListeDiscours: true,
      });
    }
  }

  // L'improvisation reste dans le fil de cette session. Un changement de
  // sujet abandonne la scène, sans inscrire les personnages dans le carnet.
  if (estDark) {
    const aparté = (texte: string, suite: Pick<EtatDiscoursKami, 'conte' | 'confidence' | 'recit'> = {}) => {
      const rep = emballer(texte, 'clin', { conversationPure: true, sujetDiscours: 'discussion' });
      Object.assign(rep.discours, suite);
      return rep;
    };
    const scene = improviser(question, phrase, discBase.recit);
    if (scene) return aparté(scene.texte, { recit: scene.recit });
    const conte = discBase.conte;
    if (/\b(invente|inventer|raconte|raconter|imagine|imaginons|ecris|improvise|creons)\b.*\b(histoire|conte|aventure)\b/.test(phrase)) {
      return aparté('Une seule histoire. Après, je dors. À minuit, une baleine minuscule cogne à ma fenêtre. Elle a perdu sa maison. On cherche sous la mer ou dans le ciel ?', { conte: { lieu: 'ciel', etape: 'choix' } });
    }
    if (conte && !aIndiceEmploi && !/\b(stop|arrete|laisse tomber|autre sujet|au revoir|bonne nuit)\b/.test(phrase)) {
      if (conte.etape === 'choix' && /\b(mer|ocean|eau|plonge|ciel|espace|etoiles|vole|nuages|choisis|continue)\b/.test(phrase)) {
        const mer = /\b(mer|ocean|eau|plonge)\b/.test(phrase);
        const depart = mer
          ? 'Je plonge. Mes cratères font des bulles. Pas un mot à Kami. Au fond, une maison en coquillage nous demande le prénom de la petite.'
          : 'La petite s’accroche à mon anneau. Au-dessus des nuages, un phare clignote en morse. Il demande son prénom.';
        return aparté(depart + ' Tu l’appelles comment ?', { conte: { lieu: mer ? 'mer' : 'ciel', etape: 'nom' } });
      }
      if (conte.etape === 'nom') {
        const nom = question.replace(/^(?:elle s['’]appelle|je l['’]appelle|appelons[- ]la|son nom est)\s+/i, '').replace(/[.!]+$/, '').trim();
        if (/^\p{L}[\p{L}’'-]{0,20}$/u.test(nom) && !/^(?:salut|bonjour|merci|non|oui|stop)$/.test(phrase)) {
          const lieu = conte.lieu === 'mer' ? 'Le coquillage bâille.' : 'Le phare ouvre un œil.';
          return aparté(nom + '… ' + lieu + ' Une voix répond « Enfin ! » et une clé tombe sur mon nez. On ouvre ou on frappe ?', { conte: { ...conte, nom, etape: 'denouement' } });
        }
      }
      if (conte.etape === 'denouement' && /\b(ouvre|ouvrir|frappe|frapper|toque|toc|cle|suite|continue)\b/.test(phrase)) {
        const entree = /frapp|toque|toc/.test(phrase) ? 'Trois coups. La porte répond en chantant.' : 'Je tourne la clé. La porte éternue.';
        const maison = conte.lieu === 'mer' ? 'dans son coquillage' : 'tout en haut du phare';
        return aparté(entree + ' ' + conte.nom + ' retrouve sa famille ' + maison + '. Elle me laisse une étoile de poche. Je la garde pour éclairer mes siestes, évidemment.');
      }
    }
    if (/\b(ma journee|journee (de dingue|nulle|geniale|pourrie|incroyable)|ce qui m est arrive)\b/.test(phrase) && !aIndiceEmploi)
      return aparté('Attends, je baisse le son des étoiles. C’est quel moment de ta journée qui te reste en tête ?', { confidence: 'jour' });
    if (/\b(j ai dessine|je viens de dessiner|je fais un dessin|mon croquis|mon dessin)\b/.test(phrase) && !aIndiceEmploi)
      return aparté('Je peux jeter un œil par-dessus ton épaule ? Enfin… façon de parler. Qu’est-ce que tu as préféré dessiner ?', { confidence: 'dessin' });
    if (discBase.confidence && !aIndiceEmploi && !/[?]/.test(question) && !/\b(merci|salut|bonjour|stop|bonne nuit|au revoir)\b/.test(phrase)) {
      if (discBase.confidence === 'dessin')
        return aparté(/yeux|regard/.test(phrase) ? 'Le regard, hein ? Essaie de déplacer juste le reflet. Deux millimètres et ton perso a déjà un secret.' : 'Moi, je garderais ce morceau sur un calque à part. Tu le verrais bouger comment ?');
      return aparté(/rate|nul|mal|decu|difficile|pleur|dispute/.test(phrase)
        ? 'Aïe. Pas étonnant que ça te reste en tête. Tu veux vider ton sac ou réfléchir à la suite ?'
        : 'Et toi, sur le coup, tu as réagi comment ? J’essaie de me représenter la scène.');
    }
  }

  // ── 2.5. Vraie discussion vivante multi-tours (ZÉRO offre poussée tant qu'on discute !) ────
  if (!aIndiceEmploi && !citeStudioSource && !question.includes('«') && !question.includes('"')) {
    // a) Salutations pures (« yo », « wesh », « salut », « coucou », « bonjour », « hey »…)
    if (/^(y+o+|wesh|salut|slt|bonjour|bonsoir|coucou|cc|kikou|hello|hey+|hi|re|ola|holla)\b/.test(n) && n.split(/\s+/).length <= 5) {
      const souvenirActu = memoire?.souvenirs.find(s => s.categorie === 'actualite' || s.categorie === 'ville');
      const clinMemoireKami =
        tour === 0 && souvenirActu
          ? ` (J’ai toujours ton repère « ${souvenirActu.valeur} » bien au chaud dans mon carnet !)`
          : '';
      const bonjourDark = jouer('salut', 'salut-bis');
      const rep = estDark
        ? tour === 0 && souvenirActu
          ? `${bonjourDark}\nJ’ai toujours « ${souvenirActu.valeur} » dans mon carnet.`
          : bonjourDark
        : choisirVariante(
            tour === 0
              ? [
                  `Yo Joanna ! Ça me fait super plaisir de te voir passer par ici. Comment tu te sens aujourd’hui ?${clinMemoireKami}`,
                  `Coucou ! Pose-toi tranquillement près des nuages, rien ne presse. Tu sors d’une séance de dessin ou tu viens juste papoter ?${clinMemoireKami}`,
                  `Salut ! Trop contente que tu viennes me parler. Ta journée se passe comment ?${clinMemoireKami}`,
                ]
              : [
                  'Re-coucou ! Je suis toute ouïe, raconte-moi ce que tu as en tête.',
                  'Héhé, toujours en orbite avec toi ! On papote de quoi ?',
                ],
            tour,
            historiqueReponses,
            19,
          );
      return emballer(rep, estDark ? 'clin' : 'contente', {
        conversationPure: true,
        emotionVisage: estDark ? 'douce' : 'joyeuse',
        sujetDiscours: 'accueil',
      });
    }

    // b) Nouvelles du jour, humeur & small-talk (« t'as passé une bonne journée ? », « ça va ? », « tu fais quoi ? »…)
    if (
      /\b(bonne journee|ta journee|passe une bonne|comment ca va|comment vas|comment tu vas|ca va|tu vas bien|ca roule|ca gaze|ca dit quoi|quoi de beau|quoi de neuf|tu fais quoi|que fais[- ]tu|tu racontes quoi|bien dormi|et toi|moi ca va|ca va bien|tranquille|je fais une pause|pause cafe|je dessine|je gribouille|il pleut|il fait beau|the|cafe|chocolat chaud|musique|cosplay)\b/.test(
        n,
      )
    ) {
      const parleDeJournee = /\b(journee|dormi|matin|soir)\b/.test(n);
      const parleCreatif = /\b(dessine|gribouille|cosplay|musique|the|cafe|chocolat)\b/.test(n);
      if (parleCreatif) {
        const repCreatif = estDark
          ? choisirVariante([
              'Les meilleures poses naissent toujours pendant une pause café ou un gribouillage sans enjeu. Tu travailles un personnage perso ou juste un croquis libre ?',
              'Musique dans le casque, lumière tamisée et zéro recruteur dans la pièce : c’est la seule vraie méthode d’atelier. Tu es sur quelle ambiance là ?',
            ], tour, historiqueReponses, 32)
          : choisirVariante([
              'Oh j’adore ces moments d’atelier ! Une boisson chaude, un peu de musique et le stylet qui glisse tout seul… Tu dessines quoi de beau ?',
              'Rien de meilleur qu’une pause créative juste pour soi ! C’est du dessin perso, une idée de cosplay ou juste pour le plaisir du trait ?',
            ], tour, historiqueReponses, 34);
        return emballer(repCreatif, estDark ? 'clin' : 'contente', {
          conversationPure: true,
          emotionVisage: 'curieuse',
          sujetDiscours: 'discussion',
        });
      }
      const rep = estDark
        ? choisirVariante(
            parleDeJournee
              ? [
                  'Plutôt une bonne journée, oui : personne n’a réussi à crocheter ma Porte Interdite et le ciel d’éclipse est calme. Et la tienne, elle t’a laissée respirer un peu ?',
                  'Journée tranquille en orbite basse. J’ai trié mes crayons noirs par dureté et râlé deux ou trois fois pour la forme. Et toi, ta journée ressemble à quoi ?',
                  'Honnêtement ? Tant que personne ne m’appelle « mignon », ma journée est excellente. Et de ton côté, le moral est bon ?',
                ]
              : [
                  'Impeccable. Je flotte, je garde un œil sur l’atelier et je savoure le calme. Toi, tu es en pause ou en plein croquis ?',
                  'Ça roule sans accroc. Pas besoin de parler boulot tout de suite si tu veux juste souffler cinq minutes : tu faisais quoi à l’instant ?',
                  'Tranquille. J’écoutais le silence entre deux étoiles filantes. Raconte, comment tu te sens aujourd’hui ?',
                ],
            tour,
            historiqueReponses,
            33,
          )
        : choisirVariante(
            parleDeJournee
              ? [
                  'Franchement, une très douce journée ! J’ai regardé les petites îles-nuages tourner doucement et rangé mes rubans. Et toi, ta journée s’est bien passée ?',
                  'Oui, super agréable ! Le ciel du Nexus était tout calme aujourd’hui, parfait pour rêvasser un peu. Et la tienne, raconte-moi !',
                  'J’ai passé une belle journée en orbite, encore meilleure maintenant que tu viens discuter ! Tu as fait quoi de beau aujourd’hui ?',
                ]
              : [
                  'Ça va super bien, je flotte tout doucement au rythme des étoiles ! Et toi, tu prends une petite pause dessin ?',
                  'Je surveillais les nuages en t’attendant tranquillement. Pas besoin de parler d’annonces tant que tu n’en as pas envie — comment tu vas, toi ?',
                  'Trop contente de papoter avec toi ! Quand tu voudras chercher quelque chose tu me diras, mais là dis-moi d’abord comment tu te sens.',
                ],
            tour,
            historiqueReponses,
            39,
          );
      return emballer(rep, estDark ? 'clin' : 'contente', {
        conversationPure: true,
        emotionVisage: 'douce',
        sujetDiscours: 'discussion',
      });
    }

    if (estDark && /\b(t'es qui|tu es qui|qui es[- ]tu|parle[- ]moi de toi)\b/.test(n)) {
      return emballer(jouer('identite', 'identite-bis'), 'jauge', { conversationPure: true });
    }

    // c) Identité, goûts, univers KAMI & règle d'or de souveraineté
    if (
      /\b(t'es qui|tu es qui|qui es[- ]tu|parle[- ]moi de toi|ton histoire|tu aimes quoi|qu'est[- ]ce que tu aimes|ton film|ton anime|ta serie|tu manges quoi|quel age|ton jeu|casse[- ]planetes|pleine patate|postule automatiquement|envoi automatique)\b/.test(
        n,
      )
    ) {
      if (/\b(postule automatiquement|envoi automatique)\b/.test(n)) {
        const repLoi = estDark
          ? texteDark('regle-sacree')
          : 'Jamais de la vie ! Dans le Château KAMI, je cherche, je trie et je prépare tes pistes avec soin, mais c’est toujours toi qui relis et envoies tes candidatures.';
        return emballer(repLoi, estDark ? 'jauge' : 'contente', { conversationPure: true, emotionVisage: 'rassurante' });
      }
      const rep = estDark
        ? choisirVariante([
            'Je suis Dark Kami : l’alter ego nocturne du château. Officiellement grognon, officieusement allergique aux lettres de motivation molles — et champion de tir au Casse-Planètes.',
            'Ce que j’aime ? Les poses clés qui tiennent en trois traits, le café noir, et tirer à pleine patate sur des noyaux stellaires quand j’ai besoin de me défouler.',
            'Mon histoire tient en deux lignes : Planète Kami mettait trop de rose partout, quelqu’un devait bien garder la lucidité (et une Porte Interdite bien fermée).',
          ], tour, historiqueReponses, 44)
        : choisirVariante([
            'Je suis Planète Kami ! J’habite au cœur du manège de nuages : j’adore l’animation 2D faite avec le cœur, les carnets de croquis vivants et papoter avec toi entre deux plans.',
            'Ce que je préfère ? Les belles lignes d’action, la lumière d’un atelier calme le soir… et taquiner Dark Kami jusqu’à ce qu’il devienne tout rose !',
            'Je suis ta compagne d’orbite : on peut juste discuter de ta journée, de dessin, d’idées, retenir tes préférences dans mon carnet… et faire tourner mes îles quand tu cherches un studio.',
          ], tour, historiqueReponses, 46);
      return emballer(rep, estDark ? 'jauge' : 'contente', { conversationPure: true, emotionVisage: 'curieuse' });
    }

    // d) Réactions courtes, rires, remerciements & au revoir
    if (
      /^(ok|okay|d'accord|dac|cool|trop bien|trop cool|super|genial|nickel|parfait|carre|carrement|grave|oui|ouais|yep|non|nope|mdr+|lol|ptdr|haha+|hihi+|sympa|chouette|ah oui|je vois|merci.*|cimer.*|a plus.*|a bientot.*|au revoir.*|bye.*|ciao.*|bonne nuit.*|a demain.*)[.!?]*$/.test(
        n,
      )
    ) {
      if (/\b(merci|cimer)\b/.test(n)) {
        const rep = estDark
          ? jouer('merci', 'merci-bis')
          : choisirVariante([
              'Avec grand plaisir ! Je reste juste là si tu veux continuer à discuter.',
              'De rien Joanna ! Prends tout ton temps.',
            ], tour, historiqueReponses, 109);
        return emballer(rep, estDark ? 'jauge' : 'contente', { conversationPure: true, emotionVisage: 'joyeuse' });
      }
      if (/\b(a plus|a bientot|au revoir|bye|ciao|bonne nuit|a demain)\b/.test(n)) {
        const rep = estDark
          ? jouer('au-revoir', 'au-revoir-bis')
          : choisirVariante([
              'À très vite Joanna ! Passe un doux moment et reviens papoter quand tu veux.',
              'Bonne pause ! Je garde les étoiles et nos souvenirs allumés pour ton retour.',
            ], tour, historiqueReponses, 111);
        return emballer(rep, estDark ? 'clin' : 'contente', { conversationPure: true, emotionVisage: 'douce' });
      }
      const rep = estDark
        ? choisirVariante([
            'On est sur la même longueur d’onde. Tu as une idée derrière la tête ou on profite encore un peu du calme ?',
            'Heh. Au moins on se comprend sans faire de grands discours. Dis-moi quand tu veux lancer un sujet.',
            'Carré. Je garde le crayon prêt au cas où, mais zéro pression.',
          ], tour, historiqueReponses, 112)
        : choisirVariante([
            'Héhé, carrément ! Dis-moi tout ce qui te fait envie, on prend notre temps.',
            'J’adore cet état d’esprit ! On continue de papoter ou tu travailles sur un dessin en ce moment ?',
            'Trop chouette. Je t’écoute si tu veux me raconter la suite !',
          ], tour, historiqueReponses, 114);
      return emballer(rep, estDark ? 'clin' : 'contente', { conversationPure: true, emotionVisage: 'joyeuse' });
    }
  }

  if (estDark && /^(?:mon |le )?(?:crayon |aide )?cv[.!?]*$/.test(n)) {
    return emballer(texteDark('crayon-cv'), 'jauge', { sujetDiscours: 'cv' });
  }

  // ── 3. Coach CV / Lettre / Entretien / Crayon Impitoyable ─────────────────────────────────
  const guillemets = question.match(/[«"]([^»"]{12,260})[»"]/);
  if (guillemets || /\b(corrige|relis|ameliore|critique|reecris)\b.*\b(phrase|cv|lettre|texte|mail|pitch)\b/.test(n)) {
    const extrait = guillemets?.[1] ?? question.replace(/^(corrige|relis|ameliore|critique|reecris)\s*(ma phrase|mon cv|ma lettre|ce texte)?\s*:?\s*/i, '');
    const diag = analyserPhraseCvDarkKami(extrait || question, { neutre: ctx.autoriserExemples === true });
    const intro = estDark
      ? `${diag.critique} Proposition plus nette : « ${diag.proposition} »`
      : `Bonne base ! Voici une version plus directe pour un studio : « ${diag.proposition} » — ${diag.conseils[0] ?? 'garde une phrase courte et concrète.'}`;
    return emballer(intro, estDark ? 'jauge' : 'contente', { coachCv: diag, sujetDiscours: 'cv', emotionVisage: 'curieuse' });
  }

  if (/\b(cv|lettre|motivation|entretien|recruteur|portfolio|demoreel|demo reel|bande demo|pitch|postuler|candidature)\b/.test(n) && !/\b(paris|lille|lyon|nantes|angouleme|bordeaux|suisse|belgique|canada|teletravail|cdi|cdd|intermittence)\b/.test(n)) {
    const prod = profil.specialites.cut_out_2d.productions.map(p => p.titre).slice(0, 3).join(', ');
    const rep = estDark
      ? choisirVariante([
          `En entretien ou sur lettre, coupe court aux adjectifs vides : ouvre sur tes vraies prods (${prod}), Harmony/TVPaint et ta tenue de cadence. Colle une phrase entre guillemets si tu veux mon Crayon impitoyable.`,
          `Une démo de 45 à 60 secondes maximum, tes plans les plus lisibles dès les 5 premières secondes. Un superviseur décide avant la moitié : montre l’acting avant les cycles simples.`,
          `Sur chaque candidature, vérifie les 3 logiciels cités dans l’annonce et nomme-les tels quels. Le Calque Lumineux du Prisme Neon coche justement chaque exigence en direct pendant que tu écris.`,
        ], tour, historiqueReponses, 43)
      : choisirVariante([
          `Pour ta candidature, mets tout de suite en avant ${prod}, Toon Boom Harmony et tes compétences en layout/mapping. Tu peux aussi utiliser le Calque Lumineux du Prisme Neon pour vérifier chaque point de l’annonce !`,
          `Côté bande démo, garde tes plans les plus expressifs dans les 10 premières secondes et ajoute un carton propre (rôle exact + logiciel sur chaque plan).`,
          `Avant d’envoyer une lettre, colle-moi une phrase entre guillemets ou ouvre l’onglet Crayon de Dark Kami : on la rendra super nette ensemble.`,
        ], tour, historiqueReponses, 47);
    return emballer(rep, estDark ? 'jauge' : 'contente', { action: 'ouvrir-prisme', sujetDiscours: 'cv' });
  }

  // ── 4. Rythme Studio / Vitesse / Timing 24 ips / Harmony ─────────────────────────────────
  if (/\b(vitesse|vite|lenteur|rythme|timing|spacing|cadence|24\s*ips|12\s*ips|raccourci|raccourcis|toon boom|workflow|poser|pose cle|smear|pelure)\b/.test(n) && !/\b(offre|annonce|paris|lille|cdi|cdd|france|studio)\b/.test(n)) {
    const rep = estDark
      ? choisirVariante([
          'Pour accélérer sur Harmony : pose d’abord TOUTES tes clés en stepped (sur 2s ou 4s) avant de toucher un seul intervalle. Tant que la silhouette raconte le plan, ne nettoie rien.',
          'Gagne 30 % de temps en prod : utilise la librairie de substitutions (mains/bouches) au lieu de redessiner, et verrouille tes arcs sur 3 points (départ, breakdown, arrivée).',
          'Ouvre le Chrono 24 ips du Prisme Neon juste en dessous : compare un amorti sur 2s et un snappy sakuga en temps réel pour calibrer ton nombre d’images avant même d’ouvrir Harmony.',
        ], tour, historiqueReponses, 53)
      : choisirVariante([
          'Astuce cadence Harmony : bloque tes poses clés + breakdowns en mode stepped avant d’interpoler. Tu valides le rythme en 5 minutes et tu évites de refaire des intervalles inutiles !',
          'Pour gagner en vitesse sans perdre en acting, garde des favoris de mains/visages dans ta Drawing Substitution et teste ton espacement sur le Chrono 24 ips du Prisme Neon.',
          'Pense en « en deux » (12 ips) pour les mouvements posés et passe « en un » (24 ips) uniquement sur les impacts rapides ou les smears : c’est plus propre et deux fois plus rapide !',
        ], tour, historiqueReponses, 59);
    return emballer(rep, 'contente', { action: 'ouvrir-prisme', sujetDiscours: 'cadence', emotionVisage: 'joyeuse' });
  }

  // ── 5. Salaires publiés en direct ─────────────────────────────────────────────────────────
  if (/\b(salaire|salaires|paie|paye|remuneration|combien|argent|euro|euros|tarif|tjm|brut|net)\b/.test(n)) {
    const chiffrees = offres
      .filter(o => ctx.autoriserExemples === true || o.origine !== 'exemple')
      .flatMap(o => {
        const s = salaireDeOffre(o);
        return s ? [{ o, s }] : [];
      })
      .sort((a, b) => comparerSalaires(a.s, b.s));

    if (!chiffrees.length) {
      const rep = estDark
        ? 'Aucun salaire chiffré publié dans la collecte actuelle — les studios restent discrets. Je te laisse l’onglet Salaires pour comparer dès qu’une fiche en affiche un.'
        : 'Aucune annonce ne publie de montant chiffré dans ce lot pour le moment. Tu peux garder un œil sur l’onglet Salaires.';
      return emballer(rep, 'jauge', { action: 'ouvrir-salaires', sujetDiscours: 'salaires' });
    }
    const top = chiffrees[0]!;
    const second = chiffrees[1];
    const med = mediane(chiffrees.map(x => milieuAnnuel(x.s)));
    const medStr = med ? ` Médiane annuelle estimée : ${Math.round(med).toLocaleString('fr-FR')} €.` : '';
    const ids = chiffrees.slice(0, 10).map(x => x.o.id);
    const rech = construireRechercheSynth(question, chiffrees.slice(0, 12).map(x => x.o), total, true);
    const rep = estDark
      ? choisirVariante([
          `Des chiffres, enfin du concret : ${chiffrees.length} offres publient un salaire. En tête : ${propreNom(top.o.entreprise)} à ${formaterSalaire(top.s)}${second ? `, suivi de ${propreNom(second.o.entreprise)} (${formaterSalaire(second.s)})` : ''}.${medStr}`,
          `${chiffrees.length} annonces affichent leur rémunération sans tourner autour du pot. Plafond actuel : ${formaterSalaire(top.s)} chez ${propreNom(top.o.entreprise)} (« ${propreNom(top.o.titre)} »).${medStr}`,
        ], tour, historiqueReponses, 61)
      : choisirVariante([
          `J’ai ${chiffrees.length} offres avec salaire publié ! La plus élevée est chez ${propreNom(top.o.entreprise)} à ${formaterSalaire(top.s)}.${medStr}`,
          `Voici les ${chiffrees.length} annonces qui annoncent la couleur : ${propreNom(top.o.entreprise)} monte à ${formaterSalaire(top.s)}${second ? ` et ${propreNom(second.o.entreprise)} à ${formaterSalaire(second.s)}` : ''}.${medStr}`,
        ], tour, historiqueReponses, 67);
    return emballer(rep, 'contente', { offresIds: ids, recherche: rech, action: 'ouvrir-salaires', sujetDiscours: 'salaires' });
  }

  // ── 6. Analyse d'un studio sourcé (Ankama, Fortiche, Xilam, Sun Creature, etc.) ──────────
  const studioSource = STUDIOS_SOURCES.find(s =>
    s.aliasEntreprise.some(alias => {
      const a = normaliserNomStudio(alias);
      return a.length >= 4 && n.includes(a);
    }),
  );
  if (studioSource && !/\b(sans|pas de)\b/.test(n)) {
    const offresStudio = offres.filter(o =>
      studioSource.aliasEntreprise.some(a => normaliserNomStudio(o.entreprise).includes(normaliserNomStudio(a))),
    );
    const nb = offresStudio.length;
    const rech = nb > 0 ? construireRechercheSynth(question, offresStudio, total, true) : null;
    const extrait = studioSource.recrutement.texte;
    const rep = estDark
      ? `${studioSource.nomCanonique} : ${nb ? `${nb} offre${nb > 1 ? 's' : ''} ouverte${nb > 1 ? 's' : ''} en base` : 'aucune offre ouverte dans la collecte du jour'}. Point clé recrutement : ${extrait}`
      : `${studioSource.nomCanonique} — ${nb ? `j’ai ${nb} annonce${nb > 1 ? 's' : ''} en ce moment !` : 'pas d’annonce ouverte aujourd’hui, mais garde-les en radar.'} ${extrait}`;
    return emballer(rep, nb ? 'contente' : 'jauge', {
      offresIds: offresStudio.map(o => o.id),
      recherche: rech,
      exact: nb > 0,
      sujetDiscours: 'studio',
      studioDiscours: studioSource.nomCanonique,
      enPauseBoulot: false,
    });
  }

  // ── 7. Stratégie / Meilleures offres / Priorités / Nouvelles offres ───────────────────────
  const forceMemoireExplicite = /\b(?:avec|selon|d'apres|en utilisant)\s+(?:mes preferences|mon carnet|ta memoire|mes souvenirs)\b/.test(n);
  if (
    /\b(meilleur\w*|priorit\w*|recommand\w*|conseil\w*|top\s*3|top\s*5|correspond\w*|ou postuler|par quoi commencer|nouvelles?\s+(?:offres?|annonces?)|nouveaut\w*\s+(?:offres?|studios?)|bilan|resume)\b/.test(
      n,
    ) &&
    !forceMemoireExplicite
  ) {
    if (!top1) {
      return emballer('Aucune annonce active n’est chargée pour l’instant. Lance une actualisation de la veille pour scanner les studios.', 'desolee');
    }
    const topListe = meilleures.slice(0, 6);
    const rech = construireRechercheSynth(question, topListe, total, true);
    const secondTxt = top2 ? ` Puis ${resumeCourtOffre(top2)}.` : '';
    const rep = estDark
      ? choisirVariante([
          `Si tu veux mon avis tranché : commence par ${resumeCourtOffre(top1)}.${secondTxt} (${nbPoses} poses clés sur ${total} offres, dont ${nbFrance} en France.)`,
          `Arrête de scroller au hasard. Priorité n° 1 : ${resumeCourtOffre(top1)}.${secondTxt} Ouvre la fiche, vérifie les manques et attaque.`,
          `Sur ${total} annonces, ${nbPoses} dépassent ton seuil Pose Clé. La plus solide en ce moment : ${resumeCourtOffre(top1)}.`,
        ], tour, historiqueReponses, 71)
      : choisirVariante([
          `Tes meilleures pistes du jour : en tête ${resumeCourtOffre(top1)} !${secondTxt} Tu as ${nbPoses} poses clés et ${nbFrance} offres en France.`,
          `Si on commence par ce qui te colle le mieux : ${resumeCourtOffre(top1)}.${secondTxt} Je t’ai mis le top ${topListe.length} devant !`,
          `Aujourd’hui le catalogue compte ${total} annonces, dont ${nbPoses} belles correspondances. Regarde d’abord ${resumeCourtOffre(top1)}.`,
        ], tour, historiqueReponses, 73);
    return emballer(estDark ? avecDetailsDark('trouve-exact', rep) : rep, 'contente', {
      offresIds: topListe.map(o => o.id),
      recherche: rech,
      sujetDiscours: 'recherche',
      studioDiscours: propreNom(top1.entreprise),
      enPauseBoulot: false,
    });
  }

  // ── 8. Dimensions / Site / Fluidité Redmi / Prisme Neon / Château de papier ──────────────
  if (/\b(dimension|dimensions|glace|sakura|nexus|bureau|etoiles|prisme|signature|neon|redmi|fluide|rame|lag|chateau)\b/.test(n) && !/\b(offre|annonce|paris|lyon|lille|harmony|storyboard)\b/.test(n)) {
    const rep = estDark
      ? choisirVariante([
          'Tu as 6 dimensions en haut : Étoiles, Nexus, Glace, Sakura, mon royaume Dark Kami et Bureau (calme total) — plus le Château de papier dont chaque porte ouvre un passage cinématographique vers ta Chambre ou l’Atelier.',
          'Le Prisme Neon rassemble un Chrono 24 ips pour la cadence Harmony, le Calque Lumineux pour rédiger sans rien oublier, et un Radar live des offres. Pratique — même si je ne l’avouerai pas deux fois.',
        ], tour, historiqueReponses, 79)
      : choisirVariante([
          'En haut tu peux sauter entre les 6 dimensions (Étoiles, Nexus, Glace, Sakura, Dark Kami et Bureau) ou ouvrir le Château de papier 360° pour traverser ses portes en cinématique vers ta Chambre et l’Atelier !',
          'Juste sous le bandeau, le Prisme Neon t’ouvre le Chrono 24 ips, le Calque Lumineux de candidature et le Radar des offres en temps réel !',
        ], tour, historiqueReponses, 83);
    return emballer(rep, 'contente', { action: 'ouvrir-prisme', conversationPure: true });
  }

  // ── 9. Moteur structuré de recherche d'offres (`dialogue-planete.ts`) + Mémoire Carnet ───
  const lex = ctx.lexique ?? lexiqueOffres(offres);
  const sansVocatifPlanete = question.replace(/\b(?:dark|plan[eè]te)\s+kami\b/gi, ' ').replace(/\s+/g, ' ').trim();
  const textePourMoteur = forceMemoireExplicite
    ? sansVocatifPlanete.replace(/\b(?:avec|selon|d['’]apr[eè]s|en utilisant)\s+(?:mes pr[eé]f[eé]rences|mon carnet|ta m[eé]moire|mes souvenirs)\b/gi, '').trim() || 'pour mon profil'
    : sansVocatifPlanete;
  const dBrute = comprendre(textePourMoteur, discBase.enPauseBoulot ? null : demandePrecedente, lex);

  // Garde-fou crucial : un mot libre hors emploi (« j'adore les chats », « parlons de peinture ») ne doit PAS lancer une recherche d'offres !
  const seulementMotsLibresHorsEmploi =
    !forceMemoireExplicite &&
    !aIndiceEmploi &&
    !dBrute.tout &&
    dBrute.criteres.length > 0 &&
    dBrute.criteres.every(c => c.type === 'mot');

  if (!seulementMotsLibresHorsEmploi && (dBrute.tout || dBrute.criteres.length > 0 || forceMemoireExplicite)) {
    const { demande: d, utilises, styleConcis } = enrichirDemandeAvecMemoire(dBrute, memoire, forceMemoireExplicite);
    if (d.tout || d.criteres.length > 0) {
      const r = chercher([...offres], d);
      const trouve = r.complets.length + r.proches.length > 0;
      const base = reponsePlaneteBase(r, false);
      const oralBase = reponsePlaneteBase(r, true);
      const ids = [...r.complets, ...r.proches].map(x => x.offre.id);
      const premier = (r.complets[0] ?? r.proches[0])?.offre;
      const villeCrit = d.criteres.find(c => c.type === 'lieu' && !c.negatif)?.libelle ?? discBase.derniereVille;
      const noteCarnet = utilises.length
        ? ` (carnet : ${utilises.map(u => u.valeur).join(', ')})`
        : '';

      if (!estDark) {
        const detailPlus =
          !styleConcis && premier && r.complets.length > 0 && !d.tout
            ? ` En tête : ${resumeCourtOffre(premier)}${noteCarnet}.`
            : noteCarnet
              ? ` ${noteCarnet.trim()}`
              : '';
        return emballer(`${base}${detailPlus}`, d.tout || trouve ? 'contente' : 'desolee', {
          texteOral: oralBase,
          emotionVisage: d.tout || r.complets.length > 0 ? 'joyeuse' : 'rassurante',
          offresIds: ids,
          exact: r.complets.length > 0,
          demande: d.tout ? null : d,
          recherche: d.tout ? null : r,
          sujetDiscours: 'recherche',
          studioDiscours: premier ? propreNom(premier.entreprise) : null,
          villeDiscours: villeCrit,
          enPauseBoulot: false,
          souvenirsUtilises: utilises,
        });
      }

      if (d.tout) {
        const rep = choisirVariante([
          `Tiens, les ${total} annonces d’un coup. Bonne lecture — et ne me remercie pas.`,
          `Tout le catalogue (${total} fiches) remis à plat. À toi de jouer.`,
        ], tour, historiqueReponses, 89);
        return emballer(rep, 'jauge', {
          offresIds: ids,
          exact: true,
          demande: null,
          recherche: null,
          sujetDiscours: 'recherche',
          enPauseBoulot: false,
        });
      }
      const q = resume(d);
      if (r.complets.length > 0 && premier) {
        const positifs = d.criteres.filter(c => !c.negatif);
        const spe = positifs.find(c => c.specialite)?.specialite;
        const cle: CleVoixDarkKami = spe === 'cut_out_2d' ? 'studio-cutout'
          : spe === 'layout_posing' ? 'studio-layout'
          : spe === 'video_mapping' ? 'studio-mapping'
          : positifs.some(c => c.teletravail === 'distance' || c.teletravail === 'total') ? 'studio-teletravail'
          : positifs.some(c => c.cle === 'lieu:pays:FR') && estOffreEnFrance(premier) ? 'studio-france'
          : 'trouve-exact';
        const nb = r.complets.length;
        const details = `${nb} piste${nb > 1 ? 's' : ''} pour « ${q} »${noteCarnet}. ${styleConcis ? '' : 'En tête de liste, '}${resumeCourtOffre(premier)}.`;
        const rep = avecDetailsDark(cle, details);
        return emballer(rep, 'clin', {
          offresIds: ids,
          exact: true,
          demande: d,
          recherche: r,
          sujetDiscours: 'recherche',
          studioDiscours: propreNom(premier.entreprise),
          villeDiscours: villeCrit,
          enPauseBoulot: false,
          souvenirsUtilises: utilises,
        });
      }
      if (r.proches.length > 0 && premier) {
        const rep = avecDetailsDark('trouve-proche',
          `${r.proches.length} piste${r.proches.length > 1 ? 's' : ''} pour « ${q} »${noteCarnet}, dont ${resumeCourtOffre(premier)}.`);
        return emballer(rep, 'jauge', {
          offresIds: ids,
          exact: false,
          demande: d,
          recherche: r,
          sujetDiscours: 'recherche',
          studioDiscours: propreNom(premier.entreprise),
          villeDiscours: villeCrit,
          enPauseBoulot: false,
          souvenirsUtilises: utilises,
        });
      }
      const rep = avecDetailsDark('trouve-vide',
        `Aucune correspondance pour « ${q} »${noteCarnet} parmi les ${total} offres.`);
      return emballer(rep, 'jauge', {
        offresIds: [],
        exact: false,
        demande: d,
        recherche: r,
        sujetDiscours: 'recherche',
        enPauseBoulot: false,
        souvenirsUtilises: utilises,
      });
    }
  }

  // ── 10. Petites intentions sociales résiduelles (zéro offre poussée !) ───────────────────
  if (dBrute.intention) {
    const poolsKami: Record<typeof dBrute.intention, readonly string[]> = {
      salut: [
        'Coucou Joanna ! On peut papoter tranquillement de ta journée ou explorer un studio quand tu en as envie.',
        'Salut ! Ravie de te retrouver en orbite. Tu veux discuter librement ou regarder une piste ensemble ?',
      ],
      forme: [
        'En pleine forme à 24 images par seconde ! Et toi, comment tu te sens en ce moment ?',
        'Je flotte tout doucement sous les étoiles ! Dis-moi comment va ton moral aujourd’hui.',
      ],
      qui: [
        `Je suis Planète Kami : ta compagne d’orbite ! Je retiens ce que tu me confies dans mon carnet, je connais les ${total} vraies offres du château et on peut papoter de tout.`,
        'Planète Kami au rapport ! Douce, curieuse et toujours là pour toi — et si tu veux un regard tsundere sur ton CV, Dark Kami n’est jamais loin.',
      ],
      aide: [
        'Tu peux papoter librement avec moi, me dire « souviens-toi que je préfère Lille », « emmène-moi dans ma chambre », « salaires », un studio (« Fortiche ») ou un métier (« cut-out sans 3D ») !',
        'Essaie une discussion libre, une note mémoire (« retiens sans stage »), une traversée (« ouvre l’atelier ») ou une recherche précise !',
      ],
      merci: [
        'Avec plaisir ! Si tu veux continuer à discuter, affiner une piste ou relire une phrase de lettre, je suis là.',
        'De rien Joanna ! Prends tout ton temps, mon orbite reste ouverte.',
      ],
      revoir: [
        'À très vite ! Je garde notre discussion et ton carnet bien au chaud.',
        'Bonne séance de dessin ! Reviens quand tu veux.',
      ],
    };
    const poolsDark: Record<typeof dBrute.intention, readonly string[]> = {
      salut: [
        'Salut. Pas besoin de courir après les annonces dès la première seconde — raconte ce qui t’amène.',
        'Bonsoir. Je garde l’orbite d’éclipse au calme : on discute, on relit ton CV ou on trie le catalogue ?',
      ],
      forme: [
        'Je serais encore mieux si on arrêtait de lorgner ma Porte Interdite. Et toi, la cadence reste tenable ?',
        'Opérationnel, lucide, et l’orbite est paisible. Quoi de neuf de ton côté ?',
      ],
      qui: [
        `Dark Kami. L’alter ego lucide : on peut discuter sans filtre rose, garder tes préférences en mémoire, analyser les ${total} annonces ou passer ton CV au Crayon impitoyable.`,
        'Le seul astre ici qui râle avant de t’aider à fond. Teste-moi sur une discussion, un souvenir ou une phrase de lettre.',
      ],
      aide: [
        'On peut discuter librement, noter tes repères (« souviens-toi que je préfère le télétravail »), ouvrir une pièce (« emmène-moi à l’atelier »), filtrer les offres ou décaper ton CV entre « guillemets ».',
        'Parle-moi normalement : je distingue très bien une pause café d’une recherche Harmony. En revanche, n’approche pas de ma porte.',
      ],
      merci: [
        'Pff. Ne t’habitue pas, je fais juste le boulot correctement.',
        'Mouais. De rien. (… Et évite les compliments si tu ne veux pas de hausse thermique.)',
      ],
      revoir: [
        'Enfin un peu de calme. Je garde ton carnet et les bonnes pistes de côté — par pure méthode.',
        'À plus tard. Et n’essaie pas de crocheter ma porte en partant.',
      ],
    };
    const rep = choisirVariante(
      estDark ? poolsDark[dBrute.intention] : poolsKami[dBrute.intention],
      tour,
      historiqueReponses,
      107,
    );
    return emballer(rep, estDark ? 'jauge' : 'contente', { conversationPure: true });
  }

  // ── 11. Recherche texte libre floue sur le vrai catalogue (uniquement si indice emploi) ──
  const flou = aIndiceEmploi ? rechercheTexteLibre(offres, question) : [];
  if (flou.length > 0) {
    const premier = flou[0]!;
    const rech = construireRechercheSynth(question, flou, total, false);
    const rep = estDark
      ? `Pas de filtre exact sur « ${question.slice(0, 48)} », mais j’ai fouillé le texte brut des annonces : ${flou.length} piste${flou.length > 1 ? 's' : ''} mentionne${flou.length > 1 ? 'nt' : ''} tes mots-clés, en tête ${resumeCourtOffre(premier)}.`
      : `J’ai cherché directement dans le texte des annonces pour « ${question.slice(0, 48)} » : ${flou.length} piste${flou.length > 1 ? 's' : ''} trouvée${flou.length > 1 ? 's' : ''}, à commencer par ${resumeCourtOffre(premier)} !`;
    return emballer(rep, 'contente', {
      offresIds: flou.map(o => o.id),
      exact: false,
      recherche: rech,
      sujetDiscours: 'recherche',
      studioDiscours: propreNom(premier.entreprise),
      enPauseBoulot: false,
    });
  }

  // ── 12. Blague / Humeur / Discussion libre ouverte ────────────────────────────────────────
  if (/\b(blague|drole|rigole|humour|fun|ennuie|raconte)\b/.test(n)) {
    const rep = estDark
      ? choisirVariante([
          'Une blague ? Un studio qui demande « junior 2D, 10 ans d’expérience, 3D + Rig + Café, stage non rémunéré ». Heureusement, je te filtre ces trucs-là.',
          'Je ne fais pas d’humour. Je fais de l’observation clinique sur le marché de l’animation. (Et si tu t’ennuies, va tirer à pleine patate sur des noyaux dans Casse-Planètes.)',
          'Tu connais la différence entre ma Porte Interdite et un planning de prod ? Ma porte, elle, tient vraiment ses délais : elle ne s’ouvre jamais.',
        ], tour, historiqueReponses, 113)
      : choisirVariante([
          'Pourquoi un animateur 2D ne s’inquiète jamais en retard ? Parce qu’il suffit de passer le trajet « en deux » à 12 ips ! ✨',
          'Si tu veux te défouler une minute, Dark Kami a refait tout son jeu Casse-Planètes : il prétend que tirer à pleine patate sur des noyaux stellaires est un « exercice de précision » !',
          'L’autre jour j’ai envoyé un pétale rose sur l’anneau de Dark Kami : il a râlé pendant dix minutes mais il l’a gardé en marque-page !',
        ], tour, historiqueReponses, 127);
    return emballer(rep, estDark ? 'clin' : 'contente', { conversationPure: true, emotionVisage: 'joyeuse' });
  }

  // Discussion libre ouverte (0 offre poussée) vs recherche métier sans résultat
  const apercuQ = question.length > 44 ? `${question.slice(0, 43)}…` : question;
  if (!aIndiceEmploi) {
    const rep = estDark
      ? choisirVariante([
          'Attends, je crois que j’ai raté un bout. Ça t’est arrivé ou tu l’imagines ?',
          'Je vois pas encore le tableau. Tu me le racontes à ta façon ?',
          'Hm. Je vais éviter de faire semblant d’avoir compris. Tu pensais à quoi exactement ?',
          'Je veux bien la suite. C’est pour ma culture générale, évidemment.',
        ], tour, historiqueReponses, 131 + question.length)
      : choisirVariante([
          `J’aime bien que tu me parles de « ${apercuQ} » ! Tout ce qui nourrit ton regard nourrit aussi tes dessins. Qu’est-ce qui te plaît le plus là-dedans ?`,
          `Oh, « ${apercuQ} » — ça met tout de suite une jolie ambiance d’atelier. Dis-m’en un peu plus, je t’écoute !`,
          `Ça fait du bien de papoter librement autour de « ${apercuQ} » sans penser au travail deux minutes. Raconte-moi !`,
          `C’est super chouette comme sujet (« ${apercuQ} ») ! Si tu veux que je retienne quelque chose là-dessus dans mon carnet, dis-moi simplement « souviens-toi que… ».`,
        ], tour, historiqueReponses, 137 + question.length);
    return emballer(rep, estDark ? 'jauge' : 'contente', {
      conversationPure: true,
      emotionVisage: 'curieuse',
      sujetDiscours: 'discussion',
    });
  }

  const rep = estDark
    ? choisirVariante([
        `Sur « ${apercuQ} », rien ne correspond dans les ${total} offres actuelles. Essaie un métier, une ville ou un logiciel plus précis.`,
        `Zéro correspondance vérifiée pour « ${apercuQ} » dans le catalogue, et je refuse d’inventer une annonce. Élargis un peu ton critère.`,
        `Hors radar pour « ${apercuQ} » aujourd’hui. Teste un autre lieu, un studio précis ou un outil comme Harmony.`,
      ], tour, historiqueReponses, 149 + question.length)
    : choisirVariante([
        `Je n’ai rien trouvé de précis dans les ${total} annonces pour « ${apercuQ} », et je préfère te le dire franchement plutôt qu’inventer. Essaie un critère un peu plus large !`,
        `Aucune offre ouverte ne correspond exactement à « ${apercuQ} » pour le moment. Tu veux essayer une autre ville ou une spécialité voisine ?`,
        `Zéro piste vérifiée sur « ${apercuQ} » aujourd’hui. Dis-moi si tu veux élargir au télétravail ou à un autre pays d’Europe !`,
      ], tour, historiqueReponses, 151 + question.length);

  return emballer(rep, estDark ? 'jauge' : 'desolee', { emotionVisage: 'rassurante', sujetDiscours: 'recherche' });
}
