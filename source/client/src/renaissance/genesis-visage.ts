import * as T from 'three';
import {boule,forme,groupe,plat,souder,tore,tube,type Piece} from './genesis-formes';
import {profil,surface,type Point} from './genesis-sculpture';

const gauss=(x:number,y:number)=>Math.exp(-x*x-y*y);
const largeur=(y:number)=>profil(y,[.071,.234,.311,.339,.36,.359,.363,.353,.327,.258,.01]);
const profondeur=(y:number)=>profil(y,[.23,.312,.345,.359,.373,.382,.387,.374,.34,.262,.015]);
function relief(x:number,y:number){
  const u=Math.abs(x);
  return .068*gauss(x/.053,(y-.299)/.044)+.045*gauss(x/.039,(y-.375)/.105)
    +.027*gauss((u-.048)/.029,(y-.284)/.025)-.012*gauss(x/.047,(y-.257)/.024)
    +.019*gauss((u-.194)/.12,(y-.345)/.064)-.022*gauss((u-.141)/.099,(y-.445)/.057)
    +.014*gauss((u-.16)/.14,(y-.53)/.041)+.041*gauss(x/.133,(y-.185)/.072)+.041*gauss(x/.107,(y-.071)/.064);
}
function face(x:number,y:number){
  return profondeur(y)*Math.sqrt(Math.max(0,1-(x/largeur(y))**2))+relief(x,y);
}
export function sculpterPortrait(buste:Piece){
  const tete=groupe(buste,0,.574,.011), peau=groupe(tete);
  tete.name='Tête Joanna';
  peau.scale.set(.39,.363,.407);
  const couleurs:number[]=[];
  const visage=surface(148,90,(u,v)=>{
    const a=(u-.5)*Math.PI*2,x=Math.sin(a)*largeur(v),c=Math.cos(a),q=Math.abs(x);
    const teint=new T.Color(0xf3b293)
      .lerp(new T.Color(0xe86a65),.37*gauss((q-.2)/.085,(v-.335)/.061)+.18*gauss(x/.065,(v-.304)/.052))
      .lerp(new T.Color(0x753331),.52*gauss((q-.155)/.104,(v-.477)/.048)+.5*gauss((q-.04)/.034,(v-.274)/.013));
    couleurs.push(...teint.multiplyScalar(.84+.13*v+.09*c).toArray());
    return [x,v+.044*Math.exp(-v*18),profondeur(v)*c+(c>0?relief(x,v):-.033)];
  });
  visage.setAttribute('color',new T.Float32BufferAttribute(couleurs,3));
  forme(peau,visage,new T.MeshStandardMaterial({roughness:.75,vertexColors:true,envMapIntensity:.22}));
  const details=groupe(peau),yeux=groupe(peau,0,.438),meches=groupe(peau);
  for(const s of [-1,1]){
    const ligne=(q:number)=>.438+.012*q;
    const haut=(q:number)=>ligne(q)+.041*(1-q*q);
    const bas=(q:number)=>ligne(q)-.028*(1-q*q);
    const sclere=(q:number,y:number)=>face(s*(.139+.091*q),y)+.004+.015*(1-q*q);
    // L'iris est peint sur la même surface bombée que le blanc. Il reste sous la paupière.
    const tons:number[]=[];
    const lentille=surface(52,23,(u,v)=>{
      const q=2*u-1,x=s*(.139+.091*q),y=T.MathUtils.lerp(bas(q),haut(q),v);
      const dx=x-.132*s,dy=y-.445,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
      const couleur=new T.Color(r>.039?0xffefe3:r>.034||r<.018?0x191120:0x649582);
      if(r>.018&&r<.035)couleur.multiplyScalar(.95+.22*Math.sin(37*a)-dy*14);
      couleur.multiplyScalar(1-.55*v**4);
      if(Math.hypot(dx+.012,dy-.012)<.008||Math.hypot(dx-.013,dy+.011)<.004)couleur.setRGB(1.7,1.7,1.7);
      tons.push(...couleur.toArray());
      return [x,y-.438,sclere(q,y)];
    });
    lentille.setAttribute('color',new T.Float32BufferAttribute(tons,3));
    forme(yeux,lentille,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
    const ligneOeil=(sup:boolean)=>surface(31,2,(u,v)=>{
      const q=u*(sup?2.36:2)-1,x=s*(.139+.091*q),p=Math.min(q,1);
      const y=(sup?haut(p):bas(p))+(q-p)*.08+(v-.28)*Math.sin(Math.PI*u)**.52*(sup?.013+.012*u:.005);
      return [x,y-.438,sclere(p,y)+.006];
    });
    forme(yeux,ligneOeil(true),plat(0x22131e));forme(yeux,ligneOeil(false),0x6e3a32);
    forme(details,surface(28,2,(u,v)=>{
      const x=s*(.056+.212*u),y=.512+.033*Math.sin(u*2.9)+.012*u+(v-.5)*.032*Math.sin(.33+u*2.8)**.6;
      return [x,y,face(x,y)+.005];
    }),0x321f26);
    boule(details,0x793f36,.045*s,.278,face(.045,.278),.014,.005,.004);
    boule(details,0xf2ab88,.345*s,.366,.01,.05,.101,.049);
    tore(details,0xffd792,.356*s,.227,.098,.061,.006,26).rotation.y=s*.48;
    tube(details,plat(0x74ffdc),.356*s,.139,.099,.016,.001,.076,7);
    forme(details,surface(42,5,(u,v)=>{
      const q=2*u-1,x=.109*q;
      const y=.188+.019*q*q+.004*Math.cos(6*q)*(1-q*q)+v*(1-q*q)*(s>0?.019+.015*gauss((Math.abs(q)-.28)/.24,0):-.031);
      return [x,y,face(x,y)+.005+.012*Math.sin(v*Math.PI)*(1-q*q)];
    }),s>0?0xb6535e:0xf48589);
  }
  forme(details,surface(28,2,(u,v)=>{
    const q=2*u-1,x=.109*q,y=.188+.019*q*q+(.004*Math.cos(q*6)+(v-.5)*.007)*(1-q*q);
    return [x,y,face(x,y)+.009];
  }),0x8c4a49);
  souder(details);
  // Raie décentrée et mèches effilées le long de la nuque. Quelques reflets fins sur chaque ruban.
  const reflets:number[]=[];
  function mèche(points:Point[],r:number,i:number){
    const axe=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const g=surface(10,22,(u,v)=>{
      const p=axe.getPoint(v),large=r*(.44+.56*Math.sin(1.3+2*v))*Math.min(1,.018+(1-v)*6);
      const a=u*Math.PI*2;
      return [p.x+large*Math.cos(a),p.y+large*.56*Math.sin(a)*Math.max(0,1-4*v),p.z+large*.78*Math.sin(a)];
    });
    forme(meches,g,[0x231521,0x2d1f29,0x37242c,0x191521][i%4]!);
  }
  boule(meches,0x251821,0,.574,-.082,.417,.499,.41);
  for(let i=-9;i<=9;i++){
    const x=i*.042,h=Math.sin(i*1.7)*.069,z=x*x*1.04;
    mèche([[x*.17,1.033,-.124],[x*.87,.75,-.443+z],[x,.28,-.453+z],[x+.026,.02,-.48+z],
      [x*1.15,-.32+h,-.52+z],[x*1.19+.078*Math.sin(i),-.64+h,-.65+z]],.108,9+i);
  }
  for(const s of [-1,1])for(let i=0;i<14;i++){
    const j=i/13,z=.25-j*.48,x=.369+j*.06;
    mèche([[-.038,.986,.24-j*.44],[s*.158,1.02-.049*j,.274-.4*j],[s*.37,.811,z],
      [s*x,.53,z-.02],[s*(x+.035),.246,z-.055],[s*(x-.015),-.026,z-.074],
      [s*(x+.076),-.234,z-.063],[s*(x+.113*Math.sin(i*1.6)),-.503+.087*Math.cos(i),z-.17]],.082,i);
    if(i<5)mèche([[-.039,.98,.263],[s*.127,.959+i*.009,.336],[s*.31,.78,.28],
      [s*(.314+.011*i),.57,.246],[s*.328,.396,.226],[s*.387,.11,.271],[s*(.348+i*.011),-.248+.041*i,.405]],.026+i*.004,2+i);
  }
  forme(meches,surface(64,14,(u,v)=>{
    const a=3.36*(u-.5),f=(.10+.38*Math.cos(a));
    const b=f+(Math.PI/2-f)*v;
    return [.424*Math.sin(a)*Math.cos(b),.527+.535*Math.sin(b),.434*Math.cos(a)*Math.cos(b)+.01];
  }),0x241825);
  // Mèches de bordure plus fines, l'une passe devant la tempe.
  for(const s of [-1,1])for(let i=0;i<14;i++){
    const d=i*.009;
    mèche([[-.063,.939+d,.229],[-.038,.794+d,.38-.36*d],[s*.131,.742+d,.373-d*.55],
      [s*.252,.672+d,.309-d*.5],[s*.305,.542+d,.262-d*.42],
      [s*(s===1?.289:.343),.39+d,.246-d],[s*(s===1?.34:.392),.177-d,.288-d],
      [s*(.343+.054*Math.sin(i)),.076-i*.047,.381-d]],.022+.002*i,i%4);
  }
  souder(meches);
  for(const o of meches.children)if(o instanceof T.Mesh){
    const vs=o.geometry.getAttribute('position'),c=o.geometry.getAttribute('color');
    for(let i=0;i<vs.count;i++){
      const l=.91+.18*Math.cos(223*vs.getX(i)+Math.sin(7*vs.getY(i))*2+55*vs.getZ(i));
      reflets.push(c.getX(i)*l,c.getY(i)*l,c.getZ(i)*l);
    }
    o.geometry.setAttribute('color',new T.Float32BufferAttribute(reflets,3));
    o.material.dispose();o.material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.1});
  }
  return {tete,yeux,meches};
}
