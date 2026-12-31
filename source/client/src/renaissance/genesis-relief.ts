import * as T from 'three';
import {bloc, boule, groupe, plat, souder, tube, type Piece, tau} from './genesis-formes';

// Les pavés et les joints sont calculés une seule fois. La même dalle sert à toute la rocade.
export function dallage(route=false) {
  const toile=document.createElement('canvas');
  toile.width=toile.height=512;
  const c=toile.getContext('2d')!;
  c.fillStyle=route?'#45495b':'#223544';
  c.fillRect(0,0,512,512);
  let seed=3456;
  function alea(){seed=seed*16807%2147483647;return seed/2147483647;}
  if (!route) {
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*64,y=j*64;
      c.fillStyle='hsl('+(172+alea()*26)+' 30% '+(24+alea()*9)+'%)';
      c.fillRect(x+1,y+1,63,63);
      c.fillStyle='#cef8fc31';c.fillRect(x+1,y+1,62,1);c.fillRect(x+1,y+1,1,62);
    }
    c.strokeStyle='#e7c17880';c.lineWidth=1.5;
    c.translate(256,256);
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);c.beginPath();
      c.moveTo(-44,130);c.lineTo(0,240);c.lineTo(44,130);c.lineTo(0,40);c.closePath();c.stroke();
    }
    for(const r of [56,65,194,249]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke();}
  }
  const pixels=c.getImageData(0,0,512,512);
  for(let i=0;i<pixels.data.length;i+=4){
    const bruit=(alea()-.5)*(route?56:23);
    for(let j=0;j<3;j++)pixels.data[i+j]=pixels.data[i+j]!+bruit;
  }
  c.putImageData(pixels,0,0);
  const texture=new T.CanvasTexture(toile);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// Les montagnes sont un décor d’horizon. Elles suivent la caméra comme la voûte céleste.
