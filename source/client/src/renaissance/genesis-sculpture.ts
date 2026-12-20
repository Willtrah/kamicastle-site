import * as T from 'three';
export type Point = [number, number, number];
export function surface(n:number,m:number, f:(u:number,v:number)=>Point) {
  const pos:number[]=[], uv:number[]=[], indices:number[]=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const u=i/n,v=j/m;
    pos.push(...f(u,v));uv.push(u,v);
    if(i<n&&j<m){
      const a=i+(n+1)*j,b=a+n+1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}
// Interpolation cubique entre les sections. Les extrémités restent dans la coupe de départ.
export function profil(q:number, p:number[]) {
  const u=T.MathUtils.clamp(q,0,1)*(p.length-1), i=Math.floor(u), t=u-i;
  const a=p[Math.max(0,i-1)]!,b=p[i]!,c=p[i+1]??b,d=p[i+2]??c;
  return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)));
}
