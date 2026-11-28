/**
 * Dialogue avec la Planète Kami.
 * On écrit (ou on dit) ce qu'on cherche — « du layout à Paris en CDI », « pas de 3D, plutôt en télétravail » —
 * et la planète classe les vraies offres de la plus proche à la moins proche, en disant ce qui correspond et ce qui manque.
 *
 * Ce moteur est local et déterministe : aucune requête réseau. Il raisonne en trois temps :
 * 1. il corrige les fautes de frappe et les pluriels (« lilles » → Lille) quand le mot n'existe pas tel quel dans les annonces ;
 * 2. il relie un mot à un thème (« chevalier » → médiéval, fantasy, histoire) et cherche ces indices dans les annonces ;
 * 3. il répond aux petites phrases (« salut », « merci ») puis ramène aux annonces.
 * Le mode avancé (Claude, côté serveur) prend la main quand il est réglé ; ce moteur reste le repli.
 */
import { contient, contientUn, normaliser, retirer } from '../collector/scoring/normaliser';
import { COMPETENCES, FAUX_AMIS, LANGUES, LOGICIELS, MOTS_JUNIOR, MOTS_SENIOR, MOTS_SPECIALITE, PAYS, VILLES } from '../collector/scoring/vocabulaire';
import { THEMES, THEME_PAR_CLE } from './themes-planete';
import { LIBELLE_CONTRAT, type Contrat, type OffreAnalysee, type Specialite } from './types';
import { formaterSalaire, salaireDeOffre } from './salaires';
import { typo } from './texte-fr';
import type { EmotionKami } from './parole-kami';
import { emotionContexteKami, type ContexteEmotionKami } from './kami-soul/personnalite';

export { typo };

export type TypeCritere =
  | 'specialite' | 'metier' | 'logiciel' | 'secteur' | 'theme' | 'lieu' | 'contrat' | 'distance' | 'niveau' | 'langue' | 'recence' | 'profil' | 'mot';

export interface Critere {
  type: TypeCritere;
  /** Identifiant stable, pour fusionner une demande avec la précédente. */
  cle: string;
  /** Ce qu'on affiche (« cut-out », « Paris », « CDI »). */
  libelle: string;
  /** « sans 3D », « pas à Paris » : on écarte les offres qui correspondent. */
  negatif: boolean;
  poids: number;
  motifs?: string[];
  specialite?: Specialite;
  contrat?: Contrat;
  pays?: string[];
  villes?: string[];
  teletravail?: 'distance' | 'total' | 'hybride' | 'sur_site';
  /** « storyboard ou animation 2D » : les critères d'un même groupe se lisent comme un « ou ». */
  groupe?: string;
  /** Thème associé (« chevalier » → médiéval et fantasy), voir themes-planete.ts. */
  theme?: string;
}

/** Petites phrases sans critère : la planète répond, puis ramène aux annonces. */
export type Intention = 'salut' | 'forme' | 'merci' | 'aide' | 'qui' | 'revoir' | 'compliment' | 'decouragement' | 'entretien-obtenu';
export interface Correction { de: string; vers: string }

export interface Demande {
  texte: string;
  criteres: Critere[];
  /** « montre-moi tout » : on revient à toutes les offres. */
  tout: boolean;
  /** « salut », « merci », « qui es-tu ? » */
  intention?: Intention;
  /** Fautes de frappe et pluriels corrigés (« lilles » → « lille »). */
  corrections?: Correction[];
  precision?: 'lieu' | 'critere';
  fiche?: 'contrat' | 'salaire';
  suite?: boolean;
}

export interface Resultat<T extends OffreAnalysee = OffreAnalysee> {
  offre: T;
  /** Part des critères satisfaits, pondérée (0 à 1). */
  part: number;
  trouves: Critere[];
  manques: Critere[];
}

export interface Recherche<T extends OffreAnalysee = OffreAnalysee> {
  demande: Demande;
  /** Offres qui cochent tous les critères. */
  complets: Resultat<T>[];
  /** Si aucune ne coche tout : les plus proches. */
  proches: Resultat<T>[];
  /** Mots de la demande introuvables dans les annonces. */
  inconnus: string[];
  /** Mots absents tels quels des annonces, cherchés par leur thème (« chevalier » → médiéval et fantasy). */
  pistes: Array<{ mot: string; theme: string }>;
  total: number;
}

type Gabarit = Omit<Critere, 'negatif'>;
interface Declencheur { mots: string[]; prefixe: boolean; gabarit: Gabarit }

const POIDS: Record<TypeCritere, number> = {
  specialite: 4, metier: 3.5, logiciel: 2.5, secteur: 1.5, theme: 3, lieu: 2.5, contrat: 2, distance: 2.5, niveau: 1.5, langue: 1.5, recence: 1.5, profil: 2, mot: 2,
};
/** Critères qui classent sans écarter (« les plus récentes », « pour mon profil »). */
const CLASSEMENT = new Set<TypeCritere>(['recence', 'profil']);
const PAYS_FRANCE = ['FR', 'RE', 'GP', 'MQ', 'GF', 'YT', 'PF', 'NC', 'PM', 'BL', 'MF', 'WF'];
const PAYS_OUTREMER = ['RE', 'GP', 'MQ', 'GF', 'YT', 'PF', 'NC', 'PM', 'BL', 'MF', 'WF'];

