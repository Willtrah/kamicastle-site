import * as T from 'three';
import { joannaGenesis } from './genesis-joanna';
import { cercle, forme, groupe, liberer, plat } from './genesis-formes';
import { construireDecor, lieux, salle } from './genesis-decor';
import { animerPlanetes, planetesGenesis, type PlaneteGenesis } from './genesis-planetes';
import { quartierGenesis } from './genesis-quartier';
import { lireEtatRetour, planeteAInteragir, positionMessager, type EtatRetourGenesis } from './genesis-interaction';
import { ratioPixelAdapte, ratioPixelInitial } from './genesis-qualite';
import {
  ajouterEclat,
  anneauxGenesis,
  batimentsGenesis,
  boostApresAnneau,
  eclatsGenesis,
  lireProgression,
  multiplicateurBoost,
  queteTerminee,
  traverseAnneau,
  type ProgressionGenesis,
} from './genesis-exploration';

export type EtatExploration = {
  vol: boolean;
  boost: number;
  eclats: number;
  queteFinie: boolean;
  batimentProche: number;
  nuageProche: boolean;
  planeteProche: PlaneteGenesis | null;
  message: string;
};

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
  'Space',
  'KeyR',
  'KeyF',
  'PageUp',
  'PageDown',
];

export function mondeGenesis(
  canvas: HTMLCanvasElement,
  etiquettes: HTMLElement[],
  manche: HTMLElement,
  ouverture: (i: number) => void,
  proche: (i: number) => void,
  erreur: () => void,
  rencontre: (planete: PlaneteGenesis) => void = () => {},
  exploration: (etat: EtatExploration) => void = () => {},
  ouvrirBatiment: (i: number) => void = () => {},
  ouvrirMessager: () => void = () => {},
) {
  const sobre = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(pointer:coarse)').matches;
  const moteur = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false, depth: true, precision: 'highp' });
  moteur.outputColorSpace = T.SRGBColorSpace;
  moteur.toneMapping = T.ACESFilmicToneMapping;
  moteur.toneMappingExposure = 1.08;
  const monde = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.1, 145);
  const cour = construireDecor(monde);
  cour.lumiere.anisotropy = Math.min(8, moteur.capabilities.getMaxAnisotropy());
  const decor = salle(monde, cour.lumiere);
  const joueur = joannaGenesis(monde),
    perso = joueur.node;
  const astres = planetesGenesis(cour.ensemble);
  const quartier = quartierGenesis(cour.ensemble);
  let progression: ProgressionGenesis = lireProgression(null);
  try { progression = lireProgression(localStorage.getItem('genesis-exploration')); } catch { /* mémoire locale indisponible */ }
  quartier.eclats.forEach((node, i) => { node.visible = !progression.eclats.includes(eclatsGenesis[i]!.id); });
  const couleursAura = [0x7affce, 0xffa5aa, 0x8fd8ff, 0xfde19d];
  const aura = new T.Mesh(
    new T.TorusGeometry(0.72, 0.045, 8, 40),
    new T.MeshBasicMaterial({ color: couleursAura[progression.aura], transparent: true, opacity: 0.55 }),
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.18;
  const couronne = new T.Mesh(new T.TorusGeometry(0.34, 0.045, 8, 32), new T.MeshBasicMaterial({ color: 0xf2c14e }));
  couronne.rotation.x = Math.PI / 2.25;
  couronne.position.y = 2.02;
  couronne.visible = queteTerminee(progression);
  perso.add(aura, couronne);
  perso.position.set(0, 0, 5.63);
  perso.rotation.y = Math.PI;
  let etatRetour: EtatRetourGenesis | null = null;
  try {
    etatRetour = lireEtatRetour(sessionStorage.getItem('genesis-position'));
    if (etatRetour) {
      perso.position.set(etatRetour.x, etatRetour.y, etatRetour.z);
      perso.rotation.y = etatRetour.rotationY;
      quartier.nuage.position.set(etatRetour.nuageX, etatRetour.nuageY, etatRetour.nuageZ);
      // Restauré une seule fois : une entrée fraîche ne doit pas réinitialiser
      // ni reprendre un ancien point de la Chambre.
      sessionStorage.removeItem('genesis-position');
    }
  } catch { /* position par défaut */ }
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
  const consommes = new Set<number>();
  let yaw = etatRetour?.yaw ?? 0,
    tilt = etatRetour?.tilt ?? 0.142,
    distance = etatRetour?.distance ?? 6.45,
    cible: T.Vector3 | null = null,
    lieu = -1,
    interieur = -1,
    voisin = -1;
  let glisse = false,
    departX = 0,
    departY = 0,
    debutPinch = 0,
    baseDistance = 0,
    interaction = !!etatRetour;
  let visibleEcran = true;
  let temps = 0,
    dernier = 0,
    dernierAjustementQualite = 0,
    imagesMesurees = 0,
    debutMesureQualite = 0,
    image = 0,
    actif = true,
    portrait = false;
  let vol = etatRetour?.vol ?? false,
    atterrissage = false,
    altitude = etatRetour?.altitude ?? 0,
    boost = etatRetour?.boost ?? 0,
    boostAge = 0,
    batimentProche = -1,
    planeteProche: PlaneteGenesis | null = null,
    batimentCible = -1,
    verticalBouton = 0,
    message = '';
  const anneauRepos = new Map<number, number>();
  const avant = new T.Vector3();
  function publier() {
    exploration({
      vol,
      boost,
      eclats: progression.eclats.length,
      queteFinie: queteTerminee(progression),
      batimentProche,
      nuageProche: !vol && Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.4,
      planeteProche,
      message,
    });
  }
  function sauverProgression() {
    try { localStorage.setItem('genesis-exploration', JSON.stringify(progression)); } catch { /* choix de session seulement */ }
  }
  function chime(niveau: number) {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = 620 + niveau * 90;
      gain.gain.setValueAtTime(0.045, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.36);
      osc.onended = () => void ctx.close();
    } catch { /* retour visuel seulement */ }
  }
  function monterNuage() {
    if (vol) return;
    vol = true; atterrissage = false; altitude = 2.55; cible = null; lieu = -1; batimentCible = -1;
    message = 'Joanna est sur le nuage. Traverse le centre des anneaux dorés pour accélérer.';
    publier();
  }
  function atterrir() {
    if (!vol) return;
    atterrissage = true; altitude = 0; boost = 0;
    message = 'Atterrissage en douceur…';
    publier();
  }
  let ratioQualite = ratioPixelInitial(window.devicePixelRatio, mobile, sobre);
  const ajuster = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    moteur.setPixelRatio(ratioQualite);
    moteur.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = camera.aspect < 0.86;
    camera.fov = portrait ? 68 : 60;
    camera.updateProjectionMatrix();
  };
  const dimension = new ResizeObserver(ajuster);
  dimension.observe(canvas);
  const visibilite = new IntersectionObserver(([entree]) => { visibleEcran = !!entree?.isIntersecting; });
  visibilite.observe(canvas);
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
    publier();
  }
  function entrer(i: number) {
    rentrer(i);
    ouverture(i);
  }
  function sauverRetour() {
    try {
      const etat: EtatRetourGenesis = {
        x: perso.position.x,
        y: perso.position.y,
        z: perso.position.z,
        rotationY: perso.rotation.y,
        yaw,
        tilt,
        distance,
        vol,
        altitude,
        boost,
        nuageX: quartier.nuage.position.x,
        nuageY: quartier.nuage.position.y,
        nuageZ: quartier.nuage.position.z,
      };
      sessionStorage.setItem('genesis-position', JSON.stringify(etat));
      sessionStorage.setItem('genesis-retour', '1');
    } catch { /* retour château par défaut */ }
  }
  // Appelé uniquement par un toucher explicite sur la planète, le bouton
  // « Interagir » ou la touche E quand ce bouton est proposé.
  function rencontrer(id: PlaneteGenesis) {
    sauverRetour();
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
  function visiterBatiment(i: number) {
    const b = batimentsGenesis[i];
    if (!b) return;
    canvas.focus({ preventScroll: true });
    interaction = true;
    const distanceBatiment = Math.hypot(b.x - perso.position.x, b.z - perso.position.z);
    if (distanceBatiment < 2.7 || sobre) {
      if (sobre) perso.position.set(b.x * 0.82, perso.position.y, b.z * 0.82);
      ouvrirBatiment(i);
      return;
    }
    batimentCible = i;
    lieu = -1;
    cible = new T.Vector3(b.x * 0.82, 0, b.z * 0.82);
    repere.position.copy(cible);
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
    if (rayon.intersectObject(quartier.messager, true)[0]) {
      ouvrirMessager();
      return;
    }
    if (rayon.intersectObject(quartier.nuage, true)[0]) {
      if (vol) atterrir();
      else if (Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.6) monterNuage();
      else {
        cible = new T.Vector3(quartier.nuage.position.x, 0, quartier.nuage.position.z);
        batimentCible = 8; lieu = -1; repere.position.copy(cible);
      }
      return;
    }
    const toucheBatiment = rayon.intersectObjects(quartier.sites, true)[0];
    const indiceBatiment = toucheBatiment?.object.userData.batimentGenesis as number | undefined;
    if (indiceBatiment !== undefined) {
      visiterBatiment(indiceBatiment);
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
    if (doigts.size === 1) {
      const r = canvas.getBoundingClientRect();
      rayon.setFromCamera(
        new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
        camera,
      );
      const interactif =
        rayon.intersectObjects(astres.map((a) => a.node), true)[0] ||
        rayon.intersectObject(quartier.messager, true)[0] ||
        rayon.intersectObject(quartier.nuage, true)[0] ||
        rayon.intersectObjects(quartier.sites, true)[0];
      if (interactif) {
        consommes.add(e.pointerId);
        auSol(e.clientX, e.clientY);
        return;
      }
    }
    departX = e.clientX;
    departY = e.clientY;
    if (doigts.size === 2) {
      const [a, b] = Array.from(doigts.values());
      debutPinch = a!.distanceTo(b!);
      baseDistance = distance;
    }
  }
  function glisser(e: PointerEvent) {
    if (consommes.has(e.pointerId)) return;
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
    if (consommes.delete(e.pointerId)) return;
    if (!glisse && e.type === 'pointerup' && interieur === -1) auSol(e.clientX, e.clientY);
  }
  function touche(e: KeyboardEvent) {
    if (interieur !== -1 || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement)
      return;
    if (e.code === 'KeyN' && !e.repeat && e.type === 'keydown') {
      if (vol) atterrir();
      else if (Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.6) monterNuage();
      return;
    }
    if (e.code === 'KeyE' && !e.repeat && e.type === 'keydown') {
      if (planeteProche) rencontrer(planeteProche);
      else if (!vol && Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.4) monterNuage();
      else if (batimentProche !== -1) ouvrirBatiment(batimentProche);
      else if (voisin !== -1) entrer(voisin);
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
    avant.copy(perso.position);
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
      batimentCible = -1;
      vitesse = (vol ? 4.1 : stick.length() > 0.8 || toucheParmi('ShiftLeft', 'ShiftRight') ? 5.5 : 2.5) * multiplicateurBoost(boost);
      direction.rotateAround(new T.Vector2(), -yaw);
    } else if (cible) {
      direction.set(cible.x - perso.position.x, cible.z - perso.position.z);
      if (direction.length() < 0.075) {
        perso.position.x = cible.x;
        perso.position.z = cible.z;
        cible = null;
        if (batimentCible === 8 && !vol) { batimentCible = -1; monterNuage(); }
        else if (batimentCible !== -1) { const b = batimentCible; batimentCible = -1; ouvrirBatiment(b); }
        else if (lieu !== -1) {
          yaw = -lieux[lieu]!.a;
          entrer(lieu);
          return;
        }
      } else vitesse = Math.min(direction.length() / dt, (vol ? 4.1 : direction.length() > 1.4 ? 5.5 : 2.5) * multiplicateurBoost(boost));
    }
    if (vitesse > 0) {
      direction.normalize();
      perso.rotation.y +=
        angleVers(perso.rotation.y, Math.atan2(direction.x, direction.y)) * (1 - Math.exp(-dt * 13));
      perso.position.x += direction.x * vitesse * dt;
      perso.position.z += direction.y * vitesse * dt;
      const rayonMax = vol ? 11.35 : 10.19;
      const rayonSol = Math.hypot(perso.position.x, perso.position.z);
      if (rayonSol > rayonMax) {
        perso.position.x *= rayonMax / rayonSol;
        perso.position.z *= rayonMax / rayonSol;
      }
    }
    if (vol) {
      const montee = toucheParmi('Space', 'KeyR', 'PageUp') - toucheParmi('KeyF', 'PageDown') + verticalBouton;
      if (!atterrissage && montee) altitude = limiter(altitude + montee * dt * 2.2, 1.45, 5.35);
      perso.position.y = T.MathUtils.damp(perso.position.y, altitude, atterrissage ? 2.4 : 3.2, dt);
      quartier.nuage.position.set(perso.position.x, perso.position.y + 0.22, perso.position.z);
      if (atterrissage && perso.position.y < 0.06) {
        perso.position.y = 0; vol = false; atterrissage = false;
        message = 'Joanna est redescendue à pied. Le nuage attend ici.';
        publier();
      }
    } else {
      perso.position.y = 0;
      quartier.nuage.position.y = 0.62 + (sobre ? 0 : 0.08 * Math.sin(temps * 1.6));
    }
    // Anneaux : centre traversé = boost cumulatif, puis décroissance.
    if (vol && !atterrissage) {
      anneauxGenesis.forEach((anneau, i) => {
        if ((anneauRepos.get(i) ?? 0) > temps) return;
        if (traverseAnneau(avant, perso.position, anneau)) {
          boost = boostApresAnneau(boost);
          boostAge = 0;
          anneauRepos.set(i, temps + 2.5);
          message = boost >= 5 ? 'Boost maximal sur le nuage.' : `Anneau traversé : boost ${boost}. Encore un anneau pour accélérer davantage.`;
          chime(boost);
          publier();
        }
      });
    }
    if (boost > 0) {
      boostAge += dt;
      if (boostAge >= 4) { boost -= 1; boostAge = 0; publier(); }
    }
    aura.scale.setScalar(1 + boost * 0.16 + (sobre ? 0 : 0.05 * Math.sin(temps * 5)));
    (aura.material as T.MeshBasicMaterial).opacity = 0.42 + boost * 0.1;
    quartier.anneaux.forEach((node, i) => {
      const actifAnneau = (anneauRepos.get(i) ?? 0) > temps;
      node.scale.setScalar(actifAnneau ? 1.14 : 1 + (sobre ? 0 : 0.025 * Math.sin(temps * 2 + i)));
      node.rotation.z = sobre ? 0 : temps * 0.12 * (i % 2 ? -1 : 1);
    });
    quartier.eclats.forEach((node, i) => {
      if (!node.visible) return;
      node.rotation.y = sobre ? 0 : temps * 1.4 + i;
      node.position.y = eclatsGenesis[i]!.y + (sobre ? 0 : 0.12 * Math.sin(temps * 2 + i * 2));
      if (perso.position.distanceTo(node.position) < 1.3) {
        progression = ajouterEclat(progression, eclatsGenesis[i]!.id);
        node.visible = false;
        sauverProgression();
        couronne.visible = queteTerminee(progression);
        message = queteTerminee(progression)
          ? 'Quête terminée : Joanna porte la couronne des trois éclats.'
          : `${eclatsGenesis[i]!.nom} trouvé : ${progression.eclats.length} sur 3.`;
        chime(3 + progression.eclats.length);
        publier();
      }
    });
    const procheBatiment = batimentsGenesis.findIndex(
      (b) => Math.hypot(b.x - perso.position.x, b.z - perso.position.z) < 2.7,
    );
    if (procheBatiment !== batimentProche) { batimentProche = procheBatiment; publier(); }
    const i = lieux.findIndex((l) => Math.hypot(l.x - perso.position.x, l.z - perso.position.z) < 1.86);
    if (i !== voisin) {
      voisin = i;
      proche(i);
    }
    // Contact libre : approcher ou toucher le sol près d’une planète ne
    // déclenche rien. On publie seulement le bouton « Interagir ».
    const astreProche = planeteAInteragir(perso.position, astres);
    if (astreProche !== planeteProche) {
      planeteProche = astreProche;
      publier();
    }
    repere.visible = !!cible;
    repere.scale.setScalar(1 + Math.sin(temps * 6) * 0.11);
    ombre.position.x = perso.position.x;
    ombre.position.z = perso.position.z;
    joueur.animer(dt, temps, vitesse, vol);
  }
  function cadrer(dt: number) {
    suivi.lerp(perso.position, sobre ? 1 : 1 - Math.exp(-dt * 12));
    camera.position.set(
      suivi.x + Math.sin(yaw) * Math.cos(tilt) * distance,
      suivi.y + 1.14 + distance * Math.sin(tilt),
      suivi.z + Math.cos(yaw) * Math.cos(tilt) * distance,
    );
    camera.lookAt(suivi.x, suivi.y + 1.12 + distance * 0.024, suivi.z);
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
    if (document.hidden || !visibleEcran || (sobre && instant - dernier < 30)) return;
    const dt = limiter((instant - dernier) * 0.001, 0.001, 0.2);
    dernier = instant;
    if (!sobre) {
      if (!debutMesureQualite) debutMesureQualite = instant;
      imagesMesurees++;
      const dureeMesure = instant - debutMesureQualite;
      if (dureeMesure >= 3500 && instant - dernierAjustementQualite >= 2500) {
        const fps = (imagesMesurees * 1000) / Math.max(1, dureeMesure);
        const prochain = ratioPixelAdapte(ratioQualite, fps, window.devicePixelRatio, mobile, sobre);
        if (Math.abs(prochain - ratioQualite) >= 0.05) {
          ratioQualite = prochain;
          ajuster();
        }
        dernierAjustementQualite = instant;
        debutMesureQualite = instant;
        imagesMesurees = 0;
      }
    }
    if (!sobre) temps += dt;
    if (interieur === -1) {
      if (!interaction && !sobre) yaw = 0.025 * Math.sin(temps * 0.224);
      avancer(dt);
      cadrer(dt);
      cour.animer(temps);
      // Les planètes restent chez elles : aucune escorte en vol.
      animerPlanetes(astres, temps, sobre);
      const messager = positionMessager(temps, sobre);
      quartier.messager.position.set(messager.x, messager.y, messager.z);
      quartier.messager.rotation.y = messager.rotationY;
      quartier.ailesCorbeau.forEach((aile, i) => {
        aile.rotation.x = (i === 0 ? -1 : 1) * (sobre ? 0.08 : 0.42 * Math.sin(temps * 7));
      });
    }
    if (interieur !== -1) {
      decor.livre.rotation.y = temps * 0.69;
      camera.position.set(0.28 * Math.sin(temps * 0.27), 1.69, portrait ? 3.1 : 2.95);
      camera.lookAt(portrait ? 0 : 1.572, portrait ? 0.77 : 2.24, -1.7);
    }
    moteur.render(monde, camera);
  }
  image = requestAnimationFrame(frame);
  publier();
  return {
    visiter: rendreVisite,
    visiterBatiment,
    nuage: () => {
      if (vol) atterrir();
      else if (Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.6) monterNuage();
      else visiterBatiment(8);
    },
    atterrir,
    interagir: () => { if (planeteProche) rencontrer(planeteProche); },
    sauverRetour,
    vertical: (directionVerticale: number) => { verticalBouton = directionVerticale; },
    changerAura: () => {
      progression = { ...progression, aura: (progression.aura + 1) % couleursAura.length };
      (aura.material as T.MeshBasicMaterial).color.setHex(couleursAura[progression.aura]!);
      sauverProgression();
      message = 'Nouvelle aura choisie dans la garde-robe.';
      publier();
    },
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
      visibilite.disconnect();
      liberer(monde);
      moteur.dispose();
    },
  };
}
