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
    cheveux = 0x171424,
    nuit = 0x242439,
    obsidienne = 0x101220;
  const lin = 0x3e4563,
    lagon = 0x1f8179,
    argent = 0xe3dbce,
    cuir = 0x5b3741;
  const lueur = plat(0x9ffff1),
    iris = 0x639886;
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
  boule(portrait, peau, 0, 0.214, 0.019, 0.281, 0.305, 0.247);
  boule(portrait, cheveux, 0, 0.248, -0.066, 0.313, 0.348, 0.272);
  // Visage ovale : mâchoire et menton doux, pommettes, nez fin, sourire solaire.
  trait(portrait, 0xd98d6d, 0.007, [0, 0.205, 0.262], [0.008, 0.155, 0.278], [-0.012, 0.135, 0.262]);
  boule(portrait, peau, 0, 0.132, 0.27, 0.018, 0.013, 0.012);
  trait(portrait, 0xa83f47, 0.008, [-0.062, 0.085, 0.235], [-0.025, 0.062, 0.252], [0.025, 0.062, 0.252], [0.062, 0.088, 0.235]);
  boule(portrait, plat(0xfff8ee), 0, 0.072, 0.248, 0.032, 0.011, 0.006);
  const yeux = groupe(tete, 0, 0.207, 0.257);
  for (const s of [-1, 1]) {
    const oeil = groupe(yeux, s * 0.112, -0.007, -0.009);
    oeil.rotation.y = 0.35 * s;
    boule(oeil, 0xffeee0, 0, 0, 0, 0.058, 0.04, 0.011);
    boule(oeil, 0x8a6a3b, -s * 0.008, 0, 0.009, 0.034, 0.04, 0.009);
    boule(oeil, iris, -s * 0.008, 0, 0.014, 0.027, 0.034, 0.008);
    boule(oeil, obsidienne, -s * 0.008, 0.004, 0.019, 0.017, 0.028, 0.007);
    boule(oeil, plat(0xfffaf2), -0.013, 0.025, 0.023, 0.011);
    trait(oeil, obsidienne, 0.009, [-s * 0.064, 0.012, 0.012], [0, 0.05, 0.01], [s * 0.079, 0.032, 0.004]);
    trait(
      portrait,
      cheveux,
      0.009,
      [s * 0.062, 0.282, 0.26],
      [s * 0.122, 0.293, 0.252],
      [s * 0.171, 0.277, 0.22],
    );
    boule(portrait, 0xe68c7d, s * 0.158, 0.144, 0.207, 0.035, 0.01, 0.007).rotation.y = 0.54 * s;
    // Mèches effilées, perles et boucle en dague.
    for (let i = 0; i < 4; i++) {
      const m = 0.045 * i;
      boule(
        portrait,
        i === 2 ? 0x292335 : cheveux,
        s * (0.258 + 0.012 * i),
        0.099 - 0.012 * i,
        0.069 - m * 2,
        0.065,
        0.344 + 0.021 * i,
        0.09,
      ).rotation.x = 0.26;
    }
    boule(portrait, cheveux, s * 0.235, 0.286, 0.187, 0.055, 0.244, 0.065).rotation.z = 0.29 * s;
    boule(portrait, 0x211e2c, s * 0.153, 0.422, 0.181, 0.074, 0.201, 0.109).rotation.z = 0.76 * s;
    trait(
      portrait,
      0x373149,
      0.007,
      [s * 0.012, 0.55, 0.09],
      [s * 0.151, 0.478, 0.236],
      [s * 0.24, 0.295, 0.246],
    );
    boule(portrait, peau, s * 0.27, 0.133, 0.071, 0.044, 0.059, 0.039);
    boule(portrait, argent, s * 0.293, 0.105, 0.145, 0.024);
    trait(
      portrait,
      argent,
      0.009,
      [s * 0.291, 0.096, 0.146],
      [s * 0.291, 0.032, 0.155],
      [s * 0.291, -0.042, 0.149],
    );
    bloc(portrait, argent, s * 0.291, 0.018, 0.15, 0.058, 0.012, 0.014);
    tube(portrait, lueur, s * 0.291, -0.06, 0.15, 0.015, 0.001, 0.109, 4);
  }
  // Frange légère texturée et bandana brodé sur la chevelure noire jais.
  for (let i = -4; i <= 4; i++) {
    const meche = boule(portrait, i % 2 ? 0x211d31 : cheveux, i * 0.05, 0.435 - Math.abs(i) * 0.01, 0.21 - Math.abs(i) * 0.01, 0.032, 0.105 - Math.abs(i) * 0.008, 0.04);
    meche.rotation.z = i * 0.09;
    meche.rotation.x = 0.18;
  }
  boule(portrait, lagon, 0, 0.49, -0.025, 0.29, 0.075, 0.25);
  for (let i = -3; i <= 3; i++) boule(portrait, argent, i * 0.065, 0.525 - Math.abs(i) * 0.014, 0.19 - Math.abs(i) * 0.016, 0.011);
  for (const s of [-1, 1]) {
    trait(portrait, 0x4a4366, 0.008, [s * 0.16, 0.52, 0.12], [s * 0.27, 0.28, 0.16], [s * 0.29, -0.08, 0.08]);
    trait(portrait, 0x373149, 0.007, [s * 0.24, 0.48, -0.08], [s * 0.32, 0.18, -0.02], [s * 0.3, -0.22, -0.08]);
  }
  for (let i = -3; i <= 3; i++)
    boule(portrait, cheveux, i * 0.074, 0.076, -0.206, 0.096, 0.333 - 0.005 * i * i, 0.09).rotation.x = 0.128;
  souder(portrait);
  souder(yeux);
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