const NEGATIONS = new Set(['pas', 'sans', 'hors', 'sauf', 'non', 'aucun', 'aucune', 'jamais', 'ni', 'excepte', 'evite', 'eviter', 'without', 'not', 'no', 'except']);
const MOTS_VIDES = new Set((
  'je j veux voudrais voudrai aimerais aimerai cherche cherches recherche recherches chercher trouve trouver trouves trouvez montre montres montrer ' +
  'moi me m mon ma mes toi te t tu ton ta tes un une des du de d la le les l a au aux en et ou avec pour dans sur par qui que qu quoi quelque ' +
  'chose choses truc trucs comme ceci cela ca ce cet cette ces c offre offres annonce annonces poste postes job jobs emploi emplois travail ' +
  'boulot boulots plutot plus moins tres bien bon bonne si il elle ils elles y est sont soit etre avoir ai as peux peut pourrais possible svp stp ' +
  'merci bonjour salut coucou hello kami planete faire fais donne donnes dis propose proposes aussi seulement uniquement surtout vraiment genre type ' +
  'style niveau ville villes pays region domaine metier metiers quel quelle quels quelles est ce ya il y a the an in at for with of and or i want ' +
  'looking find please some any something like this that cherchant interesse interessee interesses envie besoin faut fallait aller aime aimer adore ' +
  'peu beaucoup trop assez encore deja alors donc puis car mais sinon juste chez vers entre sous apres avant pendant depuis quand comment combien ' +
  'oui ok daccord voila voici tout toute studio studios entreprise entreprises societe boite agence celle celles celui ceux ci lesquelles lesquels ' +
  'laquelle lequel mieux voir vois affiche afficher montrer proposer veut voudrait plait please trouver ' +
  'te parmi'
).split(' '));
const CONTINUATION = new Set(['et', 'plutot', 'mais', 'sinon', 'seulement', 'uniquement', 'avec', 'sans', 'pas', 'aussi', 'en', 'a', 'au', 'aux', 'dans', 'juste', 'surtout', 'ou', 'que', 'hors', 'sauf', 'parmi']);
/** Mots qui relient deux possibilités (« storyboard ou animation 2D »). */
const OU = new Set(['ou', 'or', 'voire', 'sinon']);
const RECOMMENCER = ['nouvelle recherche', 'autre chose', 'recommence', 'recommencer', 'oublie', 'efface tout', 'on recommence'];
const TOUT = ['tout', 'toutes', 'tous', 'tout voir', 'tout afficher', 'toutes les offres', 'tout montrer', 'reinitialise', 'reinitialiser', 'annule', 'annuler', 'efface'];
/** « merci pour tout » n'est pas « montre tout » : avec une petite phrase, seules ces formules comptent. */
const TOUT_FORTS = ['tout voir', 'tout afficher', 'toutes les offres', 'toutes les annonces', 'tout montrer', 'montre tout', 'montre moi tout', 'affiche tout', 'reinitialise', 'reinitialiser', 'annule', 'annuler', 'efface tout'];
/** Dans l'ordre : « salut, ça va ? » est une question sur la forme, « merci, au revoir » un au revoir. */
const INTENTIONS: Array<[Intention, string[]]> = [
  ['decouragement', ['je suis decourage', 'je suis decouragee', 'je perds espoir', 'c est decourageant']],
  ['compliment', ['tu es adorable', 'tu es mignonne', 'tu es trop chou', 't es adorable']],
  ['revoir', ['au revoir', 'bye', 'a plus', 'a plus tard', 'a bientot', 'bonne nuit', 'bonne soiree', 'a demain', 'see you', 'ciao', 'tchao']],
  ['forme', ['ca va', 'ca roule', 'comment vas tu', 'comment tu vas', 'comment allez vous', 'tu vas bien', 'la forme', 'quoi de neuf', 'how are you']],
  ['qui', ['qui es tu', 'tu es qui', 't es qui', 'c est qui', 'tu sers a quoi', 'tu fais quoi', 'que fais tu', 'que sais tu faire', 'tu sais faire quoi', 'who are you', 'presente toi']],
  ['aide', ['aide', 'aide moi', 'aidez moi', 'help', 'comment ca marche', 'comment faire', 'mode d emploi', 'quoi demander', 'que demander', 'exemple', 'exemples']],
  ['merci', ['merci', 'thanks', 'thank you', 'cool', 'super', 'genial', 'top', 'nickel', 'bravo', 'trop bien', 'parfait', 'impeccable']],
  ['salut', ['bonjour', 'salut', 'coucou', 'hello', 'hey', 'bonsoir', 'yo', 'hi', 'hola', 'kikou', 'wesh']],
];
const PRINCIPAUX = new Set<TypeCritere>(['specialite', 'metier', 'logiciel', 'secteur', 'theme', 'mot']);
const EXCLUSIFS = new Set<TypeCritere>(['lieu', 'contrat', 'distance', 'niveau']);

const LIBELLE_SPE: Record<Specialite, string> = { cut_out_2d: 'cut-out', layout_posing: 'layout / posing', video_mapping: 'vidéo mapping' };
const EN_PLUS_SPE: Record<Specialite, string[]> = {
  cut_out_2d: ['cut out', 'cutout', 'decoupe', 'decoupage', 'papier decoupe', 'papier', 'papiers', 'marionnette', 'marionnettes', 'puppet', 'puppets', 'pantin', 'pantins'],
  layout_posing: ['layout', 'lay out', 'posing', 'pose', 'poses', 'poseur', 'poseuse', 'layouteur', 'layouteuse', 'chara layout', 'character layout'],
  video_mapping: ['mapping', 'videomapping', 'video mapping', 'projection', 'projections', 'projection mapping', 'immersif', 'immersive', 'immersifs', 'immersives', 'scenographie', 'vj', 'vjing'],
};

let declencheurs: Declencheur[] | null = null;

function ajouter(liste: Declencheur[], motifs: string[], gabarit: Gabarit) {
  for (const brut of motifs) {
    const prefixe = brut.endsWith('*');
    const mots = normaliser(prefixe ? brut.slice(0, -1) : brut).split(' ').filter(Boolean);
    if (mots.length) liste.push({ mots, prefixe, gabarit });
  }
}

