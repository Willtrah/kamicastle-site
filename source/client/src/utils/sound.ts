/**
 * JOA-015 — Glace enregistrée, sans notes électroniques.
 * Source CC0 : kyles / Freesound 452645 ; montage et provenance dans docs/SON_GLACE.md.
 * Les autres sons du studio conservent leurs exports après ce bloc.
 */
let sharedCtx: AudioContext | null = null;
let soundEnabled = true;
try { soundEnabled = localStorage.getItem('kami-sound-v1') !== 'off'; } catch { /* mémoire seule */ }
export function isStudioSoundEnabled(): boolean { return soundEnabled; }
export function setStudioSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('kami-studio-sound-change'));
  try { localStorage.setItem('kami-sound-v1', enabled ? 'on' : 'off'); } catch { /* mémoire seule */ }
  if (!enabled) { stopIceSound(); void sharedCtx?.suspend().catch(() => {}); }
}
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !soundEnabled) return null;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  sharedCtx ??= new AudioCtx();
  if (sharedCtx.state === 'suspended') void sharedCtx.resume().catch(() => {});
  return sharedCtx;
}
function mkNoise(ctx: AudioContext, duration: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

let iceBytes: Promise<ArrayBuffer | null> | null = null;
let iceBuffer: AudioBuffer | null = null;
let decodePending: Promise<AudioBuffer | null> | null = null;
let iceGeneration = 0;
let voice: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

/** Préchargement sans ouvrir AudioContext et sans aucun son au chargement. */
export function prepareIceSound(): Promise<ArrayBuffer | null> {
  if (!iceBytes) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    iceBytes = fetch(`${import.meta.env.BASE_URL}audio/ice-freeze.mp3`, { signal: controller.signal })
      .then(response => response.ok ? response.arrayBuffer() : null)
      .catch(() => null)
      .then(bytes => { if (!bytes) iceBytes = null; return bytes; })
      .finally(() => window.clearTimeout(timer));
  }
  return iceBytes;
}
async function decodeIce(ctx: AudioContext): Promise<AudioBuffer | null> {
  if (iceBuffer) return iceBuffer;
  if (!decodePending) decodePending = prepareIceSound().then(bytes => bytes ? ctx.decodeAudioData(bytes.slice(0)) : null)
    .then(buffer => { iceBuffer = buffer; return buffer; }).catch(() => null).finally(() => { decodePending = null; });
  return decodePending;
}
/** Annule aussi une lecture encore en attente de décodage : pas de son après sortie. */
export function stopIceSound(): void {
  iceGeneration++;
  if (!voice || !sharedCtx) return;
  const current = voice; voice = null;
  const now = sharedCtx.currentTime;
  current.gain.gain.cancelScheduledValues(now);
  current.gain.gain.setTargetAtTime(0, now, .012);
  try { current.source.stop(now + .05); } catch { /* déjà terminé */ }
}
function playIceBuffer(ctx: AudioContext, buffer: AudioBuffer, volume: number, offset = 0, duration = buffer.duration): void {
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer;
  const now = ctx.currentTime, length = Math.min(duration, buffer.duration - offset);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + .012);
  gain.gain.setValueAtTime(volume, now + Math.max(.015, length - .07));
  gain.gain.linearRampToValueAtTime(0, now + length);
  source.connect(gain); gain.connect(ctx.destination);
  const current = { source, gain }; voice = current;
  source.onended = () => { source.disconnect(); gain.disconnect(); if (voice === current) voice = null; };
  source.start(now, offset, length);
}
/** Un craquement qui se propage, puis le grain du gel ; aucun oscillateur 999 Hz. */
export function playFreezeShockwaveSound(enteringIce: boolean): void {
  stopIceSound();
  if (!enteringIce) return; // La sortie est silencieuse, sans nouveau jingle.
  const generation = iceGeneration;
  try {
    const ctx = getAudioContext(); if (!ctx) return;
    void decodeIce(ctx).then(buffer => {
      if (generation !== iceGeneration || !soundEnabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (buffer) playIceBuffer(ctx, buffer, .72);
      // Si la ressource manque, conserver le silence plutôt qu'un bip de remplacement.
    });
  } catch { /* audio optionnel, interface toujours disponible */ }
}
export function playIceCrackClickSound(): void {
  try { const ctx = getAudioContext(); if (ctx && iceBuffer && !voice) playIceBuffer(ctx, iceBuffer, .16, 1.02, .12); } catch { /* silence */ }
}
let lastHover = -Infinity;
export function playIceCrackHoverSound(): void {
  if (!soundEnabled || !sharedCtx || sharedCtx.state !== 'running' || !iceBuffer || voice) return;
  if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
  if (performance.now() - lastHover < 300) return;
  lastHover = performance.now();
  try { playIceBuffer(sharedCtx, iceBuffer, .045, 1.02, .09); } catch { /* silence */ }
}

export function playHologramPulseSound(fusionPercent = 87): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = 499.5 + (fusionPercent / 100) * 499.5;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(999, now + 0.32);
    osc2.frequency.setValueAtTime(baseFreq * 1.5, now);
    osc2.frequency.exponentialRampToValueAtTime(1998, now + 0.32);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

    osc1.connect(gain); osc2.connect(gain); gain.connect(ctx.destination);
    osc1.start(now); osc2.start(now);
    osc1.stop(now + 0.45); osc2.stop(now + 0.45);
  } catch {
    // Silencieux en environnement restreint
  }
}

