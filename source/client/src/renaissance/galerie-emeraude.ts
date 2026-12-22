// Une travée peinte une fois en coordonnées locales. Les moulures et le sol
// sont ensuite reprojetés selon la profondeur, sans second contexte WebGL.
type Pinceau = CanvasRenderingContext2D;
type Peinture = CanvasGradient | string;
const pi = Math.PI;
function ruban(g: CanvasGradient, ...tons: string[]) {
  tons.forEach((v, i) => g.addColorStop(i / (tons.length - 1), v));
  return g;
}

function lueur(c: Pinceau, x: number, y: number, r: number, couleur: string) {
  c.fillStyle = ruban(c.createRadialGradient(x, y, 0, x, y, r), couleur, couleur + '3d', couleur + '00');
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function arcade() {
  const toile = document.createElement('canvas');
  toile.width = 1200;
  toile.height = 1110;
  const c = toile.getContext('2d');
  if (!c) return null;
  c.translate(600, 706);
  const or = ruban(c.createLinearGradient(-340, -500, 300, 385),
    '#804425', '#ffd688', '#965736', '#ffe4a3', '#96602a');
  const trait = (d: string, ton: Peinture, largeur = 1) => {
    c.lineWidth = largeur;
    c.strokeStyle = ton;
    c.stroke(new Path2D(d));
  };
  const pave = (d: string, ton: Peinture) => {
    c.fillStyle = ton;
    c.fill(new Path2D(d));
  };
  for (const sens of [-1, 1]) {
    c.save();
    c.scale(sens, 1);
    // Contreforts latéraux et trois archivoltes dorées.
    pave('M0 -590 Q304 -475 304 -160 V390 H600 V-706 H0Z',
      ruban(c.createLinearGradient(0, -690, 0, 390), '#111331', '#0b3440', '#0a1e2c', '#060f21'));
    trait('M0 -662 Q382 -521 382 -170 V374', '#266262', 44);
    trait('M0 -680 Q401 -520 401 -170 V374', or, 6);
    trait('M0 -642 Q363 -507 363 -170 V374', or, 4);
    trait('M0 -612 Q316 -481 316 -160 V388', '#050a19', 27);
    trait('M0 -600 Q305 -475 305 -160 V390', or, 10);
    trait('M0 -626 Q342 -491 342 -160 V388', '#8ee2cb', 3);
    for (let i = 0; i < 9; i++) {
      const t = (i + .5) / 9;
      const x = 373 * (2 * t - t * t), y = -659 + 284 * t + 205 * t * t;
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(284 + 410 * t, 746 * (1 - t)));
      pave('M-16 0 L0 -9 L16 0 L0 9Z', or);
      c.restore();
    }
    // Colonnes cannelées et chapiteaux.
    c.fillStyle = ruban(c.createLinearGradient(305, 0, 420, 0),
      '#bd974f', '#223b45', '#32807b', '#15444b', '#0b1c2b', '#41727a', '#0c2032');
    c.fillRect(305, -134, 115, 494);
    for (const x of [308, 318, 342, 376, 405, 419]) {
      c.fillStyle = x === 308 || x === 405 ? or : '#8be5cd4d';
      c.fillRect(x, -138, 3, 500);
    }
    for (const y of [-182, -151, 313, 357]) {
      c.fillStyle = '#0a192a';
      c.fillRect(289, y, 152, 28);
      c.fillStyle = or;
      c.fillRect(289, y, 152, 6);
      c.fillRect(289, y + 20, 152, 2);
    }
    // Vitrail et lanterne suspendue.
    pave('M444 288 V-248 Q444 -350 512 -402 Q580 -350 580 -248 V288Z',
      ruban(c.createLinearGradient(0, -385, 0, 290), '#63d2bc', '#245260', '#121c38'));
    for (const x of [455, 511, 568]) trait('M'+x+' -281V287', '#041425', 7);
    for (let i = -3; i <= 2; i++) {
      c.save();
      c.translate(511, 96 * i);
      trait('M0 -51L58 0L0 51L-58 0Z', '#c4cc97', 3);
      c.restore();
    }
    trait('M249 -409V-176', or, 4);
    pave('M249 -186L270 -146L249 -77L228 -146Z', '#ffe793');
    trait('M249 -193L277 -146L249 -72L221 -146Z', or, 4);
    lueur(c, 249, -140, 123, '#ffb24c');
    pave('M249 -174L261 -145L249 -93L237 -145Z', '#fff4bd');
    c.restore();
  }
  pave('M0 -658L35 -600L0 -517L-35 -600Z', or);
  pave('M0 -642L24 -600L0 -537L-24 -600Z', '#2fc7a0');
  pave('M0 -642V-600H24L0 -537V-600H-24Z', '#dbffdb');
  return toile;
}

