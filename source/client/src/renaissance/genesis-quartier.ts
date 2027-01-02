import { boule, cercle, filet, tore, regrouperLueurs } from './genesis-chateau';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {coupe} from './genesis-coupe';
import {dallage} from './genesis-relief';
import * as T from 'three';
import { anneauxGenesis, batimentsGenesis, eclatsGenesis } from './genesis-exploration';
import { BATIMENT_ANNONCE, RAYON_ROUTE, VOITURE_DEPART } from './genesis-voiture';
import { destructiblesGenesis } from './genesis-pouvoirs-z';
import { fleurDeGlace } from './genesis-fleur-glace';
import { bloc, forme, groupe, plat, souder, tube, type Piece } from './genesis-formes';

const jade = 0x246463, foret = 0x11383f, or = 0xe7ac56, creme = 0xd8e6cf, ardoise = 0x36536b;
const hauteurJet = 1.72, echelleBatiment = 1.45;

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
  p.scale.setScalar(info.id === 'quai-nuage' ? 0.92 : echelleBatiment);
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
    boule(p, plat(0xbff3ff), 0, hauteurJet, 0, 0.34, 0.22, 0.34);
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
      tube(p, jade, s * 1.35, .43, -.65, .04, .063, .86, 12);
      boule(p,plat(0xffefb5),s*1.35,.86,-.65,.093,.13,.093);
      cercle(p,or,s*1.35,.86,-.65,.108,.013,16);
    }
  }
  souder(p);
  node.traverse((o) => { o.userData.batimentGenesis = indice; });
  return node;
}

function haloRoute(texture: T.Texture, p: Piece, color: number, x: number, y: number, z: number, r: number, opacity = 0.55) {
  const sprite = new T.Sprite(new T.SpriteMaterial({
    map: texture, color, opacity, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  }));
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(r);
  p.add(sprite);
  return sprite;
}

