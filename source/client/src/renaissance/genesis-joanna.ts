import * as T from 'three';
import {
  bloc,
  boule,
  cercle,
  forme,
  groupe,
  plat,
  souder,
  tore,
  trait,
  tube,
  type Piece,
} from './genesis-formes';

// Anatomie en unités du monde, origine entre les semelles. Silhouette inspirée de la charte du secteur 10.
export function joannaGenesis(parent: Piece) {
  const node = groupe(parent),
    bassin = groupe(node, 0, 0.89),
    buste = groupe(bassin);
  const peau = 0xf4af89,
    cheveux = 0x1e1621,
    nuit = 0x242439,
    obsidienne = 0x101220;
  const lin = 0x3e4563,

    argent = 0xe3dbce,
    cuir = 0x5b3741;
  const lueur = plat(0x9ffff1),
    iris = 0x709a77;
  buste.scale.set(0.94, 1.06, 0.96);
  buste.name = 'Buste Joanna';
  const robe = groupe(buste);
  tube(robe, nuit, 0, 0.075, 0, 0.175, 0.275, 0.27, 20).scale.z = 0.76;
  tube(robe, nuit, 0, 0.34, 0, 0.238, 0.163, 0.34, 20).scale.z = 0.74;
  tube(robe, cuir, 0, 0.18, 0, 0.183, 0.209, 0.081, 18).scale.z = 0.79;
  bloc(robe, argent, 0, 0.18, 0.159, 0.076, 0.057, 0.014);
  bloc(robe, obsidienne, 0, 0.18, 0.17, 0.052, 0.034, 0.013);
  tube(robe, peau, 0, 0.54, 0, 0.081, 0.103, 0.18);
  boule(robe, peau, 0, 0.464, 0.036, 0.204, 0.058, 0.129);
  for (const s of [-1, 1]) {
    trait(robe, cuir, 0.022, [s * 0.2, 0.495, 0.026], [s * 0.17, 0.417, 0.131], [s * 0.107, 0.216, 0.121]);
    for (let i = 0; i < 4; i++)
      boule(
        robe,
        obsidienne,
        s * (0.064 + 0.025 * i),
        0.46 + 0.007 * i,
        0.164 - 0.01 * i,
        0.007,
        0.015,
        0.006,
      ).rotation.z = s * 0.62;
    bloc(robe, argent, s * 0.15, 0.381, 0.139, 0.043, 0.039, 0.018).rotation.z = -s * 0.32;
  }
  // Encolure carrée du top noir, clavicules et tatouages végétaux de la charte.
  boule(robe, peau, 0, 0.485, 0.06, 0.145, 0.055, 0.035);
  bloc(robe, obsidienne, 0, 0.44, 0.145, 0.3, 0.03, 0.02);
  for (const s of [-1, 1]) {
    trait(robe, 0x24352e, 0.006, [s * 0.045, 0.455, 0.15], [s * 0.11, 0.49, 0.145], [s * 0.165, 0.515, 0.12]);
    for (let i = 0; i < 4; i++) {
      const feuille = boule(robe, 0x2e4a3e, s * (0.07 + i * 0.03), 0.475 + i * 0.014, 0.15 - i * 0.006, 0.018, 0.009, 0.005);
      feuille.rotation.z = s * (0.55 + i * 0.12);
    }
  }
  // Fine chaîne et croix argentée au-dessus du cœur noir.
  trait(robe, argent, 0.004, [-0.1, 0.49, 0.15], [0, 0.42, 0.168], [0.1, 0.49, 0.15]);
  bloc(robe, argent, 0, 0.4, 0.17, 0.014, 0.07, 0.01);
  bloc(robe, argent, 0, 0.41, 0.171, 0.045, 0.013, 0.01);
  // Ras-du-cou de perles ; le bandana passe sur les cheveux, pas en col vert.
  for (let i = 0; i < 15; i++) {
    const a = -1.42 + i * 0.203;
    boule(robe, argent, Math.sin(a) * 0.144, 0.492 - 0.031 * Math.cos(a), 0.024 + 0.147 * Math.cos(a), 0.009);
  }
  trait(
    robe,
    argent,
    0.005,
    [-0.14, 0.5, 0.119],
    [-0.096, 0.414, 0.164],
    [0, 0.352, 0.159],
    [0.096, 0.414, 0.164],
    [0.14, 0.5, 0.119],
  );
  souder(robe);
  const coeur = groupe(buste, 0, 0.36, 0.175);
  for (const c of [-1, 1])
    boule(coeur, obsidienne, c * 0.014, -0.023, 0, 0.018, 0.023, 0.009).rotation.z = -0.42 * c;
  boule(coeur, obsidienne, 0, -0.04, 0, 0.019, 0.018, 0.009);
  tore(coeur, argent, 0, -0.032, 0, 0.037, 0.004, 16);
  souder(coeur);

  const cape = groupe(buste, 0, 0.51, -0.115);
  const tissu = new T.Shape();
  tissu.moveTo(-0.18, 0);
  tissu.lineTo(0.18, 0);
  tissu.lineTo(0.35, -0.67);
  tissu.lineTo(0.19, -0.6);
  tissu.lineTo(0.045, -0.8);
  tissu.lineTo(-0.18, -0.6);
  tissu.lineTo(-0.31, -0.68);
  forme(cape, new T.ExtrudeGeometry(tissu, { bevelEnabled: false, depth: 0.019 }), 0x173f4c);
  trait(
    cape,
    0x73ddc1,
    0.008,
    [-0.278, -0.586, -0.006],
    [-0.18, -0.534, -0.006],
    [0.041, -0.701, -0.006],
    [0.181, -0.543, -0.006],
    [0.3, -0.6, -0.006],
  );
  tore(cape, argent, 0, -0.402, -0.011, 0.089, 0.009, 20);
  bloc(cape, lueur, 0, -0.4, -0.014, 0.078, 0.078, 0.015).rotation.z = 0.785;
  souder(cape);

  const tete = groupe(buste, 0, 0.65),
    portrait = groupe(tete);
  tete.name = 'Tête Joanna';
  tete.scale.set(0.84, 0.9, 0.88);
  // Un seul volume continu, légèrement resserré au menton. Les dégradés suivent les pommettes.
  const visage=new T.SphereGeometry(1,72,48);
  const pts=visage.getAttribute('position'), nuances=new Float32Array(3*pts.count);
  const bosse=(x:number,y:number)=>Math.exp(-x*x-y*y);
  for(let i=0;i<pts.count;i++){
    let x=pts.getX(i),v=pts.getY(i),z=pts.getZ(i);
    const y=.224+v*.315;
    x*=.274*(1-.23*Math.max(0,-v)**1.35);
    const a=Math.abs(x);
    const nez=.039*bosse(x/.029,(y-.131)/.031)+.022*bosse(x/.019,(y-.183)/.074);
    const joue=bosse((a-.145)/.083,(y-.149)/.045);
    const paupiere=bosse((a-.107)/.066,(y-.214)/.047);
    z=.016+z*.246+(z>0?nez+.012*joue-.011*paupiere+.016*bosse(x/.083,(y-.067)/.043):0);
    pts.setXYZ(i,x,y,z);
    const couleur=new T.Color(0xffc7a6).lerp(new T.Color(0xea796b),.41*joue+.23*paupiere);
    couleur.multiplyScalar(.94+.08*v).toArray(nuances,3*i);
  }
  visage.computeVertexNormals();
  visage.setAttribute('color',new T.BufferAttribute(nuances,3));
  forme(tete,visage,new T.MeshStandardMaterial({vertexColors:true,roughness:.65}));
  const yeux=groupe(tete,0,.209,.242);
  const meches=groupe(tete);
  // Mèches fuselées suivant une raie légèrement décentrée et deux vagues au niveau des épaules.
  function boucle(points:[number,number,number][],r:number,c:number){
    const courbe=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const geo=new T.TubeGeometry(courbe,18,r,8,false);
    const pos=geo.getAttribute('position');
    for(let i=0;i<=18;i++){
      const centre=courbe.getPointAt(i/18);
      const largeur=Math.max(.018,Math.sin(.54+2.6*(i/18)**1.8)**.71);
      for(let j=0;j<=8;j++){
        const k=i*9+j;
        const p=new T.Vector3().fromBufferAttribute(pos,k).sub(centre).multiplyScalar(largeur);
        pos.setXYZ(k,centre.x+p.x,centre.y+p.y,centre.z+p.z*.76);
      }
    }
    geo.computeVertexNormals();forme(meches,geo,c);
  }
  boule(meches,cheveux,0,.255,-.071,.299,.332,.267);
  for(let k=-7;k<=7;k++){
    const x=k*.037, h=.032*Math.sin(1.7*k);
    boucle([[x*.18,.55,-.11],[x*.87,.36,-.277+.105*(k/7)**2],[x,.12,-.273+.09*(k/7)**2],
      [x+.015,-.132,-.208+h],[x*1.15,-.235+h,-.235],[x*1.25+.04*Math.sin(k),-.308+h,-.299+.02*Math.cos(k)]],.071,k%3===0?0x302330:cheveux);
  }
  for(const a of [-1,1]){
    const oeil=groupe(yeux,a*.108,0,-.006);
    oeil.rotation.y=.43*a;oeil.rotation.z=.074*a;
    boule(oeil,0xfff6ea,0,0,0,.066,.032,.014);
    boule(oeil,0x231e21,-.004*a,0,.009,.031,.033,.009);
    boule(oeil,iris,-.004*a,-.002,.015,.027,.029,.008);
    boule(oeil,0x9f8050,-.004*a,-.002,.021,.019,.02,.005);
    boule(oeil,plat(0x171522),-.004*a,.003,.025,.014,.019,.004);
    boule(oeil,plat(0xffffff),-.012,.015,.03,.008);
    boule(oeil,plat(0xffefd6),.007,-.009,.029,.004);
    trait(oeil,0x221422,.006,[-a*.064,0,.009],[-a*.014,.031,.014],[a*.028,.031,.013],[a*.06,.014,.009],[a*.085,.027,.002]);
    for(let i=0;i<3;i++)trait(oeil,cheveux,.002,[a*(.042+i*.008),.024,.012],[a*(.055+i*.009),.033,.014],[a*(.064+i*.01),.04,.015]);
    trait(oeil,0x914e43,.002,[-a*.05,-.015,.009],[0,-.031,.01],[a*.06,-.009,.003]);
    trait(portrait,cheveux,.009,[a*.049,.281,.252],[a*.121,.296,.233],[a*.171,.295,.209],[a*.194,.278,.188]);
    boule(portrait,0xa25549,a*.016,.122,.278,.006,.003,.004);
    trait(portrait,0xad4455,.008,[0,.067,.25],[a*.022,.071,.246],[a*.05,.066,.236],[a*.07,.078,.228]);
    trait(portrait,0xe68884,.008,[0,.049,.245],[a*.033,.053,.241],[a*.066,.078,.23]);
    boule(portrait,peau,a*.26,.147,.05,.04,.061,.035);
    boule(portrait,argent,a*.278,.105,.147,.013);
    tore(portrait,argent,a*.283,.052,.145,.041,.005,20).rotation.y=a*.45;
    tube(portrait,lueur,a*.285,-.029,.146,.012,.001,.088,6);
    for(let j=0;j<6;j++){
      const z=.127-j*.051;
      boucle([[a*.043,.526,z*.46],[a*.225,.441,z],[a*.289,.242,z],[a*(.272+j*.006),.042,z-.058],
        [a*.312,-.113,z-.04],[a*.268,-.267+.02*j,z+.005],[a*(.343+.01*j),-.308+.021*j,z-.032]],.064,j%3?cheveux:0x322432);
    }
    for(let j=0;j<5;j++){
      const y=.009*j;
      boucle([[-.02,.531,.108],[a*.068,.518+y,.189-y],[a*.19,.384+y,.211-y],[a*.249,.284+y,.173-y],
        [a*(.231+j*.008),.145,.162-y],[a*.269,.04,.16-y],[a*(.24+j*.016),-.136+.019*j,.227-y]],.027+.006*j,j===2?0x392937:cheveux);
    }
  }
  boule(portrait,0xfff0e2,0,.061,.247,.037,.005,.005);
  souder(portrait);souder(yeux);souder(meches);
  meches.children.forEach(o=>{
    if(o instanceof T.Mesh){
      o.material.dispose();o.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.41,metalness:.08});
    }
  });
  const membres = [-1, 1].map((s) => {
    const jambe = groupe(bassin, s * 0.11),
      cuisse = groupe(jambe),
      genou = groupe(jambe, 0, -0.378);
    tube(cuisse, nuit, 0, -0.181, 0, 0.097, 0.079, 0.399);
    boule(cuisse, nuit, 0, -0.367, 0, 0.081);
    tube(genou, obsidienne, 0, -0.178, 0, 0.076, 0.064, 0.369);
    tube(genou, cuir, 0, -0.125, 0, 0.084, 0.085, 0.044);
    tube(genou, argent, 0, -0.146, 0, 0.086, 0.084, 0.012);
    boule(genou, obsidienne, 0, -0.354, 0.036, 0.089, 0.068, 0.149);
    const bras = groupe(buste, s * 0.205, 0.444),
      manche = groupe(bras),
      coude = groupe(bras, 0, -0.294);
    boule(manche, nuit, s * 0.022, -0.074, 0, 0.092, 0.14, 0.112);
    tube(manche, lin, 0, -0.186, 0, 0.071, 0.064, 0.223);
    tube(coude, obsidienne, 0, -0.116, 0, 0.071, 0.048, 0.253);
    tube(coude, argent, 0, -0.213, 0, 0.055, 0.058, 0.034);
    boule(coude, peau, 0, -0.295, 0, 0.046, 0.078, 0.048);
    for (const g of [cuisse, genou, manche, coude]) souder(g);
    return { s, jambe, genou, bras, coude };
  });
  let phase = 0,
    allure = 0,
    elan = 0,
    angle = 0;
  return {
    node,
    animer(delta: number, t: number, vitesse: number, vol = false, voiture = false, porteAuto = false) {
      allure = T.MathUtils.damp(allure, voiture ? 0 : Math.min(vitesse / 2.5, 1), 12, delta);
      const course = voiture ? 0 : T.MathUtils.clamp((vitesse - 2.5) / 3, 0, 1);
      phase += delta * (7.4 + 4.25 * course) * allure;
      const bal = Math.sin(phase) * allure;
      bassin.position.y = voiture ? 0.72 : 0.9 + (vol ? 0.22 : Math.abs(bal) * 0.042) + Math.sin(2 * t) * 0.005;
      buste.rotation.set(porteAuto ? 0 : voiture ? .08 : vol ? .43*allure : .086*allure+.135*course, voiture || vol ? 0 : -.125*bal, voiture || vol ? 0 : .028*bal);
      tete.rotation.set(
        -0.05 * allure + Math.sin(t * 2) * 0.018,
        0.124 * bal + 0.08 * Math.sin(t * 0.89),
        0.024 * Math.sin(t),
      );
      yeux.scale.y = 1 - 0.94 * Math.max(0, Math.cos(t * 1.6)) ** 110;
      cape.rotation.x = voiture ? 0.12 : 0.316 + allure * 0.48 + Math.sin(t * 4) * (0.04 + 0.09 * allure);
      meches.rotation.x=.021*Math.sin(t*2.7)+.07*allure;
      meches.rotation.z=.038*bal;
      cape.rotation.z = voiture ? 0 : bal * 0.104;
      elan += (-angle * 45 - elan * 6 + bal * 12) * Math.min(delta, 0.05);
      angle += elan * Math.min(delta, 0.05);
      coeur.rotation.z = angle;
      for (const { s, jambe, genou, bras, coude } of membres) {
        jambe.rotation.x = voiture ? -1.18 : vol ? -0.55 - s * 0.12 : bal * s * T.MathUtils.degToRad((48 + 30 * course) / 2) - allure * 0.09;
        genou.rotation.x = voiture ? 1.28 : vol ? 0.95 : (0.68 + 0.54 * course) * Math.max(0, s * Math.cos(phase)) * allure;
        bras.rotation.x = porteAuto ? -Math.PI : voiture ? -0.92 : vol ? -0.35 : -s * bal * (0.46 + 0.28 * course);
        bras.rotation.z = s * (porteAuto ? .23 : voiture ? 0.34 : vol ? 0.95 : 0.157 + 0.034 * Math.sin(t * 2) + course * 0.13);
        coude.rotation.x = porteAuto ? .16 : voiture ? -0.42 : -0.14 - allure * (0.34 + course * 0.72);
      }
    },
  };
}
