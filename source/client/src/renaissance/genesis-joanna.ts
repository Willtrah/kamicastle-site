import { sculpterPortrait } from './genesis-visage';
import { surface, profil, type Point } from './genesis-sculpture';
import * as T from 'three';
import { bloc, forme, groupe, souder, tube, type Piece, type Tint, tau } from './genesis-formes';

const argent=0xd7dbe0, peau=0xefbc9f;
function matiere(nom:string, x:number,y:number, ton:number) {
  const mat = new T.MeshStandardMaterial({color:ton,side:T.DoubleSide,roughness:.82});
  mat.name=nom;
  if(typeof document==='undefined')return mat;
  const carte=(f:string)=>{
    const tex=new T.TextureLoader().load(import.meta.env.BASE_URL+'matieres/'+nom+'-'+f+'.webp');
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.repeat.set(x,y);tex.anisotropy=4;
    return tex;
  };
  mat.map=carte('BaseColor');mat.map.colorSpace=T.SRGBColorSpace;
  mat.normalMap=carte('NormalGL');mat.normalScale.set(.42,.42);
  mat.roughnessMap=carte('ORM');mat.aoMap=mat.roughnessMap;
  return mat;
}
function perle(p:Piece,c:Tint,x:number,y:number,z:number,r:number,h=r,d=r,n=7) {
  const m=forme(p,new T.SphereGeometry(1,n,Math.max(3,Math.floor(n*.64))),c,x,y,z);
  m.scale.set(r,h,d);
  return m;
}
function fil(p:Piece,c:Tint,r:number,...points:Point[]){
  return forme(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),points.length*2,r,4),c);
}
function finir(p:Piece,nom:string,metal=.38){
  souder(p);
  p.traverse(o=>{if(o instanceof T.Mesh){
    o.name=nom;o.material.dispose();
    o.material=new T.MeshStandardMaterial({vertexColors:true,metalness:metal,roughness:.36,side:T.DoubleSide});
  }});
}
function section(p:Piece,m:Tint,bas:number,haut:number,largeur:number[],epaisseur:number[],avance:number[],n=16,plis=0){
  return forme(p,surface(n,(largeur.length-1)*2,(u,v)=>{
    const a=tau*u, pli=plis*Math.sin(29*v+2*Math.cos(a))*Math.sin(v*Math.PI);
    return [(profil(v,largeur)+pli)*Math.sin(a),bas+v*(haut-bas),profil(v,avance)+(profil(v,epaisseur)+pli)*Math.cos(a)];
  }),m);
}
// Les profils du col et de la peau partagent exactement le même bord.
function encolure(buste:Piece,maille:Tint){
  const coupe=(a:number)=>{
    const c=Math.cos(a),e=Math.abs(Math.sin(a));
    const hauteur=.366+.132*T.MathUtils.smoothstep(e,.55,.92)+.014*e;
    return [.212*Math.sin(a),hauteur,(c>0?.137:.108)*c+.006] as Point;
  };
  const bords:Point[]=[];
  forme(buste,surface(36,16,(u,v)=>{
    const a=tau*u,c=Math.cos(a),col=coupe(a),r=profil(v,[.188,.17,.158,.165,.183,.199,.208,.214,.212]);
    const d=profil(v,[.123,.111,.105,.112,.127,.144,.158,.153,.137]);
    const plis=.004*Math.sin(31*v+3*Math.sin(a))*Math.max(0,1-v*1.7);
    return [(r+plis)*Math.sin(a),.13+v*(col[1]-.13),(d+plis)*c+.006-.029*Math.min(0,c)*v+.01*Math.max(c,0)*Math.sin(Math.PI*v)];
  }),maille).name='Maille côtelée · col carré';
  for(let i=0;i<=36;i++)bords.push(coupe(i*tau/36));
  fil(buste,0x211f24,.005,...bords);
  // Un décolleté plongeant à l'avant rejoint une section quasi circulaire au cou.
  function pointPeau(a:number,y:number):Point{
    const t=T.MathUtils.smoothstep(y,.362,.539);
    const largeur=T.MathUtils.lerp(.203,.062,T.MathUtils.smoothstep(y,.382,.544));
    const profondeur=T.MathUtils.lerp(Math.cos(a)>0?.137:.089,.065,t);
    return [Math.sin(a)*largeur,y,profondeur*Math.cos(a)+.006-.008*t];
  }
  const surfacePeau=(a:number,v:number):Point=>{
    const col=coupe(a),y=T.MathUtils.lerp(col[1],.597,v);
    const point=pointPeau(a,y),t=T.MathUtils.smoothstep(v,0,.185);
    return [T.MathUtils.lerp(col[0],point[0],t),y,T.MathUtils.lerp(col[2],point[2],t)];
  };
  const peauCol=forme(buste,surface(48,13,(u,v)=>surfacePeau(u*tau,v)),new T.MeshStandardMaterial({color:peau,side:T.DoubleSide,roughness:.72}));
  peauCol.name='Encolure et nuque';
  // Les feuilles sont des tracés courbes posés sur la surface, avec une nervure.
  const encre=groupe(buste);
  const bijoux=groupe(buste);
  for(const s of [-1,1]){
    const encrePoint=(u:number,v:number):Point=>{
      const a=s*(.245+u*.416);
      const q=surfacePeau(a,v);q[2]+=.0026;return q;
    };
    fil(encre,0x66544c,.0011,encrePoint(0,.073),encrePoint(.5,.158),encrePoint(1,.24));
    for(let i=0;i<5;i++){
      const centre=.23+i*.15, haut=i%2===0;
      const feuille=surface(2,5,(u,v)=>{
        const h=(u-.5)*Math.sin(Math.PI*v);
        return encrePoint(centre-.16*v+.113*h,.073+.167*centre+(haut?.082:-.093)*v+.054*h);
      });
      forme(encre,feuille,0x594a44);
    }
  }
  // Résoudre la hauteur de chaque maillon sur la coupe locale du décolleté.
  const sonde=new T.Raycaster();
  peauCol.updateWorldMatrix(true,false);
  function collier(angle:number, bas:number, marge:number): Point {
    const cos=Math.cos(angle);
    const hauteur=bas>.49?.515+.044*(1-Math.max(0,cos))-.016*Math.max(0,-cos):.552-(.552-bas)*Math.max(0,1-Math.abs(angle)/1.35)**1.34-.022*Math.max(0,-cos);
    const n=new T.Vector3(Math.sin(angle),0,cos);
    const cible=peauCol.localToWorld(new T.Vector3(0,hauteur,0));
    const origine=peauCol.localToWorld(n.clone().multiplyScalar(.4).setY(hauteur));
    sonde.set(origine,cible.sub(origine).normalize());
    const hit=sonde.intersectObject(peauCol,false)[0];
    const contact=hit?peauCol.worldToLocal(hit.point):new T.Vector3(...pointPeau(angle,hauteur));
    return contact.addScaledVector(n,marge).toArray();
  }
  const nacre=groupe(buste);
  const perles=Array.from({length:44},(_,i)=>collier(i*tau/44-Math.PI,.504,.006));
  for (const [x,y,z] of perles)perle(nacre,0xfff4e3,x,y,z,.006,.006,.006,5);
  finir(nacre,'Ras-de-cou · nacre',.1);
  for(const cote of [-1,1]){
    for (const bas of [.451,.411]) {
      const points=Array.from({length:25},(_,i)=>collier(cote*Math.PI*i/24,bas,.004));
      fil(bijoux,argent,.00185,...points);
    }
  }
  finir(encre,'Rameaux des clavicules',0);
  bloc(bijoux,argent,0,.435,.123,.0048,.032,.004).rotation.x=-.63;
  bloc(bijoux,argent,0,.439,.121,.021,.0046,.005);
  const contour:Point[]=[];
  for(let i=0;i<=24;i++){
    const a=tau*i/24;
    contour.push([.018*Math.sin(a)**3,.391+.00105*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)),.148+Math.cos(a)*-.002]);
  }
  const coeur=new T.Shape(contour.map(([x,y])=>new T.Vector2(x,y)));
  forme(bijoux,new T.ExtrudeGeometry(coeur,{depth:.003,bevelSegments:1,bevelSize:.001,bevelThickness:.001}),0x110e18,0,0,.145);
  fil(bijoux,argent,.002,...contour);
  fil(bijoux,argent,.0019,[0,.411,.144],[0,.406,.146],[0,.394,.149]);
  finir(bijoux,"Chaînes et pendentifs",.32);
  bijoux.name='Bijoux rapportés';

}
export function joannaGenesis(parent: Piece) {
  const node=groupe(parent), repli=groupe(node), bassin=groupe(repli,0,.962), buste=groupe(bassin);
  repli.visible=false; // Jamais l'ancien avatar en flash : visible seulement si la V1.3 échoue.
  let synchroniser:(()=>void)|undefined;
  if(typeof window!=='undefined' && typeof WebGL2RenderingContext!=='undefined'){
    import('./joanna-v13').then(async ({installer})=>{
      synchroniser=await installer(node,bassin,buste);
      repli.visible=false;
    }).catch(()=>{repli.visible=true});
  }
  node.name='Joanna';bassin.name='Bassin';buste.name='Buste Joanna';
  buste.scale.set(.93,1.065,.97);
  const maille=matiere('01-maille',2,1,0xffffff),jean=matiere('02-denim',1,1,0xffffff),cuir=matiere('03-cuir',1,1,0xffffff);
  encolure(buste,maille);
  section(bassin,jean,-.07,.166,[.177,.209,.211,.198,.174],[.099,.141,.151,.142,.124],[0,-.013,-.012,0,0],24);
  section(bassin,cuir,.113,.17,[.2,.195,.184],[.144,.139,.129],[0,0,0],24);
  const ceinture=groupe(bassin);
  bloc(ceinture,argent,0,.141,.142,.069,.046,.008);
  bloc(ceinture,0x251f24,0,.141,.148,.055,.033,.007);
  bloc(ceinture,argent,-.016,.14,.153,.034,.004,.004);
  for(const s of [-1,1]){
    for(const a of [.51,1.39,2.4])bloc(ceinture,0x394e61,s*.194*Math.sin(a),.14,.137*Math.cos(a),.018,.064,.012).rotation.y=s*a;
    fil(ceinture,0xb99769,.0019,[s*.076,.11,.134],[s*.126,.064,.112],[s*.196,.057,.044]);
    fil(ceinture,0xb28e66,.0018,[s*.041,.074,-.147],[s*.049,-.003,-.151],[s*.101,-.025,-.139],[s*.157,0,-.107],[s*.161,.066,-.095],[s*.041,.074,-.147]);
  }
  fil(ceinture,argent,.004,[-.108,.136,.121],[-.145,.009,.117],[-.195,-.046,.072],[-.224,-.004,.012],[-.213,.128,-.02]);
  finir(ceinture,'Ceinture · boucle et chaînette');
  const {tete,yeux,meches}=sculpterPortrait(buste);
  const membres=[-1,1].map(s=>{
    const jambe=groupe(bassin,s*.097),genou=groupe(jambe,0,-.444);
    jambe.name=s<0?'Cuisse droite':'Cuisse gauche';genou.name=s<0?'Genou droit':'Genou gauche';
    section(jambe,jean,-.468,.051,[.077,.083,.093,.109,.114,.11],[.077,.091,.108,.122,.136,.115],[.008,.003,0,-.004,-.01,-.01],16,.005);
    section(genou,jean,-.304,.042,[.089,.091,.092,.088,.086,.084,.077,.063],[.098,.089,.092,.091,.089,.086,.083,.062],[0,0,-.011,-.014,-.012,-.004,.006,0],16,.006);
    section(genou,cuir,-.5,-.29,[.076,.077,.077,.075,.067,.067,.076,.076],[.144,.148,.145,.12,.08,.075,.08,.077],[.065,.066,.065,.044,.007,0,0,0],18);
    const details=groupe(genou);
    const talon=tube(details,0x181619,0,-.495,.063,.08,.081,.045,20);talon.scale.z=1.89;
    for(let i=0;i<3;i++){
      const y=-.334-i*.044;
      const bride=tube(details,0x261f20,0,y,.003+i*.007,.074,.076,.024,14);bride.scale.z=1.12+i*.104;
      bloc(details,argent,s*.058,y,.062+i*.01,.03,.021,.007).rotation.y=s*.75;
      bloc(details,0x332d2c,s*.061,y,.065+i*.01,.019,.012,.007).rotation.y=s*.75;
    }
    for(let i=0;i<6;i++)bloc(details,0x111014,0,-.512,-.046+i*.044,.122,.011,.016);
    for(let i=0;i<4;i++)fil(details,0x342f30,.003,[-.031,-.331-i*.033,.08+i*.011],[0,-.34-i*.033,.09+i*.011],[.031,-.331-i*.033,.08+i*.011]);
    finir(details,'Semelle, lacets et boucles',.18);
    const bras=groupe(buste,s*.197,.454),coude=groupe(bras,0,-.282);
    bras.name=s<0?'Bras droit':'Bras gauche';coude.name=s<0?'Coude droit':'Coude gauche';
    bras.rotation.z=s*.103;
    section(bras,maille,-.304,.071,[.046,.055,.06,.065,.072,.077,.068,.015],[.05,.053,.065,.069,.081,.088,.071,.003],[0,0,-.002,0,0],14,.002);
    section(coude,maille,-.245,.027,[.043,.044,.043,.05,.058,.056,.045],[.047,.048,.045,.052,.059,.055,.043],[0,0,-.002],14,.003);
    const main=groupe(coude);
    perle(main,peau,0,-.27,0,.027,.057,.041,10);
    for(let j=0;j<4;j++){
      const z=-.029+.019*j,h=[.03,.039,.043,.039][j]!;
      perle(main,peau,-s*.005,-.303-h*.72,z,.011,h,.009,7).rotation.z=-s*.18;
      if(s===-1&&(j===1||j===3))tube(main,argent,.004,-.319,z,.0118,.0118,.005,8);
    }
    perle(main,peau,-s*.014,-.28,.04,.013,.036,.014,7).rotation.x=-.41;
    finir(main,s<0?'Main droite · bagues':'Main gauche',0);
    return {s,jambe,genou,bras,coude};
  });
  let phase = 0,
    allure = 0,
    respiration = 0;
  return {
    node,
    animer(delta: number, t: number, vitesse: number, vol = false, voiture = false, porteAuto = false, monte=false, sortie?:{appui:number;reception:number;cote:number}) {
      allure = T.MathUtils.damp(allure, voiture ? 0 : Math.min(vitesse / 2.5, 1), 12, delta);
      const course = voiture ? 0 : T.MathUtils.clamp((vitesse - 2.5) / 3, 0, 1);
      phase += delta * (7.4 + 4.25 * course) * allure;
      const bal = Math.sin(phase) * allure;
      bassin.position.y = voiture ? 0.72 : 0.962 + (monte ? .025 : vol ? 0.22 : Math.abs(bal) * 0.042) + Math.sin(2 * t) * 0.005;
      buste.rotation.set(porteAuto ? 0 : voiture ? .08 : vol ? .43*allure : .086*allure+.135*course, voiture || vol ? 0 : -.125*bal, voiture || vol ? 0 : .028*bal);
      tete.rotation.set(
        -0.05 * allure + Math.sin(t * 2) * 0.018,
        0.124 * bal + 0.08 * Math.sin(t * 0.962),
        0.024 * Math.sin(t),
      );
      yeux(Math.max(0, Math.cos(t*1.6 + 2.8))**150);
      meches.rotation.x=.021*Math.sin(t*2.7)+.07*allure;
      meches.rotation.z=.038*bal;
      respiration += delta;
      for(const {bras,s} of membres)bras.position.x=s*(.2+.006*allure);
      buste.scale.z=.97+.008*Math.sin(respiration*2.7);
      for (const { s, jambe, genou, bras, coude } of membres) {
        jambe.rotation.x = voiture ? -1.18 : monte ? -.15-s*.14 : vol ? -0.55 - s * 0.12 : bal * s * T.MathUtils.degToRad((48 + 30 * course) / 2) - allure * 0.09;
        genou.rotation.x = voiture ? 1.28 : monte ? .27 : vol ? 0.95 : (0.68 + 0.54 * course) * Math.max(0, s * Math.cos(phase)) * allure;
        bras.rotation.x = porteAuto ? -Math.PI : voiture ? -0.92 : vol ? -0.35 : -s * bal * (0.46 + 0.28 * course);
        bras.rotation.z = s * (porteAuto ? .23 : voiture ? 0.34 : monte ? .58+.25*Math.sin(t*2) : vol ? 0.95 : 0.095 + 0.034 * Math.sin(t * 2) + course * 0.13);
        coude.rotation.x = porteAuto ? .16 : voiture ? -0.42 : -0.14 - allure * (0.34 + course * 0.72);
      }
      if(sortie){
        // Appui latéral du bras intérieur puis absorption du poids par les deux jambes.
        const {appui,reception,cote}=sortie;
        bassin.position.y=.962-.112*appui-.175*reception;
        buste.rotation.set(.28*appui+.39*reception,-.3*cote*appui,.34*cote*appui);
        for(const {s,jambe,genou,bras,coude} of membres){
          const interieur=s===-cote;
          jambe.rotation.x=-(interieur?.5:1.04)*appui-.59*reception;
          genou.rotation.x=(interieur?1.22:1.53)*appui+1.24*reception;
          bras.rotation.z=s*(.11+(interieur?.63:1.25)*appui+.43*reception);
          bras.rotation.x=(interieur?.32:-.55)*appui-.42*reception;
          coude.rotation.x=-.16-.37*(appui+reception);
        }
      }
      synchroniser?.();
    },
  };
}
