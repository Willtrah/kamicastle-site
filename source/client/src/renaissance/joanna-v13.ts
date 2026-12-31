import {equipement} from './genesis-equipement';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

function monture(){
  const g=new T.Group();
  const or=new T.MeshStandardMaterial({color:0xc9a568,roughness:.33,metalness:.48});
  const verre=new T.MeshStandardMaterial({color:0x151323,roughness:.21,metalness:.33});
  for(const cote of [-1,1]){
    const f=new T.Group();g.add(f);f.position.x=cote*.034;f.rotation.y=cote*.21;
    const cercle=new T.Mesh(new T.TorusGeometry(.028,.0016,7,36),or);
    cercle.scale.y=.82;
    const lens=new T.Mesh(new T.SphereGeometry(1,28,12),verre);
    lens.scale.set(.028,.023,.004);f.add(cercle,lens);
    const branche=new T.Mesh(new T.BoxGeometry(.0025,.003,.085),or);
    branche.position.set(.063*cote,.009,-.047);g.add(branche);
  }
  const pont=new T.Mesh(new T.BoxGeometry(.019,.0024,.0025),or);
  pont.position.set(0,.005,.006);g.add(pont);
  g.position.set(0,1.552,.123);return g;
}

function couronneRoi(){
  const g=new T.Group();
  const or=new T.MeshStandardMaterial({color:0xdfc388,roughness:.3,metalness:.55});
  const gemme=new T.MeshStandardMaterial({color:0x3b8a7e,roughness:.25,metalness:.2});
  const anneau=new T.Mesh(new T.TorusGeometry(.085,.008,8,40),or);
  anneau.rotation.x=Math.PI/2;g.add(anneau);
  for(let i=0;i<5;i++){
    const a=(i/4-.5)*Math.PI*.95;
    const pointe=new T.Mesh(new T.ConeGeometry(.016,.075,6),or);
    pointe.position.set(Math.sin(a)*.085,.04,Math.cos(a)*.085);g.add(pointe);
    const pierre=new T.Mesh(new T.SphereGeometry(.009,10,8),gemme);
    pierre.position.set(Math.sin(a)*.088,.005,Math.cos(a)*.088);g.add(pierre);
  }
  g.rotation.x=-.26; // assise reculée inclinée, dégage frange et lunettes
  return g;
}
// Repère du buste, en mètres. Aux épaules, le dos du GLB est à z=-0,111.
function capeJoanna(){
  const g=new T.Group(),colonnes=24,rangs=23;
  const tissu=new T.MeshStandardMaterial({roughness:.72,metalness:.06,vertexColors:true,side:T.DoubleSide});
  const geo=new T.PlaneGeometry(1,1,colonnes,rangs),pos=geo.getAttribute('position');
  const teintes:number[]=[],or=new T.Color(0xdfc388),soie=new T.Color(0x12574e);
  for(let i=0;i<pos.count;i++){
    const u=i%(colonnes+1)/colonnes,v=Math.floor(i/(colonnes+1))/rangs;
    const ourlet=u===0||u===1||v===1;
    teintes.push(...(ourlet?or:soie.clone().multiplyScalar(.78+.18*Math.cos(8*Math.PI*u))).toArray());
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(teintes,3));
  const pan=new T.Mesh(geo,tissu);pan.frustumCulled=false;g.add(pan);
  const broche=new T.MeshStandardMaterial({color:0xdfc388,metalness:.47,roughness:.31});
  for(const cote of [-1,1]){
    const agrafe=new T.Mesh(new T.OctahedronGeometry(.024),broche);
    agrafe.position.set(cote*.15,.401,-.112);g.add(agrafe);
  }
  function onduler(t:number,elan:number){
    for(let i=0;i<pos.count;i++){
      const u=i%(colonnes+1)/colonnes*2-1,v=Math.floor(i/(colonnes+1))/rangs;
      const pli=.016*Math.cos(u*4*Math.PI+v*.5);
      const vague=v*v*(.013+.033*elan)*Math.sin(7*v-t*3+u*1.7);
      const y=.404+.019*(1-u*u)-v*(.83-.13*elan)+.037*u*u*v;
      const z=-.126+.019*u*u-.052*Math.min(1,7*v)-v*(.18+elan*.28)+pli*v+vague;
      pos.setXYZ(i,u*(.167+v*.143),y,z);
    }
    pos.needsUpdate=true;geo.computeVertexNormals();
  }
  onduler(0,0);
  return {g,onduler};
}
export async function installer(node:T.Group,bassin:T.Group,buste:T.Group){
  const chargeur=new GLTFLoader();
  const charger=(nom:string)=>chargeur.loadAsync(import.meta.env.BASE_URL+nom);
  // En développement Vite sert le modèle source. La variante tactile est produite au build.
  const tactile=import.meta.env.PROD && window.matchMedia('(pointer: coarse)').matches;
  const original=()=>charger('joanna-v13.glb');
  const {scene}=await (tactile ? charger('joanna-v13-mobile.glb').catch(original) : original());
  const modele=new T.Group(), lunettes=monture();
  modele.scale.set(.94,1,.96); // Joanna amincie un petit peu, demande Nova5, hauteur inchangée.
  const cape=capeJoanna();let dernier=0,apparition=0;
  // Pondération continue des articulations de la silhouette en A.
  const os=[new T.Bone(),new T.Bone()];
  os[1]!.position.y=.94;os[0]!.add(os[1]!);os[1]!.add(cape.g);
  lunettes.position.set(0,1.552-.94,.123);os[1]!.add(lunettes); // Lunettes soudées au buste/tête : elles suivent la course, jamais détachées.
  const couronne=couronneRoi();couronne.position.set(0,1.68-.94,-.02);os[1]!.add(couronne);
  for(const s of [-1,1]){
    const hanche=new T.Bone(),genou=new T.Bone(),bras=new T.Bone(),coude=new T.Bone();
    hanche.position.set(s*.093,.83,0);genou.position.y=-.405;
    bras.position.set(s*.181,.404,0);coude.position.set(s*.137,-.238,0);
    os[0]!.add(hanche);hanche.add(genou);os[1]!.add(bras);bras.add(coude);
    os.push(hanche,genou,bras,coude);
  }
  modele.add(os[0]!);modele.updateMatrixWorld(true);
  const squelette=new T.Skeleton(os);
  scene.traverse(m=>{
    if(!(m instanceof T.Mesh))return;
    const geo=m.geometry,pos=geo.attributes.position,ids=[],poids=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),b=x<0?2:6;
      const bras=y>.675&&Math.abs(x)>.205+Math.max(0,1.27-y)*.06;
      const l=T.MathUtils.smoothstep;
      if(bras){
        const q=l(1.11-y,-.063,.062),h=l(1.386-y,0,.126);
        ids.push(1,b+2,b+3,0);poids.push(1-h,h*(1-q),h*q,0);
      }else if(y<.94){
        const q=l(.425-y,-.075,.075),h=l(.93-y,0,.19);
        ids.push(0,b,b+1,0);poids.push(1-h,h*(1-q),h*q,0);
      }else{
        const q=l(y,.94,1.18);ids.push(0,1,0,0);poids.push(1-q,q,0,0);
      }
    }
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(poids,4));
    const sk=new T.SkinnedMesh(geo,m.material);sk.bind(squelette,new T.Matrix4());
    sk.castShadow=true;sk.frustumCulled=false;modele.add(sk);
  });
  const parties=['Cuisse droite','Genou droit','Bras droit','Coude droit','Cuisse gauche','Genou gauche','Bras gauche','Coude gauche'].map(n=>bassin.getObjectByName(n)!);
  const maj=()=>{
    lunettes.visible=equipement('kami-solaires')!=='0';
    const maintenant=performance.now(),porte=equipement('kami-couronne-roi')==='1'&&equipement('kami-roi-vaincu')==='1';
    if(porte&&!couronne.visible)apparition=maintenant;
    couronne.visible=porte;
    const f=Math.min(1,(maintenant-apparition)/350);
    couronne.position.y=1.657-.94+.04*(1-f);
    couronne.scale.setScalar(.71*(1+.1*Math.sin(Math.PI*f)));
    cape.g.visible=equipement('kami-cape-ancree')==='1'&&parties[0]!.rotation.x> -1.12;
    if(cape.g.visible&&maintenant-dernier>=40){
      dernier=maintenant;
      cape.onduler(maintenant*.001,Math.min(1,Math.max(Math.abs(parties[0]!.rotation.x),Math.abs(parties[4]!.rotation.x))));
    }
    os[0]!.position.y=bassin.position.y-.962;
    os[1]!.rotation.copy(buste.rotation);
    parties.forEach((p,i)=>{
      os[i+2]!.rotation.copy(p.rotation);
      if(i%4===2)os[i+2]!.rotation.z-=Math.sign(p.position.x)*.46;
    });
  };
  maj();node.add(modele);return maj;
}
