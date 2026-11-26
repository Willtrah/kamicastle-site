// Le plan botanique et le volume partagent le même sol, les mêmes emplacements et le même vol.
import { versTable } from './decor.mjs'

export function cartographier(c, largeur, hauteur, e, t, retrouverForme, fond) {
  const L = largeur,
    H = hauteur,
    u = Math.min(L / 620, H / 290),
    tau = Math.PI * 2
  const xy = (x, z) => [((x + 7.6) / 15.2) * L, ((z + 6.6) / 12.5) * H]
  const oval = (x, y, rx, ry, teinte, trait = false, rotation = 0) => {
    c.beginPath()
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rotation, 0, tau)
    if (trait) {
      c.strokeStyle = teinte
      c.stroke()
    } else {
      c.fillStyle = teinte
      c.fill()
    }
  }
  const trait = (pts, col, w = 1) => {
    c.beginPath()
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.lineWidth = w
    c.strokeStyle = col
    c.stroke()
  }
  function diamant(x, y, r, col) {
    c.beginPath()
    c.moveTo(x, y - r)
    c.lineTo(x + r * 0.42, y)
    c.lineTo(x, y + r)
    c.lineTo(x - r * 0.42, y)
    c.closePath()
    c.fillStyle = col
    c.fill()
  }
  function fondEncre() {
    const champ = c.createRadialGradient(
      L * 0.42,
      H * 0.46,
      1,
      L * 0.5,
      H * 0.5,
      Math.max(L * 0.6, H * 0.7),
    )
    champ.addColorStop(0, '#446a60')
    champ.addColorStop(0.68, '#294e4a')
    champ.addColorStop(1, '#152e35')
    c.fillStyle = champ
    c.fillRect(0, 0, L, H)
    for (let i = 0; i < 110; i++) {
      const a = i * 2.39996,
        x = (0.5 + 0.49 * Math.cos(a) * Math.sqrt(i / 110)) * L,
        y = (0.5 + 0.49 * Math.sin(a) * Math.sqrt(i / 110)) * H
      if (i % 11 === 0) diamant(x, y, 2.2 * u, '#b5aa83')
      else oval(x, y, 0.7 * u, 0.7 * u, '#8aa494')
    }
    for (const z of [-5.55, -4.9, -3.2, -1.5, 0.2, 1.9, 3.6, 4.7])
      trait([xy(-6.92, z), xy(6.92, z)], '#65807866')
    for (let x = -6; x <= 6; x += 2) trait([xy(x, -5.5), xy(x, 4.7)], '#78948644')
    const b = [
      [-7, -5.4],
      [-6.35, -5.95],
      [6.35, -5.95],
      [7, -5.4],
      [7, 4.6],
      [6.35, 5.12],
      [-6.35, 5.12],
      [-7, 4.6],
      [-7, -5.4],
    ]
    trait(
      b.map((p) => xy(...p)),
      '#c5a477',
      1.5 * u,
    )
    for (let x = -5.7; x < 6; x += 0.57) {
      const [a, b] = xy(x, 2.48)
      diamant(a, b, 1.45 * u, '#cfb38a')
    }
    for (const k of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const [ox, oy] = xy(k * (6.3 - j * 0.14), -4 + j * 2.1)
        c.save()
        c.translate(ox, oy)
        c.scale(k * u, u)
        for (let i = 0; i < 7; i++) {
          const a = -2.04 + i * 0.17 + j * 0.17,
            p = ((i % 3) + 1) * 6
          trait(
            [
              [0, 0],
              [Math.cos(a) * (11 + p), Math.sin(a) * (11 + p)],
            ],
            '#9eb398',
            0.8,
          )
          oval(
            Math.cos(a) * (7 + p),
            Math.sin(a) * (7 + p),
            7 + p / 3,
            2.2,
            ['#789e8a', '#90aa84', '#aa977f'][i % 3],
            false,
            a,
          )
        }
        c.restore()
      }
    }
    const [tx, ty] = xy(0, -1.55),
      w = L * 0.394,
      h = H * 0.212
    c.fillStyle = '#182e35'
    c.lineWidth = 1.4 * u
    c.strokeStyle = '#c8a273'
    c.beginPath()
    c.roundRect(tx - w / 2, ty - h / 2, w, h, Math.max(3, 8 * u))
    c.fill()
    c.stroke()
    for (let i = 1; i < 6; i++)
      oval(tx, ty, w * (0.054 + i * 0.059), h * (0.073 + i * 0.058), '#557971', true, -0.09)
    for (const [x, z] of [
      [-0.66, -1.98],
      [0.91, -0.93],
    ]) {
      const [a, b] = xy(x, z)
      oval(a, b, 4.6 * u, 4.6 * u, x < 0 ? '#d7a694' : '#a198b0')
    }
    for (const [k, x] of [
      ['perchoir', -4.85],
      ['forge', 4.85],
    ]) {
      const [a, b] = xy(x, -0.67),
        r = Math.min(L * 0.055, H * 0.09)
      c.lineWidth = 1.15 * u
      oval(a, b + 2 * u, r * 1.14, r * 0.98, '#213c3c')
      oval(a, b, r, r * 0.87, '#bb9e75', true)
      if (k === 'forge') {
        for (let i = 0; i < 3; i++) oval(a, b, r * 0.78, r * 0.28, '#dfa877', true, (i * Math.PI) / 3)
        diamant(a, b, r * 0.34, '#f0c387')
      } else {
        trait(
          [
            [a, b + r * 0.47],
            [a - 2 * u, b - r * 0.4],
            [a + 5 * u, b - r * 0.69],
          ],
          '#caac83',
          2 * u,
        )
        for (const s of [-1, 1]) {
          trait(
            [
              [a, b],
              [a + s * r * 0.52, b - r * 0.36],
            ],
            '#b79670',
            1.7 * u,
          )
          oval(a + s * r * 0.48, b - r * 0.39, r * 0.2, r * 0.09, '#9fbfa0', false, -s * 0.47)
        }
      }
    }
    c.fillStyle = '#f2d6a8'
    c.textAlign = 'center'
    c.font = '500 ' + Math.max(11, 13 * u) + 'px Georgia,serif'
    for (const [n, x, z] of [
      ['Table des marées', 0, -3.35],
      ['Perchoir', -4.85, -2.25],
      ['Forge', 4.85, -2.25],
    ]) {
      const [a, b] = xy(x, z)
      c.fillText(n, a, b)
    }
  }
  if (!fond.image || fond.L !== L || fond.H !== H) {
    fondEncre()
    fond.L = L
    fond.H = H
    fond.image = document.createElement('canvas')
    fond.image.width = c.canvas.width
    fond.image.height = c.canvas.height
    fond.image.getContext('2d').drawImage(c.canvas, 0, 0)
  } else c.drawImage(fond.image, 0, 0, L, H)
  function trace(n, col, pointilles) {
    c.beginPath()
    c.setLineDash(pointilles)
    c.lineWidth = 1.45 * u
    for (let i = 0; i <= n; i++) {
      const v = versTable(e.vol.points[i]),
        [x, y] = xy(v.x, v.z)
      if (i) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
    c.strokeStyle = col
    c.stroke()
    c.setLineDash([])
  }
  trace(e.vol.points.length - 1, '#cdb798', [2 * u, 3 * u])
  trace(e.indice, '#fff0be', [])
  const pos = versTable(e.vol.points[e.indice])
  const [gx, gy] = xy(pos.x, pos.z)
  diamant(gx, gy, 4 * u, '#ffdd84')
  for (const k of ['pk', 'dk', 'hero']) {
    const [x, y] = xy(e[k].x, e[k].z),
      s = Math.max(0.73, Math.min(1.48, u))
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    oval(0, 4, 11, 3, '#162d32a0')
    if (k === 'hero') {
      c.fillStyle = '#c28075'
      c.beginPath()
      c.moveTo(0, -3)
      c.lineTo(8, 5)
      c.lineTo(-8, 5)
      c.closePath()
      c.fill()
      oval(0, -5, 6.2, 6.7, '#ddba9d')
      oval(-0.6, -8.2, 6.5, 3.9, '#33363b')
      oval(-3.5, -11.4, 3, 2.6, '#33363b')
      diamant(-2, 0, 3, '#ffcf89')
    } else {
      const dark = k === 'dk',
        blink = !e.calme && (t + (dark ? 2 : 0.3)) % (dark ? 6.2 : 4.5) < 0.17
      c.lineWidth = 0.9
      oval(0, -2, 11, 10, dark ? '#303242' : '#e5bca8')
      oval(0, 0, 14, 4.8, dark ? '#c1b4d2' : '#e4c582', true, dark ? 0.17 : -0.25)
      for (const s of [-1, 1])
        oval(s * 3.45, -2, 1.16, blink ? 0.23 : dark ? 1.2 : 2, dark ? '#f4e9d5' : '#544150')
      if (!dark || (e.cue?.nom === 'merci' && e.cue.acteur === 'dk'))
        for (const s of [-1, 1]) oval(s * 5.7, 1, 1.9, 0.94, '#db918e')
      if (!dark) oval(2, -12, 4.4, 1.8, '#b3c9a3', false, -0.75)
    }
    c.textAlign = 'center'
    c.font = '11px system-ui'
    c.fillStyle = '#f8edcf'
    c.fillText(k === 'hero' ? 'Joanna' : k === 'pk' ? 'Planète' : 'Dark', 0, 18)
    c.restore()
  }
  function peindreAiles(x, y, forme) {
    c.save()
    c.translate(x, y)
    c.rotate(-0.2)
    const ouverture = (0.8 + 0.14 * Math.sin(t * 4)) * Math.max(0.78, u)
    for (const s of [-1, 1]) {
      c.fillStyle = 'hsl(' + forme.teinte + ' 57% 76%)'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(s * 6 * ouverture, -5 * u)
      c.lineTo(s * 4 * ouverture, 4 * u)
      c.closePath()
      c.fill()
    }
    c.restore()
  }
  e.memoire.galerie.forEach((g, i) => {
    const p = xy(-4.8 + (i % 3) * 0.47, -1.02 - Math.floor(i / 3) * 0.45)
    peindreAiles(...p, retrouverForme(g))
  })
  if (e.phase === 'pli') {
    const p = xy(e.hero.x + 0.28, e.hero.z - 0.28)
    peindreAiles(...p, e.objet)
  }
}
