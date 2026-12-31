import type { Saison } from './genesis-saisons';

// Le geste sur le sceau active le contexte avant le chargement de la scène.
export const CLE_MUSIQUE_CHAMBRE = 'kami.chambre.etoiles';
export function musiqueActivee(stockage: Pick<Storage,'getItem'> | null): boolean {
  try { return stockage?.getItem(CLE_MUSIQUE_CHAMBRE) !== 'coupee'; }
  catch { return true; }
}

export function memoriserMusique(stockage: Pick<Storage,'setItem'> | null, active: boolean) {
  try { stockage?.setItem(CLE_MUSIQUE_CHAMBRE, active ? 'active' : 'coupee'); }
  catch { /* En navigation privée, seule la visite en cours est concernée. */ }
}

type Mix = {
  dimension: Saison;
  lecture?: boolean;
  action?: boolean;
  vol?: boolean;
  sphere?: boolean;
  volume?: number;
  vent?: 0 | 1 | 2;
};

const durees = { rho: 36, carina: 40, orion: 44, m82: 6 };
type Piste = keyof typeof durees;
const timbres: Record<Saison,Record<Piste,number>> = {
  Jade:   { rho: .27, carina: 0,   orion: .09, m82: 0 },
  Sakura: { rho: 0,   carina: .24, orion: .08, m82: 0 },
  Glace:  { rho: .07, carina: 0,   orion: .27, m82: 0 },
  Nexus:  { rho: .32, carina: .24, orion: .16, m82: .3 },
};

export function niveaux(mix: Mix) {
  const valeurs = timbres[mix.sphere ? 'Nexus' : mix.dimension];
  const volume = Math.min(1, Math.max(0, mix.volume ?? .7));
  const facteur = volume * (mix.lecture ? .14 : mix.action ? .32 : 1);
  return {
    rho: valeurs.rho * facteur,
    carina: valeurs.carina * facteur,
    orion: valeurs.orion * facteur * (mix.vol ? 1.3 : 1),
    m82: mix.sphere ? valeurs.m82 * facteur : 0,
  };
}

// Une seconde de garde circulaire de chaque côté absorbe le délai des décodeurs MP3.
// Le premier échantillon lu est celui qui suit le dernier dans l'enregistrement.
// La fenêtre cosinus rend la main au signal central sans doubler son niveau.
export function raccorder(pcm: Float32Array, frequence: number, duree: number) {
  const fin = frequence * (duree + 1);
  if (pcm.length < fin + frequence) throw new RangeError('Piste céleste incomplète');
  for (let i=0; i<frequence; i++) {
    const t = .5 - .5 * Math.cos(Math.PI * i / frequence);
    pcm[frequence+i] = pcm[fin+i]! * (1-t) + pcm[frequence+i]! * t;
  }
}

// Une seule boucle de jardin pour Jade et Sakura. Le souffle est un bruit
// filtré continu : il suit la vitesse sans relancer un fichier à chaque geste.
export function paysage(mix: Mix) {
  const d = mix.dimension;
  const niveau = Math.max(0, Math.min(1, mix.volume ?? .7)) * (mix.lecture ? .08 : 1);
  const espace = mix.sphere || d === 'Nexus';
  const air = mix.vent ?? 0;
  return {
    oiseaux: espace || d === 'Glace' ? 0 : niveau * (air ? .16 : d === 'Sakura' ? .86 : .74),
    souffle: espace ? 0 : niveau * ([.026, .085, .15][air]! + (d === 'Glace' ? .049 : 0)),
    frequence: [350, 710, 1340][air]!,
  };
}

