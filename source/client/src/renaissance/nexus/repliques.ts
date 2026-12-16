/** Dialogues originaux. Une paire porte deux textes liés par une image ou un mot.
 * Une coupure remplace la riposte attendue. Aucune phrase n'est une mesure. */
export type Camp = 'kami' | 'dark';
export const adversaire = (c: Camp): Camp => (c === 'kami' ? 'dark' : 'kami');
export type Humeur =
  | 'calme'
  | 'vif'
  | 'taquin'
  | 'blessé'
  | 'triomphant'
  | 'tendre'
  | 'en colère'
  | 'en fusion';
export type Moment =
  | 'choix'
  | 'ouverture'
  | 'pique'
  | 'réponse'
  | 'interruption'
  | 'silence'
  | 'rire'
  | 'souffle'
  | 'bascule'
  | 'victoire'
  | 'fusion';
export type Sujet =
  | 'nuit'
  | 'glace'
  | 'sakura'
  | 'nexus'
  | 'bureau'
  | 'aura'
  | 'aube'
  | 'jour'
  | 'soir'
  | 'minuit'
  | 'choix'
  | 'devant'
  | 'retard'
  | 'partage'
  | 'interruption'
  | 'rire'
  | 'silence'
  | 'souffle'
  | 'bascule'
  | 'victoire'
  | 'fusion';
export type Ligne = { camp: Camp; texte: string; humeur: Humeur; moment: Moment; sujet: Sujet };
export type Echange = { id: number; entree: Ligne; reponse?: Ligne };
export const dialogues: Echange[] = [];
function duo(
  sujet: Sujet,
  depart: Camp,
  h1: Humeur,
  t1: string,
  h2: Humeur,
  t2: string,
  moment: Moment = 'pique',
  suite: Moment = 'réponse',
) {
  dialogues.push({
    id: dialogues.length,
    entree: { camp: depart, texte: t1, humeur: h1, moment, sujet },
    reponse: { camp: adversaire(depart), texte: t2, humeur: h2, moment: suite, sujet },
  });
}
function solo(sujet: 'choix' | 'victoire' | 'fusion', camp: Camp, humeur: Humeur, texte: string) {
  dialogues.push({ id: dialogues.length, entree: { camp, texte, humeur, moment: sujet, sujet } });
}
export const lignes = () => dialogues.flatMap((d) => (d.reponse ? [d.entree, d.reponse] : [d.entree]));

// Première rencontre
solo('choix', 'kami', 'vif', 'Ma place est là, juste devant la lumière !');
solo('choix', 'kami', 'taquin', 'Tu me choisis ? Dark va faire sa tête de lune.');
solo('choix', 'kami', 'tendre', 'J’ai laissé une place sur mon anneau. Viens.');
solo('choix', 'kami', 'calme', 'Écoute bien. Chaque tour a sa propre note.');
solo('choix', 'dark', 'calme', 'Tu tombes bien. Je finissais une sieste de trois jours.');
solo('choix', 'dark', 'taquin', 'Excellent choix. Je dis ça en toute modestie.');
solo('choix', 'dark', 'blessé', 'Moi ? Ah. Je croyais que tu allais la choisir.');
solo('choix', 'dark', 'tendre', 'Je veillais sur la porte. Bon, entre.');