/**
 * Son d'activation du Mode Nexus — portail quantique électrique 999Hz.
 * Entrée : swell électronique montant + buzz digital + résonance 999Hz.
 * Sortie : descente digitale + queue éthérée.
 */
export function playNexusActivationSound(entering: boolean): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (entering) {
      // 1. Buzz électronique sawtooth — montée rapide 180Hz → 999Hz
      const buzz = ctx.createOscillator();
      const buzzG = ctx.createGain();
      buzz.type = 'sawtooth';
      buzz.frequency.setValueAtTime(180, now);
      buzz.frequency.exponentialRampToValueAtTime(999, now + 0.28);
      buzzG.gain.setValueAtTime(0.0001, now);
      buzzG.gain.linearRampToValueAtTime(0.055, now + 0.04);
      buzzG.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      buzz.connect(buzzG); buzzG.connect(ctx.destination);
      buzz.start(now); buzz.stop(now + 0.40);

      // 2. Bruit digital filtré (bit-crush simulation) — bandpass 800→4000Hz
      const nBuf = mkNoise(ctx, 0.08);
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = nBuf; nSrc.loop = true;
      const nF = ctx.createBiquadFilter();
      nF.type = 'bandpass'; nF.Q.value = 3.5;
      nF.frequency.setValueAtTime(800, now);
      nF.frequency.exponentialRampToValueAtTime(4200, now + 0.22);
      const nG = ctx.createGain();
      nG.gain.setValueAtTime(0.0001, now);
      nG.gain.linearRampToValueAtTime(0.12, now + 0.018);
      nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      nSrc.connect(nF); nF.connect(nG); nG.connect(ctx.destination);
      nSrc.start(now); nSrc.stop(now + 0.42);

      // 3. Résonance 999Hz signature — sinewave avec chorus ±3Hz
      [999, 996, 1002].forEach((freq, i) => {
        const t0 = now + 0.18 + i * 0.02;
        const osc = ctx.createOscillator();
        const oscG = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 0.5, t0);
        osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.12);
        oscG.gain.setValueAtTime(0.0001, t0);
        oscG.gain.linearRampToValueAtTime(0.038 / (1 + i * 0.3), t0 + 0.06);
        oscG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);
        osc.connect(oscG); oscG.connect(ctx.destination);
        osc.start(t0); osc.stop(t0 + 0.76);
      });

      // 4. Sub-pulse grave dimensionnel — 55Hz montée
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(55, now);
      sub.frequency.linearRampToValueAtTime(110, now + 0.32);
      subG.gain.setValueAtTime(0.0001, now);
      subG.gain.linearRampToValueAtTime(0.14, now + 0.05);
      subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      sub.connect(subG); subG.connect(ctx.destination);
      sub.start(now); sub.stop(now + 0.52);

    } else {
      // Sortie Nexus — descente digitale 999Hz → 180Hz
      const buzz = ctx.createOscillator();
      const buzzG = ctx.createGain();
      buzz.type = 'sawtooth';
      buzz.frequency.setValueAtTime(999, now);
      buzz.frequency.exponentialRampToValueAtTime(140, now + 0.32);
      buzzG.gain.setValueAtTime(0.0001, now);
      buzzG.gain.linearRampToValueAtTime(0.042, now + 0.02);
      buzzG.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      buzz.connect(buzzG); buzzG.connect(ctx.destination);
      buzz.start(now); buzz.stop(now + 0.42);

      // Queue éthérée haute fréquence
      const ethBuf = mkNoise(ctx, 0.10);
      const eth = ctx.createBufferSource();
      eth.buffer = ethBuf; eth.loop = true;
      const ethF = ctx.createBiquadFilter();
      ethF.type = 'highpass'; ethF.frequency.value = 3200;
      const ethG = ctx.createGain();
      const et0 = now + 0.12;
      ethG.gain.setValueAtTime(0.0001, et0);
      ethG.gain.linearRampToValueAtTime(0.032, et0 + 0.08);
      ethG.gain.exponentialRampToValueAtTime(0.0001, et0 + 0.72);
      eth.connect(ethF); ethF.connect(ethG); ethG.connect(ctx.destination);
      eth.start(et0); eth.stop(et0 + 0.78);
    }
  } catch {
    // Silencieux en environnement restreint
  }
}

