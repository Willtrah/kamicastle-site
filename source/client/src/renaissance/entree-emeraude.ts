import { amorcerChambre } from './genesis-musique';
import type { Visite } from './visite';
import { peindreGalerie } from './galerie-emeraude';

const APPROCHE = 825;
const GALERIE = 705;
const ARRIVEE = 495;
export const DUREE_ENTREE_EMERAUDE_MS = APPROCHE + GALERIE + ARRIVEE;

const borner = (v: number) => Math.min(1, Math.max(0, v));
const doux = (v: number) => {
  const x = borner(v);
  return x * x * (3 - 2 * x);
};

interface Seuil {
  x: number;
  y: number;
  rayon: number;
}

// Le moteur projette la serrure dans son propre canevas. Une vue tournée,
// un château en deux parties ou une page défilée gardent ainsi leur axe.
export function ouverture(
  cible: Seuil,
  cadre: Pick<DOMRect, 'x' | 'y' | 'width' | 'height'>,
  w: number,
  h: number,
  avance: number,
) {
  const p = doux((avance - .66) / .34);
  const x = cadre.x + cible.x * cadre.width;
  const y = cadre.y + cible.y * cadre.height;
  const rayon = Math.max(1, cadre.width * cible.rayon);
  return {
    x: x + (w / 2 - x) * p,
    y: y + (.48 * h - y) * p,
    rayon: rayon + (Math.hypot(w, h) - rayon) * p ** 3,
  };
}

function arche(c: CanvasRenderingContext2D, {x,y,rayon}: Seuil) {
  c.beginPath();
  c.moveTo(x - rayon, y + 1.54 * rayon);
  c.lineTo(x - rayon, y - .42 * rayon);
  c.arc(x, y - .42 * rayon, rayon, Math.PI, 2 * Math.PI);
  c.lineTo(x + rayon, y + 1.54 * rayon);
  c.closePath();
}

let actif = false;
export function traverserEmeraude(
  lien: HTMLAnchorElement, scene: HTMLCanvasElement | null, visite: Visite | null, fixe: boolean,
) {
  if (actif) return;
  amorcerChambre();
  const palais = lien.closest<HTMLElement>('.pc-palais');
  const ouvrir = () => { location.hash = 'emeraude'; };
  if (fixe || !scene || !palais) { ouvrir(); return; }
  const verre = document.createElement('div');
  const toile = document.createElement('canvas');
  const c = toile.getContext('2d');
  if (!c) { ouvrir(); return; }
  actif = true;
  const ctrl = new AbortController();
  const options = {signal: ctrl.signal};
  const galerie = peindreGalerie(c);
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const depart = location.hash;
  let debut = performance.now();
  let prochaine = 0;
  let monte = false;
  let pret = false;
  let sortie = 0;
  let w = 0, h = 0;
  const taille = () => {
    w = Math.max(1, innerWidth);
    h = Math.max(1, innerHeight);
    const dpr = Math.min(1.5, devicePixelRatio, Math.sqrt(1700000 / (w*h)));
    toile.width = Math.ceil(w*dpr);
    toile.height = Math.ceil(h*dpr);
    c.setTransform(toile.width / w, 0, 0, toile.height / h, 0, 0);
  };
  taille();
  window.addEventListener('resize', taille, options);
  verre.className = 'pc-galerie-emeraude';
  verre.setAttribute('role','button');
  verre.setAttribute('aria-label','Passer la traversée');
  verre.tabIndex = 0;
  verre.append(toile);
  document.body.append(verre);
  palais.dataset.emeraude = 'true';
  verre.focus({preventScroll:true});

  function liberer() {
    actif = false;
    ctrl.abort();
    clearTimeout(securite);
    cancelAnimationFrame(prochaine);
    delete palais!.dataset.emeraude;
    if (scene!.isConnected) visite?.approcherEmeraude?.(null);
    verre.remove();
  }
  function passer() {
    liberer();
    if (!monte) ouvrir();
  }
  const securite = window.setTimeout(passer, 6500);
  // Un changement de page volontaire ou le retour du navigateur a priorité.
  window.addEventListener('hashchange', () => {
    if (location.hash !== (monte ? '#emeraude' : depart)) liberer();
  }, options);
  window.addEventListener('pagehide', liberer, options);
  window.addEventListener('kami:genesis-frame', () => {
    if (monte) pret = true;
  }, options);
  calme.addEventListener('change', passer, options);
  verre.addEventListener('click', passer, options);
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      passer();
    } else if (e.key === 'Tab') {
      e.preventDefault();
    }
  }, {...options, capture:true});

  function image(t: number) {
    const age = Math.max(0, t - debut);
    if (!monte && (!lien.isConnected || location.hash !== depart)) { liberer(); return; }
    if (monte && location.hash !== '#emeraude') { liberer(); return; }
    if (monte && !pret && document.querySelector('.genesis .gen-plan, .seuil-kami [role=alert]')) pret = true;
    if (pret && !sortie && age >= APPROCHE + GALERIE) sortie = t;
    const entree = borner(age / APPROCHE);
    const fin = sortie ? borner((t - sortie) / ARRIVEE) : 0;
    if (fin === 1) { liberer(); return; }
    c!.clearRect(0, 0, w, h);
    c!.save();
    if (entree < 1) {
      const repere = visite?.approcherEmeraude?.(entree);
      const cadre = (repere ? scene! : lien).getBoundingClientRect();
      const p = ouverture(repere ?? {x:.5, y:.28, rayon:.08}, cadre, w, h, entree);
      const ombre = c!.createRadialGradient(p.x,p.y,0,p.x,p.y,Math.max(w,h)*.61);
      ombre.addColorStop(0,'#060d1d00');
      ombre.addColorStop(.35,'#08132f88');
      ombre.addColorStop(1,'#060a1d');
      c!.globalAlpha = doux(entree * 2.8);
      c!.fillStyle = ombre;
      c!.fillRect(0,0,w,h);
      if (entree > .38) {
        arche(c!, p);
        c!.globalAlpha = doux((entree - .38) / .24);
        c!.strokeStyle = '#f2ce86';
        c!.lineWidth = Math.max(1, p.rayon * .042);
        c!.stroke();
        c!.clip();
        c!.translate(p.x - w / 2, p.y - .48*h);
        const zoom = Math.min(1, p.rayon / (.65 * Math.max(w, h)));
        c!.translate(w/2,h*.48);
        c!.scale(zoom,zoom);
        c!.translate(-w/2,-h*.48);
      }
    }
    const distance = borner((age - APPROCHE) / GALERIE);
    if (entree > .38) {
      const avance = .07 * entree + .68 * distance + .25 * fin;
      galerie(w, h, avance, age / 1000);
    }
    c!.restore();
    if (fin > 0) {
      // La dernière arcade ouvre sur l'image réelle, même si sa compilation a pris du temps.
      c!.save();
      const r=Math.hypot(w,h)*(.019+.99*doux(fin));
      c!.beginPath();c!.moveTo(w*.5,h*.48-r*1.35);c!.lineTo(w*.5+r,h*.48);
      c!.lineTo(w*.5,h*.48+r*1.35);c!.lineTo(w*.5-r,h*.48);c!.closePath();
      c!.strokeStyle='#a5ffdf';c!.lineWidth=2;c!.stroke();
      c!.globalCompositeOperation = 'destination-out';
      c!.globalAlpha = doux(fin * 2.8);
      c!.fill();
      c!.restore();
    }
    if (entree === 1 && !monte) {
      monte = true;
      ouvrir();
    }
    prochaine = requestAnimationFrame(image);
  }
  prochaine = requestAnimationFrame(image);
}