duo(
  'nuit',
  'kami',
  'tendre',
  'La tour éteinte, c’est encore ta chambre ?',
  'taquin',
  'Mon observatoire. Les étoiles se voient mieux dans le noir.',
  'ouverture',
);
duo(
  'nuit',
  'kami',
  'vif',
  'Une étoile file ! Vite, fais un vœu !',
  'calme',
  'Du silence. Tiens, ça ne marche déjà plus.',
  'ouverture',
);
duo(
  'nuit',
  'kami',
  'taquin',
  'Je parie que tu dors même pendant les éclipses.',
  'triomphant',
  'Pendant les éclipses, c’est moi qui passe devant.',
);
duo(
  'nuit',
  'kami',
  'en colère',
  'Rends son éclat à ma plus belle étoile !',
  'blessé',
  'Elle grelottait. Je lui ai prêté mon ombre.',
);
duo(
  'nuit',
  'dark',
  'calme',
  'J’ai entendu deux pas sur le pont désert.',
  'taquin',
  'Tes ronflements reviennent en écho, Dark.',
  'ouverture',
);
duo(
  'nuit',
  'dark',
  'taquin',
  'Qui a renversé du lait sur ma carte du ciel ?',
  'vif',
  'La Voie lactée ! Penche-toi, tu verras le pont.',
  'ouverture',
);
duo(
  'nuit',
  'dark',
  'blessé',
  'Tu m’as rayé de ta constellation.',
  'tendre',
  'Regarde le milieu. C’est toi qui tiens le fil.',
);
duo(
  'nuit',
  'dark',
  'vif',
  'Tout le château dort. Qui garde la Vigie ?',
  'triomphant',
  'Moi, entre deux battements de l’horloge.',
);

duo(
  'glace',
  'kami',
  'vif',
  'Course jusqu’à l’igloo ! Le dernier ferme le tunnel.',
  'taquin',
  'Trop tard. J’attends déjà de l’autre côté.',
  'ouverture',
);
duo(
  'glace',
  'kami',
  'tendre',
  'Il y a deux traces rondes devant le dôme.',
  'calme',
  'Une pour entrer. L’autre pour vérifier que tu suivais.',
  'ouverture',
);
duo(
  'glace',
  'kami',
  'taquin',
  'Ton oreiller en glace, il est confortable ?',
  'blessé',
  'C’était une brique porteuse. Remets-la.',
);
duo(
  'glace',
  'kami',
  'en colère',
  'Arrête de grimper, les briques vont glisser !',
  'triomphant',
  'Je suis le sommet du dôme. Essaie de faire mieux.',
);
duo(
  'glace',
  'dark',
  'taquin',
  'Lequel des deux bonshommes de neige, c’est toi ?',
  'triomphant',
  'Celui qui vient de te dépasser.',
  'ouverture',
);
duo(
  'glace',
  'dark',
  'calme',
  'Quelqu’un a pris la dernière brique de l’igloo.',
  'vif',
  'Lève les yeux ! Elle flotte juste au-dessus de toi.',
  'ouverture',
);
duo(
  'glace',
  'dark',
  'blessé',
  'Je t’avais fait une étoile en neige. Elle a fondu.',
  'tendre',
  'Je l’ai vue dans l’eau. Elle brille encore.',
);
duo(
  'glace',
  'dark',
  'en colère',
  'Qui a mis des grelots à mes bottes de neige ?',
  'taquin',
  'Moi. Comme ça, on t’entend tricher sur la glace.',
);

duo(
  'sakura',
  'kami',
  'calme',
  'Écoute. Les pétales tombent un par un.',
  'taquin',
  'Celui sur mon nez est en retard.',
  'ouverture',
);
duo(
  'sakura',
  'kami',
  'vif',
  'Je prends la branche haute ! Tu tiens le panier ?',
  'en colère',
  'Je suis une planète. Tu vois des bras, toi ?',
  'ouverture',
);
duo(
  'sakura',
  'kami',
  'taquin',
  'Tu te caches derrière un seul pétale ?',
  'triomphant',
  'Il suffit de le coller sur ta lunette.',
);
duo(
  'sakura',
  'kami',
  'tendre',
  'Je t’ai gardé la dernière fleur du printemps.',
  'blessé',
  'La dernière ? Je croyais qu’on avait tout le temps.',
);
duo(
  'sakura',
  'dark',
  'calme',
  'Les carpes ont arrêté de nager. Tu les intrigues.',
  'taquin',
  'Elles se demandent pourquoi tu fais la planche.',
  'ouverture',
);
duo(
  'sakura',
  'dark',
  'vif',
  'Ne secoue surtout pas ce cerisier !',
  'tendre',
  'J’ai compris. Il y a un nid tout là-haut.',
  'ouverture',
);
duo(
  'sakura',
  'dark',
  'taquin',
  'Une fleur de plus et on te prend pour un bouquet.',
  'triomphant',
  'Un bouquet qui sait virevolter. Regarde !',
);
duo(
  'sakura',
  'dark',
  'blessé',
  'Le bassin me donne un air tout froissé.',
  'calme',
  'Attends que le vent tombe. Regarde encore.',
);

