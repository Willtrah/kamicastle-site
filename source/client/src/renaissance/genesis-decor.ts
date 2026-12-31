import {parement} from './genesis-matieres';
import {construireChateau,galerie,boule,cercle,filet,tore,trait,regrouperLueurs} from './genesis-chateau';
import {pierre} from './genesis-pavage';
import {soleilAnnemasse} from './soleil-annemasse';
import * as T from 'three';
import {
  bloc,
  forme,
  groupe,
  plat,
  souder,
  tau,
  tube,
  type Piece,
  type Tint,
} from './genesis-formes';

const jade = 0x246463,
  or = 0xe7ac56,
  foret = 0x11383f,
  creme = 0xaac5b2,
  orClair = 0xfde19d,
  ardoise = 0x182942;
export const lieux = [
  { nom: 'Bibliothèque', a: 0, teinte: 0x96ffe4 },
  { nom: 'Pavillon d’ambre', a: -0.985, teinte: 0xffbd71 },
  { nom: 'Pavillon de rose', a: 0.985, teinte: 0xffa5aa },
  { nom: 'Pavillon de lune', a: Math.PI, teinte: 0xb6acff },
].map((l) => ({ ...l, x: Math.sin(l.a) * 34, z: -Math.cos(l.a) * 34 }));

function halo(
  texture: T.Texture,
  p: Piece,
  color: number,
  x: number,
  y: number,
  z: number,
  r: number,
  opacity = 0.72,
) {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      color,
      opacity,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  m.position.set(x, y, z);
  m.scale.setScalar(r);
  p.add(m);
  return m;
}
function textureLueur() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!,
    gr = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.15, '#ffffff9e');
  gr.addColorStop(0.41, '#ffffff40');
  gr.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  return texture;
}
function arcade(p: Piece, c: Tint, x: number, y: number, z: number, r: number, h: number, d: number) {
  for (const s of [-1, 1]) tube(p, c, x + s * r, y + h / 2, z, d, d, h, 8);
  forme(p, new T.TorusGeometry(r, d, 6, 24, Math.PI), c, x, y + h, z);
}
function rayons(p: Piece, n: number, r: number, faire: (f: T.Group, i: number) => void) {
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      gr = groupe(p, Math.sin(a) * r, 0, Math.cos(a) * r);
    gr.rotation.y = a;
    faire(gr, i);
  }
}
function kiosque(p: Piece, texture: T.Texture, color: number, lib: boolean, indice: number) {
  const l = plat(color),
    b = plat(0xffdb82),
    M = plat(0xfff0c4);
  const r = lib ? 3.7 : 2.55;
  tube(p, foret, 0, 0.137, 0, r + 0.12, r + 0.5, 0.26, 24);
  tube(p, or, 0, 0.303, 0, r + 0.17, r + 0.22, 0.072, 24);
  tube(p, ardoise, 0, 2.1, 0, r - 0.11, r - 0.11, 3.55, 24);
  rayons(p, 16, r - 0.08, (d, i) => {
    if (i === 0 || i === 1 || i === 15) return;
    tube(d, jade, 0.03, 2, 0, 0.12, 0.19, 3.6, 8);
    tube(d, or, 0.03, 3.54, 0, 0.182, 0.128, 0.19, 8);
    const x = lib ? 0.69 : 0.47;
    bloc(d, i % 3 === 0 ? l : b, x, 2, -0.088, lib ? 0.5 : 0.35, 1.52, 0.045).rotation.y = 0.206;
    bloc(d, foret, x, 2, -0.046, 0.043, 1.54, 0.043);
    bloc(d, foret, x, 2.32, -0.035, 0.54, 0.07, 0.07);
  });
  tube(p, jade, 0, 3.95, 0, r + 0.21, r, 0.27, 24);
  tube(p, or, 0, 4.11, 0, r + 0.26, r + 0.22, 0.07, 24);
  tube(p, foret, 0, 4.43, 0, r - 0.8, r + 0.46, 0.55, 24);
  const step = lib ? 2.3 : 1.55,
    base = lib ? 6.75 : 5.19;
  if (lib) {
    tube(p, foret, 0, 5.25, 0, r - 0.82, r - 0.82, 1.2, 24);
    rayons(p, 20, r - 0.82, (d, i) => {
      bloc(d, i % 4 ? b : l, 0, 5.265, 0, 0.57, 0.86, 0.036);
      bloc(d, jade, 0, 5.27, 0.03, 0.067, 0.88, 0.054);
      tube(d, or, 0.397, 5.27, 0, 0.036, 0.068, 1.18, 7);
    });
    tube(p, or, 0, 5.88, 0, r - 0.76, r - 0.74, 0.12, 24);
    tube(p, jade, 0, 6.11, 0, r - 1.42, r - 0.67, 0.39, 24);
    for (const s of [-1, 1]) {
      const tour = groupe(p, s * (r - 0.48), 0, 1.31);
      tube(tour, jade, 0, 2.57, 0, 0.67, 0.85, 5, 8);
      tube(tour, or, 0, 5.1, 0, 0.79, 0.69, 0.19, 8);
      tube(tour, l, 0, 5.69, 0, 0.49, 0.5, 1.02, 8);
      rayons(tour, 8, 0.52, (d) => tube(d, foret, 0, 5.67, 0, 0.045, 0.054, 1.12, 6));
      tube(tour, foret, 0, 7.27, 0, 0.045, 0.89, 2.21, 8);
      boule(tour, b, 0, 8.4, 0, 0.11);
      halo(texture, tour, 0xffd697, 0, 8.41, 0, 1.22);
    }
  }
  const dome = groupe(p, 0, base - 0.5);
  if (indice === 2) {
    tube(dome, 0x56384c, 0, 0.85, 0, 0.04, 1.94, 1.98, 12);
  } else {
    boule(dome, lib ? 0x277875 : 0x354c67, 0, 0, 0, step, step * 0.94, step);
    // Les nervures ne descendent pas dans le mur opaque.
    for (let i = 0; i < 6; i++)
      forme(dome,new T.TorusGeometry(step,.035,5,32,Math.PI),or).rotation.y=i*Math.PI/6;
  }
  cercle(dome, or, 0, 0.035, 0, step + 0.03, 0.099);
  tube(dome, or, 0, step + 0.26, 0, 0.015, 0.1, 1.04);
  boule(dome, M, 0, step + 0.82, 0, 0.145);
  halo(texture, dome, 0xffd697, 0, step + 0.82, 0, 2.1);
  if (lib) {
    tore(dome, plat(0xffd58f), 0, step + 1.32, 0, 0.54, 0.033);
    tome(dome, l, 0, step + 1.32, 0, 0.234);
  }
  const facade = groupe(p, 0, 0, r + 0.116);
  for (let i = 0; i < 4; i++)
    bloc(facade, i % 2 ? creme : jade, 0, i * 0.083 + 0.04, 0.41 - 0.21 * i, 3.19 - 0.145 * i, 0.084, 0.79);
  bloc(facade, foret, 0, 1.93, -0.185, 2.6, 3.21, 0.39);
  bloc(facade, l, 0, 1.26, 0.033, 1.92, 2.11, 0.07);
  boule(facade, l, 0, 2.3, 0.011, 0.975, 0.957, 0.071);
  for (let i = -2; i <= 2; i++) bloc(facade, jade, i * 0.356, 1.31, 0.082, 0.041, 1.99, 0.052);
  for (let i = 0; i < 6; i++)
    bloc(facade, foret, 0, 2.339, 0.089, 0.044, 1.89, 0.046).rotation.z = (i * Math.PI) / 6;
  bloc(facade, or, 0, 2.339, 0.122, 2, 0.068, 0.04);
  tore(facade, or, 0, 2.339, 0.122, 0.52, 0.057);
  arcade(facade, or, 0, 0.219, 0.164, 1, 2.11, 0.079);
  arcade(facade, creme, 0, 0.219, 0.095, 1.19, 2.11, 0.065);
  for (const s of [-1, 1]) {
    tube(facade, jade, s * 1.377, 1.95, 0.016, 0.149, 0.22, 3.467);
    tube(facade, or, s * 1.377, 3.55, 0.016, 0.27, 0.15, 0.23);
    boule(facade, b, s * 1.377, 1.68, 0.275, 0.127, 0.252, 0.129);
    halo(texture, facade, 0xffbc53, s * 1.377, 1.68, 0.388, 1.92);
  }
  tore(facade, or, 0, 3.97, 0.086, 0.588, 0.11);
  boule(facade, foret, 0, 3.97, 0.072, 0.571, 0.571, 0.115);
  tome(facade, M, 0, 3.97, 0.227, 0.28);
  halo(texture, facade, color, 0, 2, 0.55, 4.46, 0.51);
}
function tome(p: Piece, c: Tint, x: number, y: number, z: number, r: number) {
  const m = forme(p, new T.OctahedronGeometry(r), c, x, y, z);
  m.scale.y = 1.5;
}
function astres(p: Piece, alea: () => number) {
  const fond = new T.ShaderMaterial({
    uniforms: {
      t: { value: 0 }, saison: { value: 0 },
      axeSolaire: { value: new T.Vector3() }, jour: { value: 0 },
      or: { value: 0 }, disque: { value: 0 },
    },
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;uniform float t;uniform float saison;
   uniform vec3 axeSolaire;
   uniform float jour, or, disque;
   float hash2(vec2 p) {
     vec3 k=fract(vec3(p.xyx)*.1031);
     k+=dot(k,k.yzx+33.33);
     return fract((k.x+k.y)*k.z);
   }
   float bruit(vec2 p) {
     vec2 f=fract(p); f=f*f*(3.-2.*f);
     vec2 k=floor(p);
     vec4 h=vec4(hash2(k),hash2(k+vec2(1.,0.)),hash2(k+vec2(0.,1.)),hash2(k+1.));
     return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
   }
   void main(){
    vec3 n=normalize(v);float h=n.y;float a=atan(n.z,n.x);
    vec2 uv=n.xz/(max(h,0.)+.19)+t*.008;
    float f=.52*bruit(uv*3.)+.28*bruit(uv*6.35)+.14*bruit(uv*13.4)+.06*bruit(uv*26.);
    float nuage=smoothstep(.43,.75,f)*(1.-smoothstep(.0,.56,h));
    float l=h-.36-.08*sin(4.*a+t)-.07*cos(3.*a-.41*t);
    float bands=.7+.11*sin(39.*a+l)+.06*sin(214.*a+.5*t);
    float d=distance(n,axeSolaire);
    float proche=exp(-d*2.7);
    vec3 horizon=vec3(.78,.93,.97), zenith=vec3(.055,.32,.61);
    vec3 brume=vec3(.19,.24,.46), hauteNuit=vec3(.008,.025,.10);
    vec3 soie=vec3(.99,.97,.90);
    if(saison==1.) {
      horizon=vec3(1.,.79,.78); zenith=vec3(.32,.44,.81);
      brume=vec3(.41,.19,.38); hauteNuit=vec3(.07,.04,.19);
      soie=vec3(1.,.87,.94);
      nuage=smoothstep(.38,.76,f)*.88;
    }else if(saison==2.){
      horizon=vec3(.86,.95,1.); zenith=vec3(.09,.36,.66);
      brume=vec3(.14,.37,.52); hauteNuit=vec3(.015,.05,.22);
      soie=vec3(.93,.98,1.);
    }else if(saison==3.){
      horizon=vec3(.53,.43,.83); zenith=vec3(.05,.06,.29);
      brume=vec3(.19,.08,.37); hauteNuit=vec3(.04,.02,.15);
      nuage*=.32;
    }
    vec3 c=mix(mix(brume,horizon,jour),mix(hauteNuit,zenith,jour),smoothstep(-.04,.58,h));
    float rasant=or*exp(-abs(h)*5.)*(.54+.46*proche);
    c=mix(c,vec3(1.,.43,.23),rasant);
    vec3 argent=mix(brume*.71,soie,jour);
    c=mix(c,mix(argent,vec3(1.,.67,.51),or*.86),nuage*.78);
    // Le croissant est l’emblème du château. Il s’efface au lever du jour.
    if(saison==3.){
      float bras=h-.25-.26*cos(a*2.);
      float voie=exp(-abs(bras)*5.);
      c+=mix(vec3(.98,.18,.62),vec3(.08,.51,1.),smoothstep(-.6,.6,n.x))*voie*f*(1.72-.78*jour);
      c+=vec3(.96,.57,1.)*pow(bruit(uv*62.),9.)*voie;
    }else if(jour<1.){
      float dm=distance(n,normalize(vec3(-.44,.285,-1.)));
      float ombre=distance(n,normalize(vec3(-.393,.314,-1.)));
      float croissant=(1.-smoothstep(.094,.097,dm))*smoothstep(.073,.092,ombre);
      vec3 aurore=saison==2.?vec3(.13,.96,.78):mix(vec3(.05,.71,.40),vec3(.3,.15,.44),.5+.5*cos(3.*a));
      c+=(1.-jour)*(aurore*bands*exp(-abs(l)*10.)*smoothstep(.05,.28,h)+vec3(.67,.54,.35)*exp(-dm*7.));
      c=mix(c,vec3(1.,.945,.799),croissant*(1.-jour));
    }
    vec3 chaleur=mix(vec3(1.,.94,.76),vec3(1.,.61,.26),or);
    c+=chaleur*(proche*(.18*jour+.51*or)+.82*disque*exp(-d*18.));
    c=mix(c,vec3(1.,.97,.83),disque*(1.-smoothstep(.031,.035,d)));
    gl_FragColor=vec4(c,1.);
   }`,
  });
  const sky = forme(p, new T.SphereGeometry(210, 48, 30), fond);
  sky.renderOrder=-5;
  sky.frustumCulled=false;
  sky.onBeforeRender=(_r,_s,cam)=>sky.matrixWorld.setPosition(cam.position);
  const points = [];
  for (let i = 0; i < 1600; i++) {
    const a = alea() * tau,
      r = 165;
    points.push(Math.cos(a) * r, 8 + alea() * 145, Math.sin(a) * r);
  }
  const ciel = new T.BufferGeometry();
  ciel.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  const etoiles = new T.Points(ciel, new T.PointsMaterial({
    color: 0xffffdf, size: 0.145, sizeAttenuation: true, fog: false, transparent:true, depthWrite:false,
  }));
  etoiles.frustumCulled=false;
  etoiles.onBeforeRender=(_r,_s,cam)=>etoiles.matrixWorld.setPosition(cam.position);
  p.add(etoiles);
  return {fond,etoiles};
}
export function construireDecor(scene: T.Scene) {
  let seed = 21;
  const alea = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const lumiere = textureLueur();
  const ensemble = groupe(scene),
    fixe = groupe(ensemble);
  const haloOr = plat(0xffdc87),
    veille = plat(0xa6ffe8),
    orbe = plat(0xffebb2);
  const brume = new T.FogExp2(0x303d75, .0039);
  scene.fog = brume;
  const {fond:ciel,etoiles} = astres(ensemble, alea);
  const jour = new T.HemisphereLight();
  const soleil = new T.DirectionalLight();
  const rebond = new T.DirectionalLight();
  rebond.position.set(6,4,-8);
  scene.add(jour, soleil, soleil.target, rebond);
  soleil.castShadow=true;
  Object.assign(soleil.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:65});
  soleil.shadow.normalBias=.018;soleil.shadow.bias=-.00022;soleil.shadow.radius=2;

  // Jour, reflets, ombres et ciel partagent une horloge. Le rendu peut être
  // suspendu ou en mouvement réduit sans désynchroniser l’heure solaire.
  const direction = new T.Vector3(), teinte = new T.Color();
  const lune = new T.Vector3(-.44, .45, -1).normalize();
  let intervalle = -1;
  let saison = 0;
  function eclairer(i: number) {
    const instant = Date.now(), tranche = Math.floor(instant/5000);
    if (intervalle===tranche && i===saison) return;
    intervalle = tranche;
    saison = i;
    const s = soleilAnnemasse(instant);
    const axe = ciel.uniforms.axeSolaire!.value as T.Vector3;
    axe.set(s.est,s.haut,s.sud);
    ciel.uniforms.saison!.value=i;
    ciel.uniforms.jour!.value=s.jour;
    ciel.uniforms.or!.value=s.or;
    ciel.uniforms.disque!.value=s.disque;
    etoiles.material.opacity=i===3 ? .6+.4*s.etoiles : s.etoiles;
    etoiles.visible=etoiles.material.opacity>.001;
    brume.density=i===3?.005:.0039;
    brume.color.setHex([0x303d75,0x683061,0x245e85,0x31145e][i]!)
      .lerp(teinte.setHex([0xc7edf8,0xffcaca,0xdaf3ff,0x886ed3][i]!),s.jour)
      .lerp(teinte.setHex(0xff805a),s.or*.55);
    jour.intensity=.68+s.jour*[.36,.4,.32,.19][i]!;
    jour.groundColor.setHex(0x655187).lerp(teinte.setHex(0x9888ae),s.jour);
    jour.color.setHex(0x9cb8ff).lerp(teinte.setHex([0xfff8ec,0xffdfec,0xdaefff,0xb9acff][i]!),s.jour);
    soleil.intensity=1.38+s.jour*[1.54,1.58,.92,.4][i]!;
    soleil.color.setHex(0xa6c8ff).lerp(teinte.setHex([0xffedcd,0xffdfbf,0xe4f3ff,0xfb87d4][i]!),s.jour)
      .lerp(teinte.setHex(0xffb16f),s.or*.88);
    rebond.color.setHex([0x82cfff,0xff99bb,0x7dc7ff,0x42dbff][i]!);
    rebond.intensity=1.1+.36*s.jour;
    scene.environmentIntensity=.27+.25*s.jour;
    // Au ras de l’horizon, limiter la longueur des ombres dans la carte
    // mobile de 24 m. La nuit, le croissant reprend le rôle de la source.
    direction.copy(axe);
    direction.y=Math.max(.16,direction.y);
    direction.normalize().lerp(lune,1-T.MathUtils.smoothstep(s.altitude,-8,-.83)).setLength(27);
    soleil.position.copy(soleil.target.position).add(direction);
  }
  eclairer(0);
  // Une cour en marqueterie de jade, sur une mer de nuages.
  tube(fixe, foret, 0, -0.72, 0, 52, 49, 1.4, 96);
  for (let r = 1; r < 13; r++) {
    const n = 6 * r;
    for (let i = 0; i < n; i++) {
      const geo = new T.RingGeometry(r - 1 + 0.012, r - 0.012, 4, 1, (i * tau) / n + 0.002, tau / n - 0.004);
      const v = [0x3e766f, 0x417574, 0x43786e, 0x4c8276][Math.floor(alea() * 4)]!;
      forme(fixe, geo, v).rotation.x = -Math.PI * 0.5;
    }
  }
  for (const r of [1.35, 1.51, 3.15, 3.43, 6.26, 6.41, 9.24, 9.36, 12.25, 12.67])
    filet(fixe, orClair, 0.014, r, 0.024, 96);
  for (const r of [16, 24, 32, 40, 47.5]) filet(fixe, r % 16 ? 0x2e7d6b : orClair, 0.009, r, 0.09, 128);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau;
    const avenue = groupe(fixe, Math.sin(a) * 29, 0, -Math.cos(a) * 29);
    avenue.rotation.y = -a;
    bloc(avenue, 0x2b665f, 0, 0.008, 0, 2.4, 0.018, 38);
    for (const cote of [-1, 1]) bloc(avenue, orClair, cote * 1.12, 0.02, 0, 0.07, 0.02, 38);
  }
  rayons(fixe, 12, 0, (g, i) => {
    const taille = i % 3 ? 2.14 : 3.17;
    for (const s of [-1, 1])
      trait(
        g,
        orClair,
        0.017,
        [s * 0.23, 0.017, 0.95],
        [s * 0.158, 0.017, taille * 0.745],
        [0, 0.017, taille],
      );
  });
  rayons(fixe, 96, 6.32, (g, i) =>
    bloc(g, i % 4 ? or : orClair, 0, 0.017, 0, 0.048, 0.019, i % 4 ? 0.078 : 0.245),
  );
  const habiller = parement();
  const sites = lieux.map((lieu, i) => {
    const arc = groupe(ensemble, Math.sin(lieu.a) * 39.5, 0, -Math.cos(lieu.a) * 39.5);
    arc.rotation.y = -lieu.a;
    const r = i === 0 ? 3.7 : 2.55;
    const autel = groupe(arc, 0, 0, 3.7 - r);
    if(i===0) {
      construireChateau(autel);
      for(const s of [-1,1]){
        halo(lumiere,autel,0x52ffdd,s*2.94,3.62,5.17,2.4,.48);
        for(let j=0;j<4;j++)halo(lumiere,autel,0xffbb60,s*2,.81,5.6+j*2.115,1.57,.29);
      }
      halo(lumiere,autel,0x77ffd7,0,2.44,1.5,4.4,.48);
    }
    else kiosque(autel, lumiere, lieu.teinte, false, i);
    regrouperLueurs(arc,lumiere);
    souder(arc);
    habiller(arc);
    const chemin = groupe(fixe);
    chemin.rotation.y = -lieu.a;
    for (const s of [-1, 1]) {
      bloc(chemin, orClair, s * 1.05, 0.018, -19, 0.045, 0.016, 30);
      for (let j = 0; j < 12; j++)
        bloc(chemin, veille, s * 1.05, 0.03, -(6 + j * 2.5), 0.16, 0.023, 0.16).rotation.y = Math.PI / 4;
    }
    return arc;
  });
  // Reliefs en strates et grandes arches suspendues.
  rayons(fixe, 33, 52, (g, i) => {
    const r = 0.55 + alea() * 1.34;
    tube(g, foret, 0, -3.22, 0, r + 0.2, 0.06, 5 + alea() * 2, 6);
    for (let j = 0; j < 4; j++)
      tube(g, i % 3 ? 0x1e5d60 : 0x36726a, 0, 0.45 + j * 1.36, 0, 0.042, r * 1.33 - j * 0.22, 3.74, 7);
  });
  souder(fixe);
  const solJade=fixe.children.find(o=>o instanceof T.Mesh && o.material instanceof T.MeshLambertMaterial) as T.Mesh;
  pierre(solJade);
  const teintes=solJade.geometry.getAttribute('color'), original=teintes.array.slice();
  const motes = [],
    mats = new T.PointsMaterial({
      color: 0xffedb5,
      size: 0.16,
      sizeAttenuation: true,
      transparent: true,
      blending: T.AdditiveBlending,
      map: lumiere,
      depthWrite: false,
    });
  for (let i = 0; i < 570; i++) motes.push((alea() - 0.5) * 96, alea() * 18 + 0.4, (alea() - 0.5) * 96);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(motes, 3));
  const lucioles = new T.Points(geo, mats);
  ensemble.add(lucioles);
  const boussole = groupe(ensemble);
  for (let i = 0; i < 3; i++) {
    const pendule = tore(boussole, i === 1 ? veille : haloOr, 0, 0, 0, 0.48 - i * 0.08, 0.018, 32);
    pendule.rotation.y = (tau / 3) * i;
    pendule.rotation.x = i;
  }
  tome(boussole, veille, 0, 0, 0, 0.139);
  souder(boussole);
  halo(lumiere, boussole, 0x7affce, 0, 0, 0, 1.64);
  return {
    ensemble,
    sites,
    habiller,
    lumiere,
    soleil,
    direction,
    saison(i:number){
      eclairer(i);
      const nuance=new T.Color([0,0xa35e88,0x86b9dd,0x343376][i]!);
      teintes.array.set(original);
      if(i)for(let k=0;k<teintes.count;k++){
        if(teintes.getY(k)>teintes.getX(k)*1.25){
          const l=.66+teintes.getY(k)*1.3;
          teintes.setXYZ(k,nuance.r*l,nuance.g*l,nuance.b*l);
        }
      }
      teintes.needsUpdate=true;
    },
    animer(t: number) {
      boussole.rotation.y = t * 0.66;
      boussole.position.y = 1.28 + 0.112 * Math.sin(1.7 * t);
      lucioles.rotation.y = t * 0.026;
      lucioles.position.y = 0.23 * Math.sin(t * 0.6);
      ciel.uniforms.t!.value = t * 0.1;
      eclairer(saison);
    },
  };
}

// L’intérieur, hors champ jusqu’au passage de la porte, ne charge aucune image.
export function salle(scene: T.Scene, texture: T.Texture) {
  const salle = groupe(scene),
    fixe = groupe(salle);
  const b = plat(0xffcb71),
    l = plat(0x9fffe8),
    livres = [0x75254a, 0xe29d4c, 0x337278, 0x244254, 0x52847a, 0x895034];
  tube(fixe, ardoise, 0, 5, 0, 13, 13, 11, 48);
  galerie(fixe);
  // Demi-cercle de bibliothèques liées par des ogives de laiton.
  for (let i = -3; i <= 3; i++) {
    const g = groupe(fixe, Math.sin(0.52 * i) * 5, 0, -Math.cos(0.52 * i) * 5);
    g.rotation.y = -0.52 * i;
    bloc(g, 0x321f30, 0, 2.52, 0, 2.72, 5.51, 0.25);
    for (const s of [-1, 1]) tube(g, or, 1.3 * s, 2.624, 0.2, 0.09, 0.13, 5.33, 9);
    if (i === 0) {
      bloc(g, l, 0, 2.08, 0.18, 2.26, 3.94, 0.04);
      boule(g, l, 0, 4, 0.19, 1.14, 1.14, 0.051);
      for (let j = -2; j <= 2; j++) bloc(g, foret, j * 0.436, 2.01, 0.26, 0.061, 4.12, 0.06);
      arcade(g, or, 0, 0, 0.24, 1.123, 4, 0.069);
      tore(g, or, 0, 3.984, 0.285, 0.8, 0.059);
      halo(texture, g, 0x76ffc9, 0, 3.54, 0.56, 5.53, 0.81);
    } else {
      for (let j = 0; j < 7; j++) {
        bloc(g, or, 0, 0.29 + j * 0.64, 0.22, 2.51, 0.069, 0.48);
        for (let k = 0; k < 11; k++) {
          const x = -1.07 + k * 0.214;
          const h = 0.41 + Math.sin(k * 2 - j + i) * 0.093;
          bloc(
            g,
            livres[Math.abs(i * 11 + j + 3 * k) % 6]!,
            x,
            0.33 + 0.64 * j + h * 0.5,
            0.248,
            0.197,
            h,
            0.323,
          );
          bloc(g, orClair, x, 0.43 + 0.64 * j, 0.416, 0.167, 0.019, 0.016);
        }
      }
      arcade(g, or, 0, 0, 0.385, 1.24, 4, 0.081);
      tome(g, b, 0, 4.758, 0.456, 0.194);
      halo(texture, g, 0xffbb60, 0, 4.76, 0.477, 2);
    }
  }
  tube(fixe, jade, 0, -0.076, 0, 7, 7, 0.15, 48);
  for (const r of [1, 1.24, 3.09, 3.22, 4.81]) cercle(fixe, orClair, 0, 0, 0, r, 0.028);
  for (const s of [-1, 1]) {
    const pup = groupe(fixe, s * 1.79, 0, -1.7);
    tube(pup, jade, 0, 0.65, 0, 0.161, 0.31, 1.27);
    tube(pup, or, 0, 1.34, 0, 0.47, 0.23, 0.19);
    boule(pup, b, 0, 1.74, 0, 0.139, 0.41, 0.141);
    halo(texture, pup, 0xffad43, 0, 1.75, 0, 2.83);
  }
  const lutrin = groupe(fixe, 0, 0, -1.938);
  tube(lutrin, foret, 0, 0.55, 0, 0.454, 0.682, 1.069);
  tube(lutrin, or, 0, 1.116, 0, 1, 0.727, 0.17);
  for (const s of [-1, 1])
    bloc(lutrin, orClair, s * 0.364, 1.386, 0, 0.727, 0.109, 0.887).rotation.z = s * 0.189;
  souder(fixe);
  regrouperLueurs(fixe, texture);
  const livre = groupe(salle, 0, 2.01, -1.97);
  tore(livre, b, 0, 0, 0, 0.46, 0.017);
  tore(livre, l, 0, 0, 0, 0.33, 0.017);
  tome(livre, l, 0, 0, 0, 0.163);
  souder(livre);
  halo(texture, livre, 0x9bffb5, 0, 0, 0, 1.4);
  salle.visible = false;
  return { salle, livre };
}