function routesGenesis(parent: Piece, lumiere: T.Texture) {
  const ensemble = groupe(parent);
  ensemble.name = 'Routes du quartier';
  const grain=dallage(true);grain.repeat.set(10,10);
  const asphalte = new T.MeshPhysicalMaterial({
    map:grain, bumpMap:grain, bumpScale:.033, roughnessMap:grain,
    color: 0xb6bed1, roughness: 1.28, metalness: 0.18, clearcoat: 0.29, clearcoatRoughness: 0.16,
    envMapIntensity: 1.15, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const anneau = forme(ensemble, new T.RingGeometry(RAYON_ROUTE - 0.98, RAYON_ROUTE + 0.98, 96), asphalte, 0, 0.028, 0);
  anneau.rotation.x = -Math.PI / 2;
  for (const rayonRoute of [18, 30, 42]) {
    const boucle = forme(ensemble, new T.RingGeometry(rayonRoute - 1.15, rayonRoute + 1.15, 128), asphalte, 0, 0.024, 0);
    boucle.rotation.x = -Math.PI / 2;
    filet(ensemble, plat(0xd8c58d), 0.033, rayonRoute - 1.15, 0.04, 128);
    filet(ensemble, plat(0xd8c58d), 0.033, rayonRoute + 1.15, 0.04, 128);
  }
  for (const r of [RAYON_ROUTE - 0.98, RAYON_ROUTE + 0.98]) {
    filet(ensemble, plat(0xd8c58d), 0.037, r, 0.035, 96);
  }
  // Radiales vers chaque bâtiment fonctionnel et vers la tour de l’annonce.
  const destinations = [
    ...batimentsGenesis.slice(0, 8).map((b) => ({ a: b.a, rayon: Math.hypot(b.x, b.z) })),
    { a: BATIMENT_ANNONCE.angle, rayon: Math.hypot(BATIMENT_ANNONCE.x, BATIMENT_ANNONCE.z) },
  ];
  for (const destination of destinations) {
    const longueur = Math.max(4, destination.rayon - 4);
    const centre = 4 + longueur / 2;
    const segment = groupe(ensemble, Math.sin(destination.a) * centre, 0, -Math.cos(destination.a) * centre);
    segment.rotation.y = -destination.a;
    bloc(segment, asphalte, 0, 0.03, 0, 2.05, 0.045, longueur);
    for (const s of [-1, 1]) bloc(segment, plat(0xd8c58d), s * 0.98, 0.058, 0, 0.06, 0.025, longueur);
    for (let d = -longueur / 2 + 1.4; d < longueur / 2; d += 2.8) {
      bloc(segment, plat(0xfff0c4), 0, 0.062, d, 0.1, 0.018, 0.55);
    }
  }
  // Marquage central, passages piétons et places de stationnement lisibles.
  const marquage = groupe(ensemble);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    if (i % 2) continue;
    const traitRoute = bloc(marquage, plat(0xffedb5), Math.sin(a) * RAYON_ROUTE, 0.058, -Math.cos(a) * RAYON_ROUTE, 0.085, 0.018, 0.48);
    traitRoute.rotation.y = -a + Math.PI / 2;
  }
  for (const a of [-0.99, 0, 1.48, Math.PI]) {
    const passage = groupe(marquage, Math.sin(a) * RAYON_ROUTE, 0, -Math.cos(a) * RAYON_ROUTE);
    passage.rotation.y = -a;
    for (let i = -2; i <= 2; i++) bloc(passage, 0xa7bab8, i * 0.31, 0.054, 0, 0.208, 0.005, 1.55);
  }
  const places = [
    { x: VOITURE_DEPART.x, z: VOITURE_DEPART.z, rotationY: VOITURE_DEPART.rotationY },
    { x: BATIMENT_ANNONCE.arretX, z: BATIMENT_ANNONCE.arretZ, rotationY: BATIMENT_ANNONCE.rotationY },
  ];
  for (const place of places) {
    const bay = groupe(marquage, place.x, 0, place.z);
    bay.rotation.y = place.rotationY;
    for (const s of [-1, 1]) bloc(bay, plat(0x568583), s * 1.05, 0.055, 0, 0.034, 0.007, 4.35);
    bloc(bay, plat(0x568583), 0, 0.055, -2.175, 2.1, 0.02, 0.055);
    bloc(bay, plat(0xf2c14e), 0, 0.054, 2.17, 0.72, 0.022, 0.12);
  }
  // Un seul appel pour les treize sections asphaltées. Garder les UV, les
  // normales, la rugosité et le vernis que la soudure par couleur écarterait.
  ensemble.updateWorldMatrix(true, true);
  const inverse = ensemble.matrixWorld.clone().invert();
  const sections: T.Mesh[] = [];
  ensemble.traverse(o => {
    if (o instanceof T.Mesh && o.material === asphalte) sections.push(o);
  });
  const parties = sections.map(o =>
    o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
  );
  const chaussée = mergeGeometries(parties);
  parties.forEach(g => g.dispose());
  if (chaussée) {
    // Une échelle commune à toutes les routes, raccord continu aux carrefours.
    const pos = chaussée.getAttribute('position'), uv = chaussée.getAttribute('uv');
    for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/42,pos.getZ(i)/42);
    sections.forEach(o => { o.removeFromParent(); o.geometry.dispose(); });
    forme(ensemble, chaussée, asphalte).name = 'Chaussée';
  }

  // Flaques réfléchissantes : un seul InstancedMesh, reflets sans post-traitement.
  const flaqueGeo = new T.CircleGeometry(1, 28);
  const flaques = new T.InstancedMesh(flaqueGeo, new T.MeshPhysicalMaterial({
    color: 0x6fb9c9, roughness: 0.08, metalness: 0.35, clearcoat: 1, transparent: true, opacity: 0.42,
    envMapIntensity: 1.6, depthWrite: false,
  }), 18);
  const matrice = new T.Matrix4(), quaternion = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  for (let i = 0; i < 18; i++) {
    const a = i * 2.399963;
    const r = RAYON_ROUTE + Math.sin(i * 3.7) * 0.62;
    matrice.compose(
      new T.Vector3(Math.sin(a) * r, 0.052, -Math.cos(a) * r),
      quaternion,
      new T.Vector3(0.42 + (i % 4) * 0.13, 0.2 + (i % 3) * 0.09, 1),
    );
    flaques.setMatrixAt(i, matrice);
  }
  ensemble.add(flaques);

  // Lampadaires : silhouette urbaine vivante,
  // géométries statiques soudées pour préserver le téléphone.
  const mobilier = groupe(ensemble);
  for (let i = 0; i < 16; i++) {
    if(i % 4) continue;
    const a = (i / 16) * Math.PI * 2 + 0.69;
    const r = i % 2 ? RAYON_ROUTE - 1.28 : RAYON_ROUTE + 1.28;
    const x = Math.sin(a) * r, z = -Math.cos(a) * r;
    if (i % 2 === 0) {
      tube(mobilier, foret, x, 1.65, z, 0.045, 0.067, 3.3, 12);
      tube(mobilier, or, x, 3.36, z, 0.16, 0.09, 0.18, 8);
      boule(mobilier, plat(0xffe4a3), x, 3.51, z, 0.14, 0.18, 0.14);
      haloRoute(lumiere, ensemble, 0xffc875, x, 3.51, z, 1.35, 0.42);
      const reflet = bloc(ensemble, new T.MeshBasicMaterial({ color: 0xffc875, transparent: true, opacity: 0.16, depthWrite: false }),
        Math.sin(a) * RAYON_ROUTE, 0.056, -Math.cos(a) * RAYON_ROUTE, 0.18, 0.012, 1.35);
      reflet.rotation.y = -a;
    }
  }
  souder(ensemble);

  // Brume basse en sprites doux, jamais un mur opaque.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.35;
    const brume = haloRoute(lumiere, ensemble, 0xbfeee6, Math.sin(a) * 7.7, 0.48 + (i % 3) * 0.18, -Math.cos(a) * 7.7, 3.4, 0.1);
    brume.scale.y = 0.72;
  }
  regrouperLueurs(ensemble, lumiere);
  return ensemble;
}