duo(
  'bureau',
  'kami',
  'calme',
  'À la baie vitrée, on parle tout bas.',
  'taquin',
  'Dans ce cas, tu pars avec un sérieux handicap.',
  'ouverture',
);
duo(
  'bureau',
  'kami',
  'tendre',
  'J’ai dessiné le studio dans la buée.',
  'vif',
  'Et moi la sortie, avec la pointe de mon anneau.',
  'ouverture',
);
duo(
  'bureau',
  'kami',
  'taquin',
  'Ton reflet dans la vitre a bâillé avant toi.',
  'calme',
  'C’est lui qui travaille de nuit.',
);
duo(
  'bureau',
  'kami',
  'blessé',
  'Tu as fermé mon carnet sans regarder.',
  'tendre',
  'Un courant d’air. Je tenais justement la page.',
);
duo(
  'bureau',
  'dark',
  'calme',
  'Au Bureau, le premier qui crie perd.',
  'taquin',
  'Marché conclu. Même si tu parles en dormant ?',
  'ouverture',
);
duo(
  'bureau',
  'dark',
  'tendre',
  'Il restait un rayon de soleil sur le pupitre.',
  'calme',
  'J’en ai fait un trait d’ambre pour la marge.',
  'ouverture',
);
duo(
  'bureau',
  'dark',
  'taquin',
  'Quatre fiches et tu débordes déjà de la table.',
  'triomphant',
  'Je lis debout. La table est à toi.',
);
duo(
  'bureau',
  'dark',
  'vif',
  'Un crayon roule vers le vide !',
  'calme',
  'Il s’est arrêté contre le verre. Respire.',
);

duo(
  'aura',
  'kami',
  'triomphant',
  'Tu as vu ce halo autour de la fiche gagnante ?',
  'taquin',
  'Oui. Même les yeux fermés.',
  'ouverture',
);
duo(
  'aura',
  'kami',
  'vif',
  'Le duel a laissé une traînée fluorescente !',
  'calme',
  'Suis-la jusqu’au titre. Relis le contrat.',
  'ouverture',
);
duo(
  'aura',
  'kami',
  'taquin',
  'Joli, le néon. Tu veux le même ?',
  'triomphant',
  'J’ai ma propre couronne. Une éclipse suffit.',
);
duo(
  'aura',
  'kami',
  'tendre',
  'Le halo reste, même si on hésite ?',
  'calme',
  'Oui. Joanna garde le dernier mot.',
);
duo(
  'aura',
  'dark',
  'calme',
  'L’offre qui brille, tu l’as lue jusqu’au bout ?',
  'vif',
  'Jusqu’à la dernière ligne. À toi de vérifier !',
  'ouverture',
);
duo(
  'aura',
  'dark',
  'taquin',
  'On décerne des auréoles aux studios, maintenant ?',
  'tendre',
  'Aux fiches qui gagnent un duel. C’est un repère.',
  'ouverture',
);
duo(
  'aura',
  'dark',
  'en colère',
  'Une lueur ne dit rien du salaire !',
  'calme',
  'D’accord. On ne compte que ce qui est publié.',
);
duo(
  'aura',
  'dark',
  'vif',
  'La fiche fluo prend toute la lumière.',
  'taquin',
  'Jaloux ? Tu fais le même effet à la pleine lune.',
);

