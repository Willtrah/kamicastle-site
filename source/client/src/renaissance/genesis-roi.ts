import type {Obstacle} from './genesis-atlas';
import {BORD_INTERIEUR, RAYON_MAP_GENESIS} from './genesis-pouvoirs-z';

type Point={x:number;z:number};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const gabarit=.51, invitation=2.6;
const bord=RAYON_MAP_GENESIS-gabarit;

// Le Roi glisse dans le chenal entre les deux sols, sans ressaut à l'arrivée.
export function hauteurRoi(p:Point) {
  const r=Math.hypot(p.x,p.z);
  if(r<=49)return 0;
  if(r>=BORD_INTERIEUR)return -24;
  const t=(r-49)/(BORD_INTERIEUR-49);
  return -24*t*t*(3-2*t);
}

// Toute la trajectoire doit être libre. Une apparition en bord d'igloo
// peut toutefois quitter un chevauchement en s'éloignant de son centre.
function passage(a:Point,b:Point,murs:readonly Obstacle[],geste=false){
  const x=b.x-a.x,z=b.z-a.z,l2=x*x+z*z;
  const ax=Math.abs(x),az=Math.abs(z);
  for(const o of murs){
    const dx=o.x-a.x,dz=o.z-a.z,r=o.r+gabarit;
    if(Math.abs(dx)>r+ax||Math.abs(dz)>r+az)continue;
    const produit=dx*x+dz*z;
    if(produit<=0&&l2>0)continue;
    const t=Math.max(0,Math.min(1,produit/(l2||1)));
    // Si le point le plus proche du mur est Joanna elle-même, le geste
    // peut finir dans sa marge de contact. Le Roi ne s'y déplace jamais.
    const rayon=geste&&t===1?o.r:r;
    if((dx-x*t)**2+(dz-z*t)**2<rayon*rayon)return false;
  }
  return true;
}
export function libre(a:Point,b:Point,murs:readonly Obstacle[]){
  return b.x*b.x+b.z*b.z<=bord*bord+1e-8&&passage(a,b,murs);
}

// Une personne à pied peut longer une façade à 40 cm. La visibilité du
// geste d'invitation ne nécessite pas que le Roi occupe la même place.
const enVue=(a:Point,b:Point,murs:readonly Obstacle[])=>passage(a,b,murs,true);
const pas=.85, horizon=16, limite=20;
const voisins=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]] as const;
type Noeud=Point&{i:number;j:number;cout:number;priorite:number;parent?:Noeud};

// A* local. La grille suit le Roi et n'existe qu'en cas de mur. On garde le
// chemin complet, même si sa première étape oblige à s'éloigner de Joanna.
function chemin(a:Point,cible:Point,murs:readonly Obstacle[]):Point[]{
  const rayon=Math.hypot(cible.x,cible.z);
  const b=rayon>bord?{x:cible.x*bord/rayon,z:cible.z*bord/rayon}:{x:cible.x,z:cible.z};
  if(libre(a,b,murs))return [b];
  const d=distance(a,b);
  const but=d>horizon?{x:a.x+(b.x-a.x)*horizon/d,z:a.z+(b.z-a.z)*horizon/d}:b;
  const zone=murs.filter(o=>Math.abs(a.x-o.x)<=limite+o.r&&Math.abs(a.z-o.z)<=limite+o.r);
  const origine:Noeud={x:a.x,z:a.z,i:0,j:0,cout:0,priorite:0};
  const ouverts=[origine];
  // Chaque composante appartient à [-limite, limite].
  const cle=(i:number,j:number)=>i*(2*limite+1)+j;
  const couts=new Map([[cle(0,0),0]]);
  let meilleur=origine,score=d;
  const route:Point[]=[];
  // Devant la bibliothèque, le premier détour peut éloigner le Roi sur
  // toute la largeur de la façade. Prolonger la recherche seulement si
  // les premières cases le ramèneraient à son point de départ.
  for(let n=0;ouverts.length&&n<(meilleur===origine?800:240);n++){
    let k=0;
    for(let j=1;j<ouverts.length;j++)if(ouverts[j]!.priorite<ouverts[k]!.priorite)k=j;
    const p=ouverts[k]!;
    ouverts[k]=ouverts[ouverts.length-1]!;
    ouverts.pop();
    if(p.cout>couts.get(cle(p.i,p.j))!)continue;
    const reste=distance(p,b);
    if(reste<score){meilleur=p;score=reste}
    if(reste<=invitation&&enVue(p,b,zone)){meilleur=p;break}
    if(libre(p,but,zone)){meilleur=p;route.push(but);break}
    for(const [dx,dz] of voisins){
      const i=p.i+dx,j=p.j+dz;
      if(Math.abs(i)>limite||Math.abs(j)>limite)continue;
      const id=cle(i,j),cout=p.cout+pas*(dx&&dz?Math.SQRT2:1);
      if((couts.get(id)??Infinity)<=cout)continue;
      const q={x:a.x+i*pas,z:a.z+j*pas};
      if(!libre(p,q,zone))continue;
      couts.set(id,cout);
      ouverts.push({...q,i,j,cout,priorite:cout+1.15*distance(q,but),parent:p});
    }
  }
  for(let p=meilleur;p.parent;p=p.parent)route.push({x:p.x,z:p.z});
  // Sauter les cases en ligne droite, jamais les angles de murs.
  while(route.length>1&&libre(a,route[route.length-2]!,zone))route.pop();
  return route.reverse();
}

