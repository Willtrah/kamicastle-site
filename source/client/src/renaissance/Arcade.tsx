import {decerner} from './medailles';
import {createPortal} from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import './arcade.css';
type Mode = 'slalom' | 'eclipse';
const titres = { slalom: 'La course des comètes', eclipse: 'Éclipse express' };
export function Arcade({jeu}:{jeu?:Mode}) {
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [mode, set] = useState<Mode | null>(null),
    [fin, bilan] = useState(''),
    [score, points] = useState(0),
    [pause, figer] = useState(false);
  const start = (m: Mode | null) => {
    points(0);
    bilan('');
    figer(false);
    set(m);
  };
  const gele = useRef(false);
  useEffect(() => {
    gele.current = pause;
  }, [pause]);
  useEffect(() => {
    if (!mode || fin) return;
    const c = canvas.current!,
      ctx = c.getContext('2d')!,
      tau = 2 * Math.PI;
    let frame = 0,
      t = 0,
      last = 0,
      x = 0,
      y = 0,
      cible = 0,
      axis = 0,
      n = 0,
      combo = 0,
      cap = 0,
      prochain = 0,
      cibleAngle = 0,
      angle = 0;
    const portes: { x: number; z: number; rouge: boolean }[] = [],
      particules: { x: number; y: number; vx: number; vy: number; vie: number }[] = [];
    const etoiles = Array.from({ length: 160 }, () => [Math.random() * tau, Math.random()] as const);
    const mobile = () => document.hidden && figer(true);
    const rayon = (x: number, y: number, r: number, couleur: string) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.fillStyle = couleur;
      ctx.fill();
    };
    function feu(px: number, py: number) {
      for (let i = 0; i < 18; i++)
        particules.push({ x: px, y: py, vx: Math.cos(i * 2.4) * 120, vy: Math.sin(i * 2.4) * 120, vie: 0.5 });
    }
    function gagner(ok: boolean, px: number, py: number) {
      combo = ok ? combo + 1 : 0;
      n = Math.max(0, n + (ok ? 10 + Math.min(5, combo - 1) : -5));
      points(n);
      if(n>=60)decerner(mode!);
      cap = ok ? 0.18 : -0.18;
      if (ok) feu(px, py);
    }
    function frapper() {
      if (gele.current || mode !== 'eclipse') return;
      const reussi = Math.abs(Math.atan2(Math.sin(angle - cibleAngle), Math.cos(angle - cibleAngle))) < 0.34;
      gagner(reussi, Math.cos(angle) * 126, Math.sin(angle) * 126);
      cibleAngle = angle + 1.4 + Math.random() * 3.5;
    }
    function viser(e: PointerEvent) {
      if (mode === 'slalom') {
        const rect = c.getBoundingClientRect();
        cible = Math.max(-142, Math.min(142, 360 * ((e.clientX - rect.left) / rect.width - 0.5)));
      }
    }
    function clic(e: PointerEvent) {
      c.setPointerCapture(e.pointerId);
      viser(e);
      frapper();
    }
    function touche(e: KeyboardEvent) {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        axis = e.code === 'ArrowLeft' ? -1 : 1;
        e.preventDefault();
      }
      if (e.code === 'Space' && document.activeElement === c) {
        e.preventDefault();
        if (!e.repeat) frapper();
      }
    }
    function lever() {
      axis = 0;
    }
    function boucle(now: number) {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (!gele.current) {
        t += dt;
        if (t >= 30) {
          let meilleur = n;
          try {
            const k = 'arcade-' + mode;
            meilleur = Math.max(n, Number(localStorage.getItem(k)) || 0);
            localStorage.setItem(k, String(meilleur));
          } catch {}
          bilan(n + ' points · Record ' + meilleur + (meilleur>=60?' · Médaille au profil':''));
          return;
        }
        const w = c.clientWidth,
          h = c.clientHeight,
          dpr = Math.min(devicePixelRatio, 2);
        if (w && h) {
          if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
            c.width = Math.round(w * dpr);
            c.height = Math.round(h * dpr);
          }
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, c.width, c.height);
          ctx.translate(c.width / 2, c.height / 2);
          const scale = Math.min(w / 360, h / 365) * dpr;
          ctx.scale(scale, scale);
          for (const [a, s] of etoiles) {
            const z = (s + t * 0.29) % 1,
              r = z * z * 410;
            ctx.fillStyle = '#beeeff';
            ctx.globalAlpha = z;
            ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 1 + z, 1 + z * 2);
          }
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#b399ff55';
          ctx.lineWidth = 1;
          for (let j = 0; j < 7; j++) {
            const r = ((j / 7 + t * 0.18) % 1) ** 2 * 380 + 4;
            ctx.beginPath();
            ctx.ellipse(0, 0, r, r * 0.79, t * 0.25, 0, tau);
            ctx.stroke();
          }
          if (mode === 'slalom') {
            if (axis) cible = Math.min(142, Math.max(-142, cible + axis * dt * 290));
            x += (cible - x) * (1 - Math.exp(-dt * 12));
            y = 126;
            if (t > prochain) {
              prochain = t + 1.12 - 0.015 * t;
              portes.push({ x: Math.random() * 260 - 130, z: 0, rouge: Math.random() < 0.28 });
            }
            for (const o of portes) {
              o.z += dt * (0.46 + 0.009 * t);
              const z = o.z * o.z,
                px = o.x * z,
                py = -93 + 219 * z,
                r = 3 + 18 * z;
              const col = o.rouge ? '#ff536a' : '#ffe094';
              ctx.shadowColor = col;
              ctx.shadowBlur = 14;
              ctx.strokeStyle = col;
              ctx.lineWidth = 4;
              if (o.rouge) {
                rayon(px, py, r, col);
                ctx.fillStyle = '#240825';
                ctx.font = 'bold 20px sans-serif';
                ctx.fillText('×', px - 6, py + 6);
              } else {
                ctx.beginPath();
                ctx.arc(px, py, r, 0, tau);
                ctx.stroke();
              }
              ctx.shadowBlur = 0;
              if (o.z >= 1) {
                const touche = Math.abs(px - x) < 39;
                if (touche || !o.rouge) gagner(touche && !o.rouge, x, y);
              }
            }
            while (portes.length && portes[0]!.z >= 1) portes.shift();
          } else {
            angle += dt * (1.9 + t * 0.059);
            x = y = 0;
            ctx.strokeStyle = '#fff4';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 126, 0, tau);
            ctx.stroke();
            ctx.strokeStyle = '#ffce79';
            ctx.lineWidth = 18;
            ctx.beginPath();
            ctx.arc(0, 0, 126, cibleAngle - 0.34, cibleAngle + 0.34);
            ctx.stroke();
            for (let i = 12; i >= 0; i--)
              rayon(
                126 * Math.cos(angle - i * 0.035),
                126 * Math.sin(angle - i * 0.035),
                10 - i * 0.65,
                '#71faff',
              );
          }
          const r = mode === 'slalom' ? 22 : 53,
            gradient = ctx.createRadialGradient(x - r * 0.35, y - r * 0.6, 1, x, y, r);
          gradient.addColorStop(0, '#fff');
          gradient.addColorStop(0.4, '#5960a9');
          gradient.addColorStop(0.8, '#2d225f');
          gradient.addColorStop(1, '#58eeff');
          ctx.beginPath();
          ctx.arc(x, y, r, 0, tau);
          ctx.fillStyle = gradient;
          ctx.fill();
          ctx.strokeStyle = cap < 0 ? '#ff4659' : cap > 0 ? '#76ffce' : '#ffce87';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(x, y, r * 1.48, r * 0.28, -0.35, 0, Math.PI);
          ctx.stroke();
          for (const dx of [-0.35, 0.35]) {
            rayon(x + r * dx, y - r * 0.1, r * 0.14, '#fff8cd');
            rayon(x + r * dx, y - r * 0.1, r * 0.06, '#21152f');
          }
          ctx.fillStyle = '#ffd777';
          ctx.font = 'bold ' + r * 0.7 + 'px serif';
          ctx.fillText('♛', x - r * 0.36, y - r * 0.82);
          cap = Math.sign(cap) * Math.max(0, Math.abs(cap) - dt);
          for (const p of particules) {
            p.vie -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            rayon(p.x, p.y, Math.max(p.vie * 6, 0), '#ffd587');
          }
          while (particules.length && particules[0]!.vie < 0) particules.shift();
          ctx.font = 'bold 15px sans-serif';
          ctx.fillStyle = 'white';
          ctx.fillText(Math.ceil(30 - t) + ' s', -169, -154);
          ctx.fillText('× ' + combo, 127, -154);
        }
      }
      frame = requestAnimationFrame(boucle);
    }
    c.focus();
    c.addEventListener('pointermove', viser);
    c.addEventListener('pointerdown', clic);
    document.addEventListener('keydown', touche);
    document.addEventListener('keyup', lever);
    document.addEventListener('visibilitychange', mobile);
    frame = requestAnimationFrame(boucle);
    return () => {
      cancelAnimationFrame(frame);
      c.removeEventListener('pointermove', viser);
      c.removeEventListener('pointerdown', clic);
      document.removeEventListener('keydown', touche);
      document.removeEventListener('keyup', lever);
      document.removeEventListener('visibilitychange', mobile);
    };
  }, [mode, fin]);
  return (
    <>
      <button type="button" className="porte-arcade" onClick={() => {if(jeu)start(jeu); dialog.current?.showModal();}}>
        {jeu?(jeu==='slalom'?'Kami · Comètes':'Dark · Éclipse'):'✦ Jouer avec Dark'}
      </button>
      {createPortal(<dialog
        ref={dialog}
        className="arcade-astrale"
        aria-label={jeu?titres[jeu]:"Arcade de Dark Kami"}
        onClose={() => start(null)}
      >
        <header>
          <strong>{mode ? titres[mode] : 'Arcade de Dark Kami'}</strong>
          <button onClick={() => dialog.current?.close()}>Fermer</button>
        </header>
        {!mode ? (
          <div className="arcade-choix">
            <h2>Tu tiens 30 secondes ?</h2>
            <button onClick={() => start('slalom')}>
              ☄ La course des comètes<small>Attrape les anneaux. Évite les météores rouges.</small>
            </button>
            <button onClick={() => start('eclipse')}>
              ◐ Éclipse express<small>Un seul geste pour aligner les astres.</small>
            </button>
          </div>
        ) : fin ? (
          <div className="arcade-choix">
            <h2>{fin}</h2>
            <button onClick={() => start(mode)}>Rejouer</button>
            <button onClick={() => start(null)}>Autre jeu</button>
          </div>
        ) : (
          <>
            <canvas ref={canvas} tabIndex={0} aria-label={titres[mode]} />
            <p>
              {mode === 'slalom'
                ? 'Glisse ou utilise ← → pour traverser les anneaux dorés.'
                : 'Touche le ciel ou appuie sur Espace quand la comète passe dans l’arc doré.'}
            </p>
            <footer>
              <strong>{score} pts</strong>
              <button
                onClick={() => {
                  figer(!pause);
                  canvas.current?.focus();
                }}
              >
                {pause ? 'Reprendre' : 'Pause'}
              </button>
              <button onClick={() => start(null)}>Jeux</button>
            </footer>
          </>
        )}
      </dialog>,document.body)}
    </>
  );
}