function construire(): Declencheur[] {
  const l: Declencheur[] = [];
  // Spécialités de Joanna (d'abord : elles gagnent à longueur égale).
  for (const s of Object.keys(MOTS_SPECIALITE) as Specialite[]) {
    const m = MOTS_SPECIALITE[s];
    ajouter(l, [...m.coeur, ...EN_PLUS_SPE[s]], { type: 'specialite', cle: `specialite:${s}`, libelle: LIBELLE_SPE[s], poids: POIDS.specialite, specialite: s, motifs: m.coeur });
  }
  // Métiers et savoir-faire.
  const metier = (cle: string, libelle: string, declencheurs: string[], motifs: string[]) =>
    ajouter(l, declencheurs, { type: 'metier', cle: `metier:${cle}`, libelle, poids: POIDS.metier, motifs });
  metier('animation-2d', 'animation 2D', ['animation 2d', '2d animation', 'animateur 2d', 'animatrice 2d', 'animateur trice 2d', '2d animator', '2d animators', 'anim 2d', 'dessin anime', 'dessins animes'],
    ['animateur 2d', 'animatrice 2d', '2d animator', '2d animators', 'animation 2d', '2d animation', '2d anim*']);
  metier('animation', 'animation', ['animation', 'animations', 'animateur', 'animatrice', 'animateurs', 'animatrices', 'animator', 'animators', 'anim', 'animer'], ['animat*', 'anim']);
  metier('2d', '2D', ['2d'], ['2d']);
  metier('3d', '3D', ['3d'], ['3d']);
  metier('decors', 'décors', ['decor', 'decors', 'background', 'backgrounds', 'bg', 'environnement', 'environnements', 'environment', 'environments'],
    ['background*', 'decor', 'decors', 'decorateur', 'decoratrice', 'environment*', 'environnement*', 'bg']);
  metier('personnages', 'personnages', ['personnage', 'personnages', 'character', 'characters', 'chara', 'perso', 'persos'], ['character*', 'personnage*', 'chara', 'perso', 'persos']);
  metier('illustration', 'illustration', ['illustration', 'illustrations', 'illustrateur', 'illustratrice', 'illustrator', 'dessin', 'dessins', 'dessinateur', 'dessinatrice', 'dessiner'],
    ['illustrat*', 'dessin*', 'drawing*']);
  metier('graphisme', 'graphisme', ['graphiste', 'graphistes', 'graphisme', 'graphic designer', 'graphic design', 'design graphique'], ['graphi*', 'graphic*']);
  metier('direction-artistique', 'direction artistique', ['direction artistique', 'directeur artistique', 'directrice artistique', 'art director', 'art direction', 'production designer', 'production design'],
    ['art direct*', 'production design*', 'direction artistique', 'directeur artistique', 'directrice artistique']);
  metier('motion', 'motion design', ['motion', 'motion design', 'motion designer', 'motion graphics'], ['motion*']);
  for (const c of COMPETENCES) metier(normaliser(c.libelle).replace(/ /g, '-'), c.libelle, c.motifs, c.motifs);
  // Logiciels.
  for (const g of LOGICIELS) ajouter(l, [...g.motifs, g.nom], { type: 'logiciel', cle: `logiciel:${normaliser(g.nom)}`, libelle: g.nom, poids: POIDS.logiciel, motifs: g.motifs });
  // Secteurs.
  const secteur = (cle: string, libelle: string, declencheurs: string[], motifs: string[]) =>
    ajouter(l, declencheurs, { type: 'secteur', cle: `secteur:${cle}`, libelle, poids: POIDS.secteur, motifs });
  secteur('jeu', 'jeu vidéo', ['jeu video', 'jeux video', 'jeu', 'jeux', 'game', 'games', 'gaming', 'video game', 'video games', 'gamedev'], ['game', 'games', 'gaming', 'jeu', 'jeux', 'gamedev', 'videogame*']);
  secteur('serie', 'série', ['serie', 'series', 'serie animee', 'series animees', 'serie tv', 'tv', 'television'], ['serie', 'series', 'tv', 'television', 'episod*']);
  secteur('film', 'long-métrage', ['film', 'films', 'long metrage', 'longs metrages', 'cinema', 'feature', 'feature film'], ['film', 'films', 'feature*', 'long metrage*', 'cinema']);
  secteur('pub', 'publicité', ['pub', 'pubs', 'publicite', 'publicites', 'publicitaire', 'commercial', 'commercials', 'advertising', 'marque', 'marques'], ['commercial*', 'advertis*', 'publicit*', 'brand*']);
  secteur('clip', 'clip', ['clip', 'clips', 'clip musical', 'music video'], ['clip', 'clips', 'music video*']);
  secteur('spectacle', 'spectacle', ['spectacle', 'spectacles', 'evenementiel', 'evenement', 'evenements', 'festival', 'festivals', 'concert', 'concerts', 'scene'], ['spectacle*', 'event*', 'evenement*', 'festival*', 'concert*']);
  // Lieux : villes, outre-mer, pays, Europe.
  const lieu = (cle: string, libelle: string, declencheurs: string[], pays: string[], villes?: string[]) =>
    ajouter(l, declencheurs, { type: 'lieu', cle: `lieu:${cle}`, libelle, poids: POIDS.lieu, pays, ...(villes ? { villes } : {}) });
  for (const v of VILLES) { const vm = v.motifs.map(normaliser); lieu(`ville:${normaliser(v.ville)}`, v.ville, [...v.motifs, v.ville], [v.code], [...vm, normaliser(v.ville)]); }
  for (const [ville, code, motifs] of [
    ['Valence', 'FR', ['valence']], ['Valencia', 'ES', ['valencia']], ['Las Palmas', 'ES', ['las palmas', 'las palmas de gran canaria', 'gran canaria']],
    ['Tenerife', 'ES', ['tenerife', 'santa cruz de tenerife']], ['Bilbao', 'ES', ['bilbao']], ['Séville', 'ES', ['seville', 'sevilla']], ['Malaga', 'ES', ['malaga']],
    ['Montréal', 'CA', ['montreal']], ['Saint-Denis (La Réunion)', 'RE', ['saint denis de la reunion']],
  ] as Array<[string, string, string[]]>) lieu(`ville:${normaliser(ville)}`, ville, motifs, [code], motifs.map(normaliser));
  for (const [nom, code, motifs] of [
    ['La Réunion', 'RE', ['reunion', 'la reunion', 'ile de la reunion']], ['Guadeloupe', 'GP', ['guadeloupe']], ['Martinique', 'MQ', ['martinique']],
    ['Guyane', 'GF', ['guyane']], ['Mayotte', 'YT', ['mayotte']], ['Polynésie', 'PF', ['polynesie', 'tahiti']], ['Nouvelle-Calédonie', 'NC', ['nouvelle caledonie', 'noumea']],
  ] as Array<[string, string, string[]]>) lieu(`pays:${code}`, nom, motifs, [code]);
  lieu('region:ile-de-france', 'Île-de-France', ['ile de france', 'idf', 'region parisienne', 'paris et sa region', 'paris et alentours'], ['FR'],
    ['paris', 'montreuil', 'issy les moulineaux', 'aubervilliers', 'saint denis', 'boulogne billancourt', 'pantin', 'vincennes', 'saint ouen', 'ivry sur seine', 'neuilly sur seine', 'levallois perret', 'nanterre', 'versailles', 'courbevoie', 'puteaux', 'la defense']);
  lieu('outre-mer', 'outre-mer', ['outre mer', 'outremer', 'dom', 'dom tom', 'drom', 'territoires d outre mer'], PAYS_OUTREMER);
  for (const [code, p] of Object.entries(PAYS)) lieu(`pays:${code}`, p.nom, [...p.motifs, p.nom], code === 'FR' ? PAYS_FRANCE : [code]);
  lieu('europe', 'Europe', ['europe', 'europeen', 'europeenne', 'union europeenne'], [...Object.keys(PAYS), ...PAYS_OUTREMER]);
  // Télétravail.
  const dist = (t: 'distance' | 'total' | 'hybride' | 'sur_site', libelle: string, declencheurs: string[]) =>
    ajouter(l, declencheurs, { type: 'distance', cle: `distance:${t}`, libelle, poids: POIDS.distance, teletravail: t });
  dist('distance', 'télétravail', ['teletravail', 'tele travail', 'remote', 'a distance', 'distanciel', 'de chez moi', 'depuis chez moi', 'de la maison', 'home office', 'travail a domicile', 'domicile', 'anywhere']);
  dist('total', 'full remote', ['full remote', 'fully remote', 'teletravail complet', 'teletravail total', 'teletravail a 100', '100 teletravail', '100 remote', 'entierement a distance', 'totalement a distance', 'que du teletravail', 'tout a distance']);
  dist('hybride', 'hybride', ['hybride', 'hybrid', 'teletravail partiel', 'quelques jours de teletravail']);
  dist('sur_site', 'sur place', ['sur site', 'sur place', 'presentiel', 'au studio', 'on site', 'onsite']);
  // Contrats.
  const contrat = (c: Contrat, declencheurs: string[]) =>
    ajouter(l, declencheurs, { type: 'contrat', cle: `contrat:${c}`, libelle: c === 'CDDU' ? 'intermittent' : LIBELLE_CONTRAT[c], poids: POIDS.contrat, contrat: c, motifs: declencheurs });
  contrat('CDI', ['cdi', 'permanent', 'duree indeterminee', 'contrat long']);
  contrat('CDD', ['cdd', 'duree determinee', 'fixed term', 'temporaire', 'contrat court']);
  contrat('CDDU', ['cddu', 'intermittent', 'intermittente', 'intermittents', 'intermittentes', 'intermittence']);
  contrat('Freelance', ['freelance', 'free lance', 'freelancer', 'independant', 'independante', 'independants', 'auto entrepreneur', 'auto entrepreneuse', 'micro entreprise', 'prestataire', 'contractor']);
  contrat('Stage', ['stage', 'stages', 'stagiaire', 'stagiaires', 'internship', 'intern', 'interns']);
  contrat('Alternance', ['alternance', 'alternant', 'alternante', 'apprentissage', 'apprenti', 'apprentie', 'apprenticeship', 'contrat pro', 'contrat de professionnalisation']);
  // Niveau.
  const niveau = (cle: string, libelle: string, declencheurs: string[], motifs: string[]) =>
    ajouter(l, declencheurs, { type: 'niveau', cle: `niveau:${cle}`, libelle, poids: POIDS.niveau, motifs });
  niveau('junior', 'junior', [...MOTS_JUNIOR, 'debut', 'sans experience', 'sortie d ecole', 'jeune'], [...MOTS_JUNIOR, 'entry level', 'graduate*']);
  niveau('lead', 'lead / supervision', ['lead', 'chef', 'cheffe', 'superviseur', 'superviseuse', 'supervisor', 'supervision', 'responsable', 'head of'], ['lead', 'supervis*', 'head of', 'chef', 'responsable', 'director']);
  niveau('senior', 'confirmé', MOTS_SENIOR.filter(m => !['lead', 'superviseur', 'superviseuse', 'supervisor', 'chef d equipe', 'head of'].includes(m)), ['senior', 'confirme*', 'experimente*', 'expert*']);
  // Langues.
  for (const g of LANGUES) ajouter(l, g.motifs, { type: 'langue', cle: `langue:${g.langue}`, libelle: g.langue, poids: POIDS.langue, motifs: g.motifs });
  // Nouveautés et profil.
  ajouter(l, ['nouvelle', 'nouvelles', 'nouveau', 'nouveaux', 'nouveaute', 'nouveautes', 'recent', 'recente', 'recents', 'recentes', 'derniere', 'dernieres', 'dernier', 'derniers', 'aujourd hui', 'du jour', 'cette semaine', 'fraiche', 'fraiches', 'fraichement'],
    { type: 'recence', cle: 'recence', libelle: 'nouvelles', poids: POIDS.recence });
  ajouter(l, ['pour moi', 'qui me correspond', 'qui me correspondent', 'me correspond', 'me correspondent', 'mon profil', 'mon cv', 'mes competences', 'le mieux', 'les mieux', 'la meilleure', 'les meilleures', 'le meilleur', 'les meilleurs', 'meilleur score', 'meilleure correspondance', 'pertinente', 'pertinentes', 'pertinent', 'pertinents', 'qui me va', 'qui me vont', 'adaptee', 'adaptees', 'ideale', 'ideal', 'parfaite', 'parfaites'],
    { type: 'profil', cle: 'profil', libelle: 'ton profil', poids: POIDS.profil });
  // Thèmes en dernier : à longueur égale, un métier, un lieu ou un logiciel passe avant.
  for (const t of THEMES) ajouter(l, t.mots, { type: 'theme', cle: `theme:${t.cle}`, libelle: t.libelle, poids: POIDS.theme, theme: t.cle });
  // Les plus longs d'abord (« toon boom storyboard pro » avant « storyboard », « video mapping » avant « mapping »).
  return l.sort((a, b) => b.mots.length - a.mots.length || b.mots.join(' ').length - a.mots.join(' ').length);
}

