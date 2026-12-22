import * as T from 'three';
import {forme,groupe,plat,souder,tore,type Piece,type Tint,tau} from './genesis-formes';
import {surface,type Point} from './genesis-sculpture';
import data from './portrait-cc0.json';

function boule(p:Piece,c:Tint,x:number,y:number,z:number,r:number,h=r,d=r) {
  const m=forme(p,new T.SphereGeometry(1,r>.04?16:8,r>.04?8:4),c,x,y,z);
  m.scale.set(r,h,d);
  return m;
}
function trait(p:Piece,c:Tint,r:number,...pts:Point[]){
  return forme(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),pts.length*2,r,4),c);
}
// Portrait uniquement, adapté du maillage CC0 hm08. Les coordonnées sont quantifiées au 1/10000.
export function sculpterPortrait(buste:Piece){
  const tete=groupe(buste,0,.551,.01), pivot=groupe(tete,0,.16,0);
  tete.name='Tête Joanna';
  pivot.scale.set(.152,.136,.152);
  const ancre=groupe(pivot,0,-6.79,-.415);
  const geo=new T.BufferGeometry(),pts=data[0]!.map(v=>v*.0001),indices:number[]=[],c:number[]=[];
  for(let i=0;i<data[1]!.length;i+=4){
    const [a,b,d,e]=data[1]!.slice(i,i+4) as [number,number,number,number];
    indices.push(a,b,d,d,e,a);
  }
  for(let i=0;i<pts.length;i+=3){
    const x=Math.abs(pts[i]!),y=pts[i+1]!,z=pts[i+2]!;
    const poids=(cx:number,cy:number,rx:number,ry:number)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
    const couleur=new T.Color(0xefbc9f);
    if(z>.98){
      pts[i]!*=1+.083*poids(.45,6.21,.38,.29);
      pts[i+1]!+=.047*poids(.185,6.15,.09,.077);
      pts[i+2]!-=.06*poids(.015,6.46,.21,.23);
      pts[i+2]!-=.054*poids(0,6.18,.34,.15);
      couleur.lerp(new T.Color(0xe05f68),.33*poids(.405,6.51,.236,.14));
      couleur.lerp(new T.Color(0x671f34),.55*poids(.315,6.865,.166,.064));
      if(z>1.28)couleur.lerp(new T.Color(0xb35558),Math.min(1,1.8*poids(.008,6.176,.202,.083)));
    }
    couleur.multiplyScalar(.77+.23*T.MathUtils.smoothstep(y,5.48,6.13)).toArray(c,i);
  }
  const uv:number[]=[];
  for(let i=0;i<pts.length;i+=3)uv.push(.5+Math.atan2(pts[i]!,pts[i+2]!-.415)/tau,(pts[i+1]!-5.2)/2.84);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const peau=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,side:T.DoubleSide});
  const face=forme(ancre,geo,peau);face.name='Portrait · peau continue';
  const blanc=new T.MeshStandardMaterial({color:0xfff9f2,roughness:.24});
  const regard=groupe(ancre,0,6.79,1.115),ornements=groupe(ancre);
  const noir=0x25121f,argent=0xe0e4eb;
  const epees:T.Group[]=[];
  for(const s of [-1,1]){
    boule(regard,blanc,s*.288,0,0,.18,.171,.171);
    boule(regard,0x39362b,s*.282,.005,.154,.087,.09,.024);
    boule(regard,0x939362,s*.282,-.009,.166,.072,.077,.016);
    boule(regard,0x20161f,s*.282,.009,.176,.048,.056,.016);
    boule(regard,plat(0xfffcfa),s*.282-.025,.043,.194,.017);
    boule(regard,plat(0xf5ddb5),s*.282+.035,-.028,.19,.008);
    trait(ornements,noir,.013,[s*.138,6.775,1.294],[s*.263,6.862,1.304],[s*.39,6.857,1.283],[s*.482,6.823,1.245],[s*.518,6.87,1.212]);
    trait(ornements,noir,.016,[s*.155,6.983,1.39],[s*.31,7.023,1.368],[s*.444,7.023,1.297],[s*.544,6.96,1.192]);
    const bijou=groupe(ancre,s*.743,6.45,.978);
    bijou.name='Boucle épée en argent';
    bijou.scale.setScalar(.85);
    epees.push(bijou);
    tore(bijou,argent,0,-.045,0,.043,.011,14);
    trait(bijou,argent,.014,[0,-.078,0],[0,-.161,0],[0,-.236,0]);
    trait(bijou,argent,.017,[-.104,-.209,0],[0,-.183,0],[.104,-.209,0]);
    const lame=new T.OctahedronGeometry(1);
    forme(bijou,lame,0xc0c6d0,0,-.331,0).scale.set(.04,.177,.024);
    boule(bijou,0xf3f4fd,0,-.183,.017,.031);
    souder(bijou);
  }
  souder(regard);souder(ornements);
  const meches=groupe(ancre,0,7.94,.39);
  // Des rubans effilés suivent la raie et se recourbent sous les épaules.
  for(const s of [-1,1]) for(let i=0;i<20;i++){
    const f=i/19,a=.052+f*1.77;
    const fin=(f>.8?3.14:3.77)+.33*Math.sin(i*7+s)+.26*Math.sin(i*4.6);
    const corps=i%3===0?.955:1;
    const spline=new T.CatmullRomCurve3([
      new T.Vector3(s*.018,-.06-.58*(f-.46)**2+.015*Math.cos(i),-.68+1.48*f),
      new T.Vector3(s*(.27+.14*Math.sin(a)),-.012-.99*(f-.5)**2,-.86+1.72*f),
      new T.Vector3(s*.78*Math.sin(a)*corps,-.395-.24*f,-.97*Math.cos(a)+.006),
      new T.Vector3(s*.929*Math.sin(a)*corps,-1.16,-1.01*Math.cos(a)-.048),
      new T.Vector3(s*(.835*Math.sin(a)+.076*Math.sin(i)),-fin*.7,-.98*Math.cos(a)-.057),
      new T.Vector3(s*(1.21*Math.sin(a)+.17*Math.cos(i*13)),-fin+.23,-1.21*Math.cos(a)-.22*Math.cos(i))
    ]);
    const ribbon=surface(4,12,(u,v)=>{
      const p=spline.getPoint(v),w=(.169+.036*Math.cos(i*14))*Math.sin(Math.PI*(.17+.83*v))**.59;
      p.x+=s*.058*Math.sin(v*16+i*.36)*v;
      p.z+=.123*Math.sin(v*19-i*.41)*v*v;
      const r=w*Math.cos(2*Math.PI*u),depth=w*.48*Math.sin(2*Math.PI*u);
      const h=T.MathUtils.smoothstep(v,.18,.55);
      return [p.x+s*(h*r*Math.cos(a)+depth*Math.sin(a)),p.y+depth*(1-h),p.z+r*((1-h)+h*Math.sin(a))-h*depth*Math.cos(a)] as Point;
    });
    forme(meches,ribbon,[0x18161a,0x241f20,0x191619,0x131318,0x31282a][i%5]!);
  }
  // Calotte sous les mèches. Laisser le front dégagé.
  forme(meches,surface(24,12,(u,v)=>{
    const a=2*Math.PI*u,t=(1.664+.61*Math.cos(a))*v;
    return [.802*Math.sin(t)*Math.sin(a),1.039*Math.cos(t)-1.048,-1.031*Math.sin(t)*Math.cos(a)+.035];
  }),0x161519);
  // Mèches de bordure qui suivent la tempe sans masquer les yeux.
  for(const s of [-1,1])for(let i=0;i<8;i++){
    const f=i/8;
    const guide=new T.CatmullRomCurve3([
      new T.Vector3(s*.026,-.197,.801-f*.63),
      new T.Vector3(s*.326,-.363+f*.26,1.035-f*.41),
      new T.Vector3(s*.644,-.927+.37*f,.828-f*.25),
      new T.Vector3(s*.746,-1.31,.496-f*.48),
      new T.Vector3(s*(.907+.135*f),-2.116-f*.31,.515-f*.36),
      new T.Vector3(s*(.851+.236*Math.sin(i)), -3.23+.46*Math.sin(i),1.038-f*.32+.115*Math.sin(i*12))
    ]);
    forme(meches,surface(4,12,(u,v)=>{
      const p=guide.getPoint(v),w=.121*(1-.98*v**2),a=u*2*Math.PI;
      p.x+=s*.094*Math.sin(v*14+i*.22)*v;
      p.z+=.148*Math.sin(v*15+i*.33)*v;
      return [p.x+w*Math.cos(a),p.y+w*Math.sin(a)*(1-v),p.z+w*Math.sin(a)] as Point;
    }),[0x211b1b,0x15141a,0x282328][i%3]!);
  }
  // Frange rideau. Les pointes se séparent au-dessus des sourcils.
  for(const s of [-1,1]) for(let i=0;i<6;i++) {
    const f=i/6;
    const guide=new T.CatmullRomCurve3([
      new T.Vector3(s*.008,-.094,.44+f*.317),
      new T.Vector3(s*(.19-.11*f),-.179-f*.1,.902),
      new T.Vector3(s*(.514-.29*f),-.463-f*.32,1.079),
      new T.Vector3(s*(.729-.302*f),-.75-f*.30,1.008),
      new T.Vector3(s*(.849-.243*f),-1.144-.352*f,.676)
    ]);
    forme(meches,surface(4,11,(u,v)=>{
      const p=guide.getPoint(v),w=(.066+.023*Math.cos(i))*(1-.982*v**2),a=u*tau;
      return [p.x+s*w*Math.cos(a),p.y+w*Math.cos(a),p.z+.64*w*Math.sin(a)] as Point;
    }),[0x1e1b1e,0x231e21,0x161618][i%3]!);
  }
  souder(meches);
  meches.traverse(o=>{if(o instanceof T.Mesh)o.material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.63,vertexColors:true});});
  function yeux(clignement:number){
    regard.scale.y=1-.23*clignement;
    for(const [i,e] of epees.entries())e.rotation.z=.045*Math.sin(performance.now()*.003+i);
  }
  return {tete,yeux,meches};
}
