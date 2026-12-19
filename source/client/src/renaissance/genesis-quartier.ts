import * as T from 'three';
import { anneauxGenesis, batimentsGenesis, eclatsGenesis } from './genesis-exploration';
import { bloc, boule, cercle, forme, groupe, plat, souder, tore, tube, type Piece } from './genesis-formes';

const jade = 0x246463, foret = 0x11383f, or = 0xe7ac56, creme = 0xd8e6cf, ardoise = 0x36536b;

function maison(p: Piece, teinte: number, hauteur = 2.5, largeur = 1.9) {
  tube(p, foret, 0, 0.16, 0, largeur * 0.72, largeur * 0.82, 0.32, 8);
  bloc(p, ardoise, 0, hauteur / 2 + 0.25, 0, largeur, hauteur, 1.45);
  bloc(p, plat(teinte), 0, 1.05, 0.76, 0.72, 1.55, 0.08);
  boule(p, plat(teinte), 0, 1.86, 0.76, 0.37, 0.37, 0.06);
  for (const s of [-1, 1]) {
    tube(p, jade, s * largeur * 0.52, hauteur / 2 + 0.25, 0.62, 0.11, 0.15, hauteur, 7);
    bloc(p, plat(0xffdb82), s * largeur * 0.3, 1.72, 0.75, 0.34, 0.52, 0.05);
  }
  tube(p, jade, 0, hauteur + 0.62, 0, 0.08, largeur * 0.78, 0.95, 8);
  tore(p, or, 0, hauteur + 0.2, 0, largeur * 0.58, 0.045, 24).rotation.x = Math.PI / 2;
  boule(p, plat(0xfff0c4), 0, hauteur + 1.22, 0, 0.13);
}

