export const medailles={roi:['Clan du Roi des Penguins','Battre le Roi sur le col des lucioles','♛']} as const;
export function retirerEssais(stockage: Pick<Storage,'removeItem'>){
  for(const id of ['jade','sakura','slalom','eclipse','pico']) stockage.removeItem('kami.medaille.'+id);
}
try { retirerEssais(localStorage); } catch { /* Stockage privé ou rendu hors navigateur. */ }
export type Medaille=keyof typeof medailles;
export const noms=Object.keys(medailles) as Medaille[];
export const signal='kami-medaille';
const provisoire=new Set<Medaille>();
export function palmares(){
  return noms.filter(n=>{
    try{return provisoire.has(n)||localStorage.getItem('kami.medaille.'+n)==='1';}
    catch{return provisoire.has(n);}
  });
}
export function decerner(n:Medaille){
  if(palmares().includes(n))return;
  provisoire.add(n);
  try{localStorage.setItem('kami.medaille.'+n,'1');}catch{/* visible durant la session */}
  window.dispatchEvent(new Event(signal));
}