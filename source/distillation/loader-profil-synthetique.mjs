/**
 * Hook ESM Node.js (utilisé via `register-profil-synthetique.mjs` sous `tsx`) :
 * intercepte l'import `@profil/joanna_profil.yaml` effectué par `shared/profil-joanna.ts`
 * pour injecter un profil 100 % synthétique SANS jamais lire `profil/joanna_profil.yaml`
 * et sans dépendre du plugin Vite/Vitest.
 */

const VIRTUAL_ID = 'kami-distill://profil-synthetique.yaml';

const PROFIL_SYNTHETIQUE_JSON = {
  identite: {
    prenom_nom: 'Camille Atelier',
    surnom_site: 'Camille',
    titre_cv: 'Animatrice 2D cut-out, layout posing et vidéo mapping (profil synthétique)',
    ville: 'Lyon',
    email_contact: 'camille.atelier@example.invalid',
    linkedin: 'https://example.invalid/in/camille-atelier',
    portfolio: 'https://example.invalid/portfolio',
    disponibilite: 'Disponible',
    modalites: 'CDDU, CDD, CDI ou freelance, télétravail ou sur site',
  },
  specialites: {
    cut_out_2d: {
      libelle: 'Animation 2D cut-out',
      niveau: 'confirmé',
      mois_experience_estimes: 24,
      competences: [
        'Animation 2D cut-out',
        'Acting personnage',
        'Lip-sync',
        'Body mechanics',
        'Respect du modèle',
        'Rigging 2D',
      ],
      logiciels: ['Toon Boom Harmony', 'TVPaint', 'Adobe Animate', 'Blender'],
      productions: [
        { titre: 'Les Nuages de Papier', studio: 'Studio Parchemin (fictif)', ville: 'Angoulême', periode: '2025' },
        { titre: 'L’Horloge d’Encre', studio: 'Atelier Plume (fictif)', ville: 'Lyon', periode: '2024' },
      ],
    },
    layout_posing: {
      libelle: 'Layout posing',
      niveau: 'confirmé',
      mois_experience_estimes: 12,
      competences: ['Character layout', 'Key posing', 'Mise en scène', 'Caméra 2D', 'Storyboard'],
      logiciels: ['Toon Boom Harmony', 'Storyboard Pro', 'Photoshop'],
      productions: [
        { titre: 'Les Lanternes du Port', studio: 'Studio Cadre Clair (fictif)', ville: 'Nantes', periode: '2025' },
      ],
    },
    video_mapping: {
      libelle: 'Vidéo mapping',
      niveau: 'intermédiaire',
      mois_experience_estimes: 8,
      competences: ['Vidéo mapping', 'Projection scénique', 'Motion design 2D', 'Synchronisation rythme'],
      logiciels: ['MadMapper', 'Resolume', 'After Effects'],
      productions: [
        { titre: 'Fête des Lanternes', studio: 'Collectif Lumière (fictif)', ville: 'Lyon', periode: '2024' },
      ],
    },
  },
  logiciels_generaux: ['Toon Boom Harmony', 'Photoshop', 'After Effects', 'TVPaint', 'Blender', 'MadMapper'],
  formations: ['École d’animation synthétique (fictif)'],
  langues: [
    { langue: 'Français', niveau: 'natif' },
    { langue: 'Anglais', niveau: 'professionnel' },
  ],
  preferences: {
    pays: ['FR', 'BE', 'CH', 'CA', 'IE', 'GB'],
    villes_prioritaires: ['Lyon', 'Angoulême', 'Paris', 'Nantes', 'Annecy'],
    mobilite: 'France, Europe et télétravail international',
    teletravail: 'télétravail complet, hybride ou sur site',
    contrats: ['CDDU', 'CDD', 'CDI', 'Freelance'],
    exclure_mots: ['stage non rémunéré'],
  },
  score: {
    poids: {
      specialite: 40,
      logiciels: 25,
      lieu: 15,
      contrat_niveau: 10,
      langues: 10,
    },
    seuil_pose_cle: 70,
    age_max_offre_jours: 45,
  },
};

export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@profil/joanna_profil.yaml' || specifier.endsWith('/joanna_profil.yaml')) {
    return {
      url: VIRTUAL_ID,
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === VIRTUAL_ID) {
    return {
      format: 'module',
      source: `export default ${JSON.stringify(PROFIL_SYNTHETIQUE_JSON)};\n`,
      shortCircuit: true,
    };
  }
  return nextLoad(url, context);
}
