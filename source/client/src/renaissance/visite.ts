import * as T from 'three';
import { batir } from './architecture';
import type { Monde, Seuil } from './dimensions';

export interface Visite {
  tourner: (direction: number) => void;
  eclairer: (id: Seuil | null) => void;
  deployer: (ouvert: boolean) => void;
  franchir: (id: Seuil) => void;
  passer: () => void;
  detruire: () => void;
}
const lisser = (v: number) => {
  const a = Math.max(0, Math.min(1, v));
  return a * a * (3 - 2 * a);
};
export async function installer(
  canvas: HTMLCanvasElement,
  monde: Monde,
  second: Monde | null,
  pause: () => boolean,
  survole: (id: Seuil | null) => void,
  depart: (id: Seuil) => void,
  arrivee: (id: Seuil) => void,
  perte: () => void,
  papier: boolean,
  signal: AbortSignal,
): Promise<Visite> {
  const modele = await batir(monde, second, papier, signal);
  signal.throwIfAborted();
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.026, 110);
  scene.add(modele.racine, modele.galerie);
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  const ctrl = new AbortController(),
    options = { signal: ctrl.signal };
  let finPassage = 0;
  let repere: Seuil | null = null;
  let separation = 0, cible = 0, defilement = 0;
  // La molette garde sa fonction de défilement. Le parallaxe suit la page
  // uniquement quand le château est encore dans le champ.
  const cadrer = () => {
    const suivant = Math.min(1, Math.max(0, window.scrollY / Math.max(1, canvas.clientHeight)));
    if (defilement === suivant) return;
    defilement = suivant;
    if (visible && !pause() && !reduit.matches && !vol) reveil();
  };
  let relief = 0, visee = 0;
  let debut = performance.now(),
    angle = 0,
    but = 0,
    vol: Seuil | null = null,
    t0 = 0,
    ancre = 0,
    raf = 0,
    dernier = 0,
    visible = true,
    mort = false;
  let resolution = 0,
    entree = true,
    doigt: number | null = null,
    base = 0,
    x = 0,
    y = 0;
  const attente = new T.Vector3(),
    regard = new T.Vector3();
  const dimensions = () => {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    camera.aspect = w / h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w > 950 ? 1.45 : 2));
    renderer.setSize(w, h, false);
    camera.updateProjectionMatrix();
    cadrer();
    resolution = 1;
    reveil();
  };
  const ray = new T.Raycaster(),
    pointeur = new T.Vector2();
  const trouver = (e: PointerEvent): Seuil | null => {
    const r = canvas.getBoundingClientRect();
    pointeur.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - (2 * (e.clientY - r.top)) / r.height);
    ray.setFromCamera(pointeur, camera);
    for (const intersection of ray.intersectObjects(modele.racine.children, true)) {
      if (intersection.object instanceof T.Sprite) continue;
      let m: T.Object3D | null = intersection.object;
      while (m && !m.userData.id) m = m.parent;
      if (m?.userData.id === 'pont' && Math.abs(intersection.point.x) > 1.3) continue;
      if (m?.userData.id) return m.userData.id as Seuil;
    }
    return null;
  };
  function rendu(t: number) {
    raf = 0;
    if (mort || document.hidden || (!visible && !vol)) return;
    const fixe = pause() || reduit.matches;
    const dt = Math.max(0, t - dernier);
    // Une entrée trop saccadée cède la place à la maquette entière dès l'image suivante.
    if (dernier && dt > 100 && entree) entree = false;
    if (fixe && vol) { passer(); return; }
    if (!resolution && dt < (vol || doigt !== null ? 14 : 32)) {
      reveil();
      return;
    }
    resolution = 0;
    dernier = t;
    const phase = fixe || !entree ? 1 : Math.max(0, t - debut) / 1150;
    if (phase >= 1 || vol) entree = false;
    const vise = vol ? 0 : cible;
    separation += (vise - separation) * (fixe ? 1 : 1 - Math.exp(-dt / (vol ? 72 : 195)));
    if (Math.abs(separation - vise) < .001) separation = vise;
    const ouverture = lisser(separation);
    for (const [k, g] of modele.pieces.entries()) {
      const op = entree ? lisser((phase - 0.067 * k) * 1.58) : 1;
      g.position.y = (1 - op) * (k % 2 ? 2.45 : -1.6);
      g.position.x = g.userData.x * (1 + 0.29 * (1 - op));
      g.rotation.y = (1 - op) * (k % 2 ? 1 : -1) * 0.92;
      g.scale.y = 0.035 + 0.965 * op;
      if (papier && k) {
        g.rotation.x = -(1 - op) * 1.49;
        g.rotation.y = 0;
        g.position.y = 0;
        g.scale.y = 1;
      }
      if (k) {
        g.position.x *= 1 + .43 * ouverture;
        g.position.y += (k === 3 ? 1.65 : k % 2 ? .72 : 0.12) * ouverture;
        g.position.z = g.userData.z + (k === 3 ? -1.7 : k % 2 ? .8 : 0) * ouverture;
        g.rotation.y -= g.userData.x * .093 * ouverture;
      }
    }
    angle += (but - angle) * (fixe || doigt !== null ? 1 : 1 - Math.exp(-dt / 115));
    const tr = vol ? Math.max(0, Math.min(1, (t - t0) / 2430)) : 0;
    const az = vol ? ancre * (1 - lisser(tr / 0.36)) : angle;
    relief += ((fixe ? 0 : visee) - relief) * (1 - Math.exp(-dt / 145));
    const plongee = fixe || vol || canvas.closest('[data-immersif=true]') ? 0 : lisser(defilement);
    const hauteur = (monde === 'bureau' ? 2.1 : 2.86) + ouverture * 1.02 - 1.95 * plongee;
    const distance = Math.max(22.7 + ouverture*2.7, (26.8 + ouverture*5.7) / camera.aspect) * (1 - .27*plongee);
    attente.set(Math.sin(az) * distance, hauteur + 3.33 + relief + 3.7*plongee, Math.cos(az) * distance);
    regard.set(0, hauteur, 0);
    camera.fov = 30;
    for (const [i, p] of modele.portes.entries()) {
      if (p.id === vol) {
        const u = lisser((tr - 0.045) / 0.605),
          pivot = lisser((tr - 0.28) / 0.24);
        const final = p.point.clone();
        final.z += 0.24;
        final.y += 0.04;
        // En format portrait la caméra de départ est plus éloignée.
        // On rejoint la même distance au seuil quelle que soit la largeur.
        const approche = 1 - ((1 - u) * 22.7) / (22.7 + (distance - 22.7) * u);
        attente.lerp(final, approche);
        const vise = p.point.clone();
        vise.z -= 0.61;
        regard.lerp(vise, lisser(tr / 0.45));
        camera.fov = 30 + 20 * u;
        p.battants.forEach((g, j) => {
          g.rotation.y = (j ? 1 : -1) * pivot * 1.52;
        });
        p.halo.material.opacity = 0.57 + pivot * 0.42;
        p.halo.scale.setScalar(1.3 + pivot * 2);
        if (tr > 0.625) {
          // Raccord dans le plein cadre du portail lumineux. Les deux espaces
          // utilisent la même caméra et la même couleur de destination.
          modele.racine.visible = false;
          modele.galerie.visible = true;
          if (modele.ton.map) modele.ton.color.set('#ffffff');
          else modele.ton.color.copy(p.lumiere.color);
          modele.fin.material.color.copy(p.lumiere.color);
          const course = (tr - 0.625) / 0.375;
          const z = 0.55 - course * 12.2;
          attente.set(Math.sin(course * Math.PI * 2) * 0.17, 1.04 + course * 0.43, z);
          regard.set(0, 1.6, z - 4);
          camera.fov = (camera.aspect < 0.82 ? 82 : 65) - 14 * course;
          modele.fin.material.opacity = modele.ton.map ? 0.13 : 0.9;
          modele.fin.scale.setScalar(5 + 10 * course ** 4);
        }
      } else {
        const accent = repere === p.id && !vol;
        p.halo.scale.setScalar(accent ? 2.7 : 1.25);
        p.halo.material.opacity = accent ? 0.94 : fixe ? 0.5 : 0.48 + 0.19 * Math.sin(t * 0.002 + i);
      }
    }
    camera.position.copy(attente);
    camera.lookAt(regard);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (vol && tr >= 1) {
      passer();
      return;
    }
    if (vol || entree || separation !== vise || Math.abs(angle - but) > 0.001 || (!fixe && Math.abs(visee-relief)>0.005)) reveil();
    // La dernière image reste à l’écran. Seules les étoiles CSS continuent de scintiller.
  }
  function reveil() {
    if (!mort && !raf) raf = requestAnimationFrame(rendu);
  }
  function passer() {
    if (!vol) return;
    clearTimeout(finPassage);
    const id = vol;
    vol = null;
    but = angle = ancre;
    modele.racine.visible = true;
    modele.galerie.visible = false;
    for (const p of modele.portes) {
      p.battants.forEach((g) => (g.rotation.y = 0));
      p.halo.scale.setScalar(1.25);
    }
    arrivee(id);
    reveil();
  }
  function franchir(id: Seuil) {
    if (vol) return;
    if (pause() || reduit.matches || mort) {
      arrivee(id);
      return;
    }
    if (id === 'pont') { arrivee(id); return; }
    ancre = Math.atan2(Math.sin(angle), Math.cos(angle));
    modele.apercevoir(id);
    vol = id;
    t0 = performance.now();
    // Certains navigateurs suspendent la boucle graphique durant une rotation.
    finPassage = window.setTimeout(passer, 2650);
    survole(null);
    depart(id);
    reveil();
  }
  const cadence = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    reveil();
  });
  const taille = new ResizeObserver(dimensions);
  taille.observe(canvas);
  cadence.observe(canvas);
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (vol || !e.isPrimary || e.button !== 0) return;
      doigt = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      base = angle;
      but = angle;
      canvas.setPointerCapture(e.pointerId);
      reveil();
    },
    options,
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (vol) return;
      if (doigt === e.pointerId) {
        if (Math.abs(e.clientX - x) > 5) but = base - ((e.clientX - x) * Math.PI * 1.7) / canvas.clientWidth;
        reveil();
      } else if (e.pointerType === 'mouse') {
        survole(trouver(e));
        visee = (0.5 - e.offsetY / canvas.clientHeight) * 1.65;
        reveil();
      }
    },
    options,
  );
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerId !== doigt) return;
      doigt = null;
      if (Math.hypot(e.clientX - x, e.clientY - y) < 9) {
        const id = trouver(e);
        if (id) franchir(id);
      }
      reveil();
    },
    options,
  );
  canvas.addEventListener(
    'pointercancel',
    () => {
      doigt = null;
    },
    options,
  );
  canvas.addEventListener('pointerleave', () => {
    visee = 0;
    survole(null);
    reveil();
  }, options);
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      if (vol) passer();
      detruire();
      perte();
    },
    options,
  );
  window.addEventListener('scroll', cadrer, { ...options, passive:true });
  document.addEventListener('visibilitychange', reveil, options);
  reduit.addEventListener('change', reveil, options);
  function detruire() {
    if (mort) return;
    mort = true;
    ctrl.abort();
    clearTimeout(finPassage);
    cancelAnimationFrame(raf);
    taille.disconnect();
    cadence.disconnect();
    modele.liberer();
    renderer.dispose();
  }
  dimensions();
  return {
    franchir,
    passer,
    deployer: ouvert => {
      cible = ouvert ? 1 : 0;
      reveil();
    },
    eclairer: id => {
      repere = id;
      reveil();
    },
    tourner: (d) => {
      if (!vol) {
        but = d ? but + (d * Math.PI) / 4 : Math.round(angle / (Math.PI * 2)) * Math.PI * 2;
        reveil();
      }
    },
    detruire,
  };
}
