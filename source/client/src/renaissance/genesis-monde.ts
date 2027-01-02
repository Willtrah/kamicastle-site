import {choisirSortie,poseSortie} from './genesis-sortie';
import {equipement} from './genesis-equipement';
import {hauteurRoi,QueteRoyale} from './genesis-roi';
import {mesureLocale} from './genesis-mesure';
import {ManetteChambre} from './genesis-manette';
import {regrouperPanneaux} from './genesis-lots';
import { atelier, pointDeChoc, abri, garage } from './genesis-impact';
import {paysage,saisons,type Saison} from './genesis-saisons';
import {panache} from './genesis-relief';
import {rappelVoiture,croisiere,deplacer,sol,rayon as distanceIle,type Escale,type Obstacle} from './genesis-atlas';
import {rivages} from './genesis-rivages';
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { joannaGenesis } from './genesis-joanna';
import { cercle, forme, groupe, liberer, plat } from './genesis-formes';
import { construireDecor, lieux, salle } from './genesis-decor';
import { animerPlanetes, planetesGenesis, type PlaneteGenesis } from './genesis-planetes';
import { quartierGenesis } from './genesis-quartier';
import { annonceAccessible, studioAccessible, lireEtatRetour, planeteAInteragir, positionMessager, SPAWN_JOANNA, type EtatRetourGenesis } from './genesis-interaction';
import { ratioPixelAdapte, ratioPixelInitial } from './genesis-qualite';
import {
  arretDevantAnnonce, BATIMENT_ANNONCE,
  commandeVersCible,
  conduireVoiture,
  presAnnonce,
  VOITURE_DEPART,
  voitureProche,
  type EtatVoiture,
  type ModeGenesis,
} from './genesis-voiture';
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
import {
  destructiblesGenesis,
  kiApresZ,
  peutDetruireZ,
  reactionKamiApresDestructions,
  segmentTraverseDestructible,
  vitesseCibleZ,
} from './genesis-pouvoirs-z';

