/**
 * Registre sourcé et daté des studios d'animation (Renaissance II — R2).
 *
 * Règles d'intégrité :
 * 1. L'identité d'un studio est déduite uniquement d'alias confirmés du champ `entreprise`,
 *    jamais d'un titre d'œuvre ou d'un mot-clé trouvé dans la description de l'offre.
 * 2. Toute affirmation spécifique de pipeline ou de recrutement est soit appuyée par
 *    une source publique datée (URL HTTPS + date + extrait factuel), soit explicitement
 *    marquée comme « hypothèse / exercice pédagogique ».
 * 3. Les exercices associés restent toujours des entraînements fictifs / pédagogiques :
 *    aucun brief interne de studio n'est inventé ni attribué à un partenariat réel.
 */

export type NiveauPreuveStudio = 'source_publique' | 'hypothese_pedagogique';

export interface SourcePubliqueStudio {
  url: string;
  titre: string;
  editeur: string;
  date: string;
  extraitFactuel: string;
}

export interface InformationSourced {
  texte: string;
  niveau: NiveauPreuveStudio;
  attribution?: string;
}

export interface ExercicePedagogiquePreset {
  titre: string;
  duree: string;
  objectif: string;
  etapes: readonly string[];
  outil: 'table' | 'pose-cle';
}

export interface StudioSourcePreset {
  id: string;
  nomCanonique: string;
  aliasEntreprise: readonly string[];
  signatureArtistique: string;
  pipeline: InformationSourced;
  recrutement: InformationSourced;
  sourcesPubliques: readonly SourcePubliqueStudio[];
  exercicePedagogique: ExercicePedagogiquePreset;
}