function correspondA(mots: string[], i: number, d: Declencheur): boolean {
  if (i + d.mots.length > mots.length) return false;
  for (let j = 0; j < d.mots.length; j++) {
    const m = mots[i + j]!, p = d.mots[j]!;
    if (d.prefixe && j === d.mots.length - 1 ? !m.startsWith(p) : m !== p) return false;
  }
  return true;
}

// ─── Fautes de frappe et pluriels ─────────────────────────────────────────────────────────────

let connus: Set<string> | null = null;
let prefixesConnus: string[] = [];
let cibles: Map<string, string[]> | null = null;

/** Mots qu'on ne corrige jamais (déclencheurs, petits mots) et mots vers lesquels on peut corriger, rangés par initiale. */
function vocabulaire(): { connus: Set<string>; cibles: Map<string, string[]> } {
  if (!connus || !cibles) {
    const dec = (declencheurs ??= construire());
    const mots = new Set<string>();
    const prefixes = new Set<string>();
    for (const d of dec) {
      d.mots.forEach(m => mots.add(m));
      if (d.prefixe) prefixes.add(d.mots[d.mots.length - 1]!);
    }
    const phrases = [...TOUT, ...TOUT_FORTS, ...RECOMMENCER, ...INTENTIONS.flatMap(([, l]) => l)].flatMap(x => x.split(' '));
    connus = new Set([...mots, ...MOTS_VIDES, ...NEGATIONS, ...OU, ...CONTINUATION, ...phrases]);
    prefixesConnus = [...prefixes].filter(p => p.length >= 3);
    cibles = new Map();
    for (const m of mots) {
      if (m.length < 4 || /^\d+$/.test(m)) continue;
      const k = m[0]!;
      cibles.set(k, [...(cibles.get(k) ?? []), m]);
    }
  }
  return { connus, cibles };
}

/** Distance d'édition avec inversion de deux lettres voisines (« lyno » → « lyon » : 1). Arrêt dès que `max` est dépassé. */
export function distance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = b.length;
  let p2 = new Array<number>(m + 1).fill(0);
  let p1 = Array.from({ length: m + 1 }, (_, j) => j);
  let c = new Array<number>(m + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    c[0] = i;
    let minLigne = i;
    for (let j = 1; j <= m; j++) {
      let v = Math.min(p1[j]! + 1, c[j - 1]! + 1, p1[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2]! + 1);
      c[j] = v;
      if (v < minLigne) minLigne = v;
    }
    if (minLigne > max) return max + 1;
    [p2, p1, c] = [p1, c, p2];
  }
  return p1[m]!;
}

/**
 * Mot le plus proche dans `liste` (même initiale), ou null. On tolère une faute jusqu'à 7 lettres, deux au-delà.
 * Un mot de 4 lettres n'est complété que d'une lettre oubliée (« lile » → « lille », « pari » → « paris »).
 */
function plusProche(mot: string, liste: Iterable<string>): { vers: string; d: number } | null {
  if (mot.length < 4 || /^\d+$/.test(mot)) return null;
  const max = mot.length >= 8 ? 2 : 1;
  let meilleur: { vers: string; d: number; prefixe: number } | null = null;
  for (const cand of liste) {
    if (cand === mot || cand[0] !== mot[0] || cand.length < 4) continue;
    if (mot.length === 4 && (cand.length !== 5 || distance(mot, cand, 1) !== 1)) continue;
    const d = distance(mot, cand, max);
    if (d > max) continue;
    let prefixe = 0;
    while (prefixe < Math.min(mot.length, cand.length) && mot[prefixe] === cand[prefixe]) prefixe++;
    if (!meilleur || d < meilleur.d || (d === meilleur.d && (prefixe > meilleur.prefixe || (prefixe === meilleur.prefixe && cand < meilleur.vers)))) {
      meilleur = { vers: cand, d, prefixe };
    }
  }
  return meilleur && { vers: meilleur.vers, d: meilleur.d };
}

/** Mots présents dans les annonces (titres, descriptions, studios, lieux) : un mot écrit tel quel n'est jamais « corrigé ». */
const cacheLexiques = new WeakMap<object, Set<string>>();
export function lexiqueOffres(offres: readonly OffreAnalysee[]): Set<string> {
  let l = cacheLexiques.get(offres);
  if (!l) {
    l = new Set<string>();
    for (const o of offres) {
      for (const champ of [o.titre, o.entreprise, o.description, o.lieu.ville ?? '', o.lieu.pays ?? '']) {
        for (const m of normaliser(champ).split(' ')) if (m.length >= 3) l.add(m);
      }
    }
    cacheLexiques.set(offres, l);
  }
  return l;
}

function corriger(mot: string, lexique: ReadonlySet<string> | undefined): { vers: string; libre: boolean } | null {
  const { connus: c, cibles: k } = vocabulaire();
  if (mot.length < 4 || c.has(mot) || lexique?.has(mot) || /^\d+$/.test(mot)) return null;
  if (prefixesConnus.some(p => mot.startsWith(p))) return null;
  const parDeclencheur = plusProche(mot, k.get(mot[0]!) ?? []);
  const parAnnonce = lexique ? plusProche(mot, lexique) : null;
  if (parDeclencheur && (!parAnnonce || parDeclencheur.d <= parAnnonce.d)) return { vers: parDeclencheur.vers, libre: false };
  if (parAnnonce) return { vers: parAnnonce.vers, libre: true };
  return null;
}

