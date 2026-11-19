export type Qui = 'pk' | 'dk';
export type Dimension = 'nuit' | 'nexus' | 'glace' | 'sakura' | 'bureau';
export type But = 'douceur' | 'reperage' | 'tactile';
export const PIGMENTS = { peche: '#ffcba8', menthe: '#a9e6ce', lilas: '#d8c4ff' } as const;
export const ENCRES = { neige: '#fff8ec', prune: '#482949', nuit: '#242039' } as const;
export type Pigment = keyof typeof PIGMENTS;
export type Encre = keyof typeof ENCRES;
export interface Proposition { pigment: Pigment; encre: Encre }
export interface Mesure { largeur: number; hauteur: number }
export interface Expertise extends Proposition { contraste: number; corrige: boolean; minHauteur: number }
export const NOMS = { peche: 'pêche', menthe: 'menthe', lilas: 'lilas', neige: 'neige', prune: 'prune', nuit: 'encre de nuit' };
export const DIMENSIONS: Record<Dimension,string> = { nuit: 'Étoiles', nexus: 'Nexus', glace: 'Glace', sakura: 'Sakura', bureau: 'Bureau' };
export const BUTS: Record<But,string> = { douceur: 'Adoucir le lien Offres', reperage: 'Le repérer au premier regard', tactile: 'Faciliter le toucher' };

function luminance(hex: string) {
  const [r,g,b] = [1,3,5].map(i => {
    const c = parseInt(hex.slice(i,i+2),16)/255;
    return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
  });
  return r!*.2126 + g!*.7152 + b!*.0722;
}
export function contraste(pigment: Pigment, encre: Encre) {
  const p = luminance(PIGMENTS[pigment]), e = luminance(ENCRES[encre]);
  return (Math.max(p,e)+.05)/(Math.min(p,e)+.05);
}
export type SouvenirPK = { but: But; pigment: Pigment; operation: string };
export type SouvenirDK = { pigment: Pigment; encre: Encre; operation: string };
export function creerProposition(but: But, dimension: Dimension, souvenir: SouvenirPK | null, suggestion?: Pigment): Proposition {
  const inspiration: Pigment = dimension==='glace' ? 'menthe' : dimension==='sakura' ? 'peche' : 'lilas';
  const pigment = suggestion ?? (souvenir?.but===but ? souvenir.pigment : but==='douceur' ? inspiration : but==='tactile' ? 'menthe' : 'peche');
  return { pigment, encre: but==='douceur' ? 'neige' : 'prune' };
}
export function examiner(p: Proposition, but: But, cible: Mesure, souvenir: SouvenirDK | null, suggestion?: Encre): Expertise {
  const prefere = souvenir?.pigment===p.pigment ? souvenir.encre : p.encre;
  const permis = (Object.keys(ENCRES) as Encre[]).filter(e => contraste(p.pigment,e)>=4.5);
  const encre = [suggestion, prefere, ...permis.sort((a,b)=>contraste(p.pigment,b)-contraste(p.pigment,a))].find((e): e is Encre=>e!==undefined && permis.includes(e));
  if (!encre) throw Error('Aucune encre lisible pour cette palette.');
  const minHauteur = but==='tactile' || cible.hauteur<44 ? 44 : 0;
  return {pigment:p.pigment,encre,contraste:contraste(p.pigment,encre),corrige:p.encre!==encre,minHauteur};
}