export function cretes(p:Piece) {
  // Trois plans en un seul maillage. Les plis convergent au sommet,
  // une limite de neige irrégulière suit les couloirs rocheux en altitude.
  const geo=new T.BufferGeometry(), sommets:number[]=[],couleurs:number[]=[], indices:number[]=[];
  const base=new T.Color(),rang=288;
  for(let couche=0;couche<3;couche++){
    const depart=sommets.length/3, distance=126+couche*29;
    for(let i=0;i<rang;i++){
      const a=i*tau/rang, phase=a+couche*1.74;
      const crans=Math.abs(Math.sin(7*phase+.86*Math.cos(4*a)));
      const pli=Math.sin(47*a+2*Math.cos(15*phase));
      const h=7+couche*17+6*Math.cos(4*phase)-crans*(6+couche*8)+pli*2.7+Math.sin(21*phase)*3;
      const limite=Math.min(h-.25,22+3.4*Math.cos(23*a)+pli*3);
      const hauteurs=[-64,Math.min(h-18,limite-4),limite-2,limite,h];
      for(let j=0;j<5;j++){
        const r=distance+(j-2)*5+(1-j*.16)*10*pli+5*Math.sin(13*phase);
        const angle=a+.013*(4-j)*Math.sin(17*phase);
        sommets.push(r*Math.sin(angle),hauteurs[j]!,r*Math.cos(angle));
        const neige=h>limite+1&&j>=3;
        base.setHex(neige?(j===4?0xfff5dc:0xb8cede):[0x1e4b59,0x405273,0x6a7597][couche]!);
        base.multiplyScalar((.73+.24*Math.cos(phase*13)+.18*pli)*(.63+.12*j));
        couleurs.push(base.r,base.g,base.b);
        if(j>0){
          const k=depart+i*5+j, prochain=depart+((i+1)%rang)*5+j;
          indices.push(k-1,prochain-1,k,k,prochain-1,prochain);
        }
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(sommets,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(couleurs,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const montagne=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
  montagne.userData.sansOmbre=true;
  p.add(montagne);return montagne;
}
export function ecrin(p:Piece,forme:number,teinte:number) {
  const cour=groupe(p), or=0xe6a558, bronze=0x875536, nuit=0x16243f;
  const vitre=[0x265078,0x435979,0x146064,0x643457][forme]!;
  const n=[12,8,10,6][forme]!;
  tube(cour,nuit,0,.12,0,4.52,4.65,.24,24);
  tube(cour,or,0,.26,0,4.34,4.42,.09,24);
  tube(cour,vitre,0,.34,0,4.1,4.33,.16,24);
  tube(cour,nuit,0,2.4,0,3.54,3.8,4.1,n);
  for(const y of [.53,3.65,4.25]){
    tube(cour,bronze,0,y,0,3.87,3.9,.26,n);
    tube(cour,plat(teinte),0,y+.13,0,3.81,3.9,.05,n);
  }
  for(let j=0;j<n;j++){
    const pan=groupe(cour);
    pan.rotation.y=tau*j/n;
    bloc(pan,or,0,2.02,3.73,.19,3.2,.22);
    if(j){
      const fenetre=groupe(pan);
      fenetre.name='Vitrage';fenetre.rotation.y=Math.PI/n;
      for(const x of [-.35,0,.35]){
        bloc(fenetre,plat(x===0?0xffdea6:teinte),x,2.1,3.59,.23,1.58,.1);
        bloc(fenetre,nuit,x,2.56,3.67,.27,.09,.08);
      }
    }
  }
  // Portail, imposte et deux lanternes à la hauteur du regard.
  bloc(cour,nuit,0,2.17,3.88,2.67,3.9,.41);
  bloc(cour,plat(teinte),0,1.75,4.12,1.77,2.7,.1);
  boule(cour,plat(teinte),0,3.04,4.16,.89,.87,.075);
  bloc(cour,vitre,0,1.71,4.19,1.53,2.56,.075);
  for(const x of [-1.17,1.17]){
    tube(cour,or,x,2.11,4.14,.085,.12,3.52,8);
    tube(cour,plat(0xffdf9a),x,2.26,4.21,.12,.1,.79,8);
    bloc(cour,or,x*.48,1.75,4.24,.058,2.42,.04);
  }
  bloc(cour,or,0,1.75,4.24,.056,2.58,.04);
  bloc(cour,or,0,4.08,4.05,3.34,.14,.95);
  for(const s of [-1,1])bloc(cour,or,.65*s,4.32,4.17,1.55,.105,.34).rotation.z=-s*.32;
  // Quatre familles de toits, visibles avant les enseignes.
  const niveaux=[3,4,3,5][forme]!;
  for(let j=0;j<niveaux;j++){
    const r=3.45-j*(forme===1?.49:.24),y=4.5+1.62*j;
    tube(cour,vitre,0,y+.76,0,r-.1,r,1.55,n);
    tube(cour,nuit,0,y,0,r+.23,r+.44,.25,n);
    tube(cour,plat(teinte),0,y-.12,0,r+.44,r+.44,.045,n);
    for(let i=0;i<n;i++){
      const pan=groupe(cour);pan.rotation.y=tau*(i+.5)/n;
      const z=r*Math.cos(Math.PI/n);
      const lumiere=(i+3*j)%4===0?0x4d8196:(i+j)%3===0?teinte:0xffd791;
      bloc(pan,plat(lumiere),0,y+.82,z,.52*r*6/n,.84,.09);
      bloc(pan,nuit,0,y+.82,z+.06,.058,1,.05);
      bloc(pan,bronze,0,y+.82,z+.06,.58*r*6/n,.08,.05);
      bloc(pan,or,Math.sin(Math.PI/n)*r,y+.86,z,.095,1.45,.14);
    }
  }
  const haut=4.5+1.62*niveaux;
  const rayon=3.7-(niveaux-1)*(forme===1?.49:.24);
  tube(cour,or,0,haut,0,rayon,rayon+.19,.2,n);
  if(forme===0 || forme===2){
    boule(cour,forme===0?0x266a77:0x9c4567,0,haut,0,rayon-.08,forme===0?2.36:1.55,rayon-.08);
    for(let j=0;j<3;j++)tube(cour,or,0,haut+.3+j*.35,0,rayon-.16-j*.18,rayon-.16-j*.18,.06,24);
    if(forme===2)for(const x of [-2.7,2.7]){
      tube(cour,vitre,x,haut-.7,0,.53,.73,3.6,8);tube(cour,or,x,haut+2,0,0,.67,2.3,8);
    }
  } else {
    tube(cour,forme===1?or:nuit,0,haut+1.85,0,.25,rayon,3.75,n);
    for(let i=0;i<n;i++){
      const f=groupe(cour);f.rotation.y=tau*i/n;
      bloc(f,or,0,haut+1.87,(rayon+.25)/2,.1,Math.hypot(3.75,rayon-.25),.11).rotation.x=-Math.atan2(rayon-.25,3.75);
    }
  }
  tube(cour,or,0,haut+2,0,.04,.22,5.3,8);
  const pierre=new T.Mesh(new T.OctahedronGeometry(.55),plat(teinte));
  pierre.position.y=haut+4.72;cour.add(pierre);
  const vitrage=new T.Group();vitrage.name='Vitrage';
  const morceaux:T.Object3D[]=[];
  cour.traverse(o=>{if(o.name==='Vitrage')morceaux.push(o)});
  for(const morceau of morceaux)vitrage.attach(morceau);
  souder(vitrage);souder(cour);cour.add(vitrage);
  return cour;
}

export function panache(p:Piece) {
  const N=98;
  const geo=new T.BufferGeometry();
  const attribut=new T.BufferAttribute(new Float32Array(N*6),3);
  attribut.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',attribut);
  const couleurs=new Float32Array(N*6);
  for(let i=0;i<N;i++)couleurs.set([.03,.024,.015,1,.91,.72],6*i);
  geo.setAttribute('color',new T.BufferAttribute(couleurs,3));
  const mat=new T.LineBasicMaterial({transparent:true,opacity:.81,blending:T.AdditiveBlending,vertexColors:true,depthWrite:false});
  const lignes=new T.LineSegments(geo,mat);
  lignes.frustumCulled=false;
  p.add(lignes);
  return (t:number,puissance:number,teinte:number)=>{
    mat.color.setHex(teinte);
    for(let i=0;i<N;i++){
      const a=i*2.39996+t*.61;
      const v=(i*.349+t*(1.12+puissance*.45))%1;
      const y=v*2.22, r=(.43+.56*Math.sin(v*Math.PI)+.16*Math.sin(i))*(1+puissance*.18);
      const x=r*Math.cos(a),z=r*Math.sin(a)-v*puissance*2;
      attribut.setXYZ(i*2,x*.97,y-.09-v*.23,z-.1-puissance*.54);
      attribut.setXYZ(i*2+1,x,y,z);
    }
    attribut.needsUpdate=true;
  };
}