/** Les mots tels qu'écrits (avec accents), alignés sur ceux de normaliser() ; sinon les mots normalisés. */
function motsAffiches(texte: string, mots: string[]): string[] {
  const bruts = texte.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  return bruts.length === mots.length && bruts.every((b, i) => normaliser(b) === mots[i]) ? bruts : mots;
}

interface Analyse {
  criteres: Critere[];
  libres: Array<{ mot: string; libelle: string }>;
  tout: boolean;
  recommencer: boolean;
  mots: string[];
  intention?: Intention;
  corrections: Correction[];
}

function analyserTexte(texte: string, lexique?: ReadonlySet<string>): Analyse {
  const dec = (declencheurs ??= construire());
  const n = normaliser(texte);
  const ecrits = n.split(' ').filter(Boolean);
  // Une déclaration positive entière. Une question, un souhait ou une négation reste analysé normalement.
  if (!texte.includes('?') && /^(?:bonne nouvelle )?(?:j ai (?:eu|obtenu|decroche) un entretien|on m a propose un entretien)$/.test(n)) {
    return { criteres: [], libres: [], tout: false, recommencer: false, mots: ecrits, intention: 'entretien-obtenu', corrections: [] };
  }
  const affiches = motsAffiches(texte, ecrits);
  // 1. Fautes et pluriels : « lilles » → « lille », « storybord » → « storyboard ».
  const mots = [...ecrits];
  const corriges = new Map<number, boolean>();
  ecrits.forEach((m, i) => {
    const c = corriger(m, lexique);
    if (c) { mots[i] = c.vers; corriges.set(i, c.libre); }
  });
  const pris = new Array<boolean>(mots.length).fill(false);
  // Une phrase adressée à Kami n'est pas un thème d'annonce : « tu es adorable »
  // diffère de « un univers adorable ». Les critères qui suivent restent analysés.
  for (const [, phrases] of INTENTIONS.filter(([i]) => i === 'compliment' || i === 'decouragement')) {
    for (const phrase of phrases) {
      const partie = phrase.split(' ');
      for (let i = 0; i <= ecrits.length - partie.length; i++) {
        if (partie.every((mot, j) => ecrits[i + j] === mot)) {
          for (let j = 0; j < partie.length; j++) pris[i + j] = true;
        }
      }
    }
  }
  const criteres: Critere[] = [];
  const recommencer = RECOMMENCER.some(r => contient(n, r));
  const etiquette = (i: number, long: number) =>
    Array.from({ length: long }, (_, j) => (corriges.has(i + j) ? mots[i + j]! : affiches[i + j]!)).join(' ');
  let finPrecedent = -1, groupes = 0;
  for (let i = 0; i < mots.length; i++) {
    if (pris[i]) continue;
    const d = dec.find(x => correspondA(mots, i, x) && !pris.slice(i, i + x.mots.length).some(Boolean));
    if (!d) continue;
    for (let j = i; j < i + d.mots.length; j++) pris[j] = true;
    // Négation : « pas de », « sans », « hors »… dans les trois mots qui précèdent (en sautant les petits mots).
    let negatif = false;
    for (let k = i - 1, vus = 0; k >= 0 && vus < 3; k--) {
      const m = mots[k]!;
      if (NEGATIONS.has(m)) { negatif = true; break; }
      if (pris[k]) break;
      if (!MOTS_VIDES.has(m)) vus++;
    }
    const c: Critere = { ...d.gabarit, negatif };
    // Un thème garde le mot tel qu'il a été dit (« chevalier ») : écrit tel quel dans une annonce, il compte plein.
    if (c.type === 'theme') {
      c.libelle = etiquette(i, d.mots.length);
      c.motifs = [mots.slice(i, i + d.mots.length).join(' ')];
    }
    // Seuls « ou » et des petits mots entre ce critère et le précédent : les deux vont ensemble.
    const entre = finPrecedent >= 0 ? mots.slice(finPrecedent, i) : [];
    const precedent = criteres[criteres.length - 1];
    if (precedent && entre.some(m => OU.has(m)) && entre.every(m => OU.has(m) || MOTS_VIDES.has(m))) {
      precedent.groupe ??= `ou:${n}:${groupes++}`;
      c.groupe = precedent.groupe;
    }
    const deja = criteres.findIndex(x => x.cle === c.cle);
    const avant = criteres[deja];
    if (avant && c.type === 'theme' && avant.negatif === c.negatif) {
      // « chevalier et dragons » : un seul thème, les deux mots comptent.
      avant.libelle = `${avant.libelle}, ${c.libelle}`;
      avant.motifs = [...(avant.motifs ?? []), ...(c.motifs ?? [])];
    } else if (avant) criteres[deja] = c;
    else criteres.push(c);
    i += d.mots.length - 1;
    finPrecedent = i + 1;
  }
  // Une correction vers un mot qui n'a rien déclenché ne sert à rien : on garde le mot tel qu'écrit.
  for (const [i, libre] of corriges) if (!libre && !pris[i]) { mots[i] = ecrits[i]!; corriges.delete(i); }
  const corrections = [...corriges.keys()].map(i => ({ de: affiches[i]!, vers: mots[i]! }));
  const intention = criteres.length ? (INTENTIONS.find(([k, l]) => k === 'salut' && l.some(x => contient(n, x)))?.[0])
    : INTENTIONS.find(([, l]) => l.some(x => contient(n, x)))?.[0];
  const tout = criteres.length === 0 && (TOUT_FORTS.some(t => contient(n, t)) || (!intention && TOUT.some(t => contient(n, t))));
  const libres: Array<{ mot: string; libelle: string }> = [];
  // « super, du layout à Paris » : « super » n'est pas un mot à chercher dans les annonces.
  const motsIntention = new Set(INTENTIONS.flatMap(([, l]) => l).filter(x => contient(n, x)).flatMap(x => x.split(' ')));
  mots.forEach((m, i) => {
    if (pris[i] || MOTS_VIDES.has(m) || NEGATIONS.has(m) || motsIntention.has(m) || m.length < 3 || /^\d+$/.test(m)) return;
    if (RECOMMENCER.some(r => r.split(' ').includes(m)) || TOUT.includes(m)) return;
    libres.push({ mot: m, libelle: corriges.has(i) ? m : affiches[i]! });
  });
  return { criteres, libres, tout, recommencer, mots, intention, corrections };
}

/**
 * Comprend une demande, en tenant compte de la précédente quand on la précise (« et en CDI », « plutôt à Lyon »).
 * `lexique` (voir lexiqueOffres) évite de « corriger » un mot qui existe tel quel dans les annonces.
 */