export function normaliserNomStudio(valeur: string): string {
  return valeur
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\((?:fictif|exemple)\)/gi, ' ')
    .replace(/[’']/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const STUDIOS_SOURCES: readonly StudioSourcePreset[] = [
  {
    id: 'ankama',
    nomCanonique: 'Ankama',
    aliasEntreprise: [
      'ankama',
      'ankama animations',
      'ankama games',
      'ankama studio',
      'madlab animations',
      'madlab',
    ],
    signatureArtistique:
      'Productions 2D sérielles et cross-média (jeux et séries animées) ; référence de lecture d’animation expressive.',
    pipeline: {
      texte:
        'Hypothèse pédagogique d’atelier\u202f: travail de poses clés cut-out et d’enchaînements lisibles pour une équipe sérielle multi-pôles.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Synthèse pédagogique KAMI (sans document pipeline interne publié pour le pôle 2D).',
    },
    recrutement: {
      texte:
        'Sur le portail carrières Ankama (Roubaix, Paris, MadLab Animations), le portfolio avec détail du processus reste indispensable pour évaluer les candidatures artistiques.',
      niveau: 'source_publique',
      attribution: 'Ankama Recrutement, consulté le 2 décembre 2026.',
    },
    sourcesPubliques: [
      {
        url: 'https://recrutement.ankama.com/jobs',
        titre: 'Portail recrutement Ankama (Roubaix / MadLab Animations)',
        editeur: 'Ankama',
        date: '2026-12-02',
        extraitFactuel:
          'Recense les entités Ankama Roubaix et MadLab Animations et précise que le portfolio et le détail du processus de fabrication appuient l’évaluation artistique.',
      },
    ],
    exercicePedagogique: {
      titre: 'Exercice fictif\u202f: pose d’action et résonance en 3/4',
      duree: '35 min',
      objectif:
        'Travailler la lisibilité d’une silhouette d’action sur 8 poses clés avec décomposition claire d’un mouvement secondaire.',
      etapes: [
        'Bloquer la ligne d’action et l’anticipation en silhouette lisible.',
        'Poser l’extrême de détente avec torsion claire du buste.',
        'Régler le retour progressif d’une pièce secondaire (cape ou mèche) sur la pose finale.',
      ],
      outil: 'pose-cle',
    },
  },
  {
    id: 'fortiche',
    nomCanonique: 'Fortiche Production',
    aliasEntreprise: ['fortiche', 'fortiche production', 'fortiche prod'],
    signatureArtistique:
      'Direction artistique mêlant volume 3D, rendu texturé 2D et jeu d’acteur réaliste.',
    pipeline: {
      texte:
        'Les offres publiques du studio mentionnent la sensibilité à une chaîne de fabrication 2D/3D et une veille active sur les outils d’animation et de rigging.',
      niveau: 'source_publique',
      attribution: 'Fortiche Production (offres carrières publiques), novembre–décembre 2026.',
    },
    recrutement: {
      texte:
        'Le parcours candidat publié décrit un échange RH, un entretien métier avec le manager et, pour les postes artistiques, un possible test créatif ou une étude de cas après démo.',
      niveau: 'source_publique',
      attribution: 'Fortiche — «\u00a0Devenez un Forticher\u00a0», consulté le 2 décembre 2026.',
    },
    sourcesPubliques: [
      {
        url: 'https://forticheprod.com/fr/become-a-forticher/',
        titre: 'Parcours candidat officiel Fortiche',
        editeur: 'Fortiche Production',
        date: '2026-12-02',
        extraitFactuel:
          'Précise l’importance de la démo ou des études de cas dès la candidature, puis la possibilité d’un test créatif pour les postes artistiques.',
      },
      {
        url: 'https://forticheprod.com/job-offers/rigging-supervisor-m-f-nb/',
        titre: 'Rigging Supervisor — Paris',
        editeur: 'Fortiche Production',
        date: '2026-11-24',
        extraitFactuel:
          'Évoque la qualité, la robustesse et l’expressivité des rigs ainsi que la supervision de tests de style et d’animation.',
      },
    ],
    exercicePedagogique: {
      titre: 'Exercice fictif\u202f: reprise de volume 2D et ligne de force',
      duree: '45 min',
      objectif:
        'Construire une mise en volume contrastée puis accentuer la silhouette par un trait 2D net sur table lumineuse.',
      etapes: [
        'Poser les plans d’ombre principaux pour ancrer le volume dans l’espace.',
        'Dessiner les lignes de force du regard et de l’épaule sans surcharger le contour.',
        'Isoler une planche propre prête pour une revue de style fictive.',
      ],
      outil: 'table',
    },
  },
  {
    id: 'sun_creature',
    nomCanonique: 'Sun Creature',
    aliasEntreprise: ['sun creature', 'sun creature studio', 'sun creature france'],
    signatureArtistique:
      'Animation 2D dessinée et hybride (2.5D, marionnette, techniques mixtes) à forte écriture cinématographique.',
    pipeline: {
      texte:
        'Studio spécialisé dans l’animation 2D image par image combinée au 2.5D et aux techniques mixtes, de l’écriture visuelle au compositing.',
      niveau: 'source_publique',
      attribution: 'Fiche studio Sun Creature sur JobVFX / portail officiel, consulté le 2 décembre 2026.',
    },
    recrutement: {
      texte:
        'Activité répartie entre Copenhague, Bordeaux et Angoulême, avec accent public sur le jeu d’acteur expressif, la composition et l’anatomie en perspective.',
      niveau: 'source_publique',
      attribution: 'Fiche studio Sun Creature sur JobVFX, consulté le 2 décembre 2026.',
    },
    sourcesPubliques: [
      {
        url: 'https://suncreature.com/',
        titre: 'Site officiel Sun Creature',
        editeur: 'Sun Creature',
        date: '2026-12-02',
        extraitFactuel: 'Présentation officielle du studio (Copenhague et pôles français).',
      },
      {
        url: 'https://jobvfx.com/studios/sun-creature/',
        titre: 'Sun Creature — Animation profile & offices',
        editeur: 'JobVFX',
        date: '2026-12-02',
        extraitFactuel:
          'Décrit l’expertise en animation 2D traditionnelle, 2.5D et mixed-media, ainsi que les bureaux de Bordeaux, Angoulême et Copenhague.',
      },
    ],
    exercicePedagogique: {
      titre: 'Exercice fictif\u202f: layout posing dramatique en plan serré',
      duree: '40 min',
      objectif:
        'Composer un plan 2D cinématographique avec contre-plongée lisible et intention de regard avant animation.',
      etapes: [
        'Cadrer le personnage principal et placer la ligne d’horizon basse.',
        'Structurer la pose d’acting pour faire sentir le poids d’appui.',
        'Préparer une seconde image d’amorce en pelure d’oignon.',
      ],
      outil: 'table',
    },
  },
  {
    id: 'xilam',
    nomCanonique: 'Xilam Animation',
    aliasEntreprise: ['xilam', 'xilam animation'],
    signatureArtistique:
      'Production sérielle et longs métrages 2D/hybrides, adaptée projet par projet du slapstick au drame adulte.',
    pipeline: {
      texte:
        '«\u00a0Nous avons des pipelines que nous ajustons selon les séries que nous produisons\u00a0»\u202f; utilisation régulière de Toon Boom Harmony (rigs ou ponts 2D/3D avec Blender/Maya) et d’animation traditionnelle selon les œuvres.',
      niveau: 'source_publique',
      attribution: 'Entretien avec Vincent Roche (TD Xilam), Toon Boom (11 janv. 2025) & Autodesk Blog (29 janv. 2026).',
    },
    recrutement: {
      texte:
        'Selon l’article Toon Boom du 11 janvier 2025, la diversité des styles pousse le studio à mobiliser des artistes experts du registre visé lors des montées en charge.',
      niveau: 'source_publique',
      attribution: 'Toon Boom Community / Blog, 11 janvier 2025.',
    },
    sourcesPubliques: [
      {
        url: 'https://www.toonboom.com/twilight-of-the-gods-quand-xilam-releve-de-nouveaux-defis-2',
        titre: 'Xilam — retour technique sur Toon Boom Harmony et pipelines adaptés',
        editeur: 'Toon Boom',
        date: '2025-01-11',
        extraitFactuel:
          'Vincent Roche et Lilian Penzo expliquent l’adaptation des pipelines entre Harmony, références 3D Blender/Maya et besoins stylistiques par série.',
      },
      {
        url: 'https://blogs.autodesk.com/media-and-entertainment/2026/01/29/how-xilam-blended-2d-and-3d-animation-on-twilight-of-the-gods/',
        titre: 'How Xilam Blended 2D and 3D Animation',
        editeur: 'Autodesk Media & Entertainment Blog',
        date: '2026-01-29',
        extraitFactuel:
          'Détaille les étapes traditionnelles de posing, rough, clean et couleur ainsi que les ponts techniques avec les références 3D.',
      },
    ],
    exercicePedagogique: {
      titre: 'Exercice fictif\u202f: compression et détente cartoon en 12 images',
      duree: '30 min',
      objectif:
        'Faire ressentir un impact cartoon franc suivi d’un rebond élastique sans perdre le volume du pantin.',
      etapes: [
        'Régler une pose d’écrasement compacte à fort contraste de silhouette.',
        'Enchaîner l’étirement d’amorce sur deux poses intermédiaires.',
        'Stabiliser le pantin en pose de récupération équilibrée.',
      ],
      outil: 'pose-cle',
    },
  },
  {
    id: 'bobbypills',
    nomCanonique: 'Bobbypills',
    aliasEntreprise: ['bobbypills', 'bobby pills'],
    signatureArtistique:
      'Hypothèse pédagogique associée au segment animation adulte indépendante à rythme vif.',
    pipeline: {
      texte:
        'Hypothèse pédagogique d’atelier\u202f: aucune fiche pipeline publique vérifiée dans cette passe\u202f; travail orienté 2D énergique et posing à fort contraste.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Hypothèse pédagogique KAMI — aucun document technique officiel cité ici.',
    },
    recrutement: {
      texte:
        'Hypothèse pédagogique\u202f: préparer une bande démo courte axée sur le timing nerveux et la clarté des impacts avant de vérifier les modalités publiées sur le site du studio.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Hypothèse pédagogique KAMI.',
    },
    sourcesPubliques: [
      {
        url: 'https://www.bobbypills.com/',
        titre: 'Site officiel Bobbypills (page d’accueil)',
        editeur: 'Bobbypills',
        date: '2026-10-28',
        extraitFactuel: 'Adresse officielle du studio référencée dans le catalogue ; pas de détail pipeline extrait.',
      },
    ],
    exercicePedagogique: {
      titre: 'Exercice fictif\u202f: pose d’impact dynamique en temps court',
      duree: '30 min',
      objectif:
        'Accentuer l’élan d’un coup ou d’un saut en exagérant l’angle d’épaule et la traînée de mouvement.',
      etapes: [
        'Installer une anticipation tendue en diagonale nette.',
        'Dessiner la pose d’impact avec déformation assumée du geste.',
        'Compléter par une pose d’atterrissage lisible au premier coup d’œil.',
      ],
      outil: 'pose-cle',
    },
  },
  {
    id: 'l_incroyable_studio',
    nomCanonique: 'L’Incroyable Studio',
    aliasEntreprise: ['l incroyable studio', 'incroyable studio'],
    signatureArtistique:
      'Hypothèse pédagogique pour un studio de fabrication sérielle 2D cut-out et narration sensible.',
    pipeline: {
      texte:
        'Hypothèse pédagogique d’atelier\u202f: aucune source pipeline publique détaillée n’est rattachée ici\u202f; entraînement proposé autour de l’acting mesuré en cut-out.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Hypothèse pédagogique KAMI.',
    },
    recrutement: {
      texte:
        'Hypothèse pédagogique\u202f: mettre en valeur la justesse des regards et des micro-réactions dans un extrait d’acting continu.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Hypothèse pédagogique KAMI.',
    },
    sourcesPubliques: [
      {
        url: 'https://www.incroyablestudio.com/',
        titre: 'Site officiel L’Incroyable Studio',
        editeur: 'L’Incroyable Studio',
        date: '2026-10-28',
        extraitFactuel: 'Référence institutionnelle du studio dans le répertoire du site.',
      },
    ],
    exercicePedagogique: {
      titre: 'Exercice fictif\u202f: micro-acting et transition de regard',
      duree: '30 min',
      objectif:
        'Passer d’une attention calme à une surprise retenue en trois poses clés sur table lumineuse.',
      etapes: [
        'Cadrer la pose neutre et marquer le point d’accroche du regard.',
        'Tracer l’amorce subtile (haussement d’épaule et cillement).',
        'Rendre la pose de réaction finale sans rupture de volume.',
      ],
      outil: 'table',
    },
  },
  {
    id: 'loom_prod',
    nomCanonique: 'Loom Prod',
    aliasEntreprise: ['loom prod', 'loomprod'],
    signatureArtistique:
      'Hypothèse pédagogique orientée animation 2D pour scénographie et vidéo mapping.',
    pipeline: {
      texte:
        'Hypothèse pédagogique d’atelier\u202f: aucune fiche pipeline publique extraite ; exercice centré sur le rythme de boucle et la lisibilité de contraste.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Hypothèse pédagogique KAMI.',
    },
    recrutement: {
      texte:
        'Hypothèse pédagogique\u202f: valoriser les essais en boucle propre et la prise en compte des contraintes de cadrage architectural.',
      niveau: 'hypothese_pedagogique',
      attribution: 'Hypothèse pédagogique KAMI.',
    },
    sourcesPubliques: [
      {
        url: 'https://www.loomprod.com/',
        titre: 'Site officiel Loom Prod',
        editeur: 'Loom Prod',
        date: '2026-10-28',
        extraitFactuel: 'Référence publique du studio enregistrée dans la veille du projet.',
      },
    ],
    exercicePedagogique: {
      titre: 'Exercice fictif\u202f: boucle rythmée fort contraste',
      duree: '30 min',
      objectif:
        'Concevoir un cycle de 6 à 8 images en noir et couleurs nettes pour rester lisible en projection.',
      etapes: [
        'Tracer le gabarit de cadrage avec réserves noires franches.',
        'Animer l’émergence d’une forme continue entre image 1 et image 6.',
        'Vérifier l’absence d’à-coup au bouclage dans le lecteur.',
      ],
      outil: 'table',
    },
  },
];

/**
 * Associe une entreprise à un preset studio UNIQUEMENT par alias normalisé du champ `entreprise`.
 * Ne lit jamais les noms d'œuvres cités dans la description ou le titre d'offre.
 */
export function reconnaitreStudioParEntreprise(entreprise: string): StudioSourcePreset | null {
  const norm = normaliserNomStudio(entreprise);
  if (!norm) return null;
  const mots = ` ${norm} `;
  for (const preset of STUDIOS_SOURCES) {
    for (const alias of preset.aliasEntreprise) {
      const aliasNorm = normaliserNomStudio(alias);
      if (!aliasNorm) continue;
      if (norm === aliasNorm || mots.includes(` ${aliasNorm} `)) {
        return preset;
      }
    }
  }
  return null;
}
