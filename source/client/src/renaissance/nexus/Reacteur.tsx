import { useEffect, useRef } from 'react';
import { Plasma, MAX_GRAINS } from './plasma';
import './reacteur.css';

export interface CommandeReacteur {
  actif: boolean;
  impulsion: number;
  onNaissance: (masse: number) => void;
  onPression: (p: number) => void;
  son: boolean;
  pause: boolean;
}

const teintes = ['255,145,204', '108,218,255'];
const ambre = '#ffdb91';

/** Même projection que les portraits. Les deux flux vont réellement se croiser. */
function peindre(g: CanvasRenderingContext2D, plasma: Plasma, t: number, fixe: boolean) {
  const { width: w, height: h } = g.canvas;
  const p = plasma.pression;
  const ecart = (1 - p) * 0.25;
  const force = fixe ? 0 : Math.min(1, plasma.agitation * 1.4);
  const amplitude = force * p * 0.004;
  const r = Math.min(w * 0.24, h * 0.41);
  if (!r) return;
  const fin = Math.max(0.85, r / 95);
  g.clearRect(0, 0, w, h);
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.translate(w * (0.5 + amplitude * Math.sin(0.042 * t)), h * (0.5 + amplitude * Math.cos(0.053 * t)));
  for (const [i, couleur] of teintes.entries()) {
    const signe = i === 0 ? -1 : 1;
    g.save();
    g.translate(signe * w * ecart, 0);
    const halo = g.createRadialGradient(0, 0, r * 0.26, 0, 0, r * 1.55);
    halo.addColorStop(0, 'rgba(' + couleur + ',.02)');
    halo.addColorStop(0.4, 'rgba(' + couleur + ',' + (0.12 + force * 0.33) + ')');
    halo.addColorStop(1, 'rgba(' + couleur + ',0)');
    g.fillStyle = halo;
    g.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
    g.strokeStyle = 'rgb(' + couleur + ')';
    g.lineWidth = fin;
    for (let k = 0; k < 3; k++) {
      const phase = (fixe ? 0 : t * 0.00063) * signe + (k * Math.PI) / 1.5;
      g.beginPath();
      g.globalAlpha = 0.41 + force * 0.36;
      g.arc(0, 0, r * (0.86 + 0.044 * k), phase, phase + 1.58);
      g.stroke();
      g.beginPath();
      g.globalAlpha = 0.27 + force * 0.45;
      g.ellipse(0, 0, r * 1.08, r * (0.71 - 0.04 * k), signe * (0.45 * k + 0.29), phase, phase + 4.18);
      g.stroke();
    }
    g.restore();
  }
  g.lineCap = 'round';
  for (const a of plasma.grains) {
    const x = (w * a.x) / 100,
      y = (h * a.y) / 76;
    g.strokeStyle = a.camp === -1 ? '#ffa8d7' : '#89eaff';
    g.lineWidth = 2.8 * fin;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - a.vx * fin * 4, y - a.vy * fin * 4);
    g.globalAlpha = 0.55 + force * 0.4;
    g.stroke();
    g.fillStyle = '#fff5cb';
    g.fillRect(x - fin, y - fin, 2 * fin, 2 * fin);
  }
  if (force > 0) {
    // Les filaments suivent les positions et la vitesse des grains dominants.
    g.globalAlpha = (0.18 + 0.52 * p) * force;
    g.lineWidth = 1.4 * fin;
    g.strokeStyle = ambre;
    for (let k = 0; k < 6; k += 2) {
      const a = plasma.grains[k]!,
        b = plasma.grains[k + 1]!;
      g.beginPath();
      g.moveTo((w * a.x) / 100, (h * a.y) / 76);
      g.bezierCurveTo(-w * 0.1, r * a.vy, w * 0.1, r * b.vy, (w * b.x) / 100, (h * b.y) / 76);
      g.stroke();
    }
  }
  g.restore();
}

function bourdon() {
  const ctx = new AudioContext();
  const volume = ctx.createGain(),
    note = ctx.createOscillator(),
    octave = ctx.createOscillator();
  volume.gain.value = 0;
  volume.connect(ctx.destination);
  note.connect(volume);
  octave.connect(volume);
  note.start();
  octave.start();
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  return {
    regler(p: number, energie: number) {
      const t = ctx.currentTime;
      const hauteur = 98 + 185 * p;
      note.frequency.setTargetAtTime(hauteur, t, 0.075);
      octave.frequency.setTargetAtTime(hauteur * 2 + 2.8, t, 0.075);
      volume.gain.setTargetAtTime(0.034 * Math.min(1, energie) * (0.35 + 0.65 * p), t, 0.055);
    },
    fermer() {
      void ctx.close().catch(() => undefined);
    },
  };
}

