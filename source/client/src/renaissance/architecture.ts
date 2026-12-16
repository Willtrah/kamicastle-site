import * as T from 'three';
import { traits } from './Boussole';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { plan, teintes, type Monde, type Seuil } from './dimensions';
export interface Portail {
  id: Seuil;
  point: T.Vector3;
  battants: T.Group[];
  lumiere: T.MeshBasicMaterial;
  halo: T.Sprite;
}
function arceau(w: number, h: number) {
  const s = new T.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  s.lineTo(-w / 2, 0);
  return new T.ShapeGeometry(s, 7);
}
// Un dégradé par face apporte le grain de lumière du papier sans éclairage temps réel.
export async function batir(monde: Monde, second: Monde | null, papier: boolean, signal: AbortSignal) {
  // La saisie et les portes doivent rester disponibles entre deux tours.
  const souffle = async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    signal.throwIfAborted();
  };
  const racine = new T.Group(),
    portes: Portail[] = [],
    pieces: T.Group[] = [];
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  let aile!: T.Group,
    fragments: T.BufferGeometry[] = [];
  const vect = new T.Vector3(),
    lum = new T.Vector3(-0.52, 0.68, 0.67).normalize();
  function piece(id: Seuil, x: number, z: number) {
    aile = new T.Group();
    aile.position.set(x, 0, z);
    aile.userData = { id, x, z };
    racine.add(aile);
    pieces.push(aile);
  }
  function finir() {
    const g = mergeGeometries(fragments);
    const bloc = new T.Mesh(g, mat);
    bloc.userData.id = aile.userData.id;
    aile.add(bloc);
    for (const geo of fragments) geo.dispose();
    fragments = [];
  }
  function forme(
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    c: string,
    ry = 0,
    rz = 0,
    lueur = 0,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.rotateZ(rz);
    g.rotateY(ry);
    g.translate(x, y, z);
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      couleur = new T.Color(c),
      values = new Float32Array(p.count * 3);
    const azur = new T.Color('#34336c');
    for (let i = 0; i < p.count; i++) {
      const k = Math.max(0, vect.fromBufferAttribute(n, i).dot(lum));
      const a = lueur || 0.29 + 0.68 * k + Math.min(0.18, p.getY(i) * 0.041);
      const facteur = lueur ? 0 : (1 - k) * 0.31;
      values[i * 3] = couleur.r * a + azur.r * facteur;
      values[i * 3 + 1] = couleur.g * a + azur.g * facteur;
      values[i * 3 + 2] = couleur.b * a + azur.b * facteur;
    }
    g.setAttribute('color', new T.BufferAttribute(values, 3));
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    fragments.push(g);
  }
  const boite = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    ry = 0,
    rz = 0,
    e = 0,
  ) => forme(new T.BoxGeometry(w, h, d), x, y, z, c, ry, rz, e);
  const rond = (
    x: number,
    y: number,
    z: number,
    haut: number,
    bas: number,
    h: number,
    c: string,
    n = 12,
    ry = 0,
    e = 0,
  ) => forme(new T.CylinderGeometry(haut, bas, h, n), x, y, z, c, ry, 0, e);
  const contour = (x: number, y: number, z: number, w: number, h: number, c: string, e = 0) =>
    forme(arceau(w, h), x, y, z, c, 0, 0, e);
  const texture = document.createElement('canvas');
  texture.width = texture.height = 128;
  const ctx = texture.getContext('2d')!,
    r = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.24, '#ffffff8c');
  r.addColorStop(1, '#ffffff00');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 128, 128);
  const haloMap = new T.CanvasTexture(texture);
  function halo(x: number, y: number, z: number, c: string, w: number, alpha: number) {
    const light = new T.Sprite(
      new T.SpriteMaterial({
        map: haloMap,
        color: c,
        depthWrite: false,
        opacity: alpha,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    );
    light.scale.set(w, w, 1);
    light.position.set(x, y, z);
    aile.add(light);
    return light;
  }
  const aiguilles:T.Mesh[]=[];
  const insignes:T.Texture[]=[];
  const veilles:T.Sprite[]=[];
  // Le sceau est imprimé en deux moitiés, une sur chaque vantail.
  function sceau(id:Exclude<Seuil,'pont'>,c:string){
    const toile=document.createElement('canvas');
    toile.width=toile.height=128;
    const pinceau=toile.getContext('2d')!;
    pinceau.scale(4,4);
    pinceau.lineWidth=1.5;
    pinceau.strokeStyle=c;
    pinceau.fillStyle='#0a0926';
    pinceau.beginPath();pinceau.arc(16,16,15,0,Math.PI*2);pinceau.fill();pinceau.stroke();
    pinceau.translate(4,4);
    pinceau.lineWidth=2.2;
    pinceau.lineJoin='round';
    pinceau.stroke(new Path2D(traits[id]));
    const dessin=new T.CanvasTexture(toile);
    dessin.colorSpace=T.SRGBColorSpace;
    insignes.push(dessin);
    return new T.MeshBasicMaterial({map:dessin,transparent:true,depthWrite:false});
  }
  const habitants:T.Group[]=[];
  function gardien(c:string,mode:Monde,x:number,h:number){
    const tour=aile, reserve=fragments;
    aile=new T.Group();
    fragments=[];
    aile.position.set(x,h,1.19);
    aile.userData={h,id:tour.userData.id};
    tour.add(aile);
    habitants.push(aile);
    const gemme=(col:string,px:number,py:number,pz:number,r:number)=>
      forme(new T.IcosahedronGeometry(r,1),px,py,pz,col,0,0,1);
    gemme(c,0,.03,0,.17);
    gemme('#201832',0,.028,.074,.117);
    for(const d of [-1,1]){
      gemme('#fff7e2',d*.042,.04,.183,.022);
      if(mode==='glace')rond(d*.082,.2,0,0,.065,.17,'#efffff',5);
      if(mode==='sakura')gemme('#ff89bd',d*.13,.14,0,.084);
      if(mode==='nuit')forme(new T.OctahedronGeometry(.107).scale(1,.5,.5),d*.216,.057,0,'#ffcf83',0,d*.6);
    }
    if(mode==='nexus')forme(new T.TorusGeometry(.23,.015,4,18).rotateX(1.3),0,.02,0,c,0,.4,1.4);
    finir();aile=tour;fragments=reserve;
  }
  const source = (i: number) => (second && i % 2 === 1 ? second : monde);
  // Soubassement, chemin, longues marches et deux berges d'arbres en papier.
  piece('pont', 0, 0);
  const [, , toit, , or, , sol, roc] = teintes[monde] as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  if (papier) {
    // Reliure en V, feuilles superposées et filet de dorure.
    for (const d of [-1, 1]) {
      boite(d * 2.8, -0.5, 0, 5.65, 0.13, 7.8, '#803536', 0, d * 0.042);
      for (let i = 0; i < 5; i++)
        boite(d * 2.78, -0.39 + 0.068 * i, 0, 5.5, 0.058, 7.54,
          i === 4 ? '#ffebc1' : i % 2 ? '#f5bc76' : '#f7d8ac', 0, d * 0.04);
      boite(d * 5.31, 0.105, 0, 0.04, 0.01, 7.28, '#b87e41');
      // Rangs de sapins à deux feuilles entrecroisées sur les bords du livre.
      for (let j=0; j<12; j++) {
        const x = d * (j<6 ? 4.93 - j*.62 : 5.04 - (j-6)*.81);
        const z = j<6 ? 1.65 + .24*j + .36*(j%2) : -2.95 + .48*(j%2);
        const h = j<6 ? (j===0 ? 1.3 : j===3 ? .88 : .36+.12*Math.cos(j*2.7)) : 1.46+.36*Math.cos(j*2.7);
        const pin = new T.Shape();
        pin.moveTo(0,h);
        for (const [a,b] of [[.23,.56],[.12,.6],[.31,.27],[.18,.34],[.39,.04],
          [-.39,.04],[-.18,.34],[-.31,.27],[-.12,.6],[-.23,.56]] as const) pin.lineTo(a*h,b*h);
        pin.closePath();
        for (let k=0;k<2;k++) forme(new T.ExtrudeGeometry(pin,{depth:.028,bevelEnabled:false}),
          x,.08,z,k ? '#153a4a' : j%2 ? '#246256' : '#34806a',.25+k*Math.PI/2);
      }
      // Maisons sur le second versant, pignons et vitres ambre visibles au dos.
      for (let j=0;j<2;j++) {
        const x = d*(1.46+j*2.04), z = -2.04;
        boite(x,.58,z,1.14,1.03,.82,'#e39e71');
        for (const s of [-1,1]) {
          boite(x+s*.36,1.24,z,.94,.085,1.13,j?'#314877':'#a83941',0,-s*.59);
          boite(x+s*.29,.67,z-.424,.22,.38,.04,'#ffb35a',0,0,1.16);
        }
        boite(x,.42,z-.44,.23,.65,.05,'#74383d');
        halo(x,.76,z-.53,'#ffaf56',1.72,.35);
      }
      // Deux filets de cuivre traversent la double page.
      for(const z of [-3.55,3.55]) boite(d*2.94,.054,z,4.76,.016,.036,'#bd7134',0,d*.04);
    }
  } else for (let i = 0; i < 4; i++) {
    const debut = fragments.length;
    rond(0, -0.8 + i * 0.23, 0, 5.28 + i * 0.1, 5.15 + i * 0.1, 0.245, [roc, or, roc, sol][i]!, 40, 0);
    fragments[debut]!.scale(1, 1, 0.75);
  }
  // Les deux berges se lisent aussi de profil pendant la rotation.
  for (const d of [-1,1]) {
    const x = 3.32*d;
    if (monde === 'glace') {
      // Coupole opaque. Les joints de chaque assise sont décalés d'une demi-brique.
      forme(new T.SphereGeometry(.81,18,8,0,Math.PI*2,0,Math.PI/2),x,.04,2.1,'#6ba8e3');
      for (let j=0;j<5;j++) {
        const a = j*Math.PI/10, n = 18-3*j;
        for (let k=0;k<n;k++) {
          const start=(k+j%2*.5)*2*Math.PI/n;
          forme(new T.SphereGeometry(.84,4,2,start,Math.PI*2/n-.026,a,.291),
            x,.04,2.1,(j+k)%3?'#cff6ff':'#a9d1ff');
        }
      }
      forme(new T.CylinderGeometry(.32,.32,.61,12).rotateX(Math.PI/2),x,.19,2.76,'#bdf4ff');
      contour(x,.02,3.072,.45,.43,'#163976');
      forme(new T.TorusGeometry(.245,.061,6,14,Math.PI),x,.22,3.08,'#f8ffff');
      halo(x,.21,3.12,'#ffc586',.53,.81);
    } else if (monde==='sakura') {
      const px=d*4.74;
      boite(px,.69,1.37,.19,1.56,.19,'#73354f',0,-d*.17);
      for(let j=0;j<7;j++){
        const a=j*2.39;
        boite(px+.32*Math.cos(a),1.35,1.37,.063,.95,.07,'#72304b',0,-Math.cos(a));
        forme(new T.IcosahedronGeometry(.51,0).scale(1.15,.84,1),
          px+.72*Math.cos(a),1.86+.37*Math.sin(a),1.37+.53*Math.sin(a),['#ff809f','#ffaaba','#ffdad2'][j%3]!);
      }
      // Lanternes et portiques laqués.
      for (const b of [-1,1]) {
        boite(x+b*.56,.68,2.36,.1,1.37,.14,'#de4844');
        rond(x+b*.38,.86,2.36,.103,.119,.23,'#ffb84e',8,0,1.34);
        halo(x+b*.38,.86,2.44,'#ffd7af',.69,.67);
      }
      boite(x,1.1,2.36,1.5,.087,.13,'#ec565a');
      boite(x,1.4,2.36,1.82,.14,.23,'#462042');
    } else if(monde==='nexus'){
      for(let i=0;i<3;i++)
        forme(new T.TorusGeometry(.86,.023,4,44).rotateX(i*.93),d*4.87,3.64,-.52,i===1?'#e7a4ff':'#68ffff',d*.55,0,1.2);
      forme(new T.OctahedronGeometry(.35).scale(1,1.72,1),d*4.87,3.64,-.52,'#dca2ff');
      halo(d*4.87,3.64,-.18,'#8e51ff',2.24,.82);
      for(let i=0;i<9;i++){
        const h=.68+.41*Math.sin(i*1.78);
        boite(x+.23*(i-4),h/2,2.25,.148,h,.16,'#202151');
        boite(x+.23*(i-4),h,2.25,.148,.052,.171,i%2?'#92fff9':'#ff73ee',0,0,1.35);
      }
    } else if(monde==='bureau'){
      for(let j=0;j<6;j++){
        const y=1.62+(j%3)*.65,z=-1.85+1.23*Math.floor(j/3);
        boite(d*4.69,y/2,z,1.35,y,1.17,'#61483a');
        for (let k=0;k<4;k++) boite(d*(4.21+.32*k),y*.56,z+.59,.28,y*.72,.02,'#ffc97a',0,0,.98);
        boite(d*4.69,y,z,1.45,.14,1.29,'#374f55');
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const z = 2.31 + i * 0.195;
    boite(0, 0.1 - 0.043 * i, z, 1.1 + i * 0.054, 0.14, 0.21, i % 2 ? sol : roc);
    boite(0, 0.154 - 0.043 * i, z + 0.105, 1.1 + i * 0.054, 0.024, 0.021, or);
    if (i % 3 === 0)
      for (const d of [-1, 1]) {
        const x = d * (0.62 + i * 0.027);
        boite(x, 0.16 - i * 0.043, z, 0.086, 0.38, 0.09, roc);
        rond(x, 0.39 - i * 0.043, z, 0.05, 0.077, 0.14, '#ffe297', 6, 0, 1.3);
        halo(x, 0.39 - i * 0.043, z, '#ffad42', 0.58, 0.65);
      }
  }
  if (!papier && monde === 'nuit') {
    // Le socle se prolonge sous les nuages en une île de basalte.
    for (let j = 0; j < 31; j++) {
      const a = j * 2.4, h = 0.55 + (j % 7) * 0.34;
      rond(Math.sin(a) * 4.52, -0.55 - h / 2, Math.cos(a) * 3.28,
        0.67, 0.035, h, j % 3 ? roc : sol, 5);
    }
  }
  for (let i = 0; !papier && i < 39; i++) {
    const a = i * 2.399,
      x = Math.cos(a) * (4.66 + 0.48 * Math.sin(i)),
      z = Math.sin(a) * 3.12;
    if ((z >= -0.1 && Math.abs(x) < 4.92) || Math.abs(x) < 1.02) continue;
    const local = source(i),
      h = 0.48 + ((i * 33) % 17) / 13,
      pal = teintes[local];
    boite(x, 0.17, z, 0.12, 0.43, 0.12, roc);
    if (local === 'sakura') {
      for (let k = 0; k < 4; k++)
        forme(
          new T.IcosahedronGeometry(0.32 + 0.04 * k, 0),
          x + 0.32 * Math.sin(k * 2),
          h * 0.49 + k * 0.1,
          z + 0.2 * Math.cos(k * 2),
          k % 2 ? '#f68bb2' : '#ffd5da',
        );
    } else if (local === 'glace') rond(x, h * 0.55, z, 0, 0.37, h * 1.35, '#83ecff', 5);
    else
      for (let j = 0; j < 3; j++)
        rond(
          x,
          0.24 + h * (0.32 + j * 0.2),
          z,
          0,
          (0.37 - j * 0.06) * h,
          0.63 * h,
          j === 2 ? pal[2]! : roc,
          7,
        );
  }
  finir();
  for (const [i, [id, x, z, c]] of plan.entries()) {
    if (id === 'pont') {
      portes.push({
        id,
        point: new T.Vector3(0, 0.17, 3.75),
        battants: [],
        lumiere: mat,
        halo: halo(0, 0.17, 3.75, or, 1, 0.32),
      });
      continue;
    }
    await souffle();
    piece(id, x, z);
    const mode = source(i),
      [mur, ombre, bleu, rouge, dore, feu, pierre, nuit] = teintes[mode] as [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
      ];
    const haut = [2.6, 2.1, 3.8, 2.1, 2.6][i]!,
      centre = i === 2;
    const w = centre ? 2.16 : 1.75,
      facade = 0.88;
    function fenetre(x: number, y: number, z: number, taille: number) {
      contour(x, y - 0.05, z, taille + 0.09, taille * 1.96 + 0.06, nuit);
      contour(x, y, z + 0.012, taille, taille * 1.94, feu, 1.12);
      boite(x, y + taille * 0.88, z + 0.02, 0.024, taille * 1.76, 0.018, ombre);
      boite(x, y + taille, z + 0.024, taille, 0.024, 0.014, ombre);
      boite(x, y - 0.06, z + 0.036, taille + 0.17, 0.075, 0.105, dore);
    }
    function toitDeTour(x: number, y: number, z: number, rayon: number, h: number, pimpant: boolean) {
      const couleur = pimpant ? rouge : bleu;
      if (mode === 'sakura') {
        for (let k = 0; k < 3; k++) {
          const hh = h / 3,
            rr = rayon * (1 - k * 0.19);
          rond(x, y + hh * (k + 0.5), z, rr * 0.32, rr, hh, bleu, 4, Math.PI / 4);
          rond(x, y + hh * k, z, rr * 1.04, rr, 0.065, dore, 4, Math.PI / 4);
          for (const d of [-1, 1])
            boite(x + rr * d * 0.7, y + hh * k + 0.05, z, rr * 0.3, 0.095, rr * 1.55, rouge, 0, d * 0.37);
        }
      } else if (mode === 'glace') {
        for (let k = -1; k <= 1; k++)
          rond(
            x + k * rayon * 0.45,
            y + h * (k === 0 ? 0.64 : 0.43),
            z,
            0,
            rayon * (k === 0 ? 0.68 : 0.36),
            h * (k === 0 ? 1.31 : 0.87),
            k === 0 ? '#99ffff' : '#44b9ed',
            5,
            0.2 * k,
          );
      } else if (mode === 'bureau') {
        rond(x, y + h * 0.19, z, 0.26 * rayon, rayon, h * 0.38, bleu, 4, Math.PI / 4);
        boite(x, y + h * 0.38, z, rayon * 0.5, 0.1, rayon * 0.5, dore);
      } else if (mode === 'nexus') {
        for (let k = 0; k < 5; k++) {
          const rr = rayon * (1 - k / 6);
          rond(x, y + k * h * 0.174, z, rr * 0.8, rr, 0.18, nuit, 6, k * 0.4);
          rond(
            x,
            y + k * h * 0.174 + 0.1,
            z,
            rr * 0.83,
            rr * 0.83,
            0.036,
            k % 2 ? rouge : bleu,
            6,
            k * 0.4,
            1.1,
          );
        }
        forme(new T.OctahedronGeometry(0.22), x, y + h, z, feu, 0, 0, 1.2);
      } else {
        for (let k = 0; k < 3; k++) {
          const rr = rayon * (1 - k / 3);
          rond(
            x,
            y + ((k + 0.5) * h) / 3,
            z,
            Math.max(0, rr - rayon / 3),
            rr + (k ? 0.045 : 0),
            h / 3 + 0.015,
            couleur,
            10,
          );
          rond(x, y + (k * h) / 3, z, rr + 0.018, rr + 0.032, 0.038, k ? '#ac7248' : dore, 10);
        }
        // Nervures du toit, en suivant les arêtes du cône à dix pans.
        for (let j = 0; j < 10; j++) {
          const a = j * Math.PI / 5;
          forme(new T.CylinderGeometry(0.008, 0.021, Math.hypot(h, rayon), 4)
            .rotateX(-Math.atan2(rayon,h)), x + Math.sin(a)*rayon*.505,
            y+h/2,z+Math.cos(a)*rayon*.505,'#d89a61',a);
          const sx=x+Math.sin(a)*rayon*.82, sz=z+Math.cos(a)*rayon*.82;
          rond(sx,y+h*.17,sz,0.091,0.104,.26,nuit,6);
          rond(sx,y+h*.17+.21,sz,0,.136,.21,dore,6);
          boite(sx+0.091*Math.sin(a),y+h*.17,sz+0.091*Math.cos(a),.068,.2,.028,feu,a,0,1.1);
        }
      }
      const sommet = y + h * (mode === 'bureau' ? 0.38 : mode === 'glace' ? 1.3 : 1);
      rond(x, sommet + 0.057, z, 0.02, 0.065, 0.24, dore, 7);
      if (pimpant) {
        boite(x, sommet + 0.32, z, 0.028, 0.72, 0.028, dore);
        for (let j = 0; j < 7; j++)
          boite(
            x + 0.05 + 0.085 * j,
            sommet + 0.53 + 0.04 * Math.sin(j),
            z + 0.035 * Math.sin(j),
            0.093,
            0.23 - j * 0.014,
            0.035,
            j === 0 ? dore : mode === 'nuit' ? '#ff5257' : rouge,
          );
      }
    }
    if (papier) {
      // Chaque plan a une épaisseur, deux rabats et une ombre au pli.
      const brique = centre ? '#dfa777' : '#ffe4b2';
      const azur = mode === 'nuit' ? '#3d6087' : bleu;
      const vermillon = mode === 'nuit' ? '#dc584b' : rouge;
      const tour = (xx: number, zz: number, l: number, h: number, couleur: string, toit: string) => {
        boite(xx, h/2, zz, l, h, 0.095, couleur);
        for (const d of [-1,1]) {
          boite(xx+d*(l/2-0.09), h/2, zz-0.32, 0.054, h, 0.67, '#dbac79', -d*0.26);
          boite(xx+d*(l/2-0.035), h/2, zz+0.052, 0.036, h, 0.01, '#ffebc4');
        }
        // Un pignon en deux pans jointifs, légèrement pliés sur l'arête.
        for (const d of [-1,1]) {
          const pan = new T.Shape();
          pan.moveTo(0,0); pan.lineTo(d*l*0.64,0); pan.lineTo(0,l*1.04); pan.closePath();
          forme(new T.ExtrudeGeometry(pan,{depth:0.06,bevelEnabled:false}),
            xx,h-0.035,zz+0.1,toit,d*0.23);
        }
        // Au revers de la carte, une galerie de fenêtres et ses meneaux en cuivre.
        if (zz < .3) {
          for (let etage=1.48; etage<h-.37; etage+=.95) {
            for(const aile of [-1,0,1]) {
              const u = xx+aile*l*.24;
              contour(u,etage,zz-.055,.2,.44,'#813935');
              contour(u,etage+.04,zz-.062,.12,.34,'#ffd57b',1.14);
            }
            boite(xx,etage-.04,zz-.077,l*.78,.054,.1,'#a44f35');
          }
        }
        // Fenêtres en retrait et tranches contrastées des petits pignons.
        boite(xx,h-.052,zz+.12,l*1.21,.06,.12,'#963e31');
        boite(xx,h-.14,zz+.09,l*1.12,.075,.08,'#f9b753');
        for (const d of [-1,1]) {
          boite(xx+d*l*.29,h-.58,zz+.064,.12,.43,.04,'#893e31');
          boite(xx+d*l*.29,h-.59,zz+.095,.074,.34,.026,'#ffbf57',0,0,1.12);
          boite(xx+d*(l/2-.075),h-.71,zz-.29,.069,.51,.19,'#ffcc6d',-d*.26,0,1.07);
          boite(xx+d*l*.31,h+l*.49,zz+.195,.032,l*1.19,.043,'#f0ab59',0,d*.55);
        }
        if (h>3.1) {
          const y=h+l*1.04;
          boite(xx,y+.15,zz,.029,.57,.035,'#ffc251');
          const fanion=new T.Shape();
          fanion.moveTo(0,0); fanion.lineTo(.53,-.115); fanion.lineTo(0,-.23); fanion.closePath();
          forme(new T.ExtrudeGeometry(fanion,{bevelEnabled:false,depth:.03}),xx,y+.43,zz,'#ffe480',-.18,0,1.1);
        }
        contour(xx,h-0.82,zz+0.055,0.28,0.6,'#673f38');
        contour(xx,h-0.81,zz+0.062,0.18,0.53,feu,1);
        halo(xx,h-0.55,zz+0.09,feu,0.7,0.38);
      };
      const hauteur = centre ? 5.72 : i%2 ? 4.75 : 3.38;
      tour(0,0.21,centre ? 1.87 : 1.4,hauteur,brique,i%2 ? azur : vermillon);
      if (i%2) tour(0,0.66,1.15,3.01,'#f3cc94',vermillon);
      if (centre) {
        // Deuxième plan de papier derrière la herse.
        boite(0,2.1,0.56,1.78,4.2,0.09,'#f8d59b');
        for (let j=-2;j<=2;j++) boite(j*.36,4.29,0.56,0.21,0.21,0.09,'#f8d59b');
        contour(0,2.23,0.61,0.81,1.37,'#744331');
        contour(0,2.23,0.625,0.74,1.31,'#a4a171');
        boite(.23,2.7,.665,.072,.072,.06,'#ffd57c');
        // Balcon en saillie devant la grande baie.
        boite(0,2.28,.97,1.42,.09,.79,'#924436');
        boite(0,2.72,1.32,1.46,.06,.08,'#b26036');
        for(let a=-3;a<=3;a++) boite(a*.21,2.49,1.32,.052,.44,.07,'#ac5934');
        for(const d of [-1,1]) {
          boite(d*.7,2.72,.98,.054,.06,.75,'#b26036');
          boite(d*.71,3.43,.67,.085,1.12,.067,'#af543c');
        }
      }
      boite(0,1.02,0.88,w,2.04,0.105,brique);
      for(let j=-2;j<=2;j++) boite(j*w/5,2.15,0.88,w/9,0.24,0.105,brique);
      if (!centre) {
        const d = i < 2 ? -1 : 1;
        const sx = d * (i%2 ? 1.03 : 1.18), sy = i%2 ? 5.6 : 3.09;
        boite(sx,sy+0.61,0,0.014,1.22,0.016,dore);
        boite(sx/2,sy+1.22,0,Math.abs(sx),0.015,0.015,dore);
        const etoile = new T.Shape();
        for (let j=0;j<10;j++) {
          const a=j*Math.PI/5, r=j%2 ? 0.133 : 0.32;
          if (!j) etoile.moveTo(0,r); else etoile.lineTo(Math.sin(a)*r,Math.cos(a)*r);
        }
        etoile.closePath();
        forme(new T.ExtrudeGeometry(etoile,{depth:0.04,bevelEnabled:false}),sx,sy,0,'#ffd77e',0,0,1.15);
        halo(sx,sy,0.08,dore,1.15,0.58);
      }
    } else {
    // Le donjon arrière, les coursives, les baies, les toits propres à chaque monde.
    const rec = centre ? 4.8 : haut + 0.78,
      largeur = centre ? 1.06 : 0.71;
    rond(0, rec * 0.5, -1.24, largeur * 0.88, largeur, rec, mur, 10);
    for (let j = 0; j < 3; j++)
      rond(
        0,
        rec - 0.12 - j * 0.21,
        -1.24,
        largeur * 0.99,
        largeur * 0.97,
        0.095,
        j === 1 ? dore : ombre,
        10,
      );
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      boite(
        largeur * 0.87 * Math.sin(a),
        rec - 0.92,
        -1.24 + largeur * 0.87 * Math.cos(a),
        0.16,
        0.52,
        0.06,
        feu,
        a,
        0,
        1.1,
      );
    }
    toitDeTour(0, rec, -1.24, largeur * 1.26, centre ? 1.92 : 1.43, centre || i === 0);
    boite(0, haut / 2, 0, w, haut, 1.72, mur);
    boite(0, 0.22, 0, w + 0.1, 0.44, 1.78, ombre);
    for (let j = 0; j < 3; j++)
      boite(0, haut - 0.06 - j * 0.11, 0, w + 0.16 - j * 0.06, 0.07, 1.86 - j * 0.04, j === 1 ? dore : ombre);
    for (const signe of [-1, 1]) {
      const xx = signe * (w / 2 - 0.084);
      boite(xx, haut / 2, 0.872, 0.13, haut, 0.13, ombre);
      for (let j = 0; j < 4; j++) boite(xx, 0.32 + j * 0.25, 0.94, 0.18, 0.13, 0.06, dore);
      for (let j = 0; j < 3; j++)
        boite(signe * (w / 2 + 0.009), haut - 0.74, j * 0.55 - 0.49, 0.04, 0.48, 0.21, feu, 0, 0, 1.04);
    }
    if (centre || i === 0 || i === 4) {
      for (let j = -1; j < 2; j++) fenetre(j * 0.44, haut - 1.05, facade, 0.254);
      toitDeTour(0, haut, 0.06, w * 0.73, centre ? 1.58 : 1.38, centre || i === 4);
    } else {
      for (let j = -2; j <= 2; j++) boite(j * 0.36, haut + 0.1, 0.76, 0.22, 0.31, 0.3, mur);
      for (let j = -1; j < 2; j++) boite(j * 0.32, haut - 0.5, 0.882, 0.1, 0.24, 0.05, feu, 0, 0, 1.1);
    }
    if (centre) {
      forme(new T.TorusGeometry(0.355, 0.048, 5, 24), 0, 2.17, 0.92, dore);
      forme(new T.CircleGeometry(0.33, 24), 0, 2.17, 0.93, nuit);
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6;
        boite(0.285 * Math.sin(a), 2.17 + 0.285 * Math.cos(a), 0.95, 0.026, 0.057, 0.02, feu, 0, -a, 1.1);
      }
      for(const r of [.246,.163]){
        const main=new T.Mesh(new T.BoxGeometry(.033,r,.034).translate(0,r/2,0),new T.MeshBasicMaterial({color:feu}));
        main.position.set(0,2.17,.97);
        aiguilles.push(main);aile.add(main);
      }
    }
    if (mode === 'nuit') {
      // Flèches jumelles et fenêtres à meneaux, regroupées avec leur tour.
      for (const d of [-1,1]) {
        const sx = d * (w/2 - 0.08);
        const h = haut + (centre ? 1.21 : 0.55);
        rond(sx, h/2, 0.76, 0.15,0.21,h,ombre,8);
        rond(sx, h+0.57,0.76,0,0.244,1.24,bleu,8);
        rond(sx,h+1.23,0.76,0,0.06,0.45,dore,6);
        for (const y of [0.2,haut-0.22,h]) rond(sx,y,0.76,0.22,0.23,0.077,dore,8);
        boite(sx,h-0.36,0.925,0.046,0.43,0.04,feu,0,0,1.12);
        halo(sx,h-0.36,0.965,feu,0.65,0.51);
        const tx = d * 0.74;
        rond(tx,rec/2,-1.7,0.25,0.32,rec+0.92,mur,8);
        rond(tx,rec+1.28,-1.7,0,0.32,1.7,bleu,8);
        for(let j=0;j<5;j++)
          boite(tx,rec+0.24-j*0.49,-1.41,0.075,0.26,0.035,feu,0,0,1.15);
      }
      if (centre) {
        for (let j=0;j<10;j++) {
          const a = j*Math.PI/5;
          const dx=Math.sin(a),dz=Math.cos(a);
          boite(dx*0.945,3.98,-1.24+dz*0.945,0.14,1.14,0.1,feu,a,0,1.1);
          boite(dx*0.965,3.98,-1.24+dz*0.965,0.032,1.2,0.13,dore,a);
        }
        forme(new T.TorusGeometry(2.78,0.019,5,96).rotateX(Math.PI/2-0.08),0,6.52,-1.24,dore,0,0,1.42);
        for (let j=0;j<12;j++) {
          const a=j*Math.PI/6;
          halo(2.78*Math.cos(a),6.52+0.22*Math.sin(a),-1.24+2.78*Math.sin(a),dore,0.8,0.82);
        }
        halo(0,7.36,-1.2,feu,2,1);
        forme(new T.OctahedronGeometry(0.13).scale(1,3,1),0,7.36,-1.24,feu,0,0,1.36);
      }
    }
    }
    const dh = centre ? 1.58 : 1.2,
      dw = centre ? 1.12 : 0.9;
    for (const [j, col] of [ombre, dore, nuit, c].entries())
      contour(
        0,
        0.015,
        0.976 + j * 0.018,
        dw + 0.34 - j * 0.105,
        dh + 0.23 - j * 0.072,
        col,
        j === 3 ? 1.2 : 0,
      );
    // Deux battants articulés. La caméra peut réellement franchir le seuil.
    const battants: T.Group[] = [];
    const lumiere = new T.MeshBasicMaterial({ color: c, side: T.DoubleSide });
    const portail = new T.Mesh(arceau(dw, dh), lumiere);
    portail.position.set(0, 0.026, 1.044);
    portail.userData.id = id;
    aile.add(portail);
    const dessin=sceau(id,c);
    if(!papier&&mode!=='bureau')veilles.push(halo(0,haut-.82,.99,feu,1.22,.33));
    for (const s of [-1, 1]) {
      const g = new T.Group();
      g.position.set(s * dw * 0.445, 0.025, 1.07);
      const vantail = new T.Mesh(
        new T.BoxGeometry(dw * 0.428, dh * 0.739, 0.055),
        new T.MeshBasicMaterial({ color: nuit }),
      );
      vantail.position.set(-s * dw * 0.218, dh * 0.37, 0);
      g.add(vantail);
      const gravure=new T.PlaneGeometry(dw*.306,dw*.612);
      const uv=gravure.getAttribute('uv');
      for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)/2+(s>0?.5:0));
      const blason=new T.Mesh(gravure,dessin);
      blason.position.set(-s*dw*.292,dh*.43,.065);
      g.add(blason);
      for (let j = 0; j < 3; j++) {
        const bord = new T.Mesh(
          new T.BoxGeometry(0.012, dh * 0.7, 0.02),
          new T.MeshBasicMaterial({ color: c }),
        );
        bord.position.set(-s * dw * (0.05 + j * 0.16), dh * 0.366, 0.032);
        g.add(bord);
      }
      aile.add(g);
      battants.push(g);
    }
    for (const signe of [-1, 1]) {
      boite(signe * (dw / 2 + 0.19), 0.81, 1.065, 0.09, 0.19, 0.085, feu, 0, 0, 1.3);
      halo(signe * (dw / 2 + 0.19), 0.81, 1.12, feu, 0.62, 0.65);
    }
    if(mode!=='bureau')gardien(c,mode,centre ? .71 : 0,centre ? 1.86 : haut+.41);
    portes.push({
      id,
      point: new T.Vector3(x, dh * 0.5, z + 1.05),
      battants,
      lumiere,
      halo: halo(0, dh * 0.85, 1.15, c, 1.25, 0.62),
    });
    finir();
  }

  await souffle();
  // Un vrai vestibule derrière le seuil. Il est invisible lors du survol du château.
  const galerie = (aile = new T.Group());
  const plafond = teintes[monde][7]!,
    metal = teintes[monde][4]!;
  const ton = new T.MeshBasicMaterial({ color: '#fffdf0' });
  const vitrail = new T.Mesh(arceau(2.4, 3.8), ton);
  let fresque: T.Texture | undefined;
  let ferme = false;
  function apercevoir(_id: Seuil) {
    // Portail lumineux 3D pur (sans image WebP pixelisée au fond du couloir) :
    // la couleur de destination est appliquée directement dans visite.ts.
    ton.map = null;
    ton.needsUpdate = true;
  }
  vitrail.position.set(0, 0, -12);
  galerie.add(vitrail);
  // Anneaux dorés concentriques autour du portail lumineux pour une profondeur 3D nette.
  forme(new T.TorusGeometry(1.18, 0.045, 8, 32), 0, 1.85, -11.55, metal, 0, 0, 0.85);
  forme(new T.TorusGeometry(0.82, 0.032, 8, 28), 0, 1.85, -11.72, '#fff5cd', 0, 0, 1.2);
  boite(0, -0.045, -5, 6, 0.086, 17, plafond);
  boite(0, 0.01, -5, 1.58, 0.025, 17, teintes[monde][3]!);
  boite(0, 4.35, -5, 6, 0.12, 17, plafond);
  boite(0, 2, -12.1, 7, 5, 0.1, plafond);
  for (const d of [-1, 1]) {
    boite(d * 0.78, 0.025, -5, 0.027, 0.02, 17, metal);
    boite(d * 2.22, 2, -5, 0.07, 5, 17, plafond);
  }
  for (let k = 0; k < 8; k++) {
    const z = -k * 1.52;
    forme(new T.TorusGeometry(1.74, 0.092, 6, 24, Math.PI), 0, 2, z, metal);
    forme(new T.TorusGeometry(1.83, 0.24, 7, 24, Math.PI), 0, 2, z - 0.15, teintes[monde][2]!);
    for (const d of [-1, 1]) {
      rond(d * 1.74, 1, z, 0.16, 0.22, 2, teintes[monde][1]!, 8);
      for (const y of [0.11, 1.94]) rond(d * 1.74, y, z, 0.27, 0.25, 0.18, metal, 8);
      rond(d * 1.44, 1.47, z, 0.052, 0.09, 0.24, '#fff2ad', 6, 0, 1.2);
      halo(d * 1.44, 1.48, z + 0.08, metal, 1.2, 0.73);
    }
    for (let j = 0; j < 3; j++) boite(0, 0.029, z - 0.5 * j, 0.67, 0.011, 0.014, metal, 0, 0, 0.72);
    boite(0, 3.44, z, 0.024, 0.72, 0.024, metal);
    forme(new T.OctahedronGeometry(0.15), 0, 3.09, z, '#fff7dd', 0, 0, 1.25);
    halo(0, 3.09, z, metal, 0.82, 0.62);
  }
  // Poussières dorées suspendues dans le couloir pour donner un vrai relief cinétique à la traversée.
  for (let m = 0; m < 28; m++) {
    const mz = -0.6 - (m / 28) * 10.6;
    const mx = Math.sin(m * 2.39996) * (0.45 + (m % 3) * 0.42);
    const my = 0.55 + ((m * 0.618) % 1) * 2.55;
    halo(mx, my, mz, m % 2 === 0 ? '#fff5cd' : metal, 0.22 + (m % 3) * 0.08, 0.72);
  }
  const fin = halo(0, 1.38, -11.8, '#fff5cd', 5, 0.9);
  finir();
  galerie.visible = false;
  return {
    racine,
    portes,
    pieces,
    galerie,
    ton,
    fin,
    apercevoir,
    veiller(t:number,id:Seuil|null){
      const heure=new Date(),minutes=heure.getMinutes();
      if(aiguilles.length){
        aiguilles[0]!.rotation.z=-minutes*Math.PI/30;
        aiguilles[1]!.rotation.z=-(heure.getHours()%12+minutes/60)*Math.PI/6;
      }
      const soir=heure.getHours()>=18||heure.getHours()<7;
      for(const [i,f] of veilles.entries()){
        f.material.opacity=f.parent?.userData.id===id?.85:(soir?.34:.12)*(.86+.6*Math.sin(t*.0013+i*1.94));
      }
      for(const [i,g] of habitants.entries()){
        const rythme=t*.0018+i*2.44;
        g.rotation.z=.24*Math.sin(rythme);
        g.position.y=g.userData.h+.125*Math.sin(rythme*1.22);
        g.scale.setScalar(g.userData.id===id?1.52:1);
      }
    },
    liberer() {
      ferme = true;
      fresque?.dispose();
      for (const groupe of [racine, galerie])
        groupe.traverse((m) => {
          if (m instanceof T.Mesh || m instanceof T.Sprite) {
            if (m instanceof T.Mesh) m.geometry.dispose();
            m.material.dispose();
          }
        });
      insignes.forEach(texture=>texture.dispose());
      haloMap.dispose();
    },
  };
}
