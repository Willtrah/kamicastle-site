import { contraste, type But, type Dimension, type Expertise, type Mesure, type Proposition, type Qui } from './decisions';
export type Phase = 'repos'|'creation'|'appel'|'expertise'|'accord'|'approche'|'prise'|'expulsion'|'transit'|'retour'|'fini'|'refus'|'incident';
export type Origine = 'calcul local'|'modèle local'|'repli local';
export interface Monde {
  connecte:boolean; dimension:Dimension; phase:Phase; id:string|null; but:But; cible:Mesure|null;
  esquisse:Proposition|null; plan:Expertise|null; pk:Origine; dk:Origine; applique:boolean; motif:string;
}
export const initial:Monde={connecte:false,dimension:'nuit',phase:'repos',id:null,but:'douceur',cible:null,
  esquisse:null,plan:null,pk:'calcul local',dk:'calcul local',applique:false,motif:''};
export type Fait =
  | {type:'liaison';active:boolean}
  | {type:'voyage';dimension:Dimension}
  | {type:'demande';id:string;but:But;cible:Mesure}
  | {type:'esquisse';id:string;proposition:Proposition;origine:Origine}
  | {type:'expert';id:string}
  | {type:'plan';id:string;plan:Expertise;origine:Origine}
  | {type:'accord'|'refus'|'expulsion'|'applique'|'transit'|'retour'|'termine';id:string}
  | {type:'contact';id:string;distance:number;seuil:number}
  | {type:'incident'|'retrait';id:string;motif:string}
  | {type:'memoire';qui:Qui;action:'retenue'|'oubliee'};
export type Trace={numero:number;date:number;fait:Fait};
export function reduire(m:Monde,f:Fait):Monde {
  if(f.type==='voyage')return {...m,dimension:f.dimension};
  if(f.type==='liaison')return {...initial,dimension:m.dimension,connecte:f.active};
  if(!m.connecte || f.type==='memoire')return m;
  if(f.type==='demande')return {...initial,connecte:true,dimension:m.dimension,phase:'creation',id:f.id,but:f.but,cible:f.cible};
  if(f.id!==m.id)return m;
  switch(f.type){
    case 'esquisse':return m.phase==='creation'?{...m,phase:'appel',esquisse:f.proposition,pk:f.origine}:m;
    case 'expert':return m.phase==='appel'?{...m,phase:'expertise'}:m;
    case 'plan':return m.phase==='expertise'?{...m,phase:'accord',plan:f.plan,dk:f.origine}:m;
    case 'accord':return m.phase==='accord'?{...m,phase:'approche'}:m;
    case 'refus':return m.phase==='accord'?{...m,phase:'refus'}:m;
    case 'contact':return m.phase==='approche' && Number.isFinite(f.distance) && Number.isFinite(f.seuil) &&
      f.distance>=0 && f.seuil>0 && f.distance<=f.seuil?{...m,phase:'prise'}:m;
    case 'expulsion':return m.phase==='prise'?{...m,phase:'expulsion'}:m;
    case 'applique':return m.phase==='expulsion'?{...m,applique:true}:m;
    case 'transit':return m.phase==='expulsion'&&m.applique?{...m,phase:'transit'}:m;
    case 'retour':return m.phase==='transit'?{...m,phase:'retour'}:m;
    case 'termine':return m.phase==='retour'?{...m,phase:'fini'}:m;
    case 'incident':return {...m,phase:'incident',applique:false,motif:f.motif};
    case 'retrait':return {...initial,dimension:m.dimension,connecte:true,motif:f.motif};
  }
}
export const TITRES:Record<Fait['type'],string>={liaison:'Liaison',voyage:'Changement de dimension',demande:'Demande reçue',esquisse:'PK transmet son esquisse',expert:'DK prend la demande',plan:'Contrôle du contraste',accord:'Autorisation de Joanna',refus:'Proposition refusée',contact:'Proximité mesurée',expulsion:'PK expulsée',applique:'Modification relue sur le lien',transit:'PK en transit',retour:'PK de retour',termine:'Contrôle terminé',incident:'Intervention interrompue',retrait:'Fin de l’intervention',memoire:'Mémoire individuelle'};
export function detail(f:Fait) {
  if(f.type==='plan')return f.plan.contraste.toFixed(2)+' pour 1 · '+f.origine;
  if(f.type==='contact')return f.distance.toFixed(0)+' px entre les centres · seuil '+f.seuil.toFixed(0)+' px';
  if(f.type==='voyage')return f.dimension;
  if(f.type==='liaison')return f.active?'connectée':'déconnectée';
  if(f.type==='esquisse')return contraste(f.proposition.pigment,f.proposition.encre).toFixed(2)+' pour 1 · '+f.origine;
  if(f.type==='incident'||f.type==='retrait')return f.motif;
  if(f.type==='memoire')return f.qui.toUpperCase()+' · '+f.action;
  if(f.type==='demande')return 'Lien Offres · '+f.cible.largeur+' × '+f.cible.hauteur+' px';
  return '';
}
export type Couleur='vert'|'jaune'|'rouge'|'blanc'|'noir';
export function presence(m:Monde,qui:Qui):{couleur:Couleur;corps:string;processus:string} {
  if(!m.connecte)return {couleur:'noir',corps:'Déconnectée',processus:'Arrêté'};
  const p=m.phase;
  if(qui==='pk'){
    if(p==='expulsion')return {couleur:'rouge',corps:'Expulsée',processus:'Connecté · en veille hors du plateau'};
    if(p==='transit')return {couleur:'jaune',corps:'En transit',processus:'Connecté · trajet de retour'};
    if(p==='creation')return {couleur:'vert',corps:'À l’atelier',processus:'Choix du pigment'};
    if(['appel','expertise','accord','approche','prise'].includes(p))return {couleur:p==='approche'?'jaune':'vert',corps:p==='approche'?'En déplacement':'Présente',processus:p==='accord'?'Attend l’autorisation':'Coordonne la remise à DK'};
  }else{
    if(['expertise','accord','approche','prise','expulsion','transit','retour'].includes(p)){
      const processus=p==='expertise'?'Calcule le contraste':p==='accord'?'Attend l’autorisation':m.applique?'Surveille le lien Offres':'Prépare le geste autorisé';
      return {couleur:p==='approche'?'jaune':'vert',corps:p==='approche'?'En déplacement':'En activité',processus};
    }
  }
  return {couleur:'blanc',corps:'En veille',processus:'Connecté · aucune tâche en cours'};
}
