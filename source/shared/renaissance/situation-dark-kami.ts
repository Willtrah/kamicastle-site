import { sha256HexUtf8 } from './noyau-dark-kami';
export type PersonneConcernee = 'joanna' | 'dark_kami' | 'studio' | 'monde_decrit' | 'tiers' | null;

export type EtatTravail =
  | 'en_cours'
  | 'corrige_partiellement'
  | 'termine_positif'
  | 'cloture_negative'
  | 'annule'
  | 'en_attente'
  | null;

export type TonDemande = 'neutre' | 'serieux' | 'humour' | 'silence' | 'compagnie';

export interface ResultatVerifieSituation {
  type:
    | 'offres_chateau'
    | 'selection_positive'
    | 'entretien'
    | 'refus_studio'
    | 'concours_sans_reponse'
    | 'concours_dossier_fini'
    | 'evenement_annule'
    | 'aucun_resultat_chateau'
    | 'recherche_indisponible';
  detail: string;
  compte?: number;
  lieu?: string | null;
  jour?: string | null;
  actif: boolean;
}

export interface EntreeCarnetAutorise {
  id: string;
  categorie: 'preference' | 'fait_travail';
  /** Domaine sémantique normalisé pour éviter d'écraser deux préférences indépendantes (ex. "panoramas" vs "sous-titres"). */
  domaine: string;
  contenu: string;
  tourEnregistrement: number;
}

export interface AccesDemandeSituation {
  lieu: string;
  type: 'public_chateau' | 'porte_interdite';
}

export type LimiteLocale = 'ecriture' | 'suppression' | 'rangement';
export interface RepresentationSituation {
  limites?: LimiteLocale[];
  /** Proposition non validée. Expire dès le tour suivant. */
  mouvementAConfirmer?: string;
  sujet: string | null;
  personneConcernee: PersonneConcernee;
  etatTravail: EtatTravail;
  difficulteIdentifiee: string | null;
  difficulteEcartee: string[];
  elementsTravailMentionnes: string[];
  objectif: string | null;
  tonDemande: TonDemande;
  tonAvantSilence?: Exclude<TonDemande, 'silence'>;
  resultatVerifie: ResultatVerifieSituation | null;
  accesDemande: AccesDemandeSituation | null;
  etatEmotionnelDarkKami: 'neutre' | 'taquine_rose' | null;
  compteurTaquineries: number;
  compteurSommeilRepete: number;
  evaluationDemandeeSansMemoire: string | null;
  /** Identifiant de la dernière entrée carnet ajoutée ou consultée (pour les suivis déictiques « oublie ça » / « efface aussi ça »). */
  derniereEntreeCarnetId: string | null;
}

export type TypeEvenementTour =
  | 'aucun'
  | 'demande_silence'
  | 'levee_silence'
  | 'demande_compagnie'
  | 'demande_serieux'
  | 'demande_humour'
  | 'levee_ton'
  | 'revision_difficulte'
  | 'correction_partielle'
  | 'element_ecarte'
  | 'difficulte_enoncee'
  | 'annulation_evenement'
  | 'refus_ou_fermeture_studio'
  | 'cloture_ou_resolution'
  | 'doute_ou_peur'
  | 'deception_joanna'
  | 'demande_avis'
  | 'verification_presence'
  | 'demande_ouverture_acces'
  | 'demande_acces_declare'
  | 'question_depart'
  | 'reference_ambigue'
  | 'cadrage_sujet'
  | 'retouche_travail'
  | 'preparation_reponses'
  | 'resultat_positif'
  | 'issue_incertaine'
  | 'limite_posee'
  | 'limite_maintenue'
  | 'limite_levee'
  | 'plan_discute'
  | 'preciser_mouvement'
  | 'preparation_entretien'
  | 'concours_attente'
  | 'concours_reglement'
  | 'concours_dossier_termine'
  | 'detail_duree_evaluation'
  | 'remerciement_bref'
  | 'taquinerie_planete_kami_rose'
  | 'sommeil_interpellation'
  | 'rangement_utile_semantique'
  | 'quotidien_ou_travail_semantique';

export interface EvenementTour {
  type: TypeEvenementTour;
  /** Cible ou détail extrait strictement du message actuel (jamais d'un gabarit). */
  detail?: string;
  elementResolu?: string;
  elementActif?: string;
  mentionValise?: boolean;
  estFermetureRecrutement?: boolean;
}

export type IntentionMemoire =
  | { type: 'aucune' }
  | { type: 'evaluer_sans_memoriser'; cible: string; echelle: string }
  | { type: 'memoriser'; categorie: 'preference' | 'fait_travail'; domaine: string; contenu: string }
  | { type: 'consulter_memoire'; cible: 'preference' | 'tout'; cibleTexte?: string }
  | {
      type: 'corriger_memoire';
      cibleCategorie: 'preference' | 'tout';
      cibleTexte?: string;
      deictiqueCa?: boolean;
      nouveauContenu: string;
    }
  | { type: 'effacer_memoire'; cibleCategorie: 'preference' | 'tout'; cibleTexte?: string; deictiqueCa?: boolean };

export interface ResultatActionCarnet {
  effectuee: boolean;
  action: 'aucune' | 'deja_presente' | 'ajout' | 'mise_a_jour' | 'suppression';
  raison?: 'cible_absente' | 'cible_ambigue' | 'non_autorisee';
  entreeTouchee?: EntreeCarnetAutorise;
  candidatsAmbigus?: readonly EntreeCarnetAutorise[];
}

export interface ResultatRevisionSituation {
  situation: RepresentationSituation;
  evenementTour: EvenementTour;
  carnet: EntreeCarnetAutorise[];
  intentionMemoire: IntentionMemoire;
  actionCarnet: ResultatActionCarnet;
}

export function representationSituationInitiale(): RepresentationSituation {
  return {
    sujet: null,
    personneConcernee: null,
    etatTravail: null,
    difficulteIdentifiee: null,
    difficulteEcartee: [],
    elementsTravailMentionnes: [],
    objectif: null,
    tonDemande: 'neutre',
    resultatVerifie: null,
    accesDemande: null,
    etatEmotionnelDarkKami: null,
    compteurTaquineries: 0,
    compteurSommeilRepete: 0,
    evaluationDemandeeSansMemoire: null,
    derniereEntreeCarnetId: null,
  };
}

export function empreinteFormulation(texte: string): string {
  return sha256HexUtf8(texte.trim()).slice(0, 16);
}

export function formulerPourJoanna(contenu: string): string {
  return contenu
    .replace(/(?:^|(?<=[^\p{L}]))ma\s+d[eé]mo(?=$|[^\p{L}])/giu, 'ta démo')
    .replace(/(?:^|(?<=[^\p{L}]))mon\s+/giu, 'ton ')
    .replace(/(?:^|(?<=[^\p{L}]))ma\s+/giu, 'ta ')
    .replace(/(?:^|(?<=[^\p{L}]))mes\s+/giu, 'tes ');
}