function batimentAnnonceGenesis(parent: Piece, lumiere: T.Texture) {
  const node = groupe(parent, BATIMENT_ANNONCE.x, 0, BATIMENT_ANNONCE.z);
  node.rotation.y = BATIMENT_ANNONCE.rotationY;
  node.name = 'Building de la nouvelle annonce';
  node.scale.setScalar(1.55);
  const pierre = new T.MeshStandardMaterial({ color: 0x243b4d, roughness: 0.48, metalness: 0.18, envMapIntensity: 0.65 });
  const verre = new T.MeshPhysicalMaterial({
    color: 0x8fd8ff, roughness: 0.1, metalness: 0.12, clearcoat: 1, transparent: true, opacity: 0.58,
    envMapIntensity: 1.35,
  });
  bloc(node, pierre, 0, 0.22, 0, 3.25, 0.44, 2.25);
  bloc(node, pierre, 0, 2.65, -0.18, 2.72, 4.85, 1.72);
  bloc(node, verre, 0, 2.78, 0.72, 2.18, 4.18, 0.16);
  for (let etage = 0; etage < 5; etage++) {
    bloc(node, plat(0xf2c14e), 0, 0.92 + etage * 0.82, 0.83, 2.34, 0.055, 0.08);
    for (let colonne = -1; colonne <= 1; colonne++) {
      bloc(node, plat(etage % 2 ? 0xffdb82 : 0xbff3ff), colonne * 0.68, 1.28 + etage * 0.82, 0.84, 0.46, 0.52, 0.045);
    }
  }
  for (const s of [-1, 1]) {
    tube(node, jade, s * 1.42, 2.45, 0.72, 0.13, 0.19, 4.9, 9);
    boule(node, plat(0xffe4a3), s * 1.42, 5.05, 0.72, 0.16);
    haloRoute(lumiere, node, 0xffc875, s * 1.42, 5.05, 0.9, 1.5, 0.48);
    const banniere = bloc(node, plat(s < 0 ? 0x7a2e4f : 0x146b5c), s * 1.72, 3.15, 0.55, 0.42, 2.25, 0.05);
    banniere.rotation.z = s * 0.035;
  }
  tube(node, jade, 0, 5.42, -0.12, 0.12, 1.72, 0.82, 10);
  tore(node, plat(or), 0, 5.12, 0.25, 1.28, 0.055, 40).rotation.x = Math.PI / 2;
  boule(node, plat(0xfff0c4), 0, 6.02, -0.12, 0.17);
  haloRoute(lumiere, node, 0x7affce, 0, 6.02, 0.1, 2.1, 0.5);
  // Auvent et entrée : l’arrêt voiture fait face à une vraie porte.
  const auvent = bloc(node, plat(0x7a2e4f), 0, 1.52, 1.18, 2.35, 0.12, 0.92);
  auvent.rotation.x = 0.16;
  bloc(node, plat(0xfff0c4), 0, 0.78, 0.86, 0.92, 1.48, 0.08);
  bloc(node, plat(0x173f4c), 0, 0.78, 0.91, 0.72, 1.3, 0.05);

  const toile = document.createElement('canvas');
  toile.width = 1024;
  toile.height = 256;
  const texture = new T.CanvasTexture(toile);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const enseigne = forme(node, new T.PlaneGeometry(2.72, 0.68),
    new T.MeshBasicMaterial({ map: texture, transparent: false, side: T.DoubleSide }), 0, 4.92, 0.96);
  enseigne.name = 'Enseigne nouvelle annonce';
  const definirAnnonce = (entreprise: string, titre: string) => {
    const ctx = toile.getContext('2d')!;
    const degrade = ctx.createLinearGradient(0, 0, 1024, 256);
    degrade.addColorStop(0, '#102f3d');
    degrade.addColorStop(0.55, '#14594f');
    degrade.addColorStop(1, '#3b2148');
    ctx.fillStyle = degrade;
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 228);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdc93';
    ctx.font = '700 42px Georgia, serif';
    ctx.fillText('NOUVELLE ANNONCE', 512, 66);
    ctx.fillStyle = '#fff8e6';
    ctx.font = '700 58px Georgia, serif';
    const nom = entreprise.trim() || 'Bientôt une trouvaille';
    ctx.fillText(nom.length > 28 ? `${nom.slice(0, 27)}…` : nom, 512, 142);
    ctx.fillStyle = '#a6ffe8';
    ctx.font = '500 34px Arial, sans-serif';
    const poste = titre.trim();
    ctx.fillText(poste.length > 44 ? `${poste.slice(0, 43)}…` : poste, 512, 205);
    texture.needsUpdate = true;
  };
  souder(node);
  definirAnnonce('', '');
  node.traverse((o) => { o.userData.annonceGenesis = true; });
  return { node, definirAnnonce };
}

