import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Chateau3DProps, PorteId } from './chateau3d/types';

/**
 * Le château Nuit en suites d'images (BÊTA), en attendant la vraie 3D.
 * - Entrée : le dépliage (34 images, sur deux), joué une fois par session, passable d'un clic ou d'une touche.
 * - Exploration : on tourne autour au glisser ou aux flèches (72 vues, une tous les 5°).
 * - Les portes ne sont cliquables qu'en vue de face, là où elles sont calées sur l'image.
 * Rien ne se redessine au repos. Médias : `docs/BETA_MEDIAS.md` (orbite 4e62b50c, dépliage 89b601b9).
 */

const VUES = 72;
const IMAGES_DEPLIAGE = 34;
const CADENCE_MS = 1000 / 12; // « sur deux » : 12 images par seconde
const PIXELS_PAR_VUE = 8;
const CLE_SESSION = 'kami-beta-chateau-deplie';

const base = `${import.meta.env.BASE_URL}media/beta/chateau-nuit/`;
const nom = (i: number) => `${String(i).padStart(2, '0')}.webp`;
export const urlVue = (i: number) => `${base}orbite/${nom(i)}`;
export const urlDepliage = (i: number) => `${base}deplie/${nom(i)}`;

/** Centre des portes sur la vue de face (en % de l'image 16:9), relevé sur la vue 00. */
export const PORTES_FACE: Record<PorteId, { x: number; y: number }> = {
  vigie: { x: 43.2, y: 57.5 },
  observatoire: { x: 49.9, y: 57.5 },
  chambre: { x: 56.5, y: 57.5 },
  atelier: { x: 42.3, y: 74.4 },
  pont: { x: 50, y: 75.3 },
  mur: { x: 57.9, y: 74.3 },
};

/** Pas le plus court (en vues) de `de` vers `vers`, sur le cercle. */
export function pasVers(de: number, vers: number) {
  const d = ((vers - de) % VUES + VUES) % VUES;
  return d === 0 ? 0 : d <= VUES / 2 ? 1 : -1;
}

function charger(url: string) {
  return new Promise<HTMLImageElement>((ok, ko) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => ok(img);
    img.onerror = () => ko(new Error(url));
    img.src = url;
  });
}

/** Le navigateur sait-il dessiner sur un canvas 2D ? (sinon : château SVG) */
export function canvasDisponible() {
  try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; }
}

function dejaDeplie() {
  try { return sessionStorage.getItem(CLE_SESSION) === '1'; } catch { return false; }
}
function noterDeplie() {
  try { sessionStorage.setItem(CLE_SESSION, '1'); } catch { /* stockage indisponible : on rejouera, c'est tout */ }
}

