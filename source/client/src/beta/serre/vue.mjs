import * as T from 'three'
import { construireDecor, versTable, papillon } from './decor.mjs'
import { ETAPES, faconner } from './monde.mjs'
import { cartographier } from './plan.mjs'

export function ouvrirVue(canvas, plan, moteur, quandPerdue) {
  let rendu, scene, camera, decor, prevision, trainee
  const papillons = new Map(),
    rayon = new T.Raycaster(),
    sol = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const point = new T.Vector3(),
    regard = new T.Vector3(0, 0.9, -0.8)
  let mode = 'plan',
    possible = false,
    angle = 0.32,
    suivi = false,
    volCourant = null,
    L = 0,
    H = 0,
    densite = 1.5
  const papier = plan.getContext('2d'),
    fond = {},
    formes = new WeakMap()
  function retrouverForme(g) {
    if (!formes.has(g)) formes.set(g, faconner(moteur, g.angle, g.force, g.trame))
    return formes.get(g)
  }
  try {
    rendu = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' })
    rendu.outputColorSpace = T.SRGBColorSpace
    rendu.toneMapping = T.ACESFilmicToneMapping
    rendu.toneMappingExposure = 1.06
    scene = new T.Scene()
    camera = new T.PerspectiveCamera(44, 1, 0.1, 110)
    decor = construireDecor(scene, moteur)
    prevision = new T.Line(
      new T.BufferGeometry(),
      new T.LineDashedMaterial({ color: 0xffd19a, dashSize: 0.075, gapSize: 0.059 }),
    )
    trainee = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffedb2 }))
    scene.add(prevision, trainee)
    possible = true
    mode = 'volume'
  } catch {
    rendu?.dispose()
    possible = false
  }
  function appliquer() {
    canvas.hidden = mode !== 'volume'
    plan.hidden = mode !== 'plan'
    L = 0
  }
  appliquer()
  canvas.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault()
    possible = false
    mode = 'plan'
    appliquer()
    quandPerdue()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    possible = !!rendu
    quandPerdue()
  })
  function dimension(mobile) {
    const surface = mode === 'volume' ? canvas : plan
    const w = Math.max(1, surface.clientWidth),
      h = Math.max(1, surface.clientHeight)
    if (L === w && H === h) return
    L = w
    H = h
    if (mode === 'volume') {
      rendu.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? Math.min(densite, 1.35) : densite))
      rendu.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    } else {
      const d = Math.min(1.5, devicePixelRatio || 1)
      plan.width = Math.round(w * d)
      plan.height = Math.round(h * d)
    }
  }
  function cadrage(e, dt) {
    const but = new T.Vector3(e.hero.x * 0.29, 0.85, e.hero.z * 0.24 - 1.46)
    regard.lerp(but, suivi ? Math.min(1, dt * 4.8) : 1)
    suivi = true
    const distance = Math.max(13.3, 13.0 / Math.min(1.4, camera.aspect))
    camera.position.set(
      regard.x + Math.sin(angle) * distance,
      regard.y + distance * 0.52,
      regard.z + Math.cos(angle) * distance,
    )
    camera.lookAt(regard)
    camera.updateMatrixWorld()
  }
  function jouerPersonnage(acteur, cle, e, t) {
    const p = e[cle],
      dark = cle === 'dk',
      actif = e.interlocuteur === cle
    const cue = e.cue?.acteur === cle ? e.cue : null,
      temps = cue ? Math.max(0, e.horloge - cue.t) : Infinity
    const emotion = temps < 3.0 ? cue.nom : ''
    const pause = e.calme,
      amplitude = pause ? 0 : 1
    const lent = t * (dark ? 0.83 : 1.46)
    acteur.g.position.set(p.x, 1.18 + (dark ? 0.08 : 0.0) + Math.sin(lent) * 0.1 * amplitude, p.z)
    const rotation = Math.atan2(camera.position.x - p.x, camera.position.z - p.z)
    const versElle = Math.atan2(e.hero.x - p.x, e.hero.z - p.z)
    const biais = Math.atan2(Math.sin(versElle - rotation), Math.cos(versElle - rotation))
    acteur.g.rotation.y = rotation + T.MathUtils.clamp(biais, -0.8, 0.8) * (actif ? 0.27 : 0.16)
    acteur.vis.rotation.z =
      (dark ? -0.09 : 0.08) + Math.sin(lent * 0.71) * 0.035 * amplitude + (emotion === 'conseil' ? 0.1 : 0)
    const periode = dark ? 6.2 : 4.5,
      cycle = (t + (dark ? 2.5 : 0.3)) % periode
    const cligne =
      !pause && cycle > 0.0 && cycle < 0.17 ? Math.max(0.08, Math.abs(cycle - 0.085) / 0.085) : 1
    const baille = dark && !actif && !pause && t % 17 > 13.6 && t % 17 < 15.6
    acteur.yeux.forEach((oeil, i) => {
      let ouverture = dark ? (actif ? 0.82 : 0.53) : 1
      if (emotion === 'merci' && i === 0) ouverture = 0.1
      oeil.scale.y = Math.max(0.08, cligne * ouverture * (baille ? 0.2 : 1))
      oeil.rotation.z = dark ? (i ? -0.13 : 0.09) : 0
    })
    acteur.sourcils[1].position.y = 0.145 + (emotion === 'sonde' ? 0.083 : 0)
    acteur.bouche.scale.y = baille ? 2.0 : 1
    acteur.joues.forEach((j) => {
      j.visible = !dark || emotion === 'merci' || emotion === 'envol'
      if (dark && j.visible) j.scale.y = 0.028 + 0.018 * (pause ? 1 : Math.min(1, temps * 2))
    })
  }
  function placerVol(e) {
    if (volCourant !== e.vol) {
      volCourant = e.vol
      const pts = e.vol.points.map(versTable)
      for (const ligne of [prevision, trainee]) {
        ligne.geometry.dispose()
        ligne.geometry = new T.BufferGeometry().setFromPoints(pts)
      }
      prevision.computeLineDistances()
    }
    const n = Math.max(0, Math.min(e.indice, e.vol.points.length - 1))
    trainee.geometry.setDrawRange(0, n + 1)
    decor.grain.position.copy(versTable(e.vol.points[n]))
    decor.grain.visible = e.phase === 'libre' || e.phase === 'vol'
  }
  function galerie(e, t) {
    const ids = new Set(e.memoire.galerie.map((v) => v.id))
    const signature = (g) => [g.angle, g.force, g.trame].join('/')
    const signes = new Map(e.memoire.galerie.map((v) => [v.id, signature(v)]))
    if (e.phase === 'pli') {
      ids.add('main')
      signes.set('main', signature(e.objet))
    }
    for (const [id, p] of papillons)
      if (!ids.has(id) || p.signature !== signes.get(id)) {
        p.g.removeFromParent()
        p.g.traverse((o) => {
          if (o.isLine) {
            o.geometry.dispose()
            o.material.dispose()
          } else if (o.isMesh && o.geometry.attributes.position.count === 3) o.geometry.dispose()
        })
        papillons.delete(id)
      }
    const montrer = (id, pli, i) => {
      if (!papillons.has(id)) {
        const p = papillon(pli)
        p.signature = signature(pli)
        scene.add(p.g)
        papillons.set(id, p)
      }
      const p = papillons.get(id),
        lent = e.calme ? 0 : t,
        tp = lent * (0.58 + i * 0.065) + i * 2.12
      if (id === 'main') {
        p.g.position.set(e.hero.x + 0.04, 1.5, e.hero.z)
        p.g.scale.setScalar(0.48)
        p.g.rotation.y = e.cap
      } else {
        p.g.position.set(
          -4.85 + Math.sin(tp) * (0.51 + i * 0.08),
          2.26 + i * 0.15 + Math.sin(tp * 1.8) * 0.2,
          -0.68 + Math.cos(tp) * (0.38 + i * 0.045),
        )
        p.g.rotation.y = tp + Math.PI * 0.5
        p.g.scale.setScalar(0.49)
      }
      p.ailes.forEach((a, k) => (a.rotation.z = (k ? 1 : -1) * (0.32 + 0.43 * Math.sin(lent * 5 + i))))
    }
    e.memoire.galerie.forEach((g, i) => {
      montrer(g.id, retrouverForme(g), i)
    })
    if (e.phase === 'pli') montrer('main', e.objet, 0)
  }
  function volumes(e, t, dt) {
    cadrage(e, dt)
    const hero = decor.hero
    hero.g.position.set(e.hero.x, 0.075, e.hero.z)
    hero.g.rotation.y = e.cap
    hero.ombre.position.x = e.hero.x
    hero.ombre.position.z = e.hero.z
    hero.pieds.forEach(
      (p, i) => (p.rotation.x = e.marche && !e.calme ? Math.sin(t * 10 + i * Math.PI) * 0.44 : 0),
    )
    hero.corps.rotation.z = e.marche && !e.calme ? Math.sin(t * 10) * 0.025 : 0
    jouerPersonnage(decor.pk, 'pk', e, t)
    jouerPersonnage(decor.dk, 'dk', e, t)
    const eveil = e.phase === 'vol' ? 0.5 : e.phase === 'pli' ? 0.85 : e.memoire.galerie.length ? 1 : 0.12
    decor.ambiance.eveil.value = T.MathUtils.lerp(
      decor.ambiance.eveil.value,
      eveil,
      e.calme ? 1 : Math.min(1, dt * 2),
    )
    decor.graineForge.rotation.y = e.calme ? 0.5 : t * 0.6
    decor.graineForge.visible = ['graine', 'pli'].includes(e.phase)
    placerVol(e)
    galerie(e, t)
    rendu.render(scene, camera)
  }
  function dessiner(e, t, dt = 0.033) {
    dimension(matchMedia('(max-width:700px)').matches)
    if (mode === 'volume') volumes(e, t, dt)
    else if (papier) {
      papier.setTransform(plan.width / L, 0, 0, plan.height / H, 0, 0)
      cartographier(papier, L, H, e, t, retrouverForme, fond)
    }
  }
  return {
    dessiner,
    get mode() {
      return mode
    },
    get possible() {
      return possible
    },
    get angle() {
      return mode === 'volume' ? angle : 0
    },
    tourner(dx) {
      angle -= dx * 0.007
    },
    recentrer() {
      angle = 0.32
      suivi = false
    },
    ralentir() {
      if (densite > 1) {
        densite = 1
        L = 0
      }
    },
    basculer() {
      if (possible) {
        mode = mode === 'volume' ? 'plan' : 'volume'
        appliquer()
      }
      return mode
    },
    selectionner(clientX, clientY) {
      const rect = (mode === 'volume' ? canvas : plan).getBoundingClientRect()
      const x = (clientX - rect.left) / rect.width,
        y = (clientY - rect.top) / rect.height
      if (mode === 'plan') point.set(x * 15.2 - 7.6, 0, y * 12.5 - 6.6)
      else {
        rayon.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), camera)
        if (!rayon.ray.intersectPlane(sol, point)) return null
      }
      if (Math.abs(point.x) < 3.0 && Math.abs(point.z + 1.55) < 1.45) return ETAPES.table
      for (const [k, p] of [
        ['forge', 4.85],
        ['perchoir', -4.85],
      ])
        if (Math.hypot(point.x - p, point.z + 0.7) < 1.3) return ETAPES[k]
      return { x: point.x, z: point.z }
    },
  }
}
