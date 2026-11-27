// Même maquette et mêmes caméras que WebGL. Sur un appareil sans GPU, le
// projecteur compare la profondeur des facettes dans un Canvas 2D.
import { Matrix4, Color, Vector3, Matrix3 } from 'three';

export function projecteurPapier() {
  const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Canvas indisponible');
  const cache=new WeakMap(),palette=new WeakMap(),vp=new Matrix4(),mvp=new Matrix4();
  const normale=new Matrix3(),n=new Vector3(),lumiere=new Vector3(-.52,.78,.58).normalize();
  const couleur=new Color();let largeur=1,hauteur=1,fond,image,pixels,profondeur;
  function couleurFace(mat,relief){
    const emission=Math.round((mat.emissiveIntensity||0)*4);
    const cle=relief*10+emission;
    if(!palette.has(mat))palette.set(mat,new Map());
    const encres=palette.get(mat);if(encres.has(cle))return encres.get(cle);
    couleur.copy(mat.color||new Color(0xc5c1a2)).multiplyScalar(.60+relief/12);
    if(mat.emissive)couleur.add(mat.emissive.clone().multiplyScalar(emission*.04));
    const hex=couleur.getHex();
    const rgba=((255<<24)|((hex&255)<<16)|(hex&0xff00)|(hex>>>16))>>>0;
    encres.set(cle,rgba);return rgba;
  }
  function facette(ax,ay,az,bx,by,bz,cx,cy,cz,aire,encre){
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(largeur-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(hauteur-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(x0>x1||y0>y1)return;
    const dx1=(cy-ay)/aire,dy1=(ax-cx)/aire,dx2=(ay-by)/aire,dy2=(bx-ax)/aire;
    const u0=(x0+.5-ax)*dx1+(y0+.5-ay)*dy1,v0=(x0+.5-ax)*dx2+(y0+.5-ay)*dy2;
    for(let y=y0;y<=y1;y++){
      let u=u0+(y-y0)*dy1,v=v0+(y-y0)*dy2,offset=y*largeur+x0;
      for(let x=x0;x<=x1;x++,offset++,u+=dx1,v+=dx2){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        const z=az+u*(bz-az)+v*(cz-az);
        if(z>profondeur[offset]){profondeur[offset]=z;pixels[offset]=encre;}
      }
    }
  }
  function preparer(mesh){
    const g=mesh.geometry,p=g.getAttribute('position'),idx=g.getIndex();
    const xyz=new Float32Array(p.count*3),points=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){xyz[3*i]=p.getX(i);xyz[3*i+1]=p.getY(i);xyz[3*i+2]=p.getZ(i);}
    const faces=[],indices=idx?idx.count:p.count;
    for(let k=0;k<indices;k+=3){
      const a=3*(idx?idx.getX(k):k),b=3*(idx?idx.getX(k+1):k+1),c=3*(idx?idx.getX(k+2):k+2);
      const u=new Vector3(xyz[b]-xyz[a],xyz[b+1]-xyz[a+1],xyz[b+2]-xyz[a+2]);
      const v=new Vector3(xyz[c]-xyz[a],xyz[c+1]-xyz[a+1],xyz[c+2]-xyz[a+2]);
      u.cross(v).normalize();
      const mat=Array.isArray(mesh.material)?mesh.material[(g.groups.find(gr=>k>=gr.start&&k<gr.start+gr.count)||{materialIndex:0}).materialIndex]:mesh.material;
      faces.push({a,b,c,n:u,mat,relief:6});
    }
    const item={xyz,points,faces,derniere:new Matrix4().makeScale(0,0,0)};
    cache.set(mesh,item);return item;
  }
  function dessiner(scene,camera){
    scene.updateMatrixWorld();camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    pixels.set(fond);profondeur.fill(0);
    scene.traverseVisible(obj=>{
      if(obj.isPoints){
        const p=obj.geometry.getAttribute('position');
        for(let i=0;i<p.count;i++){
          n.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld).project(camera);
          if(n.z<0||n.z>1||Math.abs(n.x)>=1||Math.abs(n.y)>=1)continue;
          const x=Math.floor((1+n.x)*largeur/2),y=Math.floor((1-n.y)*hauteur/2);
          pixels[x+y*largeur]=0xffafbebb;
        }
        return;
      }
      if(!obj.isMesh||obj.renderOrder<0)return;
      const {xyz,points,faces,derniere}=cache.get(obj)||preparer(obj);
      mvp.multiplyMatrices(vp,obj.matrixWorld);const m=mvp.elements;
      const bouge=!derniere.equals(obj.matrixWorld);if(bouge){derniere.copy(obj.matrixWorld);normale.getNormalMatrix(obj.matrixWorld);}
      for(let j=0;j<xyz.length;j+=3){
        const x=xyz[j],y=xyz[j+1],z=xyz[j+2],w=m[3]*x+m[7]*y+m[11]*z+m[15];
        points[j]=largeur/2*(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/w);
        points[j+1]=hauteur/2*(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w);points[j+2]=w;
      }
      for(const f of faces){
        const {a,b,c}=f,z1=points[a+2],z2=points[b+2],z3=points[c+2];if(Math.min(z1,z2,z3)<.1)continue;
        const ax=points[a],ay=points[a+1],bx=points[b],by=points[b+1],cx=points[c],cy=points[c+1];
        if(Math.max(ax,bx,cx)<0||Math.min(ax,bx,cx)>largeur||Math.max(ay,by,cy)<0||Math.min(ay,by,cy)>hauteur)continue;
        const aire=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
        if(Math.abs(aire)<.14||(aire>0&&f.mat.side!==2))continue;
        if(bouge){n.copy(f.n).applyMatrix3(normale).normalize();f.relief=Math.round((.5+.5*n.dot(lumiere))*12);}
        facette(ax,ay,1/z1,bx,by,1/z2,cx,cy,1/z3,aire,couleurFace(f.mat,f.relief));
      }
    });
    ctx.putImageData(image,0,0);
  }
  return {domElement,logiciel:true,setPixelRatio(){},setSize(w,h){
    const facteur=Math.min(1,790/w,600/h);largeur=domElement.width=Math.max(1,Math.round(w*facteur));
    hauteur=domElement.height=Math.max(1,Math.round(h*facteur));
    const ciel=ctx.createLinearGradient(0,0,0,hauteur);ciel.addColorStop(0,'#182b39');ciel.addColorStop(.57,'#778c86');ciel.addColorStop(1,'#304b53');
    ctx.fillStyle=ciel;ctx.fillRect(0,0,largeur,hauteur);image=ctx.getImageData(0,0,largeur,hauteur);
    pixels=new Uint32Array(image.data.buffer);fond=new Uint32Array(pixels);profondeur=new Float32Array(pixels.length);
  },render:dessiner};
}
