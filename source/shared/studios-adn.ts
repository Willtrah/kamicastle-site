/**
 * ADN des studios d’animation et entraînement VirtuoSimulator pour Joanna.
 *
 * Décrypte la signature technique et artistique des studios de production
 * (Ankama, Sun Creature, Xilam, Fortiche, Bobbypills, L'Incroyable Studio, etc.)
 * pour donner à Joanna un avantage immédiat :
 * 1. Comprendre le pipeline et la culture de fabrication du studio.
 * 2. Cibler exactement ce que les recruteurs et lead animateurs évaluent dans le book.
 * 3. S'entraîner avec un défi VirtuoSimulator concret avant de postuler.
 */

export interface ExerciceVirtuo {
  titre: string;
  duree: string;
  objectif: string;
  etapes: string[];
}

export interface StudioAdn {
  nomStudio: string;
  identifie: boolean;
  signature: string;
  pipelineCle: string;
  focusRecruteur: string;
  exerciceVirtuo: ExerciceVirtuo;
  lienAtelier: string;
}

interface StudioPreset {
  motsCles: string[];
  signature: string;
  pipelineCle: string;
  focusRecruteur: string;
  exerciceVirtuo: ExerciceVirtuo;
  lienAtelier?: string;
}

const STUDIOS_PRESETS: Record<string, StudioPreset> = {
  ankama: {
    motsCles: ['ankama', 'madlab', 'wakfu', 'dofus'],
    signature: 'Japanime cut-out Wakfu & Dofus, poses d’action dynamiques et perspective shonen.',
    pipelineCle: 'Toon Boom Harmony (rigs enveloppes & nodes multipivots), compositing poussé.',
    focusRecruteur: 'Clarté des silhouettes d’action, respect du modèle de la confrérie et vitesse de lecture des poses clés.',
    exerciceVirtuo: {
      titre: 'Pose d’action cut-out en 3/4 plongée',
      duree: '35 min',
      objectif: 'Caler une attaque vive avec ligne de force tranchée et anticipation en deux temps.',
      etapes: [
        'Établir la ligne d’action dynamique sur la table lumineuse.',
        'Positionner le pantin en 3/4 plongée avec déformation de perspective.',
        'Vérifier la silhouette pleine en contre-jour avant validation.',
      ],
    },
    lienAtelier: '#atelier/pose-cle',
  },
  sun_creature: {
    motsCles: ['sun creature', 'tyler cross', 'ivandoe', 'flee'],
    signature: 'Animation 2D cinématographique, anatomie solide, encrage texturé et clair-obscur adulte.',
    pipelineCle: 'Toon Boom Harmony / TVPaint avec travail de rough poussé et cadrages cinématographiques.',
    focusRecruteur: 'Poids des corps, subtilité dramatique du jeu d’acteur et cohérence des volumes en rotation.',
    exerciceVirtuo: {
      titre: 'Layout posing narratif & tension dramatique',
      duree: '40 min',
      objectif: 'Poser une séquence de deux personnages dans un cadrage serré en contre-plongée.',
      etapes: [
        'Cadrer les deux personnages avec point de fuite prononcé.',
        'Dessiner les poses d’acting avec intensité des regards.',
        'Ajouter la pose clé d’anticipation du mouvement de bras.',
      ],
    },
    lienAtelier: '#atelier/table',
  },
  l_incroyable_studio: {
    motsCles: ['l\'incroyable studio', 'incroyable studio', 'putain de chat', 'ewilan'],
    signature: 'Cut-out poétique et sensible ou comédie au rythme tranchant.',
    pipelineCle: 'Toon Boom Harmony cut-out modulaire et déformateurs de courbes.',
    focusRecruteur: 'Micro-acting des visages, fluidité des transitions et sensibilité narrative.',
    exerciceVirtuo: {
      titre: 'Micro-acting expressif & lip-sync 24f',
      duree: '30 min',
      objectif: 'Animer une réaction de surprise contenue avec regard fuyant et reprise de respiration.',
      etapes: [
        'Décomposer les 3 poses d’anticipation faciale.',
        'Ajuster les déformateurs de paupières et de bouche.',
        'Caler le timing en deux (12 ips) pour un acting percutant.',
      ],
    },
    lienAtelier: '#atelier/table',
  },
  xilam: {
    motsCles: ['xilam', 'oggy', 'zig & sharko', 'lupin'],
    signature: 'Slapstick cartoon virtuose, rythme soutenu, déformations élastiques millimétrées.',
    pipelineCle: 'Toon Boom Harmony, TVPaint et Blender avec forte culture de l’animation traditionnelle.',
    focusRecruteur: 'Maîtrise du squash & stretch sans perte de volume et clarté immédiate du gag.',
    exerciceVirtuo: {
      titre: 'Squash & Stretch cartoon sur impact',
      duree: '30 min',
      objectif: 'Créer un impact brutal suivi d’une résonance élastique sur 12 images.',
      etapes: [
        'Dessiner la pose clé d’écrasement extrême (squash).',
        'Étirer l’anticipation et le rebond en deux images d’amorce.',
        'Stabiliser le pantin en pose d’étourdissement équilibrée.',
      ],
    },
    lienAtelier: '#atelier/pose-cle',
  },
  fortiche: {
    motsCles: ['fortiche', 'arcane'],
    signature: 'Hybridation 3D / 2D peinte, compositing magistral et acting hyper-réaliste.',
    pipelineCle: 'Blender / Maya pour l’animation de base, retouches 2D peintes au trait, compositing poussé.',
    focusRecruteur: 'Compréhension spatiale 3D combinée à la précision anatomique et stylistique 2D.',
    exerciceVirtuo: {
      titre: 'Repose 2D sur volume & harmonisation',
      duree: '45 min',
      objectif: 'Reprendre une silhouette 3D pour lui injecter l’énergie et l’accentuation d’un trait 2D.',
      etapes: [
        'Analyser le volume 3D sous éclairage contrasté.',
        'Dessiner les lignes de force expressives par-dessus la pose.',
        'Sculpter la silhouette finale pour un rendu percutant.',
      ],
    },
    lienAtelier: '#atelier/table',
  },
  bobbypills: {
    motsCles: ['bobbypills', 'vermin', 'peepoodo', 'laserhawk'],
    signature: 'Sakuga débridé, énergie punk, déformations radicales et timing nerveux.',
    pipelineCle: 'TVPaint / Toon Boom Harmony avec forte culture de l’animation japonaise underground.',
    focusRecruteur: 'Audace visuelle, angles extrêmes, maîtrise des effets d’impact et fluidité brute.',
    exerciceVirtuo: {
      titre: 'Séquence d’impact Sakuga en 8 dessins clés',
      duree: '35 min',
      objectif: 'Composer une frappe fulgurante avec traînée de lumière et déformation cinétique.',
      etapes: [
        'Esquisser la pose de retenue avec tension maximale.',
        'Projeter l’arc de frappe avec anticipation sur 2 images.',
        'Créer l’image d’impact éclatée avec lignes de vitesse.',
      ],
    },
    lienAtelier: '#atelier/pose-cle',
  },
  loom_prod: {
    motsCles: ['loom prod', 'rencontres audiovisuelles', 'krokis', 'tiny cabaret'],
    signature: 'Vidéo mapping architectural et scénographique, synchronisation musicale et volumes réels.',
    pipelineCle: 'After Effects, MadMapper, Resolume et Toon Boom Harmony pour les animations projetées.',
    focusRecruteur: 'Compréhension des contraintes d’échelle, respect des ouvertures architecturales et lisibilité nocturne.',
    exerciceVirtuo: {
      titre: 'Boucle 2D rythmée pour mapping architectural',
      duree: '30 min',
      objectif: 'Concevoir une boucle d’animation 2D vectorielle adaptée à un cadrage monumental.',
      etapes: [
        'Définir le masque de projection avec zones d’ombre et de lumière.',
        'Animer l’émergence d’un motif organique en phase avec le tempo.',
        'Vérifier la lisibilité des contrastes en mode salle noire.',
      ],
    },
    lienAtelier: '#atelier/table',
  },
};

