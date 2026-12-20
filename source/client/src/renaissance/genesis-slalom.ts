export const longueur=542;
export const ligne=(s:number)=>Math.sin(s*.036)*9+Math.sin(s*.062)*3;
export const pente=(s:number)=>-s*.198+Math.sin(s*.052)*.97;
export const portes=[-1,1,1,-1,0,1,-1,-1,1,0,-1,1,0,1].map((x,i)=>({s:30+36*i,x:x*2.7}));

export function depart(){
  return {s:0,x:1,v:13,t:0,cap:1,prises:0,boost:0,manque:0,arrive:false};
}
export function glisser(a:ReturnType<typeof depart>,dt:number){
  if(a.arrive)return;
  a.t+=dt;
  a.x+=Math.max(-10*dt,Math.min(10*dt,a.cap-a.x));
  a.v+=(18.8+Math.min(4.8,a.prises*.54)+(a.boost>0?7:0)-(Math.abs(a.x)>4.4?7:0)-a.v)*(1-Math.exp(-dt*2));
  const avant=a.s;
  a.s=Math.min(longueur,a.s+a.v*dt);
  a.boost=Math.max(0,a.boost-dt);a.manque=Math.max(0,a.manque-dt);
  for(const g of portes)if(avant<g.s&&a.s>=g.s){
    if(Math.abs(g.x-a.x)<1.53){a.prises++;a.boost=1.14;}
    else a.manque=.55;
  }
  a.arrive=a.s>=longueur;
}
export function rival(t:number){return 21.9*t+2.6*Math.sin(t*1.52);}
