import { LIENS, type Entite, type Lien } from './registre';

import { sontExtremites, type Extremites } from './parcours';

export const LIMITE=48;
export const CONSERVATION=30*60_000;
export const FRAICHEUR=5*60_000;
export const FRAICHEUR_FICHIER=24*60*60_000;
export const PHASES=['debut','circulation','resolution','rupture','inconnu','interrompu'] as const;
export const MOTIFS=['http','format','acces','exemple','absent','sortie','reprise','partiel'] as const;
export const CATALOGUES=['veille','fichier','imports','veilleImports','fichierImports'] as const;
export type Catalogue=typeof CATALOGUES[number];
export type ProvenanceFiltre = { catalogue: Catalogue; fiches?: readonly unknown[] };
export const lienDate=(lien:Lien)=>lien==='offres'||lien==='bulletin'||lien==='veille';
export type Phase=typeof PHASES[number];
export type Motif=typeof MOTIFS[number];
export type Fin=Exclude<Phase,'debut'|'circulation'>;
export type Mode='reel'|'demo';
export interface Trace { op:string; lien:Lien; phase:Phase; date:number; nombre?:number; motif?:Motif; precedente?:string; publication?:number; catalogue?:Catalogue; lecture?:string; extremites?:Extremites; relue?:true }
export interface Operation { id:string; passage:()=>void; finir:(phase?:Fin,nombre?:number,motif?:Motif,publication?:number,origine?:ProvenanceFiltre)=>void }
export interface Vue { traces:readonly Trace[]; ouvertes:readonly string[]; mode:Mode }
function estLectureDeFiches(t: Trace) {
  return (t.lien === 'offres' || t.lien === 'veille') &&
    (t.phase === 'resolution' || (t.phase === 'inconnu' && t.motif === 'partiel'));
}

export function lectureDuFiltre(vue: Vue, filtre: Trace) {
  if (filtre.lien !== 'filtre' || !filtre.lecture || !filtre.catalogue || filtre.catalogue === 'imports') return undefined;
  const attendu = filtre.catalogue.startsWith('veille') ? 'veille' : 'offres';
  return vue.traces.findLast(t => t.op === filtre.lecture && t.lien === attendu &&
    t.date <= filtre.date && filtre.date-t.date < CONSERVATION && estLectureDeFiches(t));
}

export class Coeur {
  private lectures = new WeakMap<readonly unknown[], string>();

  associerLecture(fiches: readonly unknown[], operation: string) {
    const trace = this.vue.traces.findLast(t => t.op === operation);
    if (trace && estLectureDeFiches(trace)) this.lectures.set(fiches, operation);
  }
  private ecouteurs=new Set<()=>void>();
  private actives=new Map<string,number>();
  private vue:Vue;
  constructor(mode:Mode='reel', private heure=Date.now) { this.vue={mode,traces:[],ouvertes:[]}; }
  lire=()=>this.vue;
  ecouter=(f:()=>void)=>{ this.ecouteurs.add(f); return ()=>{this.ecouteurs.delete(f);}; };
  private publier(traces:readonly Trace[]) {
    this.vue={mode:this.vue.mode,traces:traces.slice(-LIMITE),ouvertes:[...this.actives.keys()]};
    this.ecouteurs.forEach(f=>f());
  }
  demarrer(lien:Lien, contexte:{apres?:string; extremites?:Extremites}={}):Operation {
    const {apres, extremites}=contexte;
    const op=crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
    const precedente=apres && this.vue.traces.some(t=>t.op===apres && t.lien===lien && t.phase==='rupture') ? apres : undefined;
    const ajouter=(phase:Phase,nombre?:number,motif?:Motif,publication?:number,origine?:ProvenanceFiltre)=>{
      const t:Trace={op,lien,phase,date:this.heure()};
      if(precedente)t.precedente=precedente;
      if(lien==='chemin' && sontExtremites(extremites))t.extremites=[...extremites];
      if (nombre!==undefined && Number.isSafeInteger(nombre) && nombre>=0) t.nombre=nombre;
      if (motif) t.motif=motif;
      if(Number.isSafeInteger(publication) && lienDate(lien))t.publication=publication;
      if(origine && lien==='filtre' && phase==='resolution') {
        t.catalogue=origine.catalogue;
        const lecture=origine.fiches && this.lectures.get(origine.fiches);
        if(lecture && lectureDuFiltre(this.vue,{...t,lecture})) t.lecture=lecture;
      }
      this.publier([...this.vue.traces,t]);
    };
    this.actives.set(op,this.heure()); ajouter('debut');
    let passe=false;
    return {id:op, passage:()=>{if(!passe && this.actives.has(op)){passe=true;ajouter('circulation');}},
      finir:(phase='resolution',nombre,motif,publication,origine)=>{if(this.actives.delete(op)) ajouter(phase,nombre,motif,publication,origine);} };
  }
  constater(lien:Lien) { this.demarrer(lien).finir(); }
  effacer() { this.actives.clear(); this.lectures=new WeakMap(); this.publier([]); }
  perimer() {
    const depuis=this.heure()-CONSERVATION;
    const recentes=this.vue.traces.filter(t=>t.date>depuis);
    for(const [id,date] of this.actives) if(date<=depuis)this.actives.delete(id);
    if(recentes.length!==this.vue.traces.length || this.actives.size!==this.vue.ouvertes.length) this.publier(recentes);
  }
  reprendre(traces:Trace[]) {
    if(this.vue.mode!=='reel' || this.vue.traces.length) return;
    const dernieres=new Map<string,Trace>(); traces.forEach(t=>dernieres.set(t.op,t));
    const coupees:Trace[]=[];
    for(const t of dernieres.values()) if(t.phase==='debut'||t.phase==='circulation') coupees.push({...t,phase:'interrompu',motif:'reprise',date:this.heure()});
    this.publier([...traces.map(t=>({...t,relue:true as const})),...coupees]);
  }
}
export const coeurReel=new Coeur();
export function activite(vue:Vue, maintenant:number, cible?:Entite) {
  const traces=cible?vue.traces.filter(t=>LIENS[t.lien].vers===cible || (cible==='coeur'&&LIENS[t.lien].de==='coeur')):vue.traces;
  const active=traces.findLast(t=>vue.ouvertes.includes(t.op));
  const t=active ?? traces.at(-1);
  if (!t) return cible?'incertitude':'repos';
  const age=Math.max(0,maintenant-t.date);
  if(age>=FRAICHEUR) return 'incertitude';
  if(t.phase==='rupture') return 'rupture';
  if(cible && lienDate(t.lien) && t.phase==='resolution' && (t.publication===undefined || maintenant<t.publication || maintenant-t.publication>=FRAICHEUR_FICHIER)) return 'incertitude';
  if(t.phase==='inconnu'||t.phase==='interrompu') return 'incertitude';
  if(active) return t.phase==='circulation'?'circulation':'eveil';
  return age<2200?'resolution':'repos';
}
