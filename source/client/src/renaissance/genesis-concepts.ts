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
};

export const grandsLivres: GrandLivre[] = [
  {
    id: 'site-3d',
    titre: 'Comment marche la 3D · Faire mon site 3D',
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
];

export function livresSources(concept: GrandLivre, catalogue: readonly MiniLivreSource[], limite = 8) {
  return catalogue
    .map((livre) => {
      const titre = livre.titre.toLocaleLowerCase('fr');
      const mots = livre.mots.toLocaleLowerCase('fr');
      const resume = livre.resume.toLocaleLowerCase('fr');
      let score = livre.categorie === 'Skills curatés' ? 8 : 0;
      for (const mot of concept.motsCles) {
        if (titre.includes(mot)) score += 5;
        if (mots.includes(mot)) score += 4;
        if (resume.includes(mot)) score += 1;
      }
      return { livre, score };
    })
    .filter((x) => x.score > 2)
    .sort((a, b) => b.score - a.score || a.livre.titre.localeCompare(b.livre.titre, 'fr'))
    .slice(0, limite)
    .map((x) => x.livre);
}
