import { creerProposition, examiner, ENCRES, PIGMENTS, type But, type Dimension, type Encre, type Pigment, type Qui } from './decisions';
import { CLE_LIAISON, oublier, retenir, souvenir, type Support } from './memoire';
import { initial, reduire, type Fait, type Monde, type Origine, type Trace } from './monde';
import type { Modele } from './modele';
import type { Application, Pont } from './pont';

type Durees = { creation:number; appel:number; expertise:number; prise:number; geste:number; exil:number; transit:number; retour:number; rencontre:number };
const TEMPS:Durees={creation:620,appel:620,expertise:680,prise:680,geste:590,exil:3600,transit:2100,retour:600,rencontre:4800};
const LIBRE=['repos','fini','refus','incident'];
export class Nexus {
  private vue:Monde={...initial};
  private debut:Monde={...initial};
  private journal:Trace[]=[];
  private compteur=0;
  private abonnes=new Set<()=>void>();
  private timers=new Set<ReturnType<typeof setTimeout>>();
  private tache:AbortController|null=null;
  private transaction:Application|null=null;
  private finVeille:(()=>void)|null=null;
  constructor(private pont:Pont, private stock:Support|null, private modele:Modele, private temps:Durees=TEMPS){}
  lire=()=>this.vue;
  ecouter=(f:()=>void)=>{this.abonnes.add(f);return ()=>{this.abonnes.delete(f);};};
  traces=()=>this.journal;
  historique(numero:number){let etat=this.debut;for(const t of this.journal){if(t.numero>numero)break;etat=reduire(etat,t.fait);}return etat;}
  memoir(qui:Qui){return souvenir(this.stock,qui);}
  private publier(f:Fait){
    const suivant=reduire(this.vue,f);
    if(suivant===this.vue && f.type!=='memoire')return false;
    this.vue={...suivant};
    if(this.journal.length>=80){const ancienne=this.journal.shift()!;this.debut=reduire(this.debut,ancienne.fait);}
    this.journal.push({numero:++this.compteur,date:Date.now(),fait:f});this.abonnes.forEach(a=>a());return true;
  }
  private programmer(ms:number,action:()=>void){
    const id=this.vue.id;
    const t=setTimeout(()=>{this.timers.delete(t);if(this.vue.connecte && this.vue.id===id && !this.tache?.signal.aborted)action();},ms);
    this.timers.add(t);
  }
  private couper(){
    this.tache?.abort();this.tache=null;this.timers.forEach(clearTimeout);this.timers.clear();this.finVeille?.();this.finVeille=null;
  }
  private restaurer(){
    if(!this.transaction)return 'Aucune modification à retirer.';
    const retire=this.transaction.retirer();this.transaction=null;
    return retire?'Présentation précédente restaurée.':'Le lien a changé depuis. Sa nouvelle présentation est conservée.';
  }
  connecter(active:boolean, garder=true){
    if(garder){try{this.stock?.setItem(CLE_LIAISON,active?'1':'0');}catch{/* liaison limitée à cette page */}}
    if(active===this.vue.connecte)return;
    this.couper();
    if(this.transaction && this.vue.id)this.publier({type:'retrait',id:this.vue.id,motif:this.restaurer()});
    this.publier({type:'liaison',active});
  }
  monter(){try{this.connecter(this.stock?.getItem(CLE_LIAISON)==='1',false);}catch{/* repos par défaut */}}
  quitter(){this.connecter(false,false);}
  voyager(dimension:Dimension){if(this.vue.dimension!==dimension)this.publier({type:'voyage',dimension});}
  private courant(id:string){return this.vue.connecte && this.vue.id===id && !!this.tache && !this.tache.signal.aborted;}
  private async choix(qui:Qui, autorise:boolean, contexte:string, valeurs:string[]):Promise<{valeur?:string;origine:Origine}>{
    if(!autorise || !this.tache)return {origine:'calcul local'};
    const parent=this.tache.signal,c=new AbortController();
    const stop=()=>c.abort();parent.addEventListener('abort',stop,{once:true});
    const delai=setTimeout(stop,10000);
    try{
      const fin=new Promise<never>((_,reject)=>c.signal.addEventListener('abort',()=>reject(Error('Interrompu')),{once:true}));
      const valeur=await Promise.race([this.modele.choisir(qui,contexte,valeurs,c.signal),fin]);
      return valeurs.includes(valeur)?{valeur,origine:'modèle local'}:{origine:'repli local'};
    }catch{return {origine:'repli local'};}finally{clearTimeout(delai);parent.removeEventListener('abort',stop);c.abort();}
  }
  demander(but:But, avecModele=false){
    if(!this.vue.connecte || !LIBRE.includes(this.vue.phase) || this.transaction)return false;
    const cible=this.pont.mesurer();
    this.couper();this.tache=new AbortController();
    const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
    this.publier({type:'demande',id,but,cible});
    this.programmer(this.temps.creation,()=>void this.proposer(id,avecModele));return true;
  }
  private async proposer(id:string,avecModele:boolean){
    const {but,dimension}=this.vue;
    const choix=await this.choix('pk',avecModele,'Intent '+but+'; setting '+dimension+'.',Object.keys(PIGMENTS));
    if(!this.courant(id))return;
    const proposition=creerProposition(but,dimension,souvenir(this.stock,'pk'),choix.valeur as Pigment|undefined);
    this.publier({type:'esquisse',id,proposition,origine:choix.origine});
    this.programmer(this.temps.appel,()=>{this.publier({type:'expert',id});this.programmer(this.temps.expertise,()=>void this.controler(id,avecModele));});
  }
  private async controler(id:string,avecModele:boolean){
    const {esquisse,but,cible}=this.vue;if(!esquisse || !cible)return;
    const choix=await this.choix('dk',avecModele,'Pigment '+esquisse.pigment+'; ink '+esquisse.encre+'; target height '+cible.hauteur+'.',Object.keys(ENCRES));
    if(!this.courant(id))return;
    try{const plan=examiner(esquisse,but,cible,souvenir(this.stock,'dk'),choix.valeur as Encre|undefined);this.publier({type:'plan',id,plan,origine:choix.origine});}
    catch{this.incident('Aucun plan validé.');}
  }
  autoriser(id:string){
    if(!this.publier({type:'accord',id}))return;
    this.programmer(this.temps.rencontre,()=>{if(this.vue.phase==='approche')this.incident('La rencontre n’a pas été observée. Le lien reste disponible.');});
  }
  refuser(id:string){if(this.publier({type:'refus',id}))this.couper();}
  contact(id:string,distance:number,seuil:number){
    if(!this.publier({type:'contact',id,distance,seuil}))return;
    this.programmer(this.temps.prise,()=>{this.publier({type:'expulsion',id});this.programmer(this.temps.geste,()=>this.appliquer(id));});
  }
  private appliquer(id:string){
    const plan=this.vue.plan;if(this.vue.phase!=='expulsion' || !plan || !this.courant(id))return;
    try{
      this.transaction=this.pont.appliquer(plan);
      this.finVeille=this.transaction.veiller(()=>this.incident('Le composant a changé pendant la veille de DK.'));
      this.publier({type:'applique',id});this.programmer(this.temps.exil,()=>this.rappeler());
    }catch{this.incident('Le lien n’a pas confirmé les couleurs ou la surface demandées.');}
  }
  rappeler(){
    const id=this.vue.id;if(!id || !this.publier({type:'transit',id}))return;
    this.programmer(this.temps.transit,()=>{this.publier({type:'retour',id});this.programmer(this.temps.retour,()=>{
      if(!this.transaction?.conforme()){this.incident('Le contrôle final du lien a échoué.');return;}
      this.couper();this.publier({type:'termine',id});
    });});
  }
  private incident(motif:string){const id=this.vue.id;if(!id)return;this.couper();this.restaurer();this.publier({type:'incident',id,motif});}
  annuler(){const id=this.vue.id;if(!id)return;this.couper();this.publier({type:'retrait',id,motif:this.restaurer()});}
  memoriser(qui:Qui){
    const {id,plan,but,applique}=this.vue;
    if(!id || !plan || !applique || !this.transaction?.conforme())throw Error('Un repère appliqué est nécessaire.');
    if(qui==='pk')retenir(this.stock,'pk',{operation:id,but,pigment:plan.pigment});
    else retenir(this.stock,'dk',{operation:id,pigment:plan.pigment,encre:plan.encre});
    this.publier({type:'memoire',qui,action:'retenue'});
  }
  effacer(qui:Qui){oublier(this.stock,qui);this.publier({type:'memoire',qui,action:'oubliee'});}
}
