import { ETAPES, ACTIONS, NOMS, Memoire, faconner, libre, stationProche, chemin } from './monde.mjs'
import { ouvrirVue } from './vue.mjs'

export function demarrer(moteur) {
  const $ = (s) => document.getElementById(s),
    mouvement = matchMedia('(prefers-reduced-motion: reduce)'),
    cle = 'kami.serre.plis.v1'
  const e = {
    hero: { x: 0, z: 1.4 },
    pk: { x: -1.1, z: 1.45 },
    dk: { x: 2.45, z: -1.35 },
    cap: Math.PI,
    cycle: 0,
    phase: 'libre',
    objet: null,
    interlocuteur: 'pk',
    horloge: 0,
    marche: false,
    calme: mouvement.matches,
    indice: 0,
    vol: moteur.simuler(2, 195),
    memoire: new Memoire(),
    cue: null,
  }
  let trajet = [],
    destination = null,
    proposition = null,
    lastLieu,
    raf = null,
    avant = null,
    tempsVol = 0,
    demarrage = true
  let enRendu = false,
    merciDisponible = false,
    retards = 0,
    dernierDessin = -1,
    tempsVisuel = 0
  const touches = new Set()
  const vue = ouvrirVue($('monde'), $('plan'), moteur, () => {
    actualiser()
    reveiller()
  })
  if (location.protocol === 'file:') {
    $('retour').removeAttribute('href')
    $('retour').setAttribute('aria-label', 'Château de Kami')
  }
  try {
    const sauvegarde = localStorage.getItem(cle)
    if (sauvegarde) {
      e.memoire = Memoire.relire(sauvegarde, moteur)
      $('conserver').checked = true
    }
  } catch {
    $('avis').textContent = 'Le carnet de cet appareil est indisponible.'
  }
  function reprendreOuvrage() {
    const o = e.memoire.ouvrage
    e.phase = o?.etat || 'libre'
    e.objet = o ? faconner(moteur, o.angle, o.force, o.trame) : null
  }
  reprendreOuvrage()
  function sauver() {
    if (!$('conserver').checked) return
    try {
      localStorage.setItem(cle, e.memoire.exporter())
    } catch {
      $('avis').textContent = 'Écriture locale indisponible. Tu peux exporter le carnet.'
    }
  }
  function temoins() {
    return ['pk', 'dk'].filter((k) => Math.hypot(e[k].x - e.hero.x, e[k].z - e.hero.z) < 3.25)
  }
  function noter(type, auteur = 'jo', liste = temoins(), mesure = null, essais = null) {
    const f = e.memoire.noter(type, auteur, liste, mesure, essais)
    sauver()
    carnet()
    return f
  }
  function carnet() {
    const n = e.memoire.faits.length
    $('total').textContent = n + ' événement' + (n > 1 ? 's' : '')
    const faits = e.memoire.vusPar($('temoin').value)
    $('faits').replaceChildren()
    for (const f of faits.slice().reverse()) {
      const li = document.createElement('li')
      li.textContent =
        NOMS[f.auteur] +
        ' ' +
        ACTIONS[f.type] +
        (f.essais ? ' · ' + f.essais + ' trajectoires' : '') +
        (f.mesure ? ' · ' + f.mesure.angle + '° / ' + f.mesure.force + ' · trame ' + f.mesure.trame : '')
      $('faits').append(li)
    }
    if (!faits.length) {
      const li = document.createElement('li')
      li.textContent = 'Aucun geste observé pour le moment.'
      $('faits').append(li)
    }
  }
  const nomFin = (fin) =>
    ({ bord: 'au bord de la carte', temps: 'à la fin de son vol', porte: 'dans la porte d’ambre' })[fin] ||
    'contre ' + fin
  function dire(qui, phrase, pose = 'conseil') {
    if (qui !== e.interlocuteur) return
    e.cue = { nom: pose, acteur: qui, t: e.horloge }
    $('parole').textContent = phrase
    reveiller()
  }
  function dialogue() {
    const k = e.interlocuteur,
      dk = k === 'dk',
      vus = e.memoire.vusPar(k)
    if (e.phase === 'graine')
      return dk
        ? 'Tu as sa trajectoire. À la forge, maintenant. Avant que quelqu’un ne propose de l’arroser.'
        : 'Elle a gardé trois petites empreintes du voyage. Viens, on pourra les plier à la forge.'
    if (e.phase === 'pli')
      return dk
        ? 'Elle attend sur ta main. Le perchoir est à gauche. Oui, je lui ai laissé toute la place.'
        : 'Regarde ses ailes ! Elles ont la courbe de ton vol. Accompagne-la au perchoir.'
    if (vus.some((f) => f.type === 'envol'))
      return dk
        ? 'J’ai vu celle que tu as libérée. Je reconnais encore son vol. Ça ne veut pas dire que je lui ai donné un nom.'
        : 'Je me souviens de son envol ici. Tu crois qu’une autre graine plierait ses ailes autrement ?'
    if (e.memoire.galerie.length)
      return dk
        ? 'Je vois une phalène au perchoir. Je n’étais pas avec toi pour son envol.'
        : 'Je vois ses ailes là-bas. Tu me raconteras son envol ?'
    return dk
      ? 'Bon. Montre-moi ce que tu veux faire de cette graine. Je peux vérifier le cap.'
      : 'Je te suis, Joanna. Tu peux rappeler la graine en plein vol ou l’envoyer vers la porte.'
  }
  function choisir(k) {
    e.interlocuteur = k
    proposition = null
    dire(k, dialogue(), k === 'dk' ? 'sonde' : 'conseil')
    actualiser()
  }
  function repartir() {
    e.vol = moteur.simuler(Number($('angle').value), Number($('force').value))
    e.indice = 0
    tempsVol = 0
    proposition = null
    $('inclinaison').textContent = (e.vol.angle > 0 ? '+' : '') + e.vol.angle + '°'
    $('impulsion').textContent = String(e.vol.force)
  }
  function etape() {
    return e.phase === 'graine' ? 'forge' : e.phase === 'pli' ? 'perchoir' : 'table'
  }
  function actualiser() {
    const lieu = stationProche(e.hero),
      cible = etape(),
      vol = e.phase === 'vol'
    lastLieu = lieu
    $('lieu').textContent = lieu ? ETAPES[lieu].nom : 'Allée de la serre'
    for (const b of document.querySelectorAll('[data-lieu]')) {
      const k = b.dataset.lieu
      b.dataset.arrive = String(k === destination)
      if (k === lieu) b.setAttribute('aria-current', 'location')
      else b.removeAttribute('aria-current')
    }
    $('possession').textContent = {
      libre: 'Mains libres',
      vol: 'Graine en vol',
      graine: 'Graine de retour',
      pli: 'Phalène sur ta main',
    }[e.phase]
    $('mission').textContent =
      e.phase === 'graine'
        ? 'La graine porte trois empreintes du vol. Rejoins la forge pour en faire des ailes.'
        : e.phase === 'pli'
          ? 'Le pli a pris vie. Marche jusqu’au perchoir et ouvre la main de Joanna.'
          : e.memoire.galerie.length
            ? 'Ta serre abrite déjà ' +
              e.memoire.galerie.length +
              ' phalène' +
              (e.memoire.galerie.length > 1 ? 's' : '') +
              '. Un autre vol donnera d’autres ailes.'
            : 'Joanna, fais revenir une graine de son vol. Ses trois empreintes deviendront les ailes d’une phalène.'
    $('agir').disabled = vol || !!destination
    $('agir').textContent = vol
      ? 'Vol en cours'
      : lieu !== cible
        ? 'Rejoindre ' + { table: 'la table', forge: 'la forge', perchoir: 'le perchoir' }[cible]
        : { table: 'Lancer la graine', forge: 'Plier les trois empreintes', perchoir: 'Ouvrir la main' }[
            cible
          ]
    if (vol && e.calme) {
      $('agir').disabled = false
      $('agir').textContent = 'Terminer le vol'
    }
    $('rappeler').hidden = !vol
    $('reglages').hidden = e.phase !== 'libre' || lieu !== 'table'
    for (const k of ['pk', 'dk'])
      $('choisir-' + k).setAttribute('aria-pressed', String(e.interlocuteur === k))
    $('adopter').hidden =
      !proposition || e.phase !== 'libre' || lieu !== 'table' || e.interlocuteur !== 'dk'
    $('ecouter').textContent =
      e.phase === 'libre' && lieu === 'table'
        ? e.interlocuteur === 'dk'
          ? 'Calculer un cap'
          : 'Demander un conseil'
        : 'Écouter ' + NOMS[e.interlocuteur]
    $('ecouter').disabled = vol
    $('merci').hidden = !merciDisponible
    $('mode').disabled = !vue.possible
    $('mode').textContent =
      vue.mode === 'volume' ? 'Vue en plan' : vue.possible ? 'Retour en 3D' : 'Plan interactif'
    $('cadrer').hidden = vue.mode !== 'volume'
    $('aide').textContent =
      vue.mode === 'volume'
        ? 'Toucher le sol pour marcher · Glisser pour tourner'
        : 'Toucher le plan pour marcher · Flèches au clavier'
    $('fenetre').dataset.vue = vue.mode
    $('fenetre').dataset.phase = e.phase
  }
  function lieuAtteint() {
    destination = null
    trajet = []
    const l = stationProche(e.hero)
    if (l)
      $('etat').textContent =
        'Joanna a rejoint ' +
        { table: 'la table des marées', forge: 'la forge des plis', perchoir: 'le perchoir' }[l] +
        '.'
    actualiser()
  }
  function aller(p, nom = null) {
    if (!p) return
    const route = chemin(e.hero, p)
    if (!route.length) {
      $('etat').textContent = 'Le passage est occupé. Choisis un point dans l’allée.'
      return
    }
    touches.clear()
    destination = nom
    trajet = route
    if (e.calme) {
      e.hero = { x: p.x, z: p.z }
      const ac = e.interlocuteur
      e[ac] = { x: p.x + (ac === 'dk' ? 1 : -1), z: p.z + 0.27 }
      lieuAtteint()
    } else {
      $('etat').textContent = nom
        ? 'En chemin vers ' +
          { table: 'la table des marées', forge: 'la forge des plis', perchoir: 'le perchoir' }[nom] +
          '.'
        : 'Joanna suit le passage.'
      actualiser()
    }
    reveiller()
  }
  function mesurer() {
    return { angle: e.vol.angle, force: e.vol.force, trame: Math.max(1, e.indice) }
  }
  function retour(type) {
    const m = mesurer()
    e.objet = faconner(moteur, m.angle, m.force, m.trame)
    e.phase = 'graine'
    noter(type, 'jo', temoins(), m)
    $('etat').textContent =
      type === 'porte'
        ? 'Porte traversée. La graine est revenue marquée.'
        : 'Graine rappelée à la trame ' + m.trame + '.'
    dire(e.interlocuteur, dialogue(), 'retour')
    actualiser()
  }
  function arriver() {
    e.indice = e.vol.points.length - 1
    if (e.vol.fin === 'porte') retour('porte')
    else {
      noter('manque', 'jo', temoins(), mesurer())
      e.phase = 'libre'
      $('etat').textContent =
        'La graine s’est arrêtée ' + nomFin(e.vol.fin) + '. Essaie un autre cap ou rappelle-la plus tôt.'
      dire(
        e.interlocuteur,
        e.interlocuteur === 'dk'
          ? 'C’est bien la sortie que j’avais calculée. Tu veux que je cherche un passage ?'
          : 'Je l’ai suivie jusqu’au bout. On peut aussi la rappeler avant qu’elle ne sorte.',
      )
      actualiser()
    }
  }
  function agir() {
    const l = etape()
    if (e.phase === 'vol') return
    if (stationProche(e.hero) !== l) {
      aller(ETAPES[l], l)
      return
    }
    if (l === 'table') {
      repartir()
      e.phase = 'vol'
      noter('depart')
      $('etat').textContent = 'La graine part. Tu peux la rappeler en vol.'
      if (e.calme) {
        e.indice = Math.max(1, Math.floor(e.vol.points.length * 0.48))
        $('etat').textContent = 'Vol en pause à mi-course. Rappelle la graine ou termine le vol.'
      }
    } else if (l === 'forge') {
      e.phase = 'pli'
      noter('pli', 'jo', temoins(), e.objet)
      merciDisponible = true
      $('etat').textContent = e.objet.nom + ' · les trois points du vol sont devenus ses ailes.'
      dire(e.interlocuteur, dialogue(), 'pli')
    } else {
      const objet = e.objet
      noter('envol', 'jo', temoins(), objet)
      e.phase = 'libre'
      e.objet = null
      merciDisponible = true
      repartir()
      $('etat').textContent = objet.nom + ' a rejoint le perchoir.'
      dire(
        e.interlocuteur,
        e.interlocuteur === 'dk'
          ? 'Elle vole droit. J’avais prévu ça. Le petit tour autour de ta main, par contre…'
          : 'Elle tourne près de toi avant de rejoindre les autres. Je crois qu’elle connaît déjà le chemin.',
        'envol',
      )
    }
    actualiser()
    reveiller()
  }
  function ecouter() {
    const k = e.interlocuteur
    if (stationProche(e.hero) === 'table' && e.phase === 'libre') {
      if (k === 'dk') {
        proposition = moteur.sonder(e.vol.angle, e.vol.force)
        noter('sonde', 'dk', ['dk'], null, proposition.essais)
        dire(
          'dk',
          'J’ai comparé ' +
            proposition.essais +
            ' trajectoires. ' +
            proposition.angle +
            '° et ' +
            proposition.force +
            ' d’impulsion. Essaie mon cap si tu veux.',
          'sonde',
        )
      } else {
        noter('conseil', 'pk', ['pk'])
        dire(
          'pk',
          'Ton tracé finit ' + nomFin(e.vol.fin) + '. Même un vol interrompu peut donner de jolies ailes.',
        )
      }
    } else {
      dire(k, dialogue())
    }
    actualiser()
  }
  function dessiner(dt = 1 / 30) {
    vue.dessiner(e, e.calme ? 0 : tempsVisuel, dt)
    dernierDessin = e.horloge
  }
  function marcher(dt) {
    let dx = 0,
      dz = 0
    if (touches.has('arrowleft') || touches.has('a') || touches.has('q')) dx--
    if (touches.has('arrowright') || touches.has('d')) dx++
    if (touches.has('arrowup') || touches.has('w') || touches.has('z')) dz--
    if (touches.has('arrowdown') || touches.has('s')) dz++
    e.marche = false
    if (dx || dz) {
      trajet = []
      destination = null
      const a = vue.angle,
        n = Math.hypot(dx, dz),
        x = (dx * Math.cos(a) + dz * Math.sin(a)) / n,
        z = (-dx * Math.sin(a) + dz * Math.cos(a)) / n
      const v = dt * 3.55
      let xx = e.hero.x,
        zz = e.hero.z
      if (libre(xx + x * v, zz)) xx += x * v
      if (libre(xx, zz + z * v)) zz += z * v
      e.marche = Math.hypot(xx - e.hero.x, zz - e.hero.z) > 0.001
      e.hero = { x: xx, z: zz }
      e.cap = Math.atan2(x, z)
    } else if (trajet.length) {
      const p = trajet[0],
        x = p.x - e.hero.x,
        z = p.z - e.hero.z,
        n = Math.hypot(x, z),
        v = Math.min(dt * 4.0, n)
      if (n > 0.001) {
        e.hero.x += (x / n) * v
        e.hero.z += (z / n) * v
        e.cap = Math.atan2(x, z)
        e.marche = true
      }
      if (n <= v + 0.002) {
        trajet.shift()
        if (!trajet.length) lieuAtteint()
      }
    }
    if (lastLieu !== stationProche(e.hero)) actualiser()
    const ancres = { pk: { x: -2.35, z: -1.8 }, dk: { x: 2.55, z: -1.38 } }
    for (const k of ['pk', 'dk']) {
      const a =
        k === e.interlocuteur
          ? { x: e.hero.x + (k === 'pk' ? -1.05 : 1.05), z: e.hero.z + 0.22 }
          : ancres[k]
      const v = e.calme ? 1 : Math.min(1, dt * (k === 'pk' ? 3.6 : 2.6))
      e[k].x += (a.x - e[k].x) * v
      e[k].z += (a.z - e[k].z) * v
    }
  }
  function cadre(ms) {
    raf = null
    if (document.hidden) return
    enRendu = true
    const diff = avant === null ? 1 / 30 : (ms - avant) / 1000
    avant = ms
    const dt = Math.min(0.1, diff)
    tempsVisuel += dt
    e.horloge += dt
    if (diff > 0.071 && diff < 0.35) {
      retards++
      if (retards === 13) vue.ralentir()
    }
    marcher(dt)
    if (e.phase === 'vol' && !e.calme) {
      tempsVol += Math.min(diff, 0.5)
      e.indice = Math.min(e.vol.points.length - 1, Math.floor(tempsVol * 60))
      if (e.indice === e.vol.points.length - 1) arriver()
    }
    if (
      e.horloge - dernierDessin > (e.marche || e.phase === 'vol' ? 1 / 45 : 1 / 24) ||
      demarrage ||
      e.calme
    )
      dessiner(dt)
    demarrage = false
    enRendu = false
    if (!e.calme || touches.size || trajet.length) raf = requestAnimationFrame(cadre)
  }
  function reveiller() {
    demarrage = true
    if (!document.hidden && !enRendu && raf === null) {
      avant = null
      raf = requestAnimationFrame(cadre)
    }
  }
  $('agir').onclick = () => {
    if (e.calme && e.phase === 'vol') {
      arriver()
      reveiller()
    } else agir()
  }
  $('rappeler').onclick = () => {
    if (e.phase === 'vol') {
      e.indice = Math.max(1, e.indice)
      retour('retour')
      reveiller()
    }
  }
  for (const b of document.querySelectorAll('[data-lieu]'))
    b.onclick = () => aller(ETAPES[b.dataset.lieu], b.dataset.lieu)
  $('choisir-pk').onclick = () => choisir('pk')
  $('choisir-dk').onclick = () => choisir('dk')
  $('ecouter').onclick = ecouter
  $('adopter').onclick = () => {
    if (!proposition) return
    $('angle').value = String(proposition.angle)
    $('force').value = String(proposition.force)
    repartir()
    noter('accord', 'jo', ['dk'])
    dire('dk', 'Voilà. C’est toujours toi qui lances.', 'sonde')
    actualiser()
    reveiller()
  }
  $('merci').onclick = () => {
    merciDisponible = false
    const k = e.interlocuteur
    noter('merci', 'jo', [k])
    dire(
      k,
      k === 'dk'
        ? 'C’est la température de mon atmosphère ! … Mais de rien, Joanna.'
        : 'Oh ! Je vais me souvenir de ce moment-là, Joanna.',
      'merci',
    )
    actualiser()
  }
  for (const id of ['angle', 'force'])
    $(id).oninput = () => {
      if (e.phase === 'libre') {
        repartir()
        actualiser()
        reveiller()
      }
    }
  $('mode').onclick = () => {
    vue.basculer()
    actualiser()
    reveiller()
  }
  $('cadrer').onclick = () => {
    vue.recentrer()
    reveiller()
  }
  const directions = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'q', 'd', 'w', 'z', 's']
  for (const surface of [$('monde'), $('plan')]) {
    let geste = null
    surface.addEventListener('pointerdown', (ev) => {
      if (!ev.isPrimary) return
      surface.focus({ preventScroll: true })
      surface.setPointerCapture(ev.pointerId)
      geste = { x: ev.clientX, y: ev.clientY, dernier: ev.clientX, glisse: false }
    })
    surface.addEventListener('pointermove', (ev) => {
      if (!geste) return
      if (Math.hypot(ev.clientX - geste.x, ev.clientY - geste.y) > 7) geste.glisse = true
      if (geste.glisse && vue.mode === 'volume') {
        vue.tourner(ev.clientX - geste.dernier)
        reveiller()
      }
      geste.dernier = ev.clientX
    })
    surface.addEventListener('pointerup', (ev) => {
      if (geste && !geste.glisse) aller(vue.selectionner(ev.clientX, ev.clientY))
      geste = null
    })
    surface.addEventListener('pointercancel', () => {
      geste = null
    })
    surface.addEventListener('keydown', (ev) => {
      const k = ev.key.toLowerCase()
      if (directions.includes(k)) {
        ev.preventDefault()
        touches.add(k)
        reveiller()
      } else if (k === 'enter' && !ev.repeat) {
        ev.preventDefault()
        $('agir').click()
      }
    })
    surface.addEventListener('keyup', (ev) => touches.delete(ev.key.toLowerCase()))
    surface.addEventListener('blur', () => touches.clear())
  }
  $('temoin').onchange = carnet
  $('conserver').onchange = () => {
    if ($('conserver').checked) {
      try {
        localStorage.setItem(cle, e.memoire.exporter())
        $('avis').textContent = 'La serre est conservée sur cet appareil.'
      } catch {
        $('conserver').checked = false
        $('avis').textContent = 'Écriture indisponible. Tu peux exporter le carnet.'
      }
    } else
      try {
        localStorage.removeItem(cle)
        $('avis').textContent = 'Copie locale effacée. Ta séance continue.'
      } catch {
        $('conserver').checked = true
        $('avis').textContent = 'L’appareil a refusé l’effacement.'
      }
  }
  $('exporter').onclick = () => {
    const url = URL.createObjectURL(new Blob([e.memoire.exporter()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'Carnet_de_la_serre.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1200)
  }
  $('importer').onclick = () => $('fichier').click()
  $('fichier').onchange = async () => {
    const fichier = $('fichier').files[0]
    if (!fichier) return
    try {
      if (fichier.size > 42000 || e.phase !== 'libre') throw Error()
      const archive = Memoire.relire(await fichier.text(), moteur)
      if (e.phase !== 'libre') throw Error()
      if (
        e.memoire.faits.length &&
        !confirm('Remplacer le carnet et les phalènes de la serre par cette archive ?')
      )
        return
      e.memoire = archive
      reprendreOuvrage()
      proposition = null
      merciDisponible = false
      repartir()
      sauver()
      carnet()
      actualiser()
      dire(e.interlocuteur, dialogue())
      $('avis').textContent = 'Serre restaurée.'
    } catch {
      $('avis').textContent = 'Import indisponible. Termine le pli en cours ou vérifie le format du carnet.'
    } finally {
      $('fichier').value = ''
    }
  }
  mouvement.addEventListener('change', () => {
    e.calme = mouvement.matches
    actualiser()
    reveiller()
  })
  document.addEventListener('visibilitychange', () => {
    touches.clear()
    if (document.hidden) {
      if (raf !== null) cancelAnimationFrame(raf)
      raf = null
      avant = null
    } else reveiller()
  })
  if (typeof ResizeObserver === 'function') new ResizeObserver(reveiller).observe($('fenetre'))
  else window.addEventListener('resize', reveiller)
  repartir()
  actualiser()
  carnet()
  reveiller()
}