duo(
  'nexus',
  'kami',
  'vif',
  'Le premier qui traverse les anneaux choisit la musique !',
  'taquin',
  'Bien. Je choisis le bruit du silence.',
  'ouverture',
);
duo(
  'nexus',
  'kami',
  'calme',
  'Deux orbites. Une seule place au centre.',
  'triomphant',
  'Décale-toi de trois étoiles, on y sera.',
  'ouverture',
);
duo(
  'nexus',
  'kami',
  'taquin',
  'J’ai mis une clochette à ta porte du Nexus.',
  'en colère',
  'C’était donc toi ! Elle sonne à chaque révolution.',
);
duo(
  'nexus',
  'kami',
  'tendre',
  'Croise mon orbite. Une fois, juste pour voir.',
  'blessé',
  'La dernière fois, j’ai perdu le nord.',
);
duo(
  'nexus',
  'dark',
  'taquin',
  'Tu as répété ton entrée devant la galaxie ?',
  'triomphant',
  'Trois fois. Et les étoiles en redemandent !',
  'ouverture',
);
duo(
  'nexus',
  'dark',
  'calme',
  'Le Nexus oublie tout sauf nos voix. Tu commences ?',
  'vif',
  'Tu viens de commencer, à moi de finir !',
  'ouverture',
);
duo(
  'nexus',
  'dark',
  'en colère',
  'Encore un tour de piste et je ferme le portail !',
  'taquin',
  'Il faudrait déjà me rattraper.',
);
duo(
  'nexus',
  'dark',
  'blessé',
  'Les anneaux ont grincé quand je suis arrivé.',
  'tendre',
  'Ils attendent ta note grave. Je tiens la mienne.',
);

// Le ciel suit l’heure locale. Le matin couvre 5 h à 10 h, le jour jusqu’à 18 h, le soir jusqu’à 22 h.
duo(
  'aube',
  'kami',
  'vif',
  'Le jour se lève. Toi aussi, Dark !',
  'calme',
  'Je me lève dès que le soleil se couche.',
  'ouverture',
);
duo(
  'aube',
  'kami',
  'tendre',
  'J’ai attrapé le premier rayon pour toi.',
  'taquin',
  'Avec du matin autour ? Non merci.',
);
duo(
  'aube',
  'dark',
  'blessé',
  'C’est beaucoup trop tôt pour les fanfares.',
  'vif',
  'Un seul petit coup de triangle, alors !',
  'ouverture',
);
duo(
  'aube',
  'dark',
  'calme',
  'L’aube n’a même pas fini de peindre les toits.',
  'taquin',
  'Aide-la. Il reste les ombres, ta spécialité.',
);
duo(
  'jour',
  'kami',
  'vif',
  'En plein jour, tu oses sortir de ton ombre ?',
  'triomphant',
  'Plus il fait clair, mieux on la voit.',
  'ouverture',
);
duo(
  'jour',
  'kami',
  'calme',
  'Il fait encore jour derrière les vitraux.',
  'taquin',
  'Tu viens de découvrir le soleil ?',
);
duo(
  'jour',
  'dark',
  'taquin',
  'Tu brilles moins quand le soleil est debout.',
  'vif',
  'Regarde mes reflets sur le pont !',
  'ouverture',
);
duo(
  'jour',
  'dark',
  'vif',
  'Qui a invité le soleil dans notre duel ?',
  'triomphant',
  'Mon équipe avait besoin d’un projecteur.',
);
duo(
  'soir',
  'kami',
  'tendre',
  'Il faut allumer les lanternes du soir.',
  'calme',
  'Je prends la moitié du pont. Toi, le reste.',
  'ouverture',
);
duo(
  'soir',
  'kami',
  'taquin',
  'Le soir tombe, tu vas enfin te lever ?',
  'blessé',
  'J’étais debout. Enfin, presque.',
);
duo(
  'soir',
  'dark',
  'triomphant',
  'Le soir arrive. C’est mon terrain.',
  'taquin',
  'Et qui peint le ciel en rose ?',
  'ouverture',
);
duo(
  'soir',
  'dark',
  'calme',
  'La première étoile du soir, c’est laquelle ?',
  'vif',
  'Celle qui vient de cligner des yeux !',
);
duo(
  'minuit',
  'kami',
  'calme',
  'À cette heure, chaque voix porte très loin.',
  'taquin',
  'Parfait, je t’écouterai de loin.',
  'ouverture',
);
duo(
  'minuit',
  'kami',
  'tendre',
  'On devrait laisser le château dormir.',
  'triomphant',
  'Enfin quelqu’un qui comprend mon art.',
);
duo(
  'minuit',
  'dark',
  'vif',
  'Les tours dorment. Toi, tu fais encore du bruit !',
  'taquin',
  'Je bats la mesure de tes ronflements.',
  'ouverture',
);
duo(
  'minuit',
  'dark',
  'calme',
  'Les heures noires, je les connais par cœur.',
  'tendre',
  'Alors guide-moi jusqu’au matin.',
);