export function Reacteur(props: CommandeReacteur) {
  const toile = useRef<HTMLCanvasElement>(null);
  const compteurs = useRef<HTMLDivElement>(null);
  const commande = useRef(props);
  const demarrer = useRef<() => void>(() => {});
  useEffect(() => {
    commande.current = props;
    demarrer.current();
  }, [props.actif, props.impulsion, props.son, props.pause, props.onPression, props.onNaissance]);

  useEffect(() => {
    const canvas = toile.current!,
      stats = compteurs.current!;
    const g = canvas.getContext('2d');
    const plasma = new Plasma();
    const champs = stats.querySelectorAll('output');
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    let vibration = 0,
      son: ReturnType<typeof bourdon> | undefined;
    let dernierSignal = commande.current.impulsion;
    let raf = 0,
      dernierRetour = -Infinity,
      dernierTexte = -Infinity;
    let fin = 0,
      visible = true,
      pression = -1;
    const fixe = () => commande.current.pause || calme.matches;
    const dimensions = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      if (g) peindre(g, plasma, performance.now(), fixe());
    };
    const lire = (t: number) => {
      champs[0]!.textContent = String(plasma.hz);
      champs[1]!.textContent = plasma.agitation.toFixed(2).replace('.', ',');
      champs[2]!.textContent = String(Math.floor(plasma.pression * 100));
      const mode = plasma.masse < MAX_GRAINS ? 'Allégé · plus lent' : 'Simulation';
      const duree = plasma.dureeImage ? ' · ' + Math.round(plasma.dureeImage) + ' ms/image' : '';
      champs[3]!.textContent = (g ? mode : 'Sans tracé') + ' · ' + plasma.masse + ' particules' + duree;
      dernierTexte = t;
    };
    const arreter = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = fin = 0;
      son?.fermer();
      son = undefined;
      plasma.suspendre();
      lire(performance.now());
    };
    const avancer = (t: number) => {
      raf = 0;
      const c = commande.current;
      if (document.hidden || !visible) {
        arreter();
        return;
      }
      const courant = c.actif || plasma.pousse;
      if (courant) fin = t + 1700;
      if (!courant && t > fin) {
        if (g) peindre(g, plasma, t, true);
        arreter();
        return;
      }
      if (plasma.avancer(t, c.actif)) {
        const p = plasma.pression;
        if (g && (!fixe() || t - dernierTexte > 160)) peindre(g, plasma, t, fixe());
        if (t - dernierTexte > 160 || plasma.fusion) lire(t);
        if (t - dernierRetour > 80 || plasma.fusion) {
          dernierRetour = t;
          if (p !== pression) {
            pression = p;
            c.onPression(p);
          }
          son?.regler(p, courant && c.son && !fixe() ? plasma.agitation : 0);
          if (!fixe() && courant && plasma.choc > 0.3 && t > vibration) {
            try {
              navigator.vibrate?.(Math.round(6 + p * 19));
            } catch {
              /* facultatif */
            }
            vibration = t + 530 - p * 285;
          }
        }
        if (plasma.fusion && c.actif) {
          son?.fermer();
          son = undefined;
          c.onNaissance(plasma.masse);
          return;
        }
      }
      raf = requestAnimationFrame(avancer);
    };
    const reveil = () => {
      const c = commande.current;
      const nouvelle = c.impulsion > dernierSignal;
      dernierSignal = c.impulsion;
      if (plasma.fusion || document.hidden || !visible) return;
      if (nouvelle) plasma.relancer();
      if ((!c.son || fixe()) && son) {
        son.fermer();
        son = undefined;
      }
      if (!c.actif && !plasma.pousse) return;
      if (!son && c.son && !fixe() && typeof AudioContext !== 'undefined') {
        try {
          son = bourdon();
        } catch {
          /* rendu visuel seul */
        }
      }
      if (!raf) raf = requestAnimationFrame(avancer);
    };
    demarrer.current = reveil;
    const exposition = () => {
      if (document.hidden || !visible) arreter();
      else reveil();
    };
    const vue =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entree]) => {
            visible = !!entree?.isIntersecting;
            exposition();
          })
        : null;
    // En paysage le bouton peut rester visible alors que le ciel défile.
    vue?.observe(canvas.closest('dialog') ?? canvas);
    const taille = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(dimensions) : null;
    taille?.observe(canvas);
    dimensions();
    document.addEventListener('visibilitychange', exposition);
    calme.addEventListener('change', reveil);
    lire(performance.now());
    reveil();
    return () => {
      demarrer.current = () => {};
      vue?.disconnect();
      taille?.disconnect();
      document.removeEventListener('visibilitychange', exposition);
      calme.removeEventListener('change', reveil);
      arreter();
    };
  }, []);

  return (
    <>
      <canvas aria-hidden="true" ref={toile} className="nrx-plasma" />
      <div ref={compteurs} className="nrx-mesures" role="group" aria-label="Simulation de particules">
        <div title="Chocs entre particules pendant la dernière seconde">
          <span>Collisions</span>
          <strong>
            <output aria-live="off">0</output> Hz
          </strong>
        </div>
        <div title="Température simulée, énergie cinétique moyenne par particule en unités de simulation">
          <span>Énergie moy.</span>
          <strong>
            <output aria-live="off">0,00</output> u.
          </strong>
        </div>
        <div title="Impulsions normales cumulées par particule sous contrainte, rapportées au seuil">
          <span>Confinement</span>
          <strong>
            <output aria-live="off">0</output> %
          </strong>
        </div>
        <output aria-live="off" />
      </div>
    </>
  );
}
