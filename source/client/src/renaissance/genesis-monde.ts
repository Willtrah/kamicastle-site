import * as T from 'three';
import { joannaGenesis } from './genesis-joanna';
import { cercle, forme, groupe, liberer, plat } from './genesis-formes';
import { construireDecor, lieux, salle } from './genesis-decor';
import { animerPlanetes, planetesGenesis, type PlaneteGenesis } from './genesis-planetes';

const limiter = T.MathUtils.clamp;
const angleVers = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const commandes = [
  'KeyW',
  'KeyZ',
  'KeyS',
  'KeyA',
  'KeyQ',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
];

export function mondeGenesis(
  canvas: HTMLCanvasElement,
  etiquettes: HTMLElement[],
  manche: HTMLElement,
  ouverture: (i: number) => void,
  proche: (i: number) => void,
  erreur: () => void,
  rencontre: (planete: PlaneteGenesis) => void = () => {},
) {
  const sobre = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(pointer:coarse)').matches;
  const moteur = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', alpha: false });
  const monde = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.045, 160);
  const cour = construireDecor(monde),
    decor = salle(monde, cour.lumiere);
  const joueur = joannaGenesis(monde),
    perso = joueur.node;
  const astres = planetesGenesis(cour.ensemble);
  perso.position.set(0, 0, 5.63);
  try {
    const gardee = JSON.parse(sessionStorage.getItem('genesis-position') ?? 'null') as
      | { x: number; z: number }
      | null;
    if (gardee && Number.isFinite(gardee.x) && Number.isFinite(gardee.z))
      perso.position.set(Math.max(-9.5, Math.min(9.5, gardee.x)), 0, Math.max(-9.5, Math.min(9.5, gardee.z)));
  } catch { /* position par défaut */ }
  perso.rotation.y = Math.PI;
  const ombre = forme(
    monde,
    new T.CircleGeometry(0.554, 32),
    new T.MeshBasicMaterial({ color: 0x001228, transparent: true, opacity: 0.39, depthWrite: false }),
    0,
    0.051,
    0,
  );
  ombre.rotation.x = -Math.PI * 0.5;
  ombre.scale.y = 0.74;
  const repere = groupe(monde);
  cercle(repere, plat(0xbaffeb), 0, 0.074, 0, 0.39, 0.032);
  cercle(repere, plat(0xffdb8a), 0, 0.075, 0, 0.484, 0.011);
  repere.visible = false;
  const sole = new T.Plane(new T.Vector3(0, 1, 0), 0),
    rayon = new T.Raycaster();
  const clavier = new Set<string>(),
    direction = new T.Vector2(),
    stick = new T.Vector2(),
    point = new T.Vector3(),
    suivi = perso.position.clone();
  const doigts = new Map<number, T.Vector2>();
  let yaw = 0,
    tilt = 0.142,
    distance = 6.45,
    cible: T.Vector3 | null = null,
    lieu = -1,
    interieur = -1,
    voisin = -1;
  let glisse = false,
    departX = 0,
    departY = 0,
    debutPinch = 0,
    baseDistance = 0,
    interaction = false;
  let temps = 0,
    dernier = 0,
    image = 0,
    actif = true,
    portrait = false;
  const ajuster = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    moteur.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.4 : 1.75));
    moteur.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = camera.aspect < 0.86;
    camera.fov = portrait ? 68 : 60;
    camera.updateProjectionMatrix();
  };
  const dimension = new ResizeObserver(ajuster);
  dimension.observe(canvas);
  ajuster();

  function vider() {
    stick.set(0, 0);
    clavier.clear();
    doigts.clear();
    manche.style.transform = '';
  }
  function rentrer(i: number) {
    interieur = i;
    cour.ensemble.visible = i === -1;
    decor.salle.visible = i !== -1;
    perso.visible = ombre.visible = i === -1;
    cible = null;
    lieu = -1;
    vider();
    repere.visible = false;
    if (i === -1) {
      suivi.copy(perso.position);
      canvas.focus({ preventScroll: true });
    }
    etiquettes.forEach((el) => {
      el.hidden = true;
    });
  }
  function entrer(i: number) {
    rentrer(i);
    ouverture(i);
  }
  // Au retour du chat, Joanna réapparaît près de la planète : ne pas rouvrir
  // le chat tant qu’elle ne s’en est pas éloignée.
  let astreArme: PlaneteGenesis | null =
    astres.find((a) => Math.hypot(a.x - perso.position.x, a.z - perso.position.z) < 1.55)?.id ?? null;
  function rencontrer(id: PlaneteGenesis) {
    try {
      sessionStorage.setItem(
        'genesis-position',
        JSON.stringify({ x: perso.position.x, z: perso.position.z }),
      );
      sessionStorage.setItem('genesis-retour', '1');
    } catch { /* retour château par défaut */ }
    vider();
    rencontre(id);
  }
  function rendreVisite(i: number) {
    const cibleLieu = lieux[i];
    if (!cibleLieu) return;
    canvas.focus({ preventScroll: true });
    interaction = true;
    lieu = i;
    cible = new T.Vector3(cibleLieu.x, 0, cibleLieu.z);
    repere.position.copy(cible);
    if (sobre || perso.position.distanceTo(cible) < 0.8) {
      perso.position.copy(cible);
      yaw = -cibleLieu.a;
      entrer(i);
    }
  }
  function auSol(x: number, y: number) {
    const r = canvas.getBoundingClientRect();
    rayon.setFromCamera(
      new T.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2),
      camera,
    );
    const toucheAstre = rayon.intersectObjects(astres.map((a) => a.node), true)[0];
    const idAstre = toucheAstre?.object.userData.planeteGenesis as PlaneteGenesis | undefined;
    if (idAstre) {
      rencontrer(idAstre);
      return;
    }
    // Les murs et la porte sont aussi des zones de visite.
    const touche = rayon
      .intersectObjects(cour.sites, true)
      .find((h) => h.object instanceof T.Mesh && h.point.y > 0.24);
    if (touche) {
      const i = cour.sites.findIndex((s) => s.visible && !!s.getObjectById(touche.object.id));
      if (i >= 0) {
        rendreVisite(i);
        return;
      }
    }
    if (!rayon.ray.intersectPlane(sole, point)) return;
    cible = point.clone().clampLength(0, 10.19);
    lieu = -1;
    repere.position.copy(cible);
  }
  const changerZoom = (v: number) => {
    distance = limiter(v, 2.52, 10.75);
  };
  const zoom = (e: WheelEvent) => {
    if (interieur !== -1 || e.ctrlKey) return;
    e.preventDefault();
    changerZoom(distance + e.deltaY * 0.005);
  };
  function appuyer(e: PointerEvent) {
    if (interieur !== -1 || e.button !== 0) return;
    canvas.focus({ preventScroll: true });
    interaction = true;
    canvas.setPointerCapture(e.pointerId);
    doigts.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
    glisse = doigts.size > 1;
    departX = e.clientX;
    departY = e.clientY;
    if (doigts.size === 2) {
      const [a, b] = Array.from(doigts.values());
      debutPinch = a!.distanceTo(b!);
      baseDistance = distance;
    }
  }
  function glisser(e: PointerEvent) {
    const d = doigts.get(e.pointerId);
    if (!d) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    d.set(e.clientX, e.clientY);
    if (doigts.size > 1) {
      const [a, b] = Array.from(doigts.values());
      changerZoom((baseDistance * debutPinch) / Math.max(1, a!.distanceTo(b!)));
      return;
    }
    if (Math.hypot(e.clientX - departX, e.clientY - departY) > 5) glisse = true;
    if (glisse) {
      yaw -= dx * 0.006;
      tilt = limiter(tilt + dy * 0.004, 0.04, 1.176);
    }
  }
  function relacher(e: PointerEvent) {
    if (!doigts.has(e.pointerId)) return;
    doigts.delete(e.pointerId);
    if (!glisse && e.type === 'pointerup' && interieur === -1) auSol(e.clientX, e.clientY);
  }
  function touche(e: KeyboardEvent) {
    if (interieur !== -1 || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement)
      return;
    if (e.code === 'KeyE' && voisin !== -1 && !e.repeat) {
      entrer(voisin);
      return;
    }
    if (!commandes.includes(e.code)) return;
    e.preventDefault();
    interaction = true;
    if (e.type === 'keydown') clavier.add(e.code);
    else clavier.delete(e.code);
  }
  const base = manche.parentElement!;
  function tactile(e: PointerEvent) {
    if (e.type === 'pointerdown') {
      base.setPointerCapture(e.pointerId);
      interaction = true;
    }
    if (!base.hasPointerCapture(e.pointerId)) return;
    const r = base.getBoundingClientRect();
    stick
      .set(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
      .divideScalar(0.35 * r.width)
      .clampLength(0, 1);
    manche.style.transform = 'translate(' + stick.x * 28 + 'px,' + stick.y * 28 + 'px)';
  }
  function arret() {
    stick.set(0, 0);
    manche.style.transform = '';
  }
  const perdu = (e: Event) => {
    e.preventDefault();
    actif = false;
    erreur();
  };
  const controle = new AbortController(),
    options = { signal: controle.signal };
  window.addEventListener('keydown', touche, options);
  window.addEventListener('keyup', touche, options);
  window.addEventListener('blur', vider, options);
  canvas.addEventListener('wheel', zoom, { ...options, passive: false });
  canvas.addEventListener('pointerdown', appuyer, options);
  canvas.addEventListener('pointermove', glisser, options);
  canvas.addEventListener('pointerup', relacher, options);
  canvas.addEventListener('pointercancel', relacher, options);
  canvas.addEventListener('lostpointercapture', relacher, options);
  canvas.addEventListener('webglcontextlost', perdu, options);
  base.addEventListener('pointerdown', tactile, options);
  base.addEventListener('pointermove', tactile, options);
  base.addEventListener('lostpointercapture', arret, options);
  const toucheParmi = (...cle: string[]) => Number(cle.some((c) => clavier.has(c)));
  function avancer(dt: number) {
    direction
      .set(
        toucheParmi('KeyD', 'ArrowRight') - toucheParmi('KeyQ', 'KeyA', 'ArrowLeft'),
        toucheParmi('KeyS', 'ArrowDown') - toucheParmi('KeyZ', 'KeyW', 'ArrowUp'),
      )
      .add(stick);
    let vitesse = 0;
    if (direction.length() > 0.12) {
      cible = null;
      lieu = -1;
      vitesse = stick.length() > 0.8 || toucheParmi('ShiftLeft', 'ShiftRight') ? 5.5 : 2.5;
      direction.rotateAround(new T.Vector2(), -yaw);
    } else if (cible) {
      direction.set(cible.x - perso.position.x, cible.z - perso.position.z);
      if (direction.length() < 0.075) {
        perso.position.copy(cible);
        cible = null;
        if (lieu !== -1) {
          yaw = -lieux[lieu]!.a;
          entrer(lieu);
          return;
        }
      } else vitesse = Math.min(direction.length() / dt, direction.length() > 1.4 ? 5.5 : 2.5);
    }
    if (vitesse > 0) {
      direction.normalize();
      perso.rotation.y +=
        angleVers(perso.rotation.y, Math.atan2(direction.x, direction.y)) * (1 - Math.exp(-dt * 13));
      perso.position.x += direction.x * vitesse * dt;
      perso.position.z += direction.y * vitesse * dt;
      perso.position.clampLength(0, 10.19);
    }
    const i = lieux.findIndex((l) => Math.hypot(l.x - perso.position.x, l.z - perso.position.z) < 1.86);
    if (i !== voisin) {
      voisin = i;
      proche(i);
    }
    const astreProche = astres.find(
      (a) => Math.hypot(a.x - perso.position.x, a.z - perso.position.z) < 1.55,
    );
    if (astreProche && astreArme !== astreProche.id) {
      astreArme = astreProche.id;
      rencontrer(astreProche.id);
      return;
    }
    if (!astreProche) astreArme = null;
    repere.visible = !!cible;
    repere.scale.setScalar(1 + Math.sin(temps * 6) * 0.11);
    ombre.position.x = perso.position.x;
    ombre.position.z = perso.position.z;
    joueur.animer(dt, temps, vitesse);
  }
  function cadrer(dt: number) {
    suivi.lerp(perso.position, sobre ? 1 : 1 - Math.exp(-dt * 12));
    camera.position.set(
      suivi.x + Math.sin(yaw) * Math.cos(tilt) * distance,
      1.14 + distance * Math.sin(tilt),
      suivi.z + Math.cos(yaw) * Math.cos(tilt) * distance,
    );
    camera.lookAt(suivi.x, 1.12 + distance * 0.024, suivi.z);
    camera.updateMatrixWorld();
    lieux.forEach((l, i) => {
      const site = cour.sites[i]!,
        el = etiquettes[i]!;
      site.visible = site.position.distanceTo(camera.position) > 5.27 || camera.position.y > 10;
      point.set(l.x * 1.14, 4.52, l.z * 1.14).project(camera);
      const hors =
        !site.visible ||
        point.z > 1 ||
        point.z < 0 ||
        Math.abs(point.x) > 0.978 ||
        point.y > 0.71 ||
        point.y < -0.6;
      el.hidden = hors;
      if (!hors) {
        el.style.left =
          limiter((point.x * 0.5 + 0.5) * canvas.clientWidth, 69, canvas.clientWidth - 69) + 'px';
        el.style.top = (0.5 - 0.5 * point.y) * canvas.clientHeight + 'px';
      }
    });
  }
  function frame(instant: number) {
    if (!actif) return;
    image = requestAnimationFrame(frame);
    if (document.hidden || ((mobile || sobre) && instant - dernier < 30)) return;
    const dt = limiter((instant - dernier) * 0.001, 0.001, 0.2);
    dernier = instant;
    if (!sobre) temps += dt;
    if (interieur === -1) {
      if (!interaction && !sobre) yaw = 0.025 * Math.sin(temps * 0.224);
      avancer(dt);
      cadrer(dt);
      cour.animer(temps);
      animerPlanetes(astres, temps, sobre);
    }
    if (interieur !== -1) {
      decor.livre.rotation.y = temps * 0.69;
      camera.position.set(0.28 * Math.sin(temps * 0.27), 1.69, portrait ? 3.1 : 2.95);
      camera.lookAt(portrait ? 0 : 1.572, portrait ? 0.77 : 2.24, -1.7);
    }
    moteur.render(monde, camera);
  }
  image = requestAnimationFrame(frame);
  return {
    visiter: rendreVisite,
    sortir: () => rentrer(-1),
    tourner: () => {
      interaction = true;
      yaw += Math.PI / 2;
    },
    portrait: () => {
      interaction = true;
      yaw = perso.rotation.y;
      tilt = 0.067;
      distance = 2.57;
    },
    recadrer: () => {
      interaction = true;
      yaw = 0;
      distance = 6.45;
      tilt = 0.142;
    },
    detruire() {
      actif = false;
      cancelAnimationFrame(image);
      controle.abort();
      dimension.disconnect();
      liberer(monde);
      moteur.dispose();
    },
  };
}
