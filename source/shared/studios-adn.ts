/**
 * Écho Studio (Renaissance II — issu de #123, corrigé par R2).
 *
 * Analyse le champ `entreprise` (par alias confirmés uniquement) et la spécialité d'une offre
 * pour présenter :
 * - les éléments sourcés et datés disponibles (ou marqués explicitement comme hypothèse pédagogique) ;
 * - un exercice fictif / pédagogique contextualisé pour l'Atelier (Table lumineuse ou Pose clé).
 */
import type { Specialite } from './types';
import {
  reconnaitreStudioParEntreprise,
  type InformationSourced,
  type NiveauPreuveStudio,
  type SourcePubliqueStudio,
} from './renaissance/studio-sources';

export interface ExerciceVirtuo {
  titre: string;
  duree: string;
  objectif: string;
  etapes: string[];
  outil: 'table' | 'pose-cle';
  fictif: true;
  etiquette: string;
}

export interface StudioAdn {
  cleStudio: string;
  nomStudio: string;
  identifie: boolean;
  niveauPreuve: NiveauPreuveStudio;
  mentionIdentite: string;
  signature: string;
  pipelineCle: string;
  focusRecruteur: string;
  pipelineDetail: InformationSourced;
  recrutementDetail: InformationSourced;
  sourcesPubliques: readonly SourcePubliqueStudio[];
  exerciceVirtuo: ExerciceVirtuo;
  lienAtelier: '#atelier/table' | '#atelier/pose-cle';
}

const ETIQUETTE_FICTIVE = 'Exercice fictif / pédagogique — aucun brief interne de studio';

/**
 * Génère l'Écho Studio d'une offre.
 * L'identité studio est résolue exclusivement sur `entreprise`, jamais sur `description` ou `titre`.
 */