export function comprendre(texte: string, precedente: Demande | null = null, lexique?: ReadonlySet<string>): Demande {
  const mots = normaliser(texte);
  const vide = { texte, criteres: [], tout: false };
  if (/^(?:et )?(?:ailleurs|la bas|dans quel autre endroit)$/.test(mots)) return { ...vide, precision: 'lieu' };
  if (/^(?:et )?(?:pour ca|autrement|tu peux preciser|plutot quoi|la meme chose ailleurs)$/.test(mots)) return { ...vide, precision: 'critere' };
  if (/^(?:et )?(?:(?:quel|le|son) (salaire|contrat)|(?:c est|elle propose) quel (salaire|contrat))(?: (?:pour|sur|de) (?:cette (?:offre|annonce)|celle ci))?$/.test(mots)) {
    return { ...vide, fiche: mots.includes('salaire') ? 'salaire' : 'contrat' };
  }
  const corrige = texte.trim().replace(/^(?:non\s*[,!…-]\s*|en fait\b[\s,]*|je (?:voulais dire|corrige)\b[\s,:]*|je me suis tromp[ée]e?\b[\s,:]*)+/iu, '');
  const rectifie = corrige !== texte.trim() || /^plut[oô]t\b/iu.test(corrige);
  const a = analyserTexte(corrige, lexique);
  const libres: Critere[] = a.libres.map(m => ({ type: 'mot', cle: `mot:${m.mot}`, libelle: m.libelle, negatif: false, poids: POIDS.mot, motifs: [m.mot] }));
  const nouveaux = [...a.criteres, ...libres];
  const extra = { ...(a.intention ? { intention: a.intention } : {}), ...(a.corrections.length ? { corrections: a.corrections } : {}) };
  if (a.tout) return { texte, criteres: [], tout: true, ...extra };
  // Une petite phrase seule (« merci », « salut ») ne touche pas à la recherche en cours.
  if (a.intention && !nouveaux.length) return { texte, criteres: [], tout: false, ...extra };
  const base = precedente && !precedente.tout && !a.recommencer ? precedente.criteres : [];
  const suite = base.length > 0 && (
    rectifie || CONTINUATION.has(a.mots[0] ?? '') ||
    (!nouveaux.some(c => PRINCIPAUX.has(c.type)) && nouveaux.some(c => !CLASSEMENT.has(c.type)) && base.some(c => PRINCIPAUX.has(c.type)))
  );
  if (!suite) return { texte, criteres: nouveaux, tout: false, ...extra };
  let fusion = base.filter(c => !nouveaux.some(x => x.cle === c.cle));
  if (rectifie) {
    const metier = (c: Critere) => c.type === 'metier' || c.type === 'specialite';
    if (nouveaux.some(c => !c.negatif && metier(c))) fusion = fusion.filter(c => c.negatif || !metier(c));
  }
  for (const c of nouveaux) if (!c.negatif && EXCLUSIFS.has(c.type)) fusion = fusion.filter(x => x.negatif || x.type !== c.type);
  return { texte, suite: true, criteres: [...fusion, ...nouveaux], tout: false, ...extra };
}

// ─── Correspondance avec les offres ───────────────────────────────────────────────────────────

interface Textes { titre: string; desc: string; ent: string; ville: string; pays: string; metier: Textes | null }
const cacheTextes = new WeakMap<object, Textes>();
/** « UV mapping » n'est pas du vidéo mapping (mêmes faux amis que le moteur de score). */
const sansFauxAmis = (t: string) => FAUX_AMIS.reduce((x, f) => retirer(x, f), t);
/** Pour les métiers, « Storyboard Pro » est un logiciel, pas un poste de storyboard. */
const LOGICIELS_PIEGES = ['toon boom storyboard pro', 'storyboard pro', 'storyboardpro'];
const sansLogicielsPieges = (t: string) => LOGICIELS_PIEGES.reduce((x, f) => retirer(x, f), t);
function textes(o: OffreAnalysee): Textes {
  let t = cacheTextes.get(o);
  if (!t) {
    const base: Textes = { titre: sansFauxAmis(normaliser(o.titre)), desc: sansFauxAmis(normaliser(o.description)), ent: normaliser(o.entreprise), ville: normaliser(o.lieu.ville ?? ''), pays: normaliser(o.lieu.pays ?? ''), metier: null };
    base.metier = { ...base, titre: sansLogicielsPieges(base.titre), desc: sansLogicielsPieges(base.desc), metier: null };
    t = base;
    cacheTextes.set(o, t);
  }
  return t;
}

/** Où le motif est écrit : titre (1), description (0,8), nom du studio (0,6). */
const facteur = (t: Textes, motif: string) => (contient(t.titre, motif) ? 1 : contient(t.desc, motif) ? 0.8 : contient(t.ent, motif) ? 0.6 : 0);

/**
 * Force d'un thème pour une offre : somme des indices trouvés (plafonnée à 1), et les indices les plus forts pour l'affichage.
 * Le mot dit tel quel (« dragon ») compte plein ; « sorciers », « histoire »… comptent selon leur poids.
 */
export function forceTheme(c: Critere, o: OffreAnalysee): { valeur: number; brut: number; indices: string[] } {
  const th = c.theme ? THEME_PAR_CLE.get(c.theme) : undefined;
  if (!th) return { valeur: 0, brut: 0, indices: [] };
  const t = textes(o);
  const parIndice = new Map<string, { libelle: string; v: number }>();
  const noter = (libelle: string, v: number) => {
    const k = normaliser(libelle).replace(/s$/, '');
    if (v > (parIndice.get(k)?.v ?? 0)) parIndice.set(k, { libelle: parIndice.get(k)?.libelle ?? libelle, v });
  };
  const dits = c.libelle.split(', ');
  (c.motifs ?? []).forEach((m, i) => { const f = facteur(t, m) || facteur(t, `${m}s`); if (f) noter(dits[i] ?? m, f); });
  for (const ind of th.indices) { const f = facteur(t, ind.motif); if (f) noter(ind.libelle, ind.poids * f); }
  const tri = [...parIndice.values()].sort((a, b) => b.v - a.v);
  const brut = tri.reduce((s, x) => s + x.v, 0);
  return { valeur: Math.min(1, brut), brut, indices: tri.slice(0, 3).map(x => x.libelle) };
}

function dans(t: Textes, motifs: readonly string[], titre = 1, desc = 0.6, ent = 0.5): number {
  if (contientUn(t.titre, motifs)) return titre;
  if (contientUn(t.desc, motifs)) return desc;
  if (contientUn(t.ent, motifs)) return ent;
  return 0;
}

