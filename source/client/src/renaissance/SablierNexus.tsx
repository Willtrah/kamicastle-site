import { useEffect, useRef, useState, useCallback } from 'react';
import './sablier-nexus.css';

interface SablierNexusProps {
  initialMinutes?: number;
  onFinish?: () => void;
  className?: string;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
  char: string;
  color: string;
}

export function SablierNexus({ initialMinutes = 25, onFinish, className = '' }: SablierNexusProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [dureeMinutes, setDureeMinutes] = useState(initialMinutes);
  const [secondesRestantes, setSecondesRestantes] = useState(initialMinutes * 60);
  const [actif, setActif] = useState(false);
  const [angleY, setAngleY] = useState(0.35);

  const dragRef = useRef({ dragging: false, lastX: 0 });

  // Calcul du ratio d'écoulement (0.0 = plein en haut, 1.0 = tout en bas)
  const totalSecondes = dureeMinutes * 60;
  const progression = Math.min(1, Math.max(0, 1 - (secondesRestantes / totalSecondes)));

  // Gestion du timer
  useEffect(() => {
    if (!actif) return;

    const interval = window.setInterval(() => {
      setSecondesRestantes((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setActif(false);
          onFinish?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [actif, onFinish]);

  // Rotation douce automatique si actif et pas en glissement manuel
  useEffect(() => {
    let animId: number;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const tour = () => {
      if (!dragRef.current.dragging && !reducedMotion) {
        setAngleY((a) => (a + 0.005) % (Math.PI * 2));
      }
      animId = requestAnimationFrame(tour);
    };

    animId = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Rendu ASCII 3D sur le canvas
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const W = cv.width;
    const H = cv.height;

    ctx.fillStyle = '#0a0810';
    ctx.fillRect(0, 0, W, H);

    // Grille ASCII (taille de police 11px)
    const charWidth = 7.5;
    const charHeight = 11;
    const cols = Math.floor(W / charWidth);
    const rows = Math.floor(H / charHeight);

    // Buffer de profondeur (Z-buffer) et buffer de caractères
    const zBuffer: number[] = new Array(cols * rows).fill(-Infinity);
    const charBuffer: { char: string; color: string }[] = new Array(cols * rows);

    // Générer les points 3D du sablier
    const points: Point3D[] = [];

    // 1. Socle (bas y = -12) et Couvercle (haut y = 12)
    for (const [y, color] of [[-12, '#8f9cae'], [12, '#ffe9a8']] as const) {
      for (let a = 0; a < 360; a += 12) {
        const rad = (a * Math.PI) / 180;
        const r = 9.8;
        points.push({
          x: r * Math.cos(rad),
          y,
          z: r * Math.sin(rad),
          char: '=',
          color,
        });
        // Disque intérieur
        points.push({
          x: (r * 0.5) * Math.cos(rad),
          y,
          z: (r * 0.5) * Math.sin(rad),
          char: '#',
          color: '#5b5568',
        });
      }
    }

    // 2. Colonnes latérales (3 piliers à 120°)
    for (const deg of [0, 120, 240]) {
      const rad = (deg * Math.PI) / 180;
      const cx = 9.2 * Math.cos(rad);
      const cz = 9.2 * Math.sin(rad);
      for (let y = -11; y <= 11; y += 1.2) {
        points.push({ x: cx, y, z: cz, char: '|', color: '#a66cd7' });
      }
    }

    // 3. Ampoule en verre (courbe de Bézier / diabolo)
    for (let y = -11.5; y <= 11.5; y += 0.75) {
      const ny = y / 10.0;
      const r = 1.35 + 6.2 * (ny * ny);
      for (let a = 0; a < 360; a += 18) {
        const rad = (a * Math.PI) / 180;
        const z = r * Math.sin(rad);
        const char = Math.abs(z) < 2.5 ? '.' : (z > 0 ? ':' : '`');
        points.push({
          x: r * Math.cos(rad),
          y,
          z,
          char,
          color: 'rgba(155, 218, 250, 0.45)',
        });
      }
    }

    // 4. Sable du haut (diminue selon progression)
    const topSandH = 10.5 - progression * 9.5;
    for (let y = 1.2; y <= topSandH; y += 0.7) {
      const ny = y / 10.0;
      const rMax = (1.3 + 6.0 * (ny * ny)) * 0.82;
      for (let a = 0; a < 360; a += 25) {
        const rad = (a * Math.PI) / 180;
        for (const dr of [0.35, 0.7, 0.95]) {
          points.push({
            x: rMax * dr * Math.cos(rad),
            y,
            z: rMax * dr * Math.sin(rad),
            char: '*',
            color: '#f6c365',
          });
        }
      }
    }

    // 5. Filet qui coule au centre si actif
    if (actif && progression < 1) {
      for (let y = -10.5; y <= 1.5; y += 0.8) {
        // Légère oscillation
        const ox = Math.sin(Date.now() * 0.008 + y) * 0.15;
        points.push({ x: ox, y, z: 0, char: 'v', color: '#ffe9a8' });
      }
    }

    // 6. Sable du bas (s'accumule selon progression)
    const bottomSandH = -11.0 + progression * 9.2;
    for (let y = -11.0; y <= bottomSandH; y += 0.7) {
      const ny = y / 10.0;
      const rMax = (1.3 + 6.0 * (ny * ny)) * 0.82;
      for (let a = 0; a < 360; a += 25) {
        const rad = (a * Math.PI) / 180;
        for (const dr of [0.35, 0.7, 0.95]) {
          points.push({
            x: rMax * dr * Math.cos(rad),
            y,
            z: rMax * dr * Math.sin(rad),
            char: '*',
            color: '#f6c365',
          });
        }
      }
    }

    // Projection 3D vers le buffer ASCII
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);
    const dist = 28;
    const fov = 22;

    for (const p of points) {
      // Rotation Y
      const rx = p.x * cosY + p.z * sinY;
      const rz = -p.x * sinY + p.z * cosY;
      const ry = p.y;

      const pz = rz + dist;
      if (pz <= 1) continue;

      // Projection perspective
      const screenX = (cols / 2) + Math.floor((rx * fov) / pz * 1.7);
      const screenY = (rows / 2) - Math.floor((ry * fov) / pz);

      if (screenX >= 0 && screenX < cols && screenY >= 0 && screenY < rows) {
        const idx = screenY * cols + screenX;
        // Inversion Z : plus rz est grand (proche), plus il passe devant
        if (rz > (zBuffer[idx] ?? -Infinity)) {
          zBuffer[idx] = rz;
          charBuffer[idx] = { char: p.char, color: p.color };
        }
      }
    }

    // Dessin du buffer de caractères sur le canvas
    ctx.font = '11px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.textBaseline = 'top';

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const item = charBuffer[r * cols + c];
        if (item) {
          ctx.fillStyle = item.color;
          ctx.fillText(item.char, c * charWidth, r * charHeight);
        }
      }
    }
  }, [angleY, progression, actif]);

  // Redimensionnement du canvas haute résolution
  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current;
      const cv = canvasRef.current;
      if (!container || !cv) return;
      cv.width = container.clientWidth || 560;
      cv.height = container.clientHeight || 300;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Événements glisser pour tourner
  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { dragging: true, lastX: e.clientX };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    setAngleY((a) => a + dx * 0.015);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    dragRef.current.dragging = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const minutes = Math.floor(secondesRestantes / 60);
  const secondes = secondesRestantes % 60;
  const tempsAffiche = `${String(minutes).padStart(2, '0')}:${String(secondes).padStart(2, '0')}`;

  const reglerPreset = (m: number) => {
    setDureeMinutes(m);
    setSecondesRestantes(m * 60);
    setActif(false);
  };

  const reinitialiser = () => {
    setSecondesRestantes(dureeMinutes * 60);
    setActif(false);
  };

  return (
    <section className={`sablier-nexus-cadre ${className}`} aria-labelledby="sablier-titre">
      <div className="sablier-nexus-titre" id="sablier-titre">
        <span>Sablier de Séance</span>
        <span className="nexus-badge">Nexus 3D ASCII</span>
      </div>

      <div
        ref={containerRef}
        className="sablier-canvas-container"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        title="Faites glisser pour tourner le sablier en 3D"
        role="img"
        aria-label={`Sablier ASCII Nexus, temps restant : ${tempsAffiche}`}
      >
        <canvas ref={canvasRef} />
      </div>

      <p className="sablier-note-geste">Faites glisser pour observer les caractères en 3D • Suivi du temps réel</p>

      <div className="sablier-infos-seance">
        <div className="sablier-temps-restant" aria-live="polite">
          {tempsAffiche}
        </div>

        <div className="sablier-presets" role="group" aria-label="Durée de séance">
          {[15, 25, 45].map((m) => (
            <button
              key={m}
              type="button"
              className={`sablier-preset-btn ${dureeMinutes === m ? 'actif' : ''}`}
              onClick={() => reglerPreset(m)}
            >
              {m} min
            </button>
          ))}
        </div>

        <div className="sablier-commandes">
          <button
            type="button"
            className={`sablier-btn ${actif ? '' : 'principal'}`}
            onClick={() => setActif(!actif)}
          >
            {actif ? 'Pause' : 'Démarrer séance'}
          </button>
          <button
            type="button"
            className="sablier-btn"
            onClick={reinitialiser}
            aria-label="Réinitialiser le sablier"
          >
            ↺
          </button>
        </div>
      </div>
    </section>
  );
}

export default SablierNexus;
