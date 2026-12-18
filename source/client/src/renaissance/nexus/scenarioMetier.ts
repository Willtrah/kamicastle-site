import type { Ligne, Camp } from './repliques';
const textes = [
  'Je mise sur le cut-out. Une démarche de trois secondes, et on reconnaît déjà le personnage.',
  'Joanna, attends ! En posing, une seule silhouette peut raconter toute la scène.',
  'Une silhouette ? Fais-la marcher sous la pluie, et là tu verras son humeur.',
  'Sans parapluie, bien sûr. Je défends le plan où elle hésite à entrer.',
  'Moi, je regarderais le logiciel demandé avant de refaire toute la démo.',
  'D’accord. Et on vérifie aussi le lieu du studio avant de faire les valises.',
  'Cette fois, je défends le mapping. Imagine une forêt qui grimpe sur un théâtre.',
  'Joanna, le théâtre est joli. Mais regarde aussi les horaires de montage.',
  'Tu as peur du noir, avec ta couronne lumineuse ?',
  'Je surveille les projecteurs. Une façade, ça ne se règle pas depuis mon orbite.',
  'Alors on compare le travail sur place et la préparation des images.',
  'Et on garde les deux pistes. Le dernier mot appartient à Joanna.',
  'Je donne le premier rôle au layout. Qui place la caméra décide du mystère.',
  'Je vote pour le cut-out. Un seul sourcil qui bouge, et ton mystère a des ennuis.',
  'Et si on montrait le même gag en deux plans dans la bande démo ?',
  'Deux plans, oui. Et le meilleur en premier, avant que je me rendorme.',
];
const sujets = [
  ['cut_out_2d', 'layout_posing', 0, 6],
  ['video_mapping', 'layout_posing', 6, 6],
  ['layout_posing', 'cut_out_2d', 12, 4],
] as const;
export function scenarioMetier(numero: number) {
  const [rose, sombre, debut, n] =
    sujets[Math.abs(Math.trunc(Number.isFinite(numero) ? numero : 0)) % sujets.length]!;
  return {
    metier: (c: Camp) => (c === 'kami' ? rose : sombre),
    ligne: (original: Ligne, tour: number, fin: boolean): Ligne => {
      if (fin || tour > n || tour < 1 || ['interruption', 'silence', 'rire'].includes(original.moment))
        return original;
      const index = debut + 2 * Math.floor((tour - 1) / 2) + (original.camp === 'dark' ? 1 : 0);
      return { ...original, texte: textes[index]!, moment: 'pique', humeur: index % 2 ? 'taquin' : 'vif' };
    },
  };
}