function installerJardins(c: AudioContext, sortie: AudioNode, signal: AbortSignal) {
  const jardin = c.createGain(), air = c.createGain();
  jardin.gain.value = air.gain.value = 0;
  jardin.connect(sortie);
  air.connect(sortie);
  const bruit = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const canal = bruit.getChannelData(0);
  for (let i=0; i<canal.length; i++) canal[i] = Math.random() * 2 - 1;
  const source = c.createBufferSource(), filtre = c.createBiquadFilter();
  filtre.type = 'bandpass';
  filtre.Q.value = .63;
  source.buffer = bruit;
  source.loop = true;
  source.connect(filtre).connect(air);
  const rafale = c.createOscillator(), profondeur = c.createGain();
  rafale.frequency.value = .137;
  profondeur.gain.value = 87;
  rafale.connect(profondeur).connect(filtre.frequency);
  rafale.start();
  source.start();

  let demarre = false;
  async function aube() {
    try {
      const rep = await fetch(import.meta.env.BASE_URL+'audio/jardins-aube.mp3', { signal, redirect:'error' });
      if(!rep.ok) throw Error();
      const son = await c.decodeAudioData(await rep.arrayBuffer());
      if(signal.aborted) return;
      raccorder(son.getChannelData(0),son.sampleRate,21);
      const boucle = c.createBufferSource();
      boucle.buffer = son;
      boucle.loop = true;
      boucle.loopStart = 1;
      boucle.loopEnd = 22;
      boucle.connect(jardin);
      boucle.start(0,1);
    } catch { /* Même hors réseau le souffle reste disponible. */ }
  }
  let dernier = -1;
  return {
    adapter(mix: Mix) {
      const p = paysage(mix), t = c.currentTime;
      if(p.oiseaux && !demarre){demarre=true;void aube()}
      jardin.gain.setTargetAtTime(p.oiseaux,t,p.oiseaux ? .55 : .05);
      filtre.frequency.setTargetAtTime(p.frequence,t,.23);
      air.gain.setTargetAtTime(p.souffle,t,.12);
    },
    toucher(effets: number) {
      // Déclic de verre, sans solliciter un autre contexte audio sur mobile.
      const t = c.currentTime;
      if(signal.aborted || effets<=0 || c.state!=='running' || t-dernier<.06) return;
      dernier = t;
      const clic = c.createBufferSource(), verre = c.createBiquadFilter(), env = c.createGain();
      clic.buffer = bruit;
      verre.type = 'bandpass';
      verre.frequency.setValueAtTime(2760,t);
      verre.frequency.exponentialRampToValueAtTime(960,t+.052);
      verre.Q.value = 5;
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(.32*effets,t+.002);
      env.gain.exponentialRampToValueAtTime(.0001,t+.082);
      clic.connect(verre).connect(env).connect(sortie);
      clic.onended=()=>{clic.disconnect();verre.disconnect();env.disconnect()};
      clic.start(t,0,.09);
    }
  };
}

export const defauts = { ambiance:70, effets:65, voix:78 };
export type Volumes = typeof defauts;
export function lireVolumes(): Volumes {
  const niveaux = {...defauts};
  try {
    const valeurs = JSON.parse(localStorage.getItem('kami.chambre.volumes') ?? '{}');
    for(const nom of Object.keys(niveaux) as (keyof Volumes)[]) {
      const n = valeurs?.[nom];
      if (Number.isInteger(n) && n>=0 && n<=100) niveaux[nom]=n;
    }
  } catch { /* Stockage privé. */ }
  return niveaux;
}

export type MusiqueChambre = {
  arreter: () => void;
  reveiller: () => void;
  enLecture: () => boolean;
  adapter: (mix: Mix) => void;
  toucher: (effets: number) => void;
  moteur: (vitesse: number | null, effets: number) => void;
  appeler: (alerte:boolean, volume:number) => void;
};