/** Valeur (0 à 1) d'un critère pour une offre. */
export function valeur(c: Critere, o: OffreAnalysee, maintenant = Date.now()): number {
  const t = textes(o);
  switch (c.type) {
    case 'specialite': {
      if (c.specialite && o.analyse.specialites.includes(c.specialite)) return 1;
      const m = c.specialite ? MOTS_SPECIALITE[c.specialite] : null;
      if (!m) return 0;
      return Math.max(dans(t, m.coeur, 1, 0.8, 0.5), dans(t, m.voisins, 0.35, 0.25, 0.2));
    }
    case 'metier': {
      let v = dans(t.metier ?? t, c.motifs ?? [], 1, 0.6, 0.5);
      if (c.cle === 'metier:animation-2d' && o.analyse.specialites.includes('cut_out_2d')) v = Math.max(v, 0.8);
      return v;
    }
    case 'logiciel': return dans(t, c.motifs ?? [], 1, 1, 0.5);
    case 'secteur': return dans(t, c.motifs ?? [], 1, 0.7, 0.7);
    case 'theme': return forceTheme(c, o).valeur;
    case 'niveau': return dans(t, c.motifs ?? [], 1, 0.5, 0);
    case 'langue': return dans(t, c.motifs ?? [], 1, 1, 0);
    case 'lieu': {
      const villes = c.villes ?? [];
      if (villes.length && t.ville && villes.some(v => contient(t.ville, v) || contient(v, t.ville))) return 1;
      const code = o.lieu.codePays;
      if (!villes.length) {
        if (code && c.pays?.includes(code)) return 1;
        if (!code && c.pays?.some(p => PAYS[p] && contientUn(t.pays, PAYS[p]!.motifs))) return 1;
      }
      if (villes.length && (contientUn(t.titre, villes) || contientUn(t.desc, villes))) return 0.6;
      if (o.teletravail === 'total') return 0.5;
      if (villes.length && code && c.pays?.includes(code)) return 0.3;
      return 0;
    }
    case 'distance': {
      const tt = o.teletravail;
      const ecrit = contientUn(`${t.titre} ${t.desc}`, ['remote', 'teletravail', 'a distance']) !== null;
      if (c.teletravail === 'distance') return tt === 'total' ? 1 : tt === 'hybride' ? 0.8 : ecrit ? 0.6 : tt === 'inconnu' ? 0.1 : 0;
      if (c.teletravail === 'total') return tt === 'total' ? 1 : tt === 'hybride' ? 0.4 : ecrit ? 0.3 : 0;
      if (c.teletravail === 'hybride') return tt === 'hybride' ? 1 : tt === 'total' ? 0.7 : tt === 'inconnu' ? 0.2 : 0;
      return tt === 'sur_site' ? 1 : tt === 'hybride' ? 0.5 : tt === 'inconnu' ? 0.4 : 0;
    }
    case 'contrat': {
      if (c.contrat && o.contrat === c.contrat) return 1;
      if (contientUn(`${t.titre} ${t.desc}`, c.motifs ?? [])) return 0.7;
      return o.contrat === 'Inconnu' ? 0.25 : 0;
    }
    case 'recence': {
      const jours = (maintenant - new Date(o.dateCollecte).getTime()) / 86400000;
      return jours <= 2 ? 1 : jours <= 7 ? 0.7 : jours <= 30 ? 0.4 : 0.1;
    }
    case 'profil': return Math.max(0, Math.min(1, o.analyse.score / 100));
    case 'mot': {
      const w = c.motifs?.[0] ?? '';
      const variantes = w.endsWith('s') && w.length > 4 ? [w, w.slice(0, -1)] : w.endsWith('x') && w.length > 4 ? [w, w.slice(0, -1)] : [w, `${w}s`, `${w}x`];
      if (contientUn(t.ent, variantes)) return 1;
      if (contientUn(t.titre, variantes)) return 0.8;
      if (contientUn(t.desc, variantes)) return 0.4;
      if (contientUn(t.ville, variantes) || contientUn(t.pays, variantes)) return 0.8;
      return 0;
    }
  }
}

/** Classe les offres pour une demande : celles qui cochent tout, sinon les plus proches. */
export function chercher<T extends OffreAnalysee>(offres: T[], demande: Demande, maintenant = Date.now()): Recherche<T> {
  const total = offres.length;
  if (demande.tout || (demande.intention && !demande.criteres.length)) return { demande, complets: [], proches: [], inconnus: [], pistes: [], total };
  // Un mot introuvable dans toutes les annonces n'empêche pas de répondre : on le signale.
  const inconnus: string[] = [];
  const criteres = demande.criteres.filter(c => {
    if (c.type !== 'mot') return true;
    if (offres.some(o => valeur(c, o, maintenant) > 0)) return true;
    inconnus.push(c.libelle);
    return false;
  });
  const d: Demande = { ...demande, criteres };
  // « chevalier » n'est écrit nulle part : on dira qu'on a cherché du côté de son thème.
  const pistes = criteres
    .filter(c => c.type === 'theme' && !c.negatif && !offres.some(o => (c.motifs ?? []).some(m => facteur(textes(o), m) > 0 || facteur(textes(o), `${m}s`) > 0)))
    .map(c => ({ mot: c.libelle, theme: THEME_PAR_CLE.get(c.theme ?? '')?.libelle ?? c.libelle }));
  if (!criteres.length) return { demande: d, complets: [], proches: [], inconnus, pistes, total };
  // « Roubaix ou Lille », « CDD ou intermittent » : un même type exclusif se lit comme un « ou ».
  const groupes = new Map<string, Critere[]>();
  for (const c of criteres) {
    if (c.negatif) continue;
    const cle = c.groupe ?? (EXCLUSIFS.has(c.type) ? `type:${c.type}` : c.cle);
    groupes.set(cle, [...(groupes.get(cle) ?? []), c]);
  }
  const negatifs = criteres.filter(c => c.negatif);
  const themes = criteres.filter(c => c.type === 'theme' && !c.negatif);
  /** À part égale, l'annonce la plus riche en indices du thème passe devant (dragons + sorciers + trône > magie seule). */
  const intensite = new Map<T, number>();
  const res: Resultat<T>[] = [];
  for (const o of offres) {
    if (negatifs.some(c => valeur(c, o, maintenant) >= 0.6)) continue;
    let points = 0, max = 0;
    const trouves: Critere[] = [], manques: Critere[] = [];
    for (const g of groupes.values()) {
      const vals = g.map(c => valeur(c, o, maintenant));
      const v = Math.max(...vals), poids = Math.max(...g.map(c => c.poids));
      max += poids; points += poids * v;
      if (v >= 0.5) g.forEach((c, i) => {
        if (vals[i]! < 0.5) return;
        // Une offre en télétravail complet convient où qu'on habite : on le dit plutôt que d'écrire « Paris ».
        if (c.type === 'lieu' && vals[i] === 0.5 && o.teletravail === 'total') { trouves.push({ ...c, libelle: `${c.libelle} : à distance` }); return; }
        // Un thème montre ce qu'on a lu dans l'annonce : « chevalier : dragons, sorciers ».
        if (c.type === 'theme') {
          const dits = new Set(c.libelle.split(', ').map(x => normaliser(x).replace(/s$/, '')));
          const vus = forceTheme(c, o).indices.filter(x => !dits.has(normaliser(x).replace(/s$/, '')));
          trouves.push(vus.length ? { ...c, libelle: `${c.libelle} : ${vus.join(', ')}` } : c);
          return;
        }
        trouves.push(c);
      });
      else if (!g.every(c => CLASSEMENT.has(c.type))) manques.push(...g);
    }
    res.push({ offre: o, part: max > 0 ? points / max : 1, trouves, manques });
    if (themes.length) intensite.set(o, themes.reduce((s, c) => s + forceTheme(c, o).brut, 0));
  }
  const fort = (r: Resultat<T>) => intensite.get(r.offre) ?? 0;
  res.sort((a, b) => b.part - a.part || fort(b) - fort(a) || b.offre.analyse.score - a.offre.analyse.score || b.offre.dateCollecte.localeCompare(a.offre.dateCollecte));
  const complets = res.filter(r => r.manques.length === 0);
  const proches = complets.length ? [] : res.filter(r => r.part > 0.15).slice(0, 3);
  return { demande: d, complets, proches, inconnus, pistes, total };
}

/** « cut-out, Roubaix ou Lille, sans 3D » */
export function resume(d: Demande): string {
  const morceaux: string[] = [];
  const vus = new Set<string>();
  for (const c of d.criteres) {
    if (c.negatif) { morceaux.push(`sans ${c.libelle}`); continue; }
    const cle = c.groupe ?? (EXCLUSIFS.has(c.type) ? `type:${c.type}` : c.cle);
    if (vus.has(cle)) continue;
    vus.add(cle);
    morceaux.push(d.criteres.filter(x => !x.negatif && (x.groupe ?? (EXCLUSIFS.has(x.type) ? `type:${x.type}` : x.cle)) === cle).map(x => x.libelle).join(' ou '));
  }
  return morceaux.join(', ');
}