/** Souffle doux : le nuage de l'idée s'envole vers la boîte. */
export function playSouffleNuageSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = mkNoise(ctx, 0.9);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(380, now);
    f.frequency.exponentialRampToValueAtTime(2100, now + 0.7);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(now); src.stop(now + 0.9);
  } catch { /* silencieux */ }
}

/** Tintement : l'idée tombe dans la boîte (trois notes cristallines). */
export function playTintementBoiteSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [784, 1175, 1568].forEach((hz, i) => {
      const t = now + i * 0.085;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === 2 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.6);
    });
  } catch { /* silencieux */ }
}

/** Porte de la chambre qui s'ouvre : léger grincement de bois puis un tintement chaleureux. */
export function playPorteChambreSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(96, now);
    o.frequency.linearRampToValueAtTime(132, now + 0.5);
    f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 5;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.03, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    o.connect(f); f.connect(g); g.connect(ctx.destination);
    o.start(now); o.stop(now + 0.65);
    [523.25, 783.99].forEach((hz, i) => {
      const t = now + 0.42 + i * 0.12;
      const c = ctx.createOscillator();
      const cg = ctx.createGain();
      c.type = 'sine'; c.frequency.value = hz;
      cg.gain.setValueAtTime(0.0001, t);
      cg.gain.linearRampToValueAtTime(0.05, t + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      c.connect(cg); cg.connect(ctx.destination);
      c.start(t); c.stop(t + 0.95);
    });
  } catch { /* silencieux */ }
}

/** Petite bulle kawaii : la Planète Kami montre une offre (aigu : on ouvre, ou on chatouille la planète). */
export function playPlaneteBulleSound(aigu = false): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const f0 = aigu ? 660 : 520;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, now);
    o.frequency.exponentialRampToValueAtTime(f0 * 1.9, now + 0.09);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.05, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    o.connect(g); g.connect(ctx.destination);
    o.start(now); o.stop(now + 0.25);
    const c = ctx.createOscillator();
    const cg = ctx.createGain();
    c.type = 'triangle'; c.frequency.value = f0 * 3;
    cg.gain.setValueAtTime(0.0001, now + 0.05);
    cg.gain.linearRampToValueAtTime(0.02, now + 0.062);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    c.connect(cg); cg.connect(ctx.destination);
    c.start(now + 0.05); c.stop(now + 0.45);
  } catch { /* silencieux */ }
}
