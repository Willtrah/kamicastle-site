import { complimentDark, porteDark } from './scenes-dark';
import { normaliser } from '../../../../collector/scoring/normaliser';
export type Personnage = 'dark' | 'planete';
export type Pose = 'recueillie' | 'arrive' | 'fige' | 'jauge' | 'lateral' | 'pudique' | 'demi-sourire' | 'retour' | 'toc' | 'garde' | 'repos' | 'vexe' | 'rose' | 'baille' | 'dort' | 'ecoute' | 'clin' | 'concentre' | 'porte' | 'sourit' | 'curieuse' | 'reconfort';
export type Geste = 'nouvelle' | 'compliment' | 'sommeil' | 'blague' | 'serieux' | 'porte' | 'merci' | 'bonjour' | 'peine' | 'refus' | 'cv' | 'libre';
export type Scene = 'conversation' | 'contact' | 'compliment' | 'porte' | 'sommeil' | 'crayon' | 'calme';
export interface Etape { pose: Pose; ms?: number; replique?: string; conclusion?: boolean; }
export interface Reaction { texte: string; poses: Etape[]; scene?: Scene; immobile?: Pose; }
const expression = (texte: string, ...poses: Etape[]): Reaction => ({ texte, poses });

export function intentionScene(texte: string): Geste {
  const s = normaliser(texte);
  if (/\b((?:ta|la|cette|petite) porte|porte interdite|ouvrir ton monde)\b/.test(s) || s==='porte') return 'porte';
  if (/\b(cv|curriculum|reformule|corrige ma phrase|relis (?:ma|cette) phrase|cette phrase est (?:bien|claire))\b/.test(s)) return 'cv';
  if (/\b(je suis fatiguee?|cette recherche m epuise)\b/.test(s)) return 'peine';
  if (/\b(dors|dormir|endormi|baille|sieste|fatigue|tu m ecoutes)\b/.test(s)) return 'sommeil';
  if (/\b(adorable|mignon|mignonne|joli|jolie|je t aime|tu rougis|tu m aimes bien)\b/.test(s)) return 'compliment';
  if (/\b(blague|rigole|taquine|poisson d avril|farce)\b/.test(s)) return 'blague';
  if (/\b(un refus|des refus|plusieurs refus|de refus|on m a refuse|(?:ils ont refuse|a rejete) ma candidature)\b/.test(s)) return 'refus';
  if (/\b(decourage|decouragee|triste|difficile|aucune reponse|refus|perds espoir)\b/.test(s)) return 'peine';
  if (/\b(offres?|postes?|cherche|layout|storyboard|cdi|cdd|emploi|serieusement)\b/.test(s)) return 'serieux';
  if (/\b(merci|remercie)\b/.test(s)) return 'merci';
  if (/\b(salut|bonjour|coucou|bonsoir)\b/.test(s)) return 'bonjour';
  return 'libre';
}

const DARK: Record<Geste, Reaction> = {
  nouvelle: expression('Un entretien ? Hm. J’ai presque souri. Bravo. Tu veux qu’on regarde la fiche ensemble ?', {pose:'ecoute',ms:700},{pose:'clin',ms:900},{pose:'repos'}),
  bonjour: expression('Bon. Tu veux quoi ? J’ai laissé une place à côté de moi.', {pose:'ecoute'}),
  compliment: complimentDark(false),
  sommeil: expression('Je dormais. Enfin… avec une oreille ouverte. Répète pas, j’ai entendu.', {pose:'baille',ms:1380},{pose:'dort',ms:1820},{pose:'ecoute',ms:1050},{pose:'clin',ms:600},{pose:'repos'}),
  blague: expression('Très drôle. Si mon orbite a tremblé, c’est absolument sans rapport.', {pose:'concentre',ms:700},{pose:'clin',ms:780},{pose:'repos'}),
  serieux: expression('Bon, au travail. Donne-moi le métier ou la ville, je regarde les annonces.', {pose:'concentre'}),
  porte: porteDark('frapper'),
  merci: expression('Pfff. De rien. Et garde la bonne version cette fois.',{pose:'clin',ms:850},{pose:'repos'}),
  peine: expression('On peut s’arrêter un peu. Si tu préfères avancer, on choisit une seule piste. Je reste là.', {pose:'ecoute'}),
  refus: expression('Recevoir un refus, ça use. On peut reprendre une phrase de ton CV ou regarder la prochaine offre ensemble. À ton rythme.', {pose:'ecoute'}),
  cv: expression('Passe-moi la phrase. Je râlerai après avoir trouvé ce qui coince.', {pose:'concentre'}),
  libre: expression('Hm. Tu veux me parler, relire une phrase ou chercher une offre ? Je t’écoute.', {pose:'ecoute'}),
};
const PLANETE: Record<Geste, Reaction> = {
  nouvelle: expression('Oh, un entretien ! Je suis contente pour toi. Tu veux reprendre la fiche ensemble ou savourer un peu la nouvelle ?', {pose:'curieuse',ms:500},{pose:'sourit'}),
  bonjour: expression('Coucou ! Viens, on regarde ensemble ce qui t’amène.', {pose:'sourit'}),
  compliment: expression('Oh… merci. Tu viens de mettre un peu de rose sur mes joues.', {pose:'vexe',ms:1600},{pose:'sourit'}),
  sommeil: expression('Mes petites îles se reposent. Moi, je suis là si tu veux parler.', {pose:'curieuse'}),
  blague: expression('Hihi ! Tu as failli me faire sortir de mon orbite.', {pose:'sourit'}),
  serieux: expression('On cherche ensemble ? Dis-moi le métier ou la ville qui t’intéresse.', {pose:'curieuse'}),
  porte: expression('C’est son petit jardin secret. On le laisse tranquille ?', {pose:'curieuse'}),
  merci: expression('Avec plaisir ! On garde le temps qu’il te faut.', {pose:'sourit'}),
  peine: expression('Oh… on peut avancer tout doucement. Une petite chose à la fois.', {pose:'reconfort'}),
  refus: expression('Oh… je reste un peu avec toi. Quand tu veux, on peut choisir ensemble la prochaine petite étape.', {pose:'reconfort'}),
  cv: expression('On peut relire ta phrase ensemble et garder les mots qui te ressemblent.', {pose:'curieuse'}),
  libre: expression('Je t’écoute. Tu veux regarder une offre ou juste rester un petit moment ?', {pose:'curieuse'}),
};
export const reactionScene = (qui: Personnage, geste: Geste): Reaction => (qui === 'dark' ? DARK : PLANETE)[geste];