let reserve: AudioContext | undefined;
export function sonChoisi(){
  try {return musiqueActivee(window.localStorage)} catch {return true}
}
function creerContexte(){
  const Constructeur=window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Constructeur) return;
  try {return new Constructeur()} catch {return}
}
export function amorcerChambre(){
  if(!sonChoisi() || reserve)return;
  const contexte=creerContexte();
  if(!contexte)return;
  reserve=contexte;
  void contexte.resume().catch(()=>{});
  window.setTimeout(()=>{
    if(reserve===contexte){reserve=undefined;void contexte.close().catch(()=>{})}
  },20000);
}
export function demarrerMusiqueChambre(): MusiqueChambre | null {
  const disponible = reserve ?? creerContexte();
  reserve=undefined;
  if (!disponible) return null;
  const contexte:AudioContext = disponible;
  const reveiller=()=>{
    if(contexte.state!=='running'&&contexte.state!=='closed')void contexte.resume().catch(()=>{});
  };
  reveiller();

  const annulation = new AbortController();
  const sortie = contexte.createGain();
  sortie.connect(contexte.destination);
  const jardins = installerJardins(contexte,sortie,annulation.signal);
  let mix: Mix = { dimension: 'Jade' };
  const bus = new Map<Piste,GainNode>();
  let revelee = false;
  const voix = contexte.createGain();
  voix.connect(sortie);
  let secours:AudioBufferSourceNode | undefined;
  let tentative = 0;
  let active = false;
  function appeler(alerte:boolean, volume:number) {
    voix.gain.setTargetAtTime(volume,contexte.currentTime,.025);
    if(alerte===active) return;
    active=alerte;
    const numero=++tentative;
    secours?.stop();
    secours=undefined;
    if(!alerte || !volume) return;
    void fetch(import.meta.env.BASE_URL+'audio/kami-voix/envol-kami.mp3',
      {signal:annulation.signal,credentials:'same-origin',redirect:'error'})
      .then(reponse=>reponse.arrayBuffer())
      .then(donnees=>contexte.decodeAudioData(donnees))
      .then(buffer=>{
        if(annulation.signal.aborted || numero!==tentative) return;
        secours=contexte.createBufferSource();
        secours.buffer=buffer;
        secours.connect(voix);
        secours.start();
      }).catch(()=>{ /* Le texte de secours reste disponible. */ });
  }

  let auto: { bas: OscillatorNode; haut: OscillatorNode; filtre: BiquadFilterNode; volume: GainNode } | undefined;
  function moteur(vitesse: number|null, effets:number) {
    const t=contexte.currentTime;
    if (vitesse===null || !effets) {
      if(auto) {
        auto.volume.gain.setTargetAtTime(0,t,.025);
        auto.bas.stop(t+.14);
        auto.haut.stop(t+.14);
        auto=undefined;
      }
      return;
    }
    if(!auto) {
      const bas=contexte.createOscillator(), haut=contexte.createOscillator();
      const filtre=contexte.createBiquadFilter(), volume=contexte.createGain();
      bas.type='sawtooth';
      haut.type='triangle';
      filtre.type='lowpass';
      bas.connect(filtre);
      haut.connect(filtre);
      filtre.connect(volume).connect(sortie);
      volume.gain.value=0;
      bas.start();
      haut.start();
      auto={bas,haut,filtre,volume};
    }
    const v=Math.abs(vitesse), regime=35+v*1.6+Math.min(v%10,8)*6;
    auto.bas.frequency.setTargetAtTime(regime,t,.083);
    auto.haut.frequency.setTargetAtTime(regime*1.51,t,.09);
    auto.filtre.frequency.setTargetAtTime(175+v*17,t,.08);
    auto.volume.gain.setTargetAtTime(effets*(.16+Math.min(v,34)*.007),t,.08);
  }

  async function lancer(piste:Piste, gain:GainNode) {
    try {
      const rep = await fetch(import.meta.env.BASE_URL+'audio/etoiles/'+piste+'.mp3',
        { signal:annulation.signal, credentials:'same-origin', redirect:'error' });
      if (!rep.ok) throw new Error('Piste indisponible');
      const son = await contexte.decodeAudioData(await rep.arrayBuffer());
      if (annulation.signal.aborted) return;
      const source = contexte.createBufferSource();
      if (piste !== 'm82') {
        raccorder(son.getChannelData(0),son.sampleRate,durees[piste]);
        source.loop = true;
        source.loopStart = 1;
        source.loopEnd = 1 + durees[piste];
      } else {
        // Une seule apparition par session, jamais en boucle.
        if (!mix.sphere || revelee) { bus.delete(piste); gain.disconnect(); return; }
        revelee = true;
      }
      source.buffer = son;
      source.connect(gain);
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(niveaux(mix)[piste], contexte.currentTime, .35);
      source.start(0,source.loop ? 1 : 0);
    } catch {
      bus.delete(piste);
      gain.disconnect();
    }
  }

  function adapter(suivant:Mix) {
    if (annulation.signal.aborted) return;
    const avant = niveaux(mix);
    mix = suivant;
    jardins.adapter(mix);
    const apres = niveaux(mix);
    for (const piste of Object.keys(durees) as Piste[]) {
      const gain = bus.get(piste);
      if (gain) {
        if (avant[piste] !== apres[piste]) {
          // 98 % du fondu en trois secondes, retrait rapide lors d’une alerte.
          const rapide = (!apres[piste] && piste === 'm82') || mix.action || mix.lecture || mix.volume === 0;
          const constante = rapide ? .09 : .76;
          gain.gain.setTargetAtTime(apres[piste], contexte.currentTime, constante);
        }
      } else if (apres[piste] > 0) {
        const canal = contexte.createGain();
        canal.connect(sortie);
        bus.set(piste,canal);
        void lancer(piste,canal);
      }
    }
  }
  // Si le système a interrompu le contexte, tenter de reprendre sans recréer les pistes.
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reveiller()}, {signal:annulation.signal});
  return {
    adapter, toucher:jardins.toucher, moteur, appeler, reveiller, enLecture:()=>contexte.state==='running',
    arreter() {
      if (annulation.signal.aborted) return;
      annulation.abort();
      sortie.gain.setTargetAtTime(0,contexte.currentTime,.018);
      window.setTimeout(()=>void contexte.close().catch(()=>{}),125);
    },
  };
}