export function trouverAdnStudio(
  entreprise: string,
  titre: string,
  description: string,
  specialite?: Specialite | string | null,
): StudioAdn {
  const nomNettoye = entreprise.replace(/\((?:fictif|exemple)\)/gi, '').replace(/\s+/g, ' ').trim() || 'Studio de production';
  const preset = reconnaitreStudioParEntreprise(entreprise);
  const texteOffre = `${titre} ${description}`.toLowerCase();

  if (preset) {
    const lienAtelier = preset.exercicePedagogique.outil === 'pose-cle' ? '#atelier/pose-cle' : '#atelier/table';
    const auMoinsUneSource = preset.pipeline.niveau === 'source_publique' || preset.recrutement.niveau === 'source_publique';
    return {
      cleStudio: preset.id,
      nomStudio: nomNettoye,
      identifie: true,
      niveauPreuve: auMoinsUneSource ? 'source_publique' : 'hypothese_pedagogique',
      mentionIdentite: `Alias confirmé sur le champ entreprise (${preset.nomCanonique}).`,
      signature: preset.signatureArtistique,
      pipelineCle: preset.pipeline.texte,
      focusRecruteur: preset.recrutement.texte,
      pipelineDetail: preset.pipeline,
      recrutementDetail: preset.recrutement,
      sourcesPubliques: preset.sourcesPubliques,
      exerciceVirtuo: {
        titre: preset.exercicePedagogique.titre,
        duree: preset.exercicePedagogique.duree,
        objectif: preset.exercicePedagogique.objectif,
        etapes: [...preset.exercicePedagogique.etapes],
        outil: preset.exercicePedagogique.outil,
        fictif: true,
        etiquette: ETIQUETTE_FICTIVE,
      },
      lienAtelier,
    };
  }

  // Hors alias confirmé : hypothèse pédagogique déduite de la spécialité et des outils mentionnés dans l'annonce.
  const aHarmony = /harmony|toon\s*boom/i.test(texteOffre);
  const aTvpaint = /tvpaint|tv\s*paint/i.test(texteOffre);
  const aBlender = /blender/i.test(texteOffre);
  const aMapping = specialite === 'video_mapping' || /\b(mapping|madmapper|resolume)\b/i.test(texteOffre);
  const aLayout = specialite === 'layout_posing' || /\b(layout|posing|storyboard)\b/i.test(texteOffre);

  if (aMapping) {
    const pipelineDetail: InformationSourced = {
      texte: 'Hypothèse pédagogique (issue du texte de l’offre)\u202f: boucle 2D préparée pour diffusion vidéo mapping et synchronisation rythmique.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Déduction pédagogique depuis la spécialité «\u00a0Vidéo mapping\u00a0» de l’annonce.',
    };
    const recrutementDetail: InformationSourced = {
      texte: 'Hypothèse pédagogique\u202f: vérifier le timing sur musique, le contraste et le gabarit de projection.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Conseil de préparation générique — aucune consigne interne vérifiée pour ce studio.',
    };
    return {
      cleStudio: 'hypothese_mapping',
      nomStudio: nomNettoye,
      identifie: false,
      niveauPreuve: 'hypothese_pedagogique',
      mentionIdentite: 'Studio non répertorié dans la base sourcée\u202f: lecture proposée à titre d’hypothèse pédagogique.',
      signature: 'Scénographie visuelle et animation 2D pour projection.',
      pipelineCle: pipelineDetail.texte,
      focusRecruteur: recrutementDetail.texte,
      pipelineDetail,
      recrutementDetail,
      sourcesPubliques: [],
      exerciceVirtuo: {
        titre: 'Exercice fictif\u202f: boucle 2D rythmique pour mapping',
        duree: '30 min',
        objectif: 'Concevoir un cycle propre sur 6 à 8 images avec amorce et retour invisible.',
        etapes: [
          'Définir un motif géométrique central et ses zones de réserve.',
          'Animer l’émergence puis le repli en pelure d’oignon.',
          'Tester la fluidité du bouclage à 12 et 24 images par seconde.',
        ],
        outil: 'table',
        fictif: true,
        etiquette: ETIQUETTE_FICTIVE,
      },
      lienAtelier: '#atelier/table',
    };
  }

  if (aLayout) {
    const pipelineDetail: InformationSourced = {
      texte: aHarmony
        ? 'Hypothèse pédagogique (issue de l’offre)\u202f: layout et posing préparés autour de Toon Boom Harmony.'
        : 'Hypothèse pédagogique (issue de l’offre)\u202f: layout et posing 2D centrés sur la lisibilité des cadres et intentions.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Déduction pédagogique depuis la spécialité «\u00a0Layout posing\u00a0» de l’annonce.',
    };
    const recrutementDetail: InformationSourced = {
      texte: 'Hypothèse pédagogique\u202f: soigner les axes de regard, la perspective du décor et le poids des appuis.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Repère générique d’atelier — aucune exigence interne confirmée pour ce studio.',
    };
    return {
      cleStudio: 'hypothese_layout',
      nomStudio: nomNettoye,
      identifie: false,
      niveauPreuve: 'hypothese_pedagogique',
      mentionIdentite: 'Studio non répertorié dans la base sourcée\u202f: lecture proposée à titre d’hypothèse pédagogique.',
      signature: 'Mise en scène narrative et lisibilité des poses clés.',
      pipelineCle: pipelineDetail.texte,
      focusRecruteur: recrutementDetail.texte,
      pipelineDetail,
      recrutementDetail,
      sourcesPubliques: [],
      exerciceVirtuo: {
        titre: 'Exercice fictif\u202f: découpage en 3 poses clés narratives',
        duree: '35 min',
        objectif: 'Enchaîner situation initiale, anticipation et pose de conclusion en gardant un cadrage cohérent.',
        etapes: [
          'Tracer la ligne d’horizon et le point d’accroche du regard.',
          'Créer la pose d’anticipation avec bascule claire du poids.',
          'Finaliser la pose d’aboutissement équilibrée.',
        ],
        outil: 'table',
        fictif: true,
        etiquette: ETIQUETTE_FICTIVE,
      },
      lienAtelier: '#atelier/table',
    };
  }

  const outilMentionne = aHarmony
    ? 'Toon Boom Harmony mentionné dans l’annonce.'
    : aTvpaint
      ? 'TVPaint mentionné dans l’annonce.'
      : aBlender
        ? 'Blender mentionné dans l’annonce.'
        : 'Chaîne 2D / cut-out générique.';

  const pipelineDetail: InformationSourced = {
    texte: `Hypothèse pédagogique\u202f: ${outilMentionne} Exercice proposé à titre d’entraînement sans présumer du pipeline interne réel.`,
    niveau: 'hypothese_pedagogique',
    attribution: 'Déduction pédagogique depuis le texte de l’annonce.',
  };
  const recrutementDetail: InformationSourced = {
    texte: 'Hypothèse pédagogique\u202f: travailler la tenue de volume, la clarté des poses clés et l’espacement à 24 images par seconde.',
    niveau: 'hypothese_pedagogique',
    attribution: 'Repère générique d’atelier — aucun critère interne vérifié pour ce studio.',
  };

  return {
    cleStudio: 'hypothese_cut_out',
    nomStudio: nomNettoye,
    identifie: false,
    niveauPreuve: 'hypothese_pedagogique',
    mentionIdentite: 'Studio non répertorié dans la base sourcée\u202f: lecture proposée à titre d’hypothèse pédagogique.',
    signature: 'Animation 2D et construction de poses lisibles.',
    pipelineCle: pipelineDetail.texte,
    focusRecruteur: recrutementDetail.texte,
    pipelineDetail,
    recrutementDetail,
    sourcesPubliques: [],
    exerciceVirtuo: {
      titre: 'Exercice fictif\u202f: transition d’acting cut-out en 24 ips',
      duree: '30 min',
      objectif: 'Régler un passage d’attitude (attente vers réaction) avec retard d’extrémité sur le pantin.',
      etapes: [
        'Caler les deux poses extrêmes de départ et d’arrivée sur Pose clé.',
        'Dissocier l’orientation de la tête et des épaules pour éviter un bloc rigide.',
        'Vérifier la fluidité globale avec la pelure d’oignon activée.',
      ],
      outil: 'pose-cle',
      fictif: true,
      etiquette: ETIQUETTE_FICTIVE,
    },
    lienAtelier: '#atelier/pose-cle',
  };
}
