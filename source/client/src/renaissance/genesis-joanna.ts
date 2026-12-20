import {sculpterPortrait} from './genesis-visage';
import {surface,profil} from './genesis-sculpture';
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
    bassin = groupe(node, 0, 0.925),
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
  buste.scale.set(0.924, 1.089, 0.936);
  buste.name = 'Buste Joanna';
  const robe = groupe(buste);
  forme(robe,surface(44,30,(u,v)=>{
    const a=2*Math.PI*u;
    const r=profil(v,[.242,.225,.203,.177,.169,.185,.217,.227,.18])+.005*Math.cos(13*a+v*3);
    return [r*Math.sin(a),v*.57-.066,.727*r*Math.cos(a)+.016*Math.sin(6*v-3)];
  }),nuit);
  tube(robe, cuir, 0, 0.18, 0, 0.183, 0.209, 0.081, 18).scale.z = 0.79;
  bloc(robe, argent, 0, 0.18, 0.159, 0.076, 0.057, 0.014);
  bloc(robe, obsidienne, 0, 0.18, 0.17, 0.052, 0.034, 0.013);
  tube(robe, peau, 0, 0.54, 0, 0.068, 0.077, 0.18);
  boule(robe, peau, 0, 0.464, 0.036, 0.185, 0.068, 0.131);
  for (const s of [-1, 1]) {
    trait(robe, cuir, 0.022, [s * 0.2, 0.495, 0.026], [s * 0.17, 0.417, 0.127], [s * 0.107, 0.216, 0.097]);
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
  trait(robe, argent, 0.004, [-0.1, 0.49, 0.15], [0, 0.42, 0.19], [0.1, 0.49, 0.15]);
  bloc(robe, argent, 0, 0.4, 0.191, 0.014, 0.07, 0.01);
  bloc(robe, argent, 0, 0.41, 0.193, 0.045, 0.013, 0.01);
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
    [-0.096, 0.414, 0.182],
    [0, 0.352, 0.187],
    [0.096, 0.414, 0.182],
    [0.14, 0.5, 0.119],
  );
  souder(robe);
  const coeur = groupe(buste, 0, 0.36, 0.193);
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

  const {tete,yeux,meches}=sculpterPortrait(buste);
  const membres = [-1, 1].map((s) => {
    const jambe = groupe(bassin, s * 0.106),
      cuisse = groupe(jambe),
      genou = groupe(jambe, 0, -0.378);
    jambe.scale.y=1.09;
    forme(cuisse,surface(22,16,(u,v)=>{
      const r=profil(v,[.073,.081,.093,.108,.103]);
      return [Math.sin(u*6.283)*r,(v-1)*.38,Math.cos(u*6.283)*r*1.14+.013*Math.sin(v*3.14)];
    }),nuit);
    boule(cuisse, nuit, 0, -0.367, 0, 0.081);
    forme(genou,surface(22,16,(u,v)=>{
      const r=profil(v,[.061,.057,.07,.08,.074]);
      return [Math.sin(u*6.283)*r,(v-1)*.37,Math.cos(u*6.283)*r-.009*Math.sin(v*3.14)];
    }),obsidienne);
    boule(genou,0x211c2b,0,-.413,.042,.082,.024,.15);
    for(let i=0;i<4;i++)trait(genou,cuir,.004,[-.041,-.23-i*.023,.045],[0,-.24-i*.023,.06],[.041,-.23-i*.023,.045]);
    tube(genou, cuir, 0, -0.125, 0, 0.084, 0.085, 0.044);
    tube(genou, argent, 0, -0.146, 0, 0.086, 0.084, 0.012);
    boule(genou, obsidienne, 0, -0.354, 0.036, 0.078, 0.065, 0.146);
    const bras = groupe(buste, s * 0.205, 0.444),
      manche = groupe(bras),
      coude = groupe(bras, 0, -0.294);
    boule(manche, nuit, s * 0.022, -0.074, 0, 0.081, 0.126, 0.094);
    tube(manche, lin, 0, -0.186, 0, 0.071, 0.064, 0.223);
    forme(coude,surface(18,16,(u,v)=>{
      const r=profil(v,[.041,.051,.061,.067,.062]);
      return [Math.sin(u*6.283)*r,(v-1)*.254,Math.cos(u*6.283)*r];
    }),obsidienne);
    tube(coude, argent, 0, -0.213, 0, 0.055, 0.058, 0.034);
    boule(coude, peau, 0, -.284, 0, .03,.052,.041);
    for(let j=0;j<4;j++)boule(coude,peau,-s*.005,-.338+.005*Math.abs(j-2),-.031+.02*j,.013,.043,.011).rotation.z=-s*.18;
    boule(coude,peau,-s*.013,-.301,.04,.016,.034,.016).rotation.x=-.41;
    if(s===-1){
      boule(manche,0x0d584e,-.021,-.021,0,.097,.083,.111);
      cercle(manche,argent,-.021,-.051,0,.106,.005);
    }
    for (const g of [cuisse, genou, manche, coude]) souder(g);
    return { s, jambe, genou, bras, coude };
  });
  let phase = 0,
    allure = 0,
    elan = 0,
    angle = 0;
  return {
    node,
    animer(delta: number, t: number, vitesse: number, vol = false, voiture = false, porteAuto = false, monte=false) {
      allure = T.MathUtils.damp(allure, voiture ? 0 : Math.min(vitesse / 2.5, 1), 12, delta);
      const course = voiture ? 0 : T.MathUtils.clamp((vitesse - 2.5) / 3, 0, 1);
      phase += delta * (7.4 + 4.25 * course) * allure;
      const bal = Math.sin(phase) * allure;
      bassin.position.y = voiture ? 0.72 : 0.925 + (monte ? .025 : vol ? 0.22 : Math.abs(bal) * 0.042) + Math.sin(2 * t) * 0.005;
      buste.rotation.set(porteAuto ? 0 : voiture ? .08 : vol ? .43*allure : .086*allure+.135*course, voiture || vol ? 0 : -.125*bal, voiture || vol ? 0 : .028*bal);
      tete.rotation.set(
        -0.05 * allure + Math.sin(t * 2) * 0.018,
        0.124 * bal + 0.08 * Math.sin(t * 0.925),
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
        jambe.rotation.x = voiture ? -1.18 : monte ? -.15-s*.14 : vol ? -0.55 - s * 0.12 : bal * s * T.MathUtils.degToRad((48 + 30 * course) / 2) - allure * 0.09;
        genou.rotation.x = voiture ? 1.28 : monte ? .27 : vol ? 0.95 : (0.68 + 0.54 * course) * Math.max(0, s * Math.cos(phase)) * allure;
        bras.rotation.x = porteAuto ? -Math.PI : voiture ? -0.92 : vol ? -0.35 : -s * bal * (0.46 + 0.28 * course);
        bras.rotation.z = s * (porteAuto ? .23 : voiture ? 0.34 : monte ? .58+.25*Math.sin(t*2) : vol ? 0.95 : 0.095 + 0.034 * Math.sin(t * 2) + course * 0.13);
        coude.rotation.x = porteAuto ? .16 : voiture ? -0.42 : -0.14 - allure * (0.34 + course * 0.72);
      }
    },
  };
}
