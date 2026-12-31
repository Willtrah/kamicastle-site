import {parement} from './genesis-matieres';
import * as T from 'three';
import {boule,cercle,tore,trait} from './genesis-chateau';
import {bloc,forme,groupe,liberer,plat,souder,tau,tube} from './genesis-formes';

export const saisons = ['Jade','Sakura','Glace','Nexus'] as const;
export type Saison = typeof saisons[number];

export function tiare(){
  const g=new T.Group(),or=0xdfc388;
  cercle(g,or,0,0,0,.29,.025,24);
  for(let i=0;i<5;i++){
    const a=i*tau/5,x=.29*Math.sin(a),z=.29*Math.cos(a);
    const pic=groupe(g,x,0,z);pic.rotation.y=a;
    tube(pic,or,0,.09,0,.006,.11,.21,5).scale.z=.3;
    forme(pic,new T.OctahedronGeometry(.037),0x3b8a7e,0,.08,.03);
  }
  souder(g);g.name='Couronne';return g;
}

export function manchot(root:T.Object3D,x=0,z=0,roi=false){
  const p=groupe(root,x,0,z),blanc=0xe4dfd4,bleu=0x161e29;
  boule(p,bleu,0,.62,0,.46,.59,.42);
  boule(p,blanc,0,.59,.14,.408,.49,.33);
  boule(p,bleu,0,1.08,0,.418,.39,.39);
  for(const s of [-1,1]){
    boule(p,blanc,s*.14,1.08,.295,.185,.21,.115);
    boule(p,0x15122b,s*.144,1.1,.39,.054,.084,.031);
    boule(p,plat(0xffffff),s*.144+.008,1.13,.418,.015);
    boule(p,0xfaae43,s*.22,.08,.15,.159,.079,.26);
    if(!roi||s<0)boule(p,bleu,s*.51,.69,0,.136,.342,.136).rotation.z=s*.65;
  }
  boule(p,0xff9838,0,.986,.414,.13,.068,.134);
  cercle(p,0xdfc388,0,.86,0,.39,.074,32);
  bloc(p,0x1d3d39,-.25,.693,.36,.158,.39,.082).rotation.z=-.43;
  if(roi){
    p.name='Roi des Pingouins';
    tube(p,0x1d3d39,0,.73,-.09,.39,.57,.34,20);
    cercle(p,0xdfc388,0,.56,-.09,.56,.018,24);
  }
  souder(p);
  if(roi){
    const bijou=tiare();bijou.position.y=1.39;p.add(bijou);p.scale.setScalar(.87);
    const aile=boule(p,bleu,.59,.78,0,.11,.34,.12);
    aile.name='Salut';aile.rotation.z=.65;aile.position.set(.51,.69,0);
  }
  return p;
}

