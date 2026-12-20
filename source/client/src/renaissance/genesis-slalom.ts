export const longueur=542;
export const ligne=(s:number)=>Math.sin(s*.036)*9+Math.sin(s*.062)*3;
export const pente=(s:number)=>-s*.245+Math.sin(s*.052)*.97;
export const largeur=(s:number)=>s<18?3.5:2.79+.31*Math.cos(.081*s);
export const portes=[-1,1,1,-1,0,1,-1,-1,1,0,-1,1,0,1].map((x,i)=>({s:30+36*i,x:x*1.87}));
// Les mêmes coordonnées servent au maillage et à la réception de la luge.
export const vires=[{s:55,cote:1},{s:178,cote:-1},{s:312,cote:1},{s:423,cote:-1}];
export function balcon(s:number){
  const v=vires.find(r=>s>=r.s&&s<=r.s+83);
  if(!v)return null;
  const t=Math.max(0,(s-v.s-48)/35);
  const k=1-t*t*(3-2*t);
  return {x:v.cote*4.63*k,h:-4.85*k,r:1.26+.42*(1-k),fin:v.s+83};
}
export function depart(){
  return {s:0,x:1,v:13,t:0,cap:1,prises:0,boost:0,manque:0,arrive:false,
    h:0,vy:0,vol:false,branche:0,chutes:0,raccourcis:0,retour:0,dernier:0,ecart:0};
}
export function rival(t:number){return 21.9*t+2.6*Math.sin(t*1.52);}
export function glisser(a:ReturnType<typeof depart>,dt:number){
  if(a.arrive)return;
  a.t+=dt;
  a.retour=Math.max(0,a.retour-dt);
  const pas=(a.vol?6:9)*dt;
  a.x+=Math.max(-pas,Math.min(pas,a.cap-a.x));
  a.v+=(18.8+Math.min(4.8,a.prises*.54)+(a.boost>0?7:0)+(a.branche?11:0)-a.v)*(1-Math.exp(-dt*2));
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
    if(voie&&h0>voie.h&&a.h<=voie.h&&Math.abs(a.x-voie.x)<=voie.r){
      a.h=voie.h;a.branche=voie.fin;a.vol=false;a.vy=0;a.raccourcis++;
      a.boost=1.66;
    }else if(a.h< -12||a.s>=longueur){
      // La chute coûte quelques mètres, jamais un retour au sommet. Pas de second bonus à une porte déjà franchie.
      a.s=Math.min(a.s-1,Math.max(a.dernier,Math.min(a.s-4,rival(a.t)-a.ecart-13)));
      a.s=Math.max(0,a.s);
      a.x=a.cap=a.h=a.vy=0;a.vol=false;a.chutes++;a.retour=1.25;
      a.v=22;a.boost=1.4;
      if(rival(a.t)-a.ecart<longueur)a.ecart=Math.max(a.ecart,rival(a.t)-a.s-14);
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
}