export type EtatExploration = {
  mode: ModeGenesis;
  vol: boolean;
  escale?:string;
  secteur?:string;
  transporte?:boolean;
  propulsion?:boolean;
  voiture: boolean;
  voitureProche: boolean;
  annonceProche: boolean;
  annonceArret: boolean;
  vitesseVoiture: number;
  degats?:number; nitro?:boolean;
  boost: number;
  eclats: number;
  queteFinie: boolean;
  batimentProche: number;
  nuageProche: boolean;
  planeteProche: PlaneteGenesis | null;
  pouvoirsZ: boolean;
  ki: number;
  detruits: number;
  etoiles: number;
  roiProche?:boolean;
  alerteKami: boolean;
  compagnonVol: PlaneteGenesis | null;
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
  ouvrirAnnonce: () => void = ouvrirMessager,
  explorerSaison: (nom:string)=>void = ()=>{},
  ouvrirEscale: (id:string)=>void = ()=>{},
  manetteEtat: (connectee:boolean)=>void = ()=>{},
  bouleKiManette: ()=>void = ()=>{},
  optionsManette: ()=>void = ()=>{},
  effetsActifs: ()=>boolean = ()=>true,
  visiteStudio: (nom:string,id:string)=>void = (_,id)=>ouvrirEscale(id),
) {
  const debutRendu = performance.now();
  let premiereImage = true;
  let ennemisOffres = false;
  const sobre = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(pointer:coarse)').matches;
  const moteur = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false, depth: true, precision: 'highp' });
  moteur.outputColorSpace = T.SRGBColorSpace;
  moteur.toneMapping = T.ACESFilmicToneMapping;
  moteur.toneMappingExposure = 1.01;
  moteur.shadowMap.enabled=true;
  moteur.shadowMap.type=T.PCFShadowMap;
  const monde = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.1, 300);
  // Environnement studio discret : vernis voiture, vitres et route humide
  // renvoient de vrais reflets sans charger d’image externe.
  const pmrem = new T.PMREMGenerator(moteur);
  const studio=new RoomEnvironment();
  const environnement=pmrem.fromScene(studio, 0.04);
  monde.environment=environnement.texture;
  studio.dispose();
  monde.environmentIntensity = 0.52;
  pmrem.dispose();
  const mesure=mesureLocale(moteur,canvas);
  const cour = construireDecor(monde);
  cour.lumiere.anisotropy = Math.min(8, moteur.capabilities.getMaxAnisotropy());
  const decor = salle(monde, cour.lumiere);
  const joueur = joannaGenesis(monde),
    perso = joueur.node;
  const astres = planetesGenesis(cour.ensemble);
  const quartier = quartierGenesis(cour.ensemble, cour.lumiere, cour.habiller);
  regrouperPanneaux(quartier.voiture);
  const carrosserie=atelier(quartier.voiture);
  abri(cour.ensemble);
  let nitro=false,derniereOmbre=-1,roiEnMarche=false;
  const derniereCible=new T.Vector3();
  moteur.shadowMap.autoUpdate=false;
  moteur.shadowMap.needsUpdate=true;
  cour.soleil.shadow.mapSize.setScalar(mobile?1024:2048);
  const eclairer=(racine:T.Object3D)=>racine.traverse(o=>{
    if(o instanceof T.Mesh && !o.material.transparent && !o.material.isMeshBasicMaterial && !o.material.isShaderMaterial){
      o.receiveShadow=true;
      o.castShadow=!o.name.includes('pavage') && o.name!=='Chaussée' && !o.userData.sansOmbre;
    }
  });
  eclairer(perso);eclairer(cour.ensemble);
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
  perso.add(aura);
  const auraZ = new T.Group();
  const trainée = sobre ? null : panache(auraZ);
  const choc = new T.Mesh(new T.RingGeometry(.87,1,72),new T.MeshBasicMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,color:0xffe1ae,
  }));
  choc.visible=false;
  monde.add(choc);
  let impact=-5;
  const flammeZ = new T.Mesh(
    new T.ConeGeometry(0.72, 2.5, 20, 1, true),
    new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.34, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
  );
  flammeZ.position.y = 0.75;
  const anneauZ = new T.Mesh(
    new T.TorusGeometry(0.82, 0.055, 8, 40),
    new T.MeshBasicMaterial({ color: 0x7affce, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false }),
  );
  anneauZ.rotation.x = Math.PI / 2;
  anneauZ.position.y = 0.25;
  auraZ.add(flammeZ, anneauZ);
  auraZ.visible = false;
  perso.add(auraZ);
  perso.position.set(SPAWN_JOANNA.x, SPAWN_JOANNA.y, SPAWN_JOANNA.z);
  perso.rotation.y = SPAWN_JOANNA.rotationY;
  let etatRetour: EtatRetourGenesis | null = null;
  try {
    etatRetour = lireEtatRetour(sessionStorage.getItem('genesis-position'));
    if (etatRetour) {
      perso.position.set(etatRetour.x, etatRetour.y, etatRetour.z);
      perso.rotation.y = etatRetour.rotationY;
      quartier.nuage.position.set(etatRetour.nuageX, etatRetour.nuageY, etatRetour.nuageZ);
      for(const coup of etatRetour.impacts??[])carrosserie.choc(coup);
      if (etatRetour.voitureX !== undefined && etatRetour.voitureZ !== undefined && etatRetour.voitureRotationY !== undefined) {
        quartier.voiture.position.set(etatRetour.voitureX, 0, etatRetour.voitureZ);
        quartier.voiture.rotation.y = etatRetour.voitureRotationY;
      }
    }
  } catch { /* position par défaut */ }
  const ombre = forme(
    monde,
    new T.PlaneGeometry(1.89,1.94),
    new T.MeshBasicMaterial({ map:cour.lumiere,color: 0x001228, transparent: true, opacity: 0.82, depthWrite: false }),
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
    manette = new ManetteChambre(),
    point = new T.Vector3(),
    suivi = perso.position.clone();
  const doigts = new Map<number, T.Vector2>();
  const consommes = new Set<number>();
  let yaw = etatRetour?.yaw ?? 0,
    tilt = etatRetour?.tilt ?? 0.11,
    distance = etatRetour?.distance ?? 5.85,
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
  let mode: ModeGenesis = etatRetour?.mode ?? 'pied';
  let vol = mode === 'nuage',
    atterrissage = false,
    altitude = etatRetour?.altitude ?? 0,
    boost = etatRetour?.boost ?? 0,
    boostAge = 0,
    batimentProche = -1,
    planeteProche: PlaneteGenesis | null = null,
    batimentCible = -1,
    verticalBouton = 0,
    message = '';
  let voiture: EtatVoiture = {
    x: etatRetour?.voitureX ?? VOITURE_DEPART.x,
    z: etatRetour?.voitureZ ?? VOITURE_DEPART.z,
    rotationY: etatRetour?.voitureRotationY ?? VOITURE_DEPART.rotationY,
    vitesse: mode === 'voiture' ? (etatRetour?.voitureVitesse ?? 0) : 0,
  };
  let annonceCible = false;
  let ki = etatRetour?.kiZ ?? 100;
  let attenteKi = 0;
  let boostZBouton = etatRetour?.propulsion ?? false;
  let consulter = false, attendreRepos = !!etatRetour;
  let sortie: (NonNullable<ReturnType<typeof choisirSortie>> & {phase:number;sol:number})|null=null;
  function boostActif(){
    return mode==='z'&&boostZBouton&&ki>=1&&!atterrissageZ;
  }
  function basculerBoost(){
    if(mode!=='z'||atterrissageZ||ki<1)return;
    boostZBouton=!boostZBouton;
    message=boostZBouton?'Boost Z actif · traverse les bâtiments en vol.':'Boost Z coupé.';
    publier();
  }
  let vitesseZ = new T.Vector3();
  let vitesseActuelleZ = 0;
  let atterrissageZ = false;
  const detruits = new Set<string>(etatRetour?.detruitsZ ?? []);
  let etoiles = 0;
  let alerteKami = 0;
  let compagnonVol: PlaneteGenesis | null = etatRetour?.compagnon??null;
  let secousse = 0;
  let gelImpact = 0;
  let dernierRadarKami = 0;
  const fragmentsActifs: { morceaux: T.Group[]; vitesses: T.Vector3[]; age: number }[] = [];
  const maisonsPlanetes = new Map(astres.map((a) => [a.id, a.node.position.clone()]));
  quartier.destructibles.forEach((d) => {
    if (detruits.has(d.info.id)) {
      d.corps.visible = false;
      d.fragments.visible = true;
    }
  });
  const archipel=rivages(cour.ensemble, cour.habiller);
  let porteAuto=etatRetour?.porteAuto ?? false;
  let escales:Escale[]=[];
  let cap:Escale|null|undefined;
  let hauteurArriveeZ:number|undefined;
  let cadre:{yaw:number;tilt:number;distance:number;orbite:boolean}|null=null;
  const fixes:Obstacle[]=[
    ...[-3,3].flatMap(dx=>Array.from({length:11},(_,i)=>({x:garage.x+dx,z:garage.z+(i-5)*.57,r:.35,sommet:3.64}))),
    ...lieux.map((l,i)=>({x:Math.sin(l.a)*39.5,z:-Math.cos(l.a)*39.5,r:i?3.5:3.64,sommet:i?11:23})),
    ...[-1,1].flatMap(c=>[
      {x:9*c,z:-37.5,r:1.75,sommet:13},
      {x:5.2*c,z:-41.2,r:2.1,sommet:17},
      {x:2.52*c,z:-35.34,r:1.17,sommet:10},
      ...[4.2,5.9,7.44].map(x=>({x:c*x,z:-39.04,r:2.29,sommet:7.6})),
    ]),
    ...batimentsGenesis.slice(0,8).map(b=>({...b,r:2.28,sommet:8})),
    {...BATIMENT_ANNONCE,r:3,sommet:11},
    ...Array.from({length:4},(_,i)=>({x:7.76*Math.sin(i*Math.PI/2+.69),z:-7.76*Math.cos(i*Math.PI/2+.69),r:.15,sommet:3.72})),
  ];
  let solides=fixes;
  let retourPortrait:{yaw:number;tilt:number;distance:number}|null=null;
  let jardin:Saison='Jade';
  let decorSaison:ReturnType<typeof paysage>|undefined;
  function dresser(){
    solides=fixes.concat(decorSaison?.obstacles??[],escales.map(e=>({...e,r:3.79,sommet:-5,district:true})));
  }
  let quete=new QueteRoyale((equipement('kami-roi-vaincu')==='1'));
  function saison(nom:Saison) {
    if(sortie)terminerSortie();
    if(nom==='Glace'&&jardin!==nom)quete=new QueteRoyale((equipement('kami-roi-vaincu')==='1'));
    jardin=nom;
    decorSaison?.detruire();
    const centre=mode==='voiture'?voiture:perso.position;
    decorSaison=nom==='Jade'?undefined:paysage(cour.ensemble,nom,{
      x:centre.x,z:centre.z,y:perso.position.y,r:mode==='voiture'||porteAuto?2.24:.48
    });
    if(decorSaison)eclairer(decorSaison.root);
    moteur.shadowMap.needsUpdate=true;
    cour.saison(saisons.indexOf(nom));
    dresser();
  }
  function securiser(a:{x:number;z:number},b:{x:number;z:number},y:number,gabarit:number,air:boolean,plein=false){
    const murs=mode==='z'?solides:solides.concat(quartier.destructibles.filter(d=>!detruits.has(d.info.id)).map(({info:o})=>({...o,r:o.rayon,sommet:o.hauteur+1.29})));
    const blocVoiture=mode!=='voiture' && !porteAuto && Math.hypot(a.x-voiture.x,a.z-voiture.z)>1.95
      ? [{x:voiture.x,z:voiture.z,r:1.55,sommet:sol(voiture)+1.8}]:[];
    const resultat=deplacer(a,b,y,gabarit,air,murs.filter(o=>!archipel.ruine(o)).concat(blocVoiture).concat(decorSaison?.roi&&mode==='pied'?[{x:decorSaison.roi.position.x,z:decorSaison.roi.position.z,r:.48,sommet:1.38}]:[]).concat(astres.filter(a=>a.id!==compagnonVol).map(a=>({x:a.x,z:a.z,r:1,sommet:2.48}))),mode==='voiture',mode==='voiture'?voiture.rotationY:undefined);
    const mur=resultat.impact;
    if(mur?.district){
      if(plein|| (mode==='voiture'&&Math.abs(voiture.vitesse)>3)){
        if(archipel.briser(mur,plein,b)){
          gelImpact=sobre?0:.05;secousse=sobre?0:.29;
        }
        if(plein)return false;
      }
    }
    b.x=resultat.x;b.z=resultat.z;
    if(mode==='voiture' && resultat.impact){
      carrosserie.choc(pointDeChoc({...voiture,x:b.x,z:b.z},resultat.impact));
      nitro=false;
    }
    if(resultat.bord && (mode==='pied'||mode==='voiture')){
      if(mode==='voiture')synchroniserVoiture();
      const suite=cible;
      activerZ();
      // Conserver l’intention du toucher au-delà du rivage.
      cible=suite;
      vitesseZ.set(b.x-a.x,0,b.z-a.z).normalize().multiplyScalar(5);
      message='Envol Z · Choisis ta direction ou un pays dans le Plan.';
      publier();
    }
    return resultat.bord || resultat.heurt;
  }
  function voyage(e:Escale|null){
    // L’Atlas ne prend pas l’initiative de poser une voyageuse déjà en vol Z.
    hauteurArriveeZ=e && mode==='z' ? limiter(altitude,1.2,24) : undefined;
    if(mode==='nuage'){mode='pied';vol=false;atterrissage=false;}
    if(mode!=='z')activerZ(null);
    atterrissageZ=false; cap=e;altitude=27;interaction=true;
    const r=e?(distanceIle(e)<158?154:163):0;
    cible=new T.Vector3(e?r*Math.sin(e.angle):0, e?-24:0,e?-r*Math.cos(e.angle):4);
    repere.position.copy(cible);
    yaw=Math.atan2(perso.position.x-cible.x,perso.position.z-cible.z);
    lieu=batimentCible=-1;annonceCible=false;
    message=e?'Cap sur '+e.pays+' · '+e.studio:'Retour vers la cour céleste';
    canvas.focus({preventScroll:true});publier();
  }
  let dernierEtatPublie = '';
  const anneauRepos = new Map<number, number>();
  const avant = new T.Vector3();
  function synchroniserVoiture() {
    quartier.voiture.position.set(voiture.x, sol(voiture), voiture.z);
    quartier.voiture.rotation.y = voiture.rotationY;
    quartier.phareVoiture.intensity = mode === 'voiture' ? 24 : 7;
    quartier.faisceauVoiture.visible = mode === 'voiture';
    if (mode === 'voiture') {
      const lateralX = Math.cos(voiture.rotationY), lateralZ = -Math.sin(voiture.rotationY);
      const avantX = Math.sin(voiture.rotationY), avantZ = Math.cos(voiture.rotationY);
      perso.position.set(
        voiture.x - lateralX * 0.35 - avantX * 0.21,
        sol(voiture)+0.02,
        voiture.z - lateralZ * 0.35 - avantZ * 0.21,
      );
      perso.rotation.y = voiture.rotationY;
      perso.scale.setScalar(0.8);
    }
  }
  synchroniserVoiture();
  // Traces de roues (ordre Nova5 2026-12-25) : dessiner littéralement dans l'herbe.
  // Pool borné pour le Redmi Note 10 : 500 marques max, les plus anciennes partent.
  const tracesRoues = new T.Group();
  const geoTrace = new T.PlaneGeometry(0.34, 0.72);
  const matTrace = new T.MeshBasicMaterial({ color: 0x173d24, transparent: true, opacity: 0.58, depthWrite: false });
  let derniereTrace: { x: number; z: number } | null = null;
  cour.ensemble.add(tracesRoues);
  function poserTracesRoues() {
    if (mode !== 'voiture' || Math.abs(voiture.vitesse) < 1.2) return;
    if (derniereTrace && Math.hypot(voiture.x - derniereTrace.x, voiture.z - derniereTrace.z) < 0.55) return;
    derniereTrace = { x: voiture.x, z: voiture.z };
    const lateralX = Math.cos(voiture.rotationY), lateralZ = -Math.sin(voiture.rotationY);
    const avantX = Math.sin(voiture.rotationY), avantZ = Math.cos(voiture.rotationY);
    for (const cote of [-0.78, 0.78]) {
      const marque = new T.Mesh(geoTrace, matTrace);
      marque.rotation.set(-Math.PI / 2, 0, -voiture.rotationY);
      marque.position.set(
        voiture.x + lateralX * cote - avantX * 1.05,
        sol(voiture) + 0.035,
        voiture.z + lateralZ * cote - avantZ * 1.05,
      );
      marque.renderOrder = 2;
      tracesRoues.add(marque);
    }
    while (tracesRoues.children.length > 500) tracesRoues.remove(tracesRoues.children[0]!);
  }
  function studioProche(){
    return studioAccessible(perso.position,escales,mode,voiture.vitesse);
  }
  function proximiteAnnonce(){
    return annonceAccessible(perso.position,mode,voiture);
  }
  function publier() {
    if(premiereImage)return; // Garder le fond de chargement jusqu’au premier rendu.
    const annonceArret = proximiteAnnonce();
    const proximite=studioProche();
    const region=proximite??escales.find(e=>Math.hypot(e.x-perso.position.x,e.z-perso.position.z)<39);
    const etat: EtatExploration = {
      secteur:region?.pays ?? (distanceIle(perso.position)>52?'Mer de jade':'Île céleste'),
      escale: proximite?.id,
      transporte:porteAuto,propulsion:boostActif(),
      mode,
      vol,
      voiture: mode === 'voiture',
      voitureProche: mode === 'pied' && voitureProche(perso.position, voiture),
      annonceProche: mode === 'voiture' ? presAnnonce(voiture) : annonceArret,
      annonceArret,
      degats:Math.round(carrosserie.usure*100),
      nitro:mode==='voiture'&&(nitro||manette.etat.sprint||!!toucheParmi('ShiftLeft','ShiftRight')),
      vitesseVoiture: mode === 'voiture' ? voiture.vitesse : 0,
      boost,
      eclats: progression.eclats.length,
      queteFinie: queteTerminee(progression),
      batimentProche,
      nuageProche: mode === 'pied' && Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.4,
      planeteProche,
      pouvoirsZ: mode === 'z',
      ki: Math.round(ki),
      detruits: detruits.size,
      etoiles,
      roiProche:jardin==='Glace'&&quete.proche,
      alerteKami: alerteKami > 0,
      compagnonVol,
      message,
    };
    const signature = JSON.stringify({ ...etat, vitesseVoiture: Math.round(etat.vitesseVoiture * 2) / 2, ki: Math.round(etat.ki / 2) * 2 });
    if (signature === dernierEtatPublie) return;
    dernierEtatPublie = signature;
    exploration(etat);
  }
  function sauverProgression() {
    try { localStorage.setItem('genesis-exploration', JSON.stringify(progression)); } catch { /* choix de session seulement */ }
  }
  function chime(niveau: number) {
    if(!effetsActifs())return;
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
    if(sortie)terminerSortie();
    if (mode !== 'pied') return;
    mode = 'nuage'; vol = true; atterrissage = false; altitude = 2.55; cible = null; lieu = -1; batimentCible = -1; annonceCible = false;
    message = 'Joanna est sur le nuage. Traverse le centre des anneaux dorés pour accélérer.';
    publier();
  }
  function atterrir() {
    if (mode !== 'nuage') return;
    const r=distanceIle(perso.position);
    if(quartier.destructibles.some(({info:o})=>!detruits.has(o.id)&&Math.hypot(o.x-perso.position.x,o.z-perso.position.z)<o.rayon+1)){
      message='Éloigne-toi de la tour pour atterrir.';publier();return;
    }
    if((r>47 && r<58)||r>232||solides.some(o=>Math.hypot(o.x-perso.position.x,o.z-perso.position.z)<o.r+1)){message='Choisis une zone libre pour te poser.';publier();return;}
    cible=null;atterrissage = true; altitude = 0; boost = 0;
    message = 'Atterrissage en douceur…';
    publier();
  }
  function activerZ(compagnon: PlaneteGenesis | null = null) {
    if(sortie)terminerSortie();
    if(compagnon&&(porteAuto||mode==='voiture')){message='Gare la voiture et descends pour monter sur une planète.';publier();return;}
    if(mode==='z'&&atterrissageZ)return;
    if (mode === 'z') {
      compagnonVol = compagnon;
      message = compagnon === 'kami'
        ? 'Planète Kami te porte : radar doux vers les offres et les éclats.'
        : compagnon === 'dark'
          ? 'Dark Kami te porte : boost de nuit, anneaux et destruction renforcés.'
          : 'Pouvoirs Z actifs.';
      publier();
      return;
    }
    if (mode === 'nuage') {
      message='Atterris avant d’activer tes pouvoirs Z.';
      publier();
      return;
    }
    porteAuto=mode==='voiture';
    if(porteAuto){voiture.vitesse=0;perso.scale.setScalar(1);}
    mode = 'z';
    vol = false;
    atterrissageZ = false;
    compagnonVol = compagnon;
    altitude = 5.2;
    cible = null; lieu = -1; batimentCible = -1; annonceCible = false;
    distance = Math.max(distance, 9.5);
    tilt = Math.max(tilt, 0.32);
    message = compagnon === 'kami'
      ? 'Pouvoirs Z ! Planète Kami te porte : radar doux, étoiles aimantées.'
      : compagnon === 'dark'
        ? 'Pouvoirs Z ! Dark Kami te porte : boost de nuit et destruction renforcée.'
        : '';
    chime(6);
    publier();
  }
  function desactiverZ() {
    if (mode !== 'z') return;
    cap=undefined;cible=null;
    const r=distanceIle(perso.position);
    if(r>232 || (r>47 && r<59)){message='Pose-toi sur une route ou au centre de l’île.';publier();return;}
    if(solides.some(o=>Math.hypot(o.x-perso.position.x,o.z-perso.position.z)<o.r+2)
      ||quartier.destructibles.some(({info:o})=>!detruits.has(o.id)&&Math.hypot(o.x-perso.position.x,o.z-perso.position.z)<o.rayon+1.9)){
      message='Survole un espace libre pour te poser.';publier();return;
    }
    vitesseZ.set(0,0,0);
    atterrissageZ = true;
    boostZBouton = false;
    message = 'Les pouvoirs Z se calment, Joanna redescend…';
    publier();
  }
  function basculerZ() {
    if (mode === 'z') desactiverZ();
    else activerZ(null);
  }
  function entrerVoiture() {
    if (mode !== 'pied') return;
    mode = 'voiture'; vol = false; cible = null; lieu = -1; batimentCible = -1; annonceCible = false;
    voiture = { ...voiture, vitesse: 0 };
    distance = Math.max(distance, 8.65);
    tilt = Math.max(tilt, 0.3);
    interaction = true;
    yaw = voiture.rotationY + Math.PI - 0.55;
    synchroniserVoiture();
    message = 'Joanna conduit. Joystick ou ZQSD, clic au sol pour rouler, Triangle ou V pour descendre, même en marche.';
    publier();
  }
  function terminerSortie(){
    if(!sortie)return;
    perso.position.set(sortie.fin.x,sortie.sol,sortie.fin.z);
    sortie=null;
    delete canvas.dataset.sortie;
    joueur.animer(0,temps,0);
    message='Joanna est descendue. La voiture attend ici.';
    publier();
  }
  function animerSortie(dt:number){
    if(!sortie)return;
    sortie.phase=Math.min(1,sortie.phase+dt/.72);
    const {debut,fin,sol,cote,phase}=sortie;
    const geste=poseSortie(phase);
    perso.position.set(T.MathUtils.lerp(debut.x,fin.x,geste.avance),sol+geste.hauteur,T.MathUtils.lerp(debut.z,fin.z,geste.avance));
    ombre.position.set(perso.position.x,sol+.065,perso.position.z);
    ombre.scale.set(1,.74,1);
    joueur.animer(dt,temps,0,false,false,false,false,{...geste,cote});
    if(phase===1)terminerSortie();
  }
  function sortirVoiture() {
    if(mode!=='voiture')return;
    const roi=decorSaison?.roi?.position;
    const niveau=sol(voiture);
    const place=choisirSortie(voiture,[
      ...solides.filter(o=>!archipel.ruine(o)),
      ...astres.map(o=>({x:o.x,z:o.z,r:1})),
      ...quartier.destructibles.filter(d=>!detruits.has(d.info.id)).map(({info:o})=>({x:o.x,z:o.z,r:o.rayon})),
      ...(roi?[{x:roi.x,z:roi.z,r:.48}]:[]),
    ],p=>{
      const r=distanceIle(p);
      return niveau===0 ? r<=48.6 : r>=54.4&&r<=234.6;
    });
    if(!place){message='Décale la voiture pour libérer la portière.';publier();return;}
    const enMarche=Math.abs(voiture.vitesse)>.35;
    voiture={...voiture,vitesse:0,derive:0};nitro=false;
    mode='pied';cible=null;annonceCible=false;lieu=batimentCible=-1;
    perso.rotation.y=voiture.rotationY;
    perso.visible=true;perso.scale.setScalar(1);
    synchroniserVoiture();
    sortie={...place,phase:0,sol:niveau};
    if(enMarche&&!sobre){
      canvas.dataset.sortie='appui';
      message='Sortie en mouvement';
      animerSortie(0);publier();
    }else terminerSortie();
  }
  function basculerVoiture() {
    if(sortie)return;
    if (mode === 'voiture') { sortirVoiture(); return; }
    if (mode !== 'pied') {
      message = mode === 'z' ? 'Désactive tes pouvoirs Z avant de prendre la voiture.' : 'Atterris avant de prendre la voiture.';
      publier();
      return;
    }
    if (!voitureProche(perso.position, voiture) || sol(voiture)!==sol(perso.position)) {
      const place=rappelVoiture(perso.position,[
        ...solides,
        ...quartier.destructibles.filter(d=>!detruits.has(d.info.id)).map(({info:o})=>({...o,r:o.rayon,sommet:o.hauteur})),
        ...astres.map(a=>({x:a.x,z:a.z,r:1.04,sommet:2.48})),
      ]);
      if(!place){message='Il faut un peu de place pour la voiture.';publier();return;}
      voiture={...place,rotationY:yaw+Math.PI,vitesse:0};
      chime(3);
      entrerVoiture();
      yaw=voiture.rotationY-Math.PI;
      message='Voiture rappelée · Tu es au volant.';
      publier();
    }else entrerVoiture();
  }
  function allerAnnonce() {
    cap=undefined;
    interaction = true;
    cible = new T.Vector3(BATIMENT_ANNONCE.arretX, 0, BATIMENT_ANNONCE.arretZ);
    batimentCible = -1; lieu = -1; annonceCible = true;
    repere.position.copy(cible);
    message = mode === 'voiture'
      ? 'Direction le building de la nouvelle annonce. Arrête-toi devant, puis choisis Interagir.'
      : mode==='pied' ? 'Joanna marche vers le building de la nouvelle annonce.'
      : 'En vol vers la dernière annonce. Choisis Interagir pour la lire.';
    publier();
  }
  // Immobiliser Joanna sur le point choisi avant l’ouverture de la fiche.
  // Une ancienne destination du plan ne doit pas provoquer un atterrissage au retour.
  function suspendreTrajet(){
    interaction=true;
    vider();
    verticalBouton=0;
    cible=null; cap=undefined; annonceCible=false;
    lieu=batimentCible=-1;
    repere.visible=false;
    atterrissage=atterrissageZ=false;
    vitesseZ.set(0,0,0); vitesseActuelleZ=0;
    if(mode==='z'||mode==='nuage') altitude=perso.position.y-croisiere(perso.position);
    if(mode==='voiture'){voiture.vitesse=0;voiture.derive=0;nitro=false;}
    attendreRepos=true;
  }
  function entrerStudio(id:string) {
    const lieu=studioProche();
    if(consulter || !lieu || lieu.id!==id)return;
    suspendreTrajet();
    consulter=true;
    visiteStudio(lieu.studio,id);
  }
  function lireStudio(id:string){
    if(consulter||studioProche()?.id!==id)return;
    suspendreTrajet();
    consulter=true;
    ouvrirEscale(id);
  }
  function interagirAnnonce(){
    if(consulter||!proximiteAnnonce())return;
    suspendreTrajet();
    consulter=true;
    ouvrirAnnonce();
  }
  let resolutionReduite = equipement('kami-definition-basse')==='1';
  let ratioQualite = ratioPixelInitial(window.devicePixelRatio, mobile, sobre, resolutionReduite);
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

  const base = manche.parentElement!;
  let doigtStick:number|null=null;
  function vider() {
    if(doigtStick!==null && base.hasPointerCapture(doigtStick))base.releasePointerCapture(doigtStick);
    doigtStick=null;
    stick.set(0, 0);
    clavier.clear();
    doigts.clear();
    manche.style.transform = '';
  }
  function rentrer(i: number) {
    interieur = i;
    moteur.shadowMap.needsUpdate=true;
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
  function sauverRetour(offre?:string) {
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
        mode,
        porteAuto,compagnon:compagnonVol,
        voitureX: voiture.x,
        voitureZ: voiture.z,
        voitureRotationY: voiture.rotationY,
        voitureVitesse: voiture.vitesse,
        impacts:carrosserie.journal,
        kiZ: ki,propulsion:boostActif(),
        detruitsZ: [...detruits],
      };
      sessionStorage.setItem('genesis-position', JSON.stringify(etat));
      if(offre){
        sessionStorage.setItem('genesis-offre',offre);
        sessionStorage.removeItem('genesis-retour');
      }else sessionStorage.setItem('genesis-retour', '1');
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
    if(distanceIle(perso.position)>52){entrer(i);return;}
    const cibleLieu = lieux[i];
    if (!cibleLieu) return;
    canvas.focus({ preventScroll: true });
    interaction = true;
    lieu = i;
    annonceCible = false;
    cible = new T.Vector3(cibleLieu.x * 0.9, mode === 'z' ? altitude : 0, cibleLieu.z * 0.9);
    repere.position.copy(cible);
    if (mode !== 'voiture' && (sobre || perso.position.distanceTo(cible) < 0.8)) {
      perso.position.copy(cible);
      yaw = -cibleLieu.a;
      entrer(i);
    }
  }
  function visiterBatiment(i: number) {
    const b = batimentsGenesis[i];
    if (!b) return;
    if(distanceIle(perso.position)>52){ouvrirBatiment(i);return;}
    canvas.focus({ preventScroll: true });
    interaction = true;
    if (mode === 'voiture') {
      batimentCible = i;
      lieu = -1;
      annonceCible = false;
      cible = new T.Vector3(b.x - Math.sin(b.a) * 4.5, 0, b.z + Math.cos(b.a) * 4.5);
      repere.position.copy(cible);
      message = `Direction ${b.nom}. Arrête-toi, puis choisis Entrer.`;
      publier();
      return;
    }
    const distanceBatiment = Math.hypot(b.x - perso.position.x, b.z - perso.position.z);
    if (distanceBatiment < 4.2 || sobre) {
      if (sobre) perso.position.set(b.x - Math.sin(b.a) * 3.4, perso.position.y, b.z + Math.cos(b.a) * 3.4);
      ouvrirBatiment(i);
      return;
    }
    batimentCible = i;
    lieu = -1;
    annonceCible = false;
    cible = new T.Vector3(b.x - Math.sin(b.a) * 3.4, mode === 'z' ? altitude : 0, b.z + Math.cos(b.a) * 3.4);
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
      if(mode==='pied' && planeteProche!==idAstre){
        const a=astres.find(a=>a.id===idAstre)!;
        cible=new T.Vector3(a.x-Math.sign(a.x)*1.6,0,a.z);
        repere.position.copy(cible);lieu=batimentCible=-1;annonceCible=false;
        message='Approche puis choisis △ Interagir.';
      }else if(planeteProche===idAstre) message='Choisis △ Interagir pour discuter.';
      return;
    }
    if (rayon.intersectObject(quartier.messager, true)[0]) {
      ouvrirMessager();
      return;
    }
    if (rayon.intersectObject(quartier.voiture, true)[0]) {
      basculerVoiture();
      return;
    }
    if (rayon.intersectObject(quartier.batimentAnnonce, true)[0]) {
      allerAnnonce();
      return;
    }
    if (rayon.intersectObject(quartier.nuage, true)[0]) {
      if (mode === 'nuage') atterrir();
      else if (mode === 'voiture') {
        message = 'Descends de la voiture avant de monter sur le nuage.';
        publier();
      } else if (Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.6) monterNuage();
      else {
        cible = new T.Vector3(quartier.nuage.position.x, 0, quartier.nuage.position.z);
        batimentCible = 8; lieu = -1; annonceCible = false; repere.position.copy(cible);
      }
      return;
    }
    const evenement=decorSaison?.contact(rayon.ray);
    if(evenement){
      if(evenement==='fleurs')chime(4);
      else explorerSaison(evenement);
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
    cap=undefined;
    sole.constant=-sol(perso.position);
    if (!rayon.ray.intersectPlane(sole, point)) return;
    cible = point.clone();
    if (mode === 'z') cible.y = altitude;
    lieu = -1;
    batimentCible = -1;
    annonceCible = false;
    repere.position.copy(cible);
  }
  const changerZoom = (v: number) => {
    interaction=true;
    distance = limiter(v, cadre?2.05:2.52, cadre?42:mode === 'z' ? 18 : 13);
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
    if (!cadre && doigts.size === 1) {
      const r = canvas.getBoundingClientRect();
      rayon.setFromCamera(
        new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
        camera,
      );
      const interactif =
        rayon.intersectObjects(astres.map((a) => a.node), true)[0] ||
        rayon.intersectObject(quartier.messager, true)[0] ||
        rayon.intersectObject(quartier.voiture, true)[0] ||
        rayon.intersectObject(quartier.batimentAnnonce, true)[0] ||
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
      tilt = limiter(tilt + dy * 0.004, 0.04, cadre?1.48:1.176);
    }
  }
  function relacher(e: PointerEvent) {
    if (!doigts.has(e.pointerId)) return;
    doigts.delete(e.pointerId);
    if (consommes.delete(e.pointerId)) return;
    if (!cadre && !glisse && e.type === 'pointerup' && interieur === -1) auSol(e.clientX, e.clientY);
  }
  function interagirCommande(atelier=false) {
    const arretAnnonce = proximiteAnnonce();
    const studio=studioProche();
    if (studio) { if(atelier)entrerStudio(studio.id);else lireStudio(studio.id); }
    else if (arretAnnonce) interagirAnnonce();
    else if (planeteProche && mode === 'pied') rencontrer(planeteProche);
    else if (mode === 'pied' && voitureProche(perso.position, voiture)) entrerVoiture();
    else if (mode === 'pied' && Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.4) monterNuage();
    else if (batimentProche !== -1 && (mode === 'pied' || (mode === 'voiture' && Math.abs(voiture.vitesse) < 0.18))) ouvrirBatiment(batimentProche);
    else if (mode === 'pied' && voisin !== -1) entrer(voisin);
  }
  function touche(e: KeyboardEvent) {
    if(consulter || (e.repeat && !clavier.has(e.code)))return;
    if(cadre){
      if(e.type==='keydown'){
        if(e.code==='ArrowLeft') yaw+=.05;
        else if(e.code==='ArrowRight') yaw-=.05;
        else if(e.code==='ArrowUp') tilt=Math.min(1.48,tilt+.04);
        else if(e.code==='ArrowDown') tilt=Math.max(.04,tilt-.04);
        else if(e.key==='+') changerZoom(distance-.5);
        else if(e.key==='-') changerZoom(distance+.5);
        else return;
        e.preventDefault();
      }
      return;
    }
    if (document.querySelector('dialog[open]') || interieur !== -1 || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement)
      return;
    if (e.code === 'KeyN' && !e.repeat && e.type === 'keydown') {
      if (mode === 'nuage') atterrir();
      else if (mode === 'pied' && Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.6) monterNuage();
      return;
    }
    if(mode==='z'&&(e.code==='ShiftLeft'||e.code==='ShiftRight')){
      if(!e.repeat&&e.type==='keydown')basculerBoost();
      clavier.delete(e.code);return;
    }
    if (e.code === 'KeyX' && !e.repeat && e.type === 'keydown') {
      const studio=studioProche();
      if(studio){ e.preventDefault(); entrerStudio(studio.id); }
      else basculerZ();
      return;
    }
    if (e.code === 'KeyV' && !e.repeat && e.type === 'keydown') {
      basculerVoiture();
      return;
    }
    if (e.code === 'KeyE' && !e.repeat && e.type === 'keydown') { interagirCommande(); return; }
    if (!commandes.includes(e.code)) return;
    e.preventDefault();
    interaction = true;
    if (e.type === 'keydown') clavier.add(e.code);
    else clavier.delete(e.code);
  }
  function tactile(e: PointerEvent) {
    if(consulter)return;
    if (e.type === 'pointerdown') {
      if(doigtStick!==null)return;
      doigtStick=e.pointerId;
      base.setPointerCapture(e.pointerId);
      interaction = true;
    }
    if (doigtStick!==e.pointerId || !base.hasPointerCapture(e.pointerId)) return;
    const r = base.getBoundingClientRect();
    stick
      .set(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
      .divideScalar(0.35 * r.width)
      .clampLength(0, 1);
    manche.style.transform = 'translate(' + stick.x * 28 + 'px,' + stick.y * 28 + 'px)';
  }
  function arret(e:PointerEvent) {
    if(doigtStick!==e.pointerId)return;
    doigtStick=null;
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
    if(manette.actualiser())manetteEtat(manette.etat.connectee);
    if(document.querySelector('dialog[open]')){vider();return;}
    const pad = manette.etat;
    if(attendreRepos){
      attendreRepos=!!(pad.deplacementX||pad.deplacementY||pad.vertical||pad.cameraX||pad.cameraY);
      // Consommer aussi les pressions déjà présentes au remontage de la Chambre.
      return;
    }
    if(pad.options&&interieur===-1&&!cadre)optionsManette();
    if(sortie){animerSortie(dt);return}
    if(pad.connectee && !cadre && interieur===-1){
      if(pad.cameraX||pad.cameraY){interaction=true;yaw-=pad.cameraX*dt*2.1;tilt=limiter(tilt+pad.cameraY*dt*1.4,0.04,1.176);}
      if(pad.interagir){interaction=true;interagirCommande(true);if(consulter)return;}
      if(pad.bouleKi && ennemisOffres){interaction=true;bouleKiManette();}
      else if(pad.pouvoirsZ){interaction=true;basculerZ();}
      if(pad.voiture){interaction=true;basculerVoiture();if(sortie)return}
      if(pad.boost)basculerBoost();
    }
    avant.copy(perso.position);
    direction
      .set(
        toucheParmi('KeyD', 'ArrowRight') - toucheParmi('KeyQ', 'KeyA', 'ArrowLeft'),
        toucheParmi('KeyS', 'ArrowDown') - toucheParmi('KeyZ', 'KeyW', 'ArrowUp'),
      )
      .add(stick)
      .add(new T.Vector2(pad.deplacementX,pad.deplacementY));
    if(atterrissage || atterrissageZ)direction.set(0,0);
    if(cap!==undefined && direction.length()>.12){cap=undefined;cible=null;}
    let vitesse = 0;
    if (mode === 'z') {
      if(ki<1)boostZBouton=false;
      const veutBoost = boostActif();
      const plafond = cap!==undefined?24:vitesseCibleZ(veutBoost, ki) * multiplicateurBoost(boost) * (compagnonVol === 'dark' && veutBoost ? 1.18 : 1);
      const directionZ = new T.Vector3();
      if (direction.length() > 0.12) {
        cible = null; lieu = -1; batimentCible = -1; annonceCible = false;
        direction.rotateAround(new T.Vector2(), -yaw);
        cap=undefined;
        directionZ.set(direction.x, 0, direction.y).normalize();
      } else if (cible) {
        directionZ.copy(cible).sub(perso.position);
        directionZ.y = 0;
        if(cap!==undefined && directionZ.length()<2.6){
          const arrivee=cap;tilt=.17;distance=9;perso.position.x=cible.x;perso.position.z=cible.z;
          yaw=arrivee?-arrivee.angle+(distanceIle(arrivee)<158?Math.PI:0):0;
          perso.rotation.y=yaw+Math.PI;
          if(arrivee && hauteurArriveeZ!==undefined){
            altitude=hauteurArriveeZ;
            cap=undefined; cible=null; repere.visible=false;
            vitesseZ.set(0,0,0); vitesseActuelleZ=0;
            message='En vol devant '+arrivee.studio+' · X pour entrer, E pour lire l’offre.';
            publier();
          }else desactiverZ();
          return;
        }
        if (directionZ.length() < 1.1) {
          cible = null;
          if (batimentCible !== -1) { const b = batimentCible; batimentCible = -1; ouvrirBatiment(b); }
          else if (lieu !== -1) { const l = lieu; lieu = -1; entrer(l); return; }
        } else directionZ.normalize();
      }
      const montee = toucheParmi('Space', 'KeyR', 'PageUp') - toucheParmi('KeyF', 'PageDown') + verticalBouton + pad.vertical;
      if (!atterrissageZ && cap===undefined && montee) altitude = limiter(altitude + montee * dt * (veutBoost ? 11 : 7), 0, 24);
      if (!atterrissageZ && cap===undefined && montee<0 && altitude<=.25) desactiverZ();
      const cibleVitesse = directionZ.multiplyScalar(atterrissageZ || (cap!==undefined && perso.position.y<croisiere(perso.position)+25) ? 0 : plafond);
      vitesseZ.lerp(cibleVitesse, 1 - Math.exp(-dt * (veutBoost ? 3.4 : 5.2)));
      perso.position.addScaledVector(vitesseZ, dt);
      const hauteur=atterrissageZ?sol(perso.position):croisiere(perso.position)+altitude;
      // Ne pas réinterpoler deux hauteurs égales au retour d’une offre.
      if(Math.abs(perso.position.y-hauteur)>1e-8)
        perso.position.y=T.MathUtils.damp(perso.position.y,hauteur,atterrissageZ?3.6:5,dt);
      if(!atterrissageZ)perso.position.y=Math.max(perso.position.y,croisiere(perso.position)+.15);
      securiser(avant,perso.position,perso.position.y-(compagnonVol?1.56:0),porteAuto?2.16:compagnonVol?1.31:.48,true,veutBoost);
      if(porteAuto){
        voiture.x=perso.position.x;voiture.z=perso.position.z;voiture.rotationY=perso.rotation.y;
        quartier.voiture.position.copy(perso.position);quartier.voiture.position.y+=2.03;
        quartier.voiture.rotation.y=voiture.rotationY;
      }
      vitesseActuelleZ = vitesseZ.length();
      vitesse = vitesseActuelleZ;
      if (vitesseActuelleZ > 0.4) {
        perso.rotation.y += angleVers(perso.rotation.y, Math.atan2(vitesseZ.x, vitesseZ.z)) * (1 - Math.exp(-dt * 7));
      }
      attenteKi = Math.max(0, attenteKi - dt);
      if (veutBoost) attenteKi = 0.75;
      ki = kiApresZ(ki, veutBoost, dt, attenteKi);
      auraZ.visible = !compagnonVol || veutBoost;
      auraZ.scale.setScalar(veutBoost ? 1.28 : 1);
      trainée?.(temps,Math.min(1,vitesseActuelleZ/32),compagnonVol==='dark'?0x84baff:compagnonVol==='kami'?0xffaabb:0xffd690);
      (flammeZ.material as T.MeshBasicMaterial).color.setHex(compagnonVol === 'dark' ? 0x8fd8ff : compagnonVol === 'kami' ? 0xffa5aa : 0xffd166);
      flammeZ.rotation.y = temps * (veutBoost ? 9 : 4);
      camera.fov = T.MathUtils.damp(camera.fov, veutBoost && !sobre ? 72 : portrait ? 68 : 60, 4, dt);
      camera.updateProjectionMatrix();

      // Destructibles : seuil cinétique, fragments, étoile, réaction Kami.
      for (const d of quartier.destructibles) {
        if (detruits.has(d.info.id)) continue;
        const marge = porteAuto ? 2.16 : compagnonVol ? 1.31 : .72;
        if (!segmentTraverseDestructible(avant, perso.position, d.info, marge)) continue;
        const seuil = compagnonVol === 'dark' ? d.info.seuil * 0.78 : d.info.seuil;
        if (peutDetruireZ(veutBoost, vitesseActuelleZ, seuil)) {
          detruits.add(d.info.id);
          d.corps.visible = false;
          d.fragments.visible = true;
          d.etoile.visible = true;
          const vitesses = d.morceaux.map((_, i) => new T.Vector3(
            Math.sin(i * 2.4) * (2.5 + (i % 4)),
            3.5 + (i % 5),
            Math.cos(i * 2.4) * (2.5 + (i % 3)),
          ).addScaledVector(vitesseZ.clone().normalize(), 3));
          fragmentsActifs.push({ morceaux: d.morceaux, vitesses, age: 0 });
          if(!sobre){
            impact=temps;choc.position.set(d.info.x,d.info.y,d.info.z);
            choc.quaternion.copy(camera.quaternion);
          }
          gelImpact = sobre ? 0 : 0.055;
          secousse = sobre ? 0 : 0.32;
          chime(8);
          if (reactionKamiApresDestructions(detruits.size) && !reactionKamiApresDestructions(detruits.size-1)) {
            alerteKami = 7;
            message = `Planète Kami : « Au secours ! ${detruits.size} tours détruites ! »`;
          } else {
            message = `${d.info.nom} traversée ! Une étoile de cristal t’attend (${detruits.size} destruction${detruits.size > 1 ? 's' : ''}).`;
          }
          publier();
        } else {
          const ecart = avant.clone().sub(new T.Vector3(d.info.x, avant.y, d.info.z));
          if (ecart.lengthSq() < 0.01) ecart.set(1, 0, 0);
          ecart.normalize();
          perso.position.x = d.info.x + ecart.x * (d.info.rayon + marge + .1);
          perso.position.z = d.info.z + ecart.z * (d.info.rayon + marge + .1);
          vitesseZ.multiplyScalar(-0.22);
          message = `Trop lent : touche Boost Z pour traverser ${d.info.nom}.`;
          publier();
        }
        break;
      }
      if (atterrissageZ && Math.abs(perso.position.y-sol(perso.position)) < 0.08) {
        perso.position.y = sol(perso.position);
        mode = porteAuto?'voiture':'pied';
        if(porteAuto){porteAuto=false;synchroniserVoiture();}
        atterrissageZ = false;
        compagnonVol = null;
        auraZ.visible = false;
        vitesseZ.set(0, 0, 0);
        message=mode==='voiture'?'Voiture posée. À toi le volant !':'Au sol. Approche une enseigne pour lire son offre.';
        publier();
      }
      publier();
    } else if (mode === 'voiture') {
      const gazManuel =
        toucheParmi('KeyZ', 'KeyW', 'ArrowUp') - toucheParmi('KeyS', 'ArrowDown') - stick.y - pad.deplacementY;
      const directionManuelle =
        toucheParmi('KeyD', 'ArrowRight') - toucheParmi('KeyQ', 'KeyA', 'ArrowLeft') + stick.x + pad.deplacementX;
      let commande = { gaz: limiter(gazManuel, -1, 1), direction: limiter(directionManuelle, -1, 1) };
      if (Math.abs(commande.gaz) > 0.12 || Math.abs(commande.direction) > 0.12) {
        cible = null;
        lieu = -1;
        batimentCible = -1;
        annonceCible = false;
      } else if (cible) {
        const auto = commandeVersCible(voiture, cible);
        commande = auto;
        if (auto.arrivee && Math.abs(voiture.vitesse) < 1.15) {
          voiture = { ...voiture, vitesse: 0 };
          cible = null;
          if (annonceCible) {
            annonceCible = false;
            message = 'Arrêt devant la nouvelle annonce. Choisis △ Interagir pour ouvrir l’offre.';
          } else if (batimentCible !== -1) {
            message = `Arrêt devant ${batimentsGenesis[batimentCible]!.nom}. Choisis Entrer.`;
            batimentCible = -1;
          } else if (lieu !== -1) {
            message = `Arrêt devant ${lieux[lieu]!.nom}. Descends de voiture pour entrer.`;
            lieu = -1;
          } else message = 'Voiture arrêtée.';
          publier();
        }
      }
      const precedente=voiture;
      voiture = conduireVoiture(voiture, {...commande,nitro:nitro||pad.sprint||!!toucheParmi('ShiftLeft','ShiftRight'),usure:carrosserie.usure,tirage:carrosserie.tirage}, dt);
      if(securiser(precedente,voiture,sol(precedente),1.74,false)){
        if(porteAuto)return;
        voiture.vitesse=0;voiture.derive=0;cible=null;
        if (annonceCible && arretDevantAnnonce(voiture)) {
          annonceCible=false;
          message='Arrêt devant la nouvelle annonce. Choisis △ Interagir pour ouvrir l’offre.';
        }
      }
      vitesse = Math.abs(voiture.vitesse);
      synchroniserVoiture();
      poserTracesRoues();
      quartier.rouesVoiture.forEach((roue) => { roue.rotation.x += (voiture.vitesse * dt) / 0.34; });
      quartier.volantVoiture.rotation.z = -commande.direction * 0.72;
      quartier.nuage.position.y = sol(quartier.nuage.position)+0.62 + (sobre ? 0 : 0.08 * Math.sin(temps * 1.6));
      publier();
    } else {
      if (direction.length() > 0.12) {
        cible = null;
        lieu = -1;
        batimentCible = -1;
        annonceCible = false;
        vitesse = (vol ? 9.8 : stick.length() > 0.8 || pad.sprint || toucheParmi('ShiftLeft', 'ShiftRight') ? 8.6 : 4.6) * multiplicateurBoost(boost);
        direction.rotateAround(new T.Vector2(), -yaw);
      } else if (cible) {
        direction.set(cible.x - perso.position.x, cible.z - perso.position.z);
        if (direction.length() < 0.075) {
          perso.position.x = cible.x;
          perso.position.z = cible.z;
          cible = null;
          if (annonceCible) {
            annonceCible = false;
            message = 'Devant la nouvelle annonce. Choisis △ Interagir pour ouvrir l’offre.';
            publier();
          }
          else if (batimentCible === 8 && mode === 'pied') { batimentCible = -1; monterNuage(); }
          else if (batimentCible !== -1) { const b = batimentCible; batimentCible = -1; ouvrirBatiment(b); }
          else if (lieu !== -1) {
            yaw = -lieux[lieu]!.a;
            entrer(lieu);
            return;
          }
        } else vitesse = Math.min(direction.length() / dt, (vol ? 9.8 : direction.length() > 1.4 ? 8.6 : 4.6) * multiplicateurBoost(boost));
      }
      if (vitesse > 0) {
        direction.normalize();
        perso.rotation.y +=
          angleVers(perso.rotation.y, Math.atan2(direction.x, direction.y)) * (1 - Math.exp(-dt * 13));
        perso.position.x += direction.x * vitesse * dt;
        perso.position.z += direction.y * vitesse * dt;
        securiser(avant,perso.position,perso.position.y,vol?.88:.4,vol);
      }
      if((mode as ModeGenesis)==='z')return;
      if (vol) {
        const montee = toucheParmi('Space', 'KeyR', 'PageUp') - toucheParmi('KeyF', 'PageDown') + verticalBouton + pad.vertical;
        if (!atterrissage && montee) altitude = limiter(altitude + montee * dt * 3.4, 0, 18);
      if (!atterrissage && montee<0 && altitude<=.2) { atterrissage = true; altitude = 0; }
        const hauteur=atterrissage?sol(perso.position):croisiere(perso.position)+altitude;
        if(Math.abs(perso.position.y-hauteur)>1e-8)
          perso.position.y=T.MathUtils.damp(perso.position.y,hauteur,atterrissage?2.4:3.2,dt);
        // Un vol stationnaire qui perd de l’altitude doit aussi tester le sol et les obstacles.
        if (perso.position.y < avant.y) securiser(avant,perso.position,perso.position.y,.88,true);
        quartier.nuage.position.set(perso.position.x, perso.position.y + 0.22, perso.position.z);
        if (atterrissage && Math.abs(perso.position.y-sol(perso.position)) < 0.06) {
          perso.position.y = sol(perso.position); vol = false; mode = 'pied'; atterrissage = false;
          message='Le nuage attend ici.';
          publier();
        }
      } else {
        perso.position.y = sol(perso.position);
        perso.scale.setScalar(1);
        quartier.nuage.position.y = sol(quartier.nuage.position)+0.62 + (sobre ? 0 : 0.08 * Math.sin(temps * 1.6));
      }
    }
    // Anneaux : centre traversé = boost cumulatif, puis décroissance.
    if ((vol && !atterrissage) || mode === 'z') {
      anneauxGenesis.forEach((anneau, i) => {
        if ((anneauRepos.get(i) ?? 0) > temps) return;
        if (traverseAnneau(avant, perso.position, anneau)) {
          boost = boostApresAnneau(boost);
          if (mode === 'z' && compagnonVol === 'dark') boost = boostApresAnneau(boost);
          boostAge = 0;
          anneauRepos.set(i, temps + 2.5);
          message = boost >= 5 ? 'Boost maximal !' : `Anneau traversé : boost ${boost}. Encore un anneau pour accélérer davantage.`;
          chime(boost);
          publier();
        }
      });
    }
    if (boost > 0) {
      boostAge += dt;
      if (boostAge >= 4) { boost -= 1; boostAge = 0; publier(); }
    }
    carrosserie.animer(temps);
    if(mode!=='voiture')nitro=false;
    aura.visible = mode !== 'voiture';
    if (mode !== 'z') auraZ.visible = false;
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
        message = queteTerminee(progression)
          ? 'Les trois éclats sont réunis.'
          : `${eclatsGenesis[i]!.nom} trouvé : ${progression.eclats.length} sur 3.`;
        chime(3 + progression.eclats.length);
        publier();
      }
    });
    const procheBatiment = batimentsGenesis.findIndex(
      (b) => Math.hypot(b.x - perso.position.x, b.z - perso.position.z) < (b.id==='quai-nuage'?1.68:mode==='voiture'?5.8:3.85),
    );
    if (procheBatiment !== batimentProche) { batimentProche = procheBatiment; publier(); }
    const i = mode === 'voiture' ? -1 : lieux.findIndex((l) => Math.hypot(l.x - perso.position.x, l.z - perso.position.z) < 1.86);
    if (i !== voisin) {
      voisin = i;
      proche(i);
    }
    // Contact libre : approcher ou toucher le sol près d’une planète ne
    // déclenche rien. On publie seulement le bouton « Interagir ».
    const astreProche = mode==='pied'?planeteAInteragir(perso.position, astres):null;
    if (astreProche !== planeteProche) {
      planeteProche = astreProche;
      publier();
    }
    repere.visible = !!cible;
    repere.scale.setScalar(1 + Math.sin(temps * 6) * 0.11);
    ombre.position.y=sol(perso.position)+.065;
    ombre.position.x = mode === 'voiture' ? voiture.x : perso.position.x;
    ombre.position.z = mode === 'voiture' ? voiture.z : perso.position.z;
    ombre.rotation.z = mode === 'voiture' ? -voiture.rotationY : 0;
    ombre.scale.set(mode === 'voiture' ? 1.55 : 1, mode === 'voiture' ? 2.65 : 0.74, 1);
    perso.visible=mode!=='voiture';
    joueur.animer(dt,temps,vitesse,vol||mode==='z',mode==='voiture',porteAuto,mode==='z'&&!!compagnonVol);
    publier();
  }
  function suivre(dt:number){
    roiEnMarche=false;
    const roi=decorSaison?.roi;
    if(!roi)return;
    if(quete.vaincu&&!quete.salut){
      roi.getObjectByName('Couronne')!.visible=false;
      return;
    }
    if(quete.refus&&quete.retrait<=0)return;
    const avant=quete.proche;
    if(!quete.vaincu&&(equipement('kami-roi-vaincu')==='1'))quete.gagner();
    const murs=solides.filter(o=>!o.district||!archipel.ruine(o));
    for (const {info:o} of quartier.destructibles) {
      if(!detruits.has(o.id))murs.push({x:o.x,z:o.z,r:o.rayon,sommet:o.hauteur});
    }
    if(mode!=='voiture')murs.push({x:voiture.x,z:voiture.z,r:1.75,sommet:2});
    for(const a of astres)murs.push({x:a.x,z:a.z,r:1,sommet:2});
    const p=roi.position,c=perso.position,x=p.x,z=p.z;
    const angle=quete.avancer(p,c,c.y-hauteurRoi(p),dt,murs,mode==='pied'&&!sortie);
    const marche=x!==p.x||z!==p.z;
    roiEnMarche=marche||quete.salut>0;
    if(!quete.refus&&!quete.vaincu)roi.rotation.y=marche?angle:Math.atan2(c.x-x,c.z-z);
    roi.rotation.z=marche&&!sobre?.11*Math.sin(temps*8):0;
    p.y=hauteurRoi(p)+(marche&&!sobre?.052*Math.abs(Math.sin(temps*8)):0);
    roi.rotation.x=quete.salut?.57*Math.sin(Math.PI*quete.salut/2):quete.retrait>1.4?.23*Math.sin((2-quete.retrait)*Math.PI/.6):0;
    roi.getObjectByName('Couronne')!.visible=!quete.vaincu;
    const aile=roi.getObjectByName('Salut')!;
    aile.position.y=quete.proche?.91:.69;
    aile.rotation.z=quete.proche?-1.03+.23*Math.sin(temps*6):.65;
    if(avant!==quete.proche)publier();
  }
  function cadrer(dt: number) {
    if(mode!=='z'){
      const ouverture=mode==='voiture'&&!sobre?Math.min(18,Math.abs(voiture.vitesse)*.55):0;
      camera.fov=T.MathUtils.damp(camera.fov,(portrait?68:60)+ouverture,5,dt);
      camera.updateProjectionMatrix();
    }
    if(!cadre && mode==='voiture' && Math.abs(voiture.vitesse)>.65 && !doigts.size){
      const angle=voiture.rotationY+Math.PI;
      yaw+=angleVers(yaw,angle)*(1-Math.exp(-dt*3.1));
      tilt=T.MathUtils.damp(tilt,.236,2.8,dt);
      distance=T.MathUtils.damp(distance,6.7+Math.abs(voiture.vitesse)*.058,3,dt);
    }
    suivi.lerp(perso.position, sobre ? 1 : 1 - Math.exp(-dt * 12));
    camera.position.set(
      suivi.x + Math.sin(yaw) * Math.cos(tilt) * distance,
      suivi.y + 1.14 + distance * Math.sin(tilt),
      suivi.z + Math.cos(yaw) * Math.cos(tilt) * distance,
    );
    if(distance<2 && !cadre)camera.position.y=suivi.y+1.72;
    const pilote=mode==='z'&&compagnonVol;
    const decalage=mode==='pied'&&distance>3&&!cadre&&!mobile?.69:0;
    camera.lookAt(suivi.x-decalage*Math.cos(yaw),suivi.y+(pilote?0:distance<2&&!cadre?1.714:1.21+distance*.024),suivi.z+decalage*Math.sin(yaw));
    cour.soleil.target.position.copy(suivi);
    // Au repos seuls les petits balancements changent l'ombre. Lors d'un
    // déplacement, suivre le joueur à pleine cadence (24 Hz sur tactile).
    const enMouvement=suivi.distanceToSquared(derniereCible)>.0001 || alerteKami>0 || fragmentsActifs.length>0;
    // Au repos en tactile, garder les silhouettes et l’ombre de contact complète.
    // Seule la carte des ombres portées peut attendre. Un Roi en marche reste animé.
    const intervalle=enMouvement?(mobile?1/24:0):mobile&&!roiEnMarche?1/3:1/8;
    if(moteur.shadowMap.needsUpdate || temps-derniereOmbre>=intervalle || (sobre&&enMouvement)){
      moteur.shadowMap.needsUpdate=true;
      derniereOmbre=temps;
      derniereCible.copy(suivi);
    }
    cour.soleil.position.copy(suivi).add(cour.direction);
    camera.updateMatrixWorld();
    lieux.forEach((l, i) => {
      const site = cour.sites[i]!,
        el = etiquettes[i]!;
      site.visible = i===0 || (site.position.distanceTo(camera.position) > 5.27 || camera.position.y > 10) && site.position.distanceTo(perso.position) < 92;
      point.set(l.x * 1.14, 6.2, l.z * 1.14).project(camera);
      const hors =
        distanceIle(perso.position)>90 || distance<2 || !site.visible ||
        point.z > 1 ||
        point.z < 0 ||
        Math.abs(point.x) > 0.978 ||
        point.y > 0.71 ||
        // Laisser les repères hors des commandes fixes en format étroit.
        (canvas.clientHeight<580 && point.y>.14 && Math.abs(point.x)>.33) ||
        (canvas.clientWidth<600 && (1-point.y)*canvas.clientHeight<390) ||
        (Math.abs(point.x)>.38 && point.y>.4) ||
        point.y < -0.6;
      el.hidden = hors;
      if (!hors) {
        el.style.left =
          limiter((point.x * 0.5 + 0.5) * canvas.clientWidth, 69, canvas.clientWidth - 69) + 'px';
        el.style.top = (0.5 - 0.5 * point.y) * canvas.clientHeight + 'px';
      }
    });
  }
  function rendreScene() {
    if(interieur===-1)archipel.actualiser(perso.position,camera.position);
    moteur.render(monde, camera);
    if (premiereImage && !moteur.getContext().isContextLost()) {
      premiereImage = false;
      // Consommer le retour seulement après une image réussie. En développement,
      // StrictMode peut démonter la première instance avant son premier rendu.
      if(etatRetour)try{
        sessionStorage.removeItem('genesis-position');
        sessionStorage.removeItem('genesis-offre');
      }catch{ /* stockage indisponible */ }
      if(mesure)canvas.dataset.premierRenduMs=String(Math.round(performance.now()-debutRendu));
      publier();
      window.dispatchEvent(new Event('kami:genesis-frame'));
    }
  }
  function frame(instant: number) {
    if (!actif) return;
    image = requestAnimationFrame(frame);
    if(consulter||document.querySelector("dialog.gen-glisse[open],dialog.gen-orbite[open]") || (interieur===-1 && document.querySelector('dialog[open]'))){mesure?.pause();dernier=instant;vider();return;}
    if(document.hidden||!visibleEcran){mesure?.pause();return;}
    if(sobre&&instant-dernier<30)return;
    let dt = limiter((instant - dernier) * 0.001, 0.001, 0.2);
    if(cadre){
      mesure?.pause();
      dernier=instant;
      if(cadre.orbite && !doigts.size) yaw+=dt*.19;
      cadrer(dt);
      rendreScene();
      return;
    }
    if (gelImpact > 0) { gelImpact = Math.max(0, gelImpact - dt); dt *= 0.08; }
    dernier = instant;
    if (!sobre) {
      if (!debutMesureQualite) debutMesureQualite = instant;
      imagesMesurees++;
      const dureeMesure = instant - debutMesureQualite;
      if (dureeMesure >= 3500 && instant - dernierAjustementQualite >= 2500) {
        const fps = (imagesMesurees * 1000) / Math.max(1, dureeMesure);
        const prochain = ratioPixelAdapte(ratioQualite, fps, window.devicePixelRatio, mobile, sobre, resolutionReduite);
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
      // Cadrage d’accueil uniquement. Un geste ou un retour du salon conserve la vue choisie.
      if (!interaction && mode==='pied' && distanceIle(perso.position)<7) {
        const paysageEtroit=portrait && (jardin==='Glace'||jardin==='Sakura');
        const azimut=paysageEtroit?(jardin==='Glace'?.338:.235):0;
        const interpolation=sobre?1:1-Math.exp(-5*dt);
        yaw+=(azimut+(sobre?0:.025*Math.sin(temps*.224))-yaw)*interpolation;
        distance+=((paysageEtroit?11.2:6.45)-distance)*interpolation;
        tilt+=((paysageEtroit?.315:.142)-tilt)*interpolation;
      }
      avancer(dt);
      if(consulter)return;
      suivre(dt);
      cadrer(dt);
      cour.animer(temps);
      quartier.fleurir(jardin, quete.vaincu, dt, sobre);
      decorSaison?.animer(sobre?0:temps);
      const age=(temps-impact)/.54;
      choc.visible=age<1;
      if(choc.visible){
        choc.scale.setScalar(1+8*age*(2-age));
        choc.material.opacity=.86*(1-age)**2;
      }
      // Les planètes restent chez elles : aucune escorte en vol.
      animerPlanetes(astres, temps, sobre);
      const messager = positionMessager(temps, sobre);
      quartier.messager.position.set(messager.x, messager.y, messager.z);
      quartier.messager.rotation.y = messager.rotationY;
      quartier.ailesCorbeau.forEach((aile, i) => {
        aile.rotation.x = (i === 0 ? -1 : 1) * (sobre ? 0.08 : 0.42 * Math.sin(temps * 7));
      });
    }
    if (interieur === -1) {
      // Fragments et étoiles de cristal.
      for (let i = fragmentsActifs.length - 1; i >= 0; i--) {
        const lot = fragmentsActifs[i]!;
        lot.age += dt;
        lot.morceaux.forEach((morceau, j) => {
          const v = lot.vitesses[j]!;
          v.y -= 7.5 * dt;
          morceau.position.addScaledVector(v, dt);
          if (morceau.position.y < 0.25) { morceau.position.y = 0.25; v.multiplyScalar(0.35); v.y = Math.abs(v.y) * 0.25; }
          morceau.rotation.x += dt * (2 + j * 0.17);
          morceau.rotation.y += dt * (1.6 + j * 0.11);
        });
        if (lot.age > 7) fragmentsActifs.splice(i, 1);
      }
      quartier.destructibles.forEach((d) => {
        if (!d.etoile.visible) return;
        d.etoile.rotation.y = temps * 2.2;
        const mondeEtoile = new T.Vector3(d.info.x, 2.1, d.info.z);
        const distanceEtoile = perso.position.distanceTo(mondeEtoile);
        const rayonAimant = compagnonVol === 'kami' ? 7 : 3.2;
        if (mode === 'z' && distanceEtoile < rayonAimant) {
          d.etoile.position.lerp(perso.position.clone().sub(new T.Vector3(d.info.x, 0, d.info.z)).add(new T.Vector3(0, 1, 0)), 1 - Math.exp(-dt * 5));
        }
        if (distanceEtoile < 1.35) {
          d.etoile.visible = false;
          etoiles += 1;
          ki = Math.min(100, ki + 22);
          message = `Étoile de cristal récupérée : ${etoiles}. Ki restauré.`;
          chime(9);
          publier();
        }
      });
      // Compagnon explicite seulement, ou réaction scriptée de Kami.
      if(compagnonVol==='kami')alerteKami=0;
      if (alerteKami > 0) {
        alerteKami = Math.max(0, alerteKami - dt);
        const kami = astres.find((a) => a.id === 'kami')!;
        const cibleKami = perso.position.clone().add(new T.Vector3(2.6, 4.8, 2.6));
        kami.node.position.lerp(cibleKami, 1 - Math.exp(-dt * 2.6));
        for (const o of solides) {
          if (Math.hypot(kami.node.position.x-o.x,kami.node.position.z-o.z)<o.r+1.6)
            kami.node.position.y=Math.max(kami.node.position.y,o.sommet+1.4);
        }
        kami.x=kami.node.position.x;
        kami.z=kami.node.position.z;
        if (alerteKami === 0) {
          if(message.startsWith('Planète Kami :'))message='La voie est libre.';
          publier();
        }
      }
      astres.forEach((astre) => {
          const monte=mode==='z' && compagnonVol === astre.id;
          const retour=astre.node.userData.montee&&!monte;astre.node.userData.montee=monte;
          const corps=astre.node.children[0]!;
          for(const socle of astre.node.children.slice(1))socle.visible=!monte && astre.node.position.y<.2;
          if(monte){
            const h=Math.min(1,Math.max(0,(perso.position.y-sol(perso.position))/1.68));
            astre.node.position.copy(perso.position);
            astre.node.position.y-=(corps.position.y+.77)*h;
            astre.node.scale.setScalar(h);

            corps.rotation.y=yaw+.09*Math.sin(temps);
            astre.x=perso.position.x;astre.z=perso.position.z;return;
          }
          if(retour)astre.node.position.copy(maisonsPlanetes.get(astre.id)!);
          astre.node.scale.setScalar(1);
          if(astre.id==='kami'&&alerteKami>0)return;
          const maison = maisonsPlanetes.get(astre.id)!;
          astre.node.position.lerp(maison,1-Math.exp(-dt*2.2));
          for(const o of solides){
            if(Math.hypot(astre.node.position.x-o.x,astre.node.position.z-o.z)<o.r+1.6)
              astre.node.position.y=Math.max(astre.node.position.y,o.sommet+1.4);
          }
          astre.x = astre.node.position.x;
          astre.z = astre.node.position.z;
        });
      if (mode === 'z' && compagnonVol === 'kami' && temps - dernierRadarKami > 4) {
        dernierRadarKami = temps;
        const ciblesRadar = [
          { nom: 'building de la nouvelle annonce', x: BATIMENT_ANNONCE.x, z: BATIMENT_ANNONCE.z },
          ...eclatsGenesis.filter((e, i) => quartier.eclats[i]!.visible).map((e) => ({ nom: e.nom, x: e.x, z: e.z })),
          ...quartier.destructibles.filter((d) => d.etoile.visible).map((d) => ({ nom: 'étoile de cristal', x: d.info.x, z: d.info.z })),
        ];
        const plusProche = ciblesRadar.sort((a, b) =>
          Math.hypot(a.x - perso.position.x, a.z - perso.position.z) -
          Math.hypot(b.x - perso.position.x, b.z - perso.position.z))[0];
        if (plusProche) {
          const d = Math.round(Math.hypot(plusProche.x - perso.position.x, plusProche.z - perso.position.z));
          message = `Radar de Planète Kami : ${plusProche.nom} à ${d} pas de lumière.`;
          publier();
        }
      }
      // LOD/streaming léger : districts lointains masqués, nature instanciée gardée.
      quartier.sites.forEach((site) => { site.visible = site.position.distanceTo(perso.position) < 82; });
      quartier.destructibles.forEach((d) => { d.node.visible = Math.hypot(d.info.x - perso.position.x, d.info.z - perso.position.z) < 86; });
      cour.sites.forEach((site,i) => { site.visible = i===0 || site.position.distanceTo(camera.position) > 5.27 && site.position.distanceTo(perso.position) < 92; });
      if (secousse > 0) {
        camera.position.x += (Math.random() - 0.5) * secousse;
        camera.position.y += (Math.random() - 0.5) * secousse;
        secousse = Math.max(0, secousse - dt * 1.4);
      }
    }
    if (interieur !== -1) {
      decor.livre.rotation.y = temps * 0.69;
      camera.position.set(0.28 * Math.sin(temps * 0.27), 1.69, portrait ? 3.1 : 2.95);
      camera.lookAt(portrait ? 0 : 1.572, portrait ? 1.75 : 2.5, -1.7);
    }
    rendreScene();
    mesure?.image(instant);
  }
  // Faire lier les programmes en parallèle pendant la traversée. Sur un
  // navigateur sans cette extension le premier dessin reste le chemin normal.
  const preparation=moteur.extensions.has('KHR_parallel_shader_compile')
    ? moteur.compileAsync(monde,camera).catch(()=>undefined)
    : undefined;
  const commencer=()=>{
    if(!actif)return;
    dernier=performance.now();
    image=requestAnimationFrame(frame);
  };
  if(preparation)void preparation.then(commencer);
  else commencer();
  return {
    resolutionReduite: (actif: boolean) => {
      if(resolutionReduite===actif)return;
      resolutionReduite = actif;
      ratioQualite = ratioPixelInitial(window.devicePixelRatio, mobile, sobre, actif);
      debutMesureQualite = 0; imagesMesurees = 0;
      ajuster();
    },
    saison,
    installer:(liste:Escale[])=>{escales=liste;dresser();archipel.installer(liste);},
    voyage,
    objectif:(actif:boolean)=>{
      vider();
      if(actif && !cadre){
        cadre={yaw,tilt,distance,orbite:false};
        interaction=true;
        suivi.copy(perso.position);
      }else if(!actif && cadre){
        ({yaw,tilt,distance}=cadre);
        cadre=null;
      }
    },
    orbite:(tourner:boolean)=>{if(cadre)cadre.orbite=tourner;},
    photo:()=>{
      if(!cadre)return;
      // Relire la scène pendant le geste, sans garder un deuxième tampon WebGL en mémoire.
      rendreScene();
      canvas.toBlob(fichier=>{
        if(!fichier)return;
        const lien=document.createElement('a');
        const url=URL.createObjectURL(fichier);
        lien.href=url;
        lien.download='Kami-Castle-'+Date.now()+'.jpg';
        lien.click();
        window.setTimeout(()=>URL.revokeObjectURL(url),20000);
      },'image/jpeg',.965);
    },
    refuserRoi(){quete.refuser();publier()},
    defierRoi(){
      if(jardin==='Glace' && interieur===-1 && mode==='pied' && !sortie && !cadre
          && quete.peutDefier() && equipement('kami-roi-vaincu')!=='1') explorerSaison('course');
    },
    visiter: rendreVisite,
    visiterBatiment,
    nuage: () => {
      if (mode === 'nuage') atterrir();
      else if (mode === 'voiture') {
        message = 'Descends de la voiture avant de monter sur le nuage.';
        publier();
      } else if (Math.hypot(quartier.nuage.position.x - perso.position.x, quartier.nuage.position.z - perso.position.z) < 2.6) monterNuage();
      else visiterBatiment(8);
    },
    voiture: basculerVoiture,
    nitro:()=>{nitro=!nitro;publier();canvas.focus({preventScroll:true});},
    reparer:(type:'garage'|'kami'|'autre')=>{
      if(mode!=='voiture'||Math.abs(voiture.vitesse)>=.18||!carrosserie.usure)return;
      if(type==='garage'){
        voiture={...garage,rotationY:0,vitesse:0};
        synchroniserVoiture();suivi.copy(perso.position);yaw=Math.PI;tilt=.2;distance=7;
      }
      carrosserie.reparer(type==='autre');chime(6);
      cible=null;nitro=false;
      message=type==='garage'?'Garage · Réparation terminée.':type==='autre'?'Voiture de relais prête !':'Kami a restauré la carrosserie et la direction.';
      publier();canvas.focus({preventScroll:true});
    },
    pouvoirsZ: basculerZ,
    volerAvec: (planete: PlaneteGenesis) => activerZ(planete),
    resetPosition: () => {
      sortie=null;delete canvas.dataset.sortie;
      mode = 'pied'; vol = false; atterrissage = false; atterrissageZ = false;
      altitude = 0; boost = 0; boostAge = 0; boostZBouton = false;
      compagnonVol = null; porteAuto = false; cap = undefined; cible = null;
      lieu = interieur = voisin = batimentProche = batimentCible = -1;
      planeteProche = null; annonceCible = false; verticalBouton = 0;
      perso.position.set(SPAWN_JOANNA.x, SPAWN_JOANNA.y, SPAWN_JOANNA.z);
      perso.rotation.y = SPAWN_JOANNA.rotationY;
      perso.scale.setScalar(1);
      suivi.copy(perso.position);
      yaw = 0; tilt = 0.11; distance = 5.85; interaction = true;
      message = 'Joanna est revenue au point de départ, au centre de la cour.';
      canvas.focus({ preventScroll: true }); publier();
    },
    boostZ: basculerBoost,
    allerAnnonce,
    interagirAnnonce,
    entrerStudio,
    // L'atelier réutilise le contexte WebGL. L'extérieur est figé jusqu'à la sortie.
    rendererAtelier:()=>moteur,
    afficherAtelier:()=>{suspendreTrajet();consulter=true;},
    lireStudio,
    suspendreVol:()=>{
      if(!consulter && (mode==='z'||mode==='nuage')){
        suspendreTrajet();
        consulter=true;
      }
    },
    reprendreApresOffre:()=>{if(consulter){manette.actualiser();consulter=false;dernier=performance.now();vider();}},
    definirAnnonce: quartier.definirAnnonce,
    atterrir,
    interagir: () => { if (planeteProche && mode === 'pied') rencontrer(planeteProche); },
    sauverRetour,
    definirEnnemisOffres: (actif:boolean)=>{ennemisOffres=actif;},
    positionJoanna: () => ({ x: perso.position.x, y: perso.position.y, z: perso.position.z, rotationY: perso.rotation.y }),
    teleporterJoanna: (p: { x: number; y: number; z: number; rotationY: number }) => {
      perso.position.set(p.x, p.y, p.z); perso.rotation.y = p.rotationY;
      suivi.copy(perso.position); cible = null; interaction = true; publier();
    },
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
      retourPortrait={yaw,tilt,distance};
      interaction = true;
      yaw = perso.rotation.y;
      tilt = 0.067;
      distance = .84;
    },
    recadrer: () => {
      interaction = true;
      if(retourPortrait){
        ({yaw,tilt,distance}=retourPortrait);
        retourPortrait=null;
        return;
      }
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
      mesure?.fin();
      // Three consulte encore les programmes si on ressort en pleine compilation.
      const nettoyer=()=>{
        cour.soleil.shadow.dispose();
        environnement.dispose();
        liberer(monde);
        moteur.dispose();
      };
      if(preparation)void preparation.then(nettoyer);
      else nettoyer();
    },
  };
}
