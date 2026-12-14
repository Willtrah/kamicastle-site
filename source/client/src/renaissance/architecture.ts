import * as T from 'three';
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
export function batir(monde: Monde, second: Monde | null) {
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
  for (let i = 0; i < 4; i++) {
    const debut = fragments.length;
    rond(0, -0.8 + i * 0.23, 0, 5.28 + i * 0.1, 5.15 + i * 0.1, 0.245, [roc, or, roc, sol][i]!, 40, 0);
    fragments[debut]!.scale(1, 1, 0.75);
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
  for (let i = 0; i < 39; i++) {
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
          rond(x, y + (k * h) / 3, z, rr + 0.018, rr + 0.032, 0.045, k ? couleur : dore, 10);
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
      boite(0.051, 2.29, 0.97, 0.033, 0.24, 0.035, feu, 0, -0.4, 1.1);
      boite(-0.074, 2.2, 0.98, 0.15, 0.035, 0.035, feu, 0, 0.3, 1.1);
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
    for (const s of [-1, 1]) {
      const g = new T.Group();
      g.position.set(s * dw * 0.445, 0.025, 1.07);
      const vantail = new T.Mesh(
        new T.BoxGeometry(dw * 0.428, dh * 0.739, 0.055),
        new T.MeshBasicMaterial({ color: nuit }),
      );
      vantail.position.set(-s * dw * 0.218, dh * 0.37, 0);
      g.add(vantail);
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
    portes.push({
      id,
      point: new T.Vector3(x, dh * 0.5, z + 1.05),
      battants,
      lumiere,
      halo: halo(0, dh * 0.85, 1.15, c, 1.25, 0.62),
    });
    finir();
  }

  // Un vrai vestibule derrière le seuil. Il est invisible lors du survol du château.
  const galerie = (aile = new T.Group());
  const plafond = teintes[monde][7]!,
    metal = teintes[monde][4]!;
  const ton = new T.MeshBasicMaterial({ color: '#fffdf0' });
  const vitrail = new T.Mesh(arceau(2.4, 3.8), ton);
  vitrail.position.set(0, 0, -12);
  galerie.add(vitrail);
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
    liberer() {
      for (const groupe of [racine, galerie])
        groupe.traverse((m) => {
          if (m instanceof T.Mesh || m instanceof T.Sprite) {
            if (m instanceof T.Mesh) m.geometry.dispose();
            m.material.dispose();
          }
        });
      haloMap.dispose();
    },
  };
}