function voitureGenesis(parent: Piece, lumiere: T.Texture) {
  const node = groupe(parent, VOITURE_DEPART.x, 0, VOITURE_DEPART.z);
  node.rotation.y = VOITURE_DEPART.rotationY;
  node.name='Voiture de Joanna';
  const {roues,volant}=coupe(node);
  for(const s of [-1,1])haloRoute(lumiere,node,0xbceeff,s*.625,.65,1.89,.48,.42);
  // Faisceau et reflet au sol : la voiture éclaire vraiment la route.
  const phare = new T.SpotLight(0xffe4a3, 22, 10.5, 0.58, 0.82, 1.45);
  phare.position.set(0, 0.72, 1.35);
  phare.target.position.set(0, 0.08, 6.2);
  node.add(phare, phare.target);
  const faisceau = forme(node, new T.ConeGeometry(1.05, 4.8, 24, 1, true), new T.MeshBasicMaterial({
    color: 0xffe4a3, transparent: true, opacity: 0.075, blending: T.AdditiveBlending,
    depthWrite: false, side: T.DoubleSide,
  }), 0, 0.48, 3.65);
  faisceau.rotation.x = -Math.PI / 2 + 0.08;
  const contact=forme(node,new T.PlaneGeometry(3.35,6.12),new T.MeshBasicMaterial({
    map:lumiere,color:0x020615,transparent:true,opacity:.94,depthWrite:false,
  }),0,.077,0);
  contact.rotation.x=-Math.PI/2;
  node.traverse((o) => { o.userData.voitureGenesis = true; });
  return { node, roues, volant, phare, faisceau };
}