export function paysage(parent:T.Group,s:Saison,place?:{x:number;z:number;y:number;r:number}) {
  const root=groupe(parent),fixe=groupe(root),obstacles:{x:number;z:number;r:number;sommet:number}[]=[];
  let seed=127;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const danseurs:T.Group[]=[];
  const feu=plat(0xffcc75),bois=0x4a2336;
  // Les niveaux partagent les mêmes matrices, couleurs et matière.
  // Seul le maillage change, jamais le nombre ni la position des fleurs.
  function niveau(lod:T.LOD,original:T.InstancedMesh,geo:T.BufferGeometry,distance:number) {
    const loin=new T.InstancedMesh(geo,original.material,original.count);
    loin.instanceMatrix=original.instanceMatrix;
    loin.instanceColor=original.instanceColor;
    loin.userData.sansOmbre=original.userData.sansOmbre;
    loin.position.copy(lod.position).negate();
    lod.addLevel(loin,distance,.12);
  }
  function bosquet(x:number,z:number,k:number){
    const tronc=groupe(fixe,x,0,z);tronc.scale.setScalar(k);
    obstacles.push({x,z,r:.92*k,sommet:4.7*k});
    trait(tronc,bois,.43,[0,0,0],[-.25,1.7,.1],[.33,3,0],[-.26,4.55,.18]);
    for(let i=0;i<6;i++)trait(tronc,bois,.19,[Math.cos(i)*1.1,.02,Math.sin(i)],[-.3,1.3,0],[.15,2.38,.1]);
    const g=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.86}),12*80);
    const dummy=new T.Object3D();
    for(let i=0;i<12;i++){
      const a=i*2.39,r=i<8?3.32+rand():rand()*2.2,bx=Math.cos(a)*r,bz=Math.sin(a)*r,h=(i<8?4.3:6.14)+rand();
      trait(tronc,bois,.133,[0,2.25,0],[bx*.4,h*.58,bz*.38],[bx*.82,h*.74,bz*.75],[bx,h,bz]);
      trait(tronc,bois,.071,[bx*.4,h*.58,bz*.38],[bx*.6-.4,h*.83,bz*.9],[bx-.85,h+.15,bz+.63]);
      if(i%3===0){
        trait(tronc,bois,.017,[bx,h,bz],[bx,h-1.42,bz]);
        boule(tronc,feu,bx,h-1.42,bz,.18,.27,.18);
        cercle(tronc,bois,bx,h-1.62,bz,.12,.028,16);
      }
      for(let j=0;j<80;j++){
        const angle=rand()*tau,l=2.1*Math.sqrt(rand()),dy=rand()-.44;
        dummy.position.set(x+k*(bx+Math.cos(angle)*l),k*(h+dy*1.35-l*.22),z+k*(bz+Math.sin(angle)*l));
        dummy.rotation.set(rand()*.48,rand()*6,rand()*.35);dummy.scale.set(.74,.37,.57).multiplyScalar(k*(.35+rand()*.86)); dummy.updateMatrix();
        g.setMatrixAt(i*80+j,dummy.matrix);
        g.setColorAt(i*80+j,new T.Color(0xc32967).lerp(new T.Color(0xffddd8),Math.min(1,dy+.38+rand()*.18)));
      }
    }
    // Même distribution et mêmes couleurs à toute distance. Au-delà de la
    // canopée, trois quarts des triangles de chaque bouquet deviennent inutiles.
    const couronne=new T.LOD();
    couronne.position.set(x,5.25*k,z);
    const feuillage=new T.IcosahedronGeometry(1.095,0);
    // Garder les normales radiales des bouquets proches, y compris au niveau 0.
    feuillage.setAttribute('normal',feuillage.getAttribute('position').clone());
    feuillage.normalizeNormals();
    g.position.copy(couronne.position).negate();
    couronne.addLevel(g,0);
    niveau(couronne,g,feuillage,8.5*k);
    const horizon=new T.OctahedronGeometry(1.24);
    horizon.setAttribute('normal',horizon.getAttribute('position').clone());
    horizon.normalizeNormals();
    niveau(couronne,g,horizon,30*k);
    root.add(couronne);
    // Fleurs étoilées, regroupées sur les bords sous la canopée.
    const petale=new T.CircleGeometry(1,5);
    // Même pentagone, éventail ancré sur un bord plutôt qu'au centre.
    petale.setIndex([1,2,3,1,3,4,1,4,5]);
    const fleurs=new T.InstancedMesh(petale,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.77}),960*3);
    const axe=new T.Vector3(), echelle=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4();
    for(let i=0;i<960;i++){
      g.getMatrixAt(i,m);m.decompose(axe,q,echelle);
      for(let j=0;j<3;j++){
        const a=2.094*j+i*1.47;
        dummy.position.set(axe.x+echelle.x*Math.cos(a),axe.y-.54*echelle.y,axe.z+echelle.z*Math.sin(a));
        dummy.scale.set(.124,.176,.136).multiplyScalar(k*(.62+.42*Math.cos(i)));
        dummy.rotation.set(Math.sin(5*i),a,1.3*a);dummy.updateMatrix();
        fleurs.setMatrixAt(3*i+j,dummy.matrix);
        fleurs.setColorAt(3*i+j,new T.Color([0xffc7cf,0xff6694,0xffece4][j]!));
      }
    }
    const floraison=new T.LOD();
    floraison.position.copy(couronne.position);
    fleurs.position.copy(couronne.position).negate();
    fleurs.userData.sansOmbre=true;
    floraison.addLevel(fleurs,0);
    const eclat=new T.CircleGeometry(1.28,3);
    eclat.setIndex([1,2,3]);
    niveau(floraison,fleurs,eclat,14*k);
    root.add(floraison);
    // Roses en spirale autour du pied, avec une seule géométrie pour tous les pétales.
    const roses=new T.InstancedMesh(new T.IcosahedronGeometry(.137,0),new T.MeshLambertMaterial(),30*13);
    for(let i=0;i<30;i++){
      const a=i*2.4,r=.67+rand()*.57,h=.31+rand()*.52;
      for(let j=0;j<13;j++){
        const t=j*2.4,m=j*.014;
        dummy.position.set(x+Math.cos(a)*r+Math.cos(t)*m,j<12?h-m:.19,z+Math.sin(a)*r+Math.sin(t)*m);
        dummy.rotation.set(.37,t,.82);dummy.scale.set(1,.87,.38);if(j===12)dummy.scale.set(1.6,2.5,1.4);
        dummy.updateMatrix();roses.setMatrixAt(i*13+j,dummy.matrix);
        roses.setColorAt(i*13+j,new T.Color(j===12?0x387966:j<6?0xa51243:i%3===0?0xffab9b:0xf84979));
      }
    }
    const parterre=new T.LOD();
    parterre.position.set(x,.5,z);
    roses.position.copy(parterre.position).negate();
    roses.userData.sansOmbre=true;
    parterre.addLevel(roses,0);
    niveau(parterre,roses,new T.OctahedronGeometry(.16),10);
    root.add(parterre);
  }

  if(s==='Sakura'){
    bosquet(-8,-6.8,1.34);bosquet(8,-7.3,1);bosquet(-20,11,.93);bosquet(19,14,1.28);
    // Le portique laisse toute la largeur de l’allée aux voitures.
    const porte=groupe(fixe,0,0,-12);
    for(const c of [-1,1]){
      obstacles.push({x:c*4.1,z:-12,r:.38,sommet:7.15});
      tube(porte,0xb12e36,c*4.1,3.2,0,.24,.31,6.4);tube(porte,bois,c*4.1,.44,0,.36,.39,.87);
      for(const h of [1,4.9,6.14])cercle(porte,feu,c*4.1,h,0,.29,.047,28);
      for(let j=0;j<3;j++){
        const x=c*(3-j*.65);
        trait(porte,bois,.018,[x,5.25,0],[x,4.8-j*.21,0]);
        boule(porte,feu,x,4.6-j*.21,0,.19,.28,.19);
      }
    }
    bloc(porte,0xca303e,0,5.24,0,10.7,.28,.28);
    for(const h of [6.24,6.57])trait(porte,h>6.3?bois:0xf54746,.23,[-6.3,h+.5,0],[-4,h,0],[0,h-.05,0],[4,h,0],[6.3,h+.5,0]);
    bloc(porte,0x701f39,0,5.43,.2,1.18,1.6,.19);tore(porte,feu,0,5.48,.33,.41,.031);
  }
  if(s==='Glace'){
    const dome=groupe(fixe,-8,0,-7.9);dome.rotation.y=.52;
    obstacles.push({x:-8,z:-7.9,r:3.64,sommet:4.2},{x:-6,z:-4.26,r:1.55,sommet:2.55});
    const bleu=[0xacdbf2,0xd1efff,0x93caec,0xfaf9ff];
    boule(dome,0x5480ae,0,0,0,3.39,3.85,3.39);
    for(let row=0;row<10;row++){
      const y=.2+row*.39,r=3.51*Math.sqrt(1-(y/3.95)**2),n=Math.ceil(6*r);
      for(let j=0;j<n;j++){
        const a=tau*(j+row*.5)/n;
        bloc(dome,bleu[(j+row*2)%4]!,r*Math.sin(a),y,r*Math.cos(a),r*tau/n-.021,.36,.45).rotation.set(-Math.asin(y/3.95)*.84,a,0,'YXZ');
      }
    }
    for(let i=0;i<11;i++){
      const a=Math.PI*(i-5)/10;
      bloc(dome,0xe9f9ff,1.18*Math.sin(a),1.04+1.18*Math.cos(a),3.7,.352,.53,1.85).rotation.z=-a;
    }
    for(const c of [-1,1]) for(let i=0;i<3;i++)bloc(dome,0xd8f2ff,c*1.18,.18+i*.34,3.7,.52,.318,1.85);
    boule(dome,feu,0,1.02,4.48,.91,.93,.1);bloc(dome,feu,0,.5,4.48,1.78,1,.1);
    for(let j=0;j<3;j++){
      const x=j===0?-4.6:4.95+j*.92,z=j===0?-3.3:-5+j;
      danseurs.push(manchot(root,x,z,j===0));if(j)obstacles.push({x,z,r:.49,sommet:1.45});
    }

    for(let i=0;i<26;i++){
      const x=9+rand()*2.6,z=-8+rand()*5.4;
      const gemme=forme(fixe,new T.OctahedronGeometry(1),bleu[i%4]!,x,.1,z);
      gemme.scale.set(.74,2+rand()*4,.79);gemme.rotation.z=rand()-.45;
    }
    obstacles.push({x:10,z:-5,r:3.39,sommet:6.1});
  }
  const orrery=groupe(root,0,10,-16);
  if(s==='Nexus'){
    const sphere=forme(orrery,new T.IcosahedronGeometry(2.64,4),new T.MeshStandardMaterial({color:0x30156a,roughness:.23,metalness:.65}));
    sphere.rotation.x=.44;
    for(let j=0;j<5;j++){
      const halo=tore(orrery,plat([0xff93eb,0x84f5fe,0xffde90][j%3]!),0,0,0,3+j*.52,.028);
      halo.rotation.set(.5+j*.35,.25,j*.65,'ZYX');
      boule(halo,feu,3+j*.52,0,0,.112);
    }
    // Le globe métallique conserve sa matière physique, les cinq
    // orbites lumineuses partagent une transformation rigide.
    sphere.removeFromParent();
    souder(orrery);
    orrery.add(sphere);
    for(const c of [-1,1])for(let i=0;i<6;i++){
      const m=cercle(fixe,plat(c<0?0xff88cf:0x46ffff),c*3.35,.052+i*.018,1,1+i*.11,.015);
      m.scale.y=.8;
    }
  }
  souder(fixe);
  if(s==='Glace')parement(true)(fixe);
  const neige=s==='Glace',rose=s==='Sakura';
  const n=s==='Jade'?0:rose?560:900;
  const grain=new T.InstancedMesh(rose?new T.SphereGeometry(1,5,3):new T.OctahedronGeometry(1),plat(rose?0xffadd3:neige?0xeaffff:0x6eedff),n);
  const particules=Array.from({length:n},()=>[rand()*42-21,rand()*16,rand()*29-21,.44+rand(),rand()*tau] as const);
  if(n)root.add(grain);else {grain.geometry.dispose();grain.material.dispose();grain.dispose();}
  const pos=new T.Object3D();grain.frustumCulled=false;
  let marque=-100,rafale=-100;
  const cibles=neige?[
    {centre:new T.Vector3(-8,1.14,-7.9),r:3.72,action:'igloo'}
  ]:rose?[{centre:new T.Vector3(-8,5.9,-6.8),r:4.7,action:'fleurs'},{centre:new T.Vector3(8,4.7,-7.3),r:3.75,action:'fleurs'}]:[];
  // Si une construction de la nouvelle saison recouvre Joanna, présenter
  // le même décor dans un autre quartier. Tourner aussi ses collisions
  // et ses cibles, en gardant la marche du Roi en coordonnées du monde.
  if(place){
    const roi=neige?danseurs[0]:undefined;
    const emprises=roi?[...obstacles,{x:roi.position.x,z:roi.position.z,r:.52,sommet:1.55}]:obstacles;
    const angle=[0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4].find(a=>
      emprises.every(o=>place.y>o.sommet||Math.hypot(
        o.x*Math.cos(a)+o.z*Math.sin(a)-place.x,
        o.z*Math.cos(a)-o.x*Math.sin(a)-place.z
      )>o.r+place.r));
    if(angle){
      const fond=new T.Group();
      for(const enfant of [...root.children])if(enfant!==roi)fond.add(enfant);
      root.add(fond);fond.rotation.y=angle;
      const axe=new T.Vector3(0,1,0);
      for(const c of cibles)c.centre.applyAxisAngle(axe,angle);
      roi?.position.applyAxisAngle(axe,angle);
      for(const o of obstacles){
        const p=new T.Vector3(o.x,0,o.z).applyAxisAngle(axe,angle);
        o.x=p.x;o.z=p.z;
      }
    }
  }
  const contact=(ray:T.Ray)=>{
    for(const c of cibles)if(ray.intersectsSphere(new T.Sphere(c.centre,c.r))){
      if(c.action==='fleurs')rafale=marque;
      return c.action;
    }
  };
  return {roi:neige?danseurs[0]:undefined,root,obstacles,contact,animer(t:number){
    if(!n||Math.abs(t-marque)<.032)return;marque=t;
    danseurs.forEach((g,i)=>{if(!i)return;g.rotation.y=Math.sin(t*.81+i)*.51;g.rotation.z=Math.sin(t*3+i)*.092;g.position.y=.12*Math.max(0,Math.sin(t*3+i));});
    orrery.rotation.y=t*.27;
    const vent=rose?Math.max(0,1-(t-rafale)/3):0;
    particules.forEach(([x,y,z,v,a],i)=>{
      const h=(y+(neige?1.31:.72)*v*t)%16;
      pos.position.set(x+Math.sin(a+t*.71)*1.57+vent*6*Math.sin(a+t*4),s==='Nexus'?h:16-h,z);
      pos.rotation.set(t*v,a+t,Math.sin(t+a));pos.scale.set(rose?.064:.024,rose?.029:.024,rose?.01:.022).multiplyScalar(v*(1+vent*2));
      pos.updateMatrix();grain.setMatrixAt(i,pos.matrix);
    });grain.instanceMatrix.needsUpdate=true;
  },detruire(){root.removeFromParent();liberer(root);}};
}