function batiment(parent: Piece, indice: number) {
  const info = batimentsGenesis[indice]!;
  const node = groupe(parent, info.x, 0, info.z);
  node.rotation.y = -info.a;
  node.name = info.nom;
  const p = groupe(node);
  p.scale.setScalar(info.id === 'quai-nuage' ? 0.92 : 0.82);
  if (info.id === 'observatoire') {
    maison(p, info.teinte, 3.1, 1.75);
    const lunette = tube(p, or, 0.25, 4.25, 0.25, 0.22, 0.34, 1.9, 10);
    lunette.rotation.z = -0.72; lunette.rotation.x = 0.35;
    tore(p, plat(info.teinte), 0, 3.85, 0, 0.72, 0.045, 32).rotation.x = Math.PI / 2.6;
  } else if (info.id === 'atelier-ninja') {
    maison(p, info.teinte, 2.35, 2.15);
    for (const s of [-1, 1]) bloc(p, plat(0xffffff), s * 0.55, 2.75, 0.45, 1.05, 0.72, 0.06).rotation.z = s * 0.18;
    tore(p, plat(0x2b2b3d), 0, 3.35, 0.35, 0.42, 0.07, 24);
  } else if (info.id === 'marche-studios') {
    for (let i = -1; i <= 1; i++) {
      const echoppe = groupe(p, i * 1.25, 0, Math.abs(i) * -0.25);
      bloc(echoppe, ardoise, 0, 0.75, 0, 1.05, 1.5, 0.9);
      tube(echoppe, i === 0 ? info.teinte : jade, 0, 1.78, 0, 0.06, 0.82, 0.55, 8);
      bloc(echoppe, plat(0xffdb82), 0, 0.95, 0.48, 0.62, 0.72, 0.05);
    }
  } else if (info.id === 'tour-planetes') {
    tube(p, ardoise, 0, 2.1, 0, 0.78, 1.05, 4.2, 10);
    tube(p, jade, 0, 4.55, 0, 0.08, 1.05, 0.9, 10);
    boule(p, 0xf3b8c6, -0.62, 3.55, 0.55, 0.34);
    boule(p, 0x1b1e33, 0.62, 3.95, 0.55, 0.34);
    tore(p, plat(or), -0.62, 3.55, 0.55, 0.5, 0.03, 32).rotation.x = Math.PI / 2.4;
    tore(p, plat(or), 0.62, 3.95, 0.55, 0.5, 0.03, 32).rotation.x = Math.PI / 2.4;
    bloc(p, plat(info.teinte), 0, 1.05, 0.92, 0.72, 1.7, 0.08);
  } else if (info.id === 'jardin-fontaine') {
    tube(p, jade, 0, 0.28, 0, 1.35, 1.55, 0.56, 18);
    tube(p, plat(0x8fd8ff), 0, 0.58, 0, 1.18, 1.18, 0.08, 18);
    tube(p, creme, 0, 1.0, 0, 0.16, 0.3, 1.15, 8);
    boule(p, plat(0xbff3ff), 0, 1.72, 0, 0.34, 0.22, 0.34);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      tube(p, 0x2e7d5b, Math.sin(a) * 1.85, 0.65, Math.cos(a) * 1.85, 0.05, 0.5, 1.3, 7);
      boule(p, plat(i % 2 ? 0xffa5aa : 0xffdb82), Math.sin(a) * 1.85, 1.38, Math.cos(a) * 1.85, 0.14);
    }
  } else if (info.id === 'garde-robe') {
    maison(p, info.teinte, 2.5, 1.8);
    [0x7affce, 0xffa5aa, 0x8fd8ff, 0xfde19d].forEach((c, i) =>
      bloc(p, plat(c), -0.66 + i * 0.44, 2.55, 0.78, 0.3, 0.72, 0.05));
  } else if (info.id === 'porte-dimensions') {
    for (const s of [-1, 1]) tube(p, jade, s * 1.05, 1.7, 0, 0.18, 0.28, 3.4, 8);
    tore(p, plat(info.teinte), 0, 2.15, 0, 1.28, 0.1, 40);
    tore(p, plat(0x7affce), 0, 2.15, 0.08, 1.02, 0.045, 40);
    bloc(p, plat(0x173f4c), 0, 2.15, -0.04, 1.75, 2.45, 0.05);
    boule(p, plat(0xfff0c4), 0, 3.72, 0, 0.16);
  } else if (info.id === 'maisons-livres') {
    [-1.15, 0, 1.15].forEach((x, i) => {
      const m = groupe(p, x, 0, i === 1 ? 0.25 : -0.15);
      maison(m, [0xffa5aa, info.teinte, 0xffbd71][i]!, 1.9 + i * 0.25, 1.15);
    });
  } else {
    // Quai du nuage : plateforme basse, mâts et cercle d’atterrissage.
    tube(p, foret, 0, 0.14, 0, 1.45, 1.7, 0.28, 18);
    cercle(p, plat(or), 0, 0.31, 0, 1.12, 0.045, 40);
    for (const s of [-1, 1]) {
      tube(p, jade, s * 1.35, 1.15, -0.65, 0.07, 0.11, 2.3, 7);
      bloc(p, plat(0xfff0c4), s * 1.08, 2.05, -0.65, 0.58, 0.34, 0.04);
    }
  }
  souder(p);
  node.traverse((o) => { o.userData.batimentGenesis = indice; });
  return node;
}

