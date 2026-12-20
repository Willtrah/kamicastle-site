export const medailles={
  pico:['Clan Pingouin','Bats Pico sur le col des lucioles','❄'],
  sakura:['Vent de fleurs','Sauve sept fleurs de Sakura','✿'],
  jade:['Orfèvre de Jade','Reproduis les quatre constellations','◇'],
  slalom:['Pilote du Nexus','Atteins 60 points à la course des comètes','☄'],
  eclipse:['Couronne d’éclipse','Atteins 60 points à Éclipse express','☽']
} as const;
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