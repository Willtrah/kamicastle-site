import * as T from 'three';

// Une seule génération par cour. R = hauteur, G = rugosité dans les textures de relief.
function tuile(pixels: Uint8Array<ArrayBuffer>) {
  const t = new T.DataTexture(pixels, 256, 256);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function parement(givre = false) {
  const ton = new Uint8ClampedArray(256 * 256 * 4);
  const relief = new Uint8ClampedArray(ton.length);
  let seed = 673;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const nuances = Array.from({length: 32}, () => rand() * 33);
  for (let y = 0; y < 256; y++) {
    const rang = y >> 5, v = y * Math.PI / 128;
    for (let x = 0; x < 256; x++) {
      const col = (x + (rang % 2) * 32) % 256, k = 4 * (y * 256 + x);
      const u = x * Math.PI / 128, grain = rand() - .5;
      const strie = Math.sin(4*u + Math.sin(7*v) + Math.cos(3*u-v));
      const fil = Math.abs(Math.sin(2*u + 3*v + .4*strie + .05*Math.sin(16*u)));
      const arete = Math.min(col%64, 63-col%64, y%32, 31-y%32) + .47 * grain;
      const creux = givre ? Math.max(0, 1-fil*13) : 1-T.MathUtils.smoothstep(arete, -.3, 1.7);
      const l = givre ? 203 + 46*creux + 16*strie : 190 + nuances[rang*4+(col>>6)]! + 12*strie - 88*creux;
      const teinte = l + 23*grain - 13*fil;
      ton.set([teinte,teinte+(givre?18:0),teinte+(givre?32:-4),255], k);
      relief.set([189 + 12*grain - 115*creux + 6*strie, (givre?68:165) + 60*creux + 38*fil + 18*grain,0,255], k);
    }
  }
  const pierre = tuile(new Uint8Array(relief.buffer));
  const mat = new T.MeshStandardMaterial({
    map: tuile(new Uint8Array(ton.buffer)), bumpMap: pierre, bumpScale: givre ? .018 : .032,
    roughnessMap: pierre, vertexColors: true, metalness: givre ? .17 : .06, side: T.DoubleSide,
  });
  return (groupe: T.Group) => {
    // Après souder(), chaque triangle a ses trois sommets. Projection selon la
    // normale dominante, sans joints étirés sur les tours ni découpe des vitraux.
    for (const o of groupe.children) {
      if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshLambertMaterial) || o.geometry.index) continue;
      const pos = o.geometry.getAttribute('position'), couleurs = o.geometry.getAttribute('color');
      const uv = new Float32Array(pos.count*2), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
      for (let i=0; i<pos.count; i+=3) {
        a.fromBufferAttribute(pos,i);
        b.fromBufferAttribute(pos,i+1).sub(a).cross(c.fromBufferAttribute(pos,i+2).sub(a));
        const flanc = Math.abs(b.x)>Math.abs(b.z);
        const plat = Math.abs(b.y)>Math.max(Math.abs(b.x), Math.abs(b.z));
        for (let j=i; j<i+3; j++) {
          const y = pos.getY(j);
          uv[j*2] = (!plat && flanc ? pos.getZ(j) : pos.getX(j))/4;
          uv[j*2+1] = (plat ? pos.getZ(j) : y)/4;
          const pied = .62 + .38 * T.MathUtils.smoothstep(y,0,1.3);
          couleurs.setXYZ(j,couleurs.getX(j)*pied,couleurs.getY(j)*pied,couleurs.getZ(j)*pied);
        }
      }
      o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
      o.material.dispose();
      o.material = mat;
    }
  };
}

// Houle croisée périodique. Décaler les UV du disque mobile en sens
// inverse du joueur laisse les crêtes ancrées dans le repère du monde.
export function houle() {
  const pixels = new Uint8ClampedArray(256*256*4);
  for(let i=0;i<256*256;i++){
    const u=(i%256)*Math.PI/128,v=(i>>8)*Math.PI/128;
    const onde = Math.sin(3*u+7*v+Math.cos(3*v))+Math.sin(12*v-2*u+.6*Math.sin(7*u))*.46
      + Math.cos(20*u+17*v+Math.cos(13*v))*.23 + .12*Math.cos(23*u-41*v);
    pixels.set([128+68*onde,100-35*onde,0,255],i*4);
  }
  const t = tuile(new Uint8Array(pixels.buffer));
  t.repeat.setScalar(1300/16);
  return t;
}