export default function ChateauOrbite({ portes, pause, active, onActive, onOuvrir, onIndisponible }: Chateau3DProps) {
  const toile = useRef<HTMLCanvasElement>(null);
  const vues = useRef<(HTMLImageElement | undefined)[]>([]);
  const [vue, setVue] = useState(0);
  const [depliage, setDepliage] = useState<number | null>(null);
  const [pret, setPret] = useState(false);
  const passer = useRef(false);
  const glisse = useRef<{ x: number; depart: number } | null>(null);
  const aGlisse = useRef(false);

  const dessiner = useCallback((img: HTMLImageElement | undefined) => {
    const ctx = toile.current?.getContext('2d');
    if (ctx && img) ctx.drawImage(img, 0, 0, 960, 540);
  }, []);

  // Sans canvas 2D, rien à dessiner : on rend la main au château SVG avant la première peinture.
  const sansCanvas = useRef(!canvasDisponible());
  useLayoutEffect(() => { if (sansCanvas.current) onIndisponible(); }, [onIndisponible]);

  // Chargement : la vue de face d'abord (l'accueil est utile tout de suite), puis le dépliage, puis le reste du tour.
  useEffect(() => {
    let fini = false;
    if (sansCanvas.current) return;
    const jouerDepliage = !pause && !dejaDeplie();
    (async () => {
      try {
        const face = await charger(urlVue(0));
        if (fini) return;
        vues.current[0] = face;
        let images: HTMLImageElement[] = [];
        if (jouerDepliage) images = await Promise.all(Array.from({ length: IMAGES_DEPLIAGE }, (_, i) => charger(urlDepliage(i))));
        if (fini) return;
        setPret(true);
        if (images.length) {
          noterDeplie();
          await new Promise<void>(fin => {
            let i = 0;
            setDepliage(0);
            dessiner(images[0]);
            const t = setInterval(() => {
              if (fini || i >= IMAGES_DEPLIAGE - 1 || passer.current) { clearInterval(t); fin(); return; }
              i++; setDepliage(i); dessiner(images[i]);
            }, CADENCE_MS);
          });
          if (fini) return;
          setDepliage(null);
        }
        dessiner(vues.current[0]);
        for (let i = 1; i < VUES && !fini; i++) vues.current[i] = await charger(urlVue(i)).catch(() => undefined);
      } catch {
        if (!fini) onIndisponible();
      }
    })();
    return () => { fini = true; };
    // Une seule entrée par montage : la pause ne relance pas le dépliage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Une vue change : on la dessine (une image déjà chargée, sinon la plus proche qui l'est).
  useEffect(() => {
    if (!pret || depliage !== null) return;
    for (let d = 0; d < VUES / 2; d++) {
      const img = vues.current[(vue + d) % VUES] ?? vues.current[(vue - d + VUES) % VUES];
      if (img) { dessiner(img); return; }
    }
  }, [vue, pret, depliage, dessiner]);

  // Une porte est désignée (réglette, clavier) : le château revient de face, sur deux, pour la montrer.
  useEffect(() => {
    if (!active || pause || depliage !== null) return;
    const t = setInterval(() => {
      setVue(v => {
        const reste = Math.min(v, VUES - v);
        if (reste <= 2) { clearInterval(t); return 0; }
        return (v + pasVers(v, 0) * 2 + VUES) % VUES;
      });
    }, CADENCE_MS);
    return () => clearInterval(t);
  }, [active, pause, depliage]);

  const tourner = (pas: number) => setVue(v => ((v + pas) % VUES + VUES) % VUES);

  const appuyer = (e: PointerEvent<HTMLDivElement>) => {
    if (depliage !== null) { passer.current = true; return; }
    glisse.current = { x: e.clientX, depart: vue };
    aGlisse.current = false;
  };
  const bouger = (e: PointerEvent<HTMLDivElement>) => {
    const g = glisse.current;
    if (!g) return;
    const ecart = Math.round((g.x - e.clientX) / PIXELS_PAR_VUE);
    // On ne capture le pointeur qu'une fois le glisser commencé : un simple appui sur une porte reste un clic.
    if (ecart !== 0 && !aGlisse.current) {
      aGlisse.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setVue(((g.depart + ecart) % VUES + VUES) % VUES);
  };
  const lacher = () => {
    glisse.current = null;
    // Près de la face : on s'y pose, pour que les portes redeviennent cliquables.
    setVue(v => (v <= 2 || v >= VUES - 2 ? 0 : v));
  };
  const clavier = (e: KeyboardEvent<HTMLDivElement>) => {
    if (depliage !== null) { passer.current = true; return; }
    if (e.key === 'ArrowLeft') { tourner(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { tourner(1); e.preventDefault(); }
    else if (e.key === 'Home') { setVue(0); e.preventDefault(); }
  };

  const degres = vue * 5;
  const deFace = vue === 0 && depliage === null;

  return (
    <div className="co-chateau" data-pret={pret || undefined}>
      <div className="co-cadre" role="slider" tabIndex={0}
        aria-label="Château de papier : tourne autour avec les flèches ou en glissant"
        aria-valuemin={0} aria-valuemax={355} aria-valuenow={degres}
        aria-valuetext={depliage !== null ? 'Le château se déplie' : vue === 0 ? 'Vue de face, portes accessibles' : `Vue tournée de ${degres} degrés`}
        onPointerDown={appuyer} onPointerMove={bouger} onPointerUp={lacher} onPointerCancel={lacher}
        onKeyDown={clavier}>
        <canvas ref={toile} width={960} height={540} aria-hidden="true"/>
        {deFace && portes.map(p => {
          const pos = PORTES_FACE[p.id];
          return (
            <button key={p.id} type="button" tabIndex={-1} aria-hidden="true" data-porte={p.id}
              className={`co-porte${active === p.id ? ' est-active' : ''}`}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onPointerEnter={() => onActive(p.id)} onPointerLeave={() => onActive(null)}
              onClick={() => { if (!aGlisse.current) onOuvrir(p.id); }}>
              <span>{p.nom}</span>
            </button>
          );
        })}
      </div>
      {depliage !== null
        ? <p className="co-aide">Le château se déplie. Touche ou clique pour passer.</p>
        : <p className="co-aide">{vue === 0 ? 'Glisse pour tourner autour. De face, chaque porte s’ouvre d’un clic.' : 'Reviens de face pour ouvrir une porte, ou choisis-la dans la liste.'}</p>}
    </div>
  );
}
