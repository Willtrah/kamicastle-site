import {BORD_INTERIEUR,RAYON_MAP_GENESIS} from './genesis-pouvoirs-z';
export type Escale = {id:string; pays:string; studio:string; titre:string; score:number; x:number; z:number; angle:number; teinte:number};
type Point = {x:number; z:number};
export type Obstacle = Point & {r:number; sommet:number};
export const rayon = (p:Point) => Math.hypot(p.x,p.z);
export const sol = (p:Point) => rayon(p) < 52 ? 0 : -24;
export function croisiere(p:Point) {
  const t = Math.min(1,Math.max(0,(rayon(p)-54)/49));
  return -24*t*t*(3-2*t);
}
export function escales(offres:readonly {id:string;origine:string;lieu:{pays?:string|null};entreprise:string;titre:string;analyse:{score:number}}[]) {
  const pays = new Map<string,typeof offres[number][]>();
  for (const o of [...offres].sort((a,b)=>b.analyse.score-a.analyse.score)) {
    const nom = o.lieu.pays?.trim();
    if(!nom || o.origine!=='reelle') continue;
    const groupe=pays.get(nom) ?? [];
    if(groupe.length===4 || groupe.some(v=>v.entreprise===o.entreprise)) continue;
    groupe.push(o); pays.set(nom,groupe);
  }
  const groupes=[...pays].slice(0,14);
  return groupes.flatMap(([pays,liste],i)=>liste.map((o,j)=>{
    const angle=i*Math.PI*2/groupes.length+(j-(liste.length-1)/2)*.092;
    const r=j%2 ? 173 : 144;
    return {pays,id:o.id,titre:o.titre,studio:o.entreprise,score:o.analyse.score,
      x:Math.sin(angle)*r,z:-Math.cos(angle)*r,angle,teinte:[0xffaf84,0x88fae3,0xceadff,0xffcb69,0x98caff][i%5]!};
  }));
}
// Balayage à petits pas, puis glissement sur la tangente. La chute exige un mode aérien.
export function deplacer(debut:Point,fin:Point,y:number,largeur:number,vol:boolean,solides:readonly Obstacle[],arreter=false) {
  let x=debut.x,z=debut.z;
  const n=Math.max(1,Math.ceil(Math.hypot(fin.x-x,fin.z-z)/.32));
  const dx=(fin.x-x)/n,dz=(fin.z-z)/n;
  let heurt=false,bord=false,impact:Obstacle|undefined;
  for(let pas=0;pas<n;pas++){
    let a=x+dx,b=z+dz;
    for(let k=0;k<2;k++) for(const o of solides){
      if(y>o.sommet || Math.abs(a-o.x)>o.r+largeur) continue;
      const d=Math.hypot(a-o.x,b-o.z);
      if(d<o.r+largeur){
        impact??=o;
        if(d<1e-6){a=o.x+o.r+largeur;b=o.z;heurt=true;continue;}
        const q=(o.r+largeur)/d;
        a=o.x+(a-o.x)*q;b=o.z+(b-o.z)*q;heurt=true;
      }
    }
    const r=Math.hypot(a,b);
    if(!vol && (sol(debut)===0 ? r>49-largeur : (r<BORD_INTERIEUR+largeur || r>RAYON_MAP_GENESIS-largeur))){bord=true;break;}
    x=a;z=b;
    if(arreter&&heurt)break;
  }
  return {x,z,heurt,bord,impact};
}

// Chercher le point libre le plus proche sur la même rive, sans traverser la scène à pied.
export function rappelVoiture(p:Point, obstacles:readonly Obstacle[]) {
  for (const distance of [0,2,3.8,5.6,7.4,9.2]) {
    const n=distance===0?1:24;
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      const place={x:p.x+distance*Math.sin(a),z:p.z+distance*Math.cos(a)};
      const r=rayon(place);
      if(sol(p)===0?r>46.8:r<56||r>RAYON_MAP_GENESIS-2)continue;
      if(obstacles.every(o=>Math.hypot(place.x-o.x,place.z-o.z)>o.r+1.93))return place;
    }
  }
  return null;
}