export function peindreGalerie(c: Pinceau) {
  const voute = arcade();
  return (largeur: number, hauteur: number, course: number, temps: number) => {
    // Axe optique commun aux dalles, aux piliers et à la porte de sortie.
    const rayon = Math.max(largeur * .48, hauteur * .41);
    const profondeur = 6.7;
    const oeil = course * profondeur;
    const bord = (z: number) => rayon / Math.max(.22, z - oeil);
    const x = largeur * .5 + Math.sin(course * pi) * rayon * .035;
    const y = hauteur * .48 + Math.sin(course * pi * 2) * rayon * .043;
    c.save();
    c.translate(x, y);
    c.fillStyle = ruban(c.createLinearGradient(0, -y, 0, hauteur - y),
      '#07091f', '#183e4c', '#79ddca', '#145560', '#08172d');
    c.fillRect(-x, -y, largeur, hauteur);
    lueur(c, 0, 0, rayon * .95, '#ffd88a');
    for (let i = 21; i >= 0; i--) {
      const z = i * .38 + .4;
      if (z + .38 <= oeil) break;
      const r = bord(z), r2 = bord(z + .38);
      for (let j = -4; j < 4; j++) {
        const a = j * .34, b = a + .34;
        c.fillStyle = (i + j) % 2 ? '#0d303ee8' : '#1e4d58eb';
        c.beginPath();
        c.moveTo(a*r, 1.26*r);
        c.lineTo(b*r, 1.26*r);
        c.lineTo(b*r2, 1.26*r2);
        c.lineTo(a*r2, 1.26*r2);
        c.closePath();
        c.fill();
        c.strokeStyle = '#eaca7c70';
        c.lineWidth = Math.max(.6, r * .003);
        c.stroke();
      }
    }
    for (const s of [-1, 1]) {
      for (const a of [.55, .58]) {
        c.beginPath();
        c.moveTo(s * a * bord(8), 1.26 * bord(8));
        c.lineTo(s * a * bord(0), 1.26 * bord(0));
        c.strokeStyle = '#f6c477c4';
        c.lineWidth = a === .55 ? 1 : 2;
        c.stroke();
      }
    }
    for (let i = 6; i >= 0; i--) {
      const z = i * 1.08 + .7;
      if (z <= oeil + .2) break;
      const r = bord(z);
      if (voute && r < 2 * rayon) {
        c.save();
        c.globalAlpha = Math.max(.24, 1 - (z - oeil) * .12);
        c.drawImage(voute, -2*r, -706/300*r, 4*r, 3.7*r);
        c.restore();
      }
      if (r < rayon * .78) {
        for (const s of [-1, 1]) lueur(c, s * r * .83, r * 1.28, r * .18, '#ffd684');
      }
    }
    for (let i = 0; i < 48; i++) {
      const t = (i * .61803 + temps * .08 + course * .61) % 1;
      const angle = 13.9 * i + temps * .048;
      const r = (.12 + t*t) * rayon;
      const px = r * Math.cos(angle), py = r * Math.sin(angle);
      c.fillStyle = i % 4 ? '#f6dda9' : '#61ffd0';
      c.globalAlpha = Math.sin(t * pi);
      c.fillRect(px, py, 1 + t, 1 + t * 1.7);
    }
    c.restore();
  };
}