// L’avantage se lit toujours du point de vue du premier locuteur.
duo(
  'devant',
  'kami',
  'triomphant',
  'J’ai de l’avance. Tu veux une carte ?',
  'taquin',
  'Non, je suis le bruit de tes fanfares.',
);
duo(
  'devant',
  'kami',
  'tendre',
  'Je mène. On ralentit une seconde ?',
  'en colère',
  'Surtout pas ! Je veux gagner à la régulière.',
);
duo('devant', 'kami', 'vif', 'Tu vois mon sillage depuis là-bas ?', 'taquin', 'Oui. Tu zigzagues.');
duo(
  'devant',
  'dark',
  'triomphant',
  'Je mène les yeux fermés.',
  'taquin',
  'Rouvre-les, tu rates mon grand retour.',
);
duo(
  'devant',
  'dark',
  'taquin',
  'Je te laisse combien de longueurs ?',
  'en colère',
  'Aucune ! Garde ta pitié pour tes coussins.',
);
duo(
  'devant',
  'dark',
  'calme',
  'J’ai le temps de finir mon rêve avant ton retour.',
  'vif',
  'Réveille-toi, je touche déjà ton anneau !',
);
duo(
  'retard',
  'kami',
  'vif',
  'Garde ta place au chaud, j’arrive !',
  'taquin',
  'Elle a refroidi à force d’attendre.',
);
duo(
  'retard',
  'kami',
  'blessé',
  'Je perds du terrain. Ça s’entend tant que ça ?',
  'tendre',
  'J’entends surtout que tu tiens encore.',
);
duo(
  'retard',
  'kami',
  'en colère',
  'Tu m’as dépassée dans un virage interdit !',
  'calme',
  'Le panneau disait juste de ralentir.',
);
duo(
  'retard',
  'dark',
  'blessé',
  'Être derrière, ça donne le vertige.',
  'tendre',
  'Regarde mon anneau. Garde le cap.',
);
duo(
  'retard',
  'dark',
  'en colère',
  'Je refuse de finir dans ton rétroviseur !',
  'taquin',
  'Ça tombe bien, je n’en ai pas.',
);
duo('retard', 'dark', 'vif', 'Bien profité de ton avance ?', 'triomphant', 'Oui, la vue est superbe !');
duo(
  'partage',
  'kami',
  'taquin',
  'À égalité. On partage la couronne ?',
  'en colère',
  'Hors de question. Elle est à ma taille.',
);
duo(
  'partage',
  'dark',
  'taquin',
  'On est à égalité. Avoue que tu me copies.',
  'triomphant',
  'Tu as du talent, mais pas à ce point !',
);
duo(
  'partage',
  'kami',
  'tendre',
  'On est exactement sur la même ligne.',
  'vif',
  'Un pas et elle est derrière moi.',
);
duo('partage', 'dark', 'calme', 'Même score. On repart de zéro ?', 'vif', 'On repart de là !');

