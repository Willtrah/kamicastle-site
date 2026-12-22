import type { Saison } from './genesis-saisons';

// La préférence est consultable mais le lecteur ne démarre qu’au geste sur le bouton Son.
export const CLE_MUSIQUE_CHAMBRE = 'kami.chambre.etoiles';
export function musiqueActivee(stockage: Pick<Storage,'getItem'> | null): boolean {
  try { return stockage?.getItem(CLE_MUSIQUE_CHAMBRE) === 'active'; }
  catch { return false; }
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
  adapter: (mix: Mix) => void;
  moteur: (vitesse: number | null, effets: number) => void;
  appeler: (alerte:boolean, volume:number) => void;
};

export function demarrerMusiqueChambre(): MusiqueChambre | null {
  const Constructeur = window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Constructeur) return null;
  let contexte: AudioContext;
  try { contexte = new Constructeur(); }
  catch { return null; }

  const annulation = new AbortController();
  const sortie = contexte.createGain();
  sortie.connect(contexte.destination);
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
      {signal:annulation.signal,credentials:'omit',redirect:'error'})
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
    auto.volume.gain.setTargetAtTime(effets*(.016+Math.min(v,34)*.001),t,.08);
  }

  async function lancer(piste:Piste, gain:GainNode) {
    try {
      const rep = await fetch(import.meta.env.BASE_URL+'audio/etoiles/'+piste+'.mp3',
        { signal:annulation.signal, credentials:'omit', redirect:'error' });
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
  function visibilite() {
    if (document.hidden) void contexte.suspend().catch(()=>{});
    else void contexte.resume().catch(()=>{});
  }
  visibilite();
  document.addEventListener('visibilitychange',visibilite,{signal:annulation.signal});
  return {
    adapter, moteur, appeler,
    arreter() {
      if (annulation.signal.aborted) return;
      annulation.abort();
      sortie.gain.setTargetAtTime(0,contexte.currentTime,.018);
      window.setTimeout(()=>void contexte.close().catch(()=>{}),125);
    },
  };
}