/**
 * Analyse une offre et son studio pour générer le profil ADN et l'exercice VirtuoSimulator.
 */
export function trouverAdnStudio(
  entreprise: string,
  titre: string,
  description: string,
  specialite?: string | null,
): StudioAdn {
  const texteComplet = `${entreprise} ${titre} ${description}`.toLowerCase();
  const nomNettoye = entreprise.replace(/\s*\(fictif\)/gi, '').trim() || 'Studio de production';

  // Recherche parmi les grands studios répertoriés
  for (const preset of Object.values(STUDIOS_PRESETS)) {
    if (preset.motsCles.some(mot => texteComplet.includes(mot))) {
      return {
        nomStudio: nomNettoye,
        identifie: true,
        signature: preset.signature,
        pipelineCle: preset.pipelineCle,
        focusRecruteur: preset.focusRecruteur,
        exerciceVirtuo: preset.exerciceVirtuo,
        lienAtelier: preset.lienAtelier ?? '#atelier/table',
      };
    }
  }

  // Profil déduit selon la spécialité principale et les outils repérés
  const aHarmony = /harmony|toon\s*boom/i.test(texteComplet);
  const aTvpaint = /tvpaint|tv\s*paint/i.test(texteComplet);
  const aBlender = /blender/i.test(texteComplet);
  const aMapping = /mapping|madmapper|resolume/i.test(texteComplet) || specialite === 'video_mapping';
  const aLayout = /layout|posing|storyboard/i.test(texteComplet) || specialite === 'layout_posing';

  if (aMapping) {
    return {
      nomStudio: nomNettoye,
      identifie: false,
      signature: 'Scénographie visuelle, projection dynamique et habillage d’espaces.',
      pipelineCle: 'Animation 2D couplée aux outils de diffusion vidéo mapping et synchronisation rythme.',
      focusRecruteur: 'Sens du timing musical, lisibilité en grand format et respect des gabarits de projection.',
      exerciceVirtuo: {
        titre: 'Calage d’animation 2D sur boucle rythmique',
        duree: '30 min',
        objectif: 'Créer une boucle animée 2D avec amorce et reprise invisible sur pulsation musicale.',
        etapes: [
          'Déterminer le motif central et son point d’ancrage.',
          'Animer l’expansion géométrique sur 24 images.',
          'Contrôler la parfaite continuité de boucle (loop sans couture).',
        ],
      },
      lienAtelier: '#atelier/table',
    };
  }

  if (aLayout) {
    return {
      nomStudio: nomNettoye,
      identifie: false,
      signature: 'Mise en scène narrative, composition des plans et découpage des intentions d’acting.',
      pipelineCle: aHarmony ? 'Toon Boom Harmony pour le chara layout et le posing rig.' : 'Crayonné numérique et cadrages sous logiciel de dessin 2D.',
      focusRecruteur: 'Richesse des angles de caméra, clarté narrative et rigueur anatomique dans les poses.',
      exerciceVirtuo: {
        titre: 'Découpage d’action : 3 poses clés narratives',
        duree: '35 min',
        objectif: 'Poser les 3 moments décisifs d’un mouvement complexe avec respect des axes de regard.',
        etapes: [
          'Poser la situation initiale avec orientation du regard.',
          'Créer la pose clé d’amorce avec tension dans les membres.',
          'Finaliser la pose de conclusion avec équilibre du poids.',
        ],
      },
      lienAtelier: '#atelier/table',
    };
  }

  // Par défaut : Animation 2D cut-out / Toon Boom Harmony
  return {
    nomStudio: nomNettoye,
    identifie: false,
    signature: 'Production de série 2D ou long métrage, rigueur de modèle et acting expressif.',
    pipelineCle: aHarmony
      ? 'Toon Boom Harmony (rigging cut-out, déformateurs courbes et enveloppes).'
      : aTvpaint
        ? 'TVPaint pour l’animation tradigitale et le roughing expressif.'
        : aBlender
          ? 'Blender (Grease Pencil / 2D) et pipeline hybride moderne.'
          : 'Toon Boom Harmony et chaîne de fabrication cut-out 2D.',
    focusRecruteur: 'Solidité du dessin, souplesse dans l’utilisation des rigs et justesse du timing à 24 images.',
    exerciceVirtuo: {
      titre: 'Cycle d’acting expressif cut-out 24f',
      duree: '30 min',
      objectif: 'Caler une transition d’émotion avec anticipation de tête et mouvement secondaire de mèche.',
      etapes: [
        'Isoler les poses clés de départ et d’arrivée.',
        'Ajouter le retard de vêtement / chevelure (overlapping action).',
        'Vérifier le rythme à 12 et 24 ips sur la table lumineuse.',
      ],
    },
    lienAtelier: '#atelier/pose-cle',
  };
}