export function detour(a:Point,b:Point,murs:readonly Obstacle[]){
  return chemin(a,b,murs)[0]??{x:a.x,z:a.z};
}

export class QueteRoyale {
  proche=false;approche=false;refus=false;retrait=0;salut=0;
  private pause=0;
  private route:Point[]=[];
  private derniereCible?:Point;
  constructor(public vaincu:boolean){}
  peutDefier(){return this.proche&&!this.refus&&!this.vaincu}
  refuser(){this.refus=true;this.proche=false;this.retrait=2}
  gagner(){if(!this.vaincu)this.salut=2;this.vaincu=true;this.proche=false}
  avancer(p:Point,cible:Point,yRelatif:number,dt:number,murs:readonly Obstacle[],autoriseInvitation=true){
    this.salut=Math.max(0,this.salut-dt);
    this.retrait=Math.max(0,this.retrait-dt);
    if(this.vaincu||this.refus){
      if(!this.vaincu&&this.retrait>0&&this.retrait<1.4){
        const d=distance(p,cible)||1;
        const q={x:p.x+(p.x-cible.x)*dt/d,z:p.z+(p.z-cible.z)*dt/d};
        if(libre(p,q,murs))Object.assign(p,q);
      }
      return 0;
    }
    const d=distance(p,cible);
    this.approche=d<(this.approche?9:6);
    const vue=d<=invitation&&enVue(p,cible,murs);
    this.proche=autoriseInvitation&&Math.abs(yRelatif)<1&&vue;
    if(this.proche||(vue&&d<1.9)){
      this.derniereCible=undefined;
      return 0;
    }
    this.pause-=dt;
    if(!this.derniereCible||(this.pause<=0&&(!this.route.length||distance(cible,this.derniereCible)>.4))){
      this.route=chemin(p,cible,murs);
      this.derniereCible={x:cible.x,z:cible.z};
      this.pause=.48;
    }
    const but=this.route[0];
    if(!but)return 0;
    const n=distance(p,but);
    if(n===0){this.route.shift();return 0}
    const fraction=Math.min(1,dt*(this.approche?1.6:1.1)/n);
    const q={x:p.x+(but.x-p.x)*fraction,z:p.z+(but.z-p.z)*fraction};
    if(!libre(p,q,murs)){this.route=[];this.pause=0;return 0}
    if(fraction===1){this.route.shift();this.pause=0}
    const angle=Math.atan2(q.x-p.x,q.z-p.z);
    Object.assign(p,q);return angle;
  }
}
