import * as T from 'three';
// Pierre jointoyée en quinconce. Un seul atlas pour la teinte, l'humidité et les joints en relief.
export function pierre(sol:T.Mesh){
  const pos=sol.geometry.getAttribute('position'),uv:number[]=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    uv.push((x*.901+z*.434)/4.6,(x*-.434+z*.901)/4.6);
  }
  sol.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  let seed=894;
  const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  const cote=512,data=new Uint8Array(cote*cote*4),relief=new Uint8Array(data.length);
  const veines=Array.from({length:128},()=>rand()*.16);
  for(let z=0;z<cote;z++)for(let x=0;x<cote;x++){
    const j=Math.floor(z/32),a=(x+32*(j%2))%512;
    const h=Math.min(z%32,31-z%32,a%64,63-a%64);
    const k=4*(z*512+x);
    const humidite=.5+.24*Math.cos(x*.02454+1.6*Math.sin(z*.03682))+.23*Math.cos((z-x)*.01227);
    const n=rand()-.5;
    const l=183+34*n+178*veines[j*8+(a>>6)]!+26*humidite-(h<1?68:h<2?14:0);
    data.set([l-7,l,l+4,255],k);
    const grain=210+22*n-(h<1?125:h<2?39:h<3?10:0);
    relief.set([grain,Math.min(255,60+151*humidite+36*n),grain,255],k);
  }
  const texture=(a:Uint8Array<ArrayBuffer>)=>{
    const t=new T.DataTexture(a,512,512);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
    return t;
  };
  const roche=texture(relief);
  sol.name='pavage';
  if(!Array.isArray(sol.material))sol.material.dispose();
  sol.material=new T.MeshStandardMaterial({map:texture(data),bumpMap:roche,bumpScale:.061,roughnessMap:roche,vertexColors:true,metalness:.18,roughness:1.04,side:T.DoubleSide});
}