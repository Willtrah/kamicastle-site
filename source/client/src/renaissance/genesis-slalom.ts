export const longueur=542;
// Deux demi-cercles reliés par deux lignes droites. Le départ ferme le sprint final.
export function circuit(s:number,x=0){
 const demi=longueur/2, droit=102, r=(demi-droit)/Math.PI;
 const t=((s%longueur)+longueur)%longueur, retour=t>=demi, u=t%demi;
 const angle=Math.max(0,u-droit)/r;
 const dx=(r+x)*Math.cos(angle),dz=Math.min(u,droit)+(r+x)*Math.sin(angle);
 return {x:retour?-dx:dx,z:retour?dz-droit:-dz,angle:angle+(retour?Math.PI:0)};
}
export const ligne=(s:number)=>Math.sin(s*4*Math.PI/longueur)*2.5;
export const pente=(s:number)=>-Math.sin(s*6*Math.PI/longueur)*2.6;
export const largeur=(s:number)=>4.12+1.68*Math.max(0,1-Math.min(s,longueur-s)/26);
export const cadence=2.425;
export const portes=[-1,1,1,-1,0,1,-1,-1,1,0,-1,1,0,1].map((x,i)=>({s:30+36*i,x:x*1.87}));
// Les mêmes coordonnées servent au maillage et à la réception de la luge.
export const vires=[{s:55,cote:1},{s:178,cote:-1},{s:312,cote:1},{s:423,cote:-1}];
export function balcon(s:number){
  const v=vires.find(r=>s>=r.s&&s<=r.s+83);
  if(!v)return null;
  const t=Math.max(0,(s-v.s-48)/35);
  const k=1-t*t*(3-2*t);
  return {x:v.cote*5.65*k,h:-4.85*k,r:1.65+.25*(1-k),fin:v.s+83};
}
export function depart(){
  return {s:0,x:1,v:13,t:0,cap:1,prises:0,boost:0,manque:0,arrive:false,
    h:0,vy:0,vol:false,branche:0,chutes:0,raccourcis:0,retour:0,dernier:0,dernierRoi:0,roi:0,vRoi:19,xRoi:-1.2,chronoRoi:Infinity,chrono:Infinity};
}
// Le Roi vise la porte suivante et freine avant les courbes. Pas de téléportation du rival.
type Course=ReturnType<typeof depart>;
function avancerRoi(a:Course,dt:number){
 const s=a.roi,virage=Math.abs(ligne(s+9)+ligne(s-9)-2*ligne(s));
 const but=portes.find(g=>g.s>s)?.x??0;
 a.xRoi+=Math.max(-8*dt,Math.min(8*dt,but-a.xRoi));
 const propulsion=(s>450?3.2:s<72?1.5:0)+(s%108<19?2.45:0);
 a.vRoi+=(25.4+propulsion-1.42*virage-a.vRoi)*(1-Math.exp(-dt*3.2));
 // Quand la luge tombe du mauvais côté, le Roi freine pour la narguer.
 // Aucun recul ni saut de position. Une trajectoire vers un balcon reste une course normale.
 const rive=balcon(a.s);
 if(a.vol&&(!rive||Math.sign(rive.x)!==Math.sign(a.x)||a.h<rive.h)&&a.roi>a.s+8){
   a.vRoi=Math.min(a.vRoi,Math.max(13,a.v-6));
 }
 a.roi+=a.vRoi*dt;
 for(const g of portes)if(s<g.s&&a.roi>=g.s)a.dernierRoi=g.s;
 if(a.roi>=longueur&&s<longueur)a.chronoRoi=a.t+(longueur-s)/a.vRoi;
}
export function rival(t:number){
 const a=depart();
 for(let i=0;i<t;i+=1/120)avancerRoi(a,Math.min(1/120,t-i));
 return a.roi;
}
export function glisser(a:Course,dt:number){
 // Un pas court conserve le premier croisement lors d’une chute entre deux images.
 const n=Math.max(1,Math.ceil(dt*120));
 for(let k=0;k<n&&!a.arrive;k++)pasCourse(a,dt/n);
}
function pasCourse(a:Course,dt:number){
  avancerRoi(a,dt);
  a.t+=dt;
  a.retour=Math.max(0,a.retour-dt);
  const pas=(a.vol?6:9)*dt;
  a.x+=Math.max(-pas,Math.min(pas,a.cap-a.x));
  a.v+=(20.65+Math.min(3.75,a.prises*.44)+(a.boost>0?7.4:0)+(a.branche?11:0)-a.v)*(1-Math.exp(-dt*2));
  const avant=a.s;
  a.s=Math.min(longueur,a.s+a.v*dt);
  a.boost=Math.max(0,a.boost-dt);a.manque=Math.max(0,a.manque-dt);
  const voie=balcon(a.s);
  if(a.branche){
    const dx=(voie?.x??0)-(balcon(avant)?.x??0);
    a.x+=dx;a.cap+=dx;
    a.h=voie?.h??0;
    if(!voie||a.s>=a.branche){a.branche=0;a.boost=1.28;}
    else if(Math.abs(a.x-voie.x)>voie.r){a.branche=0;a.vol=true;}
   }else if(!a.vol&&a.s>=longueur-24){
    // L'entonnoir givré suit les bords visibles du portique, même stick en butée.
    const bord=largeur(a.s)-.46;
    a.x=Math.max(-bord,Math.min(bord,a.x));
    a.cap=Math.max(-bord,Math.min(bord,a.cap));
  }else if(!a.vol&&Math.abs(a.x)>largeur(a.s))a.vol=true;
  if(a.vol){
    const h0=a.h;
    a.vy-=22*dt;a.h+=a.vy*dt;
    if(voie&&h0>=(balcon(avant)?.h??voie.h)&&a.h<=voie.h&&Math.abs(a.x-voie.x)<=voie.r){
      a.h=voie.h;a.branche=voie.fin;a.vol=false;a.vy=0;a.raccourcis++;
      a.boost=1.66;
    }else if(a.h< -9.5||a.s>=longueur){
      // La chute coûte quelques mètres, jamais un retour au sommet. Pas de second bonus à une porte déjà franchie.
      const chuteS=a.s;
      a.s=Math.max(0,Math.min(chuteS-1,a.roi,Math.max(chuteS-5,a.roi-13.6)));
      a.x=a.cap=a.h=a.vy=0;a.vol=false;a.chutes++;a.retour=1.25;
      a.v=22;a.boost=1.4;

    }
  }
  if(!a.vol&&!a.branche){
    for(const g of portes)if(avant<g.s&&a.s>=g.s&&g.s>a.dernier){
      a.dernier=g.s;
      if(Math.abs(g.x-a.x)<1.22){a.prises++;a.boost=1.14;}
      else a.manque=.55;
    }
  }
  a.arrive=a.s>=longueur;
  if(a.arrive)a.chrono=a.t-dt+(longueur-avant)/a.v;
}