/** Réponse à une petite phrase : courte, puis retour aux annonces. */
export function contexteRecherche(r: Recherche): ContexteEmotionKami {
  const d = r.demande;
  if (d.precision) return { type: 'precision' };
  if (d.fiche || d.tout) return { type: 'neutre' };
  if (d.intention && !d.criteres.length) return { type: d.intention };
  return { type: 'recherche', nombre: r.complets.length + r.proches.length, exacte: r.complets.length > 0 };
}

export function emotionRecherche(r: Recherche): EmotionKami {
  return emotionContexteKami(contexteRecherche(r));
}

export function petitePhrase(i: Intention, total: number): string {
  switch (i) {
    case 'salut': return 'Coucou ! On cherche ensemble ? Dis-moi ce que tu cherches : un métier, une ville, un contrat ou un thème.';
    case 'entretien-obtenu': return 'Oh, un entretien ! Je suis contente pour toi. Tu veux reprendre la fiche ensemble ou savourer un peu la nouvelle ?';
    case 'compliment': return 'Oh… merci, c’est tout doux ! On continue à regarder les pistes ensemble ?';
    case 'decouragement': return 'Ça peut être décourageant. On peut avancer tout doucement, un critère à la fois. Tu veux essayer une autre ville ou un autre contrat ?';
    case 'forme': return 'Mes petites îles tournent tout doucement. Et toi, comment vas-tu ? On peut chercher ensemble.';
    case 'qui': return `Je suis la Planète Kami : je trie les ${total} annonces. Dis-moi un métier, une ville, un contrat ou un thème.`;
    case 'aide': return 'Écris ce que tu cherches : « layout à Paris », « pas de 3D » ou « chevalier ». Je classe les annonces et je dis ce qui manque.';
    case 'merci': return 'Avec plaisir ! Je reste près de toi pour la suite de la recherche.';
    case 'revoir': return 'À bientôt ! Prends soin de toi. Je garde les annonces en orbite.';
  }
}

/**
 * Ce que répond la planète : phrases courtes et factuelles.
 * `detail` ajoute l'offre en tête (pour la réponse dite à voix haute ; à l'écran, la carte la montre déjà).
 */
export function reponse(r: Recherche, detail = false): string {
  const { demande: d, complets, proches, inconnus, pistes, total } = r;
  if (d.precision === 'lieu') return 'Quelle ville ou quel pays veux-tu explorer ?';
  if (d.precision === 'critere') return 'Quel détail veux-tu changer ? Tu peux me donner un métier, un lieu ou un contrat.';
  if (d.intention && !d.criteres.length && !d.tout) return typo(petitePhrase(d.intention, total));
  const bonjour = d.intention === 'salut' ? 'Bonjour. ' : '';
  const absents = inconnus.length ? ` « ${inconnus.join(', ')} » : introuvable dans les annonces.` : '';
  if (d.tout) return typo(`${bonjour}Voici toutes les offres (${total}).`);
  if (!d.criteres.length) {
    return typo(bonjour + (inconnus.length
      ? `« ${inconnus.join(', ')} » : introuvable dans les ${total} annonces. Essaie un métier, une ville, un logiciel, un contrat ou un thème.`
      : 'Je n’ai pas compris. Essaie un métier (cut-out, layout, storyboard), une ville, un logiciel, un contrat ou un thème.'));
  }
  const premier = (complets[0] ?? proches[0])?.offre;
  const ou = premier ? [premier.lieu.ville, premier.lieu.pays].filter(Boolean)[0] : null;
  const chez = premier ? `${premier.entreprise}${ou ? `, ${ou}` : ''}${premier.teletravail === 'total' ? ', à distance' : ''}` : '';
  const enTete = detail && premier ? ` En tête : ${chez}.` : '';
  // Seulement « les plus récentes » ou « pour mon profil » : c'est un classement.
  if (d.criteres.every(c => CLASSEMENT.has(c.type)) && premier) {
    if (d.criteres.some(c => c.type === 'profil')) return typo(`${bonjour}Les offres classées pour ton profil.${detail ? ` En tête : ${chez}, ${premier.analyse.score} %.` : ''}${absents}`);
    return typo(`${bonjour}Les offres, des plus récentes aux plus anciennes.${enTete}${absents}`);
  }
  const q = resume(d);
  // « chevalier » n'est écrit dans aucune annonce : on dit de quel côté on a cherché (sauf si c'est le nom même du thème).
  const utiles = pistes.filter(p => !normaliser(p.theme).includes(normaliser(p.mot)));
  const piste = utiles.slice(0, 2).map(p => `« ${p.mot} » : je cherche du côté ${p.theme}.`).join(' ');
  const seulementPistes = utiles.length > 0 && d.criteres.filter(c => !c.negatif).every(c => c.type === 'theme' && utiles.some(p => p.mot === c.libelle));
  const avant = `${bonjour}${piste ? `${piste} ` : ''}`;
  if (complets.length) {
    const n = `${complets.length} annonce${complets.length > 1 ? 's' : ''}`;
    // « Lille » : aucune annonce sur place, seulement du télétravail complet. On le dit franchement.
    const lieux = d.criteres.filter(c => c.type === 'lieu' && !c.negatif);
    const aDistance = lieux.length > 0 && complets.every(r => r.trouves.some(c => c.type === 'lieu' && c.libelle.endsWith(': à distance')));
    if (aDistance) {
      const reste = resume({ ...d, criteres: d.criteres.filter(c => !(c.type === 'lieu' && !c.negatif)) });
      return typo(`${avant}Rien sur place pour « ${lieux.map(c => c.libelle).join(' ou ')} ». ${n} en télétravail complet${reste ? ` pour « ${reste} »` : ''}.${enTete}${absents}`);
    }
    return typo(`${avant}${seulementPistes ? `${n} en rapport.` : `${n} pour « ${q} ».`}${enTete}${absents}`);
  }
  if (proches.length) return typo(`${avant}Rien ne coche tout pour « ${q} ». Voici ${proches.length > 1 ? `les ${proches.length} plus proches` : 'la plus proche'}.${enTete}${absents}`);
  if (seulementPistes) return typo(`${bonjour}Rien sur ${utiles.map(p => `« ${p.mot} »`).join(', ')}, même du côté ${utiles[0]!.theme}.${absents}`);
  return typo(`${avant}Rien pour « ${q} » parmi les ${total} annonces. Essaie un autre mot.${absents}`);
}

/** Répond sur la fiche réellement présentée, dans la devise et la période publiées. */
export function repondreSurFiche(champ: NonNullable<Demande['fiche']>, offre?: OffreAnalysee): string {
  if (!offre) return 'Je n’ai pas de fiche à lire ici. On cherche une offre ensemble ?';
  const nom = `« ${offre.titre} » chez ${offre.entreprise}`;
  if (champ === 'contrat') return typo(offre.contrat === 'Inconnu' ? `Le contrat de ${nom} n’est pas précisé.` : `Pour ${nom}, le contrat indiqué est un ${LIBELLE_CONTRAT[offre.contrat]}.`);
  const salaire = salaireDeOffre(offre);
  return typo(salaire ? `Pour ${nom}, le salaire publié est de ${formaterSalaire(salaire)}.` : `Je n’ai pas de montant publié pour ${nom}.`);
}
