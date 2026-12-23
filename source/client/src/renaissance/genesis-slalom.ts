export const longueur=542;
export const ligne=(s:number)=>Math.sin(s*.036)*9+Math.sin(s*.062)*3;
export const pente=(s:number)=>-s*.245+Math.sin(s*.052)*.97;
export const largeur=(s:number)=>s<18?3.5:2.50+.32*Math.cos(.081*s);
export const portes=[-1,1,1,-1,0,1,-1,-1,1,0,-1,1,0,1].map((x,i)=>({s:30+36*i,x:x*1.87}));
// Les mêmes coordonnées servent au maillage et à la réception de la luge.
export const vires=[{s:55,cote:1},{s:178,cote:-1},{s:312,cote:1},{s:423,cote:-1}];
export function balcon(s:number){
  const v=vires.find(r=>s>=r.s&&s<=r.s+83);
  if(!v)return null;
  const t=Math.max(0,(s-v.s-48)/35);
  const k=1-t*t*(3-2*t);
  return {x:v.cote*4.63*k,h:-4.85*k,r:1.53+.25*(1-k),fin:v.s+83};
}
export function depart(){
  return {s:0,x:1,v:13,t:0,cap:1,prises:0,boost:0,manque:0,arrive:false,
    h:0,vy:0,vol:false,branche:0,chutes:0,raccourcis:0,retour:0,dernier:0,roi:0,vRoi:19,xRoi:-1.2,chronoRoi:Infinity,chrono:Infinity};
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
  a.v+=(19.4+Math.min(5.2,a.prises*.61)+(a.boost>0?7.4:0)+(a.branche?11:0)-a.v)*(1-Math.exp(-dt*2));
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
      a.s=Math.max(0,Math.min(chuteS-5,a.roi)); // Jamais devant le Roi, jamais en avant du point de chute.
      if(a.roi-a.s>14)a.s=Math.min(a.roi-14,chuteS-1); // Rattrapage borné : au plus 14 m derrière le Roi.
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