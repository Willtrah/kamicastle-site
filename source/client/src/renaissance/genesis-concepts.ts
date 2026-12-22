export type MiniLivreSource = {
  id: string;
  titre: string;
  resume: string;
  source: string;
  usage: string;
  statut: string;
  categorie: string;
  mots: string;
};

export type GrandLivre = {
  id: string;
  titre: string;
  accroche: string;
  chapitres: { titre: string; texte: string }[];
  retenir: string;
  motsCles: string[];
  references?: string[];
};

export const grandsLivres: GrandLivre[] = [
  {
    id: 'site-3d',
    titre: 'Comment marche la 3D ?',
    accroche: 'Une scène 3D, c’est un petit théâtre : un décor, une caméra, des lumières et des acteurs qui bougent sans faire tomber le téléphone.',
    chapitres: [
      { titre: 'Le théâtre', texte: 'On construit d’abord le monde avec des formes simples : sphères pour les planètes, boîtes pour les maisons, anneaux pour les boosts. Plus les formes sont légères et regroupées, plus la visite reste fluide.' },
      { titre: 'La caméra', texte: 'La caméra suit Joanna comme une amie discrète. Elle zoome, tourne et monte avec elle, mais elle ne doit jamais lui voler la vedette ni donner le tournis.' },
      { titre: 'Le toucher', texte: 'Toucher le nuage ou un bâtiment répond tout de suite. Près d’une planète, rien ne se déclenche au contact : le bouton Interagir laisse Joanna décider quand ouvrir le chat.' },
      { titre: 'La magie légère', texte: 'La vraie magie n’est pas d’ajouter toujours plus d’effets. C’est de choisir une belle lumière, une palette courte, des ombres simples et de mettre la scène en pause quand personne ne la regarde.' },
    ],
    retenir: 'Un bon site 3D se visite d’abord avec le doigt, ensuite avec les yeux.',
    motsCles: ['three', '3d', 'webgl', 'shader', 'blender', 'canvas', 'vanta'],
  },
  {
    id: 'personnage-2d',
    titre: 'Donner vie à un personnage 2D',
    accroche: 'Un personnage commence par une pose claire, puis chaque articulation apprend à raconter un petit bout d’histoire.',
    chapitres: [
      { titre: 'La pose', texte: 'Avant de bouger, le personnage doit déjà dire quelque chose : fatigué, joyeux, prêt à courir. La silhouette est la première phrase.' },
      { titre: 'Les articulations', texte: 'En cut-out, les morceaux du corps sont reliés comme une marionnette. Bien placés, ils permettent de marcher, sauter et danser sans tout redessiner.' },
      { titre: 'Le rythme', texte: 'Une animation vivante respire : anticipation, action, petit rebond. Même deux images bien rythmées peuvent avoir plus d’âme qu’un long mouvement mou.' },
    ],
    retenir: 'La vie vient de la pose, du rythme et des petits détails qu’on remarque sans les voir.',
    motsCles: ['rigging', 'animation', 'cut-out', 'layout', 'posing', 'pantin', '2d'],
  },
  {
    id: 'images-videos-ia',
    titre: 'Fabriquer des images et des vidéos avec l’IA',
    accroche: 'L’IA est un atelier rapide, pas une baguette magique : plus l’idée est claire, plus le résultat a une chance de ressembler au rêve.',
    chapitres: [
      { titre: 'Décrire la scène', texte: 'Qui est là, où, avec quelle lumière, quelle émotion ? Une bonne description donne à la machine une scène à jouer plutôt qu’un brouillard à deviner.' },
      { titre: 'Garder le personnage', texte: 'Pour une vidéo, le plus dur est la continuité : même visage, même tenue, même monde. Les références visuelles servent de mémoire à l’atelier.' },
      { titre: 'Choisir et retoucher', texte: 'Le travail d’artiste continue après la génération : choisir la bonne prise, couper, corriger le son, refuser ce qui sonne faux.' },
    ],
    retenir: 'Générer est facile. Diriger, choisir et finir, c’est le métier.',
    motsCles: ['video', 'image', 'generative', 'kling', 'media', 'prompt'],
  },
  {
    id: 'site-qui-se-touche',
    titre: 'Construire un site qui se touche',
    accroche: 'Un site vivant ne se lit pas seulement : il s’explore, il répond, il donne envie de pousser la prochaine porte.',
    chapitres: [
      { titre: 'La première minute', texte: 'On doit comprendre vite où l’on est et quoi toucher. Une invitation claire vaut mieux qu’un long mode d’emploi.' },
      { titre: 'Les portes', texte: 'Chaque bouton, bâtiment ou planète est une promesse. Derrière, il faut une vraie pièce : une offre, un livre, une conversation, un secret.' },
      { titre: 'Le téléphone d’abord', texte: 'Sur petit écran, les gestes doivent être simples, les textes lisibles et les animations légères. Le beau qui rame n’est plus beau très longtemps.' },
    ],
    retenir: 'Immersion = clarté + réponse immédiate + envie d’explorer encore.',
    motsCles: ['interface', 'ui', 'react', 'css', 'site', 'landing', 'figma', 'motion'],
  },
  {
    id: 'agents',
    titre: 'Des agents qui travaillent pour toi',
    accroche: 'Un agent, c’est un assistant à qui l’on confie une mission précise, des outils et des limites claires.',
    chapitres: [
      { titre: 'La mission', texte: 'Chercher des offres, comparer, ranger, préparer un résumé : une mission nette donne un travail vérifiable.' },
      { titre: 'Les outils', texte: 'Les skills sont les outils de l’agent : lire une page, utiliser un catalogue, écrire un fichier, appeler un service. Sans outil, il ne fait que parler.' },
      { titre: 'Le contrôle', texte: 'L’humain garde les décisions importantes. L’agent propose, montre ses preuves, et s’arrête avant l’irréversible.' },
    ],
    retenir: 'Un bon agent travaille beaucoup, mais ne décide jamais à la place de Joanna.',
    motsCles: ['agent', 'skill', 'mcp', 'automation', 'github', 'browser'],
  },
  {
    id: 'parler-ia',
    titre: 'Parler aux intelligences',
    accroche: 'Une intelligence répond mieux quand on lui donne le contexte, le but et la forme attendue, comme à un collègue qui vient d’arriver.',
    chapitres: [
      { titre: 'Le contexte', texte: 'Qui parle, pour qui, avec quelles règles ? Sans contexte, la machine remplit les blancs avec des idées moyennes.' },
      { titre: 'La demande', texte: 'Un bon prompt dit quoi faire, quoi éviter et comment montrer le résultat. Il peut aussi demander de distinguer ce qui est sûr de ce qui est deviné.' },
      { titre: 'La vérification', texte: 'On relit, on teste, on demande les preuves. La confiance se construit sur des résultats qu’on peut contrôler.' },
    ],
    retenir: 'Bien parler à une IA, c’est déjà commencer à bien penser le problème.',
    motsCles: ['prompt', 'claude', 'ia', 'llm', 'skill', 'agent'],
  },

  {
    "id": "carte",
    "references": ["DfkPjneo5l7", "DgnswLHi5uD", "DgwObJWzTRB", "DgTKtHLtlta", "DVMFIR4iFgl", "DUId2g0D0T4"],
    "titre": "La naissance de la Chambre d’Émeraude",
    "accroche": "Comment faire tenir plusieurs pays sur un téléphone ?",
    "chapitres": [
      {
        "titre": "Le croquis",
        "texte": "Tout a commencé par un problème de place. Avec les tours, les rues et les arbres sur la même petite île, on ne voyait plus rien. On a donc imaginé un deuxième monde sous les nuages."
      },
      {
        "titre": "Le voyage",
        "texte": "Depuis l’île, suis une avenue du regard. Décolle en Z et franchis la rive. Sous les nuages, les studios se regroupent par pays."
      },
      {
        "titre": "Quatre lumières",
        "texte": "Garde la même caméra et regarde le sol. La pierre verte se teinte de rose. Les pétales tombent. Les arbres apparaissent. La rue est restée à sa place et pourtant tu as changé de saison."
      },
      {
        "titre": "Les coulisses",
        "texte": "De loin, une silhouette suffit. De près, l’enseigne révèle le studio et le score. La caméra choisit le niveau de détail."
      },
      {"titre": "Où lire ?", "texte": "Le château sert de repère. Franchis sa porte pour entrer dans la bibliothèque. Dehors, chaque quartier regroupe les annonces d’un pays."}
    ],
    "retenir": "Un horizon donne envie de partir. Une enseigne donne une raison de s’arrêter.",
    "motsCles": [
      "district",
      "ville",
      "carte",
      "map",
      "terrain"
    ]
  },
  {
    "id": "pouvoirs",
    "references": ["DaoOIEHNvKu", "DhDGJYizF3c", "De8b2CcJatN", "DYinUMxhls8", "DUU-qOMjQ4l"],
    "titre": "Pouvoirs Z",
    "accroche": "À quoi reconnais-tu une accélération avant de voir le compteur ?",
    "chapitres": [
      {
        "titre": "Le départ",
        "texte": "Pose une étoile au loin et une arche tout près. Sur une même image, seule l’arche défile vite."
      },
      {
        "titre": "La traversée",
        "texte": "Ouvre légèrement le champ de vision pendant la poussée. Le centre reste lisible et la vitesse se lit sur les bords."
      },
      {
        "titre": "Le retour",
        "texte": "Relâche la tension après le choc. Une respiration avant la reprise rend sa force au prochain départ."
      },
      {"titre": "À dos de planète", "texte": "Sur la tête de Kami, suis le signal des éclats. Sur celle de Dark Kami, essaie une poussée de nuit. Observe le même trajet depuis les deux hauteurs."}
    ],
    "retenir": "Essaie le même trajet avec puis sans boost.",
    "motsCles": [
      "vol",
      "boost",
      "vitesse",
      "énergie",
      "aura"
    ]
  },
  {
    "id": "asphalte",
    "references": ["DgHjqmClwbO", "DgVo0hFvpwI", "DgK9pgeh5lB", "DfkPjneo5l7"],
    "titre": "Voiture et Routes",
    "accroche": "Une route raconte déjà le virage qui vient.",
    "chapitres": [
      {
        "titre": "Le regard",
        "texte": "Pose les marquages vers le point de fuite et garde l’intérieur du virage dégagé."
      },
      {
        "titre": "Les pneus",
        "texte": "Démarre lentement, braque en roulant, freine puis recule. La direction dépend de la vitesse et de son signe."
      },
      {
        "titre": "Le saut",
        "texte": "En voiture, choisis les pouvoirs Z. Traverse la rive avec ta voiture et atterris près des studios pour reprendre le volant."
      },
      {"titre": "À l’arrêt", "texte": "Devant le studio, freine puis choisis « Interagir ». Tu peux lire l’offre, la refermer et reprendre ta route."}
    ],
    "retenir": "Pour lire une trajectoire, observe la ligne au sol plutôt que le capot.",
    "motsCles": [
      "voiture",
      "route",
      "véhicule",
      "vitesse"
    ]
  },
  {
    "id": "halo",
    "references": ["DhCvCRzMWuJ", "DguQx6eAYWK", "Dc4jtAXPFq0", "DZ5Gw-DNrck", "DgkhYKSBHCm", "De8b2CcJatN"],
    "titre": "Aura et Effets",
    "accroche": "Que reste-t-il d’un impact si tu retires toutes les étincelles ?",
    "chapitres": [
      {
        "titre": "Avant",
        "texte": "Contracte le halo. Une petite attente guide l’œil vers la cible."
      },
      {
        "titre": "Contact",
        "texte": "Une pause de quelques images sépare la poussée de la fracture. Une onde très courte suffit."
      },
      {
        "titre": "Après",
        "texte": "Les débris retombent, le cristal flotte encore. Sa trajectoire te montre ce que tu peux récupérer."
      },
      {"titre": "Une seule étincelle", "texte": "Dessine trois croquis. Dans le premier, une lueur se rassemble. Dans le second, elle éclate. Dans le dernier, un seul fragment retombe."}
    ],
    "retenir": "Les trois temps du geste comptent davantage que le nombre de particules.",
    "motsCles": [
      "aura",
      "impact",
      "particules",
      "effets",
      "destruction"
    ]
  },
  {
    "id": "poche",
    "references": ["DesFKlMO0l6", "Dg5YZC8IuA6", "DhH1dlaxTqQ", "DgQUveIsDeu", "DXugwanDTpO"],
    "titre": "Performance téléphone",
    "accroche": "Un dessin très fin peut saccader. Par quoi commencer ?",
    "chapitres": [
      {
        "titre": "Mesure",
        "texte": "Refais trois fois le même trajet en tournant la caméra. Cherche les à-coups, même quand la moyenne semble bonne."
      },
      {
        "titre": "Simplifie",
        "texte": "Dessine une fenêtre puis répète sa géométrie à plusieurs endroits. La carte graphique reçoit un lot au lieu de dizaines de commandes."
      },
      {
        "titre": "Priorité",
        "texte": "Garde les textes nets et l’avatar lisible. Réduis d’abord les détails éloignés et interromps la scène quand elle est cachée."
      },
      {"titre": "Le même trajet", "texte": "Ouvre un livre, tourne une page et repose-le. Si le retour déplace le personnage, même un écran très rapide peut te désorienter."}
    ],
    "retenir": "Le bon réglage se juge en mouvement, sur le téléphone.",
    "motsCles": [
      "mobile",
      "téléphone",
      "optimisation",
      "performance",
      "léger"
    ]
  }

];

export function livresSources(concept: GrandLivre, catalogue: readonly MiniLivreSource[], limite = 8) {
  return catalogue
    .map((livre) => {
      const titre = livre.titre.toLocaleLowerCase('fr');
      const mots = livre.mots.toLocaleLowerCase('fr');
      const resume = livre.resume.toLocaleLowerCase('fr');
      const rang = concept.references?.indexOf(livre.id) ?? -1;
      if (rang >= 0) return { livre, score: 1000 - rang };
      let score = 0;
      for (const mot of concept.motsCles) {
        if (titre.includes(mot)) score += 5;
        if (mots.includes(mot)) score += 4;
        if (resume.includes(mot)) score += 1;
      }
      if(score>0 && livre.categorie==='Skills curatés')score+=8;
      return { livre, score };
    })
    .filter((x) => x.score > 2)
    .sort((a, b) => b.score - a.score || a.livre.titre.localeCompare(b.livre.titre, 'fr'))
    .slice(0, limite)
    .map((x) => x.livre);
}