function destructiblesZGenesis(parent: Piece, lumiere: T.Texture) {
  return destructiblesGenesis.map((info) => {
    const node = groupe(parent, info.x, 0, info.z);
    node.name = info.nom;
    const corps = groupe(node);
    tube(corps, info.teinte, 0, info.hauteur / 2, 0, 1.05, 1.55, info.hauteur, 9);
    tube(corps, jade, 0, info.hauteur + 0.35, 0, 0.12, 1.35, 0.85, 9);
    tore(corps, plat(or), 0, info.hauteur * 0.62, 0, 1.28, 0.07, 36).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      bloc(corps, plat(0xffdb82), Math.sin(a) * 1.22, 1.4 + i * 0.95, Math.cos(a) * 1.22, 0.42, 0.58, 0.08)
        .rotation.y = a;
    }
    boule(corps, plat(0xfff0c4), 0, info.hauteur + 1.05, 0, 0.24);
    haloRoute(lumiere, corps, 0xffc875, 0, info.hauteur + 1.05, 0, 2.4, 0.45);
    souder(corps);

    const fragments = groupe(node);
    fragments.visible = false;
    const morceaux: T.Group[] = [];
    for (let i = 0; i < 16; i++) {
      const morceau = groupe(fragments, 0, info.hauteur * (0.25 + (i % 5) * 0.16), 0);
      const taille = 0.28 + (i % 4) * 0.13;
      forme(morceau, new T.DodecahedronGeometry(taille, 0), i % 3 ? info.teinte : or);
      morceaux.push(morceau);
    }
    const etoile = groupe(node, 0, 2.1, 0);
    etoile.visible = false;
    const gemme = forme(etoile, new T.OctahedronGeometry(0.42), plat(0xffd166));
    gemme.scale.y = 1.7;
    tore(etoile, plat(0x7affce), 0, 0, 0, 0.68, 0.045, 36).rotation.x = Math.PI / 2.4;
    haloRoute(lumiere, etoile, 0xffd166, 0, 0, 0, 2.6, 0.65);
    return { info, node, corps, fragments, morceaux, etoile };
  });
}

export function quartierGenesis(parent: Piece, lumiere: T.Texture, habiller:(g:T.Group)=>void) {
  const ensemble = groupe(parent);
  routesGenesis(ensemble, lumiere);
  const sites = batimentsGenesis.map((_, i) => batiment(ensemble, i));
  const fontaine = sites[batimentsGenesis.findIndex(b => b.id === 'jardin-fontaine')]!;
  const fleurir = fleurDeGlace(fontaine, hauteurJet * echelleBatiment);
  for(const maison of sites){
    const corps=maison.children[0];
    if(corps instanceof T.Group)habiller(corps);
  }
  const annonce = batimentAnnonceGenesis(ensemble, lumiere);
  habiller(annonce.node);
  const voiture = voitureGenesis(ensemble, lumiere);
  const destructibles = destructiblesZGenesis(ensemble, lumiere);

  const nuage = groupe(ensemble, batimentsGenesis[8]!.x, 0.62, batimentsGenesis[8]!.z);
  nuage.name = 'Nuage magique';
  const corpsNuage = groupe(nuage);
  const blanc = new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 n;void main(){vec3 v=normalize(n);gl_FragColor=vec4(mix(vec3(.59,.68,.94),vec3(1.,.98,.93),v.y*.5+.5),smoothstep(.0,.68,v.z)*.84);}`});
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
    souder(node);
    return node;
  });

  const eclats = eclatsGenesis.map((e) => {
    const node = groupe(ensemble, e.x, e.y, e.z);
    const gemme = forme(node, new T.OctahedronGeometry(0.3), plat(0x39f2b6));
    gemme.scale.y = 1.65;
    tore(node, plat(or), 0, 0, 0, 0.48, 0.03, 32).rotation.x = Math.PI / 2.4;
    souder(node);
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
  souder(messager);
  const corbeau = groupe(messager, -0.95, 0.28, 0.25);
  boule(corbeau, 0x17192b, 0, 0, 0, 0.3, 0.22, 0.18);
  boule(corbeau, 0x17192b, 0.3, 0.14, 0, 0.16);
  forme(corbeau, new T.ConeGeometry(0.07, 0.28, 6), plat(or), 0.52, 0.12, 0).rotation.z = -Math.PI / 2;
  souder(corbeau);
  const ailesCorbeau = [-1, 1].map((s) => {
    const aile = groupe(corbeau, -0.02, 0.12, s * 0.12);
    bloc(aile, plat(0x23263f), -0.12, 0, s * 0.34, 0.52, 0.045, 0.62).rotation.y = s * 0.18;
    return aile;
  });
  messager.traverse((o) => { o.userData.messagerGenesis = true; });

  return {
    ensemble, sites, fleurir, nuage, anneaux, eclats, messager, ailesCorbeau,
    voiture: voiture.node, rouesVoiture: voiture.roues, volantVoiture: voiture.volant,
    phareVoiture: voiture.phare, faisceauVoiture: voiture.faisceau,
    batimentAnnonce: annonce.node, definirAnnonce: annonce.definirAnnonce, destructibles,
  };
}
