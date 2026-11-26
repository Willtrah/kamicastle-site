import * as T from 'three'

const PI = Math.PI
const boite = new T.BoxGeometry(1, 1, 1),
  sphere = new T.SphereGeometry(1, 24, 16),
  roc = new T.IcosahedronGeometry(1, 0)
const tige = new T.CylinderGeometry(1, 1, 1, 8),
  cercle = new T.TorusGeometry(1, 0.028, 6, 48),
  pointe = new T.ConeGeometry(1, 1, 5)
const feuille = new T.OctahedronGeometry(1),
  pigments = new Map()
function mat(c, lum = false) {
  const cle = c + '|' + lum
  if (!pigments.has(cle))
    pigments.set(
      cle,
      lum
        ? new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })
        : new T.MeshStandardMaterial({
            color: c,
            roughness: 0.83,
            metalness: 0.08,
            flatShading: true,
            side: T.DoubleSide,
          }),
    )
  return pigments.get(cle)
}
function groupe(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
function piece(parent, geo, col, x, y, z, sx = 1, sy = 1, sz = 1, lum = false) {
  const m = new T.Mesh(geo, mat(col, lum))
  m.position.set(x, y, z)
  m.scale.set(sx, sy, sz)
  parent.add(m)
  return m
}
function barre(parent, a, b, r, c, lum = false) {
  const v = new T.Vector3(...a),
    w = new T.Vector3(...b),
    d = w.clone().sub(v)
  const m = piece(parent, tige, c, 0, 0, 0, r, d.length(), r, lum)
  m.position.copy(v.add(w).multiplyScalar(0.5))
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
  return m
}
function anneau(p, x, y, z, r, c, sol = false) {
  const m = piece(p, cercle, c, x, y, z, r, r, r, true)
  if (sol) m.rotation.x = -PI / 2
  return m
}
function disque(p, c, x, y, z, r) {
  return piece(p, tige, c, x, y, z, r, 0.036, r)
}
function segment(p, coords, c) {
  const g = new T.BufferGeometry(),
    pts = coords.map((v) => new T.Vector3(...v))
  g.setFromPoints(pts)
  const l = new T.Line(g, new T.LineBasicMaterial({ color: c }))
  p.add(l)
  return l
}
function triangle(p, points, c) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  geo.computeVertexNormals()
  return piece(p, geo, c, 0, 0, 0)
}
function alea(s) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
function regrouper(statique) {
  statique.updateMatrixWorld(true)
  const lots = new Map()
  statique.traverse((m) => {
    if (!m.isMesh) return
    const k = m.geometry.uuid + m.material.uuid
    if (!lots.has(k)) lots.set(k, [])
    lots.get(k).push(m)
  })
  for (const mailles of lots.values()) {
    if (mailles.length < 3) continue
    const lot = new T.InstancedMesh(mailles[0].geometry, mailles[0].material, mailles.length)
    mailles.forEach((m, i) => {
      lot.setMatrixAt(i, m.matrixWorld)
      m.removeFromParent()
    })
    lot.computeBoundingSphere()
    statique.add(lot)
  }
}
function ciel(scene) {
  const uniforms = { eveil: { value: 0 } }
  const shader = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader:
      'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float eveil;
    void main(){
      vec3 d=normalize(p);float hauteur=smoothstep(-.17,.69,d.y);
      vec3 horizon=mix(vec3(.52,.49,.42),vec3(.70,.53,.46),eveil);
      vec3 nuit=mix(vec3(.055,.13,.19),vec3(.135,.11,.26),eveil);
      vec3 c=mix(horizon,nuit,hauteur);
      float onde=.22+.082*sin(d.x*6.+d.z*3.)+.036*sin(d.x*17.);
      float ruban=exp(-abs(d.y-onde)*14.)*smoothstep(-.2,.5,-d.z);
      c+=ruban*mix(vec3(.025,.10,.09),vec3(.16,.11,.06),eveil);
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(14.17,61.2)))*4375.2)-.5)*.014;
      gl_FragColor=vec4(c,1.);}`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(85, 28, 16), shader)
  dome.renderOrder = -10
  scene.add(dome)
  const rand = alea(61),
    pts = []
  for (let i = 0; i < 390; i++) {
    const a = rand() * PI * 2,
      lat = 0.08 + rand() * 1.35
    pts.push(Math.sin(a) * Math.cos(lat) * 65, Math.sin(lat) * 65, Math.cos(a) * Math.cos(lat) * 65)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  scene.add(new T.Points(g, new T.PointsMaterial({ color: 0xffe4bd, size: 0.1, fog: false })))
  const lune = piece(scene, sphere, 0xffdfb3, -14, 9, -28, 3.6, 3.6, 3.6, true)
  lune.material = lune.material.clone()
  lune.material.fog = false
  const an = anneau(scene, -14, 9, -28, 4.9, 0xffcc99)
  an.scale.y = 1.1
  an.rotation.set(0.32, 0.2, -0.27)
  return uniforms
}
function banc(p) {
  const contour = new T.Shape()
  const b = [
    [-7.15, -5.55],
    [-6.45, -6.05],
    [6.45, -6.05],
    [7.15, -5.55],
    [7.15, 4.72],
    [6.5, 5.33],
    [-6.5, 5.33],
    [-7.15, 4.72],
  ]
  b.forEach(([x, z], i) => (i ? contour.lineTo(x, -z) : contour.moveTo(x, -z)))
  contour.closePath()
  const geo = new T.ExtrudeGeometry(contour, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSize: 0.07,
    bevelThickness: 0.06,
    bevelSegments: 1,
  })
  geo.rotateX(-PI / 2)
  for (const [y, c, s] of [
    [-0.91, 0x68524a, 0.98],
    [-0.7, 0xb58163, 1],
    [-0.55, 0x273b3a, 1.01],
    [-0.32, 0x5d7970, 1],
  ])
    piece(p, geo, c, 0, y, 0, s, 1, s)
  for (let z = -5.45; z < 4.9; z += 0.78) piece(p, boite, 0x7f9686, 0, 0.035, z, 13.55, 0.012, 0.019)
  for (let k = -2; k <= 2; k++) piece(p, boite, 0x8c9b80, k * 2.63, 0.036, -0.15, 0.018, 0.012, 9.85)
  for (const [x, z] of [
    [0, 1.35],
    [4.65, 1.3],
    [-4.65, 1.3],
  ]) {
    disque(p, 0x344f49, x, 0.055, z, 0.72)
    anneau(p, x, 0.086, z, 0.62, 0xd2b07e, true)
  }
  for (let x = -5.7; x < 6; x += 0.57) disque(p, 0xd3aa75, x, 0.053, 2.48, 0.039)
}
function vegetation(p, x, y, z, s, rand) {
  const g = groupe(p, x, y, z)
  g.scale.setScalar(s)
  const col = [0x39776c, 0x70a591, 0xb7b878, 0xb28083, 0x496c64]
  for (let i = 0; i < 8; i++) {
    const a = i * PI * 0.77 + rand() * 0.24,
      h = 0.38 + rand() * 0.55,
      lean = 0.24 + rand() * 0.37
    const l = piece(
      g,
      feuille,
      col[Math.floor(rand() * col.length)],
      Math.cos(a) * lean,
      h * 0.49,
      Math.sin(a) * lean,
      0.11 + rand() * 0.12,
      h * 0.75,
      0.07,
    )
    l.rotation.set(Math.sin(a) * 0.62, -a, -Math.cos(a) * 0.65)
  }
}
function verriere(p) {
  const bois = 0x586f62,
    cuivre = 0xb59166,
    clair = 0xe5c48c
  for (const x of [-6.95, -4.64, -2.32, 0, 2.32, 4.64, 6.95]) {
    barre(p, [x, 0, -5.6], [x, 4.4, -5.6], 0.055, bois)
    const pts = [
      [x - 1.07, 0.93, -5.61],
      [x - 1.07, 2.75, -5.61],
      [x - 0.79, 3.49, -5.61],
      [x, 4.24, -5.61],
      [x + 0.79, 3.49, -5.61],
      [x + 1.07, 2.75, -5.61],
      [x + 1.07, 0.93, -5.61],
    ]
    if (Math.abs(x) < 6.9) for (let j = 1; j < pts.length; j++) barre(p, pts[j - 1], pts[j], 0.037, cuivre)
  }
  for (const y of [0.48, 0.89, 4.42]) barre(p, [-6.98, y, -5.6], [6.98, y, -5.6], 0.061, cuivre)
  for (const x of [-7, 7]) {
    for (const z of [-5.5, -2.95, -0.35, 2.3, 4.5]) {
      barre(p, [x, 0.12, z], [x, z < 0 ? 3.12 : 1.02, z], 0.057, bois)
      piece(p, roc, clair, x, z < 0 ? 3.18 : 1.11, z, 0.1, 0.13, 0.1, true)
    }
    barre(p, [x, 0.7, -5.5], [x, 0.7, 4.5], 0.049, cuivre)
  }
  // Deux nervures laissent l’avant entièrement ouvert comme une scène de papier découpé.
  for (const z of [-5.55, -3.68]) {
    const arc = []
    for (let i = 0; i <= 18; i++) {
      const a = (PI * i) / 18
      arc.push([7 * Math.cos(a), 3.1 + 2.75 * Math.sin(a), z])
    }
    for (let i = 1; i < arc.length; i++) barre(p, arc[i - 1], arc[i], 0.052, cuivre)
  }
  for (const x of [-6, -4.45, -2.6, 0, 2.6, 4.45, 6]) {
    const y = 3.12 + 2.73 * Math.sqrt(1 - (x / 7) ** 2)
    barre(p, [x, y, -5.55], [x, y, -3.68], 0.03, bois)
  }
  for (const [x, y] of [
    [-3.7, 4.02],
    [2.5, 4.76],
    [5.8, 3.62],
  ]) {
    barre(p, [x, y + 0.52, -4.1], [x, y, -4.1], 0.014, cuivre)
    piece(p, feuille, 0xffce91, x, y - 0.14, -4.1, 0.13, 0.25, 0.13, true)
  }
}
function horizon(p) {
  const rand = alea(410)
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * 2 * PI,
      r = 20 + rand() * 10,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r
    const h = 2 + rand() * 5
    const montagne = piece(
      p,
      pointe,
      [0x587773, 0x78978b, 0x9aa18d, 0x5b807d][i % 4],
      x,
      -5 + h * 0.35,
      z,
      2.5 + rand() * 3,
      h,
      2.6 + rand() * 2,
    )
    montagne.rotation.y = rand() * 5
    if (i % 4 === 0) {
      const ilot = piece(p, roc, 0x648785, x * 0.78, -2 + rand() * 3, z * 0.78, 2.1, 0.85, 1.1)
      piece(p, pointe, 0x45675e, ilot.position.x, ilot.position.y + 1.1, ilot.position.z, 0.57, 1.7, 0.57)
      piece(
        p,
        pointe,
        0x75978a,
        ilot.position.x + 1,
        ilot.position.y + 0.76,
        ilot.position.z,
        0.36,
        1.08,
        0.36,
      )
    }
  }
  for (const [x, z, s] of [
    [-6.3, -4.6, 1.5],
    [6.3, -3.95, 1.7],
    [-6.44, 2.2, 0.9],
    [6.2, 3.31, 1.2],
    [-2.2, -5.1, 1],
    [2.75, -4.95, 1.14],
    [-5.45, -4.8, 0.9],
  ]) {
    const pot = piece(p, tige, 0x9c7663, x, 0.32, z, 0.46, 0.58, 0.46)
    pot.rotation.y = 0.25
    vegetation(p, x, 0.61, z, s, rand)
  }
}
const TBL = { x: 0, y: 0.94, z: -1.55 }
export const versTable = (p) =>
  new T.Vector3(TBL.x + (p.x - 440) * 0.0064, TBL.y + 0.13, TBL.z + (p.y - 183) * 0.0064)
function postes(p, moteur) {
  const cuivre = 0xbf9b70
  for (const x of [-2.32, 2.32])
    for (const z of [-2.52, -0.58]) piece(p, tige, cuivre, x, 0.43, z, 0.11, 0.83, 0.11)
  piece(p, boite, 0xbc9568, 0, 0.84, -1.55, 5.95, 0.15, 2.67)
  piece(p, boite, 0x2f4c4f, 0, 0.94, -1.55, 5.83, 0.11, 2.56)
  for (let i = 0; i < 5; i++) {
    const a = anneau(p, -0.1, 1.008, -1.55, 0.42 + i * 0.25, 0x71918a, true)
    a.scale.x *= 1.42
    a.scale.y *= 0.66
  }
  for (const [i, a] of moteur.ASTRES.entries()) {
    const v = versTable(a)
    piece(
      p,
      sphere,
      i ? 0x4c4056 : 0xeac6a6,
      v.x,
      v.y + 0.07,
      v.z,
      a.rayon * 0.0064,
      0.16,
      a.rayon * 0.0064,
    )
  }
  const but = versTable(moteur.PORTE)
  const porte = anneau(p, but.x, but.y + 0.09, but.z, 0.16, 0xffc77f)
  porte.rotation.y = PI * 0.45
  for (const [x, c] of [
    [4.85, 0xa66d55],
    [-4.85, 0x667b6a],
  ]) {
    disque(p, 0x354c44, x, 0.055, -0.7, 1.15)
    piece(p, tige, c, x, 0.46, -0.7, 0.69, 0.85, 0.69)
    piece(p, tige, cuivre, x, 0.92, -0.7, 0.87, 0.12, 0.87)
  }
  for (let k = 0; k < 3; k++) {
    const g = groupe(p, 4.85, 1, -0.7)
    g.rotation.y = (k * PI * 2) / 3
    barre(g, [0.53, 0, 0], [0.72, 0.87, 0], 0.045, cuivre)
    barre(g, [0.72, 0.87, 0], [0.27, 1.19, 0], 0.037, cuivre)
  }
  const cer = anneau(p, 4.85, 1.13, -0.7, 0.55, 0xffc07f, true)
  cer.rotation.z = 0.3
  const bx = -4.85,
    bz = -0.68
  barre(p, [bx, 1, bz], [bx, 2.62, bz], 0.09, 0xa27a5b)
  for (const [x, y, z] of [
    [-0.67, 0.41, 0.2],
    [0.85, 0.65, -0.16],
    [-0.48, 0.9, -0.37],
    [0.34, 1, 0.39],
  ]) {
    barre(p, [bx, 1.48 + y * 0.35, bz], [bx + x, 1.67 + y, bz + z], 0.047, 0xc8a573)
    piece(p, feuille, 0x9ab899, bx + x, 1.72 + y, bz + z, 0.12, 0.21, 0.07)
  }
}
function personnage(p, estDark) {
  const g = groupe(p),
    vis = groupe(g),
    corps = piece(vis, sphere, estDark ? 0x252635 : 0xe9b8a6, 0, 0, 0, 0.51, 0.48, 0.48)
  const bague = anneau(vis, 0, -0.04, 0, 0.62, estDark ? 0xae9db8 : 0xf0cf9c)
  bague.rotation.set(1.16, 0.13, estDark ? 0.2 : -0.34)
  const yeux = [],
    sourcils = [],
    joues = []
  for (const s of [-1, 1]) {
    const support = groupe(vis, s * 0.147, 0.052, 0.443)
    const oeil = piece(support, sphere, estDark ? 0xf1e6d3 : 0x433848, 0, 0, 0, 0.045, 0.073, 0.022)
    if (!estDark) piece(support, sphere, 0xfff2d0, -0.009, 0.024, 0.017, 0.014, 0.018, 0.009, true)
    yeux.push(support)
    const sourcil = piece(
      vis,
      boite,
      estDark ? 0xb8a6af : 0x745a59,
      s * 0.153,
      0.145,
      0.429,
      0.141,
      0.024,
      0.027,
    )
    sourcil.rotation.z = s * (estDark ? -0.18 : 0.12)
    sourcils.push(sourcil)
    const joue = piece(
      vis,
      sphere,
      estDark ? 0xf094a0 : 0xe19690,
      s * 0.255,
      -0.052,
      0.397,
      0.078,
      0.033,
      0.025,
    )
    joues.push(joue)
  }
  const bouche = segment(
    vis,
    [
      [-0.064, -0.095, 0.463],
      [0, estDark ? -0.091 : -0.121, 0.474],
      [0.064, -0.089, 0.463],
    ],
    estDark ? 0xebd9cc : 0x765153,
  )
  if (!estDark) {
    const l = piece(vis, feuille, 0x91bc9e, 0.05, 0.52, 0, 0.09, 0.18, 0.06)
    l.rotation.z = -0.6
    piece(vis, feuille, 0xdba48d, -0.09, 0.51, 0, 0.055, 0.12, 0.05).rotation.z = 0.66
  }
  corps.rotation.y = 0.12
  return { g, vis, yeux, sourcils, joues, bouche }
}
function joanna(p) {
  const g = groupe(p),
    corps = groupe(g),
    pieds = []
  for (const s of [-1, 1]) {
    pieds.push(piece(corps, boite, 0x30383b, s * 0.105, 0.15, 0.035, 0.13, 0.29, 0.2))
    const bras = piece(corps, feuille, 0xa46668, s * 0.242, 0.61, 0, 0.085, 0.24, 0.1)
    bras.rotation.z = s * 0.28
  }
  const manteau = piece(corps, pointe, 0xb97872, 0, 0.54, 0, 0.324, 0.65, 0.29)
  manteau.rotation.y = 0.65
  piece(corps, tige, 0xe0b979, 0, 0.59, 0, 0.22, 0.05, 0.21)
  piece(corps, sphere, 0xdeb396, 0, 0.978, 0, 0.227, 0.255, 0.2)
  piece(corps, sphere, 0x32333b, 0, 1.11, -0.041, 0.244, 0.155, 0.21)
  piece(corps, sphere, 0x35353b, -0.142, 1.21, -0.091, 0.123, 0.134, 0.115)
  for (const s of [-1, 1]) piece(corps, sphere, 0x3e3538, s * 0.076, 0.994, 0.177, 0.021, 0.026, 0.013)
  triangle(
    corps,
    [
      [-0.17, 0.81, 0.16],
      [0.14, 0.83, 0.16],
      [-0.18, 0.49, 0.27],
    ],
    0xf1c982,
  )
  const ombre = disque(p, 0x435c55, 0, 0.066, 0, 0.32)
  ombre.scale.z = 0.22
  return { g, corps, pieds, ombre }
}
function aile(plage, signe, teinte) {
  const g = new T.Group(),
    s = signe,
    w = plage.envergure,
    b = plage.pli
  const p = [0, 0.02, 0],
    a = [s * w, 0.19 + b, 0.17],
    t = [s * w * 0.66, 0.023, -0.25],
    d = [s * w * 0.28, -0.12, -0.46],
    f = [s * w * 0.46, 0.17, 0.05]
  const c = new T.Color().setHSL(teinte / 360, 0.52, 0.62)
  triangle(g, [p, a, f], c.getHex())
  triangle(g, [p, f, d], c.clone().offsetHSL(0.024, -0.05, -0.15).getHex())
  triangle(g, [a, t, f], c.clone().offsetHSL(-0.03, 0.04, 0.13).getHex())
  triangle(g, [t, d, f], c.clone().offsetHSL(0.025, 0.06, -0.04).getHex())
  return g
}
export function papillon(pli) {
  const g = new T.Group(),
    ailes = [aile(pli, -1, pli.teinte), aile(pli, 1, pli.teinte)]
  g.add(...ailes)
  piece(g, feuille, 0x665047, 0, 0, -0.09, 0.065, 0.06, 0.32)
  for (const s of [-1, 1])
    segment(
      g,
      [
        [0, 0.02, 0.16],
        [s * 0.11, 0.11, 0.32],
      ],
      0xf3d49b,
    )
  return { g, ailes }
}
export function construireDecor(scene, moteur) {
  const ambiance = ciel(scene)
  scene.fog = new T.Fog(0x718582, 14, 48)
  const hemi = new T.HemisphereLight(0xffe9cb, 0x497a76, 2)
  scene.add(hemi)
  const soleil = new T.DirectionalLight(0xffd1a2, 2.5)
  soleil.position.set(-7, 12, 5)
  scene.add(soleil)
  const reflet = new T.DirectionalLight(0x8bcfd4, 1.25)
  reflet.position.set(9, 4, -8)
  scene.add(reflet)
  const fixe = groupe(scene)
  banc(fixe)
  verriere(fixe)
  horizon(fixe)
  postes(fixe, moteur)
  regrouper(fixe)
  const hero = joanna(scene),
    pk = personnage(scene, false),
    dk = personnage(scene, true)
  const grain = piece(scene, feuille, 0xffdc8c, 0, 0, 0, 0.082, 0.139, 0.082, true)
  const graineForge = piece(scene, feuille, 0xffce88, 4.85, 1.77, -0.7, 0.17, 0.31, 0.17, true)
  return { ambiance, hero, pk, dk, grain, graineForge }
}
