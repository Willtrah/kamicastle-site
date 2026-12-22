import * as T from 'three';
import {boule,tore,trait} from './genesis-chateau';
import {forme,groupe,plat,souder,tube,type Piece} from './genesis-formes';
import {profil,surface,type Point} from './genesis-sculpture';

// Coupé à moteur central. Les ailes, le flanc et les optiques partagent les mêmes sections.
export function coupe(node:Piece){
  const laque=new T.MeshPhysicalMaterial({color:0x079386,roughness:.27,metalness:.59,clearcoat:1,clearcoatRoughness:.11,side:T.DoubleSide});
  const verre=new T.MeshPhysicalMaterial({color:0x102536,roughness:.11,metalness:.38,clearcoat:1,side:T.DoubleSide});
  const carbone=new T.MeshStandardMaterial({color:0x151928,roughness:.42,metalness:.39,side:T.DoubleSide});
  const chrome=new T.MeshStandardMaterial({color:0xc2cec9,roughness:.26,metalness:.92});
  const led=plat(0xf6ffff),rouge=plat(0xff2045);
  const largeur=(t:number)=>profil(t,[.78,.924,.944,.892,.868,.88,.92,.905,.68]);
  const flanc=(t:number)=>profil(t,[.718,.81,.834,.753,.717,.732,.765,.71,.45]);
  const dz=(t:number)=>4.08*t-2.04;
  const arche=(t:number)=>.354-Math.abs(Math.abs(dz(t))-1.29);
  const bas=(t:number)=>arche(t)>0?.339+Math.sqrt(.354**2-(.354-arche(t))**2):.145;
  const caisse=(s:number,t:number,u:number):Point=> {
    const x=largeur(t),y=flanc(t),z=dz(t),r=bas(t);
    const arrondi=profil(u,[.943,.97,.966,.985,1,.987,.899,.66,.29,0]);
    const creux=profil(u,[0,0,.4,.7,.08,0,0,0,0,0])*Math.exp(-((z+.46)**2)/.124);
    const capot=profil(t,[.73,.79,.8,.76,.742,.715,.65,.56,.45]);
    return [s*(arrondi*x-.12*creux),profil(u,[r,r+.03,r+(y-r)*.36,r+(y-r)*.67,y-.048,y-.007,y+.013,capot+.014,capot,capot]),z];
  };
  const roues:T.Group[]=[];
  for(const s of [-1,1]){
    forme(node,surface(96,24,(u,v)=>caisse(s,u,v)),laque);
    for(const t of [0,1])forme(node,surface(24,7,(u,v)=>{
      const [x,y,z]=caisse(s,t,u);
      return [x,.144+v*(y-.144),z+(t?1:-1)*.067*Math.sin(v*Math.PI)];
    }),laque);
    // Vitrage continu, bord de toit, montants et déflecteur de porte.
    function bulle(t:number,v:number):Point{
      const k=Math.cos(v*Math.PI/2), z=-1.52+2.55*t;
      return [s*Math.sin(v*Math.PI/2)*profil(t,[.58,.707,.734,.748,.685,.63])*(1-.12*k),
        profil(t,[.786,.76,.742,.731,.709,.672])+profil(t,[.023,.209,.427,.466,.39,.18,0])*k**.68,z];
    }
    forme(node,surface(36,16,(u,v)=>bulle(u,v)),verre);
    forme(node,surface(18,12,(u,v)=>{
      const [x,y,z]=bulle(.275+u*.318,v*.61);return [x,y+.008,z];
    }),laque);
    for(const t of [.235,.618])trait(node,laque,.016,...Array.from({length:11},(_,i)=>bulle(t+(t<.5?-.15:.143)*i/10,i/10*.53+.47)));
    trait(node,chrome,.009,...Array.from({length:17},(_,j)=>bulle(.19+.76*j/16,.53)));
    trait(node,carbone,.029,[s*.862,.165,-.91],[s*.868,.142,0],[s*.856,.16,.91]);
    trait(node,carbone,.025,[s*.699,.78,.524],[s*.827,.84,.493]);
    boule(node,laque,s*.886,.854,.488,.123,.051,.08);
    boule(node,verre,s*.887,.856,.442,.1,.036,.044);
    const optique=(u:number,v:number):Point=>{
      const [x,y,z]=caisse(s,.862+.113*u,.636+u*.069+(v-.5)*(.008+.099*Math.sin(u*Math.PI)**.56));
      return [x,y+.009,z];
    };
    forme(node,surface(19,5,optique),carbone);
    for(const v of [.25,.61])trait(node,led,.011,...Array.from({length:12},(_,i)=>{
      const [x,y,z]=optique(.08+i*.077,v);return [x,y+.012,z] as Point;
    }));
    for(const z of [-1.29,1.29]){
      const roue=groupe(node,s*.783,.337,z);roues.push(roue);
      const gomme=new T.MeshStandardMaterial({color:0x11131b,roughness:.86});
      const pneu=tore(roue,gomme,0,0,0,.266,.069,48);
      pneu.rotation.y=Math.PI/2;pneu.scale.z=1.79;
      tube(roue,carbone,0,0,0,.27,.27,.19,48).rotation.z=Math.PI/2;
      const x=s*.112;
      tore(roue,chrome,x,0,0,.233,.011,44).rotation.y=Math.PI/2;
      tube(roue,chrome,x,0,0,.059,.059,.031,20).rotation.z=Math.PI/2;
      const jante=groupe(roue,x,0,0);
      for(let i=0;i<10;i++){
        const rayon=groupe(jante);rayon.rotation.x=i*Math.PI/5;
        trait(rayon,0xc0ad89,.012,[0,.034,0],[-s*.016,.15,.043],[0,.227,.025]);
      }
      souder(jante);
      // Disque et cerclage partagent le même alliage et la même rotation.
      const bagues=roue.children.filter((m):m is T.Mesh=>m instanceof T.Mesh && m.material===chrome);
      const ensemble=groupe(roue);
      for(const m of bagues){m.material=chrome.clone();ensemble.add(m)}
      souder(ensemble);
      for(const m of ensemble.children)if(m instanceof T.Mesh){
        m.material.dispose();
        m.material=new T.MeshStandardMaterial({vertexColors:true,metalness:.84,roughness:.27});
      }
      trait(node,carbone,.014,...Array.from({length:23},(_,i)=>{
        const t=(z+2.04+.353*Math.cos(Math.PI*i/22))/4.08;
        return [s*(largeur(t)*.953),bas(t),dz(t)] as Point;
      }));
    }
    boule(node,carbone,s*.534,.32,2.067,.181,.105,.05);
    boule(node,carbone,s*.471,.563,-2.083,.353,.078,.043);
    trait(node,rouge,.019,[0,.58,-2.112],[s*.51,.585,-2.131],[s*.749,.599,-2.105],[s*.831,.611,-1.928]);
    for(const j of [0,1])tube(node,chrome,s*(.467+.138*j),.231,-2.11,.064,.064,.15,22).rotation.x=Math.PI/2;
    trait(node,carbone,.029,[s*.5,.71,-1.94],[s*.548,.894,-1.997]);
  }
  boule(node,carbone,0,.299,2.09,.339,.117,.048);
  boule(node,carbone,0,.905,-2,.882,.029,.116);
  boule(node,carbone,0,.174,0,.832,.077,2.107);
  const volant=groupe(node,-.3,.81,.29);
  tore(volant,carbone,0,0,0,.146,.017);
  return {roues,volant};
}