// Gestes jouables. Le coup de sifflet change réellement de locuteur.
duo(
  'interruption',
  'kami',
  'vif',
  'Hop ! Je prends le relais avant ta chute.',
  'blessé',
  'C’était ma meilleure chute…',
  'interruption',
);
duo(
  'interruption',
  'kami',
  'en colère',
  'Minute ! Tu parles jusque dans mes silences !',
  'taquin',
  'Ils étaient si longs. J’ai meublé.',
  'interruption',
);
duo(
  'interruption',
  'kami',
  'taquin',
  'Je coupe ici. Ça manquait de rythme.',
  'en colère',
  'C’était une pause dramatique !',
  'interruption',
);
duo(
  'interruption',
  'kami',
  'vif',
  'Stop ! Laisse une étoile aux autres !',
  'calme',
  'Très bien. La plus petite est libre.',
  'interruption',
);
duo(
  'interruption',
  'dark',
  'en colère',
  'Hé ! C’est mon tour de faire trembler les murs.',
  'taquin',
  'Alors commence par sortir de ta couette.',
  'interruption',
);
duo(
  'interruption',
  'dark',
  'vif',
  'Je t’arrête avant le refrain.',
  'triomphant',
  'Trop tard, tout le pont le connaît !',
  'interruption',
);
duo(
  'interruption',
  'dark',
  'taquin',
  'Je coupe. Même ton écho est essoufflé.',
  'vif',
  'Il reprend juste son élan !',
  'interruption',
);
duo(
  'interruption',
  'dark',
  'calme',
  'Objection. J’ai oublié pourquoi, mais objection.',
  'taquin',
  'Reviens quand tu te souviendras !',
  'interruption',
);
duo(
  'rire',
  'kami',
  'taquin',
  'Hi hi ! Ton anneau tourne à l’envers !',
  'blessé',
  'Il essaie de retourner se coucher.',
  'rire',
);
duo(
  'rire',
  'kami',
  'vif',
  'Ha ha ! Tu as pris ta voix de grand méchant !',
  'en colère',
  'C’est mon timbre naturel !',
  'rire',
);
duo(
  'rire',
  'kami',
  'tendre',
  'Hi hi… Même ton ombre fait la moue.',
  'calme',
  'Elle est très indépendante.',
  'rire',
);
duo(
  'rire',
  'dark',
  'taquin',
  'Ha ! On t’entend depuis la tour d’en face !',
  'triomphant',
  'J’ai des abonnés jusque là-bas !',
  'rire',
);
duo(
  'rire',
  'dark',
  'tendre',
  'Hé hé… Tu as de la poussière d’étoile sur le nez.',
  'taquin',
  'Et toi tu viens de sourire. Je note la date.',
  'rire',
);
duo(
  'rire',
  'dark',
  'taquin',
  'Ha ha ! Quelqu’un a marché sur un sifflet ?',
  'blessé',
  'C’était mon contre-ut.',
  'rire',
);
duo(
  'silence',
  'kami',
  'calme',
  'Tu sais ce qui me fait le plus peur ?',
  'taquin',
  'Le jour où je déciderai de chanter ?',
  'pique',
  'silence',
);
duo(
  'silence',
  'kami',
  'tendre',
  'Tu sais pourquoi j’ai gardé la dernière place ?',
  'calme',
  'Pour que je puisse encore m’asseoir près de la porte.',
  'pique',
  'silence',
);
duo(
  'silence',
  'kami',
  'taquin',
  'J’ai trouvé ton point faible.',
  'blessé',
  'Si c’est la sieste, tout le monde sait déjà.',
  'pique',
  'silence',
);
duo(
  'silence',
  'dark',
  'calme',
  'J’ai une confession à faire.',
  'taquin',
  'Tu as encore dormi pendant le générique ?',
  'pique',
  'silence',
);
duo(
  'silence',
  'dark',
  'taquin',
  'J’ai un compliment. Un seul.',
  'triomphant',
  'Garde-le pour quand je gagne !',
  'pique',
  'silence',
);
duo(
  'silence',
  'dark',
  'blessé',
  'Si jamais je disparais dans le noir…',
  'tendre',
  'Je suivrai le fil de ton anneau.',
  'pique',
  'silence',
);
duo(
  'souffle',
  'kami',
  'blessé',
  'Ouf… Il reste de l’air, par ici ?',
  'tendre',
  'Prends une seconde sur mon orbite.',
  'souffle',
);
duo(
  'souffle',
  'kami',
  'calme',
  'J’inspire. Je compte jusqu’à trois.',
  'vif',
  'Un, deux, trois ! On y va !',
  'souffle',
);
duo(
  'souffle',
  'dark',
  'calme',
  'Pff… Ça faisait beaucoup de syllabes.',
  'taquin',
  'Je te fais un dessin ?',
  'souffle',
);
duo(
  'souffle',
  'dark',
  'blessé',
  'J’ai une poussière dans l’atmosphère.',
  'tendre',
  'Souffle doucement. Voilà.',
  'souffle',
);