export function quartierGenesis(parent: Piece) {
  const ensemble = groupe(parent);
  const sites = batimentsGenesis.map((_, i) => batiment(ensemble, i));

  const nuage = groupe(ensemble, batimentsGenesis[8]!.x, 0.62, batimentsGenesis[8]!.z);
  nuage.name = 'Nuage magique';
  const corpsNuage = groupe(nuage);
  const blanc = new T.MeshBasicMaterial({ color: 0xf7fbff, transparent: true, opacity: 0.96 });
  boule(corpsNuage, blanc, 0, 0, 0, 0.72, 0.42, 0.55);
  boule(corpsNuage, blanc, -0.52, 0.02, 0.08, 0.48, 0.36, 0.44);
  boule(corpsNuage, blanc, 0.52, 0.03, -0.05, 0.5, 0.38, 0.46);
  boule(corpsNuage, blanc, 0.02, 0.28, 0.14, 0.5, 0.4, 0.42);
  tore(corpsNuage, plat(or), 0, -0.24, 0, 0.72, 0.035, 36).rotation.x = Math.PI / 2;
  nuage.traverse((o) => { o.userData.nuageGenesis = true; });

  const anneaux = anneauxGenesis.map((a) => {
    const node = groupe(ensemble, a.x, a.y, a.z);
    node.lookAt(a.x + a.nx, a.y + a.ny, a.z + a.nz);
    tore(node, plat(0xf2c14e), 0, 0, 0, a.rayon, 0.085, 44);
    tore(node, plat(0x7affce), 0, 0, 0, a.rayon - 0.17, 0.032, 44);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      boule(node, plat(0xfff0c4), Math.cos(angle) * a.rayon, Math.sin(angle) * a.rayon, 0, 0.11);
    }
    return node;
  });

  const eclats = eclatsGenesis.map((e) => {
    const node = groupe(ensemble, e.x, e.y, e.z);
    const gemme = forme(node, new T.OctahedronGeometry(0.3), plat(0x39f2b6));
    gemme.scale.y = 1.65;
    tore(node, plat(or), 0, 0, 0, 0.48, 0.03, 32).rotation.x = Math.PI / 2.4;
    return node;
  });

  // Messager aérien non bloquant : montgolfière et corbeau tournent haut,
  // en périphérie. Seul un clic explicite ouvre la dernière trouvaille.
  const messager = groupe(ensemble, 6.4, 5.15, -5.4);
  messager.name = 'Corbeau messager';
  const ballon = groupe(messager, 0, 0.72, 0);
  boule(ballon, 0x7a2e4f, 0, 0, 0, 0.78, 0.92, 0.78);
  boule(ballon, plat(0xf2c14e), 0, 0.08, 0.72, 0.2, 0.72, 0.08);
  boule(ballon, plat(0x39f2b6), -0.55, 0.05, 0.48, 0.16, 0.66, 0.08);
  boule(ballon, plat(0x39f2b6), 0.55, 0.05, 0.48, 0.16, 0.66, 0.08);
  tore(ballon, plat(or), 0, -0.55, 0, 0.48, 0.035, 32).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const corde = tube(messager, plat(0xfde19d), s * 0.28, -0.12, 0, 0.018, 0.018, 0.72, 5);
    corde.rotation.z = s * 0.34;
  }
  bloc(messager, 0x8a5a33, 0, -0.58, 0, 0.62, 0.42, 0.62);
  bloc(messager, plat(0xfff6e0), 0.42, -0.38, 0.2, 0.42, 0.3, 0.04).rotation.z = -0.18;
  const corbeau = groupe(messager, -0.95, 0.28, 0.25);
  boule(corbeau, 0x17192b, 0, 0, 0, 0.3, 0.22, 0.18);
  boule(corbeau, 0x17192b, 0.3, 0.14, 0, 0.16);
  forme(corbeau, new T.ConeGeometry(0.07, 0.28, 6), plat(or), 0.52, 0.12, 0).rotation.z = -Math.PI / 2;
  const ailesCorbeau = [-1, 1].map((s) => {
    const aile = groupe(corbeau, -0.02, 0.12, s * 0.12);
    bloc(aile, plat(0x23263f), -0.12, 0, s * 0.34, 0.52, 0.045, 0.62).rotation.y = s * 0.18;
    return aile;
  });
  messager.traverse((o) => { o.userData.messagerGenesis = true; });

  return { ensemble, sites, nuage, anneaux, eclats, messager, ailesCorbeau };
}
