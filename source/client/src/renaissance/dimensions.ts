import type { PorteChateauId } from '../../../shared/renaissance/passages-chateau';

export type Monde = 'nuit' | 'glace' | 'sakura' | 'nexus' | 'bureau';
export type Seuil = PorteChateauId | 'pont';
export const teintes: Record<Monde, string[]> = {
  nuit: ['#ffd4a0', '#cd8460', '#384379', '#a93347', '#ffca77', '#fff3b1', '#364261', '#1d2548'],
  glace: ['#99f7ff', '#428bd7', '#2973bf', '#64efed', '#dbfaff', '#c0ffff', '#275993', '#122865'],
  sakura: ['#ffedcd', '#cb4a50', '#342d57', '#85324b', '#f2ac56', '#fff3ac', '#e8869c', '#4f284a'],
  nexus: ['#385696', '#203264', '#27d4dc', '#925be6', '#9efffd', '#70fffc', '#3f478e', '#130e37'],
  bureau: ['#ebd1a1', '#916343', '#32746a', '#39595b', '#d9a859', '#ffecb6', '#7c8f73', '#333a3e'],
};
export const noms: Record<Monde, string> = {
  nuit: 'Nuit',
  glace: 'Glace',
  sakura: 'Sakura',
  nexus: 'Nexus',
  bureau: 'Bureau',
};
export const plan: [Seuil, number, number, string][] = [
  ['vigie', -4, 0, '#7cdaff'],
  ['atelier', -2, 1.04, '#ffb876'],
  ['observatoire', 0, 1.46, '#dfadff'],
  ['mur', 2, 1.04, '#79ffed'],
  ['chambre', 4, 0, '#ff9fc4'],
  ['pont', 0, 3.8, '#ffe184'],
];