// La bascule n’est jouée que si la pression simulée est effectivement élevée.
duo(
  'bascule',
  'kami',
  'en fusion',
  'Nos ombres commencent à se toucher !',
  'en fusion',
  'Garde ton axe. Je m’aligne sur toi.',
  'bascule',
  'bascule',
);
duo(
  'bascule',
  'kami',
  'en fusion',
  'Le centre nous attire, tu le sens ?',
  'en fusion',
  'J’entends ton pouls dans ma propre voix.',
  'bascule',
  'bascule',
);
duo(
  'bascule',
  'kami',
  'en fusion',
  'Si nos anneaux se croisent, on continue ?',
  'en fusion',
  'Jusqu’au bout. Cette fois, ensemble.',
  'bascule',
  'bascule',
);
duo(
  'bascule',
  'dark',
  'en fusion',
  'Ça se resserre. Tu tiens bon ?',
  'en fusion',
  'Je prends ta main. Enfin, ton anneau !',
  'bascule',
  'bascule',
);
duo(
  'bascule',
  'dark',
  'en fusion',
  'Tu vois cette lumière, entre nous ?',
  'en fusion',
  'Elle a pris nos deux couleurs.',
  'bascule',
  'bascule',
);
duo(
  'bascule',
  'dark',
  'en fusion',
  'Mes étoiles glissent dans ton ciel.',
  'en fusion',
  'Laisse-les passer. Je garde une place.',
  'bascule',
  'bascule',
);

solo('victoire', 'dark', 'triomphant', 'J’ai gagné. Bon. Qui a vu mon oreiller ?');
solo('victoire', 'dark', 'taquin', 'La couronne me va bien, tu ne trouves pas ?');
solo('victoire', 'dark', 'tendre', 'J’ai gagné de peu. Garde-moi une revanche.');
solo('victoire', 'dark', 'triomphant', 'Première place et sieste bien méritée !');
solo('victoire', 'dark', 'vif', 'Victoire ! Attends. Tu as bien entendu ? Victoire !');
solo('victoire', 'kami', 'triomphant', 'Je l’ai fait ! Ouvrez grand les fenêtres !');
solo('victoire', 'kami', 'taquin', 'J’ai gagné le dernier mot. Le voici. Merci !');
solo('victoire', 'kami', 'tendre', 'La couronne est à moi. La prochaine danse, à toi.');
solo('victoire', 'kami', 'triomphant', 'Je gagne ! Un feu d’artifice en pétales, vite !');
solo('victoire', 'kami', 'vif', 'Tour d’honneur ! Allez, Dark, suis-moi !');
solo('fusion', 'kami', 'en fusion', 'Ma lumière rejoint la tienne.');
solo('fusion', 'kami', 'en fusion', 'Un seul ciel pour nos deux voix.');
solo('fusion', 'kami', 'en fusion', 'Nos deux couleurs brillent ensemble.');
solo('fusion', 'dark', 'en fusion', 'Même mon ombre a pris ta couleur.');
solo('fusion', 'dark', 'en fusion', 'Une seule orbite. On y est.');
solo('fusion', 'dark', 'en fusion', 'Les deux anneaux se sont rejoints.');
